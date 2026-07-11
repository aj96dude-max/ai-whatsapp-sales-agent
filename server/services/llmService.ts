import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { dbQueries, Product, Message } from '../database.js';

export interface LLMResponse {
  content: string;
  intent_tag: string;
  latency_ms: number;
}

export async function generateSalesResponse(
  conversationId: string,
  customerMessage: string,
  customerName: string,
  simulateSlowMs?: number
): Promise<LLMResponse> {
  const startTime = Date.now();
  const settings = dbQueries.getSettings();
  const provider = (settings.llm_provider || 'mock').toLowerCase();
  const products = dbQueries.getProducts();
  const history = dbQueries.getMessagesByConvoId(conversationId).slice(-10); // Last 10 messages for context

  // If simulateSlowMs is passed (e.g. from the sandbox simulator to test the 3-second fallback!), delay here:
  if (simulateSlowMs && simulateSlowMs > 0) {
    await new Promise(resolve => setTimeout(resolve, simulateSlowMs));
  }

  // Construct rich catalog summary
  const catalogContext = products.map(p => 
    `- **${p.name}** (${p.currency} ${p.price}): ${p.description}. Features: ${p.key_features}. Checkout link: ${p.cta_link}`
  ).join('\n');

  const systemPrompt = `${settings.system_prompt}

### CURRENT PRODUCT CATALOG TO RECOMMEND:
${catalogContext}

### INSTRUCTIONS:
Respond directly to the customer as Alex. Keep your message punchy, persuasive, and empathetic.
At the very end of your response on a brand new line, you MUST output an intent tag formatted exactly like this:
[[INTENT: Pricing Inquiry]] OR [[INTENT: Product Feature]] OR [[INTENT: Objection Handling]] OR [[INTENT: Ready to Purchase]] OR [[INTENT: Technical Support]]`;

  try {
    if (provider === 'openai' && settings.openai_api_key && settings.openai_api_key.startsWith('sk-')) {
      const openai = new OpenAI({ apiKey: settings.openai_api_key });
      const messages: any[] = [{ role: 'system', content: systemPrompt }];
      for (const h of history) {
        if (h.sender === 'user') messages.push({ role: 'user', content: h.content });
        if (h.sender === 'ai' || h.sender === 'human_agent') messages.push({ role: 'assistant', content: h.content });
      }
      messages.push({ role: 'user', content: customerMessage });

      const completion = await openai.chat.completions.create({
        model: settings.openai_model || 'gpt-4o-mini',
        messages: messages,
        temperature: 0.7,
        max_tokens: 350
      });

      const raw = completion.choices[0]?.message?.content || "Thank you for reaching out! How can I help you close more sales today? 🚀 [[INTENT: Product Feature]]";
      return parseIntentAndLatency(raw, startTime);
    } else if (provider === 'gemini' && settings.gemini_api_key && settings.gemini_api_key.startsWith('AIza')) {
      const genAI = new GoogleGenerativeAI(settings.gemini_api_key);
      const model = genAI.getGenerativeModel({ model: settings.gemini_model || 'gemini-1.5-flash' });

      let fullPrompt = systemPrompt + "\n\n### CONVERSATION HISTORY:\n";
      for (const h of history) {
        fullPrompt += `${h.sender === 'user' ? 'Customer' : 'Alex'}: ${h.content}\n`;
      }
      fullPrompt += `Customer (${customerName}): ${customerMessage}\nAlex:`;

      const result = await model.generateContent(fullPrompt);
      const raw = result.response.text();
      return parseIntentAndLatency(raw, startTime);
    } else {
      // Fallback / Mock Intelligent Sales Reasoning Engine
      // Simulate realistic AI generation time if not already slowed down by simulateSlowMs
      if (!simulateSlowMs) {
        await new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * 400) + 350));
      }
      const mockResult = runSmartMockEngine(customerMessage, customerName, products);
      return parseIntentAndLatency(mockResult, startTime);
    }
  } catch (error: any) {
    console.error(`[LLM Error] Provider ${provider} failed:`, error?.message || error);
    // Fallback to our resilient mock reasoning so conversation never breaks
    const mockFallback = runSmartMockEngine(customerMessage, customerName, products);
    return parseIntentAndLatency(mockFallback, startTime);
  }
}

