import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
const httpServer = createServer(app);

app.use(express.json());

// Initialize Gemini API if key is available
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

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
  socketId: string;
}

export interface RoomState {
  roomId: string;
  hostId: string;
  currentAudioUrl: string;
  currentTitle: string;
  currentArtist: string;
  currentCoverUrl: string;
  currentVideoId?: string;
  isPlaying: boolean;
  currentPosition: number; // in seconds
  lastUpdated: number; // server timestamp ms
  playlist: PlaylistItem[];
  connectedUsers: User[];
  createdAt: number;
}

// In-memory room storage
const rooms: Map<string, RoomState> = new Map();

// Generate unique 6-character room ID
function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Pre-seeded starter audio tracks
const DEFAULT_TRACKS: Omit<PlaylistItem, 'id' | 'addedBy' | 'addedAt'>[] = [
  {
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3',
    title: 'Lofi Study Session Beats',
    artist: 'Lofi Chill Master',
    duration: '2:30',
    genre: 'Lofi Hip Hop',
    coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&auto=format&fit=crop&q=80'
  },
  {
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3',
    title: 'Midnight Synthwave Drive',
    artist: 'Retro Waves',
    duration: '3:15',
    genre: 'Synthwave',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80'
  },
  {
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3',
    title: 'Peaceful Piano Garden',
    artist: 'Acoustic Soul',
    duration: '2:45',
    genre: 'Ambient / Classical',
    coverUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&auto=format&fit=crop&q=80'
  },
  {
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/10/14/audio_9939f792cb.mp3',
    title: 'Sunny Day Acoustic Pop',
    artist: 'Morning Vibe',
    duration: '3:10',
    genre: 'Acoustic Pop',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80'
  },
  {
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/03/10/audio_c2a8f8e025.mp3',
    title: 'Energy Dance Club',
    artist: 'Electro Beats',
    duration: '3:05',
    genre: 'EDM / Dance',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80'
  }
];

function createInitialRoom(roomId: string, hostUser: User): RoomState {
  const firstTrack = DEFAULT_TRACKS[0];
  const playlistItems: PlaylistItem[] = DEFAULT_TRACKS.map((t, idx) => ({
    ...t,
    id: `track_${idx + 1}`,
    addedBy: 'SyncRoom',
    addedAt: Date.now() + idx * 100
  }));

  return {
    roomId,
    hostId: hostUser.id,
    currentAudioUrl: firstTrack.audioUrl,
    currentTitle: firstTrack.title,
    currentArtist: firstTrack.artist,
    currentCoverUrl: firstTrack.coverUrl,
    isPlaying: true,
    currentPosition: 0,
    lastUpdated: Date.now(),
    playlist: playlistItems,
    connectedUsers: [hostUser],
    createdAt: Date.now()
  };
}

// REST API Endpoints

// Create Room
app.post('/api/room/create', (req, res) => {
  const { user } = req.body || {};
  let roomId = generateRoomId();
  while (rooms.has(roomId)) {
    roomId = generateRoomId();
  }

  const hostUser: User = {
    id: user?.id || `user_${Math.random().toString(36).substring(2, 9)}`,
    name: user?.name || 'Host Listener',
    avatar: user?.avatar || '🎵',
    color: user?.color || '#8B5CF6',
    isHost: true,
    joinedAt: Date.now(),
    socketId: ''
  };

  const roomState = createInitialRoom(roomId, hostUser);
  rooms.set(roomId, roomState);

  res.json({
    success: true,
    roomId,
    hostId: hostUser.id,
    roomState
  });
});

// Get Room State
app.get('/api/room/:roomId', (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = rooms.get(roomId);
  if (!room) {
    return res.status(404).json({ success: false, error: 'Room not found' });
  }

  // Calculate projected current position if playing
  const now = Date.now();
  let projectedPos = room.currentPosition;
  if (room.isPlaying) {
    projectedPos += (now - room.lastUpdated) / 1000;
  }

  res.json({
    success: true,
    roomState: {
      ...room,
      projectedPosition: projectedPos,
      serverTime: now
    }
  });
});

// Time Sync Endpoint
app.get('/api/time', (_req, res) => {
  res.json({ serverTime: Date.now() });
});

// Helper to extract YouTube video ID from URL or string
function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

