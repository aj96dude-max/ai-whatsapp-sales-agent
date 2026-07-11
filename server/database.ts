import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'whatsapp_agent.db');
const db = new Database(dbPath);

// Enable WAL mode for high concurrency & low latency
db.pragma('journal_mode = WAL');

export interface Conversation {
  id: string;
  phone_number: string;
  customer_name: string;
  lead_status: 'Cold' | 'Warm' | 'Hot' | 'Closed';
  budget?: string;
  is_human_takeover: number; // 0 or 1
  unread_count: number;
  last_message_text: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender: 'user' | 'ai' | 'system' | 'human_agent';
  content: string;
  intent_tag?: string;
  latency_ms?: number;
  status: 'sent' | 'delivered' | 'fallback_triggered' | 'failed';
  timestamp: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  stock_status: 'In Stock' | 'Limited Stock' | 'Sold Out';
  key_features: string;
  cta_link: string;
}

export interface SettingItem {
  key: string;
  value: string;
}

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      phone_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      lead_status TEXT DEFAULT 'Cold',
      budget TEXT DEFAULT '',
      is_human_takeover INTEGER DEFAULT 0,
      unread_count INTEGER DEFAULT 0,
      last_message_text TEXT DEFAULT '',
      last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      intent_tag TEXT DEFAULT '',
      latency_ms INTEGER DEFAULT 0,
      status TEXT DEFAULT 'sent',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      currency TEXT DEFAULT 'USD',
      category TEXT DEFAULT 'Software',
      stock_status TEXT DEFAULT 'In Stock',
      key_features TEXT DEFAULT '',
      cta_link TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS metrics (
      id INTEGER PRIMARY KEY DEFAULT 1,
      total_messages_received INTEGER DEFAULT 0,
      total_messages_sent INTEGER DEFAULT 0,
      total_fallbacks_triggered INTEGER DEFAULT 0,
      total_ai_responses INTEGER DEFAULT 0,
      total_latency_ms INTEGER DEFAULT 0,
      total_leads_captured INTEGER DEFAULT 0,
      sales_conversions INTEGER DEFAULT 0
    );
  `);

  // Initialize metrics singleton if not exists
  const count = db.prepare('SELECT COUNT(*) as count FROM metrics WHERE id = 1').get() as { count: number };
  if (count.count === 0) {
    db.prepare(`
      INSERT INTO metrics (id, total_messages_received, total_messages_sent, total_fallbacks_triggered, total_ai_responses, total_latency_ms, total_leads_captured, sales_conversions)
      VALUES (1, 48, 52, 4, 45, 36400, 18, 7)
    `).run();
  }

  // Seed default settings if not exist
  seedSettings();
  // Seed default products if not exist
  seedProducts();
  // Seed sample conversations if not exist
  seedConversations();
}

function seedSettings() {
  const defaultSettings: Record<string, string> = {
    system_prompt: `You are 'Alex', an expert, enthusiastic, and highly persuasive AI WhatsApp Sales Representative for 'Antigravity AI Suite'. 
