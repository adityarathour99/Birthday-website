import { GoogleGenAI, Type } from "@google/genai";
import { BirthdayWishResponse } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateBirthdayWish = async (name: string, age: number): Promise<BirthdayWishResponse> => {
  try {
    const response = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Write a warm, short birthday wish and a 4-line creative rhyming poem for ${name} who is turning ${age} today. The tone should be festive and magical.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING },
            poem: { type: Type.STRING }
          },
          required: ['message', 'poem']
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as BirthdayWishResponse;
  } catch (error) {
    console.error("Gemini generation error:", error);
    // Fallback
    return {
      message: `Happy ${age}th Birthday, ${name}!`,
      poem: "Roses are red,\nViolets are blue,\nA magical year,\nIs waiting for you!"
    };
  }
};