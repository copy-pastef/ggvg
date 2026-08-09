import React, { useState } from 'react';
import { Search, Music, Plus, Loader2, Sparkles, Check, Link as LinkIcon, Radio } from 'lucide-react';
import { AudioSearchResult } from '../types';
import { searchAudioClient } from '../services/clientSearch';

interface AudioSearchModalProps {
  onAddSong: (item: AudioSearchResult, playNow?: boolean) => void;
  onClose: () => void;
}

const PRESET_GENRES = [
  { name: 'Lofi Beats', query: 'lofi' },
  { name: 'Synthwave', query: 'synthwave' },
  { name: 'Acoustic Pop', query: 'acoustic' },
  { name: 'Piano Ambient', query: 'piano' },
  { name: 'EDM Club', query: 'dance' }
];

export const AudioSearchModal: React.FC<AudioSearchModalProps> = ({ onAddSong, onClose }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AudioSearchResult[]>([]);
  const [addedUrls, setAddedUrls] = useState<Set<string>>(new Set());

  const handleSearch = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const q = (customQuery || query).trim();
    if (!q) return;

    setLoading(true);
    try {
      const searchResults = await searchAudioClient(q);
      if (searchResults && searchResults.length > 0) {
        setResults(searchResults);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (item: AudioSearchResult, playNow: boolean = false) => {
    onAddSong(item, playNow);
    setAddedUrls(prev => new Set(prev).add(item.audioUrl));
    setTimeout(() => {
      setAddedUrls(prev => {
        const next = new Set(prev);
        next.delete(item.audioUrl);
        return next;
      });
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl text-slate-800 animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-xl text-slate-900">Add Music Song</h3>
              <p className="text-xs text-slate-500 font-medium">Search music tracks or paste direct audio stream URL</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 font-bold transition flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Quick Genre Pills */}
        <div className="flex items-center gap-2 my-3 overflow-x-auto pb-1 custom-scrollbar">
          {PRESET_GENRES.map(g => (
            <button
              key={g.name}
              type="button"
              onClick={() => {
                setQuery(g.query);
                handleSearch(undefined, g.query);
              }}
              className="px-3 py-1 rounded-full bg-slate-100 hover:bg-violet-100 hover:text-violet-700 text-slate-600 text-xs font-bold transition border border-slate-200 shrink-0"
            >
              {g.name}
            </button>
          ))}
        </div>

        {/* Search Input Form */}
        <form onSubmit={e => handleSearch(e)} className="my-2 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, genre, or paste direct audio MP3 link..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-2xl shadow-md transition flex items-center gap-1.5 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>Search</span>
          </button>
        </form>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar mt-2">
          {loading && (
            <div className="flex flex-col items-center justify-center p-10 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-violet-600 mb-2" />
              <p className="text-xs font-semibold">Discovering music tracks...</p>
            </div>
          )}

          {!loading && results.length === 0 && (
            <div className="text-center p-8 text-slate-500 text-xs font-medium">
              Click a genre pill above, type a song search phrase, or paste a direct MP3 audio URL.
            </div>
          )}

          {!loading &&
            results.map((item, idx) => {
              const isAdded = addedUrls.has(item.audioUrl);
              return (
                <div
                  key={idx}
                  className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 hover:border-violet-300 transition"
                >
                  <img
                    src={item.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80'}
                    alt={item.title}
                    className="w-14 h-14 rounded-xl object-cover bg-slate-200 shrink-0 border border-slate-200 shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 truncate">{item.title}</h4>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{item.artist}</p>
                    {item.genre && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-violet-100 text-violet-800 font-bold text-[10px]">
                        {item.genre}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleAdd(item, false)}
                      disabled={isAdded}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                        isAdded
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                      }`}
                      title="Add to queue without interrupting current song"
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Queue</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleAdd(item, true)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/20 transition"
                      title="Play song right now"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Play Now</span>
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

// Backwards compatibility alias export
export const YouTubeSearch = AudioSearchModal;