// Helper to search YouTube videos
async function searchYouTubeTracks(query: string) {
  const clean = query.trim();
  const ytId = extractYouTubeId(clean);

  // If query is a direct YouTube link or ID
  if (ytId) {
    return [
      {
        videoId: ytId,
        audioUrl: `https://www.youtube.com/watch?v=${ytId}`,
        title: `YouTube Video (${ytId})`,
        artist: 'YouTube Music',
        channel: 'YouTube',
        duration: '3:45',
        coverUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        thumbnail: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        genre: 'YouTube'
      }
    ];
  }

  // Attempt 1: Fetch from Piped / Invidious YouTube APIs
  const apiUrls = [
    `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(clean)}&filter=music_videos`,
    `https://invidious.drgns.space/api/v1/search?q=${encodeURIComponent(clean)}&type=video`
  ];

  for (const apiUrl of apiUrls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(apiUrl, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
      clearTimeout(timeout);

      if (resp.ok) {
        const data = await resp.json();
        // Piped response format
        if (data.items && Array.isArray(data.items)) {
          const items = data.items.map((i: any) => {
            const vId = i.url ? extractYouTubeId(i.url) || i.url.replace('/watch?v=', '') : i.id;
            return {
              videoId: vId,
              audioUrl: `https://www.youtube.com/watch?v=${vId}`,
              title: i.title || 'YouTube Track',
              artist: i.uploaderName || i.channelTitle || 'YouTube Artist',
              channel: i.uploaderName || 'YouTube',
              duration: i.duration ? `${Math.floor(i.duration / 60)}:${i.duration % 60 < 10 ? '0' : ''}${i.duration % 60}` : '3:30',
              coverUrl: `https://img.youtube.com/vi/${vId}/hqdefault.jpg`,
              thumbnail: `https://img.youtube.com/vi/${vId}/hqdefault.jpg`,
              genre: 'YouTube Music'
            };
          }).filter((r: any) => r.videoId && r.videoId.length === 11);
          if (items.length > 0) return items.slice(0, 8);
        }
        // Invidious response format
        if (Array.isArray(data)) {
          const items = data.filter((i: any) => i.videoId).map((i: any) => ({
            videoId: i.videoId,
            audioUrl: `https://www.youtube.com/watch?v=${i.videoId}`,
            title: i.title || 'YouTube Song',
            artist: i.author || 'YouTube Channel',
            channel: i.author || 'YouTube',
            duration: i.lengthSeconds ? `${Math.floor(i.lengthSeconds / 60)}:${i.lengthSeconds % 60 < 10 ? '0' : ''}${i.lengthSeconds % 60}` : '3:45',
            coverUrl: `https://img.youtube.com/vi/${i.videoId}/hqdefault.jpg`,
            thumbnail: `https://img.youtube.com/vi/${i.videoId}/hqdefault.jpg`,
            genre: 'YouTube Music'
          }));
          if (items.length > 0) return items.slice(0, 8);
        }
      }
    } catch (e) {
      // Continue
    }
  }

  // Attempt 2: Gemini AI model search for song query
  if (ai) {
    try {
      const prompt = `Search YouTube for songs matching query: "${clean}".
Return a JSON array of 6 music video items.
Each item must have:
- videoId: a valid 11 character string YouTube video ID (e.g., "jfKfPfyJRdk", "dQw4w9WgXcQ", "5qap5aO4i9A", "fJ9rUzIMcZQ", "L_LUpnjgPso", "2Vv-BfVoq4g", "09R8_2nJtjg")
- title: string song title
- artist: string channel or artist name
- duration: string e.g. "3:45"
- genre: string

Return ONLY raw JSON inside a \`\`\`json markdown code block.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      });

      const text = response.text || '';
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\[\s*\{[\s\S]*\}\s*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1] || jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => {
            const vId = extractYouTubeId(item.videoId) || 'jfKfPfyJRdk';
            return {
              videoId: vId,
              audioUrl: `https://www.youtube.com/watch?v=${vId}`,
              title: item.title || 'YouTube Track',
              artist: item.artist || 'YouTube Artist',
              channel: item.artist || 'YouTube',
              duration: item.duration || '3:30',
              coverUrl: `https://img.youtube.com/vi/${vId}/hqdefault.jpg`,
              thumbnail: `https://img.youtube.com/vi/${vId}/hqdefault.jpg`,
              genre: item.genre || 'YouTube Music'
            };
          });
        }
      }
    } catch (err) {
      console.error('Gemini YouTube search error:', err);
    }
  }

  // Attempt 3: Curated YouTube fallback list
  const CURATED = [
    { videoId: 'jfKfPfyJRdk', title: 'Lofi Hip Hop Radio - Beats to Relax/Study to', artist: 'Lofi Girl' },
    { videoId: '5qap5aO4i9A', title: 'Lofi Hip Hop Radio - Beats to Sleep/Chill to', artist: 'Lofi Girl' },
    { videoId: 'fJ9rUzIMcZQ', title: 'Queen – Bohemian Rhapsody (Official Video)', artist: 'Queen' },
    { videoId: 'dQw4w9WgXcQ', title: 'Rick Astley - Never Gonna Give You Up', artist: 'Rick Astley' },
    { videoId: 'L_LUpnjgPso', title: 'Synthwave / Chillwave Synth Mix', artist: 'ChillSynth' }
  ];

  return CURATED.map(c => ({
    videoId: c.videoId,
    audioUrl: `https://www.youtube.com/watch?v=${c.videoId}`,
    title: c.title,
    artist: c.artist,
    channel: c.artist,
    duration: '3:30',
    coverUrl: `https://img.youtube.com/vi/${c.videoId}/hqdefault.jpg`,
    thumbnail: `https://img.youtube.com/vi/${c.videoId}/hqdefault.jpg`,
    genre: 'YouTube'
  }));
}

