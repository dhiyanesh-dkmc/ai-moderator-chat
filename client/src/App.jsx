import React, { useState, useEffect } from 'react';
import ChatRoom from './components/ChatRoom';
import Lobby from './components/Lobby';
import io from 'socket.io-client';
import './styles/design.css';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const socket = io(SERVER_URL);

function App() {
  const [view, setView] = useState('landing'); // landing, lobby, chat
  const [mode, setMode] = useState(null); // create, join

  const [username, setUsername] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [users, setUsers] = useState([]);
  const [isOwner, setIsOwner] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Socket Listeners
    socket.on('room_created', ({ accessKey, username }) => {
      setAccessKey(accessKey);
      setIsOwner(true);
      setView('lobby');
      setIsLoading(false);
    });

    socket.on('room_joined', (data) => {
      setAccessKey(data.accessKey);
      setIsOwner(data.isOwner);
      setView(data.status === 'active' ? 'chat' : 'lobby');
      setIsLoading(false);
    });

    socket.on('user_list_update', (list) => {
      setUsers(list);
    });

    socket.on('chat_started', () => {
      setView('chat');
    });

    socket.on('error', (msg) => {
      alert(msg);
      setIsLoading(false);
    });

    return () => {
      socket.off('room_created');
      socket.off('room_joined');
      socket.off('user_list_update');
      socket.off('chat_started');
      socket.off('error');
    };
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    setIsLoading(true);
    // Timeout fallback in case server is dead
    setTimeout(() => setIsLoading(false), 5000);
    socket.emit('create_room', { username });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 5000);
    socket.emit('join_room', { username, accessKey });
  };

  const startChat = () => {
    socket.emit('start_chat', { room_id: accessKey });
  };

  /* --- RENDERERS --- */

  if (view === 'chat') {
    return (
      <div className="app-container">
        <ChatRoom
          socket={socket}
          username={username}
          accessKey={accessKey}
          isOwner={isOwner}
          onLeave={() => window.location.reload()}
        />
      </div>
    );
  }

  if (view === 'lobby') {
    return (
      <div className="app-container">
        <Lobby
          accessKey={accessKey}
          username={username}
          users={users}
          isOwner={isOwner}
          onStartChat={startChat}
        />
      </div>
    );
  }

  // Landing
  return (
    <div className="app-container">
      <div className="chat-window landing-container">
        <h1 style={{ background: 'linear-gradient(45deg, #f09433, #bc1888)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          AI Moderator
        </h1>

        {!mode && (
          <div style={{ width: '100%', marginTop: 20 }}>
            <button className="primary-btn" onClick={() => setMode('create')}>Create New Room</button>
            <button className="primary-btn" style={{ background: '#333', marginTop: 10 }} onClick={() => setMode('join')}>Join Existing Room</button>
          </div>
        )}

        {mode === 'create' && (
          <form onSubmit={handleCreate} style={{ width: '100%' }}>
            <input
              className="landing-input"
              placeholder="Enter your name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <button type="submit" className="primary-btn" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create & Get Key'}
            </button>
            <div onClick={() => setMode(null)} style={{ marginTop: 15, cursor: 'pointer', fontSize: 13, textDecoration: 'underline' }}>Back</div>
          </form>
        )}

        {mode === 'join' && (
          <form onSubmit={handleJoin} style={{ width: '100%' }}>
            <input
              className="landing-input"
              placeholder="Enter your name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              className="landing-input"
              placeholder="Access Key (e.g. happy-tiger)"
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              required
            />
            <button type="submit" className="primary-btn" disabled={isLoading}>
              {isLoading ? 'Joining...' : 'Join Lobby'}
            </button>
            <div onClick={() => setMode(null)} style={{ marginTop: 15, cursor: 'pointer', fontSize: 13, textDecoration: 'underline' }}>Back</div>
          </form>
        )}

      </div>
    </div>
  );
}

export default App;
