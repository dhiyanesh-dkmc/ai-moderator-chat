import React from 'react';
import '../styles/design.css';

function Lobby({ accessKey, username, users, isOwner, onStartChat }) {
    return (
        <div className="chat-window lobby-container">
            <h2 className="lobby-header">Room: {accessKey}</h2>

            <div className="lobby-content">
                <p>Share this key with others to join!</p>
                <div className="key-display">{accessKey}</div>

                <h3 style={{ marginTop: 20 }}>Users Joined:</h3>
                <ul className="user-list">
                    {users.map((u, idx) => (
                        <li key={idx} className="user-item">
                            {u.is_owner ? '👑 ' : ''}{u.username}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="lobby-footer">
                {isOwner ? (
                    <button className="primary-btn" onClick={onStartChat}>
                        Start Chat Session
                    </button>
                ) : (
                    <div className="waiting-msg">Waiting for owner to start...</div>
                )}
            </div>
        </div>
    );
}

export default Lobby;
