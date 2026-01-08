import React, { useState, useEffect, useRef } from 'react';
import '../styles/design.css';

function ChatRoom({ socket, username, accessKey, isOwner, onLeave }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [typingUser, setTypingUser] = useState('');
    const [themes, setThemes] = useState('');
    const [showThemePanel, setShowThemePanel] = useState(false);

    // Turn Logic
    const [myTurn, setMyTurn] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [assignedUser, setAssignedUser] = useState('');
    const [isAnswering, setIsAnswering] = useState(false); // New explicit mode

    const messagesEndRef = useRef(null);

    useEffect(() => {
        // We assume joined already via App.jsx

        socket.on('chat_history', (history) => {
            setMessages(history);
        });

        socket.on('receive_message', (msg) => {
            setMessages((prev) => [...prev, msg]);

            // If it's a question for ME
            if (msg.type === 'question' && msg.assignedTo === username) {
                setMyTurn(true);
                setCurrentQuestion(msg.content);
            } else if (msg.type === 'question') {
                setMyTurn(false);
                setAssignedUser(msg.assignedTo);
            }
        });

        socket.on('turn_update', ({ activeUser }) => {
            setMyTurn(activeUser === username);
            setAssignedUser(activeUser);
        });

        socket.on('assigned_question', ({ content }) => {
            setMyTurn(true);
            setCurrentQuestion(content);
        });

        socket.on('user_typing', (user) => {
            setTypingUser(user);
            setTimeout(() => setTypingUser(''), 3000);
        });

        return () => {
            socket.off('chat_history');
            socket.off('receive_message');
            socket.off('turn_update');
            socket.off('assigned_question');
            socket.off('user_typing');
        };
    }, [username]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const [answerInput, setAnswerInput] = useState(''); // Separate state for answer

    const sendMessage = (e) => {
        e.preventDefault();
        if (input.trim()) {
            socket.emit('send_message', {
                room_id: accessKey,
                username,
                content: input,
                type: 'text'
            });
            setInput('');
        }
    };

    const submitAnswer = () => {
        if (answerInput.trim()) {
            socket.emit('send_message', {
                room_id: accessKey,
                username,
                content: answerInput,
                type: 'ans'
            });
            setAnswerInput('');
            setMyTurn(false);
            setIsAnswering(false);
            setCurrentQuestion(null);
        }
    };

    const handleTyping = (e) => {
        setInput(e.target.value);
        if (!isTyping) {
            setIsTyping(true);
            socket.emit('typing', { room_id: accessKey, username });
            setTimeout(() => setIsTyping(false), 3000);
        }
    };

    const [complexity, setComplexity] = useState('medium');

    const updateThemes = () => {
        if (themes.trim()) {
            socket.emit('update_themes', { room_id: accessKey, themes, complexity });
            setShowThemePanel(false);
            setThemes('');
        }
    };

    const regenerateQuestion = () => {
        socket.emit('regenerate_question', { room_id: accessKey });
    };

    return (
        <div className="chat-window">
            <div className="chat-header">
                <div style={{ fontWeight: 'bold' }}>
                    {isOwner ? '👑 ' : ''}{username}
                </div>
                <div>
                    {isOwner && (
                        <button
                            onClick={() => setShowThemePanel(!showThemePanel)}
                            style={{ marginRight: 10, background: 'none', border: '1px solid #ccc', borderRadius: 5, cursor: 'pointer' }}
                        >
                            Themes
                        </button>
                    )}
                    <button onClick={onLeave} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer' }}>Exit</button>
                </div>
            </div>

            {/* Turn Indicator Banner */}
            {myTurn && (
                <div style={{ background: '#8e2de2', color: 'white', padding: 10, textAlign: 'center', fontSize: 13 }}>
                    ✨ <strong>It's your turn!</strong>
                </div>
            )}
            {!myTurn && assignedUser && (
                <div style={{ background: '#f9fafb', color: '#666', padding: 5, textAlign: 'center', fontSize: 11 }}>
                    Waiting for <strong>{assignedUser}</strong> to answer...
                </div>
            )}

            {/* Theme Panel */}
            <div className={`theme-panel ${showThemePanel ? 'visible' : ''}`}>
                <h4>Set Discussion Themes</h4>
                <input
                    type="text"
                    placeholder="e.g. Technology, Philosophy"
                    value={themes}
                    onChange={(e) => setThemes(e.target.value)}
                    style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
                />

                <h5 style={{ margin: '10px 0 5px', opacity: 0.8 }}>Complexity</h5>
                <div style={{ display: 'flex', gap: 10, marginBottom: 15 }}>
                    {['low', 'medium', 'high'].map(level => (
                        <button
                            key={level}
                            onClick={() => setComplexity(level)}
                            style={{
                                flex: 1,
                                padding: '5px 0',
                                borderRadius: 5,
                                border: '1px solid #ddd',
                                background: complexity === level ? '#8e2de2' : '#f5f5f5',
                                color: complexity === level ? 'white' : '#666',
                                textTransform: 'capitalize',
                                cursor: 'pointer',
                                fontSize: 13
                            }}
                        >
                            {level}
                        </button>
                    ))}
                </div>

                <button onClick={updateThemes} className="primary-btn">Update & Start Round</button>
            </div>

            <div className="chat-messages">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`message ${msg.username === username ? 'outgoing' : msg.type === 'question' ? 'ai-question' : 'incoming'}`}>
                        {msg.type !== 'question' && msg.username !== username && <div className="message-meta">{msg.username}</div>}

                        {msg.type === 'question' ? (
                            <div style={{ width: '100%' }}>
                                <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 1 }}>
                                    🤖 Question for @{msg.assignedTo}
                                </div>
                                <div style={{ fontSize: 16, marginBottom: 10 }}>
                                    {msg.content.includes(':') ? msg.content.split(':')[1] : msg.content}
                                </div>

                                {/* Controls for Assigned User */}
                                {msg.assignedTo === username && myTurn && (
                                    // Check if this is the latest question in the list.
                                    messages.slice(idx + 1).filter(m => m.type === 'question').length === 0 && (
                                        <>
                                            {/* State 1: Action Buttons */}
                                            {!isAnswering && (
                                                <div className="question-actions">
                                                    <button
                                                        className="action-btn tick"
                                                        title="Answer"
                                                        onClick={() => setIsAnswering(true)}
                                                    >
                                                        ✔
                                                    </button>
                                                    <button
                                                        className="action-btn refresh"
                                                        title="Regenerate"
                                                        onClick={regenerateQuestion}
                                                    >
                                                        ↻
                                                    </button>
                                                </div>
                                            )}

                                            {/* State 2: Explicit Answer Input (Detached) */}
                                            {isAnswering && (
                                                <div className="answer-box">
                                                    <textarea
                                                        className="inline-answer-input"
                                                        placeholder="Type your official answer here..."
                                                        value={answerInput}
                                                        onChange={(e) => setAnswerInput(e.target.value)}
                                                        autoFocus
                                                    />
                                                    <div style={{ display: 'flex', gap: 10, marginTop: 5 }}>
                                                        <button onClick={submitAnswer} className="primary-btn" style={{ padding: '8px 12px', fontSize: 14, marginTop: 0 }}>Submit Answer</button>
                                                        <button onClick={() => setIsAnswering(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}>Cancel</button>
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )
                                )}
                            </div>
                        ) : msg.content}
                    </div>
                ))}
                {typingUser && <div style={{ fontSize: 12, color: '#aaa', marginLeft: 15 }}>{typingUser} is typing...</div>}
                <div ref={messagesEndRef} />
            </div>


            {/* Global Persistent Chat Input */}
            <div>
                <form className="chat-input-area" onSubmit={sendMessage}>
                    <input
                        type="text"
                        className="chat-input"
                        placeholder="Message..."
                        value={input}
                        onChange={handleTyping}
                    />
                    <button type="submit" disabled={!input.trim()} className="send-btn">
                        Send
                    </button>
                </form>
            </div>
        </div>
    );
}

export default ChatRoom;
