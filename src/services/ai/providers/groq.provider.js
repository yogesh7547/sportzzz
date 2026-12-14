
import Groq from "groq-sdk";

export async function generateWithGroq(context) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  const groq = new Groq({ apiKey });

  const prompt = `
You are a live sports commentator for a real-time sports application.

Your job is to turn the supplied match event into ONE short, exciting
live commentary line.

Rules:
- Sound like a professional live sports commentator.
- Be energetic, natural, and dramatic when the event deserves it.
- Keep it concise: ideally 8-18 words.
- Use player and team names when available.
- For goals, make the line especially exciting.
- Do not invent actions, assists, reactions, or other details.
- Only use facts explicitly present in the supplied data.
- Do not explain your response or add quotation marks.
- Return only the commentary line.

Match event data:
${JSON.stringify(context)}
`;

  const completion = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 0.7,
    max_completion_tokens: 256,
    reasoning_effort: "low",
  });

  const commentary = completion.choices[0]?.message?.content?.trim();

  if (!commentary) {
    throw new Error("Groq returned empty commentary.");
  }

  return commentary;
}
