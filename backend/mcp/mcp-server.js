
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createServer } from "node:http";

const PORT = Number(process.env.PORT || 8788);

function createZiwanServer() {
  const server = new McpServer({
    name: "ziwan-yattra",
    version: "1.0.0"
  });

  server.registerTool(
    "ziwan_yatra_info",
    {
      title: "ZIWAN YATTRA Information",
      description:
        "Get information about the ZIWAN YATTRA website and its services."
    },
    async () => ({
      content: [
        {
          type: "text",
          text: [
            "Welcome to ZIWAN YATTRA.",
            "Website: https://ziwanyattra.com",
            "Services include:",
            "Latest News",
            "Daily Updates",
            "News Articles",
            "Daily Tools",
            "Creator Services",
            "Government Services",
            "This is the official ZIWAN YATTRA website information tool."
          ].join("\n")
        }
      ]
    })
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
      service: "ZIWAN YATTRA MCP"
    }));
    return;
  }

  if (req.url?.startsWith("/mcp")) {
    nodeHandler(req, res).catch((error) => {
      console.error("MCP request error:", error);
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

