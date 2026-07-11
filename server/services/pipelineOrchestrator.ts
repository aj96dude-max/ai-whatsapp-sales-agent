import { dbQueries, Conversation, Message } from '../database.js';
import { generateSalesResponse } from './llmService.js';
import { sendWhatsAppMessage } from './whatsappDispatcher.js';
import { broadcastEvent } from '../index.js';

export async function processIncomingWhatsAppMessage(
  phoneNumber: string,
  customerName: string,
  text: string,
  simulateSlowMs?: number
) {
  // 1. Lookup or create conversation
  let convo = dbQueries.getConversationByPhone(phoneNumber);
  if (!convo) {
    const newId = `conv-${Date.now()}`;
    convo = {
      id: newId,
      phone_number: phoneNumber,
      customer_name: customerName || `Customer (${phoneNumber})`,
      lead_status: 'Cold',
      budget: '',
      is_human_takeover: 0,
      unread_count: 0,
      last_message_text: text.substring(0, 80),
      last_message_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    dbQueries.createConversation(convo);
  }

  // 2. Save incoming user message to DB
  const userMsgId = `msg-in-${Date.now()}`;
  const userMsg: Message = {
    id: userMsgId,
    conversation_id: convo.id,
    sender: 'user',
    content: text,
    intent_tag: 'Inbound Inquiry',
    latency_ms: 0,
    status: 'delivered',
    timestamp: new Date().toISOString()
  };
  dbQueries.insertMessage(userMsg);

  // If conversation was unread or active, update status
  dbQueries.updateConversationStatus(convo.id, {
    unread_count: convo.unread_count + 1,
    last_message_text: text.substring(0, 80)
  });

  // Broadcast user message to live SSE dashboard clients
  broadcastEvent('message_received', {
    conversationId: convo.id,
    message: userMsg,
    conversation: dbQueries.getConversationById(convo.id)
  });

  // 3. Check Human Takeover (`is_human_takeover === 1`)
  if (convo.is_human_takeover === 1) {
    console.log(`[Pipeline Orchestrator] Human takeover active for ${convo.phone_number}. Pausing AI auto-response.`);
    broadcastEvent('human_takeover_alert', {
      conversationId: convo.id,
      text: `Customer ${convo.customer_name} sent a new message while in Human Takeover override!`
    });
    return;
  }

  // 4. Start AI Processing & 3-Second Timeout Protection
  broadcastEvent('ai_thinking', { conversationId: convo.id, status: 'thinking' });

  const settings = dbQueries.getSettings();
  const fallbackTimeoutMs = parseInt(settings.ai_fallback_timeout_ms || '3000', 10) || 3000;
  let fallbackTriggered = false;

  // Set up 3-second fallback timer
  const fallbackTimer = setTimeout(async () => {
    fallbackTriggered = true;
    console.warn(`[3s Timeout Fallback Triggered] LLM response exceeded ${fallbackTimeoutMs}ms for ${convo.phone_number}. Dispatching instant hold message!`);
    
    const fallbackText = "I'm currently processing your request, give me just a second!";
    const fallbackMsgId = `msg-fb-${Date.now()}`;
    
    // Save fallback to DB
    const fallbackMsg: Message = {
      id: fallbackMsgId,
      conversation_id: convo.id,
      sender: 'ai',
      content: fallbackText,
      intent_tag: '3s Timeout Protection',
      latency_ms: fallbackTimeoutMs,
      status: 'fallback_triggered',
      timestamp: new Date().toISOString()
    };
    dbQueries.insertMessage(fallbackMsg);

    // Send via WhatsApp dispatcher
    await sendWhatsAppMessage(convo.phone_number, fallbackText);

    // Broadcast fallback activation to UI
    broadcastEvent('fallback_sent', {
      conversationId: convo.id,
      message: fallbackMsg,
      metrics: dbQueries.getMetrics()
    });
  }, fallbackTimeoutMs);

  // Execute LLM generation
  try {
    const aiResponse = await generateSalesResponse(convo.id, text, convo.customer_name, simulateSlowMs);
    
    // Clear the 3-second fallback timer if it didn't fire yet
    if (!fallbackTriggered) {
      clearTimeout(fallbackTimer);
    }

    // Save final AI response to DB
    const aiMsgId = `msg-ai-${Date.now()}`;
    const aiMsg: Message = {
      id: aiMsgId,
      conversation_id: convo.id,
      sender: 'ai',
      content: aiResponse.content,
      intent_tag: aiResponse.intent_tag,
      latency_ms: aiResponse.latency_ms,
      status: 'delivered',
      timestamp: new Date().toISOString()
    };
    dbQueries.insertMessage(aiMsg);

    // Update Lead Scoring based on AI extracted intent
    let newStatus = convo.lead_status;
    if (aiResponse.intent_tag.includes('Ready to Purchase') || aiResponse.intent_tag.includes('Checkout')) {
      newStatus = 'Hot';
    } else if (aiResponse.intent_tag.includes('Pricing') && newStatus === 'Cold') {
      newStatus = 'Warm';
    }
    dbQueries.updateConversationStatus(convo.id, {
      lead_status: newStatus,
      last_message_text: aiResponse.content.substring(0, 80)
    });

    // Send final AI answer via WhatsApp dispatcher
    await sendWhatsAppMessage(convo.phone_number, aiResponse.content);

    // Broadcast completed AI response & fresh metrics to dashboard
    broadcastEvent('message_sent', {
      conversationId: convo.id,
      message: aiMsg,
      conversation: dbQueries.getConversationById(convo.id),
      metrics: dbQueries.getMetrics()
    });
  } catch (error: any) {
    clearTimeout(fallbackTimer);
    console.error('[Pipeline Orchestrator Error]:', error?.message || error);
  }
}
