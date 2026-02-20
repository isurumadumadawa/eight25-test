import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export function createGeminiModel() {
  return new ChatGoogleGenerativeAI({
    model: "gemini-2.5-pro",
    temperature: 0,
  });
}
