import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  RefreshCw,
  Lock,
  Sparkles
} from 'lucide-react';

interface HostControlsProps {
  isHost: boolean;
  isPlaying: boolean;
  currentTime: number; // in seconds
  duration: number; // in seconds
  volume: number;
  isMuted: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (seconds: number) => void;
  onSkipNext: () => void;
  onSkipPrev: () => void;
  onSetVolume: (volume: number) => void;
  onToggleMute: () => void;
  onRequestSync: () => void;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export const HostControls: React.FC<HostControlsProps> = ({
  isHost,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  onPlay,
  onPause,
  onSeek,
  onSkipNext,
  onSkipPrev,
  onSetVolume,
  onToggleMute,
  onRequestSync
}) => {
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekVal, setSeekVal] = useState(0);

  const displayTime = isSeeking ? seekVal : currentTime;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setSeekVal(val);
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
    setSeekVal(currentTime);
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
    if (isHost) {
      onSeek(seekVal);
    }
  };

  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-5 shadow-xl shadow-slate-200/50 text-slate-800">
      {/* Non-Host Informational Ribbon */}
      {!isHost && (
        <div className="mb-4 p-3 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs text-indigo-900 font-medium">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Host controls playback. All phones play in lockstep sync.</span>
          </div>
          <button
            onClick={onRequestSync}
            className="flex items-center gap-1 px-3 py-1 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition shadow-sm"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Sync</span>
          </button>
        </div>
      )}

      {/* Progress / Seek Bar */}
      <div className="space-y-1.5 mb-5">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={displayTime}
            disabled={!isHost}
            onMouseDown={handleSeekStart}
            onTouchStart={handleSeekStart}
            onChange={handleSeekChange}
            onMouseUp={handleSeekEnd}
            onTouchEnd={handleSeekEnd}
            className="w-full h-2.5 rounded-lg bg-slate-100 appearance-none cursor-pointer accent-violet-600 focus:outline-none disabled:cursor-not-allowed border border-slate-200"
          />
        </div>

        {/* Time Stamp Labels */}
        <div className="flex justify-between text-xs font-mono font-bold text-slate-500">
          <span>{formatTime(displayTime)}</span>
          <span>{duration > 0 ? formatTime(duration) : '0:00'}</span>
        </div>
      </div>

      {/* Main Playback Control Bar */}
      <div className="flex items-center justify-between gap-4">
        {/* Left Side: Volume Controls */}
        <div className="flex items-center gap-2.5 min-w-[120px]">
          <button
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={isMuted ? 0 : volume}
            onChange={e => onSetVolume(Number(e.target.value))}
            className="w-20 h-2 rounded-lg bg-slate-100 appearance-none cursor-pointer accent-violet-600 border border-slate-200"
          />
        </div>

        {/* Center: Play/Pause/Skip Controls */}
        <div className="flex items-center gap-3">
          {/* Previous Track */}
          <button
            onClick={onSkipPrev}
            disabled={!isHost}
            className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95"
            title="Previous Song"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          {/* Main Play / Pause Button */}
          {isPlaying ? (
            <button
              onClick={onPause}
              disabled={!isHost}
              className="p-4.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg shadow-violet-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition active:scale-95"
              title={isHost ? 'Pause' : 'Only Host can Pause'}
            >
              <Pause className="w-6 h-6 fill-white" />
            </button>
          ) : (
            <button
              onClick={onPlay}
              disabled={!isHost}
              className="p-4.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg shadow-violet-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition active:scale-95"
              title={isHost ? 'Play' : 'Only Host can Play'}
            >
              <Play className="w-6 h-6 fill-white ml-0.5" />
            </button>
          )}

          {/* Next Track */}
          <button
            onClick={onSkipNext}
            disabled={!isHost}
            className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95"
            title="Next Song"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Right Side: Resync Button */}
        <div className="min-w-[120px] flex justify-end">
          <button
            onClick={onRequestSync}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
            title="Force Sync with Server"
          >
            <RefreshCw className="w-3.5 h-3.5 text-violet-600" />
            <span className="hidden sm:inline">Sync Room</span>
          </button>
        </div>
      </div>
    </div>
  );
};
