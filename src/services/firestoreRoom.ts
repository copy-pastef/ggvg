import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, ensureFirebaseAuth } from '../firebase';
import { RoomState, User, PlaylistItem, ChatMessage, ReactionEvent } from '../types';

// Default initial tracks for newly created rooms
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
  }
];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function createFirestoreRoom(user: Partial<User>): Promise<string> {
  const roomId = generateRoomCode();
  const hostUserId = user.id || `user_${Math.random().toString(36).substring(2, 9)}`;

  const hostUser: User = {
    id: hostUserId,
    name: user.name || 'Room Host',
    avatar: user.avatar || '🎧',
    color: user.color || '#8B5CF6',
    isHost: true,
    joinedAt: Date.now()
  };

  const initialPlaylist: PlaylistItem[] = DEFAULT_TRACKS.map((t, idx) => ({
    ...t,
    id: `track_${idx + 1}`,
    addedBy: 'SyncRoom',
    addedAt: Date.now() + idx * 100
  }));

  const initialRoom: RoomState = {
    roomId,
    hostId: hostUser.id,
    currentAudioUrl: initialPlaylist[0].audioUrl,
    currentTitle: initialPlaylist[0].title,
    currentArtist: initialPlaylist[0].artist,
    currentCoverUrl: initialPlaylist[0].coverUrl,
    isPlaying: true,
    currentPosition: 0,
    lastUpdated: Date.now(),
    playlist: initialPlaylist,
    connectedUsers: [hostUser],
    createdAt: Date.now()
  };

  try {
    await ensureFirebaseAuth();
    const roomRef = doc(db, 'rooms', roomId);
    await setDoc(roomRef, initialRoom);
  } catch (err) {
    console.warn('Firestore create room error (fallback active):', err);
  }

  return roomId;
}

export function subscribeFirestoreRoom(
  roomId: string,
  onUpdate: (roomState: RoomState) => void,
  onError?: (err: Error) => void
) {
  ensureFirebaseAuth();
  const roomRef = doc(db, 'rooms', roomId.toUpperCase());
  return onSnapshot(
    roomRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as RoomState;
        onUpdate(data);
      }
    },
    (error) => {
      if (error.code === 'permission-denied') {
        console.warn('Firestore room access restricted by security rules. Relying on socket/local sync.');
      } else {
        console.warn('Firestore room listener notice:', error.message);
      }
      if (onError) onError(error);
    }
  );
}

export async function joinFirestoreRoom(roomId: string, user: Partial<User>): Promise<User> {
  const cleanRoomId = roomId.toUpperCase();
  const userId = user.id || `user_${Math.random().toString(36).substring(2, 9)}`;

  const fallbackUser: User = {
    id: userId,
    name: user.name || 'Listener',
    avatar: user.avatar || '🎧',
    color: user.color || '#3B82F6',
    isHost: false,
    joinedAt: Date.now()
  };

  try {
    await ensureFirebaseAuth();
    const roomRef = doc(db, 'rooms', cleanRoomId);
    const snap = await getDoc(roomRef);

    if (!snap.exists()) {
      const hostUser: User = {
        ...fallbackUser,
        name: user.name || 'Room Host',
        isHost: true
      };
      await createFirestoreRoom(user);
      return hostUser;
    }

    const roomData = snap.data() as RoomState;
    const existingUsers = roomData.connectedUsers || [];

    let joiningUser: User = {
      id: userId,
      name: user.name || 'Anonymous Listener',
      avatar: user.avatar || '🎧',
      color: user.color || '#3B82F6',
      isHost: roomData.hostId === userId || existingUsers.length === 0,
      joinedAt: Date.now()
    };

    const userIdx = existingUsers.findIndex((u) => u.id === userId || u.name === user.name);
    let updatedUsers: User[];

    if (userIdx >= 0) {
      joiningUser = { ...existingUsers[userIdx], ...user };
      updatedUsers = [...existingUsers];
      updatedUsers[userIdx] = joiningUser;
    } else {
      updatedUsers = [...existingUsers, joiningUser];
    }

    await updateDoc(roomRef, {
      connectedUsers: updatedUsers
    });

    return joiningUser;
  } catch (err) {
    console.warn('Firestore join room warning (using fallback user):', err);
    return fallbackUser;
  }
}

export async function updateFirestoreRoomState(roomId: string, updates: Partial<RoomState>) {
  try {
    await ensureFirebaseAuth();
    const roomRef = doc(db, 'rooms', roomId.toUpperCase());
    await updateDoc(roomRef, {
      ...updates,
      lastUpdated: Date.now()
    });
  } catch (err) {
    // Permission denied or network issue - fallback gracefully
  }
}

export function subscribeFirestoreChat(
  roomId: string,
  onMessages: (messages: ChatMessage[]) => void
) {
  ensureFirebaseAuth();
  const messagesRef = collection(db, 'rooms', roomId.toUpperCase(), 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'asc'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: ChatMessage[] = [];
      snapshot.forEach((docSnap) => {
        msgs.push({ id: docSnap.id, ...docSnap.data() } as ChatMessage);
      });
      onMessages(msgs);
    },
    (error) => {
      // Permission denied or network issue
    }
  );
}

export async function sendFirestoreChatMessage(roomId: string, msg: Omit<ChatMessage, 'id'>) {
  try {
    await ensureFirebaseAuth();
    const messagesRef = collection(db, 'rooms', roomId.toUpperCase(), 'messages');
    await addDoc(messagesRef, {
      ...msg,
      timestamp: Date.now()
    });
  } catch (err) {
    // Handled gracefully
  }
}

export function subscribeFirestoreReactions(
  roomId: string,
  onReaction: (reaction: ReactionEvent) => void
) {
  ensureFirebaseAuth();
  const reactionsRef = collection(db, 'rooms', roomId.toUpperCase(), 'reactions');
  const q = query(reactionsRef, orderBy('timestamp', 'desc'), limit(10));

  return onSnapshot(
    q,
    (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data() as ReactionEvent;
          onReaction({ id: change.doc.id, ...data });
        }
      });
    },
    (error) => {
      // Permission denied or network issue
    }
  );
}

export async function sendFirestoreReactionEvent(roomId: string, react: Omit<ReactionEvent, 'id'>) {
  try {
    await ensureFirebaseAuth();
    const reactionsRef = collection(db, 'rooms', roomId.toUpperCase(), 'reactions');
    await addDoc(reactionsRef, {
      ...react,
      timestamp: Date.now()
    });
  } catch (err) {
    // Handled gracefully
  }
}

