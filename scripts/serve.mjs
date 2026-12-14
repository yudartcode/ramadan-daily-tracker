// Serves `out/` the way GitHub Pages does: under the base path, with directory redirects and 404.html.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "/ramadan-daily-tracker";
const PORT = Number(process.env.PORT ?? 3000);
const ROOT = "out";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/vnd.microsoft.icon",
  ".woff2": "font/woff2",
};

if (!existsSync(ROOT)) {
  console.error("Folder out/ belum ada. Jalankan `npm run build` dulu.");
  process.exit(1);
}

const isFile = (p) => existsSync(p) && statSync(p).isFile();

createServer((req, res) => {
  const { pathname, search } = new URL(req.url, "http://localhost");
  const send = (status, file) => {
    res.writeHead(status, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    if (req.method === "HEAD") res.end();
    else createReadStream(file).pipe(res);
  };
  const missing = () => send(404, join(ROOT, "404.html"));

  let path;
  try {
    path = normalize(decodeURIComponent(pathname));
  } catch {
    return missing();
  }
  if (path !== BASE && !path.startsWith(`${BASE}/`)) return missing();
  const file = join(ROOT, path.slice(BASE.length));
  if (isFile(file)) return send(200, file);
  if (isFile(join(file, "index.html"))) {
    if (path.endsWith("/")) return send(200, join(file, "index.html"));
    res.writeHead(301, { Location: `${pathname}/${search}` });
    return res.end();
  }
  if (isFile(`${file}.html`)) return send(200, `${file}.html`);
  missing();
}).listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}/`));
