import React, { useState } from 'react';
import { Music2, Users, Sparkles, ArrowRight, Disc, PlusCircle, LogIn, Radio, Headphones, ShieldCheck, Heart } from 'lucide-react';
import { User } from '../types';

interface HomePageProps {
  onCreateRoom: (user: Partial<User>) => void;
  onJoinRoom: (roomId: string, user: Partial<User>) => void;
  initialRoomId?: string;
}

const AVATARS = ['🎧', '🎵', '⚡', '🔥', '👾', '🚀', '🌟', '🎸', '🎹', '🍩'];

export const HomePage: React.FC<HomePageProps> = ({ onCreateRoom, onJoinRoom, initialRoomId = '' }) => {
  const [userName, setUserName] = useState('');
  const [avatar, setAvatar] = useState('🎧');
  const [joinInput, setJoinInput] = useState(initialRoomId);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    onCreateRoom({
      name: userName.trim() || 'Room Host',
      avatar
    });
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinInput.trim()) return;
    setIsJoining(true);
    onJoinRoom(joinInput.trim().toUpperCase(), {
      name: userName.trim() || 'Listener',
      avatar
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-between p-4 sm:p-8 selection:bg-violet-500 selection:text-white font-sans">
      {/* Subtle Color Mesh Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-violet-200/50 via-indigo-200/30 to-purple-200/40 rounded-full blur-3xl -translate-y-1/2" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-gradient-to-tr from-indigo-200/40 via-pink-200/30 to-violet-100/50 rounded-full blur-3xl translate-y-1/2" />
      </div>

      {/* Header Bar */}
      <header className="relative z-10 max-w-5xl mx-auto w-full flex items-center justify-between pt-2 pb-6 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
            <Music2 className="w-6 h-6" />
          </div>
          <div>
            <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-violet-700 via-indigo-600 to-purple-700 bg-clip-text text-transparent">
              SYNCROOM
            </span>
            <span className="block text-[11px] font-medium text-slate-500 tracking-wider uppercase">
              Real-Time Synchronized Music
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white/80 backdrop-blur-sm border border-slate-200 px-3.5 py-1.5 rounded-full shadow-sm">
          <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
          <span>Multi-Device Sync Active</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 max-w-4xl mx-auto w-full my-auto py-8">
        {/* Title Section with Vibrant Front Color Grading */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-100 border border-violet-200 text-violet-800 text-xs font-bold mb-4 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-violet-600" />
            <span>Direct Audio Playback • All Phones Play Together</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
            Listen to Songs Together in{' '}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-600 bg-clip-text text-transparent">
              Perfect Lockstep
            </span>
          </h1>
          <p className="text-slate-600 text-base max-w-xl mx-auto leading-relaxed">
            Click Play on your phone and the music plays on everyone's device simultaneously in real time.
          </p>
        </div>

        {/* Profile / Avatar Quick Selection */}
        <div className="bg-white/90 border border-slate-200 rounded-2xl p-5 mb-8 shadow-sm backdrop-blur-sm max-w-2xl mx-auto">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Choose Your Name & Avatar
          </label>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar shrink-0">
              {AVATARS.map(av => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center shrink-0 transition-all ${
                    avatar === av
                      ? 'bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20 scale-105'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Your Name (e.g. Alex)"
              value={userName}
              onChange={e => setUserName(e.target.value)}
              maxLength={20}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition"
            />
          </div>
        </div>

        {/* Two Core Options: CREATE ROOM & JOIN ROOM */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          {/* Option 1: Create Room */}
          <div className="bg-white border-2 border-violet-200 hover:border-violet-400 rounded-3xl p-6 shadow-xl shadow-violet-500/5 hover:shadow-violet-500/10 transition-all duration-200 flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>

              <div className="inline-block px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 font-bold text-[11px] uppercase tracking-wider mb-2">
                Option 1
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-2">Create Room</h2>
              <p className="text-slate-500 text-xs leading-relaxed mb-6">
                Start a new music room as the Host. Add songs, play music, and share the room link with friends!
              </p>
            </div>

            <button
              onClick={handleCreate}
              disabled={isCreating}
              className="w-full py-3.5 px-5 bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-violet-600/25 transition active:scale-[0.98] flex items-center justify-center gap-2 group-hover:gap-3"
            >
              <Disc className="w-4 h-4 animate-spin-slow" />
              <span>{isCreating ? 'Creating Room...' : 'Create Room Now'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Option 2: Join Room */}
          <div className="bg-white border-2 border-slate-200 hover:border-indigo-400 rounded-3xl p-6 shadow-xl shadow-slate-500/5 hover:shadow-indigo-500/10 transition-all duration-200 flex flex-col justify-between group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <LogIn className="w-6 h-6" />
              </div>

              <div className="inline-block px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-bold text-[11px] uppercase tracking-wider mb-2">
                Option 2
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-2">Join Room</h2>
              <p className="text-slate-500 text-xs leading-relaxed mb-4">
                Enter a 6-character room code from your friend to join their synchronized listening session.
              </p>

              <form onSubmit={handleJoin} className="space-y-3">
                <input
                  type="text"
                  placeholder="Enter Room Code (e.g. ABCD12)"
                  value={joinInput}
                  onChange={e => setJoinInput(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-violet-700 placeholder-slate-400 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
                <button
                  type="submit"
                  disabled={!joinInput.trim() || isJoining}
                  className="w-full py-3.5 px-5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-md transition active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4 text-violet-400" />
                  <span>{isJoining ? 'Joining Room...' : 'Join Existing Room'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <Headphones className="w-5 h-5 text-violet-600 mx-auto mb-2" />
            <h3 className="font-bold text-slate-900 text-xs mb-1">Direct HTML5 Audio</h3>
            <p className="text-[11px] text-slate-500">Fast, reliable playback on iOS & Android phones without iframe blocks.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <Radio className="w-5 h-5 text-indigo-600 mx-auto mb-2" />
            <h3 className="font-bold text-slate-900 text-xs mb-1">Live Sync Lockstep</h3>
            <p className="text-[11px] text-slate-500">Automated sub-second latency tracking keeps all devices playing in sync.</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <Users className="w-5 h-5 text-pink-600 mx-auto mb-2" />
            <h3 className="font-bold text-slate-900 text-xs mb-1">Room Chat & Reactions</h3>
            <p className="text-[11px] text-slate-500">React with floating emojis and chat with everyone in the room in real time.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center text-xs text-slate-500 py-4 border-t border-slate-200/60 mt-8">
        SyncRoom Music • Synchronized Audio Player for All Phones
      </footer>
    </div>
  );
};
