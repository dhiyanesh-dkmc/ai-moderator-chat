const https = require('https');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;
const themes = "Zebra";
const complexity = "high";

async function testV2() {

    const complexityMap = {
        low: "fun, simple, hypothetical scenarios",
        medium: "social, opinionated, trends",
        high: "deeply philosophical, ethical dilemmas, futuristic, abstract"
    };
    const style = complexityMap[complexity];

    console.log("Testing with Vibe:", style.toUpperCase());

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

    console.log("Sending Request...");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: promptText }] }],
                // Same as server code (commented out)
            })
        });

        if (!response.ok) {
            console.error(`ERROR STATUS: ${response.status}`);
            console.error(`ERROR TEXT: ${await response.text()}`);
            return;
        }

        const data = await response.json();
        console.log("SUCCESS! Raw JSON:");
        console.log(JSON.stringify(data, null, 2));

    } catch (e) {
        console.error("EXCEPTION:", e);
    }
}

testV2();
