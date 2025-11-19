import { GoogleGenAI } from "@google/genai";
import { AnalysisResult, GroundingSource } from "../types";

const apiKey = process.env.API_KEY;

// Initialize the client only when needed to ensure environment variable availability
const getClient = () => {
  if (!apiKey) {
    throw new Error("API_KEY is not defined in the environment");
  }
  return new GoogleGenAI({ apiKey });
};

export const analyzeText = async (text: string): Promise<AnalysisResult> => {
  const ai = getClient();

  if (!text || text.trim().length < 50) {
    throw new Error("Please enter at least 50 characters to perform a reliable analysis.");
  }

  const systemInstruction = `
    You are an expert plagiarism detection and academic integrity AI. 
    Your goal is to analyze the provided text for potential plagiarism using Google Search to find matches.
    
    You must output your analysis in a STRICT JSON format inside a markdown code block like this:
    \`\`\`json
    {
      "originalityScore": 85,
      "scoreBreakdown": {
        "exactMatch": 5,
        "paraphrased": 10,
        "original": 85
      },
      "summary": "A brief summary of the analysis...",
      "flaggedSegments": [
        { 
          "text": "The exact text segment from the input...", 
          "type": "exact", 
          "explanation": "Found verbatim on..." 
        },
        { 
          "text": "Another segment...", 
          "type": "paraphrased", 
          "explanation": "Heavily modified from..." 
        }
      ]
    }
    \`\`\`

    Rules:
    1. 'originalityScore' should be 0 to 100 (100 being completely original).
    2. 'scoreBreakdown' must sum to roughly 100%. 
       - 'exactMatch': percentage of text that matches sources word-for-word (Verbatim).
       - 'paraphrased': percentage of text that is reworded, summarized, or restructured but retains the original idea/argument without attribution.
       - 'original': percentage of unique content.
    3. In 'flaggedSegments', the 'text' field MUST be an EXACT quote from the provided input text so it can be highlighted programmatically. 
    4. **IMPORTANT**: 'flaggedSegments' must be EXHAUSTIVE. Include ALL detected instances of plagiarism, not just a few examples. I need to highlight the entire document.
    5. 'type' in flaggedSegments must be either "exact" or "paraphrased".
    6. Use the Google Search tool to verify claims and find sources.
    7. Be precise in distinguishing between "exact" matches (red flag) and "paraphrased" (orange flag).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // Flash is fast and supports grounding
      contents: text,
      config: {
        systemInstruction: systemInstruction,
        tools: [{ googleSearch: {} }], // Enable Google Search Grounding
        // specific config rules for search tool: DO NOT set responseMimeType or responseSchema
        temperature: 0.1, // Low temperature for consistent analysis
      },
    });

    // 1. Extract Grounding Metadata (The Real Sources)
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: GroundingSource[] = [];

    groundingChunks.forEach((chunk: any) => {
      if (chunk.web) {
        sources.push({
          title: chunk.web.title || "Web Source",
          uri: chunk.web.uri,
        });
      }
    });

    // 2. Parse the Text Response for the JSON analysis
    const responseText = response.text || "";
    
    // Regex to extract JSON from markdown blocks
    const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/);
    let parsedData: any = {
      originalityScore: 0,
      scoreBreakdown: { exactMatch: 0, paraphrased: 0, original: 0 },
      summary: "Analysis failed to parse.",
      flaggedSegments: []
    };

    if (jsonMatch && jsonMatch[1]) {
      try {
        parsedData = JSON.parse(jsonMatch[1]);
      } catch (e) {
        console.error("Failed to parse JSON from model response", e);
        parsedData.summary = responseText; // Fallback to raw text
      }
    } else {
      // If no JSON block found, try to parse the whole text if it looks like JSON, otherwise fallback
      try {
        parsedData = JSON.parse(responseText);
      } catch (e) {
        parsedData.summary = responseText;
        parsedData.originalityScore = 50; // Neutral score on parse fail
      }
    }

    // Ensure scoreBreakdown exists even if model forgets it
    if (!parsedData.scoreBreakdown) {
      parsedData.scoreBreakdown = {
        exactMatch: 100 - (parsedData.originalityScore || 0),
        paraphrased: 0,
        original: parsedData.originalityScore || 0
      };
    }

    return {
      originalityScore: parsedData.originalityScore ?? 0,
      scoreBreakdown: parsedData.scoreBreakdown,
      summary: parsedData.summary || "No summary provided.",
      flaggedSegments: parsedData.flaggedSegments || [],
      sources: sources, // These come strictly from the grounding metadata
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};