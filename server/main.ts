// Hyperfield Studio API server for Mesha. In dev, Vite proxies /api here; after `npm run build`
// this server also serves dist/ so one process is enough.
//   npm run server   (PORT=8788)
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { StudioService, parseRun } from "./studio/service.ts";

const PORT = Number(process.env.PORT ?? 8788);
const HOST = process.env.HOST ?? "127.0.0.1";
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");

const log = (level: "info" | "error", msg: string) => {
  const fn = level === "error" ? console.error : console.log;
  fn(`[${new Date().toISOString()}] ${msg}`);
};

const studio = new StudioService(log);

type Handler = (req: http.IncomingMessage, url: URL, body: any) => Promise<unknown>;
const routes: [string, RegExp, Handler][] = [];
const route = (method: string, pattern: string, h: Handler) =>
  routes.push([method, new RegExp("^" + pattern.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$"), h]);

route("GET", "/api/studio", async () => studio.info());
route("GET", "/api/studio/grammar", async () => studio.grammar());
route("POST", "/api/studio/run", async (_r, _u, body) => studio.run(parseRun(body)));

async function stream<T>(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  parse: (body: any) => T,
  run: (input: T, onText: (text: string) => void, signal: AbortSignal) => Promise<unknown>,
) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  let input: T;
  try {
    input = parse(raw ? JSON.parse(raw) : undefined);
  } catch (err: any) {
    res.writeHead(400, { "content-type": "application/json" });
    return res.end(JSON.stringify({ error: err?.message ?? String(err) }));
  }
  const closed = new AbortController();
  res.on("close", () => closed.abort());
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
  const send = (event: string, data: unknown) =>
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  try {
    send("done", await run(input, (text) => send("text", { text }), closed.signal));
  } catch (err: any) {
    send("error", { error: err?.message ?? String(err), status: err?.status ?? 500 });
  }
  res.end();
}

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

async function serveStatic(pathname: string, res: http.ServerResponse) {
  const file = path.join(DIST, path.normalize(pathname === "/" ? "/index.html" : pathname));
  if (!file.startsWith(DIST)) return false;
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream" });
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (url.pathname === "/api/studio/run/stream" && req.method === "POST") {
    return stream(req, res, parseRun, (r, on, sig) => studio.run(r, on, sig));
  }
  for (const [method, re, h] of routes) {
    const m = re.exec(url.pathname);
    if (!m || method !== req.method) continue;
    (req as any).params = m.groups ?? {};
    try {
      let body: unknown;
      if (req.method !== "GET") {
        let raw = "";
        for await (const chunk of req) raw += chunk;
        body = raw ? JSON.parse(raw) : undefined;
      }
      const out = await h(req, url, body);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(out));
    } catch (err: any) {
      res.writeHead(err?.status ?? 400, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: err?.message ?? String(err) }));
    }
    return;
  }
  if (req.method === "GET" && !url.pathname.startsWith("/api/") && ((await serveStatic(url.pathname, res)) || (await serveStatic("/", res)))) {
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not found" }));
});

server.listen(PORT, HOST, () => log("info", `Mesha Studio API on http://${HOST}:${PORT}`));

let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  log("info", "shutting down");
  server.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
