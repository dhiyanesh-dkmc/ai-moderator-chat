const { run, get, all } = require('./db');
const randomWords = require('random-words');
require('dotenv').config();

// STATIC "BRAIN" - 50+ High Quality Conversation Starters (Fallback)
const STATIC_BRAIN = [
    "If [THEME] was a currency, who would be the richest person you know?",
    "Is [THEME] something you learn, or something you are born with?",
    "Does society value [THEME] too much, or not enough?",
    "What is the 'dark side' of [THEME] that nobody likes to admit?",
    "If you could trade [THEME] for total safety, would you?",
    "Is [THEME] a uniquely human experience, or do animals feel it too?",
    "Does [THEME] bring people closer together, or ultimately drive them apart?",
    "If you had to explain [THEME] to an AI, what story would you tell?",
    "Is the pursuit of [THEME] selfish or selfless?",
    "Can you have [THEME] without sacrificing freedom?",
    "What is the biggest lie society tells us about [THEME]?",
    "If [THEME] disappeared tomorrow, what would replace it?",
    "Is [THEME] more art or science?",
    "Who in history represents the perfect ideal of [THEME]?",
    "Does getting older change your view on [THEME]?",
    "Is [THEME] a destination or a journey?",
    "Would a perfect utopia have [THEME], or have no need for it?",
    "Is [THEME] stronger in silence or in words?",
    "Does [THEME] come from within, or from the people around us?",
    "If you wrote a book about [THEME], what would the title be?",
    "Is it better to have [THEME] and lose it, or never have it?",
    "Can money buy a version of [THEME]?",
    "Is [THEME] a young person's game?",
    "Does the modern internet kill [THEME] or enhance it?",
    "If [THEME] had a color, what would it be?",
    "Is [THEME] rational or emotional?",
    "What is the most dangerous thing about [THEME]?",
    "Does [THEME] make you weak or strong?",
    "If you could ban one misconception about [THEME], what would it be?",
    "Is [THEME] absolute, or does it change depending on culture?",
    "Can you measure [THEME]?",
    "Is [THEME] a right or a privilege?",
    "Does [THEME] create order or chaos?",
    "If ghosts existed, would they care about [THEME]?",
    "Is [THEME] inevitable?",
    "Does [THEME] require sacrifice?",
    "Who taught you the most about [THEME]?",
    "Is [THEME] better in theory or in practice?",
    "Does [THEME] exist in nature, or did we invent it?",
    "If you could relive one moment related to [THEME], what would it be?",
    "Is [THEME] infinite?",
    "Does [THEME] have a sound?",
    "Can you have to much [THEME]?",
    "Is [THEME] the most important thing in life?",
    "Does [THEME] require courage?",
    "Is [THEME] a burden?",
    "Does [THEME] set you free?",
    "Can you force [THEME]?",
    "Is [THEME] a mystery we will never solve?",
    "Does [THEME] belong to the past, present, or future?"
];

