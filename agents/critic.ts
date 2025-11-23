// Critic agent runner

import { eachValueFrom } from "rxjs-for-await";

type CriticDeps = {
  buildAgent: () => Promise<any>;
};

export async function runCritic(
  researchDrafts: Record<string, string>,
  deps: CriticDeps,
) {
  console.log("\n================ CRITIC ================");

  const criticAgent = await deps.buildAgent();
  const criticPrompt = `
You are the **Critic Agent**.
Do not call any tools. Only critique the drafts using your own reasoning.

Evaluate the following research drafts for completeness and quality.
Identify:
- missing info
- factual inconsistencies
- unclear reasoning

DRAFTS:
${JSON.stringify(researchDrafts, null, 2)}

Respond with a JSON:
{
  "needsRevision": true/false,
  "notes": "..."
}
`;

  let criticNotes = "";
  const criticEvents = criticAgent.runTask(criticPrompt, "claude-sonnet-4-20250514");
  for await (const ev of eachValueFrom(criticEvents)) {
    if (ev.type === "message" && ev.message?.content) {
      for (const part of ev.message.content) {
        // deno-lint-ignore no-explicit-any
        const txt = (part as any)?.text;
        if (typeof txt === "string") {
          criticNotes += txt;
          console.log("[Critic msg]", txt.trim());
        }
      }
    }
  }

  return criticNotes;
}
