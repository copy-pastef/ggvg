import React, { useState, useEffect, useRef } from 'react';
import { ReactionEvent, ChatMessage } from '../types';
import { MessageSquare, Send, Heart, Flame, Music, Sparkles, Smile } from 'lucide-react';

interface ReactionsChatProps {
  reactions: ReactionEvent[];
  messages: ChatMessage[];
  onSendReaction: (emoji: string) => void;
  onSendMessage: (text: string) => void;
}

const EMOJIS = ['❤️', '🔥', '🎵', '🎉', '👏', '🎧', '⚡', '💃'];

export const ReactionsChat: React.FC<ReactionsChatProps> = ({
  reactions,
  messages,
  onSendReaction,
  onSendMessage
}) => {
  const [chatText, setChatText] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'reactions'>('chat');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendMessage(chatText.trim());
    setChatText('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl text-slate-100 flex flex-col h-full max-h-[420px] relative overflow-hidden">
      {/* Floating Reaction Emojis Animation Overlay */}
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
        {reactions.slice(-10).map(r => (
          <div
            key={r.id}
            className="absolute bottom-16 text-3xl animate-float-up opacity-0"
            style={{
              left: `${15 + (Math.sin(r.timestamp) * 35 + 35)}%`,
              animationDuration: '2.5s'
            }}
          >
            {r.emoji}
          </div>
        ))}
      </div>

      {/* Header Tabs */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-violet-600/20 text-violet-400">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-base text-white">Room Chat & Reactions</h3>
        </div>

        {/* Reaction Quick Bar */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {EMOJIS.slice(0, 5).map(e => (
            <button
              key={e}
              onClick={() => onSendReaction(e)}
              className="w-7 h-7 hover:bg-slate-800 rounded-lg text-sm flex items-center justify-center transition active:scale-125"
              title={`Send ${e}`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Feed */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar mb-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs text-center py-8">
            <Smile className="w-8 h-8 mb-2 text-slate-600" />
            <p>No messages yet.</p>
            <p className="text-[11px] text-slate-600">Say hi or tap an emoji to share the vibe!</p>
          </div>
        ) : (
          messages.map(m => (
            <div key={m.id} className="p-2 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs">
              <div className="flex items-center justify-between mb-0.5">
                <span className={`font-bold ${m.isHost ? 'text-amber-400' : 'text-violet-300'}`}>
                  {m.userName} {m.isHost && '👑'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-slate-200 break-words">{m.text}</p>
            </div>
          ))
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={handleSend} className="flex gap-2 pt-2 border-t border-slate-800">
        <input
          type="text"
          value={chatText}
          onChange={e => setChatText(e.target.value)}
          placeholder="Send a message to listeners..."
          maxLength={200}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
        />
        <button
          type="submit"
          disabled={!chatText.trim()}
          className="px-3.5 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-xl text-xs font-semibold shadow-md transition"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
