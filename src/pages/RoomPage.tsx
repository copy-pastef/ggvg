import React, { useState, useEffect, useRef } from 'react';
import { Header } from '../components/Header';
import { AudioPlayer } from '../components/AudioPlayer';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { HostControls } from '../components/HostControls';
import { Playlist } from '../components/Playlist';
import { AudioSearchModal } from '../components/AudioSearchModal';
import { RoomChat } from '../components/RoomChat';
import { ConnectedUsersModal } from '../components/ConnectedUsersModal';
import { ShareModal } from '../components/ShareModal';
import { getSocket } from '../services/socket';
import {
  subscribeFirestoreRoom,
  joinFirestoreRoom,
  updateFirestoreRoomState,
  subscribeFirestoreChat,
  sendFirestoreChatMessage,
  subscribeFirestoreReactions,
  sendFirestoreReactionEvent
} from '../services/firestoreRoom';
import { RoomState, User, PlaylistItem, AudioSearchResult, ChatMessage, ReactionEvent } from '../types';

interface RoomPageProps {
  roomId: string;
  initialUser: Partial<User>;
  onLeaveRoom: () => void;
}

export const RoomPage: React.FC<RoomPageProps> = ({ roomId, initialUser, onLeaveRoom }) => {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isConnected, setIsConnected] = useState(true);
  const [syncDriftMs, setSyncDriftMs] = useState(0);

  // Audio state
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);

  // Modals
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Chat & Reactions
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);

  // Current Audio properties
  const currentAudioUrl = roomState?.currentAudioUrl || roomState?.currentVideoId || 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3';
  const currentTitle = roomState?.currentTitle || roomState?.currentVideoTitle || 'Lofi Chill Study Beat';
  const currentArtist = roomState?.currentArtist || roomState?.currentChannel || 'Lofi Girl';
  const currentCoverUrl = roomState?.currentCoverUrl || roomState?.currentThumbnail || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80';

  // 1. Firebase Firestore Real-Time Synchronization Effect
  useEffect(() => {
    // Join or register user in Firestore room
    joinFirestoreRoom(roomId, initialUser).then((myUser) => {
      setCurrentUser(myUser);
    }).catch(err => {
      console.warn('Firestore join warning:', err);
    });

    // Listen to live room updates from Firestore
    const unsubRoom = subscribeFirestoreRoom(roomId, (firestoreRoom) => {
      setRoomState((prev) => {
        if (!prev) return firestoreRoom;
        return {
          ...firestoreRoom,
          // Preserve local connected users if larger
          connectedUsers: firestoreRoom.connectedUsers || prev.connectedUsers
        };
      });

      // Update current user's host status if changed
      setCurrentUser((prevUser) => {
        if (!prevUser) {
          return {
            id: initialUser.id || `user_${Math.random().toString(36).substring(2, 9)}`,
            name: initialUser.name || 'Listener',
            avatar: initialUser.avatar || '🎧',
            color: '#6366F1',
            isHost: firestoreRoom.hostId === (initialUser.id || 'host'),
            joinedAt: Date.now()
          };
        }
        return {
          ...prevUser,
          isHost: prevUser.id === firestoreRoom.hostId || prevUser.isHost
        };
      });
    });

    // Listen to real-time chat messages from Firestore
    const unsubChat = subscribeFirestoreChat(roomId, (fsMsgs) => {
      if (fsMsgs.length > 0) {
        setMessages(fsMsgs);
      }
    });

    // Listen to real-time emoji reactions from Firestore
    const unsubReactions = subscribeFirestoreReactions(roomId, (reaction) => {
      setReactions((prev) => {
        if (prev.some(r => r.id === reaction.id)) return prev;
        return [...prev, reaction];
      });
    });

    return () => {
      unsubRoom();
      unsubChat();
      unsubReactions();
    };
  }, [roomId]);

  // 2. Socket Connection Setup (for websocket fallback/enhancement when server is available)
  useEffect(() => {
    const socket = getSocket();

    socket.emit('join_room', { roomId, user: initialUser });

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('room_state', (data: RoomState) => {
      setRoomState(data);
      const myUser = data.connectedUsers.find(u => u.socketId === socket.id || u.name === initialUser.name) || {
        id: socket.id || 'me',
        name: initialUser.name || 'Listener',
        avatar: initialUser.avatar || '🎧',
        color: '#6366F1',
        isHost: data.hostId === socket.id,
        joinedAt: Date.now()
      };
      setCurrentUser(myUser);
    });

    socket.on('user_joined', (data: { user: User; connectedUsers: User[] }) => {
      setRoomState(prev => prev ? { ...prev, connectedUsers: data.connectedUsers } : null);
    });

    socket.on('user_left', (data: { userId: string; connectedUsers: User[] }) => {
      setRoomState(prev => prev ? { ...prev, connectedUsers: data.connectedUsers } : null);
    });

    socket.on('host_changed', (data: { newHostId: string; newHostName: string; connectedUsers: User[] }) => {
      setRoomState(prev => {
        if (!prev) return null;
        return {
          ...prev,
          hostId: data.newHostId,
          connectedUsers: data.connectedUsers
        };
      });
      setCurrentUser(prev => prev ? { ...prev, isHost: prev.id === data.newHostId } : null);
    });

    socket.on('play', (data: { position: number; serverTime: number }) => {
      setRoomState(prev => prev ? { ...prev, isPlaying: true, currentPosition: data.position } : null);
    });

    socket.on('pause', (data: { position: number }) => {
      setRoomState(prev => prev ? { ...prev, isPlaying: false, currentPosition: data.position } : null);
    });

    socket.on('seek', (data: { position: number; serverTime: number }) => {
      setRoomState(prev => prev ? { ...prev, currentPosition: data.position } : null);
    });

    const handleSongChange = (data: any) => {
      setRoomState(prev => prev ? {
        ...prev,
        currentAudioUrl: data.currentAudioUrl || (data.currentVideoId ? `https://www.youtube.com/watch?v=${data.currentVideoId}` : prev.currentAudioUrl),
        currentVideoId: data.currentVideoId,
        currentTitle: data.currentTitle || data.currentVideoTitle,
        currentArtist: data.currentArtist || data.currentChannel,
        currentCoverUrl: data.currentCoverUrl || data.currentThumbnail,
        isPlaying: data.isPlaying,
        currentPosition: 0
      } : null);
    };

    socket.on('song_changed', handleSongChange);
    socket.on('video_changed', handleSongChange);

    socket.on('playlist_updated', (data: { playlist: PlaylistItem[] }) => {
      setRoomState(prev => prev ? { ...prev, playlist: data.playlist } : null);
    });

    socket.on('sync_response', (data: { isPlaying: boolean; position: number }) => {
      const diffMs = Math.round((currentTime - data.position) * 1000);
      setSyncDriftMs(diffMs);
    });

    socket.on('chat_message', (msg: ChatMessage) => {
      setMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });

    socket.on('reaction', (react: ReactionEvent) => {
      setReactions(prev => {
        if (prev.some(r => r.id === react.id)) return prev;
        return [...prev, react];
      });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('room_state');
      socket.off('user_joined');
      socket.off('user_left');
      socket.off('host_changed');
      socket.off('play');
      socket.off('pause');
      socket.off('seek');
      socket.off('song_changed');
      socket.off('video_changed');
      socket.off('playlist_updated');
      socket.off('sync_response');
      socket.off('chat_message');
      socket.off('reaction');
    };
  }, [roomId, currentTime]);

  // Periodic Synchronization Check
  useEffect(() => {
    const interval = setInterval(() => {
      if (!roomState) return;
      const socket = getSocket();
      socket.emit('sync_request', { roomId });
    }, 3000);

    return () => clearInterval(interval);
  }, [roomId, roomState]);

  // Host Commands
  const isHost = currentUser?.isHost || false;

  const handlePlay = () => {
    if (!isHost) return;
    const socket = getSocket();
    socket.emit('play', { roomId, position: currentTime });
    updateFirestoreRoomState(roomId, { isPlaying: true, currentPosition: currentTime });
  };

  const handlePause = () => {
    if (!isHost) return;
    const socket = getSocket();
    socket.emit('pause', { roomId, position: currentTime });
    updateFirestoreRoomState(roomId, { isPlaying: false, currentPosition: currentTime });
  };

  const handleSeek = (pos: number) => {
    if (!isHost) return;
    const socket = getSocket();
    socket.emit('seek', { roomId, position: pos });
    updateFirestoreRoomState(roomId, { currentPosition: pos });
  };

  const handleSelectSong = (item: PlaylistItem) => {
    const socket = getSocket();
    socket.emit('change_video', { roomId, item });

    const vid = item.videoId || '';
    updateFirestoreRoomState(roomId, {
      currentAudioUrl: item.audioUrl || (vid ? `https://www.youtube.com/watch?v=${vid}` : ''),
      currentVideoId: vid,
      currentTitle: item.title,
      currentArtist: item.artist || item.channel || 'Artist',
      currentCoverUrl: item.coverUrl || item.thumbnail,
      isPlaying: true,
      currentPosition: 0
    });
  };

  const handleSkipNext = () => {
    if (!roomState || roomState.playlist.length === 0) return;
    const currentIdx = roomState.playlist.findIndex(p => (p.audioUrl || p.videoId) === currentAudioUrl);
    const nextIdx = (currentIdx + 1) % roomState.playlist.length;
    handleSelectSong(roomState.playlist[nextIdx]);
  };

  const handleSkipPrev = () => {
    if (!roomState || roomState.playlist.length === 0) return;
    const currentIdx = roomState.playlist.findIndex(p => (p.audioUrl || p.videoId) === currentAudioUrl);
    const prevIdx = (currentIdx - 1 + roomState.playlist.length) % roomState.playlist.length;
    handleSelectSong(roomState.playlist[prevIdx]);
  };

  const handleAddSongToPlaylist = (searchItem: AudioSearchResult, playNow: boolean = false) => {
    const socket = getSocket();
    const songItem: PlaylistItem = {
      id: `song_${Math.random().toString(36).substring(2, 9)}`,
      audioUrl: searchItem.audioUrl,
      videoId: searchItem.videoId,
      title: searchItem.title,
      artist: searchItem.artist,
      duration: searchItem.duration,
      coverUrl: searchItem.coverUrl,
      channel: searchItem.artist,
      thumbnail: searchItem.coverUrl,
      addedBy: currentUser?.name || 'Listener',
      addedAt: Date.now()
    };

    // 1. Add song to playlist via socket and Firestore
    socket.emit('add_to_playlist', {
      roomId,
      item: songItem
    });

    const updatedPlaylist = [...(roomState?.playlist || []), songItem];

    // 2. Play immediately if explicitly requested or if queue was empty
    const isPlaylistEmpty = !roomState || roomState.playlist.length === 0;
    if (playNow || isPlaylistEmpty) {
      socket.emit('change_video', {
        roomId,
        item: songItem
      });

      const vid = searchItem.videoId || '';
      updateFirestoreRoomState(roomId, {
        playlist: updatedPlaylist,
        currentAudioUrl: searchItem.audioUrl || (vid ? `https://www.youtube.com/watch?v=${vid}` : ''),
        currentVideoId: vid,
        currentTitle: searchItem.title,
        currentArtist: searchItem.artist,
        currentCoverUrl: searchItem.coverUrl,
        isPlaying: true,
        currentPosition: 0
      });
    } else {
      updateFirestoreRoomState(roomId, { playlist: updatedPlaylist });
    }
  };

  const handleRemoveSong = (itemId: string) => {
    const socket = getSocket();
    socket.emit('remove_from_playlist', { roomId, itemId });

    const updatedPlaylist = (roomState?.playlist || []).filter(p => p.id !== itemId);
    updateFirestoreRoomState(roomId, { playlist: updatedPlaylist });
  };

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;
    const socket = getSocket();
    socket.emit('send_chat', { roomId, text });

    sendFirestoreChatMessage(roomId, {
      userId: currentUser?.id || 'anon',
      userName: currentUser?.name || 'Listener',
      text: text.trim(),
      isHost,
      timestamp: Date.now()
    });
  };

  const handleSendReaction = (emoji: string) => {
    const socket = getSocket();
    socket.emit('send_reaction', { roomId, emoji });

    sendFirestoreReactionEvent(roomId, {
      emoji,
      userId: currentUser?.id || 'anon',
      userName: currentUser?.name || 'Listener',
      timestamp: Date.now()
    });
  };

  const handleUnlockAudio = () => {
    const socket = getSocket();
    socket.emit('sync_request', { roomId });
  };

  const handleRequestSync = () => {
    const socket = getSocket();
    socket.emit('sync_request', { roomId });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-violet-500 selection:text-white">
      {/* Top Navigation Bar */}
      <Header
        roomId={roomId}
        currentUser={currentUser}
        connectedCount={roomState?.connectedUsers.length || 1}
        isConnected={isConnected}
        onOpenShare={() => setShowShareModal(true)}
        onOpenUsers={() => setShowUsersModal(true)}
        onUpdateUser={updated => {
          setCurrentUser(prev => prev ? { ...prev, name: updated.name, avatar: updated.avatar } : null);
        }}
      />

      {/* Main Room Grid Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Audio/YouTube Player & Playback Controls */}
        <div className="lg:col-span-2 space-y-6 flex flex-col">
          {/* Synchronized Player (YouTube or HTML5 Audio) */}
          {roomState?.currentVideoId || (currentAudioUrl && (currentAudioUrl.includes('youtube.com') || currentAudioUrl.includes('youtu.be') || /^[a-zA-Z0-9_-]{11}$/.test(currentAudioUrl))) ? (
            <YouTubePlayer
              videoId={roomState?.currentVideoId || currentAudioUrl}
              title={currentTitle}
              channel={currentArtist}
              isPlaying={roomState?.isPlaying || false}
              isHost={isHost}
              syncDriftMs={syncDriftMs}
              onUserUnlockAutoplay={handleUnlockAudio}
              onRequestSync={handleRequestSync}
              onVideoEnded={handleSkipNext}
              onTimeUpdate={(curr, dur) => {
                setCurrentTime(curr);
                if (dur > 0) setDuration(dur);
              }}
            />
          ) : (
            <AudioPlayer
              audioUrl={currentAudioUrl}
              title={currentTitle}
              artist={currentArtist}
              coverUrl={currentCoverUrl}
              isPlaying={roomState?.isPlaying || false}
              isHost={isHost}
              syncDriftMs={syncDriftMs}
              onUserUnlockAudio={handleUnlockAudio}
              onRequestSync={handleRequestSync}
              onAudioEnded={handleSkipNext}
            />
          )}

          {/* Playback & Seek Controls */}
          <HostControls
            isHost={isHost}
            isPlaying={roomState?.isPlaying || false}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            onSkipNext={handleSkipNext}
            onSkipPrev={handleSkipPrev}
            onSetVolume={setVolume}
            onToggleMute={() => setIsMuted(!isMuted)}
            onRequestSync={handleRequestSync}
          />

          {/* Chat & Reactions Section */}
          <RoomChat
            messages={messages}
            reactions={reactions}
            currentUser={currentUser}
            onSendMessage={handleSendMessage}
            onSendReaction={handleSendReaction}
          />
        </div>

        {/* Right Column: Room Playlist */}
        <div className="lg:col-span-1 h-full min-h-[450px]">
          <Playlist
            playlist={roomState?.playlist || []}
            currentAudioUrl={currentAudioUrl}
            currentVideoId={roomState?.currentVideoId}
            isHost={isHost}
            onSelectSong={handleSelectSong}
            onRemoveSong={handleRemoveSong}
            onOpenAddModal={() => setShowSearchModal(true)}
          />
        </div>
      </main>

      {/* Modals */}
      {showSearchModal && (
        <AudioSearchModal
          onAddSong={handleAddSongToPlaylist}
          onClose={() => setShowSearchModal(false)}
        />
      )}

      {showUsersModal && (
        <ConnectedUsersModal
          users={roomState?.connectedUsers || []}
          hostId={roomState?.hostId || ''}
          currentUser={currentUser}
          onClose={() => setShowUsersModal(false)}
        />
      )}

      {showShareModal && (
        <ShareModal
          roomId={roomId}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};
