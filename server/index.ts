import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './database.js';
import { handleWebhookVerification, handleIncomingWebhook } from './services/webhookService.js';
import apiRoutes from './routes/apiRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize SQLite database & default sales catalog/conversations
initDb();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for local Vite development & dashboard requests
app.use(cors());

// Capture raw body for accurate WhatsApp HMAC SHA-256 signature verification
app.use(express.json({
  verify: (req: any, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true }));

// Connected Server-Sent Events (SSE) clients
const sseClients: Response[] = [];

// SSE Endpoint for zero-polling real-time dashboard updates
app.get('/api/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Send initial connection confirmation
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);

  sseClients.push(res);

  // Send periodic keep-alive ping every 25 seconds to prevent browser disconnection
  const pingInterval = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: 'ping' })}\n\n`);
  }, 25000);

  req.on('close', () => {
    clearInterval(pingInterval);
    const idx = sseClients.indexOf(res);
    if (idx !== -1) {
      sseClients.splice(idx, 1);
    }
  });
});

// Broadcast helper for real-time events (`message_received`, `ai_thinking`, `fallback_sent`, `message_sent`, `metrics_updated`)
export function broadcastEvent(eventType: string, payload: any) {
  const dataString = JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() });
  for (const client of sseClients) {
    try {
      client.write(`data: ${dataString}\n\n`);
    } catch (err) {
      // client likely disconnected
    }
  }
}

// WhatsApp Cloud API & Twilio Webhook Endpoints
app.get('/api/webhook/whatsapp', handleWebhookVerification);
app.post('/api/webhook/whatsapp', handleIncomingWebhook);

// Protected Dashboard API Routes
app.use('/api', apiRoutes);

// Serve frontend static build in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (req: Request, res: Response) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('AI WhatsApp Sales Agent Backend running! In local dev mode, open Vite frontend on port 5173.');
    }
  });
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 AI WhatsApp Sales Agent Backend running on port ${PORT}`);
  console.log(`📡 Webhook Endpoint: http://localhost:${PORT}/api/webhook/whatsapp`);
  console.log(`⚡ SSE Live Stream:  http://localhost:${PORT}/api/events`);
  console.log(`🤖 Active LLM Mode:  ${process.env.LLM_PROVIDER || 'mock (Instant Sandbox Reasoning)'}`);
  console.log(`======================================================\n`);
});
