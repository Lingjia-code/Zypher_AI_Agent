// Multi-Agent Stock Research System Using Zypher + Firecrawl

import "jsr:@std/dotenv/load";
import {
  AnthropicModelProvider,
  createZypherContext,
  ZypherAgent,
} from "@corespeed/zypher";
import { runPlanner } from "./agents/planner.ts";
import { runResearchers } from "./agents/researcher.ts";
import { runCritic } from "./agents/critic.ts";
import { runWriter } from "./agents/writer.ts";

// Helper: get environment variable safely
function getRequiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}

// Try to recover a JSON object from LLM output that may include extra text/code fences
function extractJsonObject(raw: string) {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const candidates = cleaned.match(/\{[\s\S]*?\}/g) ?? [];
  for (let i = candidates.length - 1; i >= 0; i--) {
    try {
      return JSON.parse(candidates[i]);
    } catch {
      continue;
    }
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

// Simple uppercase ticker fallback (1–5 letters)
function detectTickersFromText(text: string) {
  const matches = text.match(/\b[A-Z]{1,5}\b/g) ?? [];
  return Array.from(new Set(matches));
}

// Keep only the final markdown report (drop any preceding agent chatter)
function extractFinalReport(text: string) {
  const marker = "# Stock Research Report";
  const idx = text.lastIndexOf(marker); // pick the final, most complete report
  if (idx >= 0) {
    return text.slice(idx).trim();
  }
  return text.trim();
}

//  Create Global Context
const zypherContext = await createZypherContext(Deno.cwd());

const modelProvider = new AnthropicModelProvider({
  apiKey: getRequiredEnv("ANTHROPIC_API_KEY"),
});

// A generic agent builder
async function buildAgent() {
  const agent = new ZypherAgent(zypherContext, modelProvider);

  // Register Firecrawl MCP (scrape only)
  await agent.mcp.registerServer({
    id: "firecrawl",
    type: "command",
    command: {
      command: "npx",
      args: ["-y", "firecrawl-mcp"],
      env: {
        FIRECRAWL_API_KEY: getRequiredEnv("FIRECRAWL_API_KEY"),
      },
    },
  });

  return agent;
}

//  Multi-Agent Pipeline
export async function runMultiAgentPipeline(userInput: string): Promise<string> {
  const plan = await runPlanner(userInput, {
    buildAgent,
    extractJsonObject,
    detectTickersFromText,
  });

  const researchDrafts = await runResearchers(plan.tickers, { buildAgent });
  const criticNotes = await runCritic(researchDrafts, { buildAgent });

  return await runWriter(
    userInput,
    plan.tickers,
    researchDrafts,
    criticNotes,
    { buildAgent, extractFinalReport },
  );
}

export async function handleUserRequest(query: string) {
  return await runMultiAgentPipeline(query);
}

if (import.meta.main) {
  const q = Deno.args.join(" ");
  if (!q) {
    console.error("Usage: deno run -A main.ts \"Analyze NVDA\"");
    Deno.exit(1);
  }

  const out = await handleUserRequest(q);
  console.log(out);
}
