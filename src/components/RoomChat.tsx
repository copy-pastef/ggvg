import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare, Crown } from 'lucide-react';
import { ChatMessage, ReactionEvent, User } from '../types';

interface RoomChatProps {
  messages: ChatMessage[];
  reactions: ReactionEvent[];
  currentUser: User | null;
  onSendMessage: (text: string) => void;
  onSendReaction: (emoji: string) => void;
}

const EMOJIS = ['❤️', '🔥', '🎉', '🎧', '👏', '💃', '🕺', '🚀', '⭐', '😭'];

export const RoomChat: React.FC<RoomChatProps> = ({
  messages,
  reactions,
  currentUser,
  onSendMessage,
  onSendReaction
}) => {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
  };

  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xl shadow-slate-200/50 flex flex-col h-full text-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
            <MessageSquare className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900">Room Chat & Live Reactions</h3>
        </div>
      </div>

      {/* Floating Emoji Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 custom-scrollbar">
        {EMOJIS.map(emoji => (
          <button
            key={emoji}
            onClick={() => onSendReaction(emoji)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-violet-100 rounded-xl text-sm border border-slate-200 hover:scale-110 active:scale-95 transition shrink-0"
            title={`Send ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Active Floating Reaction Bubbles */}
      <div className="relative h-6 overflow-hidden mb-1">
        <div className="flex items-center gap-2 overflow-hidden">
          {reactions.slice(-4).map(r => (
            <span
              key={r.id}
              className="text-xs font-bold bg-violet-100 border border-violet-200 px-2.5 py-0.5 rounded-full text-violet-900 animate-in fade-in slide-in-from-bottom-2"
            >
              {r.userName}: {r.emoji}
            </span>
          ))}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-2 max-h-[220px] sm:max-h-[260px] pr-1 custom-scrollbar text-xs">
        {messages.length === 0 ? (
          <div className="text-center py-6 text-slate-400 font-medium">
            Say hello to everyone listening together! 👋
          </div>
        ) : (
          messages.map(msg => {
            const isMe = msg.userId === currentUser?.id;
            return (
              <div
                key={msg.id}
                className={`p-2.5 rounded-2xl max-w-[90%] ${
                  isMe
                    ? 'ml-auto bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                    : 'mr-auto bg-slate-100 border border-slate-200 text-slate-800'
                }`}
              >
                <div className={`flex items-center gap-1.5 font-extrabold mb-0.5 text-[11px] ${
                  isMe ? 'text-violet-100' : 'text-slate-600'
                }`}>
                  <span>{msg.userName}</span>
                  {msg.isHost && <Crown className="w-3 h-3 text-amber-400 fill-current inline" />}
                  <span className={`text-[9px] font-normal ml-auto ${isMe ? 'text-violet-200' : 'text-slate-400'}`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="break-words text-xs font-medium">{msg.text}</p>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Send Form */}
      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition"
        />
        <button
          type="submit"
          disabled={!inputText.trim()}
          className="p-2.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
