import React, { useState } from 'react';
import { Users, Search, Phone, ExternalLink, Flame, DollarSign, Clock, ShieldCheck } from 'lucide-react';
import { Conversation } from '../types.js';

interface LeadCRMTableProps {
  conversations: Conversation[];
  onSelectConvo: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: 'Cold' | 'Warm' | 'Hot' | 'Closed') => void;
}

export const LeadCRMTable: React.FC<LeadCRMTableProps> = ({
  conversations,
  onSelectConvo,
  onUpdateStatus
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = conversations.filter(c => {
    const matchSearch = c.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone_number.includes(searchTerm);
    if (statusFilter === 'all') return matchSearch;
    return matchSearch && c.lead_status.toLowerCase() === statusFilter.toLowerCase();
  });

  return (
    <div className="space-y-6">
      {/* Header & Stats Banner */}
      <div className="p-6 rounded-2xl bg-[#202C33] border border-whatsapp-borderDark flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-[#00E5FF]" /> Sales Lead CRM & Pipeline
          </h2>
          <p className="text-xs text-[#8696A0] mt-1">Track high-intent customers, estimated budgets, and conversion progress extracted by the AI.</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> Hot Leads: {conversations.filter(c => c.lead_status === 'Hot').length}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-[#25D366]/15 border border-[#25D366]/30 text-[#25D366] text-xs font-bold flex items-center gap-1.5">
            <DollarSign className="w-4 h-4" /> Closed Won: {conversations.filter(c => c.lead_status === 'Closed').length}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8696A0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search CRM by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#202C33] text-sm text-white rounded-xl pl-10 pr-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
          />
        </div>
        <div className="flex items-center space-x-2 text-xs font-semibold w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0">
          {['all', 'Hot', 'Warm', 'Cold', 'Closed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4 py-2 rounded-xl transition-all capitalize ${
                statusFilter === s
                  ? 'bg-[#007AFF] text-white shadow-md shadow-[#007AFF]/20'
                  : 'bg-[#202C33] text-[#8696A0] hover:text-white border border-whatsapp-borderDark'
              }`}
            >
              {s === 'all' ? 'All Leads' : `${s} Leads`}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[#202C33]/80 border border-whatsapp-borderDark overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-whatsapp-borderDark bg-[#111B21]/60 text-[#8696A0] text-xs font-bold uppercase tracking-wider">
                <th className="py-4 px-6">Lead Name / Contact</th>
                <th className="py-4 px-6">Phone Number</th>
                <th className="py-4 px-6">Est. Budget / Tier</th>
                <th className="py-4 px-6">Pipeline Status</th>
                <th className="py-4 px-6">Handling Mode</th>
                <th className="py-4 px-6">Last Activity</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-whatsapp-borderDark text-sm">
              {filtered.map((convo) => (
                <tr key={convo.id} className="hover:bg-[#2A3942]/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#128C7E] to-[#25D366] flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {convo.customer_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {convo.customer_name}
                          {convo.unread_count > 0 && (
                            <span className="w-2 h-2 rounded-full bg-[#00E5FF]" title="Unread Message" />
                          )}
                        </div>
                        <div className="text-xs text-[#8696A0] truncate max-w-xs italic">
                          "{convo.last_message_text}"
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-mono text-xs text-[#E9EDEF]">
                    <div className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#25D366]" /> {convo.phone_number}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="px-2.5 py-1 rounded-lg bg-[#111B21] border border-whatsapp-borderDark text-xs font-semibold text-[#00E5FF]">
                      {convo.budget || 'Undetermined'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <select
                      value={convo.lead_status}
                      onChange={(e) => onUpdateStatus(convo.id, e.target.value as any)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none cursor-pointer ${
                        convo.lead_status === 'Hot'
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/40'
                          : convo.lead_status === 'Warm'
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                          : convo.lead_status === 'Closed'
                          ? 'bg-[#25D366]/15 text-[#25D366] border-[#25D366]/40'
                          : 'bg-[#2A3942] text-[#8696A0] border-[#374248]'
                      }`}
                    >
                      <option value="Cold" className="bg-[#202C33] text-white">Cold</option>
                      <option value="Warm" className="bg-[#202C33] text-white">Warm</option>
                      <option value="Hot" className="bg-[#202C33] text-white">Hot 🔥</option>
                      <option value="Closed" className="bg-[#202C33] text-white">Closed Won 💰</option>
                    </select>
                  </td>
                  <td className="py-4 px-6">
                    {convo.is_human_takeover === 1 ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#007AFF]/20 text-[#00E5FF] border border-[#007AFF]/40 text-xs font-bold flex items-center gap-1 w-fit">
                        👤 Human Override
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#25D366]/15 text-[#25D366] border border-[#25D366]/30 text-xs font-bold flex items-center gap-1 w-fit">
                        🤖 AI Auto-Response
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-xs text-[#8696A0]">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(convo.last_message_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => onSelectConvo(convo.id)}
                      className="px-4 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#128C7E] text-black hover:text-white font-bold text-xs transition-all inline-flex items-center gap-1 shadow-md"
                    >
                      <span>Open Chat</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