const chatHandlers = (io, socket) => {

    // Create Room
    socket.on('create_room', async ({ username }) => {
        try {
            const key = randomWords({ exactly: 1, join: '-', min: 2, max: 2 }) || 'active-room';
            await run("INSERT INTO rooms (id, owner_id, status) VALUES (?, ?, 'lobby')", [key, socket.id]);
            await run("INSERT OR REPLACE INTO users (id, room_id, username, is_owner, socket_id) VALUES (?, ?, ?, 1, ?)", [socket.id, key, username, socket.id]);

            socket.join(key);
            socket.emit('room_created', { accessKey: key, username });
            io.to(key).emit('user_list_update', await getUsersInRoom(key));

        } catch (err) {
            console.error(err);
            socket.emit('error', 'Failed to create room.');
        }
    });

    // Join Room
    socket.on('join_room', async ({ username, accessKey }) => {
        try {
            const room = await get("SELECT * FROM rooms WHERE id = ?", [accessKey]);
            if (!room) {
                socket.emit('error', 'Room not found.');
                return;
            }
            await run("INSERT OR REPLACE INTO users (id, room_id, username, is_owner, socket_id) VALUES (?, ?, ?, 0, ?)", [socket.id, accessKey, username, socket.id]);

            socket.join(accessKey);
            socket.emit('room_joined', { accessKey, username, status: room.status, isOwner: false });
            io.to(accessKey).emit('user_list_update', await getUsersInRoom(accessKey));

            if (room.status === 'active') {
                const messages = await all("SELECT * FROM messages WHERE room_id = ? ORDER BY timestamp ASC", [accessKey]);
                socket.emit('chat_history', messages);
            }

        } catch (err) {
            console.error(err);
            socket.emit('error', 'Failed to join room.');
        }
    });

    // Start Chat
    socket.on('start_chat', async ({ room_id }) => {
        const room = await get("SELECT * FROM rooms WHERE id = ?", [room_id]);
        if (room && room.owner_id === socket.id) {
            await run("UPDATE rooms SET status = 'active' WHERE id = ?", [room_id]);
            io.to(room_id).emit('chat_started');
        }
    });

    // Send Message
    socket.on('send_message', async ({ room_id, username, content, type = 'text' }) => {
        try {
            await run("INSERT INTO messages (room_id, user_id, username, content, type) VALUES (?, ?, ?, ?, ?)", [room_id, socket.id, username, content, type]);

            const message = { room_id, user_id: socket.id, username, content, type, timestamp: new Date() };
            io.to(room_id).emit('receive_message', message);

            if (type === 'ans') {
                advanceTurn(io, room_id);
            }
        } catch (err) {
            console.error(err);
        }
    });

    // Update Themes & Batch Generate
    socket.on('update_themes', async ({ room_id, themes, complexity = 'medium' }) => {
        try {
            await run("UPDATE rooms SET theme = ?, complexity = ? WHERE id = ?", [themes, complexity, room_id]);

            io.to(room_id).emit('receive_message', {
                username: 'System',
                content: `Themes updated: ${themes} (Complexity: ${complexity}). Brainstorming new questions...`,
                type: 'system',
                timestamp: new Date()
            });

            // 1. Fill the queue
            await populateQuestionQueue(io, room_id, themes, complexity);

            // 2. Assign the first one
            const room = await get("SELECT current_turn_index FROM rooms WHERE id = ?", [room_id]);
            assignQuestionFromQueue(io, room_id, room.current_turn_index);

        } catch (err) {
            console.error(err);
        }
    });

    // Regenerate (Pop next from queue)
    socket.on('regenerate_question', async ({ room_id }) => {
        const room = await get("SELECT current_turn_index FROM rooms WHERE id = ?", [room_id]);
        if (room) {
            assignQuestionFromQueue(io, room_id, room.current_turn_index);
        }
    });
};

/* --- Helpers --- */

async function getUsersInRoom(room_id) {
    return await all("SELECT username, is_owner FROM users WHERE room_id = ?", [room_id]);
}

async function advanceTurn(io, room_id) {
    const room = await get("SELECT * FROM rooms WHERE id = ?", [room_id]);
    const users = await all("SELECT * FROM users WHERE room_id = ? ORDER BY created_at ASC", [room_id]);

    if (!users.length) return;

    let nextIndex = (room.current_turn_index + 1) % users.length;
    await run("UPDATE rooms SET current_turn_index = ? WHERE id = ?", [nextIndex, room_id]);

    assignQuestionFromQueue(io, room_id, nextIndex);
}

// --------------------------------------------------------------------------
// BATCH GENERATION LOGIC
// --------------------------------------------------------------------------

