import React from 'react';
import { Play, Trash2, Music, ListMusic, Plus } from 'lucide-react';
import { PlaylistItem } from '../types';

interface PlaylistProps {
  playlist: PlaylistItem[];
  currentAudioUrl: string;
  currentVideoId?: string;
  isHost: boolean;
  onSelectSong: (item: PlaylistItem) => void;
  onRemoveSong: (itemId: string) => void;
  onOpenAddModal: () => void;
}

export const Playlist: React.FC<PlaylistProps> = ({
  playlist,
  currentAudioUrl,
  currentVideoId,
  isHost,
  onSelectSong,
  onRemoveSong,
  onOpenAddModal
}) => {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xl shadow-slate-200/50 flex flex-col h-full text-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
            <ListMusic className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900">Room Queue</h3>
            <p className="text-xs font-semibold text-slate-500">{playlist.length} track{playlist.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        <button
          onClick={onOpenAddModal}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-md shadow-violet-500/20 transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add Song</span>
        </button>
      </div>

      {/* Track List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[380px] pr-1 custom-scrollbar">
        {playlist.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
            <Music className="w-10 h-10 text-violet-400 mb-2 animate-bounce" />
            <p className="text-sm font-bold text-slate-800">Room playlist is empty</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs font-medium">
              Search music or paste an MP3 audio URL to queue songs for everyone!
            </p>
            <button
              onClick={onOpenAddModal}
              className="mt-4 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition shadow-sm"
            >
              Search Songs
            </button>
          </div>
        ) : (
          playlist.map((item, idx) => {
            const isCurrent =
              (item.audioUrl && item.audioUrl === currentAudioUrl) ||
              (item.videoId && currentVideoId && item.videoId === currentVideoId) ||
              (item.videoId && currentAudioUrl.includes(item.videoId));

            return (
              <div
                key={item.id || idx}
                className={`group relative flex items-center gap-3 p-2.5 rounded-2xl border transition ${
                  isCurrent
                    ? 'bg-violet-50/90 border-violet-400 shadow-sm ring-1 ring-violet-400/30'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                }`}
              >
                {/* Index / Playing Equalizer */}
                <div className="w-6 shrink-0 flex items-center justify-center font-mono text-xs font-bold text-slate-400">
                  {isCurrent ? (
                    <div className="flex items-end gap-0.5 h-4">
                      <span className="w-1 h-3 bg-violet-600 animate-pulse rounded-full" />
                      <span className="w-1 h-4 bg-indigo-600 animate-bounce rounded-full" />
                      <span className="w-1 h-2 bg-pink-600 animate-pulse rounded-full" />
                    </div>
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                {/* Cover Art */}
                <div
                  onClick={() => onSelectSong(item)}
                  className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-200 shrink-0 border border-slate-200 shadow-sm cursor-pointer"
                >
                  <img
                    src={item.coverUrl || item.thumbnail || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80'}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-violet-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                    <Play className="w-4 h-4 fill-white text-white" />
                  </div>
                </div>

                {/* Info (Clickable) */}
                <div
                  onClick={() => onSelectSong(item)}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <h4
                      className={`text-xs font-bold truncate ${
                        isCurrent ? 'text-violet-900' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </h4>
                    {isCurrent && (
                      <span className="px-1.5 py-0.2 text-[9px] font-extrabold uppercase bg-violet-600 text-white rounded-md shrink-0">
                        Playing
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] font-semibold text-slate-500">
                    <span className="truncate">{item.artist || item.channel || 'Artist'}</span>
                    <span>•</span>
                    <span className="text-[10px] text-slate-400">by {item.addedBy}</span>
                  </div>
                </div>

                {/* Duration */}
                {item.duration && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-500 shrink-0 hidden sm:inline">
                    {item.duration}
                  </span>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onSelectSong(item)}
                    className={`p-1.5 rounded-xl transition text-xs font-bold flex items-center gap-1 ${
                      isCurrent
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'bg-violet-100 hover:bg-violet-600 text-violet-700 hover:text-white'
                    }`}
                    title="Play Track Now"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>

                  <button
                    onClick={() => onRemoveSong(item.id)}
                    className="p-1.5 rounded-xl hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition"
                    title="Remove from queue"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
