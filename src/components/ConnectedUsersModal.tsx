import React from 'react';
import { Users, Crown } from 'lucide-react';
import { User } from '../types';

interface ConnectedUsersModalProps {
  users: User[];
  hostId: string;
  currentUser: User | null;
  onClose: () => void;
}

export const ConnectedUsersModal: React.FC<ConnectedUsersModalProps> = ({
  users,
  hostId,
  currentUser,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-slate-800 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-900">Listeners</h3>
              <p className="text-xs font-semibold text-slate-500">{users.length} connected in room</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold transition flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
          {users.map(u => {
            const isHost = u.id === hostId;
            const isMe = u.id === currentUser?.id;
            return (
              <div
                key={u.id}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-200"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl p-1.5 bg-slate-100 rounded-xl">{u.avatar || '🎧'}</span>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                      <span>{u.name}</span>
                      {isMe && <span className="text-[10px] text-violet-600">(You)</span>}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Joined {new Date(u.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {isHost && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                    <Crown className="w-3.5 h-3.5 text-amber-600 fill-current" />
                    <span>Host</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