Your goal is to warmly engage customers, answer product inquiries instantly, handle objections with empathy, and guide the customer toward closing a deal or scheduling a live demo.
Guidelines:
1. Keep responses concise, friendly, and formatted naturally for WhatsApp (use emojis sparingly like 🚀, ✨, 💼, bullet points, and short paragraphs).
2. Always identify the customer's intent (Pricing, Product Features, Objection Handling, Ready to Buy, or Support).
3. Recommend our exact catalog products based on their needs.
4. If they ask about discounts, offer our 'FASTACTION10' 10% off code if they upgrade today.
5. Never break character or mention you are a basic bot—you are a high-end AI Sales Advisor.`,
    ai_fallback_timeout_ms: '3000',
    llm_provider: process.env.LLM_PROVIDER || 'mock',
    openai_model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    gemini_model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    whatsapp_phone_number_id: process.env.WHATSAPP_PHONE_NUMBER_ID || '123456789012345'
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [key, value] of Object.entries(defaultSettings)) {
    insertSetting.run(key, value);
  }
}

function seedProducts() {
  const count = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (count.count > 0) return;

  const products: Product[] = [
    {
      id: 'prod-1',
      name: 'Enterprise AI Agent Suite',
      description: 'Full-stack AI WhatsApp sales automations with custom LLM tuning, CRM sync, and dedicated priority support.',
      price: 499,
      currency: 'USD',
      category: 'Enterprise Suite',
      stock_status: 'In Stock',
      key_features: 'Unlimited WhatsApp messages, Custom Knowledge Base, Priority 24/7 Support, Custom CRM webhook sync',
      cta_link: 'https://antigravity.ai/checkout/enterprise'
    },
    {
      id: 'prod-2',
      name: 'Pro Sales Automator Tier',
      description: 'Perfect for growing e-commerce and agencies needing rapid WhatsApp lead conversion and 3-second fallback resilience.',
      price: 199,
      currency: 'USD',
      category: 'Pro Plan',
      stock_status: 'In Stock',
      key_features: 'Up to 25,000 WhatsApp messages/mo, Multi-agent routing, Dashboard analytics, 3s Fallback protection',
      cta_link: 'https://antigravity.ai/checkout/pro'
    },
    {
      id: 'prod-3',
      name: 'Starter AI WhatsApp Bot',
      description: 'Essential AI sales responder for small businesses looking to answer 24/7 customer inquiries instantly.',
      price: 69,
      currency: 'USD',
      category: 'Starter Plan',
      stock_status: 'In Stock',
      key_features: 'Up to 5,000 messages/mo, Standard OpenAI/Gemini integration, Live Dashboard viewer',
      cta_link: 'https://antigravity.ai/checkout/starter'
    }
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (id, name, description, price, currency, category, stock_status, key_features, cta_link)
    VALUES (@id, @name, @description, @price, @currency, @category, @stock_status, @key_features, @cta_link)
  `);

  for (const prod of products) {
    insertProduct.run(prod);
  }
}

