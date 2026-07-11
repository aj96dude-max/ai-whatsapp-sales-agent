import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, User, Bot, Zap, Tag, ShieldAlert, CheckCheck, Sparkles, Filter, Phone, Clock, AlertCircle } from 'lucide-react';
import { Conversation, Message } from '../types.js';

interface LiveChatViewerProps {
  conversations: Conversation[];
  activeConvoId: string | null;
  setActiveConvoId: (id: string) => void;
  messages: Message[];
  onToggleTakeover: (convoId: string, currentStatus: number) => void;
  onSendManualReply: (convoId: string, text: string) => void;
  aiThinkingConvoId: string | null;
}

export const LiveChatViewer: React.FC<LiveChatViewerProps> = ({
  conversations,
  activeConvoId,
  setActiveConvoId,
  messages,
  onToggleTakeover,
  onSendManualReply,
  aiThinkingConvoId
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [replyText, setReplyText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConvo = conversations.find(c => c.id === activeConvoId) || conversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiThinkingConvoId]);

  const filteredConvos = conversations.filter(c => {
    const matchesSearch = c.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone_number.includes(searchTerm);
    if (filterStatus === 'hot') return matchesSearch && c.lead_status === 'Hot';
    if (filterStatus === 'human') return matchesSearch && c.is_human_takeover === 1;
    return matchesSearch;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeConvo) return;
    onSendManualReply(activeConvo.id, replyText);
    setReplyText('');
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'Hot': return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'Warm': return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'Closed': return 'bg-[#25D366]/15 text-[#25D366] border-[#25D366]/30';
      default: return 'bg-[#8696A0]/15 text-[#8696A0] border-[#8696A0]/30';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-14rem)] min-h-[580px]">
      {/* Left Sidebar: Conversations List */}
      <div className="lg:col-span-4 rounded-2xl bg-[#202C33]/80 border border-whatsapp-borderDark flex flex-col overflow-hidden shadow-xl">
        {/* Search & Filter Header */}
        <div className="p-4 border-b border-whatsapp-borderDark bg-[#111B21]/60">
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[#8696A0] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search leads, phone numbers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#2A3942] text-sm text-white rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#007AFF] border border-transparent focus:border-[#00E5FF]/40 placeholder-[#8696A0]"
            />
          </div>
          <div className="flex items-center justify-between text-xs font-medium">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1 rounded-lg transition-all ${filterStatus === 'all' ? 'bg-[#25D366] text-white shadow-sm' : 'text-[#8696A0] hover:bg-[#2A3942]'}`}
            >
              All ({conversations.length})
            </button>
            <button
              onClick={() => setFilterStatus('hot')}
              className={`px-3 py-1 rounded-lg transition-all ${filterStatus === 'hot' ? 'bg-rose-500 text-white shadow-sm' : 'text-[#8696A0] hover:bg-[#2A3942]'}`}
            >
              🔥 Hot Leads
            </button>
            <button
              onClick={() => setFilterStatus('human')}
              className={`px-3 py-1 rounded-lg transition-all ${filterStatus === 'human' ? 'bg-[#007AFF] text-white shadow-sm' : 'text-[#8696A0] hover:bg-[#2A3942]'}`}
            >
              👤 Human Mode
            </button>
          </div>
        </div>

        {/* List of Conversations */}
        <div className="flex-1 overflow-y-auto divide-y divide-whatsapp-borderDark">
          {filteredConvos.map((convo) => {
            const isActive = activeConvo?.id === convo.id;
            return (
              <div
                key={convo.id}
                onClick={() => setActiveConvoId(convo.id)}
                className={`p-4 cursor-pointer transition-all hover:bg-[#2A3942]/60 relative ${
                  isActive ? 'bg-[#2A3942] border-l-4 border-[#25D366]' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#128C7E] to-[#25D366] flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {convo.customer_name.charAt(0).toUpperCase()}
                      </div>
                      {convo.is_human_takeover === 1 ? (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#007AFF] border-2 border-[#202C33] flex items-center justify-center text-[8px] text-white font-bold" title="Human Override Active">👤</span>
                      ) : (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#25D366] border-2 border-[#202C33] flex items-center justify-center text-[8px] text-white font-bold" title="AI Auto-Response Active">🤖</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white leading-tight flex items-center gap-1.5">
                        <span>{convo.customer_name}</span>
                        {convo.unread_count > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#25D366] text-black font-extrabold text-[10px]">
                            {convo.unread_count}
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-[#8696A0] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {convo.phone_number}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end space-y-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadgeColor(convo.lead_status)}`}>
                      {convo.lead_status}
                    </span>
                    <span className="text-[10px] text-[#8696A0]">
                      {new Date(convo.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#8696A0] truncate pl-13 pr-2 mt-1 italic">
                  "{convo.last_message_text || 'No messages yet'}"
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Center Main View: WhatsApp Chat Bubble Feed */}
      <div className="lg:col-span-8 rounded-2xl bg-[#111B21] border border-whatsapp-borderDark flex flex-col overflow-hidden shadow-xl relative">
        {activeConvo ? (
          <>
            {/* Chat Header with Human Takeover Switch */}
            <div className="p-4 border-b border-whatsapp-borderDark bg-[#202C33] flex flex-col sm:flex-row sm:items-center justify-between gap-3 z-10">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#00A884] to-[#25D366] flex items-center justify-center text-white font-bold text-base shadow-md">
                  {activeConvo.customer_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    {activeConvo.customer_name}
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeColor(activeConvo.lead_status)}`}>
                      {activeConvo.lead_status} Lead
                    </span>
                    {activeConvo.budget && (
                      <span className="text-xs text-[#00E5FF] font-medium bg-[#007AFF]/15 px-2 py-0.5 rounded-md border border-[#007AFF]/30">
                        💰 {activeConvo.budget}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-[#8696A0] flex items-center gap-2">
                    <span>{activeConvo.phone_number}</span>
                    <span>•</span>
                    <span className="flex items-center text-[#25D366]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] mr-1" /> Verified WhatsApp Channel
                    </span>
                  </p>
                </div>
              </div>

              {/* HUMAN TAKEOVER TOGGLE SWITCH */}
              <div className="flex items-center space-x-3 bg-[#111B21] p-1.5 rounded-xl border border-whatsapp-borderDark shadow-inner">
                <span className={`text-xs font-bold px-2 py-1 rounded-lg transition-all ${
                  activeConvo.is_human_takeover === 0 
                    ? 'bg-[#25D366] text-black shadow-md' 
                    : 'text-[#8696A0]'
                }`}>
                  🤖 AI Auto-Response
                </span>
                <button
                  onClick={() => onToggleTakeover(activeConvo.id, activeConvo.is_human_takeover)}
                  className={`w-14 h-7 rounded-full transition-colors relative flex items-center px-1 focus:outline-none ${
                    activeConvo.is_human_takeover === 1 ? 'bg-[#007AFF]' : 'bg-[#374248]'
                  }`}
                  title="Toggle Human Takeover"
                >
                  <span
                    className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                      activeConvo.is_human_takeover === 1 ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span className={`text-xs font-bold px-2 py-1 rounded-lg transition-all ${
                  activeConvo.is_human_takeover === 1 
                    ? 'bg-[#007AFF] text-white shadow-md' 
                    : 'text-[#8696A0]'
                }`}>
                  👤 Human Override
                </span>
              </div>
            </div>

            {/* Chat Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0B141A] relative" style={{ backgroundImage: 'radial-gradient(#202C33 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                const isSystem = msg.sender === 'system';
                const isFallback = msg.status === 'fallback_triggered';
                const isHuman = msg.sender === 'human_agent';

                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center my-3">
                      <div className="px-4 py-1.5 rounded-full bg-[#202C33] border border-whatsapp-borderDark text-xs text-amber-400 font-medium flex items-center gap-2 shadow-sm">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{msg.content}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}>
                    {/* Message Bubble */}
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] rounded-2xl p-3.5 shadow-md relative group ${
                        isUser
                          ? 'whatsapp-bubble-inbound border border-whatsapp-borderDark'
                          : isHuman
                          ? 'bg-gradient-to-r from-[#007AFF] to-[#0062CC] text-white rounded-tr-none shadow-[#007AFF]/20'
                          : isFallback
                          ? 'bg-[#202C33] border-2 border-amber-500/60 text-amber-300 rounded-tr-none'
                          : 'whatsapp-bubble-outbound shadow-[#00A884]/15'
                      }`}
                    >
                      {/* Header Inside Bubble */}
                      <div className="flex items-center justify-between gap-4 mb-1 text-[11px] opacity-80 font-semibold">
                        <span className="flex items-center gap-1">
                          {isUser ? (
                            <><User className="w-3 h-3" /> {activeConvo.customer_name}</>
                          ) : isHuman ? (
                            <><User className="w-3 h-3 text-[#00E5FF]" /> Human Sales Agent (Override)</>
                          ) : isFallback ? (
                            <><ShieldAlert className="w-3 h-3 text-amber-400" /> ⚡ 3-Second Timeout Hold</>
                          ) : (
                            <><Bot className="w-3 h-3 text-white" /> Alex (AI Sales Advisor)</>
                          )}
                        </span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      {/* Content */}
                      <div className="text-sm leading-relaxed whitespace-pre-wrap font-normal mt-1">
                        {msg.content}
                      </div>

                      {/* Outbound Delivery Check */}
                      {!isUser && (
                        <div className="flex justify-end mt-1">
                          <CheckCheck className="w-4 h-4 text-white/80" />
                        </div>
                      )}
                    </div>

                    {/* AI Intent & Latency Chips (Beneath AI Bubbles) */}
                    {!isUser && !isHuman && (
                      <div className="flex items-center space-x-2 mt-1.5 mr-1">
                        {msg.latency_ms !== undefined && msg.latency_ms > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-[#007AFF]/20 border border-[#007AFF]/40 text-[#00E5FF] text-[10px] font-semibold flex items-center gap-1">
                            <Zap className="w-3 h-3 text-[#00E5FF]" /> AI Generated in {msg.latency_ms}ms
                          </span>
                        )}
                        {msg.intent_tag && (
                          <span className="px-2 py-0.5 rounded-md bg-[#25D366]/15 border border-[#25D366]/30 text-[#25D366] text-[10px] font-semibold flex items-center gap-1">
                            <Tag className="w-3 h-3" /> Intent: {msg.intent_tag}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Live AI Thinking Chip when processing */}
              {aiThinkingConvoId === activeConvo.id && (
                <div className="flex justify-end my-2">
                  <div className="px-4 py-2 rounded-2xl bg-[#202C33] border border-[#00E5FF]/40 text-[#00E5FF] text-xs font-semibold flex items-center space-x-2 shadow-lg ai-glow-card animate-pulse">
                    <Sparkles className="w-4 h-4 animate-spin text-[#00E5FF]" />
                    <span>Alex is analyzing customer intent & drafting sales recommendation...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer / Human Override Input Bar */}
            <div className="p-4 border-t border-whatsapp-borderDark bg-[#202C33]">
              {activeConvo.is_human_takeover === 1 ? (
                <form onSubmit={handleSubmit} className="flex items-center space-x-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type manual reply to customer via WhatsApp API..."
                    className="flex-1 bg-[#2A3942] text-sm text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#007AFF] border border-transparent focus:border-[#00E5FF]/50 placeholder-[#8696A0]"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#007AFF] to-[#00E5FF] text-white font-bold text-sm flex items-center space-x-2 hover:opacity-90 disabled:opacity-40 transition-all shadow-md shadow-[#007AFF]/20"
                  >
                    <span>Send Override</span>
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#111B21] border border-whatsapp-borderDark text-xs text-[#8696A0]">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-[#25D366] animate-pulse" />
                    <span>🤖 <strong className="text-white">AI Sales Agent</strong> is actively responding to inquiries in &lt; 1s.</span>
                  </div>
                  <button
                    onClick={() => onToggleTakeover(activeConvo.id, activeConvo.is_human_takeover)}
                    className="text-[#00E5FF] hover:underline font-bold flex items-center gap-1"
                  >
                    Take Over Chat <User className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#8696A0]">
            <Bot className="w-16 h-16 mb-3 text-[#25D366]/40" />
            <h3 className="text-lg font-bold text-white">No Conversation Selected</h3>
            <p className="text-xs max-w-sm mt-1">Select a customer lead from the sidebar or use the Sandbox Simulator to trigger a live inquiry!</p>
          </div>
        )}
      </div>
    </div>
  );
};
