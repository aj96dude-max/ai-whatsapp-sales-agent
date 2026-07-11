import React, { useState } from 'react';
import { Settings, ShoppingBag, Key, Save, CheckCircle2, ShieldCheck, Sparkles, HelpCircle, Copy, Check } from 'lucide-react';
import { Product } from '../types.js';

interface CatalogSettingsProps {
  products: Product[];
  onSaveProduct: (p: Product) => Promise<void>;
  settings: Record<string, string>;
  onSaveSettings: (settings: Record<string, string>) => Promise<void>;
}

export const CatalogSettings: React.FC<CatalogSettingsProps> = ({
  products,
  onSaveProduct,
  settings,
  onSaveSettings
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'prompt' | 'apikeys'>('catalog');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [promptText, setPromptText] = useState(settings.system_prompt || '');
  const [timeoutMs, setTimeoutMs] = useState(settings.ai_fallback_timeout_ms || '3000');
  const [provider, setProvider] = useState(settings.llm_provider || 'mock');
  const [openaiKey, setOpenaiKey] = useState(settings.openai_api_key || '');
  const [geminiKey, setGeminiKey] = useState(settings.gemini_api_key || '');
  const [savedMessage, setSavedMessage] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleSavePrompt = async () => {
    await onSaveSettings({
      system_prompt: promptText,
      ai_fallback_timeout_ms: timeoutMs,
      llm_provider: provider,
      openai_api_key: openaiKey,
      gemini_api_key: geminiKey
    });
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handleCopyWebhookUrl = () => {
    navigator.clipboard.writeText('http://localhost:3001/api/webhook/whatsapp');
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex items-center space-x-2 bg-[#202C33] p-1.5 rounded-2xl border border-whatsapp-borderDark w-fit">
        <button
          onClick={() => setActiveSubTab('catalog')}
          className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${
            activeSubTab === 'catalog' ? 'bg-[#25D366] text-black shadow-md' : 'text-[#8696A0] hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Product Catalog & Pricing ({products.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('prompt')}
          className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${
            activeSubTab === 'prompt' ? 'bg-[#007AFF] text-white shadow-md' : 'text-[#8696A0] hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Personality & Prompt</span>
        </button>
        <button
          onClick={() => setActiveSubTab('apikeys')}
          className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${
            activeSubTab === 'apikeys' ? 'bg-[#2A3942] text-[#00E5FF] border border-[#00E5FF]/40' : 'text-[#8696A0] hover:text-white'
          }`}
        >
          <Key className="w-4 h-4" />
          <span>API Keys & Webhooks</span>
        </button>
      </div>

      {/* Sub-tab 1: Catalog */}
      {activeSubTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* List of Products */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#25D366]" /> Active Sales Products
            </h3>
            {products.map((prod) => (
              <div
                key={prod.id}
                onClick={() => setEditingProduct(prod)}
                className={`p-5 rounded-2xl bg-[#202C33] border transition-all cursor-pointer shadow-md ${
                  editingProduct?.id === prod.id ? 'border-[#00E5FF] bg-[#2A3942]/60' : 'border-whatsapp-borderDark hover:border-[#8696A0]'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="text-base font-extrabold text-white">{prod.name}</h4>
                    <span className="text-xs text-[#00E5FF] font-semibold">{prod.category}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-[#25D366] font-mono">
                      {prod.currency} ${prod.price}/mo
                    </span>
                    <div className="text-[10px] text-[#8696A0] font-semibold">{prod.stock_status}</div>
                  </div>
                </div>
                <p className="text-xs text-[#8696A0] leading-relaxed">{prod.description}</p>
                <div className="mt-3 pt-3 border-t border-whatsapp-borderDark flex items-center justify-between text-[11px] text-[#8696A0]">
                  <span>Key Features: <strong className="text-white">{prod.key_features}</strong></span>
                </div>
              </div>
            ))}
          </div>

          {/* Product Editor Form */}
          <div className="lg:col-span-5 p-6 rounded-3xl bg-[#202C33] border border-whatsapp-borderDark shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingProduct ? `Edit: ${editingProduct.name}` : 'Select a product on the left to edit'}
            </h3>
            {editingProduct && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onSaveProduct(editingProduct);
                  setEditingProduct(null);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#8696A0] mb-1">Product Name</label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                    className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#8696A0] mb-1">Price (/mo)</label>
                    <input
                      type="number"
                      value={editingProduct.price}
                      onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                      className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8696A0] mb-1">Stock Status</label>
                    <select
                      value={editingProduct.stock_status}
                      onChange={(e) => setEditingProduct({ ...editingProduct, stock_status: e.target.value as any })}
                      className="w-full bg-[#111B21] text-sm text-white rounded-xl px-3 py-2 border border-whatsapp-borderDark focus:outline-none"
                    >
                      <option value="In Stock">In Stock</option>
                      <option value="Limited Stock">Limited Stock</option>
                      <option value="Sold Out">Sold Out</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8696A0] mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={editingProduct.description}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8696A0] mb-1">Key Features (comma separated)</label>
                  <input
                    type="text"
                    value={editingProduct.key_features}
                    onChange={(e) => setEditingProduct({ ...editingProduct, key_features: e.target.value })}
                    className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#25D366] text-black font-bold text-sm hover:bg-[#128C7E] hover:text-white transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" /> Save Product Changes
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 2: Prompt */}
      {activeSubTab === 'prompt' && (
        <div className="p-6 rounded-3xl bg-[#202C33] border border-whatsapp-borderDark shadow-xl space-y-6 max-w-4xl">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#00E5FF]" /> AI Sales Agent Personality & System Instructions
            </h3>
            <p className="text-xs text-[#8696A0] mt-1">Configure your AI agent's persuasion guidelines, discount rules, and fallback timeout right here.</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#00E5FF] mb-2">
              System Prompt & Character Instructions
            </label>
            <textarea
              rows={8}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              className="w-full bg-[#111B21] text-sm text-[#E9EDEF] font-mono leading-relaxed rounded-2xl p-4 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF] shadow-inner"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                Fallback Timeout Threshold (milliseconds)
              </label>
              <input
                type="number"
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(e.target.value)}
                className="w-full bg-[#111B21] text-sm text-white font-mono rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-amber-400"
              />
              <p className="text-[11px] text-[#8696A0] mt-1">If LLM takes longer than this value (default `3000ms`), instant hold message triggers.</p>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#00E5FF] mb-2">
                Active LLM Reasoning Provider
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full bg-[#111B21] text-sm text-white rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none"
              >
                <option value="mock">🤖 Mock Engine (Instant Sandbox Reasoning - No API Key Needed)</option>
                <option value="openai">⚡ OpenAI GPT-4o / GPT-4o-mini</option>
                <option value="gemini">✨ Google Gemini 1.5 Flash</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-whatsapp-borderDark">
            {savedMessage ? (
              <span className="text-xs text-[#25D366] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> System instructions saved and applied live!
              </span>
            ) : <span />}
            <button
              onClick={handleSavePrompt}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#007AFF] to-[#00E5FF] text-white font-bold text-sm hover:opacity-90 transition-all shadow-lg flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Instructions
            </button>
          </div>
        </div>
      )}

      {/* Sub-tab 3: API Keys */}
      {activeSubTab === 'apikeys' && (
        <div className="p-6 rounded-3xl bg-[#202C33] border border-whatsapp-borderDark shadow-xl space-y-6 max-w-4xl">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Key className="w-5 h-5 text-[#00E5FF]" /> API Keys & Webhook Endpoint Configuration
            </h3>
            <p className="text-xs text-[#8696A0] mt-1">Hook up your Facebook Meta WhatsApp Business account and LLM provider credentials.</p>
          </div>

          {/* Webhook URL Display */}
          <div className="p-4 rounded-2xl bg-[#111B21] border border-[#007AFF]/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#00E5FF] uppercase">Your Live Webhook URL</span>
              <button
                onClick={handleCopyWebhookUrl}
                className="px-3 py-1 rounded-lg bg-[#2A3942] hover:bg-[#374248] text-xs text-white font-semibold flex items-center gap-1.5 transition-colors"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#25D366]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied!' : 'Copy Webhook URL'}</span>
              </button>
            </div>
            <p className="font-mono text-xs text-white bg-[#202C33] p-3 rounded-xl border border-whatsapp-borderDark select-all">
              http://localhost:3001/api/webhook/whatsapp
            </p>
            <p className="text-[11px] text-[#8696A0]">
              In Facebook Meta Developer Portal (App &rarr; WhatsApp &rarr; Configuration), enter this URL plus verify token (`antigravity_whatsapp_verify_token_123`).
            </p>
          </div>

          {/* API Key Inputs */}
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-[#8696A0] uppercase mb-1.5">OpenAI API Key (`sk-proj-...`)</label>
              <input
                type="password"
                placeholder="sk-proj-..."
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
                className="w-full bg-[#111B21] text-sm text-white font-mono rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8696A0] uppercase mb-1.5">Google Gemini API Key (`AIzaSy...`)</label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                className="w-full bg-[#111B21] text-sm text-white font-mono rounded-xl px-4 py-2.5 border border-whatsapp-borderDark focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-whatsapp-borderDark">
            <button
              onClick={handleSavePrompt}
              className="px-6 py-3 rounded-xl bg-[#25D366] text-black font-bold text-sm hover:bg-[#128C7E] hover:text-white transition-all shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Save & Verify Keys
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
