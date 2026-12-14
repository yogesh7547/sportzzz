
import "dotenv/config";
import { generateWithGroq } from "../src/services/ai/providers/groq.provider.js";

const context = {
  match: {
    homeTeam: "Arsenal",
    awayTeam: "Liverpool",
    homeScore: 1,
    awayScore: 0,
    status: "live",
  },
  event: {
    type: "penalty",
    minute: 69,
    team: "Arsenal",
    player: "Bukayo paka",
    description: "Goal missed",
  },
};

async function testGroq() {
  console.log("Testing Groq commentary generation...\n");

  const startTime = Date.now();

  try {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY is not configured in .env");
    }

    const commentary = await generateWithGroq(context);

    const duration = Date.now() - startTime;

    console.log("Groq test successful!\n");
    console.log("Generated commentary:");
    console.log(commentary);
    console.log(`\nResponse time: ${duration} ms`);
  } catch (error) {
    console.error("\nGroq test failed:");

    console.error(error.message || error);
  }
}

testGroq();
