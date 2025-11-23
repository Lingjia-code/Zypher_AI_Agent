# AI Multi-Agent Stock Research System  
**Built with Zypher (CoreSpeed), Claude, Firecrawl MCP, Deno**

This project is a **multi-agent autonomous research system** built for the CoreSpeed technical assessment.  

- **Zypher Agent Framework**  
- **Claude Sonnet 4**
- **Firecrawl MCP server**
- **Deno runtime**  
- **Multi-agent (Planner → Researcher → Critic → Writer)**  
- **Frontend**

The system allows users to make **natural-language financial research queries**, including multi-stock comparisons, and automatically produces a professional **markdown research report**.

# Example prompts:
- Compare NVDA, AMD, and AAPL as long-term investments.
- Analyze Tesla and Rivian in the EV sector.

# Multi-Agent：
1. **Planner Agent**  
   - Understands user intent  
   - Extracts tickers  
   - Generates research plan  

2. **Researcher Agent**  
   - Uses **Firecrawl MCP** to scrape finance sites  
   - Extracts news, earnings, risk factors  
   - Produces a structured summary  

3. **Critic Agent**  
   - Checks completeness, missing data, inconsistencies  

4. **Writer Agent**  
   - Produces a polished, professional Markdown report

# Set up and Run
1. ```npm install -g deno```

2. ```deno add jsr:@corespeed/zypher```

   ```deno add npm:rxjs-for-await```

3. API Key to .env file 

    ```ANTHROPIC_API_KEY= ```

   ```FIRECRAWL_API_KEY= ```

4. ```deno run -A --env-file=.env server.ts```