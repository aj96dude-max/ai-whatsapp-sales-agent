import { dbQueries } from '../database.js';

export async function sendWhatsAppMessage(
  phoneNumber: string,
  messageContent: string,
  phoneIdOverride?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const settings = dbQueries.getSettings();
  const phoneId = phoneIdOverride || settings.whatsapp_phone_number_id || process.env.WHATSAPP_PHONE_NUMBER_ID || '123456789012345';
  const accessToken = settings.whatsapp_access_token || process.env.WHATSAPP_ACCESS_TOKEN;

  // Check if live Meta WhatsApp Cloud API credentials exist
  if (accessToken && accessToken.startsWith('EAAG') && phoneId !== '123456789012345') {
    try {
      const url = `https://graph.facebook.com/v19.0/${phoneId}/messages`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: phoneNumber.replace(/[^0-9]/g, ''), // strip '+' for Meta Graph API
          type: 'text',
          text: {
            preview_url: true,
            body: messageContent
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        console.error('[WhatsApp Cloud API Error]:', JSON.stringify(errData));
        return { success: false, error: JSON.stringify(errData) };
      }

      const data = await response.json();
      const wamid = data.messages?.[0]?.id || `wamid-live-${Date.now()}`;
      return { success: true, messageId: wamid };
    } catch (err: any) {
      console.error('[WhatsApp Network Error]:', err?.message || err);
      return { success: false, error: err?.message };
    }
  } else {
    // Sandbox / Simulation Mode Dispatch
    // In local dev/sandbox mode without live Facebook Business App tokens,
    // we simulate realistic delivery (`< 20ms`) right back to the sandbox & SSE clients!
    const simulatedId = `wamid-sandbox-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    console.log(`[WhatsApp Sandbox Dispatcher] Delivered to ${phoneNumber}: "${messageContent.substring(0, 50)}..." (ID: ${simulatedId})`);
    return { success: true, messageId: simulatedId };
  }
}
