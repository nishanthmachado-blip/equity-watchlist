import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isReadTool, pickTool, argsFor, findId, KINDS } from "../stockscans.mjs";

const b64url = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
// What a research MCP server like StockScans might offer (its real tool names are not published)
const TOOLS = [
  { name: "search_companies", description: "Find a listed Indian company by name or NSE symbol; returns companyKey.", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "getConcallSummary", description: "Summary of the latest earnings concall for companies.", inputSchema: { type: "object", properties: { companyKeys: { type: "array", items: { type: "string" } } }, required: ["companyKeys"] } },
  { name: "getResultsCalendar", description: "Latest results calendar: companies that declared results, with revenue and profit.", inputSchema: { type: "object", properties: { fromDate: { type: "string" }, limit: { type: "integer" } } } },
  { name: "get_shareholding_pattern", description: "Promoter, FII, DII and public shareholding by quarter.", inputSchema: { type: "object", properties: { symbol: { type: "string" }, quarters: { type: "integer", default: 8 } }, required: ["symbol"] } },
  { name: "get_insider_trades", description: "Insider trades, bulk and block deals.", inputSchema: { type: "object", properties: { symbol: { type: "string" } } } },
  { name: "save_note", description: "Save a note to the user's StockScans notes.", inputSchema: { type: "object", properties: { text: { type: "string" } } } },
  { name: "delete-watchlist", description: "Remove a watchlist." },
  { name: "get_peers", description: "Peers of a company.", annotations: { readOnlyHint: false } }
];

test("StockScans tools: read-only filter, picking a tool per panel button, arguments from the schema", () => {
  assert.deepEqual(TOOLS.filter(isReadTool).map(t => t.name), ["search_companies", "getConcallSummary", "getResultsCalendar", "get_shareholding_pattern", "get_insider_trades"]);
  assert.equal(isReadTool({ name: "createScan" }), false); assert.equal(isReadTool({ name: "get_ratios", annotations: { destructiveHint: true } }), false);
  assert.equal(pickTool(TOOLS, "concall").name, "getConcallSummary");
  assert.equal(pickTool(TOOLS, "events"), null, "a market-wide results calendar is not about this stock");
  assert.equal(pickTool(TOOLS, "shareholding").name, "get_shareholding_pattern");
  assert.equal(pickTool(TOOLS, "deals").name, "get_insider_trades");
  assert.equal(pickTool(TOOLS, "peers"), null, "a peers tool marked as writing is never picked");
  assert.deepEqual(argsFor(TOOLS[3].inputSchema, { symbol: "ITC", company: "ITC Ltd" }), { symbol: "ITC" }, "optional fields left to the server");
  assert.deepEqual(argsFor(TOOLS[0].inputSchema, { symbol: "ITC", company: "ITC Ltd" }), { query: "ITC Ltd" });
  assert.deepEqual(argsFor(TOOLS[1].inputSchema, { symbol: "ITC", key: "c-77" }), { companyKeys: ["c-77"] }, "a list field gets a one-item list");
  assert.deepEqual(argsFor({ properties: { company_id: { type: "integer" } } }, { symbol: "ITC", key: "77" }), { company_id: 77 });
  // StockScans' optional list: anyOf [array, null] (pydantic) → still a one-item list
  const cal = { name: "getResultsCalendar", description: "Results calendar", inputSchema: { type: "object", properties: { companyKeys: { anyOf: [{ type: "array", items: { type: "string" } }, { type: "null" }], default: null }, limit: { anyOf: [{ type: "integer" }, { type: "null" }] } } } };
  assert.deepEqual(argsFor(cal.inputSchema, { symbol: "ONGC", company: "Oil & Natural Gas" }), { companyKeys: ["ONGC"] });
  assert.equal(pickTool([cal], "events").name, "getResultsCalendar", "with a company filter it is about this stock");
  assert.equal(findId({ results: [{ company_id: "c-1", symbol: "ITCHOTELS" }, { company_id: "c-77", symbol: "ITC" }] }, "ITC"), "c-77");
  assert.equal(findId({ data: { matches: [{ companyKey: "itc-hotels", nse: "ITCHOTELS" }, { companyKey: "itc", nse: "NSE:ITC" }] } }, "ITC"), "itc", "nested replies too");
  assert.ok(Object.keys(KINDS).length >= 6);
});

