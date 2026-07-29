import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Send, RefreshCw } from 'lucide-react';
import api from '../lib/api';
import type { ChatMessage } from '../types';

const SUGGESTED = [
  "How am I doing overall?",
  "What's my strongest habit?",
  "Where should I focus this week?",
  "I need some motivation 🌸",
  "Why am I skipping goals?",
];

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadHistory(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  const loadHistory = async () => {
    try { const r = await api.get('/ai/history'); setMessages(r.data.messages); }
    finally { setHistoryLoaded(true); }
  };

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: msg, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setTyping(true);

    try {
      const res = await api.post('/ai/chat', { message: msg });
      setTyping(false);
      setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'assistant', content: res.data.response, createdAt: new Date().toISOString() }]);
    } catch {
      setTyping(false);
      setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'assistant', content: "Sorry, I couldn't connect right now. Make sure the backend is running! 🌸", createdAt: new Date().toISOString() }]);
    } finally { setLoading(false); inputRef.current?.focus(); }
  };

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 p-5 border-b border-shizuku-border bg-white">
        <div className="relative">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-shizuku-border-strong">
            <img src="/shizuku-companion.png" alt="Shizuku" className="w-full h-full object-cover" />
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-white" />
        </div>
        <div>
          <p className="text-shizuku-ink font-bold text-sm font-display">Shizuku-chan</p>
          <p className="text-green-500 text-xs font-medium">Online · Reading your data</p>
        </div>
        <button onClick={loadHistory}
          className="ml-auto p-2 rounded-lg hover:bg-shizuku-pink-soft text-shizuku-ink-light hover:text-shizuku-pink transition-all">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-shizuku-bg">
        {historyLoaded && messages.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="text-center py-10">
            <motion.div
              animate={{ y: [0,-8,0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-28 h-28 mx-auto mb-4"
            >
              <img src="/shizuku-companion.png" alt="Shizuku" className="w-full h-full object-contain drop-shadow-md" />
            </motion.div>
            <h3 className="text-shizuku-ink font-display font-bold mb-1">Konnichiwa! I'm Shizuku-chan 🌸</h3>
            <p className="text-shizuku-ink-mid text-sm max-w-xs mx-auto">
              I've read all your consistency data. Ask me anything about your progress or patterns.
            </p>
          </motion.div>
        )}

        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          return (
            <motion.div key={msg.id}
              initial={i === messages.length - 1 ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'} items-end gap-2`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full overflow-hidden border border-shizuku-border shrink-0">
                  <img src="/shizuku-companion.png" alt="S" className="w-full h-full object-cover" />
                </div>
              )}
              <div className={`max-w-[72%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
                ${isUser ? 'text-white rounded-br-sm' : 'bg-white border border-shizuku-border text-shizuku-ink rounded-bl-sm shadow-card'}`}
                style={isUser ? { background: 'linear-gradient(135deg, #d946ef, #a855f7)' } : {}}
              >
                {msg.content}
              </div>
            </motion.div>
          );
        })}

        {typing && (
          <div className="flex items-end gap-2">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-shizuku-border shrink-0">
              <img src="/shizuku-companion.png" alt="S" className="w-full h-full object-cover" />
            </div>
            <div className="bg-white border border-shizuku-border rounded-2xl rounded-bl-sm px-4 py-3 shadow-card">
              <div className="flex gap-1 items-center">
                {[0,1,2].map(i => (
                  <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-shizuku-pink"
                    animate={{ y: [0,-4,0] }} transition={{ duration: 0.7, repeat: Infinity, delay: i*0.15 }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts (only on empty chat) */}
      {messages.length === 0 && historyLoaded && (
        <div className="px-5 pb-2 bg-shizuku-bg">
          <p className="text-shizuku-ink-light text-xs font-semibold mb-2 uppercase tracking-wide">Quick start</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map(p => (
              <button key={p} onClick={() => sendMessage(p)}
                className="text-xs px-3 py-1.5 rounded-full border border-shizuku-border bg-white text-shizuku-ink-mid hover:border-shizuku-border-strong hover:text-shizuku-pink hover:bg-shizuku-pink-soft transition-all">
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 bg-white border-t border-shizuku-border">
        <div className="flex gap-2 items-center bg-shizuku-bg rounded-xl border border-shizuku-border p-2">
          <input ref={inputRef}
            type="text"
            placeholder="Ask Shizuku-chan anything about your consistency..."
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            disabled={loading}
            className="flex-1 bg-transparent text-shizuku-ink placeholder-shizuku-ink-light text-sm outline-none px-2 py-1"
          />
          <button onClick={() => sendMessage()} disabled={!input.trim() || loading}
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 disabled:opacity-40 transition-all hover:scale-105 disabled:hover:scale-100"
            style={{ background: 'linear-gradient(135deg, #d946ef, #a855f7)' }}>
            <Send className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
        <p className="text-shizuku-ink-light text-xs text-center mt-2">
          Shizuku reads your real goal data to give contextual responses
        </p>
      </div>
    </div>
  );
};

export default ChatPage;
