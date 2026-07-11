import React from 'react';
import { MessageSquare, Users, Smartphone, Settings, Zap, ShieldCheck, Sun, Moon, Sparkles } from 'lucide-react';

interface HeaderProps {
  activeTab: 'chat' | 'crm' | 'simulator' | 'settings';
  setActiveTab: (tab: 'chat' | 'crm' | 'simulator' | 'settings') => void;
  sseConnected: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  sseConnected,
  theme,
  toggleTheme
}) => {
  return (
    <header className="border-b border-whatsapp-borderDark bg-[#111B21]/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#25D366] to-[#128C7E] shadow-lg shadow-[#25D366]/20">
              <MessageSquare className="w-6 h-6 text-white fill-white/20" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#00E5FF] flex items-center justify-center shadow-sm">
                <Sparkles className="w-2.5 h-2.5 text-[#111B21]" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                  AI WhatsApp <span className="text-[#00E5FF] font-extrabold">Sales Agent</span>
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-[#007AFF]/20 text-[#00E5FF] rounded-full border border-[#007AFF]/30">
                  v1.0 Pro
                </span>
              </div>
              <p className="text-xs text-[#8696A0]">Sub-second intent routing & 3s fallback protection</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center space-x-1 bg-[#202C33] p-1 rounded-xl border border-whatsapp-borderDark">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'chat'
                  ? 'bg-[#25D366] text-white shadow-md shadow-[#25D366]/20'
                  : 'text-[#8696A0] hover:text-white hover:bg-[#2A3942]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Live Chat</span>
            </button>
            <button
              onClick={() => setActiveTab('crm')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'crm'
                  ? 'bg-[#007AFF] text-white shadow-md shadow-[#007AFF]/20'
                  : 'text-[#8696A0] hover:text-white hover:bg-[#2A3942]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Sales CRM</span>
            </button>
            <button
              onClick={() => setActiveTab('simulator')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'simulator'
                  ? 'bg-gradient-to-r from-[#00E5FF] to-[#007AFF] text-white shadow-md shadow-[#00E5FF]/20'
                  : 'text-[#8696A0] hover:text-white hover:bg-[#2A3942]'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Sandbox Simulator</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'settings'
                  ? 'bg-[#2A3942] text-white border border-[#374248]'
                  : 'text-[#8696A0] hover:text-white hover:bg-[#2A3942]'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Settings & Catalog</span>
            </button>
          </nav>

          {/* Right Status & Controls */}
          <div className="flex items-center space-x-3">
            {/* SSE Live Connection Chip */}
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-[#202C33] border border-whatsapp-borderDark text-xs font-medium">
              <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-[#25D366] animate-pulse' : 'bg-red-500'}`} />
              <span className={sseConnected ? 'text-[#25D366]' : 'text-red-400'}>
                {sseConnected ? 'Live Stream Active' : 'Reconnecting...'}
              </span>
            </div>

            {/* Mode Badge */}
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#007AFF]/15 border border-[#007AFF]/30 text-xs text-[#00E5FF]">
              <Zap className="w-3.5 h-3.5" />
              <span>Low-Latency Webhook</span>
            </div>

            {/* Theme Toggle Switch */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-[#202C33] border border-whatsapp-borderDark text-[#8696A0] hover:text-white hover:bg-[#2A3942] transition-colors"
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#007AFF]" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
