// StockScans (stockscans.in) through its hosted MCP server: company research for Indian listed companies (financials,
// 400+ ratios, peers, shareholding, insider / bulk deals, concall summaries, StockScans AI reports, results calendars,
// technicals). One StockScans login per app login, through the standard MCP OAuth (the user logs in to StockScans and
// clicks Allow); tokens live in the user's secret `stockscans.json`.
// Read-only: tools that save, change or delete anything (StockScans can save notes) are never called.
// StockScans does not publish its tool names, so tools are found from tools/list by what they say they do.
// Answers are kept for a day per login (StockScans has daily limits per plan).
import { dfs as fs, dfsSync as fsSync } from "./storage.mjs"; // secret files are sealed at rest (and live in MongoDB when that is on)
import path from "node:path";
import { createMcpClient, createOAuth, McpError } from "./mcp-client.mjs";

export const STOCKSCANS_URL = "https://mcp.stockscans.in/mcp";
const WRITE = /(^|[_\-.\s])(save|create|add|update|delete|remove|write|edit|set|post|put|modify|cancel|place|rename|move|upload|clear)([_\-.\s]|$)|^(save|create|add|update|delete|remove|write|edit|set|post|put|modify|cancel|place|rename|move|upload|clear)[A-Z]/i;
// a tool may run only if its name doesn't say it changes something and the server hasn't marked it as writing
export const isReadTool = t => !!t?.name && typeof t.name === "string" && t.name.length <= 80 && !WRITE.test(t.name) && t.annotations?.readOnlyHint !== false && t.annotations?.destructiveHint !== true;

// What the stock card's StockScans panel can ask for; a tool is picked by matching its name (strong) and description.
export const KINDS = Object.freeze({
  concall: { label: "Concall summary", re: /con-?call|earnings call|conference call|management (commentary|interview)/i },
  shareholding: { label: "Shareholding", re: /share-?holding|holding pattern|promoter|fii|dii|institutional/i, avoid: /insider|bulk|block/i },
  deals: { label: "Insider & bulk deals", re: /insider|bulk|block deal|deals/i },
  financials: { label: "Financials & ratios", re: /ratio|financial|statement|fundamental|profit|balance sheet|valuation/i, avoid: /screen/i },
  peers: { label: "Peers", re: /peer|compar|competitor/i },
  report: { label: "StockScans AI report", re: /\breport|research|analysis/i, avoid: /result|calendar/i },
  technicals: { label: "Chart & technicals", re: /technical|chart|\brsi\b|macd|support|resistance|candle/i, avoid: /share-?holding|holding pattern/i },
  events: { label: "Results & events", re: /calendar|upcoming|event|corporate action|result date|board meeting/i }
});
const SEARCH = /search|find|lookup|look-up|resolve|match|company[_\s-]?list/i;

export function pickTool(tools, kind) {
  const k = KINDS[kind]; if (!k) return null;
  let best = null, bestScore = 0;
  for (const t of tools.filter(isReadTool)) {
    const name = t.name.replace(/[_-]/g, " "), desc = t.fullDescription || t.description || "";
    let s = (k.re.test(name) ? 3 : 0) + (k.re.test(desc) ? 1 : 0);
    if (!s) continue;
    if (k.avoid && (k.avoid.test(name) || k.avoid.test(desc.slice(0, 120)))) s -= 2;
    if (SEARCH.test(name)) s -= 1;
    if (companyFields(t.inputSchema).length) s += 0.5; else s -= 5; // market-wide lists (every company's results) aren't about this stock
    if (s > bestScore) { best = t; bestScore = s; }
  }
  return bestScore >= 1 ? best : null;
}
export const searchTool = tools => tools.filter(isReadTool).find(t => SEARCH.test(t.name)) || tools.filter(isReadTool).find(t => SEARCH.test(t.fullDescription || t.description || ""));

