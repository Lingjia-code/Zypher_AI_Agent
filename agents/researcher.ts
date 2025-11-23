// Researcher agent runner per ticker

import { eachValueFrom } from "rxjs-for-await";

type ResearcherDeps = {
  buildAgent: () => Promise<any>;
};

export async function runResearchers(tickers: string[], deps: ResearcherDeps) {
  const researchDrafts: Record<string, string> = {};

  for (const ticker of tickers) {
    console.log(`\n================ RESEARCHER for ${ticker} ================`);

    const researcherAgent = await deps.buildAgent();
    const researcherPrompt = `
    You are the **Researcher Agent**.

    IMPORTANT RULES:
    - Do NOT use "firecrawl_search"
    - ONLY use "firecrawl_scrape" to fetch web content
    - You must directly guess 2–3 high-quality finance news URLs for ticker "${ticker}"
    - Valid domains include: Yahoo Finance, CNBC, MarketWatch, Reuters, Bloomberg (public articles only)
    - You MUST provide at least 2 scrape calls.

    Examples of valid URLs:
    - https://finance.yahoo.com/quote/${ticker}
    - https://www.marketwatch.com/investing/stock/${ticker}
    - https://www.cnbc.com/quotes/${ticker}

    Your tasks:
    1. Produce 2–3 finance news URLs for "${ticker}".
    2. For each URL, call firecrawl_scrape({ url, formats: ["markdown"], onlyMainContent: true })
    3. Extract:
    - business updates
    - earnings trends
    - risks
    - competitive positioning
    - valuation and growth outlook
    4. Finally, output a JSON:
    {
    "ticker": "${ticker}",
    "summary": "...",
    "sources": [ ... ]
    }
    `;

    const researcherEvents = researcherAgent.runTask(
      researcherPrompt,
      "claude-sonnet-4-20250514",
    );

    let draft = "";
    for await (const ev of eachValueFrom(researcherEvents)) {
      if (ev.type === "message" && ev.message?.content) {
        for (const part of ev.message.content) {
          // deno-lint-ignore no-explicit-any
          const txt = (part as any)?.text;
          if (typeof txt === "string") {
            draft += txt;
            console.log(`[Researcher ${ticker} msg]`, txt.trim());
          }
        }
      }
      if (ev.type === "tool_use") {
        console.log("Researcher tool call:", ev.toolName);
      }
    }

    researchDrafts[ticker] = draft;
  }

  return researchDrafts;
}