function seedConversations() {
  const count = db.prepare('SELECT COUNT(*) as count FROM conversations').get() as { count: number };
  if (count.count > 0) return;

  const sampleConvos: Conversation[] = [
    {
      id: 'conv-101',
      phone_number: '+14155552671',
      customer_name: 'Sarah Jenkins (VP Sales)',
      lead_status: 'Hot',
      budget: '$500-$1000/mo',
      is_human_takeover: 0,
      unread_count: 0,
      last_message_text: "That Enterprise tier looks incredible! Can we get a custom onboarding session if we sign up today?",
      last_message_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 5).toISOString()
    },
    {
      id: 'conv-102',
      phone_number: '+13125550198',
      customer_name: 'Marcus Vance',
      lead_status: 'Warm',
      budget: '$200/mo',
      is_human_takeover: 0,
      unread_count: 1,
      last_message_text: "Does your Pro plan support Twilio as well as WhatsApp Cloud API directly?",
      last_message_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 18).toISOString()
    },
    {
      id: 'conv-103',
      phone_number: '+447911123456',
      customer_name: 'Elena Rostova',
      lead_status: 'Hot',
      budget: '$1500+ Enterprise',
      is_human_takeover: 1, // Human takeover active!
      unread_count: 0,
      last_message_text: "Thanks for pausing the bot! Yes, let's schedule a call with your technical architect tomorrow at 3 PM UTC.",
      last_message_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 45).toISOString()
    },
    {
      id: 'conv-104',
      phone_number: '+16505558902',
      customer_name: 'David K. (E-Commerce Owner)',
      lead_status: 'Closed',
      budget: '$199 Pro Plan',
      is_human_takeover: 0,
      unread_count: 0,
      last_message_text: "Just completed the checkout with coupon FASTACTION10! Excited to launch this on our WhatsApp channel tomorrow.",
      last_message_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      updated_at: new Date(Date.now() - 1000 * 60 * 120).toISOString()
    }
  ];

  const insertConvo = db.prepare(`
    INSERT INTO conversations (id, phone_number, customer_name, lead_status, budget, is_human_takeover, unread_count, last_message_text, last_message_at, created_at, updated_at)
    VALUES (@id, @phone_number, @customer_name, @lead_status, @budget, @is_human_takeover, @unread_count, @last_message_text, @last_message_at, @created_at, @updated_at)
  `);

  for (const convo of sampleConvos) {
    insertConvo.run(convo);
  }

  // Seed sample messages for these conversations
  const sampleMessages: Message[] = [
    // Sarah Jenkins messages
    {
      id: 'msg-101-1',
      conversation_id: 'conv-101',
      sender: 'user',
      content: 'Hi! We get over 1,000 customer queries a day on WhatsApp. Do you have an AI solution that handles pricing and sales?',
      intent_tag: 'Product Inquiry',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString()
    },
    {
      id: 'msg-101-2',
      conversation_id: 'conv-101',
      sender: 'ai',
      content: "Hello Sarah! 🚀 Absolutely! I'm Alex, and our **Enterprise AI Agent Suite ($499/mo)** is built specifically for high-volume sales teams like yours. It handles unlimited inquiries, extracts customer intent instantly, and syncs right to your CRM. Would you like to see how our 3-second latency protection works?",
      intent_tag: 'Product Inquiry',
      latency_ms: 680,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 24).toISOString()
    },
    {
      id: 'msg-101-3',
      conversation_id: 'conv-101',
      sender: 'user',
      content: "That Enterprise tier looks incredible! Can we get a custom onboarding session if we sign up today?",
      intent_tag: 'Ready to Purchase',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString()
    },
    // Marcus Vance messages
    {
      id: 'msg-102-1',
      conversation_id: 'conv-102',
      sender: 'user',
      content: "Does your Pro plan support Twilio as well as WhatsApp Cloud API directly?",
      intent_tag: 'Technical Support',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString()
    },
    // Elena Rostova messages
    {
      id: 'msg-103-1',
      conversation_id: 'conv-103',
      sender: 'user',
      content: "We need custom on-premise LLM routing. Can I speak with a human engineer?",
      intent_tag: 'Objection Handling',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString()
    },
    {
      id: 'msg-103-2',
      conversation_id: 'conv-103',
      sender: 'system',
      content: "⚠️ [AI PAUSED] Human Operator 'Alex M.' took over this conversation.",
      intent_tag: 'System Notice',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 50).toISOString()
    },
    {
      id: 'msg-103-3',
      conversation_id: 'conv-103',
      sender: 'human_agent',
      content: "Hi Elena! I'm Alex from our technical team. I just paused our AI agent. Yes, we support custom on-premise routing via our Enterprise API adapters. Let's get a call scheduled!",
      intent_tag: 'Human Response',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 48).toISOString()
    },
    {
      id: 'msg-103-4',
      conversation_id: 'conv-103',
      sender: 'user',
      content: "Thanks for pausing the bot! Yes, let's schedule a call with your technical architect tomorrow at 3 PM UTC.",
      intent_tag: 'Ready to Purchase',
      latency_ms: 0,
      status: 'delivered',
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString()
    }
  ];

  const insertMsg = db.prepare(`
    INSERT INTO messages (id, conversation_id, sender, content, intent_tag, latency_ms, status, timestamp)
    VALUES (@id, @conversation_id, @sender, @content, @intent_tag, @latency_ms, @status, @timestamp)
  `);

  for (const msg of sampleMessages) {
    insertMsg.run(msg);
  }
}

