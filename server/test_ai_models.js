const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

async function testModels() {
    const key = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(key);

    // List of models to try
    const models = [
        "gemini-1.5-flash",
        "gemini-1.5-flash-001",
        "gemini-1.5-pro",
        "gemini-1.0-pro",
        "gemini-pro"
    ];

    console.log("Testing models...");

    for (const modelName of models) {
        console.log(`\n--- Testing: ${modelName} ---`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Say hello.");
            const response = await result.response;
            console.log(`✅ SUCCESS with ${modelName}!`);
            console.log("Response:", response.text());
            return; // Exit on first success
        } catch (error) {
            console.log(`❌ FAILED with ${modelName}`);
            // console.log(error.message); 
        }
    }
    console.log("\nAll models failed.");
}

testModels();
