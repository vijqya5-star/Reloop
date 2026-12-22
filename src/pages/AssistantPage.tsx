import React, { useState } from 'react';
import { Bot, Send, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DemoBadge } from '../components/common/DemoBadge';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  demo?: boolean;
}

const SUGGESTIONS = [
  'Can I recycle a greasy pizza box?',
  'Where should old AA batteries go?',
  'How do I dispose of paint with liquid left?',
  'What can I do with raw wood offcuts?',
];

export function AssistantPage() {
  const { activeRegion, serverConfig, itemsDb } = useApp();
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: `Hi! I'm your Eco Assistant for ${activeRegion.name}. Ask how to sort an item or plan reuse — always remember rules vary locally.`,
      demo: !serverConfig.aiConnected,
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text) return;
    const nextMsgs: ChatMsg[] = [...messages, { role: 'user', text }];
    setMessages(nextMsgs);
    setInput('');
    setTyping(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMsgs.map((m) => ({ role: m.role, text: m.text })),
          regionId: activeRegion.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Honest demo fallback matching offline database when AI is not connected
        const lower = text.toLowerCase();
        const hit = itemsDb.find(
          (i) =>
            lower.includes(i.name.toLowerCase()) ||
            i.aliases.some((a) => a.length > 2 && lower.includes(a.toLowerCase()))
        );
        const reply = hit
          ? `[Demo offline answer] ${hit.name} → ${hit.stream}. Prepare: ${hit.prepare.join(' ')} (${activeRegion.name} guidance — check your local rules.)`
          : `[Demo assistant — AI not connected] I'm not sure about that specific question without a live AI model. Try searching our offline database of ${itemsDb.length} items in Smart Sort, and check your local municipality rules.`;
        setMessages((prev) => [...prev, { role: 'assistant', text: reply, demo: true }]);
        return;
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Network unreachable right now. Try searching offline items inside Smart Sort.',
          demo: true,
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">Eco Assistant</h1>
            {!serverConfig.aiConnected && <DemoBadge label="Demo assistant" />}
          </div>
          <p className="text-sm text-[var(--theme-text-muted)] mt-1">
            Context-aware for {activeRegion.name}. Always verify hazardous &amp; local rules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMessages(messages.slice(0, 1))}
          className="px-3 py-2 rounded-xl surface-card text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear chat
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => send(q)}
            className="px-3 py-1.5 rounded-xl surface-card text-xs font-medium hover:border-[var(--theme-primary)]/40 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="surface-card rounded-3xl p-4 sm:p-6 space-y-4 min-h-[380px] flex flex-col justify-between">
        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[var(--color-brand-dark)] text-[var(--color-accent)]'
                    : 'bg-[var(--theme-bg)] text-[var(--theme-text)] border border-[var(--theme-border)]'
                }`}
              >
                {m.role === 'assistant' && (
                  <p className="text-[11px] font-semibold text-[var(--theme-primary)] mb-1 inline-flex items-center gap-1">
                    <Bot className="w-3.5 h-3.5" /> Assistant {m.demo ? '(Demo)' : ''}
                  </p>
                )}
                <p>{m.text}</p>
              </div>
            </div>
          ))}
          {typing && (
            <p className="text-xs text-[var(--theme-text-muted)] px-2">Thinking…</p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2 pt-3 border-t border-[var(--theme-border)]"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask where something goes…"
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--theme-bg)] border border-[var(--theme-border)] text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || typing}
            className="px-4 py-2.5 rounded-xl bg-[var(--color-brand-dark)] text-[var(--color-accent)] text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