async function fakeStockScans() {
  const st = { codes: new Map(), tokens: new Set(), calls: [] };
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, `http://${req.headers.host}`), origin = `http://${req.headers.host}`;
    let body = ""; for await (const c of req) body += c;
    const json = (code, obj, h = {}) => { res.writeHead(code, { "Content-Type": "application/json", ...h }); res.end(JSON.stringify(obj)); };
    if (u.pathname === "/.well-known/oauth-protected-resource/mcp") return json(200, { resource: `${origin}/mcp`, authorization_servers: [origin] });
    if (u.pathname === "/.well-known/oauth-authorization-server") return json(200, { issuer: origin, authorization_endpoint: `${origin}/authorize`, token_endpoint: `${origin}/token`, registration_endpoint: `${origin}/register` });
    if (u.pathname === "/register") { const r = JSON.parse(body); st.redirect = r.redirect_uris[0]; return json(201, { client_id: "ss-1", redirect_uris: r.redirect_uris }); }
    if (u.pathname === "/authorize") {
      const code = crypto.randomBytes(8).toString("hex"); st.codes.set(code, u.searchParams.get("code_challenge"));
      res.writeHead(302, { Location: `${u.searchParams.get("redirect_uri")}?code=${code}&state=${u.searchParams.get("state")}` }); return res.end();
    }
    if (u.pathname === "/token") {
      const f = new URLSearchParams(body), ch = st.codes.get(f.get("code"));
      if (!ch || b64url(crypto.createHash("sha256").update(f.get("code_verifier")).digest()) !== ch) return json(400, { error: "invalid_grant" });
      const t = `tok-${crypto.randomBytes(4).toString("hex")}`; st.tokens.add(t); return json(200, { access_token: t, token_type: "Bearer", expires_in: 3600, refresh_token: "r1" });
    }
    if (u.pathname !== "/mcp") return json(404, {});
    if (!st.tokens.has(String(req.headers.authorization || "").replace(/^Bearer /, ""))) return json(401, { error: "unauthorized" }, { "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp"` });
    const msg = JSON.parse(body);
    if (msg.method === "notifications/initialized") { res.writeHead(202); return res.end(); }
    if (msg.method === "initialize") return json(200, { jsonrpc: "2.0", id: msg.id, result: { protocolVersion: "2025-06-18", capabilities: {}, serverInfo: { name: "fake-stockscans" } } }, { "Mcp-Session-Id": "s1" });
    if (msg.method === "tools/list") return json(200, { jsonrpc: "2.0", id: msg.id, result: { tools: TOOLS } });
    const { name, arguments: a = {} } = msg.params; st.calls.push([name, a]);
    const text = t => json(200, { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: typeof t === "string" ? t : JSON.stringify(t) }] } });
    if (name === "search_companies") return text({ results: [{ companyKey: "c-1", symbol: "ITCHOTELS" }, { companyKey: "c-77", symbol: "ITC" }] });
    if (name === "getConcallSummary") return a.companyKeys?.[0] === "c-77" ? text("**Q2 FY27 concall**\nCigarette volumes up 6%; FMCG margins improving.") : json(200, { jsonrpc: "2.0", id: msg.id, result: { isError: true, content: [{ type: "text", text: "Error executing tool getConcallSummary: 1 validation error for getConcallSummaryArguments companyKeys Field required" }] } });
    if (name === "get_shareholding_pattern") return text({ symbol: a.symbol, promoter: 0, fii: 40.1, dii: 45.2 });
    return text({});
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  return { st, url: `http://127.0.0.1:${server.address().port}/mcp`, close: () => server.close() };
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });

