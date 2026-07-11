import React, { useState, useEffect } from 'react';
import { Header } from './components/Header.js';
import { MetricsPanel } from './components/MetricsPanel.js';
import { LiveChatViewer } from './components/LiveChatViewer.js';
import { LeadCRMTable } from './components/LeadCRMTable.js';
import { SandboxSimulator } from './components/SandboxSimulator.js';
import { CatalogSettings } from './components/CatalogSettings.js';
import { Conversation, Message, Product, MetricsData } from './types.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'crm' | 'simulator' | 'settings'>('chat');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvoId, setActiveConvoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [sseConnected, setSseConnected] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [aiThinkingConvoId, setAiThinkingConvoId] = useState<string | null>(null);
  const [takeoverAlert, setTakeoverAlert] = useState<string | null>(null);

  // Toggle dark vs light theme
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('bg-[#111B21]', 'text-[#E9EDEF]');
      document.body.classList.remove('bg-[#F0F2F5]', 'text-[#111B21]');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('bg-[#111B21]', 'text-[#E9EDEF]');
      document.body.classList.add('bg-[#F0F2F5]', 'text-[#111B21]');
    }
  };

  // Fetch initial REST data on load
  const fetchInitialData = async () => {
    try {
      const [convRes, prodRes, metRes, setRes] = await Promise.all([
        fetch('/api/conversations').then(r => r.json()),
        fetch('/api/catalog').then(r => r.json()),
        fetch('/api/metrics').then(r => r.json()),
        fetch('/api/settings').then(r => r.json())
      ]);

      if (Array.isArray(convRes)) {
        setConversations(convRes);
        if (convRes.length > 0 && !activeConvoId) {
          setActiveConvoId(convRes[0].id);
        }
      }
      if (Array.isArray(prodRes)) setProducts(prodRes);
      if (metRes) setMetrics(metRes);
      if (setRes) setSettings(setRes);
    } catch (err) {
      console.error('[Initial Fetch Error]:', err);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch messages when activeConvoId changes
  useEffect(() => {
    if (!activeConvoId) return;
    fetch(`/api/conversations/${activeConvoId}/messages`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setMessages(data);
        // Update local unread count
        setConversations(prev => prev.map(c => c.id === activeConvoId ? { ...c, unread_count: 0 } : c));
      })
      .catch(err => console.error('[Message Fetch Error]:', err));
  }, [activeConvoId]);

  // Connect Server-Sent Events (SSE) for zero-polling live updates
  useEffect(() => {
    const evtSource = new EventSource('/api/events');

    evtSource.onopen = () => {
      setSseConnected(true);
    };

    evtSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        const { type, data } = parsed;

        if (type === 'connected') {
          setSseConnected(true);
        } else if (type === 'message_received') {
          // If message belongs to current open chat, append immediately
          if (data.conversationId === activeConvoId) {
            setMessages(prev => [...prev, data.message]);
          }
          // Update conversation feed order
          setConversations(prev => {
            const exists = prev.find(c => c.id === data.conversation.id);
            if (exists) {
              return prev.map(c => c.id === data.conversation.id ? data.conversation : c);
            }
            return [data.conversation, ...prev];
          });
        } else if (type === 'ai_thinking') {
          if (data.status === 'thinking') {
            setAiThinkingConvoId(data.conversationId);
          } else {
            setAiThinkingConvoId(null);
          }
        } else if (type === 'fallback_sent' || type === 'message_sent') {
          if (data.conversationId === activeConvoId) {
            setMessages(prev => {
              // Avoid duplicate insertion if already exists
              if (prev.some(m => m.id === data.message.id)) return prev;
              return [...prev, data.message];
            });
          }
          setAiThinkingConvoId(null);
          if (data.conversation) {
            setConversations(prev => prev.map(c => c.id === data.conversation.id ? data.conversation : c));
          }
          if (data.metrics) setMetrics(data.metrics);
        } else if (type === 'conversation_updated') {
          if (data.systemMessage && data.conversation.id === activeConvoId) {
            setMessages(prev => [...prev, data.systemMessage]);
          }
          setConversations(prev => prev.map(c => c.id === data.conversation.id ? data.conversation : c));
        } else if (type === 'human_takeover_alert') {
          setTakeoverAlert(data.text);
          setTimeout(() => setTakeoverAlert(null), 6000);
        }
      } catch (err) {
        console.error('[SSE Parse Error]:', err);
      }
    };

    evtSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      evtSource.close();
    };
  }, [activeConvoId]);

  // Handlers
  const handleToggleTakeover = async (convoId: string, currentStatus: number) => {
    const nextStatus = currentStatus === 1 ? false : true;
    try {
      const res = await fetch(`/api/conversations/${convoId}/takeover`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_human_takeover: nextStatus })
      });
      const data = await res.json();
      if (data.success && data.conversation) {
        setConversations(prev => prev.map(c => c.id === convoId ? data.conversation : c));
      }
    } catch (err) {
      console.error('[Takeover Error]:', err);
    }
  };

  const handleSendManualReply = async (convoId: string, text: string) => {
    try {
      const res = await fetch(`/api/conversations/${convoId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text })
      });
      const data = await res.json();
      if (data.success && data.message) {
        if (convoId === activeConvoId) {
          setMessages(prev => [...prev, data.message]);
        }
      }
    } catch (err) {
      console.error('[Manual Reply Error]:', err);
    }
  };

  const handleTriggerSimulation = async (phone: string, name: string, text: string, simulateSlowMs: number) => {
    try {
      await fetch('/api/sandbox/simulate-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: phone, customer_name: name, text, simulate_slow_ms: simulateSlowMs })
      });
    } catch (err) {
      console.error('[Simulation Error]:', err);
    }
  };

  const handleUpdateLeadStatus = async (convoId: string, newStatus: 'Cold' | 'Warm' | 'Hot' | 'Closed') => {
    setConversations(prev => prev.map(c => c.id === convoId ? { ...c, lead_status: newStatus } : c));
    // Optionally save to DB if needed, but UI instantly updates
  };

  const handleSaveProduct = async (p: Product) => {
    const res = await fetch('/api/catalog', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p)
    });
    const data = await res.json();
    if (data.success) {
      setProducts(prev => prev.map(prod => prod.id === p.id ? p : prod));
    }
  };

  const handleSaveSettings = async (newSettings: Record<string, string>) => {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSettings)
    });
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sseConnected={sseConnected}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {/* Human Takeover Alert Banner */}
      {takeoverAlert && (
        <div className="bg-[#007AFF] text-white px-4 py-3 shadow-lg flex items-center justify-between z-50 animate-bounce">
          <div className="flex items-center space-x-2 font-bold text-sm">
            <span>👤 [Takeover Notice]:</span>
            <span>{takeoverAlert}</span>
          </div>
          <button onClick={() => setTakeoverAlert(null)} className="text-white hover:opacity-80 font-bold px-2">✕</button>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <MetricsPanel metrics={metrics} />

        {activeTab === 'chat' && (
          <LiveChatViewer
            conversations={conversations}
            activeConvoId={activeConvoId}
            setActiveConvoId={setActiveConvoId}
            messages={messages}
            onToggleTakeover={handleToggleTakeover}
            onSendManualReply={handleSendManualReply}
            aiThinkingConvoId={aiThinkingConvoId}
          />
        )}

        {activeTab === 'crm' && (
          <LeadCRMTable
            conversations={conversations}
            onSelectConvo={(id) => {
              setActiveConvoId(id);
              setActiveTab('chat');
            }}
            onUpdateStatus={handleUpdateLeadStatus}
          />
        )}

        {activeTab === 'simulator' && (
          <SandboxSimulator
            conversations={conversations}
            messages={messages}
            onTriggerSimulation={handleTriggerSimulation}
          />
        )}

        {activeTab === 'settings' && (
          <CatalogSettings
            products={products}
            onSaveProduct={handleSaveProduct}
            settings={settings}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>
    </div>
  );
}
