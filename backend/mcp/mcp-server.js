
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createServer } from "node:http";

const PORT = Number(process.env.PORT || 8788);

const BACKEND =
  process.env.ZIWAN_BACKEND_API_URL ||
  "https://ziwan-yattra-backend.onrender.com";

const WEBSITE = "https://ziwanyattra.com";

async function getPosts() {
  const response = await fetch(`${BACKEND}/api/daily-posts`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    throw new Error(`Website API error: ${response.status}`);
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.posts)) {
    throw new Error("Invalid news data received from website.");
  }

  return data.posts;
}

function formatPosts(posts) {
  if (!posts.length) return "No published updates found.";

  return posts.slice(0, 15).map((post, index) => {
    const slug = post.slug || "";
    const url = slug
      ? `${WEBSITE}/article.html?slug=${encodeURIComponent(slug)}`
      : WEBSITE;

    return [
      `${index + 1}. ${post.title || "Untitled"}`,
      `Category: ${post.category || "General"}`,
      `Date: ${post.published_at || post.created_at || "Not available"}`,
      `Summary: ${post.description || post.summary || "No summary available"}`,
      `Article: ${url}`
    ].join("\n");
  }).join("\n\n");
}

function createZiwanServer() {
  const server = new McpServer({
    name: "ziwan-yattra",
    version: "1.1.0"
  });

  // TOOL 1: Website information
  server.registerTool(
    "ziwan_yatra_info",
    {
      title: "ZIWAN YATTRA Information",
      description: "Get information about ZIWAN YATTRA and its services."
    },
    async () => ({
      content: [{
        type: "text",
        text: [
          "Welcome to ZIWAN YATTRA.",
          `Website: ${WEBSITE}`,
          "Services: Latest News, Daily Updates, News Articles,",
          "128 Daily Tools, Creator Services, Government Services,",
          "Education and Gaming."
        ].join("\n")
      }]
    })
  );

  // TOOL 2: Latest news
  server.registerTool(
    "ziwan_latest_news",
    {
      title: "ZIWAN YATTRA Latest News",
      description: "Fetch the latest published news from the live website."
    },
    async () => {
      try {
        const posts = await getPosts();

        const news = posts.filter(post =>
          ["News", "National", "International", "Local"]
            .includes(post.category)
        );

        return {
          content: [{
            type: "text",
            text: `LATEST ZIWAN YATTRA NEWS\n\n${formatPosts(news)}`
          }]
        };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Could not fetch latest news: ${error.message}`
          }]
        };
      }
    }
  );

  // TOOL 3: Daily updates
  server.registerTool(
    "ziwan_daily_updates",
    {
      title: "ZIWAN YATTRA Daily Updates",
      description: "Fetch published daily updates, news, sports and gaming."
    },
    async () => {
      try {
        const posts = await getPosts();

        return {
          content: [{
            type: "text",
            text: `DAILY UPDATES\n\n${formatPosts(posts)}`
          }]
        };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Could not fetch daily updates: ${error.message}`
          }]
        };
      }
    }
  );

  // TOOL 4: Daily tools catalogue
  server.registerTool(
    "ziwan_daily_tools",
    {
      title: "ZIWAN YATTRA Daily Tools",
      description: "Read the 128 available tools and their categories."
    },
    async () => {
      try {
        const response = await fetch(
          `${WEBSITE}/daily-tools.html`,
          { signal: AbortSignal.timeout(20000) }
        );

        if (!response.ok) {
          throw new Error(`Website error: ${response.status}`);
        }

        const html = await response.text();

        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]*>/g, " ")
          .replace(/&nbsp;/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 14000);

        return {
          content: [{
            type: "text",
            text: `ZIWAN YATTRA DAILY TOOLS CATALOGUE\n128 tools\n${text}`
          }]
        };
      } catch (error) {
        return {
          isError: true,
          content: [{
            type: "text",
            text: `Could not fetch tools: ${error.message}`
          }]
        };
      }
    }
  );

  return server;
}

const mcpHandler = createMcpHandler(createZiwanServer);
const nodeHandler = toNodeHandler(mcpHandler);

const httpServer = createServer((req, res) => {
  if (req.url === "/health" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "application/json"
    });

    res.end(JSON.stringify({
      status: "ok",
      service: "ZIWAN YATTRA MCP",
      version: "1.1.0",
      tools: 4
    }));
    return;
  }

  if (req.url?.startsWith("/mcp")) {
    nodeHandler(req, res).catch(error => {
      console.error("MCP error:", error);

      if (!res.headersSent) {
        res.writeHead(500);
        res.end("MCP server error");
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("Not Found");
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`ZIWAN YATTRA MCP running on port ${PORT}`);
});
