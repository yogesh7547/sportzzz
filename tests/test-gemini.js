import "dotenv/config";
import { generateWithGemini } from "../src/services/ai/providers/gemini.provider.js";

const testContext = {
  sport: "Football",
  homeTeam: "Arsenal",
  awayTeam: "Chelsea",
  score: "2-1",
  event: {
    type: "red_card",
    minute: 78,
    team: "Chelsea",
    player: "Enzo Fernandez",
  },
};

try {
  console.log("Testing Gemini commentary generation...\n");

  const result = await generateWithGemini(testContext);

  console.log("Gemini response:");
  console.log(result);

  console.log("\nGemini test successful!");
} catch (error) {
  console.error("\nGemini test failed:");
  console.error(error.message);
  process.exitCode = 1;
}