test("server: connect StockScans (OAuth), test, stock panel lookups (kept a day), Ask AI uses its tools, write tools refused", async () => {
  const ss = await fakeStockScans(), seen = [];
  const ai = http.createServer(async (req, res) => { // an OpenAI-compatible AI that calls a StockScans tool once
    let body = ""; for await (const ch of req) body += ch; seen.push({ url: req.url, body });
    if (req.url === "/v1/models") { res.writeHead(200, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ data: [{ id: "llama-3.3-70b-versatile" }] })); }
    const b = JSON.parse(body), hasTool = b.messages.some(m => m.role === "tool");
    res.writeHead(200, { "Content-Type": "text/event-stream" }); const ev = o => res.write(`data: ${JSON.stringify(o)}\n\n`);
    if (!hasTool) ev({ choices: [{ delta: { tool_calls: [{ index: 0, id: "t1", function: { name: "stockscans__get_shareholding_pattern", arguments: "{\"symbol\":\"ITC\"}" } }] }, finish_reason: "tool_calls" }] });
    else { ev({ choices: [{ delta: { content: "FIIs hold 40.1% (from StockScans)." } }] }); ev({ choices: [{ delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 100, completion_tokens: 8 } }); }
    res.write("data: [DONE]\n\n"); res.end();
  });
  await new Promise(r => ai.listen(0, "127.0.0.1", r));
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "ew-588-")), port = await freePort(), dead = "http://127.0.0.1:9", base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.mjs"], { cwd: root, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SETUP_CODE: "c588", AUTO_FUNDAMENTALS: "0", KITE_MCP_ENABLED: "0", EOD: "0", BACKUP: "0", ANGEL_PRICES: "0", NSE_BASE: dead, NSE_ARCHIVE_BASE: dead, YAHOO_BASE: dead, YAHOO_CHART_BASE: dead, SCREENER_BASE: dead, STOOQ_BASE: dead, GOOGLE_FINANCE_BASE: dead, AMFI_NAV_URL: `${dead}/x`, MFAPI_BASE: dead, STOCKSCANS_MCP_URL: ss.url, AI_BASE_GROQ: `http://127.0.0.1:${ai.address().port}/v1` }, stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; child.stdout.on("data", d => log += d); child.stderr.on("data", d => log += d);
  const call = async (p, { cookie, body } = {}) => { const r = await fetch(`${base}${p}`, { method: body ? "POST" : "GET", redirect: "manual", headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let json = null; try { json = JSON.parse(t); } catch { /* text */ } return { status: r.status, json, text: t, cookie: (r.headers.get("set-cookie") || "").split(";")[0] }; };
  try {
    for (let i = 0; i < 100 && !log.includes("running at"); i++) await new Promise(r => setTimeout(r, 100));
    const ck = (await call("/api/auth/setup", { body: { code: "c588", username: "owner", password: "owner-pass-phrase" } })).cookie;
    assert.equal((await call("/api/stockscans/status", { cookie: ck })).json.connected, false);
    assert.deepEqual((await call("/api/stockscans/kinds", { cookie: ck })).json.kinds, [], "no panel until connected");
    // Connect → StockScans' login page; the user allows; StockScans sends the browser back to the app
    const c = (await call("/api/stockscans/connect", { cookie: ck, body: {} })).json; assert.match(c.authUrl, /\/authorize\?/);
    assert.equal(ss.st.redirect, `${base}/api/stockscans/callback`, "the address the user is on");
    const back = (await fetch(c.authUrl, { redirect: "manual" })).headers.get("location");
    const cb = await call(back.replace(base, ""), { cookie: ck }); assert.equal(cb.status, 200, cb.text); assert.match(cb.text, /StockScans connected/);
    assert.equal((await call(`/api/stockscans/callback?code=x&state=nope`, { cookie: ck })).status, 400, "a stale link");
    const st = (await call("/api/stockscans/status", { cookie: ck })).json; assert.equal(st.connected, true); assert.equal(st.tools.length, 8);
    const saved = await fs.readFile(path.join(dataDir, "users", (await call("/api/auth/me", { cookie: ck })).json.user.id, "stockscans.json"), "utf8");
    assert.ok(!/tok-/.test(saved), "tokens are sealed at rest");
    // Test connection: every tool, with the write ones marked blocked
    const t = (await call("/api/stockscans/test", { cookie: ck })).json.tools;
    assert.deepEqual(t.filter(x => !x.readOnly).map(x => x.name), ["save_note", "delete-watchlist", "get_peers"]);
    // the stock card's panel
    const kinds = (await call("/api/stockscans/kinds", { cookie: ck })).json.kinds;
    assert.deepEqual(kinds.map(k => [k.kind, k.tool]), [["concall", "getConcallSummary"], ["shareholding", "get_shareholding_pattern"], ["deals", "get_insider_trades"]]);
    const cc = (await call("/api/stockscans/lookup", { cookie: ck, body: { kind: "concall", symbol: "ITC", company: "ITC Ltd" } })).json;
    assert.match(cc.text, /Cigarette volumes up 6%/); assert.equal(cc.cached, false);
    assert.deepEqual(ss.st.calls.slice(0, 2), [["search_companies", { query: "ITC" }], ["getConcallSummary", { companyKeys: ["c-77"] }]], "found StockScans' key for the company first");
    const again = (await call("/api/stockscans/lookup", { cookie: ck, body: { kind: "concall", symbol: "ITC", company: "ITC Ltd" } })).json;
    assert.equal(again.cached, true); assert.equal(ss.st.calls.length, 2, "kept for the day: StockScans not asked again");
    assert.equal((await call("/api/stockscans/lookup", { cookie: ck, body: { kind: "peers", symbol: "ITC" } })).status, 502);
    // Ask AI: StockScans tools are offered (read ones only), the AI's call runs, the answer comes back
    await call("/api/ai/provider", { cookie: ck, body: { provider: "groq", key: "gsk_test_key_123456" } });
    const chat = await call("/api/ai/chat", { cookie: ck, body: { message: "Are FIIs buying ITC?" } });
    assert.match(chat.text, /FIIs hold 40\.1% \(from StockScans\)/);
    const req1 = JSON.parse(seen.find(s => s.url === "/v1/chat/completions").body), names = req1.tools.map(x => x.function.name);
    assert.ok(names.includes("stockscans__get_shareholding_pattern") && names.includes("stock_detail")); assert.ok(!names.some(n => /save_note|delete|get_peers/.test(n)));
    assert.match(req1.messages[0].content, /never the user's quantities/);
    assert.deepEqual(ss.st.calls.at(-1), ["get_shareholding_pattern", { symbol: "ITC" }]);
    // switched off for Ask AI → not offered; disconnect → panel gone
    await call("/api/stockscans/ai", { cookie: ck, body: { on: false } });
    await call("/api/ai/chat", { cookie: ck, body: { message: "Again?" } });
    const reqs = seen.filter(s => s.url === "/v1/chat/completions"), last = JSON.parse(reqs.at(-1).body);
    assert.ok(!(last.tools || []).some(x => x.function.name.startsWith("stockscans__")));
    await call("/api/stockscans/disconnect", { cookie: ck, body: {} });
    assert.equal((await call("/api/stockscans/status", { cookie: ck })).json.connected, false);
  } finally { child.kill(); ss.close(); ai.close(); await fs.rm(dataDir, { recursive: true, force: true }); }
});