function parseIntentAndLatency(rawContent: string, startTime: number): LLMResponse {
  const latency = Date.now() - startTime;
  let content = rawContent.trim();
  let intent_tag = 'Product Feature';

  const intentMatch = content.match(/\[\[INTENT:\s*(.+?)\]\]/i);
  if (intentMatch && intentMatch[1]) {
    intent_tag = intentMatch[1].trim();
    content = content.replace(/\[\[INTENT:\s*(.+?)\]\]/ig, '').trim();
  } else {
    // Infer intent from keywords if model missed the bracket formatting
    const lower = content.toLowerCase();
    if (lower.includes('price') || lower.includes('$') || lower.includes('cost')) intent_tag = 'Pricing Inquiry';
    else if (lower.includes('checkout') || lower.includes('buy') || lower.includes('upgrade') || lower.includes('link')) intent_tag = 'Ready to Purchase';
    else if (lower.includes('support') || lower.includes('error') || lower.includes('issue')) intent_tag = 'Technical Support';
  }

  return { content, intent_tag, latency_ms: latency };
}

function runSmartMockEngine(msg: string, name: string, products: Product[]): string {
  const lower = msg.toLowerCase();
  const firstName = name.split(' ')[0] || 'there';

  if (lower.includes('price') || lower.includes('cost') || lower.includes('how much') || lower.includes('tier') || lower.includes('plan')) {
    const p1 = products[0] || { name: 'Enterprise Suite', price: 499 };
    const p2 = products[1] || { name: 'Pro Automator', price: 199 };
    return `Hi ${firstName}! 💼 We have two primary packages engineered for high ROI:
1️⃣ **${p1.name}** - $${p1.price}/mo (Unlimited inquiries, custom CRM sync, 24/7 VIP support)
2️⃣ **${p2.name}** - $${p2.price}/mo (Up to 25k messages, 3-second fallback protection, instant analytics)

Which of those fits your current inquiry volume best? Or if you're ready to test right now, use promo code **FASTACTION10** for 10% off! ✨
[[INTENT: Pricing Inquiry]]`;
  }

  if (lower.includes('checkout') || lower.includes('buy') || lower.includes('sign up') || lower.includes('ready') || lower.includes('link') || lower.includes('discount')) {
    const cta = products[0]?.cta_link || 'https://antigravity.ai/checkout';
    return `That's fantastic news, ${firstName}! 🚀 You can lock in your tier right here:
👉 **[Secure Checkout & Instant Activation](${cta})**

Remember to enter **FASTACTION10** at the checkout screen for your instant 10% discount. Once you complete checkout, our automated system will trigger your webhook verification right away! Need help during onboarding?
[[INTENT: Ready to Purchase]]`;
  }

  if (lower.includes('human') || lower.includes('call') || lower.includes('meeting') || lower.includes('agent') || lower.includes('support')) {
    return `I completely understand, ${firstName}! I can loop in one of our Senior Technical Architects right here on WhatsApp, or schedule a live 1-on-1 Zoom walkthrough. Would you prefer a 15-minute call tomorrow at 2 PM EST or 4 PM EST? 📞
[[INTENT: Objection Handling]]`;
  }

  if (lower.includes('timeout') || lower.includes('fallback') || lower.includes('latency') || lower.includes('fast') || lower.includes('speed')) {
    return `Speed is our absolute superpower, ${firstName}! ⚡ Our pipeline ingests WhatsApp webhooks in under 100ms and features built-in **3-Second Timeout Protection**: if the AI ever takes over 3 seconds during extreme traffic spikes, the user instantly receives a friendly status message while we finish processing! Would you like to see our architecture walkthrough?
[[INTENT: Product Feature]]`;
  }

  return `Hello ${firstName}! 👋 Welcome to **Antigravity AI Suite**. I'm Alex, your dedicated AI advisor. We help sales teams convert 3x more WhatsApp leads with instant AI responses and human-takeover controls. Are you looking to automate pricing questions, qualify inbound leads, or sync directly with your CRM today? ✨
[[INTENT: Product Feature]]`;
}
