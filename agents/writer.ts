// Writer agent runner

import { eachValueFrom } from "rxjs-for-await";

type WriterDeps = {
  buildAgent: () => Promise<any>;
  extractFinalReport: (text: string) => string;
};

export async function runWriter(
  userInput: string,
  tickers: string[],
  researchDrafts: Record<string, string>,
  criticNotes: string,
  deps: WriterDeps,
) {
  console.log("\n================ WRITER ================");

  const writerAgent = await deps.buildAgent();
  const writerPrompt = `
You are the **Writer Agent**.

Write a final structured report based on:
- User request: "${userInput}"
- Tickers: ${JSON.stringify(tickers)}
- Research drafts: ${JSON.stringify(researchDrafts)}
- Critic notes: ${criticNotes}

Write a polished, professional markdown report:

# Stock Research Report
## Overview
## Individual Stock Summaries
## Comparison
## Risks
## Investment Outlook
`;

  let finalReport = "";
  const writerEvents = writerAgent.runTask(writerPrompt, "claude-sonnet-4-20250514");

  for await (const ev of eachValueFrom(writerEvents)) {
    if (ev.type === "message" && ev.message?.content) {
      for (const part of ev.message.content) {
        // deno-lint-ignore no-explicit-any
        const txt = (part as any)?.text;
        if (typeof txt === "string") {
          finalReport += txt;
          console.log("[Writer msg]", txt.trim());
        }
      }
    }
  }

  return deps.extractFinalReport(finalReport);
}