// Which of a tool's fields name the company. StockScans uses e.g. companyKeys (a list of its own company keys); others take
// symbol / ticker / company_id / query. → "symbol" | "key" | "name" | null
export function fieldRole(k) {
  if (/^(symbols?|tickers?|nse_?(symbol|code)s?|stock_?symbols?|scrips?|tradingsymbols?)$/i.test(k) || /symbol|ticker/i.test(k)) return "symbol";
  if (/^(compan(y|ies)[_-]?(keys?|ids?|codes?|slugs?)|keys?|ids?|sid|slugs?|company_?id|companyId|isins?)$/i.test(k) || /compan(y|ies).*(key|id)/i.test(k)) return "key";
  if (/^(compan(y|ies)|company_?names?|names?|query|q|search|stocks?|term|keyword|text)$/i.test(k)) return "name";
  return null;
}
// a list field, also when wrapped as "a list or nothing" (anyOf / oneOf, as Python (pydantic) servers write optional fields)
const variants = p => [p, ...(p?.anyOf || []), ...(p?.oneOf || []), ...(p?.allOf || [])].filter(Boolean);
const isArr = p => variants(p).some(v => (Array.isArray(v.type) ? v.type.includes("array") : v.type === "array") || !!v.items);
const typeOf = p => { for (const v of variants(p)) { const t = Array.isArray(v.type) ? v.type.find(x => x !== "null") : v.type; if (t && t !== "null") return t; } return undefined; };
export const companyFields = schema => Object.keys(schema?.properties || {}).filter(k => fieldRole(k));
// Fill a tool's arguments for one company from its JSON schema; list fields get a one-item list. key = the company's own
// key / id from a search tool (falls back to the NSE symbol).
export function argsFor(schema, { symbol, company, key = null } = {}) {
  const props = schema?.properties || {}, req = new Set(schema?.required || []), out = {};
  for (const [k, p] of Object.entries(props)) {
    const role = fieldRole(k), type = typeOf(p);
    let v;
    if (role === "symbol") v = symbol;
    else if (role === "key") v = key ?? symbol;
    else if (role === "name") v = company || symbol;
    if (v !== undefined) { const it = isArr(p) ? typeOf(variants(p).find(x => x.items)?.items) : type; if ((it === "number" || it === "integer") && Number.isFinite(Number(v))) v = Number(v); out[k] = isArr(p) ? [v] : v; continue; }
    if (/exchange/i.test(k) && (!p.enum || p.enum.includes("NSE"))) out[k] = "NSE";
    else if (req.has(k) && Array.isArray(p?.enum) && p.enum.length) out[k] = p.enum[0];
    else if (req.has(k) && p?.default !== undefined) out[k] = p.default;
  }
  return out;
}
const needsKey = schema => Object.keys(schema?.properties || {}).some(k => fieldRole(k) === "key");
// The company's key in a search answer: the object that names this symbol (anywhere in the reply), its key / id field.
export function findKey(json, symbol, text = "") {
  const objs = [], walk = (o, d = 0) => { if (!o || typeof o !== "object" || d > 5) return; if (Array.isArray(o)) { o.forEach(x => walk(x, d + 1)); return; } objs.push(o); Object.values(o).forEach(x => walk(x, d + 1)); };
  walk(json);
  const keyOf = o => { for (const [k, v] of Object.entries(o)) if ((typeof v === "string" || typeof v === "number") && fieldRole(k) === "key") return v; return null; };
  const sym = String(symbol).toUpperCase(), names = o => Object.values(o).filter(v => typeof v === "string").map(v => v.toUpperCase());
  const withKey = objs.filter(o => keyOf(o) !== null);
  const exact = withKey.find(o => names(o).some(v => v === sym || v === `NSE:${sym}` || v.endsWith(`:${sym}`)));
  if (exact || withKey.length) return keyOf(exact || withKey[0]);
  return String(text).match(/company\s*_?keys?["':=\s|]+([A-Za-z0-9_.:-]{2,60})/i)?.[1] || null;
}
export const findId = findKey; // older name

// file: the user's stockscans.json; redirect is decided per request (the app's address the user is on)
export function createStockScans({ file, url: urlIn,  fetchImpl = fetch, now = () => Date.now(), timeoutMs = 30000, cacheMs = 24 * 3600e3 } = {}) {
  const url = urlIn || STOCKSCANS_URL;
  let store = {};
  try { store = JSON.parse(fsSync.readFileSync(file, "utf8")) || {}; } catch { /* nothing yet */ }
  let writing = Promise.resolve();
  const persist = () => { writing = writing.then(async () => { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, JSON.stringify(store, null, 2), { mode: 0o600 }); }); return writing; };
  const part = key => ({ get: () => store[key] ?? null, set: async v => { store[key] = v; await persist(); } });
  const oauth = createOAuth({ mcpUrl: url, store: part("oauth"), fetchImpl, now, clientName: "Equity Watchlist (read-only)" });
  let client = null, toolCache = null, toolsAt = 0;
  const cache = new Map(); // key → { at, value }
  const getClient = () => (client ||= createMcpClient({ label: "StockScans", transport: "http", url, oauth, isAllowed: name => isReadTool((toolCache || []).find(t => t.name === name) || { name }), fetchImpl, session: part("session"), timeoutMs }));
  async function tools(force = false) {
    if (!toolCache || force || now() - toolsAt > 6 * 3600e3) { toolCache = await getClient().listTools(); toolsAt = now(); store.lastOk = new Date(now()).toISOString(); store.toolNames = toolCache.map(t => t.name); persist().catch(() => {}); }
    return toolCache;
  }
  async function call(name, args = {}) {
    const list = await tools(), t = list.find(x => x.name === name);
    if (!t) throw new McpError(`StockScans has no tool called "${name}".`);
    if (!isReadTool(t)) throw new McpError(`Refusing to call "${name}": this app only uses StockScans tools that read.`);
    const key = `${name}|${JSON.stringify(args)}`, hit = cache.get(key);
    if (hit && now() - hit.at < cacheMs) return { ...hit.value, cached: true };
    const r = await getClient().callTool(name, args), value = { text: String(r.text || "").slice(0, 20000), json: r.json ?? null };
    cache.set(key, { at: now(), value }); if (cache.size > 300) cache.delete(cache.keys().next().value);
    return value;
  }
  // StockScans' own key for a company (from its search tool), remembered per symbol
  async function companyKey(list, symbol, company) {
    store.keys ||= {}; if (store.keys[symbol]) return store.keys[symbol];
    const sTool = searchTool(list); if (!sTool) return null;
    let k = null;
    for (const q of [symbol, company].filter(Boolean)) {
      const r = await call(sTool.name, argsFor(sTool.inputSchema, { symbol: q, company: q })).catch(() => null);
      k = r ? findKey(r.json, symbol, r.text) : null; if (k !== null) break;
    }
    if (k !== null) { store.keys[symbol] = k; persist().catch(() => {}); }
    return k;
  }
  const connected = () => !!store.oauth?.tokens;
  return {
    url, connected,
    status: () => ({ connected: connected(), url, lastOk: store.lastOk || null, tools: store.toolNames || [], ai: store.ai !== false, pending: !!store.oauth?.pending }),
    async setAi(on) { store.ai = !!on; await persist(); },
    // → { connected } when the tokens still work, else { authUrl } to open StockScans' login page
    async connect({ redirectUri }) {
      try { if (connected()) { await tools(true); return { connected: true }; } }
      catch (e) { if (!e.authRequired) throw e; }
      client = null; toolCache = null;
      try { await getClient().listTools(); return { connected: true }; } // a server that needs no login
      catch (e) { if (!e.authRequired) throw e; return { authUrl: (await oauth.start({ redirectUri, wwwAuthenticate: e.wwwAuthenticate })).authUrl }; }
    },
    ownsState: state => !!state && store.oauth?.pending?.state === state,
    async finish({ code, state }) { await oauth.finish({ code, state }); client = null; toolCache = null; await part("session").set(null); await tools(true); },
    async test() { const list = await tools(true); return list.map(t => ({ name: t.name, description: t.description, readOnly: isReadTool(t), params: Object.keys(t.inputSchema?.properties || {}) })); },
    tools, call,
    // The stock card's panel: which kinds this server can answer, and one lookup
    async kinds() { const list = await tools(); return Object.entries(KINDS).map(([k, v]) => ({ kind: k, label: v.label, tool: pickTool(list, k)?.name || null })).filter(k => k.tool); },
    async lookup({ kind, symbol, company }) {
      const list = await tools(), t = pickTool(list, kind);
      if (!t) throw new McpError(`StockScans has no tool for ${KINDS[kind]?.label || kind}. Its tools: ${list.map(x => x.name).join(", ")}.`);
      const key = needsKey(t.inputSchema) ? await companyKey(list, symbol, company) : null;
      const args = argsFor(t.inputSchema, { symbol, company, key });
      let r;
      try { r = await call(t.name, args); }
      catch (e) { // the server says a field should be a list, or is missing: fix that one field and try once more
        const m = String(e.message), wantList = m.match(/\b([A-Za-z_]\w*)\s+Input should be a valid (?:list|array)/)?.[1];
        if (wantList && wantList in args && !Array.isArray(args[wantList])) { r = await call(t.name, { ...args, [wantList]: [args[wantList]] }); return { kind, label: KINDS[kind].label, tool: t.name, text: r.text, json: r.json, cached: !!r.cached }; }
        const miss = m.match(/\b([A-Za-z_][\w]*)\s+Field required/)?.[1] || m.match(/(?:missing|required)[^A-Za-z]+(?:field|argument|parameter)?\s*["'`]?([A-Za-z_]\w*)/i)?.[1];
        if (!miss || miss in args || /Arguments$/.test(miss)) throw e;
        const k2 = fieldRole(miss) === "symbol" ? symbol : await companyKey(list, symbol, company) ?? symbol;
        r = await call(t.name, { ...args, [miss]: /s$/.test(miss) ? [k2] : k2 });
      }
      return { kind, label: KINDS[kind].label, tool: t.name, text: r.text, json: r.json, cached: !!r.cached };
    },
    // Ask AI: the read-only tools, in the shape the AI APIs take (names prefixed so they can't clash with the app's own)
    async aiTools() {
      if (!connected() || store.ai === false) return [];
      const list = await tools().catch(() => []);
      return list.filter(isReadTool).slice(0, 40).map(t => ({ name: `stockscans__${t.name}`.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64), description: `[StockScans: Indian company research] ${t.fullDescription || t.description || t.name}`.slice(0, 1000), input_schema: t.inputSchema?.type === "object" ? t.inputSchema : { type: "object", properties: t.inputSchema?.properties || {} }, real: t.name }));
    },
    async disconnect() { client = null; toolCache = null; cache.clear(); store = { ai: store.ai }; await persist(); }
  };
}
