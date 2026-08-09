import React, { useState } from 'react';
import { Music2, Copy, Check, Share2, Users, Crown } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  roomId?: string;
  currentUser?: User | null;
  connectedCount?: number;
  isConnected?: boolean;
  onOpenShare?: () => void;
  onOpenUsers?: () => void;
  onUpdateUser?: (updated: { name: string; avatar: string }) => void;
}

const AVATARS = ['🎧', '🎵', '⚡', '🔥', '👾', '🚀', '🌟', '🎸', '🎹', '🍩'];

export const Header: React.FC<HeaderProps> = ({
  roomId,
  currentUser,
  connectedCount = 1,
  isConnected = true,
  onOpenShare,
  onOpenUsers,
  onUpdateUser
}) => {
  const [copied, setCopied] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editAvatar, setEditAvatar] = useState(currentUser?.avatar || '🎧');

  const copyRoomLink = () => {
    if (!roomId) return;
    const link = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateUser && editName.trim()) {
      onUpdateUser({ name: editName.trim(), avatar: editAvatar });
    }
    setShowProfileModal(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 text-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a href="/" className="flex items-center gap-2.5 group transition">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform text-white">
            <Music2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-violet-700 via-indigo-600 to-purple-700 bg-clip-text text-transparent">
                SYNCROOM
              </span>
              <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">
                MUSIC
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 hidden sm:block">Listen Together in Real-Time</p>
          </div>
        </a>

        {/* Room Info & Controls (If in a room) */}
        {roomId && (
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Room ID Pill */}
            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs">
              <span className="text-slate-500 font-bold px-2 text-[11px] hidden sm:inline">ROOM</span>
              <span className="font-mono font-bold text-violet-700 px-1.5">{roomId}</span>
              <button
                onClick={copyRoomLink}
                title="Copy Share Link"
                className="p-1.5 hover:bg-white rounded-lg text-slate-500 hover:text-slate-900 transition flex items-center gap-1 shadow-2xl"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 font-bold" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Connected Users Button */}
            <button
              onClick={onOpenUsers}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition"
            >
              <Users className="w-3.5 h-3.5 text-violet-600" />
              <span>{connectedCount}</span>
              <span className="hidden sm:inline">online</span>
            </button>

            {/* Share Room Button */}
            <button
              onClick={onOpenShare}
              className="flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-violet-500/20 transition active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        )}

        {/* User Identity & Connection Status */}
        <div className="flex items-center gap-2">
          {/* Connection Dot */}
          <div className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600">
            {isConnected ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="hidden md:inline text-emerald-700">Synced</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span className="hidden md:inline text-amber-700">Reconnecting...</span>
              </>
            )}
          </div>

          {/* User Avatar Button */}
          {currentUser && (
            <button
              onClick={() => {
                setEditName(currentUser.name);
                setEditAvatar(currentUser.avatar);
                setShowProfileModal(true);
              }}
              className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 transition"
              title="Edit Profile"
            >
              <span className="text-base">{currentUser.avatar}</span>
              <span className="text-xs font-bold text-slate-800 max-w-[90px] truncate hidden sm:inline">
                {currentUser.name}
              </span>
              {currentUser.isHost && (
                <span title="Room Host" className="text-amber-500">
                  <Crown className="w-3.5 h-3.5 fill-current" />
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="font-extrabold text-lg text-slate-900 mb-4">Your Listener Identity</h3>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">Choose Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATARS.map(av => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setEditAvatar(av)}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition ${
                        editAvatar === av ? 'bg-violet-600 text-white shadow-md' : 'bg-slate-100 hover:bg-slate-200'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Display Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  maxLength={24}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-md transition"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
