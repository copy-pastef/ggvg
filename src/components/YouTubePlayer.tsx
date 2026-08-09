import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RefreshCw, Radio, Sparkles, AlertCircle, Disc, Youtube } from 'lucide-react';

interface YouTubePlayerProps {
  videoId: string;
  title: string;
  channel: string;
  isPlaying: boolean;
  isHost: boolean;
  syncDriftMs: number;
  onUserUnlockAutoplay: () => void;
  onRequestSync: () => void;
  onVideoEnded?: () => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
}

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  videoId,
  title,
  channel,
  isPlaying,
  isHost,
  syncDriftMs,
  onUserUnlockAutoplay,
  onRequestSync,
  onVideoEnded,
  onTimeUpdate
}) => {
  const playerRef = useRef<any>(null);
  const containerIdRef = useRef<string>(`yt-player-${Math.random().toString(36).substring(2, 9)}`);
  const [isReady, setIsReady] = useState(false);
  const [showAutoplayOverlay, setShowAutoplayOverlay] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Helper to extract clean video ID from URL or ID string
  const cleanVideoId = React.useMemo(() => {
    if (!videoId) return 'jfKfPfyJRdk';
    const match = videoId.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return videoId;
    return 'jfKfPfyJRdk';
  }, [videoId]);

  // Load YouTube IFrame API Script
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, []);

  // Initialize YouTube Player
  useEffect(() => {
    let interval: any;

    const initPlayer = () => {
      if (!window.YT || !window.YT.Player) return false;

      // Destroy previous player instance if exists
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch (e) {}
      }

      setHasError(false);
      playerRef.current = new window.YT.Player(containerIdRef.current, {
        videoId: cleanVideoId,
        playerVars: {
          autoplay: isPlaying ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (event: any) => {
            setIsReady(true);
            if (isPlaying) {
              event.target.playVideo();
            }
          },
          onStateChange: (event: any) => {
            // YT.PlayerState.ENDED === 0
            if (event.data === 0 && onVideoEnded) {
              onVideoEnded();
            }
          },
          onError: (err: any) => {
            console.warn('YouTube Player error:', err);
            setHasError(true);
          }
        }
      });
      return true;
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const checkYT = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(checkYT);
          initPlayer();
        }
      }, 100);
      return () => clearInterval(checkYT);
    }

    return () => {
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch (e) {}
      }
    };
  }, [cleanVideoId]);

  // Load video when cleanVideoId changes if player is ready
  useEffect(() => {
    if (isReady && playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      try {
        setHasError(false);
        if (isPlaying) {
          playerRef.current.loadVideoById(cleanVideoId);
        } else {
          playerRef.current.cueVideoById(cleanVideoId);
        }
      } catch (err) {
        console.warn('Error loading video by ID:', err);
      }
    }
  }, [cleanVideoId, isReady, isPlaying]);

  // Time Tracker interval for seekbar & sync
  useEffect(() => {
    const timer = setInterval(() => {
      if (isReady && playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        try {
          const curr = playerRef.current.getCurrentTime() || 0;
          const dur = playerRef.current.getDuration() || 0;
          if (onTimeUpdate) onTimeUpdate(curr, dur);
        } catch (e) {}
      }
    }, 500);

    return () => clearInterval(timer);
  }, [isReady, onTimeUpdate]);

  const handleUnlockClick = () => {
    setShowAutoplayOverlay(false);
    if (playerRef.current && typeof playerRef.current.playVideo === 'function') {
      try {
        playerRef.current.playVideo();
      } catch (e) {}
    }
    onUserUnlockAutoplay();
  };

  return (
    <div className="relative w-full rounded-3xl overflow-hidden bg-slate-950 border-2 border-slate-800 shadow-2xl group text-white">
      {/* 16:9 Aspect Video Player Frame */}
      <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
        {/* YouTube Target Element */}
        <div id={containerIdRef.current} className="w-full h-full absolute inset-0" />

        {/* Sync Drift Badge */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold backdrop-blur-md border ${
              Math.abs(syncDriftMs) < 500
                ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
                : 'bg-amber-950/80 border-amber-500/40 text-amber-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${Math.abs(syncDriftMs) < 500 ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            {Math.abs(syncDriftMs) < 500 ? `Sync: ±${Math.abs(syncDriftMs)}ms` : `Syncing (${Math.abs(syncDriftMs)}ms)`}
          </div>

          <button
            onClick={onRequestSync}
            title="Recalibrate Room Sync"
            className="p-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 backdrop-blur-md transition active:rotate-180"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Autoplay Mobile Unblock Overlay */}
        {showAutoplayOverlay && (
          <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-600 via-violet-600 to-indigo-600 flex items-center justify-center shadow-xl shadow-rose-600/30 mb-4 animate-bounce">
              <Play className="w-8 h-8 text-white fill-white ml-1" />
            </div>
            <h3 className="text-lg font-extrabold mb-2">Tap to Enable YouTube Audio</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5">
              Mobile browsers require a touch interaction to allow YouTube sound output.
            </p>
            <button
              onClick={handleUnlockClick}
              className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-rose-600/30 transition active:scale-95 flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Start Synchronized Playback</span>
            </button>
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 z-20 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mb-2" />
            <p className="text-sm font-bold text-white mb-1">YouTube Video Unavailable</p>
            <p className="text-xs text-slate-400 max-w-xs">
              This YouTube video cannot be embedded or played. Try selecting another song from YouTube search!
            </p>
          </div>
        )}
      </div>

      {/* Video Information Bar */}
      <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider px-2.5 py-0.5 rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <Youtube className="w-3.5 h-3.5 text-rose-500" />
              YOUTUBE PLAYBACK
            </span>
            <span className="text-xs text-slate-400 font-semibold truncate">{channel}</span>
          </div>
          <h2 className="text-base font-extrabold text-white truncate tracking-tight">
            {title}
          </h2>
        </div>

        {isHost && (
          <div className="shrink-0 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Host Controls</span>
          </div>
        )}
      </div>
    </div>
  );
};
