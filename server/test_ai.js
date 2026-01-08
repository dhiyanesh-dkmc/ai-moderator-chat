const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

async function testAI() {
    console.log("Testing Gemini API...");
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.error("ERROR: No API Key found in .env");
        return;
    }
    console.log("API Key loaded (first 5 chars):", key.substring(0, 5) + "...");

    const genAI = new GoogleGenerativeAI(key);
    // Trying the model we set
    const modelName = "gemini-1.5-flash-latest";
    console.log(`Using model: ${modelName}`);

    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const prompt = "Explain the concept of 'Risk' in less than 20 words.";
        console.log(`Sending prompt: "${prompt}"`);

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        console.log("SUCCESS! Response:", text);
    } catch (error) {
        console.error("FAILED. Error details:");
        console.error(error);
    }
}

testAI();
