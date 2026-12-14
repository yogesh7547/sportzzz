
import "dotenv/config";

const supportedProviders = ["groq", "gemini",];

const primaryProvider = process.env.AI_PROVIDER || "groq";
const fallbackProvider = process.env.AI_FALLBACK_PROVIDER || "gemini";

if (!supportedProviders.includes(primaryProvider)) {
  throw new Error(`Unsupported AI provider: ${primaryProvider}`);
}

if (!supportedProviders.includes(fallbackProvider)) {
  throw new Error(`Unsupported AI fallback provider: ${fallbackProvider}`);
}

if (primaryProvider === fallbackProvider) {
  throw new Error("Primary and fallback AI providers must be different.");
}

export const aiConfig = {
  primaryProvider,
  fallbackProvider,
};