async function populateQuestionQueue(io, room_id, themes, complexity) {
    console.log(`[AI] Batch generating for Room: ${room_id}`);

    // Clear old queue
    await run("DELETE FROM question_queue WHERE room_id = ?", [room_id]);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.log("[AI] No API Key.");
        io.to(room_id).emit('system_alert', { message: "⚠️ No API Key found." });
        return;
    }

    const complexityMap = {
        low: "fun, simple, hypothetical scenarios",
        medium: "social, opinionated, trends",
        high: "deeply philosophical, ethical dilemmas, futuristic, abstract"
    };
    const style = complexityMap[complexity] || complexityMap['medium'];

    // "Butter up" logic + Hard constraint on Format
    const promptText = `
    Role: You are a world-class conversation facilitator and philosopher.
    Topic: "${themes}"
    Style/Vibe: ${style.toUpperCase()}
    
    Objective:
    Generate 15 profound, insightful questions that will sustain a long, deep conversation.
    
    Logical Requirements:
    1. **Deconstruct the Theme**: Don't just ask about the word. Ask about the *conflicts* behind it.
       - Example (Theme: "Freedom"): Don't ask "Do you like freedom?". Ask "Is true freedom compatible with a safe society?"
    2. **Use Multiple Angles**:
       - 5 Questions on **Personal Experience** (Memories, feelings).
       - 5 Questions on **Society & Ethics** (Right vs Wrong, Future, Culture).
       - 5 Questions on **Abstract/Philosophical** (Definitions, Paradoxes).
    3. **Conversation Support**: Ensure every question is open-ended and requires more than a 'yes/no' answer.
    
    Guidelines:
    - Keep questions under 30 words.
    - Be provocative but respectful.
    
    CRITICAL OUTPUT FORMAT:
    You MUST output a valid JSON ARRAY of strings.
    Example: ["Q1...", "Q2..."]
    Do not start with \`\`\`json. Just the raw array.
    `;

    try {
        // SWITCHING TO FLASH-LITE (Preview) to avoid Rate Limits
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite-preview-02-05:generateContent?key=${apiKey}`;

        console.log(`[AI] Attempting ${url} ...`);

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: promptText }] }],
                // Note: Not forcing responseMimeType: "application/json" to avoid 400s if model doesn't support it in this mode
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error(`[AI] API Error ${response.status}:`, errText);

            // Broadcast Error to Chat (Briefly)
            io.to(room_id).emit('receive_message', {
                username: 'System',
                content: `⚠️ AI API ${response.status}. Switching to Static Brain...`,
                type: 'system',
                timestamp: new Date()
            });

            throw new Error(`API ${response.status}`);
        }

        const data = await response.json();
        let text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) throw new Error("No value returned from AI.");

        // Cleanup
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        console.log("[AI] Response:", text.substring(0, 50) + "...");

        let questions;
        try {
            questions = JSON.parse(text);
        } catch (e) {
            console.error("[AI] JSON Parse Error on:", text);
            // Last ditch: Split by newlines if array parse fails
            questions = text.split("\n").filter(l => l.includes("?")).map(l => l.replace(/^[0-9.-]+\s*/, '').trim());
        }

        if (!Array.isArray(questions) || questions.length === 0) throw new Error("No questions extracted");

        // Insert
        for (const q of questions) {
            let cleanQ = q;
            if (typeof q === 'string') cleanQ = q.replace(/^"/, '').replace(/"$/, '');
            await run("INSERT INTO question_queue (room_id, content) VALUES (?, ?)", [room_id, cleanQ]);
        }
        console.log(`[AI] Queued ${questions.length} items from API.`);

    } catch (e) {
        console.error("[AI] Gen Failed, using STATIC BRAIN:", e.message);

        // STATIC BRAIN LOGIC
        // Pick 10 random questions from the massive list
        const shuffled = STATIC_BRAIN.sort(() => 0.5 - Math.random()).slice(0, 15);

        for (const template of shuffled) {
            // Replace [THEME] with actual theme
            // Capitalize theme
            const themeUncapped = themes;
            const themeCapped = themes.charAt(0).toUpperCase() + themes.slice(1);
            const q = template.replace(/\[THEME\]/g, themeCapped);
            await run("INSERT INTO question_queue (room_id, content) VALUES (?, ?)", [room_id, q]);
        }
        console.log(`[AI] Queued 15 items from STATIC BRAIN.`);
    }
}

async function assignQuestionFromQueue(io, room_id, userIndex) {
    const users = await all("SELECT * FROM users WHERE room_id = ? ORDER BY created_at ASC", [room_id]);
    if (!users.length) return;

    // Bounds check
    if (userIndex < 0 || userIndex >= users.length) userIndex = 0;

    const targetUser = users[userIndex];
    io.to(room_id).emit('turn_update', { activeUser: targetUser.username });

    // Pop from Queue
    let questionNode = await get("SELECT * FROM question_queue WHERE room_id = ? ORDER BY id ASC LIMIT 1", [room_id]);
    let questionText;

    if (questionNode) {
        questionText = questionNode.content;
        await run("DELETE FROM question_queue WHERE id = ?", [questionNode.id]);

        // Check if queue runs LOW
        const count = await get("SELECT COUNT(*) as c FROM question_queue WHERE room_id = ?", [room_id]);
        if (count.c < 3) {
            // Silently ignore or warn
        }
    } else {
        questionText = "We ran out of questions! Please update the Theme.";
    }

    io.to(room_id).emit('receive_message', {
        username: 'AI Moderator',
        content: `Question for @${targetUser.username}: ${questionText}`,
        type: 'question',
        assignedTo: targetUser.username,
        timestamp: new Date()
    });

    io.to(targetUser.socket_id).emit('your_turn', { question: questionText });
}

module.exports = chatHandlers;
