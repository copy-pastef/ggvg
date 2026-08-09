import { useEffect, useRef, useState, useCallback } from 'react';

// YouTube IFrame Player API types
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

interface UseYouTubePlayerProps {
  videoId: string;
  elementId: string;
  onReady?: () => void;
  onStateChange?: (state: number) => void;
  onError?: (error: any) => void;
}

export function useYouTubePlayer({
  videoId,
  elementId,
  onReady,
  onStateChange,
  onError
}: UseYouTubePlayerProps) {
  const playerRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [playerState, setPlayerState] = useState<number>(-1);
  const [volume, setVolumeState] = useState<number>(80);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  // Load YouTube API script
  useEffect(() => {
    if (window.YT && window.YT.Player) {
      initPlayer();
      return;
    }

    if (!document.getElementById('youtube-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }

    const previousAPIReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previousAPIReady) previousAPIReady();
      initPlayer();
    };

    function initPlayer() {
      const container = document.getElementById(elementId);
      if (!container) return;

      playerRef.current = new window.YT.Player(elementId, {
        height: '100%',
        width: '100%',
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          controls: 1, // keep official controls or custom overlay
          disablekb: 0,
          enablejsapi: 1,
          fs: 1,
          modestbranding: 1,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: (event: any) => {
            setIsReady(true);
            try {
              if (event?.target?.getDuration) setDuration(event.target.getDuration() || 0);
              if (event?.target?.setVolume) event.target.setVolume(80);
            } catch (e) {
              console.error('YT onReady error:', e);
            }
            if (onReady) onReady();
          },
          onStateChange: (event: any) => {
            const stateNum = typeof event === 'number' ? event : (event && typeof event.data === 'number' ? event.data : -1);
            setPlayerState(stateNum);
            if (onStateChange && stateNum !== -1) onStateChange(stateNum);
          },
          onError: (err: any) => {
            console.error('YouTube Player Error:', err);
            if (onError) onError(err);
          }
        }
      });
    }

    return () => {
      // Don't necessarily destroy if re-mounting quickly, but cleanup if needed
    };
  }, [elementId]);

  // Load video when videoId changes
  useEffect(() => {
    if (isReady && playerRef.current && videoId) {
      try {
        if (typeof playerRef.current.loadVideoById === 'function') {
          const currentLoadedId = typeof playerRef.current.getVideoData === 'function' ? playerRef.current.getVideoData()?.video_id : null;
          if (currentLoadedId !== videoId) {
            playerRef.current.loadVideoById(videoId);
          }
        } else if (typeof playerRef.current.cueVideoById === 'function') {
          playerRef.current.cueVideoById(videoId);
        }
      } catch (err) {
        console.error('Error changing video ID:', err);
      }
    }
  }, [videoId, isReady]);

  // Timer to update current position & duration
  useEffect(() => {
    if (!isReady) return;
    const interval = setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        try {
          const time = playerRef.current.getCurrentTime() || 0;
          const dur = playerRef.current.getDuration() || 0;
          setCurrentTime(time);
          if (dur > 0) setDuration(dur);
        } catch (e) {
          // Player method might fail during video transition
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [isReady]);

  const play = useCallback(() => {
    if (playerRef.current && typeof playerRef.current.playVideo === 'function') {
      try {
        playerRef.current.playVideo();
      } catch (e) {
        console.error('Play error:', e);
      }
    }
  }, []);

  const pause = useCallback(() => {
    if (playerRef.current && typeof playerRef.current.pauseVideo === 'function') {
      try {
        playerRef.current.pauseVideo();
      } catch (e) {
        console.error('Pause error:', e);
      }
    }
  }, []);

  const seekTo = useCallback((seconds: number, allowSeekAhead = true) => {
    if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
      try {
        playerRef.current.seekTo(seconds, allowSeekAhead);
      } catch (e) {
        console.error('Seek error:', e);
      }
    }
  }, []);

  const setVolume = useCallback((val: number) => {
    if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
      try {
        playerRef.current.setVolume(val);
        setVolumeState(val);
        if (val === 0) {
          playerRef.current.mute();
          setIsMuted(true);
        } else {
          playerRef.current.unMute();
          setIsMuted(false);
        }
      } catch (e) {
        console.error('Volume error:', e);
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (playerRef.current) {
      try {
        if (isMuted) {
          if (typeof playerRef.current.unMute === 'function') playerRef.current.unMute();
          setIsMuted(false);
        } else {
          if (typeof playerRef.current.mute === 'function') playerRef.current.mute();
          setIsMuted(true);
        }
      } catch (e) {
        console.error('Toggle mute error:', e);
      }
    }
  }, [isMuted]);

  const getCurrentTime = useCallback(() => {
    if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
      try {
        return playerRef.current.getCurrentTime() || 0;
      } catch (e) {
        return 0;
      }
    }
    return 0;
  }, []);

  const getPlayerState = useCallback(() => {
    if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
      try {
        return playerRef.current.getPlayerState();
      } catch (e) {
        return -1;
      }
    }
    return -1;
  }, []);

  return {
    playerRef,
    isReady,
    playerState,
    currentTime,
    duration,
    volume,
    isMuted,
    play,
    pause,
    seekTo,
    setVolume,
    toggleMute,
    getCurrentTime,
    getPlayerState
  };
}