// Audio & YouTube Search API
app.post('/api/audio/search', async (req, res) => {
  const { query } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query is required' });
  }

  const cleanQuery = query.trim();

  // If direct standard MP3/audio URL (not YouTube)
  if (
    (cleanQuery.startsWith('http://') || cleanQuery.startsWith('https://')) &&
    !cleanQuery.includes('youtube.com') &&
    !cleanQuery.includes('youtu.be')
  ) {
    return res.json({
      success: true,
      results: [
        {
          audioUrl: cleanQuery,
          title: 'Direct Audio Stream',
          artist: 'Web Source',
          duration: '3:30',
          coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
          genre: 'Custom'
        }
      ]
    });
  }

  try {
    const youtubeResults = await searchYouTubeTracks(cleanQuery);
    return res.json({
      success: true,
      results: youtubeResults
    });
  } catch (err) {
    console.error('Search error:', err);
    return res.json({
      success: true,
      results: DEFAULT_TRACKS
    });
  }
});

// Alias for youtube/search to keep backwards compatibility if needed
app.post('/api/youtube/search', (req, res) => {
  req.url = '/api/audio/search';
  (app as any).handle(req, res);
});

// Socket.IO Real-Time Engine
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket: Socket) => {
  let currentRoomId: string | null = null;
  let currentUser: User | null = null;

  // Client joins room
  socket.on('join_room', ({ roomId, user }: { roomId: string; user: Partial<User> }) => {
    const formattedRoomId = roomId.toUpperCase().trim();
    let room = rooms.get(formattedRoomId);

    const newUser: User = {
      id: user.id || `user_${Math.random().toString(36).substring(2, 9)}`,
      name: user.name || 'Anonymous Listener',
      avatar: user.avatar || '🎧',
      color: user.color || '#3B82F6',
      isHost: false,
      joinedAt: Date.now(),
      socketId: socket.id
    };

    if (!room) {
      // Room doesn't exist yet, create it with this user as Host
      newUser.isHost = true;
      room = createInitialRoom(formattedRoomId, newUser);
      rooms.set(formattedRoomId, room);
    } else {
      // Check if user is already registered as host or in room
      const existingUserIdx = room.connectedUsers.findIndex(u => u.id === newUser.id);
      if (existingUserIdx >= 0) {
        // Reconnecting user
        newUser.isHost = room.connectedUsers[existingUserIdx].isHost || room.hostId === newUser.id;
        room.connectedUsers[existingUserIdx] = newUser;
      } else {
        // First user connected becomes host if no users present
        if (room.connectedUsers.length === 0 || room.hostId === newUser.id) {
          newUser.isHost = true;
          room.hostId = newUser.id;
        } else {
          newUser.isHost = false;
        }
        room.connectedUsers.push(newUser);
      }
    }

    currentRoomId = formattedRoomId;
    currentUser = newUser;

    socket.join(formattedRoomId);

    // Calculate server position projection
    const now = Date.now();
    let projectedPos = room.currentPosition;
    if (room.isPlaying) {
      projectedPos += (now - room.lastUpdated) / 1000;
    }

    // Send room state back to joining client
    socket.emit('room_state', {
      ...room,
      projectedPosition: projectedPos,
      serverTime: now
    });

    // Notify other clients in room
    socket.to(formattedRoomId).emit('user_joined', {
      user: newUser,
      connectedUsers: room.connectedUsers,
      serverTime: now
    });
  });

  // Host Actions: Play
  socket.on('play', ({ roomId, position }: { roomId: string; position: number }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;
    if (room.hostId !== currentUser.id) return; // Only host has authority

    const now = Date.now();
    room.isPlaying = true;
    room.currentPosition = Math.max(0, position);
    room.lastUpdated = now;

    io.to(roomId).emit('play', {
      position: room.currentPosition,
      serverTime: now,
      updatedBy: currentUser.name
    });
  });

  // Host Actions: Pause
  socket.on('pause', ({ roomId, position }: { roomId: string; position: number }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;
    if (room.hostId !== currentUser.id) return;

    const now = Date.now();
    room.isPlaying = false;
    room.currentPosition = Math.max(0, position);
    room.lastUpdated = now;

    io.to(roomId).emit('pause', {
      position: room.currentPosition,
      serverTime: now,
      updatedBy: currentUser.name
    });
  });

  // Host Actions: Seek
  socket.on('seek', ({ roomId, position }: { roomId: string; position: number }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;
    if (room.hostId !== currentUser.id) return;

    const now = Date.now();
    room.currentPosition = Math.max(0, position);
    room.lastUpdated = now;

    io.to(roomId).emit('seek', {
      position: room.currentPosition,
      serverTime: now,
      updatedBy: currentUser.name
    });
  });

  // Host/User Actions: Change Song / Audio Track / YouTube Video
  socket.on('change_video', ({ roomId, item }: { roomId: string; item: Partial<PlaylistItem> }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;

    const now = Date.now();
    const vid = item.videoId || extractYouTubeId(item.audioUrl || '') || '';

    room.currentVideoId = vid;
    room.currentAudioUrl = item.audioUrl || (vid ? `https://www.youtube.com/watch?v=${vid}` : room.currentAudioUrl);
    room.currentTitle = item.title || 'Audio Track';
    room.currentArtist = item.artist || item.channel || 'Artist';
    room.currentCoverUrl = item.coverUrl || item.thumbnail || (vid ? `https://img.youtube.com/vi/${vid}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80');
    room.currentPosition = 0;
    room.isPlaying = true;
    room.lastUpdated = now;

    const payload = {
      currentAudioUrl: room.currentAudioUrl,
      currentVideoId: vid,
      currentTitle: room.currentTitle,
      currentArtist: room.currentArtist,
      currentCoverUrl: room.currentCoverUrl,
      currentVideoTitle: room.currentTitle,
      currentChannel: room.currentArtist,
      currentThumbnail: room.currentCoverUrl,
      position: 0,
      isPlaying: true,
      serverTime: now,
      updatedBy: currentUser.name
    };

    io.to(roomId).emit('song_changed', payload);
    io.to(roomId).emit('video_changed', payload);
  });

  // Alias for change_song
  socket.on('change_song', (data: { roomId: string; item: Partial<PlaylistItem> }) => {
    socket.emit('change_video', data);
  });

  // Add to Playlist
  socket.on('add_to_playlist', ({ roomId, item }: { roomId: string; item: Omit<PlaylistItem, 'id' | 'addedAt'> }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;

    const newItem: PlaylistItem = {
      ...item,
      id: `item_${Math.random().toString(36).substring(2, 9)}`,
      addedBy: currentUser.name,
      addedAt: Date.now()
    };

    room.playlist.push(newItem);

    io.to(roomId).emit('playlist_updated', {
      playlist: room.playlist,
      addedItem: newItem,
      addedBy: currentUser.name
    });
  });

  // Remove from Playlist
  socket.on('remove_from_playlist', ({ roomId, itemId }: { roomId: string; itemId: string }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;

    room.playlist = room.playlist.filter(item => item.id !== itemId);

    io.to(roomId).emit('playlist_updated', {
      playlist: room.playlist
    });
  });

  // Reorder Playlist (Host only)
  socket.on('reorder_playlist', ({ roomId, playlist }: { roomId: string; playlist: PlaylistItem[] }) => {
    const room = rooms.get(roomId);
    if (!room || !currentUser) return;
    if (room.hostId !== currentUser.id) return;

    room.playlist = playlist;

    io.to(roomId).emit('playlist_updated', {
      playlist: room.playlist
    });
  });

  // Sync Request (Client asking server for current position)
  socket.on('sync_request', ({ roomId }: { roomId: string }) => {
    const room = rooms.get(roomId);
    if (!room) return;

    const now = Date.now();
    let projectedPos = room.currentPosition;
    if (room.isPlaying) {
      projectedPos += (now - room.lastUpdated) / 1000;
    }

    socket.emit('sync_response', {
      currentAudioUrl: room.currentAudioUrl,
      currentTitle: room.currentTitle,
      currentArtist: room.currentArtist,
      currentCoverUrl: room.currentCoverUrl,
      // Backwards compat:
      currentVideoId: room.currentAudioUrl,
      currentVideoTitle: room.currentTitle,
      currentChannel: room.currentArtist,
      isPlaying: room.isPlaying,
      position: projectedPos,
      serverTime: now,
      hostId: room.hostId
    });
  });

  // Reaction Emoji
  socket.on('send_reaction', ({ roomId, emoji }: { roomId: string; emoji: string }) => {
    if (!currentUser) return;
    io.to(roomId).emit('reaction', {
      id: `react_${Math.random().toString(36).substring(2, 9)}`,
      emoji,
      userId: currentUser.id,
      userName: currentUser.name,
      timestamp: Date.now()
    });
  });

  // Chat Message
  socket.on('send_chat', ({ roomId, text }: { roomId: string; text: string }) => {
    if (!currentUser || !text.trim()) return;
    const room = rooms.get(roomId);
    
    io.to(roomId).emit('chat_message', {
      id: `msg_${Math.random().toString(36).substring(2, 9)}`,
      userId: currentUser.id,
      userName: currentUser.name,
      text: text.trim().substring(0, 300),
      isHost: room?.hostId === currentUser.id,
      timestamp: Date.now()
    });
  });

  // Leave Room
  socket.on('leave_room', ({ roomId }: { roomId: string }) => {
    handleUserDisconnect(socket, roomId, currentUser);
    socket.leave(roomId);
  });

  // Disconnect
  socket.on('disconnect', () => {
    if (currentRoomId) {
      handleUserDisconnect(socket, currentRoomId, currentUser);
    }
  });
});

function handleUserDisconnect(socket: Socket, roomId: string, user: User | null) {
  const room = rooms.get(roomId);
  if (!room || !user) return;

  // Remove user from connected users
  room.connectedUsers = room.connectedUsers.filter(u => u.socketId !== socket.id && u.id !== user.id);

  const now = Date.now();

  // If Host left, assign new Host automatically!
  if (room.hostId === user.id) {
    if (room.connectedUsers.length > 0) {
      const nextHost = room.connectedUsers[0];
      nextHost.isHost = true;
      room.hostId = nextHost.id;

      io.to(roomId).emit('host_changed', {
        newHostId: nextHost.id,
        newHostName: nextHost.name,
        connectedUsers: room.connectedUsers,
        serverTime: now
      });
    }
  }

  // Notify remaining users
  io.to(roomId).emit('user_left', {
    userId: user.id,
    userName: user.name,
    connectedUsers: room.connectedUsers,
    serverTime: now
  });

  // Schedule room cleanup if empty for over 30 minutes
  if (room.connectedUsers.length === 0) {
    setTimeout(() => {
      const currentRoom = rooms.get(roomId);
      if (currentRoom && currentRoom.connectedUsers.length === 0) {
        rooms.delete(roomId);
      }
    }, 30 * 60 * 1000);
  }
}

// Vite integration in development vs static file serving in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🎵 SyncRoom Music server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
