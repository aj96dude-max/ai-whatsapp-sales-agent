import { Request, Response } from 'express';
import crypto from 'crypto';
import { dbQueries } from '../database.js';
import { processIncomingWhatsAppMessage } from './pipelineOrchestrator.js';

export function handleWebhookVerification(req: Request, res: Response) {
  const settings = dbQueries.getSettings();
  const verifyToken = settings.whatsapp_verify_token || process.env.WHATSAPP_VERIFY_TOKEN || 'antigravity_whatsapp_verify_token_123';

  const mode = String(req.query['hub.mode'] || '');
  const token = String(req.query['hub.verify_token'] || '');
  const challenge = String(req.query['hub.challenge'] || '');

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('[WhatsApp Webhook Verification] Successfully verified challenge token.');
    return res.status(200).send(challenge);
  } else {
    console.warn('[WhatsApp Webhook Verification] Verification failed. Token mismatch.');
    return res.status(403).json({ error: 'Verification failed' });
  }
}

export function handleIncomingWebhook(req: Request, res: Response) {
  // Immediately return 200 OK to WhatsApp/Twilio server to prevent retries/timeouts
  res.status(200).json({ status: 'received' });

  // Verify HMAC signature asynchronously if app secret is provided
  const settings = dbQueries.getSettings();
  const appSecret = settings.whatsapp_app_secret || process.env.WHATSAPP_APP_SECRET;
  const signature = req.headers['x-hub-signature-256'] as string;

  if (appSecret && appSecret !== 'your_whatsapp_app_secret_here' && signature) {
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    const expectedSig = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
    if (signature !== expectedSig) {
      console.warn('[Webhook Security Warning] X-Hub-Signature-256 mismatch. Dropping payload.');
      return;
    }
  }

  const payload = req.body;

  try {
    // 1. Check if it's WhatsApp Cloud API format
    if (payload.object === 'whatsapp_business_account' || payload.entry) {
      const entry = payload.entry?.[0];
      const changes = entry?.changes?.[0]?.value;
      const message = changes?.messages?.[0];
      const contact = changes?.contacts?.[0];

      if (message && message.type === 'text') {
        const phone = message.from || contact?.wa_id || '+10000000000';
        const name = contact?.profile?.name || `Customer (${phone})`;
        const text = message.text?.body || '';
        if (text) {
          processIncomingWhatsAppMessage(phone, name, text);
        }
      }
    }
    // 2. Check if it's Twilio format
    else if (payload.Body && payload.From) {
      const phone = payload.From.replace('whatsapp:', '');
      const name = payload.ProfileName || `Customer (${phone})`;
      const text = payload.Body;
      processIncomingWhatsAppMessage(phone, name, text);
    }
    // 3. Fallback / Direct JSON payload format
    else if (payload.phone_number && payload.text) {
      const phone = payload.phone_number;
      const name = payload.customer_name || `Customer (${phone})`;
      const text = payload.text;
      processIncomingWhatsAppMessage(phone, name, text);
    }
  } catch (err: any) {
    console.error('[Webhook Ingestion Error]:', err?.message || err);
  }
}
