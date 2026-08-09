import React, { useState, useEffect } from 'react';
import { HomePage } from './pages/HomePage';
import { RoomPage } from './pages/RoomPage';
import { User } from './types';
import { createFirestoreRoom } from './services/firestoreRoom';

export default function App() {
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [initialUser, setInitialUser] = useState<Partial<User>>({
    name: 'Anonymous Listener',
    avatar: '🎧'
  });

  // Check URL query parameters for room link e.g. /?room=ABCD12
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setCurrentRoomId(roomParam.toUpperCase());
    }
  }, []);

  const handleCreateRoom = async (user: Partial<User>) => {
    setInitialUser(user);
    let createdRoomId: string | null = null;

    // Direct, fast room creation in Firebase Firestore
    try {
      createdRoomId = await createFirestoreRoom(user);
    } catch (fsErr) {
      console.error('Firestore room creation error:', fsErr);
    }

    // Optional notification to backend server if available
    fetch('/api/room/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user })
    }).then(res => {
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        return res.json();
      }
    }).then(data => {
      if (data?.roomId) {
        // Backend also initialized room
      }
    }).catch(() => {
      // Backend unavailable on static platforms like Vercel (safe ignore)
    });

    if (createdRoomId) {
      const newUrl = `${window.location.pathname}?room=${createdRoomId}`;
      window.history.pushState({ path: newUrl }, '', newUrl);
      setCurrentRoomId(createdRoomId);
    }
  };

  const handleJoinRoom = (roomId: string, user: Partial<User>) => {
    setInitialUser(user);
    const newUrl = `${window.location.pathname}?room=${roomId}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    setCurrentRoomId(roomId);
  };

  const handleLeaveRoom = () => {
    window.history.pushState({}, '', window.location.pathname);
    setCurrentRoomId(null);
  };

  if (currentRoomId) {
    return (
      <RoomPage
        roomId={currentRoomId}
        initialUser={initialUser}
        onLeaveRoom={handleLeaveRoom}
      />
    );
  }

  return (
    <HomePage
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
    />
  );
}
