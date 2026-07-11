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

export interface MetricsData {
  totalMessagesReceived: number;
  totalMessagesSent: number;
  totalFallbacksTriggered: number;
  totalAiResponses: number;
  avgLatencyMs: number;
  totalLeadsCaptured: number;
  salesConversions: number;
  activeSessionsCount: { count: number } | number;
}
