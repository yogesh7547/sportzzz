
const API_BASE = process.env.SPORTZZ_API_URL ?? "http://localhost:8000";

// Safety: this simulator must never target a production server.
if (process.env.NODE_ENV === "production") {
  console.error("Match simulator is disabled in production.");
  process.exit(1);
}

const apiUrl = new URL(API_BASE);

const allowedHosts = ["localhost", "127.0.0.1", "::1"];

if (!allowedHosts.includes(apiUrl.hostname)) {
  console.error("Simulator can only target a local server.");
  process.exit(1);
}

const HOME_TEAM = "Sportzzz FC";
const AWAY_TEAM = "Dev United";

const TICK_DELAY = 3000;

let running = true;
let sequence = 0;
let homeScore = 0;
let awayScore = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      `${options.method ?? "GET"} ${path} failed: ${
        body?.error ?? response.statusText
      }`,
    );
  }

  return body;
}

async function createMatch() {
  const now = Date.now();

  const startTime = new Date(now - 60_000).toISOString();
  const endTime = new Date(now + 2 * 60 * 60 * 1000).toISOString();

  const result = await apiRequest("/matches", {
    method: "POST",
    body: JSON.stringify({
      sport: "football",
      homeTeam: HOME_TEAM,
      awayTeam: AWAY_TEAM,
      startTime,
      endTime,
      homeScore: 0,
      awayScore: 0,
    }),
  });

  return result.data;
}



async function addCommentary(matchId, minute, event) {
  sequence += 1;

  const payload = {
    minute,
    sequence,
    period: minute <= 45 ? "first_half" : "second_half",
    eventType: event.eventType,
    message: event.message,
  };

  // Only include optional fields when they have values.
  if (event.actor) payload.actor = event.actor;
  if (event.team) payload.team = event.team;

  await apiRequest(`/matches/${matchId}/commentary`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  console.log(`[${minute}'] ${event.message}`);
}



async function updateScore(matchId) {
  await apiRequest(`/matches/${matchId}/score`, {
    method: "PATCH",
    body: JSON.stringify({
      homeScore,
      awayScore,
    }),
  });

  console.log(`Score: ${HOME_TEAM} ${homeScore} - ${awayScore} ${AWAY_TEAM}`);
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function generateEvent(minute) {
  const homeAttacking = Math.random() < 0.5;
  const team = homeAttacking ? HOME_TEAM : AWAY_TEAM;
  const opponent = homeAttacking ? AWAY_TEAM : HOME_TEAM;

  const homePlayers = ["Alex Carter", "Daniel Smith", "Ryan Wilson"];
  const awayPlayers = ["Sam Taylor", "Leo Martin", "Chris Brown"];

  const player = randomItem(homeAttacking ? homePlayers : awayPlayers);

  // A goal occurs occasionally.
  if (Math.random() < 0.12) {
    if (homeAttacking) {
      homeScore += 1;
    } else {
      awayScore += 1;
    }

    return {
      eventType: "goal",
      actor: player,
      team,
      message: `GOAL! ${player} scores for ${team}!`,
      isGoal: true,
    };
  }

  const events = [
    {
      eventType: "pass",
      message: `${player} completes a pass in midfield.`,
    },
    {
      eventType: "shot",
      message: `${player} takes a shot, but the goalkeeper saves it.`,
    },
    {
      eventType: "corner",
      message: `${team} wins a corner.`,
    },
    {
      eventType: "foul",
      message: `${player} is fouled by a ${opponent} player.`,
    },
  ];

  const event = randomItem(events);

  return {
    ...event,
    actor: player,
    team,
    isGoal: false,
  };
}

async function simulateMatch(match) {
  console.log(`\nStarting simulation for match ${match.id}`);
  console.log(`${HOME_TEAM} vs ${AWAY_TEAM}`);
  console.log("Press Ctrl+C to stop.\n");

  await addCommentary(match.id, 0, {
    eventType: "kickoff",
    actor: null,
    team: null,
    message: "Kick-off! The match is underway.",
  });

  for (let minute = 1; minute <= 90 && running; minute++) {
    await sleep(TICK_DELAY);

    if (!running) break;

    const event = generateEvent(minute);

    await addCommentary(match.id, minute, event);

    if (event.isGoal) {
      await updateScore(match.id);
    }

    if (minute === 45) {
      await addCommentary(match.id, minute, {
        eventType: "halftime",
        actor: null,
        team: null,
        message: "Half-time! Players head back to the dressing room.",
      });
    }
  }

  if (running) {
    await addCommentary(match.id, 90, {
      eventType: "fulltime",
      actor: null,
      team: null,
      message: `Full-time! Final score: ${homeScore} - ${awayScore}.`,
    });

    console.log("\nSimulation finished.");
  }
}

process.on("SIGINT", () => {
  console.log("\nStopping simulator...");
  running = false;
});

async function main() {
  try {
    const match = await createMatch();

    console.log("Created match:", match);

    await simulateMatch(match);
  } catch (error) {
    console.error("Simulator error:", error.message);
    process.exitCode = 1;
  }
}

main();