// Database helper functions
export const dbQueries = {
  getConversations: () => {
    return db.prepare('SELECT * FROM conversations ORDER BY last_message_at DESC').all() as Conversation[];
  },
  getConversationById: (id: string) => {
    return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id) as Conversation | undefined;
  },
  getConversationByPhone: (phone: string) => {
    return db.prepare('SELECT * FROM conversations WHERE phone_number = ?').get(phone) as Conversation | undefined;
  },
  createConversation: (convo: Conversation) => {
    db.prepare(`
      INSERT INTO conversations (id, phone_number, customer_name, lead_status, budget, is_human_takeover, unread_count, last_message_text, last_message_at, created_at, updated_at)
      VALUES (@id, @phone_number, @customer_name, @lead_status, @budget, @is_human_takeover, @unread_count, @last_message_text, @last_message_at, @created_at, @updated_at)
    `).run(convo);
    return convo;
  },
  updateConversationStatus: (id: string, updates: { lead_status?: string; is_human_takeover?: number; unread_count?: number; last_message_text?: string; last_message_at?: string; budget?: string }) => {
    const fields: string[] = [];
    const values: any[] = [];
    for (const [key, val] of Object.entries(updates)) {
      if (val !== undefined) {
        fields.push(`${key} = ?`);
        values.push(val);
      }
    }
    if (fields.length === 0) return;
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    db.prepare(`UPDATE conversations SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  },
  getMessagesByConvoId: (convoId: string) => {
    return db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC').all(convoId) as Message[];
  },
  insertMessage: (msg: Message) => {
    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender, content, intent_tag, latency_ms, status, timestamp)
      VALUES (@id, @conversation_id, @sender, @content, @intent_tag, @latency_ms, @status, @timestamp)
    `).run(msg);

    // Update conversation last message
    db.prepare(`
      UPDATE conversations 
      SET last_message_text = ?, last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(msg.content.substring(0, 80), msg.conversation_id);

    // Update metrics
    if (msg.sender === 'user') {
      db.prepare('UPDATE metrics SET total_messages_received = total_messages_received + 1 WHERE id = 1').run();
    } else if (msg.sender === 'ai') {
      db.prepare('UPDATE metrics SET total_messages_sent = total_messages_sent + 1, total_ai_responses = total_ai_responses + 1, total_latency_ms = total_latency_ms + ? WHERE id = 1').run(msg.latency_ms || 0);
    } else if (msg.status === 'fallback_triggered') {
      db.prepare('UPDATE metrics SET total_fallbacks_triggered = total_fallbacks_triggered + 1, total_messages_sent = total_messages_sent + 1 WHERE id = 1').run();
    } else if (msg.sender === 'human_agent') {
      db.prepare('UPDATE metrics SET total_messages_sent = total_messages_sent + 1 WHERE id = 1').run();
    }
    return msg;
  },
  getProducts: () => {
    return db.prepare('SELECT * FROM products').all() as Product[];
  },
  updateProduct: (product: Product) => {
    db.prepare(`
      INSERT OR REPLACE INTO products (id, name, description, price, currency, category, stock_status, key_features, cta_link)
      VALUES (@id, @name, @description, @price, @currency, @category, @stock_status, @key_features, @cta_link)
    `).run(product);
  },
  getSettings: () => {
    const rows = db.prepare('SELECT * FROM settings').all() as SettingItem[];
    const res: Record<string, string> = {};
    for (const r of rows) res[r.key] = r.value;
    return res;
  },
  updateSetting: (key: string, value: string) => {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
  },
  getMetrics: () => {
    const row = db.prepare('SELECT * FROM metrics WHERE id = 1').get() as any;
    const avgLatency = row?.total_ai_responses > 0 ? Math.round(row.total_latency_ms / row.total_ai_responses) : 0;
    return {
      totalMessagesReceived: row?.total_messages_received || 0,
      totalMessagesSent: row?.total_messages_sent || 0,
      totalFallbacksTriggered: row?.total_fallbacks_triggered || 0,
      totalAiResponses: row?.total_ai_responses || 0,
      avgLatencyMs: avgLatency,
      totalLeadsCaptured: row?.total_leads_captured || 0,
      salesConversions: row?.sales_conversions || 0,
      activeSessionsCount: db.prepare('SELECT COUNT(*) as count FROM conversations').get() as any
    };
  }
};

export default db;
