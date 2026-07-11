import { Router, Request, Response } from 'express';
import { dbQueries, Product, Message } from '../database.js';
import { sendWhatsAppMessage } from '../services/whatsappDispatcher.js';
import { processIncomingWhatsAppMessage } from '../services/pipelineOrchestrator.js';
import { broadcastEvent } from '../index.js';

const router = Router();

// Middleware: Basic API Key security check for dashboard if DASHBOARD_API_KEY is set
router.use((req: Request, res: Response, next) => {
  const settings = dbQueries.getSettings();
  const requiredKey = settings.dashboard_api_key || process.env.DASHBOARD_API_KEY;
  const providedKey = req.headers['x-api-key'] || req.query.apiKey;

  if (requiredKey && requiredKey !== 'antigravity_secret_dashboard_key_2026' && requiredKey !== 'none') {
    if (providedKey !== requiredKey) {
      return res.status(401).json({ error: 'Unauthorized. Invalid or missing X-API-KEY header.' });
    }
  }
  next();
});

// GET /api/conversations
router.get('/conversations', (req: Request, res: Response) => {
  const convos = dbQueries.getConversations();
  res.json(convos);
});

// GET /api/conversations/:id/messages
router.get('/conversations/:id/messages', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const messages = dbQueries.getMessagesByConvoId(id);
  // Also clear unread count when opened
  dbQueries.updateConversationStatus(id, { unread_count: 0 });
  res.json(messages);
});

// POST /api/conversations/:id/takeover
router.post('/conversations/:id/takeover', (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { is_human_takeover } = req.body;
  const statusVal = is_human_takeover ? 1 : 0;
  dbQueries.updateConversationStatus(id, { is_human_takeover: statusVal });
  
  const updated = dbQueries.getConversationById(id);
  if (updated) {
    // If human took over, insert a system note message into chat feed
    const sysMsg: Message = {
      id: `msg-sys-${Date.now()}`,
      conversation_id: updated.id,
      sender: 'system',
      content: statusVal === 1 
        ? "⚠️ [AI PAUSED] Human Operator took over this conversation." 
        : "🤖 [AI ACTIVE] AI Sales Agent resumed automated responses.",
      intent_tag: 'System Notice',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date().toISOString()
    };
    dbQueries.insertMessage(sysMsg);

    broadcastEvent('conversation_updated', {
      conversation: updated,
      systemMessage: sysMsg
    });
  }
  res.json({ success: true, conversation: updated });
});

// POST /api/conversations/:id/send
router.post('/conversations/:id/send', async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const { content } = req.body;
  const convo = dbQueries.getConversationById(id);
  if (!convo || !content) {
    return res.status(400).json({ error: 'Invalid conversation ID or empty content' });
  }

  // Save human message to DB
  const humanMsg: Message = {
    id: `msg-human-${Date.now()}`,
    conversation_id: convo.id,
    sender: 'human_agent',
    content,
    intent_tag: 'Human Override Reply',
    latency_ms: 0,
    status: 'delivered',
    timestamp: new Date().toISOString()
  };
  dbQueries.insertMessage(humanMsg);

  // Dispatch to WhatsApp
  await sendWhatsAppMessage(convo.phone_number, content);

  // Broadcast to live SSE stream
  broadcastEvent('message_sent', {
    conversationId: convo.id,
    message: humanMsg,
    conversation: dbQueries.getConversationById(convo.id),
    metrics: dbQueries.getMetrics()
  });

  res.json({ success: true, message: humanMsg });
});

// GET /api/metrics
router.get('/metrics', (req: Request, res: Response) => {
  res.json(dbQueries.getMetrics());
});

// GET /api/catalog
router.get('/catalog', (req: Request, res: Response) => {
  res.json(dbQueries.getProducts());
});

// PUT /api/catalog
router.put('/catalog', (req: Request, res: Response) => {
  const product: Product = req.body;
  if (!product.id || !product.name) {
    return res.status(400).json({ error: 'Missing product details' });
  }
  dbQueries.updateProduct(product);
  broadcastEvent('catalog_updated', { products: dbQueries.getProducts() });
  res.json({ success: true, product });
});

// GET /api/settings
router.get('/settings', (req: Request, res: Response) => {
  const settings = dbQueries.getSettings();
  // Mask sensitive keys slightly when sending to UI if desired, or return clean for local admin
  res.json(settings);
});

// PUT /api/settings
router.put('/settings', (req: Request, res: Response) => {
  const updates: Record<string, string> = req.body;
  for (const [key, val] of Object.entries(updates)) {
    dbQueries.updateSetting(key, String(val));
  }
  res.json({ success: true, settings: dbQueries.getSettings() });
});

// POST /api/sandbox/simulate-message
router.post('/sandbox/simulate-message', async (req: Request, res: Response) => {
  const { phone_number, customer_name, text, simulate_slow_ms } = req.body;
  if (!phone_number || !text) {
    return res.status(400).json({ error: 'phone_number and text are required' });
  }

  // Trigger non-blocking asynchronous pipeline processing
  processIncomingWhatsAppMessage(
    phone_number,
    customer_name || `Customer (${phone_number})`,
    text,
    simulate_slow_ms ? parseInt(simulate_slow_ms, 10) : 0
  );

  res.json({ success: true, status: 'simulated_event_triggered' });
});

export default router;
