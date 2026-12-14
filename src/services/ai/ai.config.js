import "dotenv/config";

const provider = process.env.AI_PROVIDER || "groq";

if (provider !== "groq") {
  throw new Error(`Unsupported AI provider: ${provider}`);
}

export const aiConfig = { provider };