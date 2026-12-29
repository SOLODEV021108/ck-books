import React, { useState } from 'react';
import { X, Sparkles, Send } from 'lucide-react';
import type { BookItem } from '../types';
import { askBookAssistant, type AIMessage } from '../lib/aiAssistant';
import { useSettings } from '../contexts/SettingsContext';

interface Props {
  open: boolean;
  book?: BookItem | null;
  excerpt?: string;
  onClose: () => void;
}

export const AIAssistantDrawer: React.FC<Props> = ({ open, book, excerpt, onClose }) => {
  const { settings } = useSettings();
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const send = async (text = input) => {
    const prompt = text.trim();
    if (!prompt || busy) return;
    setInput('');
    const nextHist: AIMessage[] = [...messages, { role: 'user', content: prompt }];
    setMessages(nextHist);
    setBusy(true);
    try {
      const reply = await askBookAssistant(settings, prompt, book, messages, excerpt);
      setMessages([...nextHist, { role: 'assistant', content: reply }]);
    } catch (e: any) {
      setMessages([...nextHist, { role: 'assistant', content: `Error: ${e?.message || 'AI request failed.'}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-[90] w-96 max-w-full border-l nx-surface shadow-2xl flex flex-col">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <div>
            <h3 className="text-sm font-bold">AI Reading Assistant</h3>
            <p className="text-[11px] nx-muted uppercase">{settings.aiProvider} • Optional</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-4 h-4" /></button>
      </div>

      {book && (
        <div className="px-4 py-2 text-xs border-b border-white/10 nx-surface-2 truncate">
          Context: <span className="font-semibold text-emerald-400">{book.title}</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
        {messages.length === 0 && (
          <div className="space-y-2 text-xs nx-muted">
            <p>Ask for book recommendations, vocabulary explanations, study notes, or a reading plan. Configure Gemini, OpenAI, or local Ollama in <strong>Settings → AI</strong>.</p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {['Recommend 5 similar books', 'Create a 2-week reading plan', 'Explain key themes', 'Suggest similar authors'].map((q) => (
                <button key={q} onClick={() => send(q)} className="px-2.5 py-1 rounded-full border nx-surface-2 hover:border-emerald-500 text-left cursor-pointer">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`p-3 rounded-xl whitespace-pre-wrap leading-relaxed ${m.role === 'user' ? 'bg-emerald-500/20 border border-emerald-500/30 ml-8' : 'nx-surface-2 border mr-4'}`}>
            {m.content}
          </div>
        ))}
        {busy && <div className="p-3 rounded-xl nx-surface-2 border text-xs nx-muted">Thinking…</div>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-3 border-t border-white/10 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about books, themes, or vocab…"
          className="flex-1 rounded-xl border nx-surface-2 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />
        <button disabled={busy} className="p-2.5 rounded-xl nx-accent-bg cursor-pointer disabled:opacity-50"><Send className="w-4 h-4" /></button>
      </form>
    </div>
  );
};
