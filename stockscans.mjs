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
    if (Object.keys(t.inputSchema?.properties || {}).some(p => /symbol|ticker|company|stock|name|query|isin|code|id$/i.test(p))) s += 0.5;
    if (s > bestScore) { best = t; bestScore = s; }
  }
  return bestScore >= 1 ? best : null;
}
export const searchTool = tools => tools.filter(isReadTool).find(t => SEARCH.test(t.name)) || tools.filter(isReadTool).find(t => SEARCH.test(t.fullDescription || t.description || ""));

// Fill a tool's arguments for one company from its JSON schema: symbol-like fields get the NSE symbol, name / query
// fields the company name (or symbol); an id the search step found goes into id-like fields; enums take their first value.
export function argsFor(schema, { symbol, company, id = null } = {}) {
  const props = schema?.properties || {}, req = new Set(schema?.required || []), out = {};
  for (const [k, p] of Object.entries(props)) {
    const type = Array.isArray(p?.type) ? p.type[0] : p?.type;
    if (/^(symbol|ticker|nse_?symbol|nse_?code|stock_?symbol|scrip|tradingsymbol)$/i.test(k) || /symbol|ticker/i.test(k)) out[k] = symbol;
    else if (id !== null && /(^id$|_id$|Id$|^sid$|^slug$|^code$)/.test(k)) out[k] = type === "number" || type === "integer" ? Number(id) : String(id);
    else if (/^(company|company_?name|name|query|q|search|stock|term|keyword|text)$/i.test(k)) out[k] = company || symbol;
    else if (/exchange/i.test(k) && (!p.enum || p.enum.includes("NSE"))) out[k] = "NSE";
    else if (req.has(k) && Array.isArray(p?.enum) && p.enum.length) out[k] = p.enum[0];
    else if (req.has(k) && p?.default !== undefined) out[k] = p.default;
  }
  return out;
}
const needsId = schema => (schema?.required || []).some(k => /(^id$|_id$|Id$|^sid$|^slug$)/.test(k));
// the first id-like value in a search answer
export function findId(json, symbol) {
  const list = Array.isArray(json) ? json : Array.isArray(json?.results) ? json.results : Array.isArray(json?.data) ? json.data : Array.isArray(json?.companies) ? json.companies : json ? [json] : [];
  const pickId = o => { for (const [k, v] of Object.entries(o || {})) if (/(^id$|_id$|Id$|^sid$|^slug$)/.test(k) && (typeof v === "string" || typeof v === "number")) return v; return null; };
  const exact = list.find(o => Object.values(o || {}).some(v => String(v).toUpperCase() === symbol));
  return pickId(exact || list[0]);
}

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
      let id = null;
      if (needsId(t.inputSchema)) { const s = searchTool(list); if (s) { const r = await call(s.name, argsFor(s.inputSchema, { symbol, company })); id = findId(r.json, symbol); } }
      const r = await call(t.name, argsFor(t.inputSchema, { symbol, company, id }));
      return { kind, label: KINDS[kind].label, tool: t.name, text: r.text, cached: !!r.cached };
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
