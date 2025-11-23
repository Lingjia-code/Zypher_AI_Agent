// Planner agent runner

import { eachValueFrom } from "rxjs-for-await";

type PlannerDeps = {
  buildAgent: () => Promise<any>;
  extractJsonObject: (raw: string) => any;
  detectTickersFromText: (text: string) => string[];
};

export async function runPlanner(userInput: string, deps: PlannerDeps) {
  console.log("\n================ PLANNER ================");

  const plannerAgent = await deps.buildAgent();
  const plannerPrompt = `
You are the **Planner Agent**.
Do not call any tools. You must rely only on your own reasoning.

Your job:
1. Parse the user's request.
2. Detect all stock tickers OR company names.
3. Convert company names → tickers (e.g., "Nvidia" → NVDA)
4. Output ONLY valid JSON (no code fences, no prose) using the user's request; never hardcode example tickers:
{
  "tickers": ["<ticker1>", "<ticker2>"],
  "analysisPlan": "What you will do step-by-step..."
}

User request:
"""${userInput}"""
`;

  const plannerEvents = plannerAgent.runTask(plannerPrompt, "claude-sonnet-4-20250514");
  let plan: any = null;
  let plannerText = "";

  for await (const ev of eachValueFrom(plannerEvents)) {
    if (ev.type === "message" && ev.message?.content) {
      for (const part of ev.message.content) {
        // deno-lint-ignore no-explicit-any
        const text = (part as any)?.text;
        if (typeof text === "string") {
          plannerText += text;
          console.log("[Planner msg]", text.trim());
          const parsed = deps.extractJsonObject(plannerText);
          if (parsed?.tickers?.length) {
            plan = parsed;
          }
        }
      }
    }
  }

  if (!plan?.tickers || plan.tickers.length === 0) {
    const fallback = deps.detectTickersFromText(userInput);
    if (fallback.length) {
      plan = { tickers: fallback, analysisPlan: "Fallback from query text." };
    } else {
      throw new Error("Planner failed to extract tickers.");
    }
  }

  console.log(`[Planner] Detected tickers:`, plan.tickers);
  return plan;
}
