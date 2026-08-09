export interface PlaylistItem {
  id: string;
  audioUrl: string;
  title: string;
  artist: string;
  duration?: string;
  coverUrl?: string;
  genre?: string;
  addedBy: string;
  addedAt: number;
  videoId?: string;
  channel?: string;
  thumbnail?: string;
}

export interface User {
  id: string;
  name: string;
  avatar: string;
  color: string;
  isHost: boolean;
  joinedAt: number;
  socketId?: string;
}

export interface RoomState {
  roomId: string;
  hostId: string;
  currentAudioUrl: string;
  currentTitle: string;
  currentArtist: string;
  currentCoverUrl?: string;
  currentVideoId?: string;
  currentVideoTitle?: string;
  currentChannel?: string;
  currentThumbnail?: string;
  isPlaying: boolean;
  currentPosition: number; // seconds
  lastUpdated: number; // server timestamp ms
  playlist: PlaylistItem[];
  connectedUsers: User[];
  createdAt: number;
  projectedPosition?: number;
  serverTime?: number;
}

export interface ReactionEvent {
  id: string;
  emoji: string;
  userId: string;
  userName: string;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  isHost?: boolean;
  timestamp: number;
}

export interface AudioSearchResult {
  audioUrl: string;
  title: string;
  artist: string;
  duration?: string;
  coverUrl?: string;
  genre?: string;
  // Compatibility aliases
  videoId?: string;
  channel?: string;
  thumbnail?: string;
}

export type YouTubeSearchResult = AudioSearchResult;

