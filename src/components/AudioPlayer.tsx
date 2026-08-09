import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Radio, Sparkles, RefreshCw, AlertCircle, Music, Disc } from 'lucide-react';

interface AudioPlayerProps {
  audioUrl: string;
  title: string;
  artist: string;
  coverUrl?: string;
  isPlaying: boolean;
  isHost: boolean;
  syncDriftMs: number;
  onUserUnlockAudio: () => void;
  onRequestSync: () => void;
  onAudioEnded?: () => void;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioUrl,
  title,
  artist,
  coverUrl = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
  isPlaying,
  isHost,
  syncDriftMs,
  onUserUnlockAudio,
  onRequestSync,
  onAudioEnded
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [needsUnlock, setNeedsUnlock] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Sync play/pause with prop
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.play().then(() => {
        setNeedsUnlock(false);
        setHasError(false);
      }).catch(err => {
        console.warn('Audio play auto-block (requires touch gesture):', err);
        setNeedsUnlock(true);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, audioUrl]);

  // Audio event listeners
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const handleEnded = () => {
    if (onAudioEnded) onAudioEnded();
  };

  const handleError = (e: any) => {
    console.error('Audio element error:', e);
    setHasError(true);
  };

  const handleUnlockClick = () => {
    if (audioRef.current) {
      audioRef.current.play().then(() => {
        setNeedsUnlock(false);
        setHasError(false);
        onUserUnlockAudio();
      }).catch(console.error);
    }
  };

  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xl shadow-slate-200/50 relative overflow-hidden">
      {/* Hidden Native HTML5 Audio Tag */}
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onError={handleError}
        preload="auto"
      />

      {/* Background Decorative Blur */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-10 blur-2xl pointer-events-none scale-125 transition-all duration-700"
        style={{ backgroundImage: `url(${coverUrl})` }}
      />

      {/* Main Player Display Layout */}
      <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
        {/* Cover Art Box with Spinning Vinyl/Pulse Effect */}
        <div className="relative group shrink-0">
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 relative bg-slate-100 flex items-center justify-center">
            <img
              src={coverUrl}
              alt={title}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                isPlaying ? 'scale-105' : 'scale-100'
              }`}
            />
            {!coverUrl && <Disc className="w-16 h-16 text-slate-400" />}

            {/* Equalizer animation when playing */}
            {isPlaying && (
              <div className="absolute inset-0 bg-black/20 flex items-end justify-center p-3 gap-1">
                <span className="w-1.5 h-6 bg-violet-400 rounded-full animate-pulse" />
                <span className="w-1.5 h-10 bg-indigo-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-7 bg-pink-400 rounded-full animate-pulse delay-100" />
                <span className="w-1.5 h-12 bg-purple-400 rounded-full animate-bounce delay-150" />
              </div>
            )}
          </div>
        </div>

        {/* Track Details & Status */}
        <div className="flex-1 text-center md:text-left space-y-3 w-full">
          <div className="flex items-center justify-center md:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-xs font-bold">
              <Radio className={`w-3.5 h-3.5 ${isPlaying ? 'text-violet-600 animate-pulse' : 'text-slate-400'}`} />
              <span>{isPlaying ? 'NOW PLAYING SYNCED' : 'PAUSED'}</span>
            </span>

            {/* Sync Drift Badge */}
            <button
              onClick={onRequestSync}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono font-medium transition"
              title="Click to recalculate room time sync"
            >
              <RefreshCw className="w-3 h-3 text-slate-500" />
              <span>{Math.abs(syncDriftMs)}ms drift</span>
            </button>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 line-clamp-1 tracking-tight">
              {title}
            </h2>
            <p className="text-sm font-semibold text-violet-700 mt-1">
              {artist}
            </p>
          </div>

          {/* Autoplay Unlock Banner for Mobile Browsers */}
          {needsUnlock && (
            <div className="mt-3 p-3.5 bg-amber-50 border border-amber-300 rounded-2xl flex items-center justify-between gap-3 animate-bounce">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Tap Play to enable sound on this phone</span>
              </div>
              <button
                onClick={handleUnlockClick}
                className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition shrink-0 flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Sound</span>
              </button>
            </div>
          )}

          {hasError && (
            <div className="mt-2 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>Failed to load audio stream. Host can select another song from playlist.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
