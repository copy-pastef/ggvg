import React from 'react';
import { User } from '../types';
import { Users, Crown } from 'lucide-react';

interface ConnectedUsersProps {
  users: User[];
  currentUserId?: string;
  isHost: boolean;
  onTransferHost?: (userId: string) => void;
}

export const ConnectedUsers: React.FC<ConnectedUsersProps> = ({
  users,
  currentUserId,
  isHost,
  onTransferHost
}) => {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xl shadow-slate-200/50 text-slate-800 flex flex-col">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900">Listeners</h3>
            <p className="text-xs font-semibold text-slate-500">{users.length} connected now</p>
          </div>
        </div>
      </div>

      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
        {users.map(u => {
          const isYou = u.id === currentUserId;
          return (
            <div
              key={u.id}
              className={`flex items-center justify-between p-2.5 rounded-2xl border transition ${
                u.isHost
                  ? 'bg-amber-50 border-amber-300 shadow-sm'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shadow-sm shrink-0 bg-slate-100 border border-slate-200"
                >
                  {u.avatar || '🎧'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 truncate">{u.name}</span>
                    {isYou && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-slate-200 text-slate-700">
                        You
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Listening</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {u.isHost && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                    <Crown className="w-3.5 h-3.5 text-amber-600 fill-current" />
                    Host
                  </span>
                )}

                {/* Transfer Host option for Host */}
                {isHost && !u.isHost && onTransferHost && (
                  <button
                    onClick={() => onTransferHost(u.id)}
                    className="p-1.5 rounded-xl bg-slate-100 hover:bg-amber-500 text-slate-600 hover:text-white transition text-xs"
                    title="Make Host"
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
