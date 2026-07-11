import React, { useState } from 'react';
import { Smartphone, Send, Zap, ShieldAlert, Sparkles, RefreshCw, CheckCheck, User, Bot, AlertCircle, Play } from 'lucide-react';
import { Message, Conversation } from '../types.js';

interface SandboxSimulatorProps {
  conversations: Conversation[];
  messages: Message[];
  onTriggerSimulation: (phone: string, name: string, text: string, simulateSlowMs: number) => Promise<void>;
}

export const SandboxSimulator: React.FC<SandboxSimulatorProps> = ({
  conversations,
  messages,
  onTriggerSimulation
}) => {
  const [phone, setPhone] = useState('+14155552671');
  const [name, setName] = useState('Sarah Jenkins (VP Sales)');
  const [inputText, setInputText] = useState('');
  const [simulateSlow, setSimulateSlow] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Filter messages specifically for the selected simulation phone number
  const simConvo = conversations.find(c => c.phone_number === phone);
  const simMessages = simConvo ? messages.filter(m => m.conversation_id === simConvo.id) : [];

  const handleSendSimulatedMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    setIsSending(true);
    const textToSend = inputText;
    setInputText('');

    try {
      // If simulateSlow is true, pass 3400ms so our 3000ms timer fires precisely first!
      await onTriggerSimulation(phone, name, textToSend, simulateSlow ? 3400 : 0);
    } finally {
      setIsSending(false);
    }
  };

  const presetQueries = [
    { label: '💰 Ask Pricing & Tiers', text: 'We get over 1,000 customer queries a day on WhatsApp. Do you have an AI solution that handles pricing and sales?' },
    { label: '🚀 Ask Enterprise Discount', text: 'Can we get a custom onboarding session and discount if we upgrade to Enterprise right away?' },
    { label: '⚡ Ask about 3s Fallback', text: 'How does your 3-second latency protection and fallback mechanism work during high traffic?' },
    { label: '👤 Request Human Engineer', text: 'I need custom on-premise LLM routing. Can I speak with a human engineer right now?' }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Sandbox Controls & Scenario Presets */}
      <div className="lg:col-span-6 space-y-6">
        <div className="p-6 rounded-3xl bg-[#202C33] border border-whatsapp-borderDark shadow-xl space-y-5">
          <div className="flex items-center space-x-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-[#00E5FF] to-[#007AFF] text-white shadow-lg shadow-[#00E5FF]/20">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                WhatsApp Webhook Sandbox & Simulator
              </h2>
              <p className="text-xs text-[#8696A0]">Test your webhook pipeline, intent extraction, and 3s fallback right in your browser without ngrok!</p>
            </div>
          </div>

          {/* Customer Identity Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#8696A0] uppercase mb-1.5">Simulated Customer Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8696A0] uppercase mb-1.5">WhatsApp Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#111B21] text-sm font-mono text-[#E9EDEF] rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* 3-SECOND TIMEOUT SIMULATION TOGGLE */}
          <div className="p-4 rounded-2xl bg-[#111B21] border border-whatsapp-borderDark flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Simulate Slow AI (3.4s Latency Test)</h4>
                <p className="text-xs text-[#8696A0]">When checked, intentionally delays LLM response over 3s to prove our exact fallback hold message triggers!</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSimulateSlow(!simulateSlow)}
              className={`w-14 h-7 rounded-full transition-colors relative flex items-center px-1 focus:outline-none ${
                simulateSlow ? 'bg-amber-500' : 'bg-[#374248]'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                  simulateSlow ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Quick Scenario Presets */}
          <div>
            <label className="block text-xs font-semibold text-[#8696A0] uppercase mb-2">Quick Scenario Presets (Click to Auto-Fill & Test)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {presetQueries.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setInputText(preset.text);
                  }}
                  className="p-3 rounded-xl bg-[#111B21] hover:bg-[#2A3942] border border-whatsapp-borderDark text-left transition-all group flex flex-col justify-between"
                >
                  <span className="text-xs font-bold text-[#00E5FF] mb-1 flex items-center justify-between">
                    <span>{preset.label}</span>
                    <Play className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="text-[11px] text-[#8696A0] line-clamp-2">{preset.text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Simulated iPhone WhatsApp Mockup */}
      <div className="lg:col-span-6 flex justify-center">
        <div className="iphone-frame w-full max-w-md h-[640px] flex flex-col shadow-2xl relative bg-[#0B141A]">
          {/* Top Notch Bar */}
          <div className="bg-[#202C33] pt-3 pb-2 px-4 flex items-center justify-between border-b border-whatsapp-borderDark shadow-md z-10">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-[#00A884] flex items-center justify-center text-white font-bold text-xs">
                A
              </div>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-1">
                  Antigravity AI Sales Agent <CheckCheck className="w-3 h-3 text-[#00E5FF]" />
                </h4>
                <p className="text-[10px] text-[#25D366] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#25D366] animate-pulse" /> Online (Verified Business)
                </p>
              </div>
            </div>
            <div className="text-[10px] text-[#8696A0] font-mono bg-[#111B21] px-2 py-1 rounded-md">
              {simulateSlow ? '⚠️ 3.4s Slow Mode' : '⚡ <100ms Webhook Mode'}
            </div>
          </div>

          {/* Phone Screen Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 relative" style={{ backgroundImage: 'radial-gradient(#202C33 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            {simMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#8696A0]">
                <div className="w-12 h-12 rounded-full bg-[#202C33] flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6 text-[#00E5FF]" />
                </div>
                <p className="text-xs font-bold text-white">No simulated messages yet for {phone}</p>
                <p className="text-[11px] mt-1">Type a message below or click a Quick Scenario preset on the left to fire your first live webhook!</p>
              </div>
            ) : (
              simMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                const isFallback = msg.status === 'fallback_triggered';
                const isHuman = msg.sender === 'human_agent';

                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl p-3 shadow-md relative ${
                        isUser
                          ? 'whatsapp-bubble-outbound text-white rounded-tr-none shadow-[#00A884]/20'
                          : isHuman
                          ? 'bg-[#007AFF] text-white rounded-tl-none shadow-[#007AFF]/20'
                          : isFallback
                          ? 'bg-[#202C33] border-2 border-amber-500/80 text-amber-300 rounded-tl-none animate-pulse'
                          : 'whatsapp-bubble-inbound text-[#E9EDEF] rounded-tl-none border border-whatsapp-borderDark'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1 text-[10px] opacity-75 font-semibold">
                        <span>{isUser ? 'You (Customer)' : isHuman ? '👤 Human Override' : isFallback ? '⚡ Hold Message' : '🤖 Alex (AI Agent)'}</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap font-normal">{msg.content}</p>
                      {isUser && (
                        <div className="flex justify-end mt-1">
                          <CheckCheck className="w-3.5 h-3.5 text-white/90" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom WhatsApp Composer Mockup */}
          <form onSubmit={handleSendSimulatedMessage} className="p-3 bg-[#202C33] border-t border-whatsapp-borderDark flex items-center space-x-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type message as customer on WhatsApp..."
              className="flex-1 bg-[#2A3942] text-xs text-white rounded-full px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-[#25D366] placeholder-[#8696A0]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              className="w-10 h-10 rounded-full bg-[#00A884] hover:bg-[#25D366] text-white flex items-center justify-center disabled:opacity-40 transition-transform active:scale-95 shadow-md"
            >
              {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
