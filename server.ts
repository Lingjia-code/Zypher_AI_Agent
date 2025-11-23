// server.ts - serves frontend + exposes /analyze API

import { handleUserRequest } from "./main.ts";

const PORT = 8000;

// Helper: serve static files under /public
async function serveStaticFile(path: string) {
  try {
    const file = await Deno.readFile(path);
    const contentType = path.endsWith(".html")
      ? "text/html"
      : path.endsWith(".js")
      ? "text/javascript"
      : path.endsWith(".css")
      ? "text/css"
      : "text/plain";

    return new Response(file, {
      headers: { "Content-Type": contentType },
    });
  } catch {
    return null;
  }
}

Deno.serve({ port: PORT }, async (req) => {
  const url = new URL(req.url);
  const path = url.pathname;

  if (req.method === "GET" && path === "/") {
    const file = await serveStaticFile("./public/index.html");
    return file ?? new Response("index.html not found", { status: 404 });
  }

  if (req.method === "POST" && path === "/analyze") {
    const body = await req.json();
    console.log("DEBUG body:", body);   
    const query = body.query;
    console.log("DEBUG query:", query);

    if (!query) {
      return new Response("Missing 'query'", { status: 400 });
    }

    const result = await handleUserRequest(query);

    return new Response(JSON.stringify({ result }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  // Fallback
  return new Response("Not found", { status: 404 });
});

console.log(`Server running at http://localhost:${PORT}`);
