const { GoogleGenAI } = require("@google/genai");

const generateAIResponse = async (systemInstruction, prompt) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is not configured.");
    }

    const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        config: {
            systemInstruction,
        },
        contents: prompt,
    });

    return response.text || "I could not generate a response. Please try again.";
};

module.exports = { generateAIResponse };