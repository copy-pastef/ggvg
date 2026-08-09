import React, { useState } from 'react';
import { Search, X, Youtube, Plus, Play, Sparkles, Music, Loader2, Link } from 'lucide-react';
import { YouTubeSearchResult } from '../types';
import { searchYouTubeClient } from '../services/clientSearch';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTrack: (item: YouTubeSearchResult, playNow?: boolean) => void;
  isHost: boolean;
}

const PRESET_MUSIC = [
  {
    category: '🎧 Lofi & Chill',
    tracks: [
      {
        videoId: 'jfKfPfyJRdk',
        title: 'lofi hip hop radio - beats to relax/study to',
        channel: 'Lofi Girl',
        duration: 'LIVE',
        thumbnail: 'https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg'
      },
      {
        videoId: '5qap5aO4i9A',
        title: 'Lofi Hip Hop Radio - Beats to Sleep to',
        channel: 'Lofi Girl',
        duration: 'LIVE',
        thumbnail: 'https://img.youtube.com/vi/5qap5aO4i9A/hqdefault.jpg'
      },
      {
        videoId: 'DWCJZF6f-84',
        title: 'Coffee Shop Lofi - Relaxing Instrumental Music',
        channel: 'Chillhop Music',
        duration: 'LIVE',
        thumbnail: 'https://img.youtube.com/vi/DWCJZF6f-84/hqdefault.jpg'
      }
    ]
  },
  {
    category: '⚡ Synthwave & Gaming',
    tracks: [
      {
        videoId: '4xDzrJKXOOY',
        title: 'synthwave radio - chill beats to relax/game to',
        channel: 'Lofi Girl',
        duration: 'LIVE',
        thumbnail: 'https://img.youtube.com/vi/4xDzrJKXOOY/hqdefault.jpg'
      },
      {
        videoId: 'MVPTGNGiI-4',
        title: 'Cyberpunk 2077 Synthwave Radio Mix',
        channel: 'Night City Audio',
        duration: '1:02:15',
        thumbnail: 'https://img.youtube.com/vi/MVPTGNGiI-4/hqdefault.jpg'
      }
    ]
  },
  {
    category: '🎹 Piano & Classical',
    tracks: [
      {
        videoId: '7NOSDKb0HlU',
        title: 'Relaxing Piano Music for Stress Relief & Focus',
        channel: 'Soothing Relaxation',
        duration: '3:00:10',
        thumbnail: 'https://img.youtube.com/vi/7NOSDKb0HlU/hqdefault.jpg'
      },
      {
        videoId: '9E6b3swbnWg',
        title: 'Chopin - Nocturne op.9 No.2',
        channel: 'Classical Music',
        duration: '4:30',
        thumbnail: 'https://img.youtube.com/vi/9E6b3swbnWg/hqdefault.jpg'
      }
    ]
  }
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onAddTrack,
  isHost
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const searchResults = await searchYouTubeClient(query.trim());
      if (searchResults && searchResults.length > 0) {
        setResults(searchResults);
      } else {
        setError('No video results found. Try another term or YouTube URL.');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search YouTube. Check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center">
              <Youtube className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Add YouTube Video</h3>
              <p className="text-xs text-slate-400">Search keywords or paste a YouTube URL</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Form */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/50">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="e.g. Lofi Girl, https://youtu.be/..., Queen Bohemian Rhapsody"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-lg shadow-violet-600/20 transition flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
            </button>
          </form>
        </div>

        {/* Search Results & Presets Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 custom-scrollbar">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Search Results List */}
          {results.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Search Results</h4>
              <div className="space-y-2.5">
                {results.map(item => (
                  <div
                    key={item.videoId}
                    className="flex items-center gap-3 p-3 bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800 rounded-2xl transition"
                  >
                    <img
                      src={item.thumbnail || `https://img.youtube.com/vi/${item.videoId}/hqdefault.jpg`}
                      alt={item.title}
                      className="w-20 h-14 object-cover rounded-xl bg-slate-800 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h5 className="text-xs font-bold text-white truncate">{item.title}</h5>
                      <p className="text-[11px] text-slate-400">{item.channel} {item.duration ? `• ${item.duration}` : ''}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          onAddTrack(item, false);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                      {isHost && (
                        <button
                          onClick={() => {
                            onAddTrack(item, true);
                            onClose();
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-violet-600/20 transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play Now</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Curated Preset Music Collections */}
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Curated Music Presets</h4>
            </div>

            <div className="space-y-5">
              {PRESET_MUSIC.map(cat => (
                <div key={cat.category}>
                  <h5 className="text-xs font-bold text-slate-300 mb-2">{cat.category}</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {cat.tracks.map(track => (
                      <div
                        key={track.videoId}
                        className="flex items-center gap-2.5 p-2 bg-slate-950/60 hover:bg-slate-800/80 border border-slate-800/80 rounded-xl transition group"
                      >
                        <img
                          src={track.thumbnail}
                          alt={track.title}
                          className="w-12 h-10 object-cover rounded-lg shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-violet-300">
                            {track.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{track.channel}</p>
                        </div>
                        <button
                          onClick={() => {
                            onAddTrack(track, false);
                            onClose();
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-violet-600 text-slate-300 hover:text-white transition shrink-0"
                          title="Add to Playlist"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
