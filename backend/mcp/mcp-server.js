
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
        "Get information about the official ZIWAN YATTRA website, news and services."
    },
    async () => ({
      content: [
        {
          type: "text",
          text: [
            "Welcome to ZIWAN YATTRA.",
            "Official website: https://ziwanyattra.com",
            "",
            "Available services:",
            "1. Latest News",
            "2. Daily Updates",
            "3. News Articles",
            "4. Daily Tools",
            "5. Creator Services",
            "6. Government Services",
            "7. Education",
            "8. Gaming",
            "",
            "ZIWAN YATTRA is an independent digital information and creator services platform."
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
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, {
      "Content-Type": "application/json"
    });

    res.end(JSON.stringify({
      status: "ok",
      service: "ZIWAN YATTRA MCP",
      version: "1.0.0"
    }));

    return;
  }

  if (req.url?.startsWith("/mcp")) {
    nodeHandler(req, res);
    return;
  }

  res.writeHead(404, {
    "Content-Type": "application/json"
  });

  res.end(JSON.stringify({
    error: "Not Found"
  }));
});

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`ZIWAN YATTRA MCP running on port ${PORT}`);
});
