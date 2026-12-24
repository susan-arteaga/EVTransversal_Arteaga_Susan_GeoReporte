// Servidor opcional para ensayar con datos ficticios en el mismo computador.
import { createServer } from "node:http";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
const file = "ensayo.json";
let rows = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
createServer(async (req, res) => {
  const origin = req.headers.origin || "";
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) && origin) {
    res.writeHead(403);
    res.end();
    return;
  }
  res.setHeader(
    "Access-Control-Allow-Origin",
    origin || "http://localhost:8100",
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  function reply(status, value) {
    console.log(req.method, req.url, status);
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(value));
  }
  if (req.method === "OPTIONS") return reply(204);
  const match = /^\/reports(?:\/([\w-]+))?$/.exec(req.url);
  if (!match) return reply(404, {});
  const id = match[1];
  if (req.method === "GET") return reply(200, rows);
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 2500000) return reply(413, {});
    }
    const idx = rows.findIndex((x) => x.id === id);
    if (id && idx < 0) return reply(404, {});
    let result;
    if (req.method === "DELETE" && id) rows.splice(idx, 1);
    else if ((req.method === "PUT" && id) || (req.method === "POST" && !id)) {
      const { data } = JSON.parse(raw);
      const report = JSON.parse(data);
      if (!report.key || !report.title) return reply(400, {});
      const i = id
        ? idx
        : rows.findIndex((x) => JSON.parse(x.data).key === report.key);
      result = { id: rows[i]?.id || randomUUID(), data };
      if (i >= 0) rows[i] = result;
      else rows.push(result);
    } else return reply(405, {});
    writeFileSync(file, JSON.stringify(rows));
    reply(!result ? 204 : id ? 200 : 201, result);
  } catch {
    reply(400, {});
  }
}).listen(8787, "127.0.0.1", () =>
  console.log("http://127.0.0.1:8787/reports"),
);
