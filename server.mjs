import { loadedFromEnvFile } from "./env.mjs"; // must stay first: loads .env before other modules read process.env
import http from "node:http";
import fsNode from "node:fs";
import nodeCrypto from "node:crypto";
import zlib from "node:zlib";
import { EventEmitter } from "node:events";
import { AsyncLocalStorage } from "node:async_hooks";
import { createAuth, publicUser } from "./auth.mjs";
import * as sso from "./sso.mjs";
import { sealText, openText } from "./secrets.mjs";
import { dfs as fs, initStorage, flushStorage, closeStorage, pingStorage, info as storageInfo, secretsInfo } from "./storage.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchFundamentalsForStock, yahooCooldown, yahooQuotes, yahooSummary, resetSession as resetYahooSession } from "./fundamentals-yahoo.mjs";
import { MODEL, computeAll, computeValuation, sanitizeEntry, parseCsv, FIELDS } from "./valuation.mjs";
import { fetchScreener, screenerCooldown, screenerConfig, fetchScreenerExtras, fetchMedianMultiples, ScreenerBlocked, searchScreener, resetScreener, fetchScreenerPrice, fetchScreenerHtml } from "./screener.mjs";
import { parseAbout, parseShareholding, institutionView, fundHolders, parseAnnouncements, parseNewsRss, pressure } from "./companyinfo.mjs";
import { readSheetFile, sheetInfo, parseDelimited, extractHoldings, fundSummary, fundOverlap, indexWeights } from "./funds.mjs";
import { fetchNseQuote, mergeNse, refreshFromNse, nseCooldown, fetchNseJson, fetchNseHistory, resetNse, lastNseStatus, NSE_ARCHIVE_BASE } from "./nse.mjs";
import { LADDERS, DEFAULT_SETTINGS, sanitizeBuy, positionRow, stress, exposure } from "./plan.mjs";
import { addSnapshots, performance, compare } from "./tracker.mjs";
import { fetchGoogleQuote, googleCooldown, googleConfig, resetGoogle } from "./googlefinance.mjs";
import { kite as kiteDefaults, READ_ONLY_TOOLS, createKiteClient } from "./kite-mcp.mjs";
import { createBrokerClients, BROKER_NAMES, READ_ONLY_ROUTES, cleanSymbol, makeHolding, parseAngelScripMaster } from "./brokers.mjs";
import { createBrokerMcp, MCP_BROKERS } from "./broker-mcp.mjs";
import { holdingStance } from "./stance.mjs";
import { classify } from "./classify.mjs";
import { growthLens } from "./growthlens.mjs";
import { computeDividends, fetchDividendEvents, dividendsFromAnnual } from "./dividends.mjs";
import { computeTechnicals, fetchBars, fetchChart, chartCooldown, chartBackoff } from "./technicals.mjs";
import { peerCompare } from "./peers.mjs";
import { diffAlerts, mergeEvents } from "./alerts.mjs";
import { allocate } from "./allocate.mjs";
import { portfolioHealth } from "./health.mjs";
import { mergeSuggestions } from "./search.mjs";
import { sanitizePlan, buildPlan, sanitizeGoal, goalPlan } from "./divplan.mjs";
import { rankFocus } from "./focus.mjs";
import { ASSET_CATEGORIES, LIABILITY_CATEGORIES, sanitizeItem, withRecurring, buildNetworth, addSnapshot, changeSince, matchFund, lookThrough, sanitizeGoal as sanitizeNwGoal, goalStatus } from "./networth.mjs";
import { TAX_RULES, parseTradebook, mergeTrades, taxView, fyOf, fifo } from "./tax.mjs";
import { swingBook, sanitizeManualTrade } from "./swingbook.mjs";
import { pnlView } from "./pnl.mjs";
import { parseTaxReport, reportTotals, panKey } from "./taxreport.mjs";
import { openImap, mailParts, looksLikeCas, casSearch } from "./imapmail.mjs";
import { reconcileSwing, applyBrokerFix, tradeFromBroker } from "./swingrecon.mjs";
import { reviewHoldings } from "./cleanup.mjs";
import { BUCKETS, sanitizeBucketPlan, bucketView } from "./buckets.mjs";
import { moneyMapData, buildMoneyMap } from "./moneymap.mjs";
import { peopleOf, settleUp, sanitizeSettlement, DEFAULT_MODES, CATEGORIES as EXP_CATEGORIES, PLAN_TYPES, MONTH_RE, sanitizeEntry as sanitizeSpend, sanitizePlanLine, sanitizeIncome, newMonth, toTemplate, parsePlanPaste, parseLogPaste, monthSummary, yearReport, toCsv as expensesCsv, guessCategory } from "./expenses.mjs";
import { parseMfapi, seriesStats, barsToSeries, reviewFunds, fundIdeas, diffFundAlerts, portfolioChurn } from "./mfreview.mjs";
import { sanitizeThemePlan, parseThemePaste, themePlanView, diffThemeAlerts, themeDefaults, THEME_ICONS } from "./themeplan.mjs";
import { backtestBars, summarize, perStock, sanitizeBacktest, BACKTEST_SETUPS, BACKTEST_EXITS, backtestAll, compareSetups, indexUpDays, entryTags } from "./backtest.mjs";
import { dayOfT, barStats, screenRow, sanitizeScreen, applyScreen, miniChart, liquidUniverse, newListings, parsePastIssues, athFromBars, splitAdjust, adjFactor, chartFacts, PRESETS as SCREEN_PRESETS, SORTS as SCREEN_SORTS, OPTIONS as SCREEN_OPTIONS, INDEXES as SCREEN_INDEXES } from "./screens.mjs";
import { classifyIndex, idxKey, perf as sectorPerf, relStrength, addIndexDay, indexSeries, trimIndexStore, sortRows as sortSectorRows, tvWatchlist, PERIODS as SECTOR_PERIODS, SORT_KEYS as SECTOR_SORTS } from "./sectors.mjs";
import { marketRegime, openRisk, checkTrade, edgeReport, sanitizeDesk, DESK_DEFAULTS } from "./tradedesk.mjs";
import { sanitizeTrail, applyTrail, trailChanges, TRAIL_RULES } from "./trailstop.mjs";
import { PROFILES, STYLES, buildModel, assetMix } from "./model.mjs";
import { SWING_DEFAULTS, setupFromIdea, parseTargets, parseBookPlan, parseAmount as parseSwingAmount, sanitizePosition, sanitizeWatch, parseDipText, DIP_ALIASES, applyBuy, applySell, reopenTrade, parseSheet, evaluateSwing, diffSwingAlerts, moveCash, scorecard, swingTaxRows, bookedSummary, sanitizeTaxPayment, editHeldBuy, editSale, editSoldBuy, tradeDate, setLots, buildLedger, mergePositions, dedupePositions, SETUPS, MISTAKES, sanitizeReview, journalStats, sellTaxEstimate, lotsForSale, ltExemptionLeft, lotsOf, CHARGE_DEFAULTS } from "./swing.mjs";
import { buildXlsx } from "./xlsx.mjs";
import { isEtf, indexFor, parseAllIndices, etfLens, etfType } from "./etf.mjs";
import { parseNseActions, parseYahooEvents, mergeActions, adjustPosition, adjustWatch } from "./corpactions.mjs";
import { parseNseEvents, parseYahooCalendar, eventsFor, swingEventAdvice } from "./events.mjs";
import { returnsView, indexTwin, swingFlows, dividendsReceived, forwardDividends, xirr, closeOn } from "./returns.mjs";
import { ledgerView, sanitizeEntry as sanitizeDivEntry, parsePaste as parseDivPaste, MONTHS as DIV_MONTHS, holdingMatcher, autoCredits, fyDividends } from "./divledger.mjs";
import { muhuratView, sanitizePick, sanitizeYear, sanitizeWatch as sanitizeMuhuratWatch, muhuratWatchView, MUHURAT_DATES } from "./muhurat.mjs";
import { logIdeas, judgeIdea, ideaStats } from "./ideastrack.mjs";
import { RULE_TYPES, sanitizeRule, describeRule, checkLiveRule, checkEodRule } from "./alertrules.mjs";
import { sanitizeHoldRule, describeHoldRule, checkHoldAlerts, ruleHoldings, HOLD_DEFAULTS } from "./holdalerts.mjs";
import { chartEvents, applyDrawingOp } from "./chartmarks.mjs";
import { createAngelStream } from "./angelstream.mjs";
import { logoQuery, parseLogoResult, domainOf, commonsPng, imageKind, imageSize, WIKIDATA_SPARQL } from "./logos.mjs";
import { morningDigest, eveningDigest, briefSections } from "./digest.mjs";
import { DEFAULT_BASKET, sanitizeBasket, basketView } from "./accumulate.mjs";
import { backupConfig, gz, gunz, verifyBackup, writeLocal, listLocal, readLocal, pruneLocal, s3Put } from "./backup.mjs";
import { staticAsset, sendStatic } from "./static.mjs";
import { decideHoldSell, dailyVol } from "./decide.mjs";
import { fetchBhavcopy, fetchIndexCloses, mergeBars, weekdaysBack, dayToT, INDEX_KEYS } from "./eod.mjs";
import { snapshot as swingSnapshot, rankIdeas, positionHealth } from "./swingideas.mjs";
import { validToken, maskToken, botInfo, findChat, sendTelegram, pushAlerts } from "./notify.mjs";
import { SEED as SCRIP_SEED, parseKiteInstruments, parseNseEquityList, mergeMaster, searchMaster, cleanMasterList } from "./scripmaster.mjs";
import { US_POPULAR, cleanUsSymbol, parseSecTickers, searchTickers, seriesFromFacts, usValuation, fetchUsPrices, fetchSecJson, companyFactsUrl, SEC_TICKERS_URL } from "./us.mjs";
import { LISTS as MARKET_LISTS, parseNseList, rankFromQuotes } from "./market.mjs";
import { parseOrderAnnouncements, mergeOrders, rankOrderWinners } from "./orders.mjs";
import { ensureLists, createList, renameList, deleteList, setMembers, prune, DEFAULT_ID } from "./lists.mjs";
import { METRICS, OPS, PRESETS, sanitizeThesis, evaluateThesis, trackBreaks } from "./thesis.mjs";
import { AI_MODELS, AI_DEFAULTS, PRIVACY as AI_PRIVACY, sealKey, openKey, looksLikeKey, buildContext, SYSTEM as AI_SYSTEM, TOOLS as AI_TOOLS, sseParser, messageCollector, monthKey, friendlyApiError, AI_PROVIDERS, pickModel, chatModelIds, toOpenAiTools, openAiCollector, friendlyProviderError, looksLikeAnyKey } from "./ai.mjs";
import { sanitizeMenu } from "./menuprefs.mjs";
import { firePlan, sanitizeFirePlan } from "./fire.mjs";
import { swingIncome, INCOME_DEFAULTS } from "./swingincome.mjs";
import { buildSplit, sanitizeInvestPlan, DEFAULT_INVEST_PLAN, investKey } from "./investplan.mjs";
import { exportRows, toCsvAll, toSheets, parseImport, spendKey } from "./expensesio.mjs";
import { expenseInsights } from "./expinsights.mjs";
import { dividendMonths } from "./divmonths.mjs";
import { THEME_PRESETS, checkPresets } from "./themepresets.mjs";
import { parseTrackerText, resolveName as trackerResolve, entryLevels, groupSummary as trackerSummary } from "./sectortracker.mjs";
import { createStockScans, KINDS as SS_KINDS } from "./stockscans.mjs";
import { fiveRules, garp as garpCheck, kindOf as qualityKind, qualityView, sanitizeSettings as qualitySettingsClean, DEFAULTS as QUALITY_DEFAULTS } from "./quality.mjs";
import { defaultRate as growthRate, matchContributions, projectLines } from "./bucketgrowth.mjs";
import { wealthPath, sanitizePath } from "./wealthpath.mjs";
import { pickBreakouts, setupEvents, marketSection, harvestReminder, harvestEvent, harvestSection, sanitizeSetups } from "./setups.mjs";
import { actualGrowth as nwActualGrowth } from "./networth.mjs";
import { decide as nowCall, marketMood, moveOf, playbook } from "./nowcall.mjs";
import { sanitizeOppPlan, sanitizeDeployment, niftyState, oppView, oppTick } from "./oppfund.mjs";
import { addMarketDay, movers as marketMovers, indexChanges } from "./movers.mjs";
import { fetchFromApi, fetchFromLink } from "./fundsource.mjs";
import { SMART_INDICES, normIndex, parseAllIndices as parseIndexList, parseIndexStocks, parseIndexCsv, fillFromBars, smartRows, indexSummary } from "./indices.mjs";
import { parseUsHoldings, usHoldingsView, cleanUsTicker, parseAmfiNav, searchAmfi, pdfLines, parseCas, parseMfRows, valueFund } from "./holdings-extra.mjs";

// ---- Debug log: the last 1500 console lines kept in memory (owner can read them at /api/debug/log) ----
const DEBUG_LOG = [];
for (const level of ["log", "warn", "error"]) {
  const orig = console[level].bind(console);
  console[level] = (...a) => {
    try { DEBUG_LOG.push(`${new Date().toISOString().slice(11, 23)} ${level === "log" ? "   " : level === "warn" ? "WRN" : "ERR"} ${a.map(x => (typeof x === "string" ? x : x instanceof Error ? x.message : JSON.stringify(x))).join(" ").slice(0, 600)}`); if (DEBUG_LOG.length > 1500) DEBUG_LOG.splice(0, DEBUG_LOG.length - 1500); } catch { /* never break logging */ }
    orig(...a);
  };
}
// One request at a time per site, spaced out: NSE and Screener block bursts (a refresh asks for many stocks at once).
const paceChains = new Map();
function paced(site, gapMs, fn) {
  const prev = paceChains.get(site) || Promise.resolve();
  const run = prev.catch(() => {}).then(async () => { try { return await fn(); } finally { await new Promise(r => setTimeout(r, gapMs)); } });
  paceChains.set(site, run.catch(() => {}));
  return run;
}

const root = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(root, "data"));
// MongoDB when MONGO_URL is set (data survives redeploys and container rebuilds), else JSON files in DATA_DIR.
const STORAGE = await initStorage({ dataDir: DATA_DIR });
console.log(`[storage] ${STORAGE.mode === "mongo" ? `MongoDB (${STORAGE.documents} documents)` : `files in ${DATA_DIR}`}`);
// ---- Who is asking: every request runs inside its signed-in user's context; their files live in data/users/<id>/ ----
const userCtx = new AsyncLocalStorage();
const currentUser = () => userCtx.getStore()?.user || null;
function userDir(u = currentUser()) {
  // Never fall back to a shared folder: a request without a user must fail rather than read someone's data.
  if (!u?.id || !/^[a-f0-9]{16}$/.test(u.id)) throw new Error("No signed-in user for this request.");
  return path.join(DATA_DIR, "users", u.id);
}
const userFile = name => path.join(userDir(), name);
const asUser = (user, fn, sessionKey = null) => userCtx.run({ user, sessionKey }, fn);
const currentSessionKey = () => userCtx.getStore()?.sessionKey || null;
// One instance per user (Kite / broker logins, the refresh job), reached through a proxy so existing code keeps its names.
function perUser(make) {
  const cache = new Map();
  const get = () => { const u = currentUser(); userDir(u); if (!cache.has(u.id)) cache.set(u.id, make(u)); return cache.get(u.id); };
  const proxy = new Proxy({}, {
    get: (_, k) => { const t = get(), v = Reflect.get(t, k); return typeof v === "function" ? v.bind(t) : v; },
    set: (_, k, v) => Reflect.set(get(), k, v),
    has: (_, k) => Reflect.has(get(), k),
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(get(), k); return d && { ...d, configurable: true }; }
  });
  return { get, proxy, drop: id => cache.delete(id) };
}
// Broker API keys in .env belong to the owner. Other accounts never see them; they enter their own on the Integrations tab.
const OWNER_ONLY_ENV = /^(ANGEL_(API_KEY|CLIENT_CODE|PIN|TOTP_SECRET)|DHAN_|GROWW_|INDMONEY_|INDSTOCKS_)/;
const memberEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !OWNER_ONLY_ENV.test(k) || /_MCP_URL$/.test(k)));
const envFor = u => u.role === "owner" ? process.env : memberEnv;
const brokersU = perUser(u => createBrokerClients({ env: envFor(u), sessionFile: path.join(userDir(u), "broker-sessions.json"), credentialsFile: path.join(userDir(u), "broker-credentials.json") }));
const brokers = brokersU.proxy;
const kiteMain = perUser(u => createKiteClient({ sessionFile: path.join(userDir(u), "kite-session.json") }));
const kite = kiteMain.proxy;
const auth = createAuth({ dir: path.join(DATA_DIR, "auth") });
const U = Object.freeze({
  get notifyFile() { return userFile("notify.json"); },
  get dataFile() { return userFile("watchlist.json"); },
  get historyFile() { return userFile("history.json"); },
  get positionsFile() { return userFile("positions.json"); },
  get valuationLogFile() { return userFile("valuation-log.json"); },
  get customListFile() { return userFile("custom-list.json"); },
  get thesesFile() { return userFile("theses.json"); },
  get kiteHoldingsFile() { return userFile("kite-holdings.json"); },
  get listsFile() { return userFile("lists.json"); },
  get divPlanFile() { return userFile("dividend-plan.json"); },
  get growthOverridesFile() { return userFile("growth-overrides.json"); },
  get fundsFile() { return xrayFile; }, // shared by every account: see "Mutual fund X-ray library"
  get alertsFile() { return userFile("alerts.json"); },
  get kiteSlotsFile() { return userFile("kite-slots.json"); },
});
const fundamentalsFile = path.join(DATA_DIR, "fundamentals-cache.json"); // written by the Yahoo/NSE fetch or CSV import; starts empty
const referenceFile = path.join(DATA_DIR, "reference-check.json");
// Private: holdings from every synced broker account (Zerodha, Angel One, Dhan, Groww), written only by "Sync holdings".
// The file keeps its v1.1 name so existing Zerodha syncs carry over. Zerodha accounts are keyed by Kite user id, the
// others by "<broker>:<client id>".

// Price sources, tried in this order until one returns a price. "kite" is skipped until you log in to Kite (and when
// KITE_MCP_ENABLED=0). Override with e.g. PRICE_SOURCES=google,yahoo. Unknown names are ignored.
// Kite is no longer a default price source: its quotes go stale when the MCP connection drops. Add it back with PRICE_SOURCES=nse,kite,… if wanted.
const PRICE_SOURCES = (process.env.PRICE_SOURCES || "nse,yahoo,screener,google").split(",").map(s => s.trim().toLowerCase()).filter(s => ["kite", "nse", "yahoo", "screener", "google"].includes(s));
const KITE_PRICES = PRICE_SOURCES.includes("kite"); // off by default since v4.7.3: Kite quotes go stale when the MCP connection drops
const RANGE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // re-read the 52-week range from Yahoo/Google at most daily when the price came from Kite
const port = Number(process.env.PORT || 4173);
// Angel One / Dhan through an MCP server (broker-mcp.mjs). The OAuth redirect comes back to this server.
const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, "");
const brokerMcpU = perUser(u => createBrokerMcp({ brokers: brokersU.get(), env: envFor(u), file: path.join(userDir(u), "broker-mcp.json"), redirectUri: () => `${PUBLIC_URL}/api/brokers/mcp/callback` }));
const brokerMcp = brokerMcpU.proxy;
// StockScans company research (stockscans.mjs): one StockScans login per app login, read-only tools
const stockscansU = perUser(u => createStockScans({ file: path.join(userDir(u), "stockscans.json"), url: process.env.STOCKSCANS_MCP_URL || undefined }));
const types = { ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".vtt": "text/vtt; charset=utf-8" };

// Fields treated as "research judgement" for the change log. Price/updated/feedStatus/
// news fields are handled separately (as a once-a-day price point) so a 15-minute
// price refresh doesn't flood the audit trail.
const RESEARCH_FIELDS = ["bucket", "action", "valuation", "kpi", "note", "style"];
const MAX_CHANGE_LOG = 2000;
const MAX_PRICE_POINTS = 400; // ~1.5 trading years per stock

// --- AI financial-advisor engine -------------------------------------------------
// Calls the real Claude API (your own key, your own cost) to suggest a refreshed
// valuation, a Core/Satellite/Growth/Momentum style tag, and a long-term-story
// verdict for one stock. Suggestions are never applied automatically — the client
// always shows them for review first, then POSTs an explicit apply.
const ADVISOR_MODEL = process.env.ADVISOR_MODEL || "claude-sonnet-5";
const ACTION_OPTIONS = ["Buy gradually", "Buy on dips", "Buy on correction", "Wait for correction", "Watch", "Avoid", "Small accumulation", "Small buy only", "Small turnaround position"];
const STYLE_OPTIONS = ["Core", "Satellite", "Growth", "Momentum"];
const VERDICT_OPTIONS = ["Intact", "Weakening", "Broken", "Too early to tell"];
const ADVISOR_LENSES = {
  balanced: "Balance business quality, valuation, sustainable growth, available momentum evidence, and downside risk.",
  value: "Prioritize valuation against normalized earnings and cash flow, balance-sheet strength, and margin of safety. Distinguish a value opportunity from a value trap. If verified financial metrics are absent, say valuation cannot be established from this watchlist.",
  growth: "Prioritize durable revenue and earnings growth, reinvestment runway, execution, and cash conversion. Explain whether the valuation already assumes unusually strong growth; do not treat growth alone as evidence of value.",
  momentum: "Prioritize price trend, relative strength, trading volume, and catalysts. This watchlist provides only a latest close and 52-week range, not a time series, relative benchmark, or volume; explicitly mark momentum as unassessed when those inputs are missing and do not infer a trend from a single price."
};
const ADVISOR_SYSTEM_PROMPT = `You are a disciplined equity research assistant helping a long-term Indian-equity (NSE) investor maintain a personal watchlist. You are not a licensed financial advisor; your output is a starting point for the investor's own review, not a directive, and it is never shown to anyone without their explicit review.

Your knowledge has a training cutoff and no live market data feed — say so plainly wherever it limits your confidence, rather than guessing at very recent numbers.

Classify the company into exactly one "style":
- Core: high-quality, durable-moat business suited to a large, long-hold allocation.
- Satellite: smaller or thematic position that diversifies the portfolio but carries more idiosyncratic/concentration risk; sized smaller than Core.
- Growth: prioritises revenue/earnings expansion over current profitability; priced for future growth.
- Momentum: the case rests mainly on price action or a near-term re-rating catalyst rather than durable compounding quality; needs tighter risk management.

Suggest an investment action: exactly one of "Buy gradually", "Buy on dips", "Buy on correction", "Wait for correction", "Watch", or "Avoid":
- Buy gradually: high-quality compounder with fair/acceptable valuation to accumulate steadily.
- Buy on dips: high-quality compounder with slightly rich valuation; accumulate on minor dips.
- Buy on correction: good business with rich valuation; wait for a meaningful correction (15–25%).
- Wait for correction: rich or euphoric valuation; hold off on new allocation until price corrects.
- Watch: thesis or growth is unproven, turnaround needing more proof, or pending key regulatory/operating catalysts.
- Avoid: structural headwinds, poor capital allocation, loss-making unit economics without a clear path to profitability, or unappealing risk/reward.

Also give a short valuation label (e.g. "Fair", "Fair to rich", "Rich", "Very rich", "Rich / loss-making", "Uncertain") and a verdict on whether the long-term investment story is still intact: exactly one of "Intact", "Weakening", "Broken", or "Too early to tell" — with one evidence-specific paragraph of reasoning.

Respond with ONLY a JSON object, no markdown fences, no commentary before or after, in exactly this shape:
{"action": "Buy gradually|Buy on dips|Buy on correction|Wait for correction|Watch|Avoid", "valuation": "...", "style": "Core|Satellite|Growth|Momentum", "longTermStory": {"verdict": "Intact|Weakening|Broken|Too early to tell", "reasoning": "..."}, "keyRisk": "one short sentence", "confidence": "High|Medium|Low", "caveat": "one short sentence on data or knowledge limitations for this specific call"}`;

function fundamentalsBlock(stock, f) {
  if (!f) return "Fundamentals on file: none (valuation cannot be established from the watchlist alone).";
  const v = computeValuation(stock, f);
  return `Fundamentals on file (${f.source || "unknown source"}, as of ${f.asOf || "unknown date"}): P/E ${v.pe ?? "n/a"}, P/B ${f.pb ?? "n/a"}, ROCE ${f.roce ?? "n/a"}%, ROE ${f.roe ?? "n/a"}%, promoter ${f.promoter ?? "n/a"}%, 3-yr sales CAGR ${f.salesCagr3 ?? "n/a"}%, 3-yr profit CAGR ${f.profitCagr3 ?? "n/a"}%, borrowings ${f.borrowings ?? "n/a"} vs reserves ${f.reserves ?? "n/a"} (Rs Cr). Flags: ${f.flags || "none"}.
Rule-based valuation view from the app: ${v.view}${v.zoneLow ? `, buy zone Rs${v.zoneLow}-Rs${v.zoneHigh}, status ${v.status}` : ""}.`;
}
function buildAdvisorPrompt(stock, lens, fundamentals) {
  return `Company: ${stock.company} (${stock.ticker}${stock.marketSymbol ? `, NSE: ${stock.marketSymbol}` : ""})
Selected research lens: ${lens}
Lens criteria: ${ADVISOR_LENSES[lens]}
Current bucket: ${stock.bucket}
Current action: ${stock.action}
Current valuation label: ${stock.valuation}
Latest close on file: ${Number.isFinite(stock.price) ? `₹${stock.price}` : "not available"}
52-week range on file: ${Number.isFinite(stock.low) && Number.isFinite(stock.high) ? `₹${stock.low}–₹${stock.high}` : "not available"}
Existing order book / KPI note: ${stock.kpi || "none on file"}
Existing research note: ${stock.note || "none on file"}
Most recent headline on file: ${stock.latestNews || "none on file"}
${fundamentalsBlock(stock, fundamentals)}

Reassess this company now.`;
}
async function callAdvisor(stock, lens, fundamentals) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set on the server. Export your own Anthropic API key before starting the app to use the advisor.");
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: ADVISOR_MODEL, max_tokens: 700, system: ADVISOR_SYSTEM_PROMPT, messages: [{ role: "user", content: buildAdvisorPrompt(stock, lens, fundamentals) }] })
  });
  if (!response.ok) { const text = await response.text().catch(() => ""); throw new Error(`Advisor API HTTP ${response.status}${text ? `: ${text.slice(0, 200)}` : ""}`); }
  const data = await response.json();
  const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
  const cleaned = text.replace(/^```(json)?/i, "").replace(/```$/, "").trim();
  let parsed;
  try { parsed = JSON.parse(cleaned); } catch { throw new Error(`Advisor returned non-JSON output: ${cleaned.slice(0, 200)}`); }
  if (!ACTION_OPTIONS.includes(parsed.action)) parsed.action = null;
  if (!STYLE_OPTIONS.includes(parsed.style)) parsed.style = null;
  if (!parsed.longTermStory || !VERDICT_OPTIONS.includes(parsed.longTermStory.verdict)) parsed.longTermStory = parsed.longTermStory || { verdict: null, reasoning: "" };
  return parsed;
}

function reply(res, status, body, type = "application/json; charset=utf-8") {
  let data = Buffer.isBuffer(body) || typeof body === "string" ? body : JSON.stringify(body);
  const headers = { "Content-Type": type, "Cache-Control": "no-store" };
  // Compress larger text answers (valuation rows, swing view…): typically 5–10× smaller over the internet
  if (res.acceptsGzip && /json|text|javascript/.test(type) && Buffer.byteLength(data) > 1500) { data = zlib.gzipSync(data, { level: 5 }); headers["Content-Encoding"] = "gzip"; headers.Vary = "Accept-Encoding"; }
  res.writeHead(status, headers);
  res.end(data);
}
const MAX_BODY = 30 * 1024 * 1024;
async function readBody(req) { let text = ""; for await (const chunk of req) { text += chunk; if (text.length > MAX_BODY) throw Object.assign(new Error("Request is too large."), { status: 413 }); } return text ? JSON.parse(text) : {}; }
// The watchlist (every tracked stock) is read-modify-written from many places: a missing file is an empty list, but an
// unreadable one is an error (never "empty", which a writer would then save over your stocks).
async function readWatchlist() {
  for (let i = 0; ; i++) {
    let text; try { text = await fs.readFile(U.dataFile, "utf8"); } catch (e) { if (e.code === "ENOENT") return []; throw e; }
    try { const v = JSON.parse(text); return Array.isArray(v) ? v : []; } catch (e) { if (i >= 3) throw new Error(`Your watchlist file could not be read (${e.message}).`); await new Promise(r => setTimeout(r, 40)); }
  }
}
async function writeWatchlist(stocks) {
  await fs.mkdir(path.dirname(U.dataFile), { recursive: true });
  // safety net: a write that drops most of the stocks keeps a copy of the list it replaced
  try { const cur = await readWatchlist(); if (cur.length >= 10 && stocks.length < cur.length * 0.7) { await fs.writeFile(userFile("watchlist.before-shrink.json"), JSON.stringify({ at: new Date().toISOString(), from: cur.length, to: stocks.length, stocks: cur })); console.warn(`[watchlist] ${cur.length} → ${stocks.length} stocks; the previous list is kept in watchlist.before-shrink.json`); } } catch { /* best effort */ }
  await fs.writeFile(U.dataFile, JSON.stringify(stocks, null, 2));
}
// One change to a user's watchlist at a time (a page save, a background "track this stock", a rename from fundamentals)
const wlChains = new Map();
function withWatchlistLock(fn) {
  const k = currentUser()?.id || "-", prev = wlChains.get(k) || Promise.resolve();
  const run = prev.catch(() => {}).then(fn); const tail = run.catch(() => {}); wlChains.set(k, tail);
  tail.then(() => { if (wlChains.get(k) === tail) wlChains.delete(k); });
  return run;
}
async function readFundamentals() { try { return JSON.parse(await fs.readFile(fundamentalsFile, "utf8")).fundamentals || {}; } catch { return {}; } }
async function writeFundamentals(map) { await fs.mkdir(path.dirname(fundamentalsFile), { recursive: true }); await fs.writeFile(fundamentalsFile, JSON.stringify({ fundamentals: map }, null, 2)); }
async function readJson(file, fallback) {
  for (let i = 0; ; i++) {
    let text; try { text = await fs.readFile(file, "utf8"); } catch { return fallback; }
    try { return JSON.parse(text); } catch { if (i >= 2) return fallback; await new Promise(r => setTimeout(r, 30)); } // a cut-off read: try again
  }
}
async function writeJson(file, value) { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, JSON.stringify(value, null, 2)); }
const symOf = s => (s.marketSymbol || s.ticker || "").toUpperCase();
async function readLists() { return ensureLists(await readJson(U.listsFile, {}), (await readWatchlist()).map(symOf)); }
// "My holdings": a list that follows your broker holdings (every account, removed accounts left out). Not stored with
// your lists, so it cannot drift; stocks you hold that are not tracked yet are added to the pool and valued in the background.
const HOLDINGS_LIST_ID = "holdings";
const holdTrackAt = new Map();
async function withHoldingsList(st) {
  const store = await readHoldStore(), held = new Map();
  for (const a of Object.values(store.accounts || {})) for (const h of a.holdings || []) if (h.symbol && !held.has(h.symbol)) held.set(h.symbol, { exchange: h.exchange === "BSE" ? "BSE" : "NSE", name: h.name || null });
  if (!held.size) return st;
  const uid = currentUser().id, key = [...held.keys()].sort().join(",");
  if (holdTrackAt.get(uid) !== key) { // only when the holdings changed
    holdTrackAt.set(uid, key);
    (async () => {
      const pool = new Set((await readWatchlist()).map(symOf)), add = [...held].filter(([sym]) => !pool.has(sym));
      for (const [sym, h] of add) await ensureInPool(sym, h.exchange, h.name, "Added because you hold it (My holdings).");
      if (add.length) queueFill(add.map(([sym]) => sym)).catch(() => {});
    })().catch(e => { holdTrackAt.delete(uid); console.warn(`[lists] holdings: ${e.message}`); });
  }
  return { lists: [...st.lists, { id: HOLDINGS_LIST_ID, name: "My holdings", default: false, auto: "holdings", symbols: [...held.keys()].sort() }] };
}
async function addToList(id, symbols) { if (id === "__none__" || id === HOLDINGS_LIST_ID) return; const st = await readLists(); await writeJson(U.listsFile, setMembers(st, st.lists.some(l => l.id === id) ? id : DEFAULT_ID, { add: symbols })); }
// Tracks a stock (no watchlist membership) so its price, fundamentals and dividend history can be fetched.
async function ensureInPool(symbol, exchange = "NSE", name = null, note = "Added from the dividend planner.") {
  return withWatchlistLock(async () => {
  const list = await readWatchlist(); if (list.some(st => symOf(st) === symbol)) return false;
  const stock = { id: Math.max(0, ...list.map(st => st.id)) + 1, company: name || symbol, ticker: symbol, marketSymbol: symbol, exchange: exchange === "BSE" ? "BSE" : "NSE", bucket: "Imported", action: "Watch", valuation: "Fair", price: null, low: null, high: null, kpi: "", note, updated: "Needs refresh", accounts: [] };
  await persistWatchlist([...list, stock], list); return true;
  });
}
async function dividendPlanView() {
  const plan = sanitizePlan(await readJson(U.divPlanFile, {}));
  const [{ rows, stocks }, view, divCache, sxAll] = await Promise.all([computeRows(), kiteHoldingsView(), readJson(dividendsFile, {}), readJson(screenerExtraFile, {})]);
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r])), held = new Map(view.holdings.map(h => [h.symbol, h]));
  const info = {};
  for (const r of plan.rows) {
    const v = bySym.get(r.symbol), h = held.get(r.symbol), st = stocks.find(x => symOf(x) === r.symbol);
    const price = v?.price ?? h?.syncPrice ?? st?.price ?? null;
    const sxd = sxAll[r.symbol]?.div;
    const dividend = divCache[r.symbol]?.events ? computeDividends(divCache[r.symbol].events, { price, pe: v?.pe ?? null, profitCagr3: v?.profitCagr3 ?? null }) : sxd?.annual?.length ? dividendsFromAnnual(sxd.annual, { price, profitCagr3: v?.profitCagr3 ?? null, dividendYield: sxd.yield }) : null;
    info[r.symbol] = { company: v?.company || h?.company || st?.company || r.symbol, price, dividend, held: h ? h.qty : null, dataError: divCache[r.symbol]?.error || null };
  }
  const missing = plan.rows.filter(r => !divFresh(divCache[r.symbol]) && !sxAll[r.symbol]?.div?.annual?.length).map(r => r.symbol);
  if (missing.length) fetchDividendsFor(missing).catch(() => {});
  const inPlan = new Set(plan.rows.map(r => r.symbol));
  const ideas = rows.filter(r => r.dividend && ["Safe", "Watch"].includes(r.dividend.safety) && r.dividend.yield > 0 && !inPlan.has(String(r.symbol).toUpperCase()))
    .sort((a, b) => b.dividend.yield - a.dividend.yield).slice(0, 10)
    .map(r => ({ symbol: r.symbol, company: r.company, exchange: r.exchange, price: r.price, yield: r.dividend.yield, dps: r.dividend.ttm, safety: r.dividend.safety, streakYears: r.dividend.streakYears, verdict: r.verdict?.label || null, verdictCls: r.verdict?.cls || null }));
  // Goal planner: live price / trailing dividend for tracked stocks unless the person typed their own figure.
  const rawGoal = sanitizeGoal((await readJson(U.divPlanFile, {})).goal);
  const goalCands = rawGoal.candidates.map(c => {
    const v = bySym.get(c.symbol), ev = divCache[c.symbol]?.events, live = v?.price ?? null, sxd = sxAll[c.symbol]?.div;
    const d = ev ? computeDividends(ev, { price: live ?? c.price }) : sxd?.annual?.length ? dividendsFromAnnual(sxd.annual, { price: live ?? c.price, dividendYield: sxd.yield }) : null;
    const price = !c.priceManual && live ? live : c.price, div = !c.divManual && d && d.ttm > 0 ? d.ttm : c.div;
    return { ...c, price, div, yield: price > 0 ? Math.round(div / price * 10000) / 100 : 0, priceSource: !c.priceManual && live ? "live" : c.priceManual ? "yours" : "snapshot", divSource: !c.divManual && d && d.ttm > 0 ? "last 12 months" : c.divManual ? "yours" : "snapshot", safety: d?.safety || null };
  });
  const goal = { monthlyGoal: rawGoal.monthlyGoal, method: rawGoal.method, candidates: goalCands, plan: goalPlan({ monthlyGoal: rawGoal.monthlyGoal, method: rawGoal.method, candidates: goalCands }) };
  return { ...buildPlan(plan, info), goal, ideas, pendingData: divCooldownUntil > Date.now() ? 0 : missing.length, cooling: divCooldownUntil > Date.now(), dividendDataCount: Object.keys(divCache).length };
}
// ---- Market today: NSE-style lists (52-week highs/lows, most active by volume/value, volume gainers) ----
const marketCache = new Map();
let lastPriceRefreshAt = null;
async function marketList(list, source = "auto") {
  const key = `${currentUser().id}:${list}:${source}`, hit = marketCache.get(key), ttl = (marketIsOpen() ? 5 : 30) * 60e3;
  if (hit && Date.now() - hit.at < ttl) return hit.data;
  const def = MARKET_LISTS[list]; let rows = null, used = null, note = null;
  if (source === "nse") {
    for (const path of def.nse) {
      try { const r = parseNseList(list, await fetchNseJson(path, { referer: def.referer })); if (r.length) { rows = r; used = "nse"; break; } note = "NSE returned an empty list."; }
      catch (e) { note = `NSE did not answer (${String(e.message).slice(0, 120)}).`; }
    }
  }
  if (!rows) {
    // Your own stocks (watchlist + holdings): Yahoo quotes (Kite only if PRICE_SOURCES includes it),
    // else the saved watchlist prices. 52-week range = saved range widened by today's high / low.
    const [stocks, view] = await Promise.all([readWatchlist(), kiteHoldingsView()]);
    const items = new Map(stocks.filter(st => symOf(st)).map(st => [symOf(st), { symbol: symOf(st), exchange: st.exchange || "NSE", name: st.company, high52: st.high, low52: st.low }]));
    for (const h of view.holdings) if (!items.has(h.symbol)) items.set(h.symbol, { symbol: h.symbol, exchange: "NSE", name: h.company || h.symbol });
    const kc = KITE_PRICES ? await anyKiteWithSession() : null, errs = [];
    if (kc && list !== "volgainers") {
      try {
        const qs = await kc.quotes([...items.values()].filter(i => i.exchange !== "BSE").map(i => i.symbol));
        const merged = [...qs.values()].map(q => { const i = items.get(q.symbol) || {}; return { ...q, name: i.name, high52: Math.max(i.high52 || 0, q.high || 0) || null, low52: i.low52 && q.low ? Math.min(i.low52, q.low) : i.low52 || null }; });
        if (merged.length) { rows = rankFromQuotes(list, merged); used = "kite"; }
      } catch (e) { errs.push(`Kite quotes failed (${String(e.message).slice(0, 100)})`); }
    } else if (!kc && KITE_PRICES) errs.push("Kite is not logged in");
    if (!rows) {
      try { const qs = await yahooQuotes([...items.values()]); rows = rankFromQuotes(list, [...qs.values()]); used = "yahoo"; }
      catch (e) {
        errs.push(`Yahoo quotes failed (${String(e.message).slice(0, 90)})`);
        if (list === "52high" || list === "52low") { rows = rankFromQuotes(list, stocks.map(st => ({ symbol: symOf(st), name: st.company, price: st.price, high52: st.high, low52: st.low }))); used = "saved"; }
        else { rows = []; used = "none"; }
      }
    }
    note = [source === "nse" ? note : null, ...errs].filter(Boolean).join(". ") + (errs.length ? "." : "");
  }
  const data = { list, label: def.label, source: used, note: used === "nse" ? null : note, asOf: new Date().toISOString(), rows: rows.slice(0, 100) };
  marketCache.set(key, { at: Date.now(), data });
  return data;
}
const screenerExtraFile = path.join(DATA_DIR, "screener-extra.json"), nameMapFile = path.join(DATA_DIR, "name-map.json");
// Per stock: Screener page ids, yearly dividends, peer table, swing figures. Written after fundamentals fetches and on demand.
let sxChain = Promise.resolve();
function saveScreenerExtra(symbol, patch) { const run = async () => { const all = await readJson(screenerExtraFile, {}); all[symbol] = { ...(all[symbol] || {}), ...patch }; await writeJson(screenerExtraFile, all); }; sxChain = sxChain.then(run, run); return sxChain; }
// ---- Mutual fund X-ray ----
const normName = s => String(s || "").toLowerCase().replace(/&/g, " and ").replace(/\b(limited|ltd|the|india|co|company|corporation|corp|inc|industries|industry)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
// ---- ISIN → NSE symbol, offline (shared, public data): NSE's list of every listed company with its ISIN
// (EQUITY_L.csv, refreshed weekly). Fund portfolios carry ISINs, so most holdings match exactly with no search.
const isinFile = path.join(DATA_DIR, "isin-master.json");
let isinMem = null, isinLoading = null, isinTriedAt = 0;
function refreshIsinMaster() {
  if (isinLoading) return isinLoading;
  isinTriedAt = Date.now();
  isinLoading = (async () => {
    try {
      const r = await fetch(`${NSE_ARCHIVE_BASE()}/content/equities/EQUITY_L.csv`, { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36", Referer: "https://www.nseindia.com/" }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const map = {}; for (const x of parseNseEquityList(await r.text())) if (/^INE[A-Z0-9]{9}$/.test(x.isin || "")) map[x.isin] = x.symbol;
      if (Object.keys(map).length < 500) throw new Error("list too short");
      isinMem = { fetchedAt: Date.now(), map }; await writeJson(isinFile, isinMem);
      console.log(`[x-ray] ISIN list: ${Object.keys(map).length} NSE companies`);
    } catch (e) { console.warn(`[x-ray] Could not download NSE's company list (${e.message}); matching by name / Screener search.`); }
  })().finally(() => { isinLoading = null; });
  return isinLoading;
}
// wait: on a user action (upload, fetch), wait a few seconds the very first time; never on page loads
async function isinMaster({ wait = 0 } = {}) {
  if (!isinMem) { const saved = await readJson(isinFile, null); if (saved?.map) isinMem = saved; }
  const stale = !isinMem || Date.now() - isinMem.fetchedAt > 7 * 864e5;
  if (stale && Date.now() - isinTriedAt > 6 * 3600e3) { const p = refreshIsinMaster(); if (!isinMem && wait) await Promise.race([p, new Promise(r => setTimeout(r, wait))]); }
  return isinMem?.map || {};
}
// Matching order: names you confirmed before → ISIN (NSE list) → your watchlist / known companies → listed-company
// list by exact name → Screener search (only for what is left, a limited number per call: it rate-limits long runs).
async function resolveHoldingSymbols(items, { searchBudget = 15, wait = 6000 } = {}) {
  const [map, stocks, fund, isins, master] = await Promise.all([readJson(nameMapFile, {}), readWatchlist(), readFundamentals(), isinMaster({ wait }), scripMaster().catch(() => ({ list: [] }))]);
  const byName = new Map();
  for (const st of stocks) if (symOf(st)) byName.set(normName(st.company), { symbol: symOf(st), exchange: st.exchange || "NSE" });
  for (const [sym, f] of Object.entries(fund)) if (f.companyName && !byName.has(normName(f.companyName))) byName.set(normName(f.companyName), { symbol: sym, exchange: "NSE" });
  // listed companies by normalised name; a name shared by two NSE symbols is ambiguous and skipped
  const byListed = new Map();
  for (const x of master.list || []) {
    const k = normName(x.name); if (!k) continue; const cur = byListed.get(k);
    if (!cur) byListed.set(k, { symbol: x.symbol, exchange: x.exchange || "NSE" });
    else if (cur.exchange === x.exchange && cur.symbol !== x.symbol) byListed.set(k, { ...cur, ambiguous: true });
    else if (cur.exchange === "BSE" && x.exchange === "NSE") byListed.set(k, { symbol: x.symbol, exchange: "NSE" });
  }
  const out = []; let changed = false, searches = 0;
  for (const it of items) {
    const key = it.isin || normName(it.name), n = normName(it.name);
    if (map[key]?.symbol) { out.push({ ...map[key], how: "saved" }); continue; }
    let hit = null, how = null;
    if (it.isin && isins[it.isin]) { hit = { symbol: isins[it.isin], exchange: "NSE" }; how = "isin"; }
    if (!hit) { hit = byName.get(n) || [...byName.entries()].find(([k]) => k && n && (k.startsWith(n) || n.startsWith(k)) && Math.min(k.length, n.length) >= 6)?.[1] || null; if (hit) how = "watchlist"; }
    if (!hit) { const l = byListed.get(n); if (l && !l.ambiguous) { hit = l; how = "list"; } }
    if (!hit && searches < searchBudget) {
      try {
        for (const q of [it.isin, it.name].filter(Boolean)) { searches++; const res = await searchScreener(q); if (res.length) { hit = { symbol: res[0].symbol, exchange: res[0].exchange, label: res[0].name }; how = "screener"; break; } await new Promise(r => setTimeout(r, 300)); }
      } catch (e) { searches = searchBudget; out.push({ symbol: null, how: "later", error: e.message }); continue; } // rate-limited: stop searching this round
      await new Promise(r => setTimeout(r, 300));
    }
    if (hit) { map[key] = { symbol: hit.symbol, exchange: hit.exchange || "NSE", label: hit.label || null }; changed = true; }
    out.push(hit ? { ...map[key], how } : { symbol: null, how: searches >= searchBudget ? "later" : "none" });
  }
  if (changed) await writeJson(nameMapFile, map);
  return out;
}
// Saved X-ray funds with holdings that still have no symbol (an earlier upload when Screener was rate-limiting, or
// before the ISIN list): match them again in the background, at most once an hour per fund, and value the new ones.
const fundFixAt = new Map(), fundFixRun = new Set();
const fundFixRunning = id => fundFixRun.has(id); // shared library: one matching run per fund for everyone
function fixFundSymbols(fundId) {
  const key = fundId;
  if (Date.now() - (fundFixAt.get(key) || 0) < 3600e3) return false;
  fundFixAt.set(key, Date.now()); fundFixRun.add(key);
  (async () => {
    const st0 = await readJson(U.fundsFile, { funds: [] }), f0 = st0.funds.find(f => f.id === fundId); if (!f0) return;
    const miss = f0.holdings.filter(h => !h.symbol); if (!miss.length) return;
    const found = new Map();
    for (let i = 0; i < miss.length; i += 25) {
      const chunk = miss.slice(i, i + 25), res = await resolveHoldingSymbols(chunk.map(h => ({ name: h.name, isin: /^INE[A-Z0-9]{9}$/.test(h.isin || "") ? h.isin : null })), { searchBudget: 4, wait: 15000 });
      res.forEach((x, k) => { if (x?.symbol) found.set(chunk[k].isin || chunk[k].name, x); });
    }
    if (!found.size) return;
    const added = [], f = await withXrayLock(async () => {
      const st = await readJson(U.fundsFile, { funds: [] }), f = st.funds.find(x => x.id === fundId); if (!f) return null;
      f.holdings = f.holdings.map(h => { const x = !h.symbol && found.get(h.isin || h.name); if (!x) return h; added.push({ ...h, symbol: x.symbol, exchange: x.exchange || "NSE" }); return added.at(-1); });
      await writeJson(U.fundsFile, st); return f;
    });
    if (!f) return;
    for (const h of added) await ensureInPool(h.symbol, h.exchange, h.name, `Added from fund X-ray (${f.name}).`);
    queueFill(added.map(h => h.symbol), 150).catch(() => {});
    console.log(`[x-ray] ${f.name}: matched ${added.length} more holding(s)`);
  })().catch(e => console.warn(`[x-ray] symbol fix failed: ${e.message}`)).finally(() => { fundFixAt.set(key, Date.now()); fundFixRun.delete(key); });
  return true;
}
const dividendsFile = path.join(DATA_DIR, "dividends-cache.json"), technicalsFile = path.join(DATA_DIR, "technicals-cache.json");
// Every valuation row also carries its dividend lens (from the cached dividend history) and the Value / Growth / Buy verdict.
async function computeRows() {
  const [stocks, fundamentals, divCache, sx, glOv] = await Promise.all([syncLivePrices().then(r => r.stocks), readFundamentals(), readJson(dividendsFile, {}), readJson(screenerExtraFile, {}), readJson(U.growthOverridesFile, {})]);
  const exOf = new Map(stocks.map(st => [symOf(st), st.exchange || "NSE"]));
  const rows = computeAll(stocks, fundamentals).map(r => {
    const sym = String(r.symbol || "").toUpperCase(), ev = divCache[sym]?.events;
    r.exchange = exOf.get(sym) || "NSE";
    // Dated Yahoo history when we have it (gives payment months); otherwise Screener's yearly dividend per share.
    if (ev) r.dividend = { ...computeDividends(ev, { price: r.price, pe: r.pe, profitCagr3: r.profitCagr3 }), source: "Yahoo (payment dates)" };
    else if (sx[sym]?.div?.annual?.length) r.dividend = dividendsFromAnnual(sx[sym].div.annual, { price: r.price, profitCagr3: r.profitCagr3, dividendYield: sx[sym].div.yield });
    r.growthLens = growthLens(r, glOv[sym] || {});
    r.verdict = classify(r);
    return r;
  });
  // Sector P/E fallback for display only: median P/E of the other stocks you track in the same sector (3 or more).
  const bySector = new Map();
  for (const r of rows) if (r.sector && r.pe > 0) { if (!bySector.has(r.sector)) bySector.set(r.sector, []); bySector.get(r.sector).push(r); }
  for (const r of rows) {
    if (r.sectorPe || !r.sector) continue;
    const pes = (bySector.get(r.sector) || []).filter(x => x !== r).map(x => x.pe).sort((x, y) => x - y);
    if (pes.length >= 3) { const m = pes.length >> 1; r.sectorPeEst = Math.round((pes.length % 2 ? pes[m] : (pes[m - 1] + pes[m]) / 2) * 10) / 10; r.sectorPeEstN = pes.length; }
  }
  return { stocks, fundamentals, rows };
}
// Dividend history: cached 7 days per stock, fetched one at a time (best effort; failures never block valuation).
let divChain = Promise.resolve(), divCooldownUntil = 0;
// Cache entry: { fetchedAt, events } on success, { fetchedAt, events: null, error } on failure (retried after 6 hours, not on every
// page view). A Yahoo rate-limit pauses all dividend requests for 10 minutes.
const divFresh = (e, force) => e && !force && Date.now() - e.fetchedAt < (e.error ? 6 * 3600e3 : 7 * 864e5);
function fetchDividendsFor(symbols, force = false) {
  const run = async () => {
    if (divCooldownUntil > Date.now()) return;
    const cache = await readJson(dividendsFile, {}); let changed = false;
    const exOf = new Map((await readWatchlist()).map(st => [symOf(st), st.exchange || "NSE"]));
    for (const sym of [...new Set(symbols.map(x => String(x).toUpperCase()))]) {
      if (divFresh(cache[sym], force)) continue;
      try { cache[sym] = { fetchedAt: Date.now(), events: await fetchDividendEvents(sym, { exchange: exOf.get(sym) }) }; changed = true; }
      catch (e) { if (e.rateLimited) { divCooldownUntil = Date.now() + 10 * 60e3; break; } cache[sym] = { fetchedAt: Date.now(), events: null, error: String(e.message || e).slice(0, 160) }; changed = true; }
      await new Promise(r => setTimeout(r, 1000));
    }
    if (changed) await writeJson(dividendsFile, cache);
  };
  divChain = divChain.then(run, run); return divChain;
}
// Stocks on a watchlist but with no fundamentals yet (e.g. just added) get them fetched in the background, one at a time.
let fillChain = Promise.resolve();
function queueFill(symbols, limit = 25) {
  const want = new Set(symbols.map(x => String(x).toUpperCase()));
  const run = async () => {
    const [stocks, map] = await Promise.all([readWatchlist(), readFundamentals()]);
    const due = stocks.filter(st => want.has(symOf(st)) && !map[symOf(st)]).slice(0, limit);
    if (due.length) console.log(`[fundamentals] Filling ${due.length} watchlist stock(s) with no data yet.`);
    for (const st of due) { if (job.running) break; try { const [r] = await runFundamentalsFetch([st], false); if (r?.rateLimited) break; } catch { /* next time */ } }
  };
  fillChain = fillChain.then(run, run); return fillChain;
}
// Valuations older than a day for these stocks, fetched again one at a time in the background (the Holdings page's ⟳).
// Shares fillChain with queueFill so the sources see one request at a time; stops at the first rate limit.
const revalueBusy = new Set();
function queueRevalue(symbols, { limit = 40, maxAgeMs = 864e5 } = {}) {
  const want = new Set(symbols.map(x => String(x).toUpperCase())), uid = currentUser()?.id || "solo";
  if (revalueBusy.has(uid)) return { queued: 0, busy: true };
  revalueBusy.add(uid);
  const run = async () => {
    try {
      const [stocks, map] = await Promise.all([readWatchlist(), readFundamentals()]);
      const due = stocks.filter(st => want.has(symOf(st)) && !(map[symOf(st)]?.asOf && Date.now() - Date.parse(map[symOf(st)].asOf) < maxAgeMs)).slice(0, limit);
      if (due.length) console.log(`[fundamentals] Refreshing ${due.length} held stock(s) older than a day.`);
      for (const st of due) { if (job.running) break; try { const [r] = await runFundamentalsFetch([st], true); if (r?.rateLimited) break; } catch { /* next time */ } }
    } finally { revalueBusy.delete(uid); }
  };
  fillChain = fillChain.then(run, run); return { queued: want.size, busy: false };
}
// Alerts: compare each stock's verdict with the last check and log buy-zone entries and verdict changes.
const alertsBusy = new Set();
async function runAlerts(rows) {
  const me = currentUser().id; if (alertsBusy.has(me)) return; alertsBusy.add(me);
  try {
    const store = await readJson(U.alertsFile, { state: {}, events: [] });
    const { nextState, fresh } = diffAlerts(store.state, rows, { events: store.events });
    if (fresh.length || JSON.stringify(nextState) !== JSON.stringify(store.state)) await writeJson(U.alertsFile, { state: nextState, events: mergeEvents(store.events, fresh) });
    if (fresh.length) { console.log(`[alerts] ${fresh.map(e => e.title).join(" | ")}`); phonePush(fresh); }
  } finally { alertsBusy.delete(me); }
}
async function logVerdicts(rows) { const log = await readJson(U.valuationLogFile, {}); if (addSnapshots(log, rows, istDay())) await writeJson(U.valuationLogFile, log); }

// Fetch fundamentals for the given stocks and cache them. Sources (source = auto | screener | yahoo | nse):
// auto tries Screener.in, then Yahoo, then NSE; a cached entry is kept and only its market fields refreshed if every
// full source fails and NSE answers. Each source has its own cooldown after a 403/429 and is skipped while it is cooling.
async function runFundamentalsFetch(targets, force = false, source = process.env.FUNDAMENTALS_SOURCE || "auto") {
  const map = await readFundamentals();
  const fresh = e => e?.asOf && !(e.profile === "etf" && e.thin) && !(e.profile !== "etf" && !(e.pe > 0) && !(e.salesTtm > 0)) /* loss-maker saved before v5.2: fetch the sales figures */ && Date.now() - new Date(e.asOf).getTime() < (e.profile === "etf" ? 864e5 : 7 * 864e5); // ETFs: daily; a range-only ETF is always retried
  const order = source === "auto" ? ["screener", "yahoo", "nse"] : [source];
  const results = await mapLimit(targets, 1, async stock => {
    const symbol = symOf(stock);
    if (!force && fresh(map[symbol])) return { id: stock.id, company: stock.company, symbol, skipped: "Fetched within the last 7 days" };
    let entry = null, warnings = [], completeness = null, how = null, rateLimited = false, usedNetwork = false;
    const errors = [], hardErrors = [];
    let nse = null;
    // ETFs have no earnings (and no Screener page): value them on their own price trend instead.
    const etf = isEtf(symbol, stock.company) || map[symbol]?.profile === "etf";
    if (etf) {
      usedNetwork = true;
      try { entry = await fetchEtfEntry(stock, { force }); how = "ETF lens"; completeness = "ETF"; }
      catch (error) { errors.push(`ETF price history: ${error.message}`); if (error.rateLimited) rateLimited = true; else hardErrors.push("etf"); }
      if (!entry && map[symbol]?.profile === "etf" && map[symbol].etfDevQ) { // a full trend reading saved earlier beats a range-only one (today's price comes from the live feed)
        entry = map[symbol]; how = "ETF lens"; completeness = "ETF (52-week range)"; warnings.push(`Price history unavailable right now; kept the trend data from ${map[symbol].asOf}. Retried in 20 minutes.`); errors.length = 0; hardErrors.length = 0;
      }
      if (!entry) { // no history anywhere: 52-week range from a live quote, and try the full lens again later
        try { const r = await etfRangeEntry(stock); if (r) { entry = r; how = "ETF lens"; completeness = "ETF (52-week range)"; warnings.push(`Price history unavailable (${errors.join("; ").slice(0, 200)}); valued on the 52-week range for now, full trend view retried in 20 minutes.`); errors.length = 0; hardErrors.length = 0; } } catch { /* keep the errors */ }
      }
    }
    for (const src of etf ? [] : order) {
      if (entry) break;
      if (src === "nse" && stock.exchange === "BSE") { errors.push("NSE: not listed there (BSE stock)"); continue; }
      try {
        if (src === "screener") {
          if (screenerCooldown()) { errors.push("Screener cooling down"); rateLimited = true; continue; }
          usedNetwork = true; const r = await fetchScreener(stock); entry = r.entry; warnings = [...warnings, ...r.warnings]; how = "Screener"; completeness = "Screener";
          if (r.extra) saveScreenerExtra(symbol, { ...(r.extra.website ? { website: r.extra.website } : {}), ids: { companyId: r.extra.companyId, warehouseId: r.extra.warehouseId }, div: { yield: r.extra.dividendYield, annual: r.extra.divAnnual, at: Date.now() }, ...(r.peersTable ? { peers: { table: r.peersTable, at: Date.now() } } : {}) }).catch(() => {});
        } else if (src === "yahoo") {
          if (yahooCooldown() > Date.now()) { errors.push("Yahoo cooling down"); rateLimited = true; continue; }
          usedNetwork = true; const r = await fetchFundamentalsForStock(stock); entry = r.entry; warnings = [...warnings, ...r.warnings]; completeness = r.completeness; how = "Yahoo";
        } else {
          usedNetwork = true; nse = await fetchNseQuote(symbol);
          const cached = map[symbol];
          if (cached && nse) { entry = refreshFromNse(cached, nse); how = "NSE refresh of cached statements"; completeness = "Cached + NSE"; }
          else if (nse) { entry = mergeNse(null, nse, stock); how = "NSE only (low confidence)"; completeness = "NSE-only"; }
        }
      } catch (error) { errors.push(`${src}: ${error.message}`); if (error.rateLimited) rateLimited = true; else hardErrors.push(src); }
    }
    // Not on Screener: maybe an ETF we did not recognise by name. Yahoo says so in its chart details.
    if (!entry && !etf && errors.some(e => /no page for/i.test(e)) && yahooCooldown() <= Date.now()) {
      try { const e2 = await fetchEtfEntry(stock, { requireEtf: true }); if (e2) { entry = e2; how = "ETF lens"; completeness = "ETF"; errors.length = 0; hardErrors.length = 0; } } catch { /* not an ETF */ }
    }
    // "Busy, retrying" only when every source that was tried was rate-limited; a real error (no page, bad symbol) is shown.
    if (hardErrors.length) rateLimited = false;
    // Light NSE supplement for sector P/E when a full source succeeded and NSE is not cooling down.
    if (entry && how !== "ETF lens" && stock.exchange !== "BSE" && how !== "NSE only (low confidence)" && !how.startsWith("NSE") && order.includes("nse") && !nseCooldown()) {
      try { nse = await fetchNseQuote(symbol); entry = mergeNse(entry, nse, stock); how += "+NSE"; } catch { /* optional */ }
    }
    if (usedNetwork) await new Promise(r => setTimeout(r, how?.startsWith("Screener") || order[0] === "screener" ? screenerConfig.spacingMs : 1200));
    if (!entry) { console.error(`[fundamentals] ${stock.company}: ${errors.join(" | ") || "no data"}`); return { id: stock.id, company: stock.company, symbol, error: errors.join("; ") || "No data from any source", rateLimited }; }
    if (errors.length) warnings = [...warnings, `Fallback used (${errors.join("; ")})`];
    return { id: stock.id, company: stock.company, symbol, entry: sanitizeEntry(entry), warnings, completeness, sources: how, rateLimited: false, retryLater: completeness === "ETF (52-week range)" };
  });
  const latest = await readFundamentals();
  for (const r of results) if (r.entry) latest[r.symbol] = r.entry;
  await writeFundamentals(latest);
  // A stock added by symbol only is named after its symbol; use the real company name once a source supplies it.
  const named = results.filter(r => r.entry?.companyName);
  if (named.length) {
    await withWatchlistLock(async () => {
      const list = await readWatchlist(); let changed = false;
      for (const r of named) { const st = list.find(x => x.id === r.id); if (st && st.company.toUpperCase() === symOf(st)) { st.company = r.entry.companyName; changed = true; } }
      if (changed) await writeWatchlist(list);
    });
  }
  if (results.some(r => r.entry)) { await logVerdicts(computeAll(await readWatchlist(), latest)); fetchDividendsFor(results.filter(r => r.entry).map(r => r.symbol)).then(async () => runAlerts((await computeRows()).rows)).catch(() => {}); }
  return results;
}

// ---- Background "refresh all" job: walks the whole watchlist one stock at a time, survives page reloads ----
const job = perUser(() => ({ running: false, cancel: false, total: 0, done: 0, saved: 0, skipped: 0, failed: [], current: null, startedAt: null, finishedAt: null, source: "auto", note: "" })).proxy;
async function runJob(stocks, force, source) {
  Object.assign(job, { running: true, cancel: false, total: stocks.length, done: 0, saved: 0, skipped: 0, failed: [], current: null, startedAt: new Date().toISOString(), finishedAt: null, source, note: "" });
  let hardBlocks = 0;
  for (const stock of stocks) {
    if (job.cancel) { job.note = "Cancelled."; break; }
    job.current = stock.company;
    try {
      const [r] = await runFundamentalsFetch([stock], force, source);
      if (r.skipped) job.skipped++;
      else if (r.entry) { job.saved++; hardBlocks = 0; }
      else { job.failed.push({ company: r.company, error: r.error }); if (r.rateLimited) hardBlocks++; else hardBlocks = 0; }
    } catch (e) { job.failed.push({ company: stock.company, error: e.message }); }
    job.done++;
    if (hardBlocks >= 3) { job.note = "Paused: every source is rate-limiting. Run Refresh all again in 30-60 minutes; stocks already saved are skipped."; break; }
  }
  Object.assign(job, { running: false, current: null, finishedAt: new Date().toISOString() });
  if (!job.note) job.note = `Finished: ${job.saved} saved, ${job.skipped} already fresh, ${job.failed.length} failed.`;
}
// ---- Kite account slots: each slot is its own MCP session, so several Zerodha accounts can be logged in at once ----
const kiteClients = new Map(); // "<user id>:<slot>" -> client
async function kiteSlotList() {
  const saved = (await readJson(U.kiteSlotsFile, { slots: [] })).slots || [];
  return [{ id: "main", label: "Account 1" }, ...saved.filter(x => x.id !== "main")].map((x, i) => ({ id: x.id, label: x.label || `Account ${i + 1}` }));
}
async function kiteFor(id = "main") {
  if (id === "main") return kiteMain.get();
  const key = `${currentUser().id}:${id}`;
  if (kiteClients.has(key)) return kiteClients.get(key);
  const list = await kiteSlotList();
  if (!list.some(x => x.id === id)) throw Object.assign(new Error("Unknown Kite account slot."), { badSlot: true });
  const client = createKiteClient({ sessionFile: userFile(`kite-session-${id}.json`) });
  kiteClients.set(key, client); return client;
}
async function anyKiteWithSession() {
  for (const slot of await kiteSlotList()) { const c = await kiteFor(slot.id); if (c.config.enabled && await c.hasSession()) return c; }
  return null;
}
const BROKER_LABELS = { zerodha: "Zerodha", ...BROKER_NAMES, indmoney: "INDmoney", other: "Imported" };
// Minimal CSV reader for broker statements: quoted cells, CRLF, blank lines skipped, any header names.
function parseCsvLoose(text) {
  const rows = []; let row = [], cell = "", q = false;
  const end = () => { row.push(cell.trim()); cell = ""; if (row.some(Boolean)) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === "," || c === "\t") { row.push(cell.trim()); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; end(); }
    else cell += c;
  }
  if (cell || row.length) end();
  return rows;
}
const brokerOf = a => a.broker || "zerodha";
// Indian broker holdings removed in the app: imported (CSV) accounts are deleted; synced ones are listed in store.hiddenEq and
// their stock holdings are left out everywhere (holdings, net worth, swing, Ask AI...) until "Show again". Funds and US
// holdings of the same account are not touched. A sync keeps refreshing them, so Show again brings back current data.
const isImportedAcct = a => a?.via === "csv" || a?.via === "manual";
function visibleHoldStore(store) {
  const hid = new Set(store?.hiddenEq || []); if (!hid.size) return store;
  const accounts = {}; for (const [id, a] of Object.entries(store.accounts || {})) accounts[id] = hid.has(id) ? { ...a, holdings: [], hiddenEq: true } : a;
  return { ...store, accounts };
}
const readHoldStore = async () => visibleHoldStore(await readJson(U.kiteHoldingsFile, { accounts: {} }));
function kiteAccountsSummary(store) { return Object.entries(store.accounts || {}).filter(([id]) => !(store.hiddenEq || []).includes(id)).map(([userId, a]) => ({ userId, broker: brokerOf(a), brokerName: BROKER_LABELS[brokerOf(a)] || brokerOf(a), clientId: a.clientId || userId, label: a.label, syncedAt: a.syncedAt, count: a.holdings?.length || 0, priceNote: a.priceNote || null, via: a.via || (brokerOf(a) === "zerodha" ? "mcp" : "api") })); }
// Combines every synced broker account into one row per symbol, and attaches what the rest of the app knows about it:
// valuation, thesis status, watchlist rating and a rule-based stance (accumulate / hold / ...).
// Sync one broker login's holdings into this user's store (the route, and holding alerts' refresh while the market is open)
async function syncBrokerAccount(client, { label = null, viaMcpFlag = false, expectKey = null } = {}) {
  const profile = await client.profile(); if (!profile?.userId) throw new Error(`${client.name} did not return a client id for this login.`);
  if (expectKey && `${client.id}:${profile.userId}` !== expectKey) throw new Error(`${client.name} is now signed in to another account (${profile.userId}).`);
  const got = await client.holdings(), priceNote = got.priceNote; let holdings = got.holdings;
  // INDmoney may name a stock without its NSE symbol: match it against the listed-companies list by name.
  let unmatched = [];
  if (got.unresolved?.length) {
    const master = (await scripMaster()).list, norm = x => String(x).toLowerCase().replace(/\b(ltd|limited|the|india|co)\b|[^a-z0-9]/g, "");
    for (const u of got.unresolved) { const hit = searchMaster(master, u.name, 5).find(m => norm(m.name) === norm(u.name)) || searchMaster(master, u.name, 1)[0]; const h = hit && makeHolding({ symbol: hit.symbol, exchange: hit.exchange, isin: u.isin, qty: u.qty, avg: u.avg, last: u.last }); if (h?.qty > 0) holdings.push(h); else unmatched.push(u.name); }
  }
  const key = `${client.id}:${profile.userId}`, store = await readJson(U.kiteHoldingsFile, { accounts: {} }); store.accounts ||= {};
  const prev = store.accounts[key];
  const extra = got.mf || got.us ? { mf: got.mf || [], mfSyncedAt: new Date().toISOString(), us: got.us || [], otherAssets: (got.other || []).slice(0, 50), unmatched } : {};
  store.accounts[key] = { ...extra, broker: client.id, via: viaMcpFlag ? "mcp" : "api", clientId: profile.userId, label: String(label || "").trim().slice(0, 60) || prev?.label || `${client.name} - ${profile.name || profile.userId}`, name: profile.name || null, syncedAt: new Date().toISOString(), priceNote: priceNote || null, holdings };
  await writeJson(U.kiteHoldingsFile, store);
  console.log(`[${client.id}] Synced ${holdings.length} holding(s) for ${profile.userId}${viaMcpFlag ? " via MCP" : ""}.${priceNote ? ` ${priceNote}` : ""}`);
  holdIndexDirty = true;
  return key;
}
async function kiteHoldingsView() {
  const [store, { stocks, fundamentals, rows: vrows }] = await Promise.all([readHoldStore(), computeRows()]);
  const accounts = Object.entries(store.accounts || {});
  const thesisBySym = accounts.length ? new Map((await thesisView()).rows.map(r => [r.symbol, r])) : new Map();
  const bySym = new Map(stocks.map(s => [symOf(s), s])), vBySym = new Map(vrows.map(r => [String(r.symbol || "").toUpperCase(), r]));
  const merged = new Map(), accTot = new Map();
  // Dhan and Groww may return holdings without a price (no data plan). Value those at a live price another broker returned
  // for the same symbol, else at the watchlist price, and say so.
  const livePrice = new Map();
  for (const [, acct] of accounts) for (const h of acct.holdings || []) if (Number.isFinite(h.lastPrice) && !livePrice.has(h.symbol)) livePrice.set(h.symbol, h.lastPrice);
  // The app's own price for a stock (refreshed every few minutes, or streamed) beats the price the broker gave at the
  // last sync once it is newer: a sync from Tuesday must not value ITC at Tuesday's close on Friday.
  const fresh = new Map(), quoteMeta = new Map();
  const freshFor = (sym, ex) => { const k = `${sym}|${ex}`; if (!fresh.has(k)) { let best = null; for (const key of [`${ex}:${sym}`, `${ex === "BSE" ? "NSE" : "BSE"}:${sym}`]) { const q = livePriceCache.get(key); if (q?.price > 0 && !q.stale && (!best || (q.at || 0) > (best.at || 0))) best = q; } fresh.set(k, best); } return fresh.get(k); };
  for (const [userId, acct] of accounts) for (const h01 of acct.holdings || []) {
    let h00 = h01; const syncAt = Date.parse(acct.syncedAt || "") || 0, q = freshFor(h01.symbol, h01.exchange === "BSE" ? "BSE" : "NSE");
    if (q && (q.at || 0) > syncAt) {
      const value = q.price * h01.qty, inv = Number.isFinite(h01.invested) ? h01.invested : Number.isFinite(h01.avgPrice) ? h01.avgPrice * h01.qty : null;
      h00 = { ...h01, lastPrice: q.price, value, pnl: inv !== null ? value - inv : null, dayChangePct: q.prevClose > 0 ? Math.round((q.price / q.prevClose - 1) * 1000) / 10 : h01.dayChangePct };
      quoteMeta.set(h01.symbol, { priceAt: new Date(q.at).toISOString(), priceSource: "live", priceFrom: q.source || null });
    } else if (!quoteMeta.has(h01.symbol) && Number.isFinite(h01.lastPrice)) quoteMeta.set(h01.symbol, { priceAt: acct.syncedAt || null, priceSource: "broker", priceFrom: BROKER_LABELS[brokerOf(acct)] || brokerOf(acct) });
    // invested / value / P/L from quantity × average cost and × price when a broker or an import did not supply them
    const inv0 = Number.isFinite(h00.invested) ? h00.invested : Number.isFinite(h00.avgPrice) ? h00.avgPrice * h00.qty : null;
    const val0 = Number.isFinite(h00.value) ? h00.value : Number.isFinite(h00.lastPrice) ? h00.lastPrice * h00.qty : null;
    const h0 = { ...h00, invested: inv0, value: val0, pnl: Number.isFinite(h00.pnl) ? h00.pnl : inv0 !== null && val0 !== null ? val0 - inv0 : null };
    let h = h0, priceFromWatchlist = false;
    const lp = livePrice.get(h.symbol);
    if (!Number.isFinite(h.lastPrice) && Number.isFinite(lp)) { const value = lp * h.qty; h = { ...h, lastPrice: lp, value, pnl: Number.isFinite(h.invested) ? value - h.invested : null }; }
    const wp = bySym.get(h.symbol)?.price;
    if (!Number.isFinite(h.lastPrice) && Number.isFinite(wp) && wp > 0) {
      const value = wp * h.qty; priceFromWatchlist = true;
      h = { ...h, lastPrice: wp, value, pnl: Number.isFinite(h.invested) ? value - h.invested : null };
    }
    const row = merged.get(h.symbol) || { symbol: h.symbol, qty: 0, invested: 0, value: 0, pnl: 0, dayChangePct: h.dayChangePct, kitePrice: h.lastPrice, syncPrice: h.lastPrice, priceFromWatchlist: false, accounts: [] };
    if (row.syncPrice == null && h.lastPrice != null) { row.syncPrice = row.kitePrice = h.lastPrice; row.dayChangePct ??= h.dayChangePct; }
    row.qty += h.qty; row.invested += h.invested || 0; row.value += h.value || 0; row.pnl += h.pnl || 0;
    row.priceFromWatchlist ||= priceFromWatchlist;
    { const t = accTot.get(userId) || { invested: 0, value: 0 }; t.invested += h.invested || 0; t.value += h.value || 0; accTot.set(userId, t); }
    row.accounts.push({ userId, broker: brokerOf(acct), brokerName: BROKER_LABELS[brokerOf(acct)] || brokerOf(acct), label: acct.label, qty: h.qty, avgPrice: h.avgPrice });
    merged.set(h.symbol, row);
  }
  const r2 = v => Math.round(v * 100) / 100;
  const totalValue = [...merged.values()].reduce((a, r) => a + r.value, 0);
  const holdings = [...merged.values()].map(r => {
    const stock = bySym.get(r.symbol) || null, v = vBySym.get(r.symbol) || null, th = thesisBySym.get(r.symbol) || null;
    const base = { ...r, invested: r2(r.invested), value: r2(r.value), pnl: r2(r.pnl), avgPrice: r.qty ? r2(r.invested / r.qty) : null };
    const weightPct = totalValue > 0 ? Math.round((r.value / totalValue) * 1000) / 10 : null;
    const stance = holdingStance({ holding: base, weightPct, row: v, stock, thesis: th });
    const pm = quoteMeta.get(r.symbol) || (r.priceFromWatchlist ? { priceAt: stock?.priceAt || null, priceSource: "watchlist", priceFrom: stock?.priceSource || null } : { priceAt: null, priceSource: null, priceFrom: null });
    return { ...base, ...pm, weightPct, company: stock?.company || null, inWatchlist: !!stock, watchlistPrice: stock?.price ?? null, stance,
      stockInfo: stock ? { id: stock.id, bucket: stock.bucket, action: stock.action, valuationLabel: stock.valuation, style: stock.style || null, note: stock.note || "", kpi: stock.kpi || "", latestNews: stock.latestNews || null, priceSource: stock.priceSource || null, updated: stock.updated || null } : null,
      valuation: v && v.view !== "No fundamentals" ? { view: v.view, status: v.status, ratio: v.ratio, pe: v.pe, fairMultiple: v.fairMultiple, basis: v.basis, fairValue: v.fairValue, upsideToBase: v.upsideToBase, zoneLow: v.zoneLow, zoneHigh: v.zoneHigh, gapToZone: v.gapToZone, confidence: v.confidence || null, stale: !!v.stale, roce: v.roce, roe: v.roe, promoter: v.promoter, salesCagr3: v.salesCagr3, profitCagr3: v.profitCagr3, low: v.low, high: v.high, rangePos: v.rangePos, cap: v.cap || null, reasons: v.reasons || [], dataAsOf: fundamentals[r.symbol]?.asOf || null } : null,
      thesis: th ? { status: th.status, reasons: th.reasons, conditions: th.conditions } : null };
  }).sort((a, b) => b.value - a.value);
  const sum = k => r2(holdings.reduce((a, h) => a + h[k], 0)), count = a => holdings.filter(h => h.stance.action === a).length;
  const brokersHeld = [...new Set(accounts.filter(([, a]) => !a.hiddenEq).map(([, a]) => brokerOf(a)))].map(b => BROKER_LABELS[b] || b);
  const raw = store.hiddenEq?.length ? await readJson(U.kiteHoldingsFile, { accounts: {} }) : null;
  const hiddenAccounts = (store.hiddenEq || []).map(id => { const a = raw?.accounts?.[id] || {}; return { userId: id, broker: brokerOf(a), brokerName: BROKER_LABELS[brokerOf(a)] || brokerOf(a), label: a.label || id, count: (a.holdings || []).length, syncedAt: a.syncedAt || null }; });
  return { accounts: kiteAccountsSummary(store).map(a => ({ ...a, imported: isImportedAcct(store.accounts[a.userId]), invested: r2(accTot.get(a.userId)?.invested || 0), value: r2(accTot.get(a.userId)?.value || 0) })), hiddenAccounts, brokers: brokersHeld, holdings, totals: { invested: sum("invested"), value: sum("value"), pnl: sum("pnl"), count: holdings.length, notInWatchlist: holdings.filter(h => !h.inWatchlist).length, watchlistNotHeld: stocks.filter(s => symOf(s) && !merged.has(symOf(s))).length, stance: { accumulate: count("Accumulate"), hold: count("Hold"), dontAdd: count("Hold (don't add)"), review: count("Review"), trim: count("Trim"), noView: count("No view") } } };
}
// ---- Backtest a swing setup (backtest.mjs) on ~5 years of daily bars of your own stocks: a background job per user ----
const backtestFile = () => userFile("backtest.json");
const btJobs = new Map(); // userId -> { running, done, total, startedAt, params }
const btBars = new Map(); // "EX:SYM" -> { day, bars } (public prices, shared; at most 150 kept)
async function backtestUniverse() {
  const [stocks, st, hold] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), readHoldStore()]), m = new Map();
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol && !isEtf(h.symbol, h.name || "")) m.set(h.symbol, { symbol: h.symbol, name: h.name || h.symbol, exchange: "NSE" });
  for (const x of [...(st.positions || []), ...(st.watch || [])]) if (!m.has(x.symbol)) m.set(x.symbol, { symbol: x.symbol, name: x.name, exchange: x.exchange || "NSE" });
  for (const x of stocks) { const sym = symOf(x); if (sym && !m.has(sym) && !isEtf(sym, x.company || "")) m.set(sym, { symbol: sym, name: x.company || sym, exchange: x.exchange || "NSE" }); }
  return [...m.values()].slice(0, 80);
}
async function backtestBarsFor(x) {
  const key = `${x.exchange}:${x.symbol}`, day = istDay(), hit = btBars.get(key); if (hit?.day === day) return hit;
  const r = await chartBars(x.symbol, x.exchange, "5Y");
  const v = { day, bars: r.bars || [], source: r.source || null };
  if (v.bars.length) { btBars.set(key, v); if (btBars.size > 150) btBars.delete(btBars.keys().next().value); }
  return v;
}
function startBacktest(params) {
  const uid = currentUser().id, job = btJobs.get(uid);
  if (job?.running) return job;
  const p = sanitizeBacktest(params), j = { running: true, done: 0, total: 0, startedAt: Date.now(), params: p };
  btJobs.set(uid, j);
  (async () => {
    const list = await backtestUniverse(); j.total = list.length;
    const results = [], skipped = [], sources = {};
    for (const x of list) {
      try {
        const v = await backtestBarsFor(x);
        if (v.bars.length < 300) skipped.push({ symbol: x.symbol, why: v.bars.length ? `only ${v.bars.length} days of prices` : "no price history" });
        else { const r = backtestBars(v.bars, p); results.push({ symbol: x.symbol, name: x.name, trades: r.trades.map(t => ({ ...t, symbol: x.symbol })), from: r.from, to: r.to }); sources[v.source] = (sources[v.source] || 0) + 1; }
      } catch (e) { skipped.push({ symbol: x.symbol, why: String(e.message).slice(0, 80) }); }
      j.done++; await new Promise(r => setTimeout(r, BACKTEST_GAP_MS));
    }
    const all = results.flatMap(r => r.trades);
    const out = { at: new Date().toISOString(), params: p, label: BACKTEST_SETUPS[p.setup], exitLabel: BACKTEST_EXITS[p.exit], stocks: list.length, tested: results.length, skipped, sources,
      from: results.map(r => r.from).filter(Boolean).sort()[0] || null, to: results.map(r => r.to).filter(Boolean).sort().at(-1) || null,
      summary: summarize(all), perStock: perStock(results).slice(0, 80), recent: all.sort((a, b) => b.entryDay.localeCompare(a.entryDay)).slice(0, 40) };
    await writeJson(backtestFile(), out);
  })().catch(e => { j.error = e.message; console.error(`[backtest] ${e.message}`); }).finally(() => { j.running = false; j.endedAt = Date.now(); });
  return j;
}
const BACKTEST_GAP_MS = Number(process.env.BACKTEST_GAP_MS ?? 350); // between stocks: Angel One allows a few chart requests a second
async function backtestView() {
  const j = btJobs.get(currentUser().id) || null, last = await readJson(backtestFile(), null);
  return { job: j ? { running: j.running, done: j.done, total: j.total, params: j.params, error: j.error || null } : null, last, setups: BACKTEST_SETUPS, exits: BACKTEST_EXITS };
}
// ---- Trade desk (tradedesk.mjs): market regime, open risk, a size check for the next trade, your edge from broker trades,
// and every swing setup backtested side by side. Everything on the page comes from saved data; only "Test all setups"
// fetches price history, as a background job per user.
const deskFile = () => userFile("desk.json"), deskCompareFile = () => userFile("desk-compare.json");
const deskJobs = new Map(); // userId -> { running, done, total, params }
async function deskSettings() {
  const [d, sw] = await Promise.all([readJson(deskFile(), {}), readJson(swingFile(), {})]);
  return { ...DESK_DEFAULTS, riskPct: sw.settings?.riskPct ?? DESK_DEFAULTS.riskPct, target: sw.settings?.incomeTarget || DESK_DEFAULTS.target, positionsFrom: "auto", ...(d.settings || {}) };
}
// Closed swing trades of every year on file (Swing book rows) and the current year's book (for open positions)
async function deskClosed() {
  const fys = (await pnlPage(null).catch(() => ({ fys: [] }))).fys || [];
  const [cur, ...books] = await Promise.all([swingBookPage(null).catch(() => null), ...fys.map(f => swingBookPage(f).catch(() => null))]);
  const seen = new Set(), closed = [];
  for (const b of [cur, ...books]) for (const c of b?.closed || []) { const k = c.sellDay ? c.k : `${b.fy}|${c.k}`; if (seen.has(k)) continue; seen.add(k); closed.push({ ...c, k }); }
  return { closed, book: cur };
}
async function deskRegime() {
  const cache = await readJson(swingScanFile, { snaps: {} });
  return marketRegime({ nifty: (cache.nifty?.bars || []).map(b => b.c), snaps: Object.values(cache.snaps || {}).map(e => e.s).filter(Boolean), asOf: (t => (t && !Number.isNaN(new Date(t).getTime()) ? new Date(t).toISOString() : null))(cache.lastRun || cache.nifty?.at), indexName: "Nifty" });
}
async function deskContext() {
  const [settings, { closed, book }, regime, fundamentals, sw, stocks] = await Promise.all([deskSettings(), deskClosed(), deskRegime(), readFundamentals(), readJson(swingFile(), {}), readWatchlist()]);
  const wl = new Map(stocks.map(x => [symOf(x), x]));
  const priceOf = sym => { const k = String(sym || "").toUpperCase(); return livePriceCache.get(`NSE:${k}`)?.price ?? quoteCache.get(`NSE:${k}`)?.price ?? wl.get(k)?.price ?? null; };
  const stops = new Map((sw.positions || []).filter(p => p.stopLoss > 0).map(p => [p.symbol, p.stopLoss]));
  const journal = (sw.positions || []).map(p => ({ symbol: p.symbol, name: p.name, qty: p.qty, avg: p.avgPrice, price: priceOf(p.symbol), stop: p.stopLoss ?? null }));
  const brokers = (book?.open || []).map(o => ({ symbol: o.symbol, name: o.name || o.symbol, qty: o.qty, avg: o.avg, price: o.price ?? priceOf(o.symbol), stop: stops.get(o.symbol) ?? null, account: o.accountLabel }));
  const source = settings.positionsFrom === "brokers" && brokers.length ? "brokers" : settings.positionsFrom === "journal" && journal.length ? "journal" : journal.length ? "journal" : brokers.length ? "brokers" : "journal";
  const sectorOf = sym => fundamentals[sym]?.sector || wl.get(sym)?.sector || null;
  const risk = openRisk({ positions: source === "brokers" ? brokers : journal, settings, cash: Number.isFinite(sw.cash?.balance) ? sw.cash.balance : null, sectorOf });
  return { settings, closed, book, regime, risk: { ...risk, source, counts: { journal: journal.length, brokers: brokers.length } }, sectorOf };
}
async function deskView() {
  const c = await deskContext(), cmp = await readJson(deskCompareFile(), null), j = deskJobs.get(currentUser().id) || null;
  const edge = edgeReport(c.closed, { tags: cmp?.tags || {}, target: c.settings.target, today: istDay() });
  return { settings: c.settings, regime: c.regime, risk: c.risk, edge, hasBroker: !!c.book?.hasBroker,
    compare: { job: j ? { running: j.running, done: j.done, total: j.total, params: j.params, error: j.error || null } : null, last: cmp ? { ...cmp, tags: undefined } : null, exits: BACKTEST_EXITS } };
}
async function deskCheck(body) {
  const c = await deskContext(), symbol = String(body.symbol || "").trim().toUpperCase().replace(/^NSE:/, "");
  const cache = symbol ? await readJson(swingScanFile, { snaps: {} }) : null, snap = cache?.snaps?.[symbol]?.s || null;
  let eventSoon = null;
  if (symbol) { try { const ce = await Promise.race([corpEvents(), new Promise(r => setTimeout(() => r(null), 1500))]); const e = ce && eventsFor(symbol, { events: ce.events || [], actions: ce.actions || [], today: istDay(), pastDays: 0, aheadDays: 10 }).find(x => x.kind === "results" || x.kind === "board-dividend"); if (e) eventSoon = `${e.label || "Results"} ${e.days === 0 ? "today" : e.days === 1 ? "tomorrow" : `in ${e.days} days`} (${e.date}): the price can gap past your stop.`; } catch { /* events are optional */ } }
  return { ...checkTrade(body, { settings: c.settings, risk: c.risk, regime: c.regime, snap, sector: symbol ? c.sectorOf(symbol) : null, eventSoon }), sector: symbol ? c.sectorOf(symbol) : null, hasChart: !!snap, capital: c.risk.capital };
}
function startDeskCompare(params) {
  const uid = currentUser().id, job = deskJobs.get(uid);
  if (job?.running) return job;
  const p = sanitizeBacktest({ ...params, setup: "high52" }), j = { running: true, done: 0, total: 0, startedAt: Date.now(), params: { exit: p.exit, maxDays: p.maxDays, costPct: p.costPct } };
  deskJobs.set(uid, j);
  (async () => {
    const [{ closed }, list] = await Promise.all([deskClosed(), backtestUniverse()]);
    const inList = new Set(list.map(x => x.symbol)), mine = closed.filter(c => c.buyDay && /^[A-Z0-9&-]{1,20}$/.test(c.symbol || ""));
    const extra = [...new Set(mine.map(c => c.symbol))].filter(x => !inList.has(x)).slice(0, 60).map(symbol => ({ symbol, name: symbol, exchange: "NSE", tagOnly: true }));
    j.total = list.length + extra.length + 1;
    const nifty = await backtestBarsFor({ symbol: "NIFTYBEES", exchange: "NSE" }).catch(() => ({ bars: [] })); j.done++;
    const upDays = nifty.bars.length >= 250 ? indexUpDays(nifty.bars) : null;
    const res = {}, tags = {}, skipped = [], spans = []; let tested = 0;
    for (const x of [...list, ...extra]) {
      try {
        const v = await backtestBarsFor(x);
        if (!x.tagOnly) {
          if (v.bars.length < 300) skipped.push({ symbol: x.symbol, why: v.bars.length ? `only ${v.bars.length} days of prices` : "no price history" });
          else { const r = backtestAll(v.bars, p, nifty.bars); for (const [k, o] of Object.entries(r)) (res[k] ||= []).push(...o.trades.map(t => ({ ...t, symbol: x.symbol }))); tested++; spans.push(istDay(new Date(v.bars[0].t * 1000)), istDay(new Date(v.bars.at(-1).t * 1000))); }
        }
        const own = mine.filter(c => c.symbol === x.symbol); if (own.length && v.bars.length >= 80) Object.assign(tags, entryTags(own, v.bars, upDays));
      } catch (e) { if (!x.tagOnly) skipped.push({ symbol: x.symbol, why: String(e.message).slice(0, 80) }); }
      j.done++; await new Promise(r => setTimeout(r, BACKTEST_GAP_MS));
    }
    spans.sort();
    await writeJson(deskCompareFile(), { at: new Date().toISOString(), params: j.params, exitLabel: BACKTEST_EXITS[p.exit], stocks: list.length, tested, skipped, from: spans[0] || null, to: spans.at(-1) || null, niftyOk: !!upDays,
      rows: compareSetups(res, { upDays }), tags, tagged: Object.keys(tags).length, myTrades: mine.length });
  })().catch(e => { j.error = e.message; console.error(`[desk] ${e.message}`); }).finally(() => { j.running = false; j.endedAt = Date.now(); });
  return j;
}
// ---- Long-term plan by theme (themeplan.mjs): your Growth / Dividends / Others stocks and when to buy them in bulk ----
const themePlanFile = () => userFile("theme-plan.json");
const themeTrackAt = new Map(); // userId -> last time missing stocks were queued for valuation
async function themesView() {
  const raw = await readJson(themePlanFile(), null), plan = sanitizeThemePlan(raw || {}, raw);
  const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView().catch(() => ({ holdings: [] }))]);
  const bySym = new Map(rows.map(r => [String(r.symbol || "").toUpperCase(), r]));
  const held = new Map(view.holdings.map(h => [h.symbol, { qty: h.qty, value: h.value, invested: h.invested }]));
  const syms = plan.themes.flatMap(t => t.symbols), hiLo = new Map();
  for (const s of syms) if (!Number.isFinite(bySym.get(s.symbol)?.high)) { const x = await hiLo52(s.symbol).catch(() => null); if (x?.hi) hiLo.set(s.symbol, x); }
  // stocks in the plan that the app does not value yet: track them (not added to a watchlist) and fetch fundamentals
  const missing = syms.filter(s => !bySym.has(s.symbol)), uid = currentUser().id;
  if (missing.length && Date.now() - (themeTrackAt.get(uid) || 0) > 30 * 60e3) {
    themeTrackAt.set(uid, Date.now());
    (async () => { for (const s of missing) await ensureInPool(s.symbol, s.exchange, s.name, "Added from Long-term themes."); queueFill(missing.map(s => s.symbol)).catch(() => {}); syncLivePrices().catch(() => {}); })().catch(e => console.error(`[themes] ${e.message}`));
  }
  const out = themePlanView(plan, { rows: bySym, held, hiLo });
  // a symbol typed by hand that is not a listed company (e.g. WAREEENERGIES): flagged so it can be replaced
  const master = await scripMaster().catch(() => null), listed = master?.list?.length > 1000 ? new Set(master.list.map(m => `${m.exchange}:${m.symbol}`)) : null;
  let unknown = 0;
  for (const t of out.themes) for (const r of t.rows) { r.known = !listed || bySym.get(r.symbol)?.price > 0 || listed.has(`${r.exchange}:${r.symbol}`); if (!r.known) unknown++; }
  return { ...out, unknown, icons: THEME_ICONS, fetching: missing.filter(s => !listed || listed.has(`${s.exchange}:${s.symbol}`)).length, marketOpen: marketIsOpen() };
}
async function checkThemeAlerts() {
  const raw = await readJson(themePlanFile(), null); if (!raw?.themes?.length || raw.alerts === false) return;
  const v = await themesView(), { next, fresh } = diffThemeAlerts(raw.state || {}, v);
  if (fresh.length) await fireEvents(fresh);
  if (JSON.stringify(next) !== JSON.stringify(raw.state || {})) await withUserLock(async () => { const cur = await readJson(themePlanFile(), {}); await writeJson(themePlanFile(), { ...cur, state: next }); });
}
setInterval(() => { if (marketIsOpen()) forEachUser(() => checkThemeAlerts()).catch(() => {}); }, 10 * 60e3).unref();
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => forEachUser(() => checkThemeAlerts()).catch(() => {}), 90e3).unref();
// ---- Mutual fund review (mfreview.mjs): Build / Keep / Hold / Exit per fund, bulk-buy zones, funds to review ----
// NAV history per scheme from mfapi.in (public data, shared cache in DATA_DIR/mf-nav, refreshed daily in the background;
// a page never waits for it). Your funds, values and review state stay in your own files.
const MFAPI_BASE = () => (process.env.MFAPI_BASE || "https://api.mfapi.in").replace(/\/+$/, "");
const mfNavFile = code => path.join(DATA_DIR, "mf-nav", `${code}.json`);
const mfNavTried = new Map(), mfNavQueue = new Set(); let mfNavRunning = false;
function queueMfNav(codes) {
  for (const c of codes) if (c && !(Date.now() - (mfNavTried.get(c) || 0) < 2 * 3600e3)) mfNavQueue.add(c);
  if (mfNavRunning || !mfNavQueue.size) return; mfNavRunning = true;
  (async () => {
    while (mfNavQueue.size) {
      const code = mfNavQueue.values().next().value; mfNavQueue.delete(code); mfNavTried.set(code, Date.now());
      try {
        const r = await fetch(`${MFAPI_BASE()}/mf/${code}`, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "Mozilla/5.0" } });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const p = parseMfapi(await r.json()); if (!p.navs.length) throw new Error("no NAVs");
        const since = shiftDay(istDay(), -Math.round(365.25 * 6)); // 6 years is enough for 5-year returns
        await writeJson(mfNavFile(code), { at: Date.now(), name: p.name, house: p.house, category: p.category, navs: p.navs.filter(x => x.d >= since).map(x => [x.d, x.v]) });
      } catch (e) { console.warn(`[mf-nav] ${code}: ${e.message}`); }
      await new Promise(r => setTimeout(r, 300));
    }
  })().finally(() => { mfNavRunning = false; });
}
async function mfNavStats(code) {
  if (!code) return { pending: false };
  const c = await readJson(mfNavFile(code), null);
  if (!c || Date.now() - c.at > 20 * 3600e3) queueMfNav([code]);
  if (!c) return { pending: Date.now() - (mfNavTried.get(code) || 0) < 2 * 3600e3 || mfNavQueue.has(code) || mfNavRunning };
  return { stats: seriesStats(c.navs.map(([d, v]) => ({ d, v }))), category: c.category, house: c.house };
}
const mfReviewFile = () => userFile("mf-review.json");
async function mfReview() {
  const [held, xrFile, { rows }, hv, amfi, st] = await Promise.all([syncedMutualFunds().catch(() => []), readJson(U.fundsFile, { funds: [] }), computeRows(), kiteHoldingsView().catch(() => ({ holdings: [] })), amfiNav(), readJson(mfReviewFile(), {})]);
  // one row per scheme (the same fund in two accounts or folios is one decision)
  const groups = new Map();
  for (const f of held) {
    const k = f.isin || `name:${normName(f.name)}`, g = groups.get(k) || { key: k, name: f.name, isin: f.isin || null, value: 0, invested: 0, fundId: f.fundId || null, xrayName: f.xrayName || null, hasCost: true };
    g.value += f.value > 0 ? f.value : 0; if (Number.isFinite(f.invested)) g.invested += f.invested; else g.hasCost = false; g.fundId ||= f.fundId || null; g.xrayName ||= f.xrayName || null; groups.set(k, g);
  }
  const today = istDay(), firstSeen = { ...(st.firstSeen || {}) }; let seenChanged = false;
  const funds = [...groups.values()].map(g => { if (!firstSeen[g.key]) { firstSeen[g.key] = Object.keys(st.firstSeen || {}).length ? today : "2000-01-01"; seenChanged = true; } return { ...g, invested: g.hasCost ? g.invested : null, firstSeen: firstSeen[g.key] }; });
  if (seenChanged) await withUserLock(async () => { const cur = await readJson(mfReviewFile(), {}); await writeJson(mfReviewFile(), { ...cur, firstSeen: { ...firstSeen, ...(cur.firstSeen || {}) } }); });
  const codeOf = f => (f.isin && amfi[f.isin]?.[2]) || null;
  const nav = new Map(); for (const f of funds) nav.set(f.key, await mfNavStats(codeOf(f)));
  const bench = new Map(), BK = ["NIFTY50", "NIFTY500", "MIDCAP150", "SMALLCAP250"], bb = await Promise.all(BK.map(k => indexBars(k).catch(() => [])));
  BK.forEach((k, i) => { const x = seriesStats(barsToSeries(bb[i])); if (x && !x.young) bench.set(k, x); });
  const xById = new Map(xrFile.funds.map(f => [f.id, f])), bySym = Object.fromEntries(rows.map(r => [String(r.symbol).toUpperCase(), r]));
  const mine = new Map(hv.holdings.map(h => [h.symbol, h.weightPct || 0])), summary = new Map(), directPct = new Map(), xray = new Map();
  for (const f of funds) if (f.fundId && xById.has(f.fundId)) {
    const x = xById.get(f.fundId), tot = x.holdings.reduce((a, h) => a + (h.weight > 0 ? h.weight : 0), 0);
    xray.set(f.fundId, { asOf: x.asOf, updatedAt: x.updatedAt, churn: x.churn || null, count: x.holdings.length });
    summary.set(f.fundId, fundSummary(x.holdings, bySym, mine));
    directPct.set(f.fundId, tot > 0 ? Math.round(x.holdings.filter(h => h.symbol && mine.has(h.symbol)).reduce((a, h) => a + h.weight, 0) / tot * 1000) / 10 : 0);
  }
  const ovMemo = new Map(), overlap = (a, b) => { const k = [a, b].sort().join("|"); if (!ovMemo.has(k)) { const A = xById.get(a), B = xById.get(b); ovMemo.set(k, A && B ? fundOverlap(A.holdings, B.holdings).overlapPct : null); } return ovMemo.get(k); };
  const out = reviewFunds({ funds, nav, bench, xray, summary, overlap, directPct, today });
  // ideas: funds in the shared X-ray library you don't hold, least like what you hold (value-weighted mix of your funds)
  const heldIds = new Set(funds.map(f => f.fundId).filter(Boolean)), mixW = new Map(); let mixT = 0;
  for (const f of funds) { const x = f.fundId && xById.get(f.fundId); if (!x || !(f.value > 0)) continue; const t = x.holdings.reduce((a, h) => a + (h.weight > 0 ? h.weight : 0), 0) || 1; for (const h of x.holdings) if (h.weight > 0) { const k = h.symbol || h.isin || h.name; const cur = mixW.get(k) || { ...h, weight: 0 }; cur.weight += f.value * h.weight / t; mixW.set(k, cur); } mixT += f.value; }
  const mix = [...mixW.values()].map(h => ({ ...h, weight: h.weight / (mixT || 1) * 100 }));
  const ideaStats = new Map();
  for (const x of xrFile.funds.filter(f => !heldIds.has(f.id)).slice(0, 30)) { const code = x.source?.code || (x.source?.isin && amfi[x.source.isin]?.[2]) || null; const s = await mfNavStats(code); if (s.stats) ideaStats.set(x.id, { ...s.stats, category: s.category }); }
  const ideas = mix.length ? fundIdeas({ library: xrFile.funds, heldIds, overlapWithMine: id => fundOverlap(mix, xById.get(id).holdings).overlapPct, stats: ideaStats }) : [];
  for (const r of out.rows) { delete r.summary?.mix?.unvalued; r.benchStats = r.benchStats ? { ret1y: r.benchStats.ret1y, ret3y: r.benchStats.ret3y, ret5y: r.benchStats.ret5y } : null; }
  return { ...out, ideas, navPending: out.rows.filter(r => r.navPending).length, noCode: funds.filter(f => !codeOf(f)).length, alerts: st.alerts !== false, at: new Date().toISOString() };
}
async function checkFundAlerts() {
  const st = await readJson(mfReviewFile(), {}); if (st.alerts === false) return;
  if (!(await syncedMutualFunds().catch(() => [])).length) return;
  const v = await mfReview(), { next, fresh } = diffFundAlerts(st.state || {}, v);
  if (fresh.length) await fireEvents(fresh);
  if (JSON.stringify(next) !== JSON.stringify(st.state || {})) await withUserLock(async () => { const cur = await readJson(mfReviewFile(), {}); await writeJson(mfReviewFile(), { ...cur, state: next }); });
}
setInterval(() => forEachUser(() => checkFundAlerts()).catch(() => {}), 3 * 3600e3).unref();
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => forEachUser(() => checkFundAlerts()).catch(() => {}), 120e3).unref();
// ---- Bucket strategy (buckets.mjs) and monthly expenses (expenses.mjs): private to each login (userFile only) ----
const bucketsFile = () => userFile("buckets.json"), expensesFile = () => userFile("expenses.json");
async function expenseStore() { const st = await readJson(expensesFile(), {}); return { months: st.months || {}, modes: Array.isArray(st.modes) && st.modes.length ? st.modes : DEFAULT_MODES, learned: st.learned || {}, budgets: st.budgets || {}, template: st.template || null, people: Array.isArray(st.people) ? st.people : null }; }
// Invest plan (investplan.mjs): this month's income minus your average spending, split across your investment lines
async function investSplit(st, m) {
  const raw = await readJson(expensesFile(), {}), plan = raw.investPlan || DEFAULT_INVEST_PLAN, sp = await spendAverage().catch(() => null);
  const income = (m.income || []).reduce((a, x) => a + (x.amount || 0), 0), current = (m.plan || []).filter(p => p.type === "invest").map(p => ({ name: p.name, amount: p.amount || 0 }));
  const record = { ...(m.invested || {}) }; for (const p of (m.plan || []).filter(x => x.type === "invest" && x.done)) { const k = investKey(p.name); if (!record[k]) record[k] = { done: true }; } // ticked in the Budget
  return { ...buildSplit({ income, spend: sp?.avgMonthly ?? 0, current, plan, spendMonths: sp?.months || 0, record }), custom: !!raw.investPlan, plan };
}
async function spendAverage() { // last 6 months with a log, for sizing the safety bucket
  const st = await expenseStore(), ks = Object.keys(st.months).filter(k => (st.months[k].entries || []).length || (st.months[k].plan || []).length).sort().slice(-6);
  if (!ks.length) return null;
  const tot = ks.reduce((a, k) => { const s = monthSummary(st.months[k], { budgets: st.budgets }); return a + (s.plannedTotal - s.planned.invest || s.spent); }, 0);
  return { avgMonthly: Math.round(tot / ks.length), months: ks.length };
}
async function bucketsPage() {
  const [nw, raw, spend, held] = await Promise.all([networthView(), readJson(bucketsFile(), {}), spendAverage().catch(() => null), syncedMutualFunds().catch(() => [])]);
  const plan = sanitizeBucketPlan(raw, raw), amfi = await amfiNav();
  // a fund's category (from its NAV history file when there is one) helps place it: liquid / arbitrage → safety, hybrid / flexi → short term
  const catOf = new Map();
  for (const f of held) { const code = f.isin && amfi[f.isin]?.[2]; if (code) { const c = await readJson(mfNavFile(code), null); if (c?.category) catOf.set(`mf:${f.key}`, c.category); else queueMfNav([code]); } }
  const lines = (nw.lines || []).map(l => ({ ...l, fundCategory: catOf.get(l.id) || null }));
  const view = bucketView(lines, plan, { spend, liabilities: nw.totals?.liabilities || 0 });
  const growth = await bucketGrowth(view, plan).catch(e => ({ error: e.message }));
  return { ...view, goalsList: plan.goals, spend, net: nw.totals?.net ?? null, BUCKETS, growth, path: growth.error ? null : await pathView(growth).catch(e => ({ error: e.message })) };
}
// Path to ₹100 Cr (wealthpath.mjs): the bucket growth lines run forward until ₹10 Cr / ₹100 Cr; settings per login
const pathFile = () => userFile("wealth-path.json");
async function pathView(growth) {
  const [p, nwSt] = await Promise.all([readJson(pathFile(), {}), readJson(networthFile(), {})]);
  const hist = Array.isArray(nwSt.history) ? nwSt.history.slice(-400) : [];
  const lines = growth.lines.map(l => ({ id: l.id, name: l.name, category: l.category, bucket: l.bucket, value: l.now, monthly: l.monthly, rate: l.rate }));
  return { settings: sanitizePath({}, p), ...wealthPath(lines, { stepUp: growth.stepUp, inflation: growth.inflation, today: istDay(), age: growth.age, path: sanitizePath({}, p), actualGrowth: nwActualGrowth(hist) }) };
}
// "Till you retire": each bucket line grown with its monthly contribution and expected return (bucketgrowth.mjs)
async function bucketGrowth(view, plan) {
  const [st, fire] = await Promise.all([expenseStore(), readJson(fireFile(), {})]);
  const month = Object.keys(st.months).filter(k => (st.months[k].plan || []).some(p => p.type === "invest" && p.amount > 0)).sort().pop() || null;
  const planLines = month ? st.months[month].plan.filter(p => p.type === "invest" && p.amount > 0).map(p => ({ name: p.name, amount: p.amount })) : [];
  const rows = view.buckets.flatMap(b => b.lines.map(l => ({ ...l, bucket: b.id })));
  const matched = matchContributions(rows, planLines);
  const age = fire.age ?? null, retireAge = fire.retireAge ?? null, years = age !== null && retireAge > age ? retireAge - age : null;
  const lines = rows.map(l => ({ id: l.id, name: l.name, category: l.category, bucket: l.bucket, value: l.value, fundCategory: l.fundCategory,
    monthly: plan.contrib?.[l.id] ?? l.recurring?.monthly ?? matched.byLine[l.id] ?? 0, monthlySrc: plan.contrib?.[l.id] !== undefined ? "you" : l.recurring?.monthly ? "networth" : matched.byLine[l.id] ? "expenses" : "none",
    rate: plan.rate?.[l.id] ?? growthRate(l), rateSrc: plan.rate?.[l.id] !== undefined ? "you" : "typical" }));
  const stepUp = plan.stepUp ?? 0, inflation = fire.inflation ?? 6, pr = projectLines(lines, { years: years ?? 25, stepUp, inflation });
  const src = new Map(lines.map(l => [l.id, l]));
  pr.lines = pr.lines.map(r => ({ ...r, monthlySrc: src.get(r.id).monthlySrc, rateSrc: src.get(r.id).rateSrc }));
  return { ...pr, age, retireAge, assumedYears: years === null, stepUp, inflation, fromMonth: month, matched: matched.notes };
}
// ---- FIRE planner (fire.mjs): from your own expenses and net worth; private to each login, never sent to Ask AI ----
const fireFile = () => userFile("fire.json");
const PF_LINE = /\b(ppf|epf|vpf|nps|pf|provident)\b/i;
async function fireTracked() { // averages over the last 6 months that have a plan or a log
  const st = await expenseStore(), ks = Object.keys(st.months).filter(k => (st.months[k].entries || []).length || (st.months[k].plan || []).length).sort().slice(-6);
  if (!ks.length) return { months: 0 };
  let income = 0, invest = 0, pf = 0, spend = 0; const wants = new Map(); let logged = 0;
  for (const k of ks) {
    const m = st.months[k], s = monthSummary(m, { budgets: st.budgets });
    income += s.income; spend += s.plannedTotal - s.planned.invest || s.spent;
    for (const l of m.plan || []) if (l.type === "invest" && l.amount > 0) { if (PF_LINE.test(l.name)) pf += l.amount; else invest += l.amount; }
    if ((m.entries || []).length) { logged++; for (const c of s.byCategory) if (c.kind === "want" && c.key !== "Other") wants.set(c.key, (wants.get(c.key) || 0) + c.amount); }
  }
  const n = ks.length, avg = v => Math.round(v / n);
  return { months: n, income: avg(income), invest: avg(invest), pfMonthly: avg(pf), spend: avg(spend), wants: logged ? [...wants].map(([key, v]) => ({ key, amount: Math.round(v / logged) })).sort((a, z) => z.amount - a.amount) : [] };
}
async function firePage() {
  const [bk, tracked, plan] = await Promise.all([bucketsPage(), fireTracked().catch(() => ({ months: 0 })), readJson(fireFile(), {})]);
  const start = { safety: 0, pf: 0, other: 0, equity: 0 };
  for (const b of bk.buckets) for (const l of b.lines) { if (["epf", "ppf", "nps"].includes(l.category)) start.pf += l.value; else if (b.id === "safety") start.safety += l.value; else if (b.id === "long") start.equity += l.value; else start.other += l.value; }
  return { ...firePlan({ plan, tracked, start, liabilities: bk.liabilities || 0 }), saved: plan, at: new Date().toISOString() };
}
// ---- Decide now (decide.mjs): one call per stock across holdings, favourites and theme stocks, plus a Top 5 ----
async function decideView({ amount = null } = {}) {
  const [{ rows }, hv, fav, themesRaw, scan, review] = await Promise.all([computeRows(), kiteHoldingsView(), readJson(favFile(), { symbols: [] }), readJson(themePlanFile(), null), readJson(swingScanFile, { snaps: {} }),
    holdingsReview().catch(() => null)]);
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r])), snaps = scan.snaps || {};
  const list = new Map(), addSym = (sym, name, src) => { sym = String(sym || "").toUpperCase(); if (!sym) return; const x = list.get(sym) || { symbol: sym, name: name || null, sources: [] }; if (!x.sources.includes(src)) x.sources.push(src); if (!x.name && name) x.name = name; list.set(sym, x); };
  for (const h of hv.holdings) addSym(h.symbol, h.company, "Holding");
  for (const sym of fav.symbols || []) addSym(sym, null, "Favourite");
  for (const t of themesRaw?.themes || []) for (const x of t.symbols || []) addSym(typeof x === "string" ? x : x.symbol, typeof x === "string" ? null : x.name, `Theme: ${t.name}`);
  const held = new Map(hv.holdings.map(h => [h.symbol, h])), tot = hv.holdings.reduce((a, h) => a + (h.value || 0), 0);
  const reviewOf = new Map((review?.rows || []).map(r => [r.symbol, r]));
  const ideaItems = [...list.values()].map(x => { const r = bySym.get(x.symbol), v = r?.verdict; return { symbol: x.symbol, name: x.name || r?.company || x.symbol, snap: snaps[x.symbol]?.s || null, verdict: v ? { key: v.key, label: v.label, inZone: v.inZone, fairBase: r.fairValue?.base ?? null, fairBull: r.fairValue?.bull ?? null } : null }; });
  const ideas = new Map(rankIdeas(ideaItems, { limit: 500 }).map(i => [i.symbol, i]));
  const items = [...list.values()].map(x => { const h = held.get(x.symbol); return { ...x, row: bySym.get(x.symbol) || null, snap: snaps[x.symbol]?.s || null,
    held: h ? { value: Math.round(h.value || 0), weightPct: tot > 0 ? Math.round(h.value / tot * 1000) / 10 : null, pnlPct: h.invested > 0 && h.value > 0 ? Math.round((h.value / h.invested - 1) * 1000) / 10 : null } : null,
    review: reviewOf.get(x.symbol) ? { verdict: reviewOf.get(x.symbol).verdict, reasons: reviewOf.get(x.symbol).reasons } : null, swing: ideas.get(x.symbol) || null }; });
  // the last few sessions for each stock and for Nifty (saved closes + today's live price): sharp moves change the advice
  const today = istDay(), closesOf = async (sym, ex = "NSE") => { const b = (await eodBars(sym).catch(() => [])).slice(-8), c = b.map(x => x.c), q = quoteCache.get(`${ex}:${sym}`), lastDay = b.length ? new Date(b.at(-1).t * 1000 + 19800e3).toISOString().slice(0, 10) : null; if (q?.price > 0 && Date.now() - (q.at || 0) < 6 * 3600e3 && lastDay && lastDay < today) c.push(q.price); return c; };
  const moves = new Map(await Promise.all(items.map(async it => [it.symbol, moveOf(await closesOf(it.symbol))])));
  for (const it of items) it.move = moves.get(it.symbol) || null;
  const market = { ...marketMood(scan.nifty?.bars || []), move: moveOf(await closesOf("NIFTYBEES")) };
  const out = nowCall(items, { market, cash: amount });
  out.playbook = playbook(out.rows, market);
  return { ...out, scanAt: scan.lastRun || null, noScan: !Object.keys(snaps).length, at: new Date().toISOString() };
}
// ---- Opportunity fund (oppfund.mjs): money kept for market falls, put to work in steps as Nifty falls from its high ----
const oppFile = () => userFile("opportunity.json");
// ---- Dividends received, month by month (divledger.mjs): recorded as they arrive or pasted from your own sheet ----
const divLedgerFile = () => userFile("dividend-ledger.json");
// Dividends your holdings earn are added on their own (shares held on the ex-date × dividend per share, from NSE's
// announcements and the dividend history), from the "auto from" date; you confirm, change or hide each one.
async function divLedgerPage(year = null) {
  const today = istDay(), { st, autos, match, holdings } = await divLedgerData(true);
  const v = ledgerView([...(st.entries || []), ...autos], { year, today, shares: name => match(name)?.qty ?? null });
  // this financial year's dividends for income tax (the Tax view uses the same numbers)
  const fyNow = fyOf(today), fyd = fyDividends([...(st.entries || []), ...autos], { fy: fyNow }), hold = await readJson(taxHoldersFile(), { holders: {} });
  const slab = Number.isFinite(hold.slabRate) ? hold.slabRate : 0.3;
  return { ...v, auto: { ...st.auto, found: autos.length, holdings: holdings.length }, holdingNames: holdings.map(h => ({ symbol: h.symbol, name: h.name, qty: h.qty })).sort((a, b) => a.symbol.localeCompare(b.symbol)),
    tax: { fy: fyd.fy, gross: fyd.gross, credited: fyd.credited, estimated: fyd.estimated, tds: fyd.tds, slabRate: slab, tax: Math.round(fyd.gross * slab), due: Math.round(fyd.gross * slab - fyd.tds), tdsLimit: fyd.tdsLimit, count: fyd.count } };
}
// the ledger's entries plus dividends your holdings earned that aren't recorded yet (auto-added); init: switch auto-add
// on the first time (only the Received tab does that, not the Tax view)
async function divLedgerData(init = false) {
  const today = istDay();
  let st = await readJson(divLedgerFile(), { entries: [] });
  if (!st.auto && init) { st = await withUserLock(async () => { const cur = await readJson(divLedgerFile(), { entries: [] }); if (!cur.auto) { cur.auto = { on: true, from: `${today.slice(0, 7)}-01` }; await writeJson(divLedgerFile(), cur); } return cur; }); }
  const [holdings, tb, accounts] = await Promise.all([holdingsOf("all"), readJson(taxFile(), { trades: [] }), accountsList()]);
  const match = holdingMatcher(holdings), entries = st.entries || [];
  // the grid's own names for your holdings, so a credit lands in the row you already have ("Infy", not INFY)
  const rowOf = new Map(); for (const e of entries) { const h = match(e.stock); if (h && !rowOf.has(h.symbol)) rowOf.set(h.symbol, e.stock); }
  let autos = [];
  if (st.auto?.on && holdings.length) {
    const single = accounts.length === 1 ? accounts[0].id : null, syms = new Set(holdings.map(h => h.symbol));
    const trades = (tb.trades || []).filter(x => x.symbol && syms.has(x.symbol)).map(x => ({ ...x, account: x.account || single }));
    const received = dividendsReceived({ trades, holdings, dividends: await allDividends(syms), from: st.auto.from, to: today });
    autos = autoCredits({ received, entries, rowName: sym => rowOf.get(sym) || sym, from: st.auto.from, today, dismissed: st.dismissed || [] });
  }
  return { st, autos, match, holdings };
}
async function sendDivLedgerExport(res, year) {
  const v = await divLedgerPage(year), M = { type: "money", width: 10 };
  const cols = [{ header: "Stock", key: "stock", width: 22 }, ...DIV_MONTHS.map((m, i) => ({ header: m, key: `m${i}`, ...M })), { header: "Total", key: "total", type: "money", width: 12 }, { header: `${v.year - 1}`, key: "lastYear", type: "money", width: 12 }];
  const rows = v.rows.map(r => ({ stock: r.stock, ...Object.fromEntries(r.months.map((x, i) => [`m${i}`, x.amount || null])), total: r.total, lastYear: r.lastYear }));
  const totals = { stock: "Total", ...Object.fromEntries(v.monthTotals.map((x, i) => [`m${i}`, x])), total: v.total, lastYear: v.prevTotal || null };
  const payers = DIV_MONTHS.map((m, i) => ({ month: m, amount: v.monthTotals[i], who: v.payers[i].join(", ") }));
  const buf = buildXlsx([{ name: `Dividends ${v.year}`, columns: cols, rows, totals }, { name: "Who paid when", columns: [{ header: "Month", key: "month", width: 8 }, { header: "Received", key: "amount", type: "money", width: 12 }, { header: "Paid by", key: "who", width: 80 }], rows: payers }]);
  res.writeHead(200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Length": buf.length, "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="dividends-received-${v.year}.xlsx"` });
  return res.end(buf);
}

// ---- Diwali Muhurat picks (muhurat.mjs): bought each Muhurat session, held for 10–20 years, CAGR year by year ----
const muhuratFile = () => userFile("muhurat.json");
const muhuratTried = new Map(); // "NSE:SYM" → when a first quote was tried (never wait twice for the same stock in 6 h)
async function muhuratPage() {
  const [st, stocks, master] = await Promise.all([readJson(muhuratFile(), { picks: [], years: {} }), readWatchlist().catch(() => []), scripMaster()]);
  const wl = new Map(stocks.map(x => [symOf(x), x])), bySym = new Map(master.list.map(m => [m.symbol, m]));
  const eodLast = async sym => { const b = await eodBars(sym); return b.length ? { price: b.at(-1).c, asOf: new Date(b.at(-1).t * 1000).toISOString() } : null; };
  const quote = sym => { const k = `NSE:${sym}`, l = livePriceCache.get(k), q = quoteCache.get(k), w = wl.get(sym);
    if (l?.price > 0) return { price: l.price, asOf: new Date(l.at || Date.now()).toISOString() }; if (q?.price > 0) return { price: q.price, asOf: q.asOf || new Date(q.at).toISOString() }; if (w?.price > 0) return { price: w.price, asOf: w.priceAt || w.updatedAt || null }; return null; };
  const syms = [...new Set([...(st.picks || []), ...(st.watch || [])].map(p => p.symbol))];
  // a stock never priced yet: one quick try (≤1.5 s, once per 6 h); the regular price refresh keeps it current after that
  const missing = syms.filter(s => !quote(s) && !(Date.now() - (muhuratTried.get(s) || 0) < 6 * 36e5));
  if (missing.length) { for (const s of missing) muhuratTried.set(s, Date.now()); const got = await fetchQuotesFast(missing.map(symbol => ({ symbol, exchange: "NSE" })), 1500).catch(() => new Map()); for (const [k, q] of got) quoteCache.set(k, { ...q, at: Date.now() }); }
  const prices = new Map(); for (const s of syms) prices.set(s, quote(s) || await eodLast(s));
  const nb = await eodBars("NIFTYBEES"), nNow = quote("NIFTYBEES")?.price ?? (nb.length ? nb.at(-1).c : null);
  const names = new Map(syms.map(s => [s, bySym.get(s)?.name || wl.get(s)?.name || null]));
  const v = muhuratView({ picks: st.picks || [], years: st.years || {}, price: sym => prices.get(sym) || null, niftyNow: nNow, niftyOn: d => closeOn(nb, d), names, today: istDay() });
  // the watchlist: today's price, 52-week range from saved closes, and the main watchlist's valuation where the stock is there
  const ranges = new Map(); for (const w of st.watch || []) { const b = (await eodBars(w.symbol)).slice(-252).map(x => x.c).filter(x => x > 0); if (b.length > 20) ranges.set(w.symbol, { high52: Math.max(...b), low52: Math.min(...b) }); }
  let verdicts = new Map();
  if ((st.watch || []).some(w => wl.has(w.symbol))) { try { const { rows } = await computeRows(); verdicts = new Map(rows.map(r => [String(r.symbol || "").toUpperCase(), r])); } catch { /* valuation optional */ } }
  const today = istDay(), nextDate = Object.values(MUHURAT_DATES).filter(x => x >= today).sort()[0] || null;
  const watch = muhuratWatchView({ watch: st.watch || [], price: sym => prices.get(sym) || null, range: sym => ranges.get(sym) || null, verdict: sym => verdicts.get(sym) || null, names, nextDate, today });
  return { ...v, watch, dates: MUHURAT_DATES, unknown: syms.filter(s => master.list.length > 100 && !bySym.has(s)) };
}
async function oppPage({ withPicks = true } = {}) {
  const [st, scan] = await Promise.all([readJson(oppFile(), {}), readJson(swingScanFile, {})]);
  const q = quoteCache.get("NSE:NIFTYBEES"), live = q?.price > 0 && Date.now() - (q.at || 0) < 20 * 60e3 ? q.price : null;
  let picks = [];
  if (withPicks) { try { const d = await decideView(); picks = d.top.map(sym => d.rows.find(r => r.symbol === sym)).filter(Boolean).map(r => ({ symbol: r.symbol, name: r.name, price: r.price, zoneHigh: r.zoneHigh, action: r.action })); } catch { /* the core fund alone */ } }
  return { ...oppView({ plan: st.plan || {}, state: st, nifty: niftyState(scan.nifty?.bars || [], live), picks, today: istDay() }), scanAt: scan.lastRun || null };
}
async function checkOppAlerts() {
  const st = await readJson(oppFile(), null); if (!st?.plan || st.plan.alerts === false) return;
  const v = await oppPage(), r = oppTick(st, v, { today: istDay() });
  if (r.fresh.length) await fireEvents(r.fresh);
  if (JSON.stringify(r.state.fired) !== JSON.stringify(st.fired || {}) || r.state.cycleStart !== st.cycleStart) await withUserLock(async () => { const cur = await readJson(oppFile(), {}); await writeJson(oppFile(), { ...cur, fired: r.state.fired, cycleStart: r.state.cycleStart }); });
}
setInterval(() => { if (marketIsOpen()) forEachUser(() => checkOppAlerts()).catch(() => {}); }, 10 * 60e3).unref();
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => forEachUser(() => checkOppAlerts()).catch(() => {}), 100e3).unref();
// ---- Holdings clean-up review (cleanup.mjs): Keep / Add / Trim / Exit for every stock you hold, with the reasons ----
// Uses saved data only (the swing scan's daily-bar snapshots, saved NSE closes, the tax page, the fund X-ray): no outside site.
async function holdingsReview() {
  const [view, mf, nwSt, xrFile, scan, tax] = await Promise.all([kiteHoldingsView(), syncedMutualFunds().catch(() => []), readJson(networthFile(), {}), readJson(U.fundsFile, { funds: [] }), readJson(swingScanFile, { snaps: {} }), taxPage("all").catch(() => null)]);
  const tech = new Map();
  for (const h of view.holdings) {
    let s = scan.snaps?.[h.symbol]?.s || null;
    if (!s?.sma200) { const own = await eodBars(h.symbol).catch(() => []); if (own.length >= 200) s = swingSnapshot(own) || s; }
    if (s) tech.set(h.symbol, s);
  }
  const items = (Array.isArray(nwSt.items) ? nwSt.items : []).map(i => withRecurring(i)), xray = new Map((xrFile.funds || []).map(f => [f.id, { name: f.name, holdings: f.holdings }]));
  const funds = [...mf.map(f => ({ key: f.key, name: f.name, value: f.value, fundId: f.fundId })), ...items.filter(i => i.category === "mf").map(i => ({ key: `manual:${i.id}`, name: i.name, value: i.value, fundId: i.fundId }))];
  const lt = lookThrough({ direct: view.holdings.map(h => ({ symbol: h.symbol, name: h.company || h.symbol, value: h.value })), funds, xray });
  const look = new Map(lt.rows.filter(r => r.symbol).map(r => [r.symbol, r]));
  const taxRows = new Map((tax?.rows || []).filter(r => r.kind === "stock" && r.symbol).map(r => [r.symbol, r]));
  let realised = tax?.realised || {};
  // this year's booked gains from your brokers' records (tax P&L reports, trades on file); never the hand-typed journal
  const bt = await brokerTaxNow().catch(() => null);
  if (bt) realised = { stGain: Math.max(0, bt.netSt || 0), stLoss: 0 };
  const out = reviewHoldings({ holdings: view.holdings, tech, look, taxRows, realised, exemptLeft: bt ? bt.exemptLeft : tax?.realised?.exemptLeft ?? undefined, equityTotal: lt.rows.reduce((a, r) => a + r.total, 0) });
  return { ...out, realised: { stGain: Math.round(realised.stGain || 0), stLoss: Math.round(realised.stLoss || 0) }, hasTradebook: !!tax?.tradeCount, fundsLinked: lt.perFund.filter(f => f.linked).length, fundsTotal: lt.perFund.length,
    trendMissing: view.holdings.filter(h => !tech.get(h.symbol)?.sma200).length, accounts: view.accounts.length, at: new Date().toISOString() };
}
// Re-checks every thesis against the latest numbers. First-break dates and status flips are stored, and a flip is
// written to the change history (field "thesis") so it appears in Reports -> Change history.
async function thesisView() {
  const [store, { stocks, fundamentals, rows }, kiteStore] = await Promise.all([readJson(U.thesesFile, {}), computeRows(), readHoldStore()]);
  const rowBySym = new Map(rows.map(r => [String(r.symbol || "").toUpperCase(), r])), bySym = new Map(stocks.map(x => [symOf(x), x]));
  const held = new Set(Object.values(kiteStore.accounts || {}).flatMap(a => (a.holdings || []).map(h => h.symbol)));
  const now = new Date().toISOString(); let dirty = false; const flips = [], out = [];
  for (const [symbol, thesis] of Object.entries(store)) {
    const stock = bySym.get(symbol); if (!stock) continue;
    const ev = evaluateThesis(thesis, { row: rowBySym.get(symbol), f: fundamentals[symbol], s: stock });
    const r = trackBreaks(thesis, ev, now); if (r.changed) dirty = true; if (r.flip) flips.push({ stock, ...r.flip });
    out.push({ symbol, id: stock.id, company: stock.company, held: held.has(symbol), reasons: thesis.reasons, updatedAt: thesis.updatedAt, status: ev.status, broken: ev.broken, ok: ev.ok, nodata: ev.nodata, dataAsOf: fundamentals[symbol]?.asOf || null, conditions: ev.conditions.map(c => ({ ...c, brokenSince: thesis.brokenSince?.[c.id] || null })) });
  }
  if (flips.length) { const h = await readHistory(); for (const f of flips) h.changes.push({ id: f.stock.id, company: f.stock.company, field: "thesis", from: f.from, to: f.to, at: now }); h.changes = h.changes.slice(-MAX_CHANGE_LOG); await writeHistory(h); }
  if (dirty) await writeJson(U.thesesFile, store);
  const rank = { Broken: 0, Unassessed: 1, Intact: 2 };
  out.sort((a, b) => rank[a.status] - rank[b.status] || Number(b.held) - Number(a.held) || a.company.localeCompare(b.company));
  return { rows: out, summary: { total: out.length, broken: out.filter(x => x.status === "Broken").length, intact: out.filter(x => x.status === "Intact").length, unassessed: out.filter(x => x.status === "Unassessed").length, brokenAndHeld: out.filter(x => x.status === "Broken" && x.held).length, withoutThesis: stocks.filter(x => symOf(x) && !store[symOf(x)]).length }, metrics: Object.entries(METRICS).map(([key, m]) => ({ key, label: m.label, unit: m.unit, hint: m.hint || "" })), ops: Object.keys(OPS), presets: PRESETS };
}
function clean(text) { return String(text || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").trim(); }

async function readHistory() { try { return JSON.parse(await fs.readFile(U.historyFile, "utf8")); } catch { return { changes: [], priceSeries: {} }; } }
async function writeHistory(history) { await fs.mkdir(path.dirname(U.historyFile), { recursive: true }); await fs.writeFile(U.historyFile, JSON.stringify(history, null, 2)); }
// One Zerodha login: stocks (get_holdings) and mutual funds (get_mf_holdings, Coin) stored together, keyed by Kite user id.
// Zerodha's OAuth page sends the browser back to /api/kite/callback?code=&state=. The slot that started the login owns
// the state. Runs for the signed-in user; when the sign-in was done in a private window (the way to connect a second
// Zerodha account, since Zerodha reuses the account the browser is already logged in to) there is no app session, and
// the owner is found by the state among all accounts: the state is random, single-use and expires in 15 minutes.
async function kiteOAuthCallback(url) {
  const code = url.searchParams.get("code"), state = url.searchParams.get("state"), err = url.searchParams.get("error_description") || url.searchParams.get("error");
  if (err) return { ok: false, msg: `Zerodha said: ${err}` };
  let owner = null, label = null; if (code && state) for (const sl of await kiteSlotList()) { const c = await kiteFor(sl.id); if (await c.ownsState(state)) { owner = c; label = sl.label; break; } }
  if (!owner) return { ok: false, stale: true, msg: "This login link is stale or was not started from this app. Press Log in again." };
  try { await owner.finishOAuth({ code, state }); return { ok: true, msg: `Zerodha is connected for "${label}". Go back to the app and press Sync holdings on that card.` }; }
  catch (e) { return { ok: false, msg: e.message }; }
}
const kiteCallbackPage = ({ ok, msg }) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ok ? "Connected" : "Login failed"}</title><body style="font:15px system-ui;margin:40px;max-width:560px"><h2>${ok ? "✓ Connected" : "Login did not finish"}</h2><p>${msg.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</p><p>You can close this tab and return to the Integrations tab.</p></body>`;
// Who a Zerodha slot is. The hosted server's grouped tools may not name the user: then the account already synced on
// this slot is reused (so holdings are replaced, never doubled), and a first sync is named after the slot.
async function kiteIdentity(kc, slotId, { guess = true } = {}) {
  const p = await kc.profile(); if (p?.userId) return p;
  const store = await readJson(U.kiteHoldingsFile, { accounts: {} });
  const prev = Object.entries(store.accounts || {}).find(([, a]) => brokerOf(a) === "zerodha" && !isImportedAcct(a) && (a.slot || "main") === slotId);
  if (prev) return { userId: prev[0], name: prev[1].name || null, assumed: true };
  return guess ? { userId: `ZERODHA-${slotId === "main" ? "1" : slotId}`.toUpperCase(), name: null, assumed: true } : null;
}
async function syncKiteSlot(kc, slotId, slotLabel, label) {
  const profile = await kiteIdentity(kc, slotId);
  const holdings = await kc.holdings();
  // Zerodha's sign-in page reuses the account the browser is logged in to, so two cards can end up on one login. Checked
  // against what the other cards are signed in to right now (not against older synced data, which may be stale).
  const finger = hs => (hs || []).map(h => `${h.symbol}:${h.qty}:${h.avgPrice}`).sort().join("|"), mine = finger(holdings);
  for (const sl of await kiteSlotList()) {
    if (sl.id === slotId) continue;
    const oc = await kiteFor(sl.id); if (!oc.config.enabled || !(await oc.hasSession())) continue;
    let same = false;
    try { const op = await oc.profile(); same = op?.userId && !profile.assumed ? op.userId === profile.userId : holdings.length > 0 && finger(await oc.holdings()) === mine; }
    catch { continue; } // that card is not logged in or cannot be reached: it is not on this login
    if (same) throw Object.assign(new Error(`This card and "${sl.label}" are signed in to the same Zerodha account, so nothing was synced. Pick the card that should hold the other account, press Disconnect on it, press Log in there, and open the sign-in link in a private (incognito) window (or log out of Kite in this browser first). Then sync both cards.`), { sameAccount: true });
  }
  let mf = null, mfError = null;
  try { mf = await kc.mfHoldings(); } catch (e) { if (e.loginRequired) throw e; mfError = String(e.message || e).slice(0, 200); }
  const store = await readJson(U.kiteHoldingsFile, { accounts: {} }); store.accounts ||= {};
  // an older copy of these same holdings saved under another card (synced while that card was on this login) is dropped
  if (mine) for (const [id, a] of Object.entries(store.accounts)) if (id !== profile.userId && brokerOf(a) === "zerodha" && !isImportedAcct(a) && (a.slot || "main") !== slotId && finger(a.holdings) === mine) delete store.accounts[id];
  const prev = store.accounts[profile.userId] || {};
  store.accounts[profile.userId] = { ...prev, broker: "zerodha", slot: slotId, clientId: profile.userId, label: String(label || "").trim().slice(0, 60) || prev.label || (slotId !== "main" ? slotLabel : null) || profile.name || profile.userId, name: profile.name, syncedAt: new Date().toISOString(), holdings,
    ...(mf ? { mf, mfSyncedAt: new Date().toISOString(), mfError: null } : { mfError }) };
  await writeJson(U.kiteHoldingsFile, store);
  console.log(`[kite] Synced ${holdings.length} holding(s)${mf ? ` and ${mf.length} mutual fund(s)` : ` (mutual funds: ${mfError})`} for ${profile.userId}.`);
  return { profile, holdings, mf: mf || prev.mf || [], mfError };
}

// ---- Backup / restore: one JSON file with every file in your private folder ----
const BACKUP_SECRET_FILES = /^(kite-session(-[\w-]+)?|kite-oauth(-[\w-]+)?|broker-sessions|broker-credentials|broker-mcp|stockscans|notify|ai-keys?|login-2fa|cas-mail|secrets-key)\.json$/;
const BACKUP_NAME_RE = /^[a-z0-9][\w-]{0,60}\.json$/i;
async function makeBackup(includeSecrets) {
  const dir = userDir(), files = {};
  for (const name of (await fs.readdir(dir).catch(() => [])).sort()) {
    if (!BACKUP_NAME_RE.test(name) || (!includeSecrets && BACKUP_SECRET_FILES.test(name))) continue;
    try { files[name] = JSON.parse(await fs.readFile(path.join(dir, name), "utf8")); } catch { /* skip unreadable */ }
  }
  const u = currentUser();
  return { app: "equity-watchlist", kind: "account-backup", version: 1, createdAt: new Date().toISOString(), account: u.username, includesBrokerLogins: !!includeSecrets, files };
}
async function restoreBackup(b, { replace = false } = {}) {
  if (b?.app !== "equity-watchlist" || b.kind !== "account-backup" || typeof b.files !== "object" || !b.files) throw new Error("That is not a backup file from this app.");
  const names = Object.keys(b.files);
  if (!names.length) throw new Error("The backup is empty.");
  if (names.some(n => !BACKUP_NAME_RE.test(n))) throw new Error("The backup contains unexpected file names; nothing was restored.");
  const dir = userDir(); await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  // Keep a copy of what is here now, so a restore can be undone by restoring this file.
  const safety = await makeBackup(true); await fs.writeFile(path.join(dir, ".before-restore.json"), JSON.stringify(safety), { mode: 0o600 });
  if (replace) for (const name of await fs.readdir(dir)) if (BACKUP_NAME_RE.test(name) && !names.includes(name) && !BACKUP_SECRET_FILES.test(name)) await fs.rm(path.join(dir, name), { force: true });
  for (const name of names) { await fs.writeFile(path.join(dir, name), JSON.stringify(b.files[name], null, 2), { mode: BACKUP_SECRET_FILES.test(name) ? 0o600 : 0o644 }); }
  await absorbUserXray().catch(e => console.error(`[x-ray] restore: ${e.message}`)); // an older backup may carry its own X-ray funds
  for (const s of [brokersU, kiteMain, brokerMcpU]) s.drop(currentUser().id);
  for (const k of [...kiteClients.keys()]) if (k.startsWith(`${currentUser().id}:`)) kiteClients.delete(k);
  return names;
}

// ---- Automatic daily backups (02:30 IST): every account, kept BACKUP_KEEP_DAYS days, optional S3 copy, read back and checked ----
const backupState = { running: false, last: null };
const backupDir = () => backupConfig().dir || path.join(DATA_DIR, "backups");
async function runBackups() {
  if (backupState.running) return backupState.last; backupState.running = true;
  const cfg = backupConfig(), day = istDay(), report = { day, at: new Date().toISOString(), accounts: [], errors: [], s3: cfg.s3 ? `s3://${cfg.s3.bucket}/${cfg.s3.prefix}` : null, dir: backupDir() };
  try {
    await forEachUser(async () => {
      const u = currentUser(), b = await makeBackup(cfg.includeSecrets), n = Object.keys(b.files).length, buf = gz(b), name = u.username.replace(/[^\w.-]/g, "_");
      try {
        const f = await writeLocal(backupDir(), day, name, buf); verifyBackup(await readLocal(backupDir(), day, name), n); // read back and check
        const row = { account: u.username, files: n, bytes: buf.length, file: f, checked: true };
        if (cfg.s3) { try { row.s3 = await s3Put(cfg.s3, `${day}/${name}.json.gz`, buf); } catch (e) { row.s3Error = e.message; report.errors.push(`${u.username} S3: ${e.message}`); } }
        report.accounts.push(row);
      } catch (e) { report.errors.push(`${u.username}: ${e.message}`); }
    });
    report.pruned = await pruneLocal(backupDir(), cfg.keepDays, day);
    console.log(`[backup] ${report.accounts.length} account(s) backed up${cfg.s3 ? " (+S3)" : ""}${report.errors.length ? `; problems: ${report.errors.join("; ")}` : ""}`);
  } catch (e) { report.errors.push(e.message); }
  finally { backupState.running = false; backupState.last = report; await writeJson(path.join(DATA_DIR, "backup-status.json"), report).catch(() => {}); }
  return report;
}
let lastBackupDay = null;
setInterval(() => { const n = new Date(Date.now() + 5.5 * 3600e3), m = n.getUTCHours() * 60 + n.getUTCMinutes(), day = n.toISOString().slice(0, 10); if (process.env.BACKUP !== "0" && m >= 150 && m <= 240 && lastBackupDay !== day) { lastBackupDay = day; runBackups().catch(() => {}); } }, 10 * 60e3).unref();

// ---- Freshness: tell the user when numbers are old or a broker login has lapsed ----
const kiteStatusCache = new Map();
const weekdaysSince = (iso, now = new Date()) => { if (!iso) return Infinity; let d = new Date(`${istDay(new Date(iso))}T00:00:00Z`), n = 0; const end = istDay(now); while (true) { d = new Date(d.getTime() + 864e5); const day = d.toISOString().slice(0, 10); if (day > end) break; const wd = d.getUTCDay(); if (wd !== 0 && wd !== 6) n++; } return n; };
const ageText = iso => { const h = (Date.now() - new Date(iso).getTime()) / 36e5; return h < 1 ? "less than an hour ago" : h < 24 ? `${Math.round(h)} h ago` : `${Math.round(h / 24)} day${Math.round(h / 24) === 1 ? "" : "s"} ago`; };
async function freshnessView() {
  const warnings = [], uid = currentUser().id;
  // Security: sign-ins from a device not seen before (last 7 days) and bursts of wrong passwords (last 24 h).
  const act = auth.activity(currentUser(), currentSessionKey()), cur = act.sessions.find(x => x.current);
  const ok = act.events.filter(e => e.kind === "signed in" || e.kind === "account created");
  const fresh = ok.filter((e, i) => Date.now() - e.at < 7 * 864e5 && !ok.slice(i + 1).some(o => o.device === e.device) && !(cur && cur.device === e.device && Math.abs(cur.signedInAt - e.at) < 5000));
  if (fresh.length && ok.length > fresh.length) warnings.push({ id: `newdev:${fresh[0].at}`, level: "bad", text: `New sign-in to your account from ${fresh[0].device}${fresh[0].place ? ` in ${fresh[0].place}` : fresh[0].ip ? ` (${fresh[0].ip})` : ""} on ${new Date(fresh[0].at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}. If this was not you, sign out other devices and change your password.`, action: { label: "Review sign-ins", account: "activity" } });
  const bad = act.events.filter(e => e.kind === "wrong password" && Date.now() - e.at < 864e5);
  if (bad.length >= 3) warnings.push({ id: `badpw:${bad[0].at}`, level: "warn", text: `${bad.length} wrong-password attempts on your account in the last 24 hours (latest from ${bad[0].device}${bad[0].ip ? `, ${bad[0].ip}` : ""}).`, action: { label: "Review sign-ins", account: "activity" } });
  const store = await readHoldStore();
  for (const [id, a] of Object.entries(store.accounts || {})) {
    if (a.hiddenEq && !(a.mf || []).length && !(a.us || []).length) continue; // removed in the app: no sync reminders
    const broker = BROKER_LABELS[a.broker || "zerodha"] || a.broker || "Zerodha";
    if (weekdaysSince(a.syncedAt) >= 2) warnings.push({ id: `sync:${id}`, level: "warn", text: `${broker} · ${a.label || id}: holdings last synced ${a.syncedAt ? ageText(a.syncedAt) : "never"}. Values and P/L on My holdings and Net worth may be out of date.`, action: { label: "Sync now", view: "integrations" } });
    if (a.mfError && (a.broker || "zerodha") === "zerodha") warnings.push({ id: `mf:${id}`, level: "info", text: `Zerodha · ${a.label || id}: mutual funds could not be read on the last sync (${a.mfError}).`, action: { label: "Net worth", view: "networth" } });
  }
  if (kiteDefaults.config.enabled) for (const sl of await kiteSlotList()) {
    const c = await kiteFor(sl.id); if (!(await c.hasSession())) continue;
    const key = `${uid}:${sl.id}`; let hit = kiteStatusCache.get(key);
    if (!hit || Date.now() - hit.at > 10 * 60e3) { let st; try { st = await Promise.race([c.status(), new Promise(r => setTimeout(() => r(null), 8000))]); } catch { st = null; } hit = { at: Date.now(), st }; kiteStatusCache.set(key, hit); }
    if (hit.st?.loginRequired) warnings.push({ id: `kite:${sl.id}`, level: "bad", text: `Zerodha login for ${sl.label} has expired (Kite logins end every morning). Log in again to sync holdings and use live prices.`, action: { label: "Log in to Kite", view: "integrations" } });
  }
  const stocks = await readWatchlist();
  if (stocks.length) {
    // newest of the last full refresh and the newest live price written to the watchlist (the live stream updates prices without a full refresh)
    const meta = await readJson(userFile("meta.json"), {}), newest = Math.max(Date.parse(meta.lastPriceRefresh || "") || 0, ...stocks.map(x => Math.min(Date.parse(x.priceAt || "") || 0, Date.now())));
    const last = newest ? new Date(newest).toISOString() : null;
    if (weekdaysSince(last) >= 2) warnings.push({ id: "prices", level: "warn", text: `Watchlist prices were last refreshed ${last ? ageText(last) : "a while ago"}. Verdicts and buy zones use those prices.`, action: { label: "Refresh prices", refresh: true } });
    const map = await readFundamentals(), stale = stocks.filter(st => { const f = map[symOf(st)]; return f?.asOf && Date.now() - new Date(f.asOf).getTime() > 30 * 864e5; }).length;
    if (stale >= 5) warnings.push({ id: "fund", level: "info", text: `${stale} stocks have fundamentals older than 30 days.`, action: { label: "Valuation table", view: "valuation" } });
  }
  return { warnings, checkedAt: new Date().toISOString() };
}

// ---- Tax view: Zerodha Console tradebook → FIFO lots → long / short term, harvesting ideas ----
const taxFile = () => userFile("tradebook.json");
async function taxHoldings(account = "all") {
  const [view0, store] = await Promise.all([kiteHoldingsView(), readHoldStore()]);
  // one account: its own holdings (each PAN has its own ₹1.25 L exemption), priced like the combined view
  const view = account === "all" ? view0 : { holdings: (store.accounts?.[account]?.holdings || []).map(h => { const v = view0.holdings.find(x => x.symbol === h.symbol); const price = v && v.qty ? v.value / v.qty : h.lastPrice || h.avgPrice; return { ...h, company: v?.company || h.symbol, value: price * h.qty }; }) };
  if (account !== "all") store.accounts = { [account]: store.accounts?.[account] || {} };
  const isinOf = new Map(); for (const a of Object.values(store.accounts || {})) for (const h of a.holdings || []) if (h.isin) isinOf.set(h.symbol, h.isin);
  const out = view.holdings.map(h => ({ key: h.symbol, symbol: h.symbol, isin: isinOf.get(h.symbol) || null, name: h.company || h.symbol, qty: h.qty, price: h.qty ? h.value / h.qty : null, avgPrice: h.avgPrice, kind: "stock" }));
  const mf = new Map();
  for (const a of Object.values(store.accounts || {})) for (const f of a.mf || []) { const m = mf.get(f.isin) || { key: f.isin, symbol: null, isin: f.isin, name: f.name, qty: 0, cost: 0, price: f.nav, kind: "mf" }; m.qty += f.units; m.cost += (f.avgNav || 0) * f.units; mf.set(f.isin, m); }
  for (const m of mf.values()) out.push({ ...m, avgPrice: m.qty ? m.cost / m.qty : null });
  return out;
}
async function taxPage(account = "all") {
  const [st, accounts] = await Promise.all([readJson(taxFile(), { trades: [], imports: [] }), accountsList()]);
  const single = accounts.length === 1 ? accounts[0].id : null;
  const trades = account === "all" ? st.trades : st.trades.filter(x => (x.account || single) === account);
  return { ...taxView({ trades, holdings: await taxHoldings(account), today: istDay() }), imports: st.imports || [], accounts, account, untaggedTrades: st.trades.filter(x => !x.account).length,
    perAccount: account === "all" && accounts.length > 1 ? "Each account holder (PAN) has their own ₹1.25 lakh long-term exemption: pick an account above to see its own harvesting room." : null };
}

// ---- Combined P&L across all brokers (pnl.mjs): per account, per holder (PAN), per month, trade by trade ----
const taxHoldersFile = () => userFile("tax-holders.json");
const taxReportsFile = () => userFile("tax-reports.json");
// A broker's tax P&L report → which of your accounts it belongs to: Zerodha by client id, INDmoney by its account.
async function importTaxReport(rep, filename) {
  const accounts = await accountsList();
  let account = rep.clientId && accounts.find(a => a.id.toUpperCase() === rep.clientId)?.id;
  if (!account && rep.source === "indmoney") account = accounts.find(a => /^indmoney:/i.test(a.id))?.id || "indmoney";
  if (!account && rep.source === "dhan") account = accounts.find(a => /^dhan:/i.test(a.id))?.id || "dhan";
  account ||= rep.clientId || rep.source;
  const entry = { ...rep, id: `tr${Date.now().toString(36)}`, account, file: String(filename || "").slice(0, 80), importedAt: new Date().toISOString() };
  return withUserLock(async () => {
    const st = await readJson(taxReportsFile(), { reports: [] });
    const replaced = st.reports.filter(r => r.account === account && r.fy === rep.fy && r.source === rep.source).length;
    st.reports = [...st.reports.filter(r => !(r.account === account && r.fy === rep.fy && r.source === rep.source)), entry].slice(-40);
    await writeJson(taxReportsFile(), st);
    return { broker: rep.broker, account, fy: rep.fy, to: rep.to, sales: rep.rows.length, totals: reportTotals(rep), other: rep.other, replaced: replaced > 0, skipped: rep.skipped };
  });
}
// The combined P&L is read often (Swing's refresh, the match card): kept for a minute per login and year, and dropped
// whenever trades, reports or tax settings change.
const pnlMemo = new Map(); // "<user>|<fy>" → { at, v }
const dropPnlMemo = () => { const u = currentUser().id; for (const k of pnlMemo.keys()) if (k.startsWith(`${u}|`)) pnlMemo.delete(k); };
async function pnlPage(fyLabel = null) {
  const mk = `${currentUser().id}|${fyLabel || ""}`, hit = pnlMemo.get(mk);
  if (hit && Date.now() - hit.at < 60e3) return hit.v;
  const v = await pnlPageFresh(fyLabel); pnlMemo.set(mk, { at: Date.now(), v }); if (pnlMemo.size > 200) pnlMemo.delete(pnlMemo.keys().next().value);
  return v;
}
// Your own tax this year as your brokers' data says (the holder "Me", else the first): null when nothing is on file
async function brokerTaxNow() {
  const v = await pnlPage(null); if (!v.rows.some(r => r.trades)) return null;
  const h = v.holders.find(x => x.name === "Me") || v.holders[0]; if (!h) return null;
  return { fy: v.fy.label, netSt: h.tax.netSt, netLt: h.tax.netLt, exemptLeft: h.tax.exemptLeft, tax: h.tax.tax, capitalGainsTax: h.tax.capitalGainsTax, gross: h.gross, sources: v.reports.map(r => r.broker), accounts: h.accounts.length };
}
async function pnlPageFresh(fyLabel = null) {
  const [st, accounts, hold, master, reps] = await Promise.all([readJson(taxFile(), { trades: [] }), accountsList(), readJson(taxHoldersFile(), { holders: {} }), scripMaster(), readJson(taxReportsFile(), { reports: [] })]);
  const single = accounts.length === 1 ? accounts[0].id : null, byIsin = new Map(master.list.filter(m => m.isin).map(m => [m.isin, m]));
  const names = new Map(), trades = (st.trades || []).map(t => { const m = t.isin && byIsin.get(t.isin); if (m) names.set(t.key, m.name); return { ...t, account: t.account || single || "", symbol: m ? m.symbol : t.symbol }; });
  const unrealised = {};
  await Promise.all(accounts.map(async a => { const hs = await holdingsOf(a.id); unrealised[a.id] = hs.reduce((x, h) => x + (Number.isFinite(h.price) && Number.isFinite(h.avgPrice) ? (h.price - h.avgPrice) * h.qty : 0), 0); }));
  const holders = { ...(hold.holders || {}) };
  // a report from someone else's PAN (a family member's account) gets their first name as the holder, until you rename it
  const mainPan = reps.reports.map(r => r.panKey).filter(Boolean).sort((a, z, l = reps.reports) => l.filter(r => r.panKey === z).length - l.filter(r => r.panKey === a).length)[0];
  for (const r of reps.reports) if (!holders[r.account] && r.panKey && r.panKey !== mainPan && r.holderName) holders[r.account] = r.holderName;
  const dl = await divLedgerData(false), dlAll = [...(dl.st.entries || []), ...dl.autos];
  const v = pnlView({ trades, accounts, holders, unrealised, names, reports: reps.reports, slabRate: Number.isFinite(hold.slabRate) ? hold.slabRate : 0.3, fy: fyLabel, divLedger: fy => fyDividends(dlAll, { fy }), divHolder: hold.divHolder || null, today: istDay() });
  const dhanAcc = accounts.filter(a => /^dhan:/.test(a.id));
  return { ...v, holderMap: hold.holders || {}, dhan: { accounts: dhanAcc.map(a => a.id), lastSync: hold.dhanSync || null }, capture: hold.capture || null, kiteAccounts: accounts.filter(a => !/:/.test(a.id)).length };
}
async function sendPnlExport(res, fyLabel) {
  const v = await pnlPage(fyLabel), M = { type: "money", width: 14 };
  const accCols = [{ header: "Account", key: "label", width: 28 }, { header: "Broker", key: "broker", width: 10 }, { header: "Holder", key: "holder", width: 12 }, { header: "Sales", key: "trades", type: "int", width: 8 },
    { header: "Intraday", key: "intraday", ...M }, { header: "STCG gains", key: "stGain", ...M }, { header: "STCG losses", key: "stLoss", ...M }, { header: "LTCG gains", key: "ltGain", ...M }, { header: "LTCG losses", key: "ltLoss", ...M },
    { header: "Other assets ST", key: "neSt", ...M }, { header: "Other assets LT", key: "neLt", ...M }, { header: "Realised P&L", key: "gross", ...M }, { header: "Charges", key: "charges", ...M }, { header: "Net after charges", key: "net", ...M }, { header: "Unrealised now", key: "unrealised", ...M }];
  const sheets = [
    { name: `P&L by account ${v.fy.label.slice(3)}`, columns: accCols, rows: v.rows, totals: { label: "All brokers", trades: v.total.trades, intraday: v.total.intraday, stGain: v.total.stGain, stLoss: v.total.stLoss, ltGain: v.total.ltGain, ltLoss: v.total.ltLoss, gross: v.total.gross, charges: v.total.charges, net: v.total.net, unrealised: v.total.unrealised },
      notes: [`${v.fy.label}: ${v.fy.from} to ${v.fy.to}. FIFO within each demat account; a buy and sell of a stock on the same day in one account is intraday.`, "Charges: Dhan's own figures where synced from Dhan, otherwise estimated from Zerodha's published rates.", "Check against each broker's tax P&L before filing. Not tax advice."] },
    { name: "Tax by holder", columns: [{ header: "Holder (PAN)", key: "name", width: 16 }, { header: "Net STCG", key: "netSt", ...M }, { header: "Net LTCG", key: "netLt", ...M }, { header: "LTCG exemption used", key: "exemptUsed", ...M }, { header: "Capital gains tax", key: "cgt", width: 18, type: "money" }, { header: "Intraday", key: "intraday", width: 12, type: "money" }, { header: "Dividends", key: "div", width: 12, type: "money" }, { header: "F&O", key: "fno", width: 10, type: "money" }, { header: "Tax at slab rate", key: "slabTax", width: 16, type: "money" }, { header: "Estimated tax", key: "tax", width: 16, type: "money" }, { header: "Dividend TDS (est.)", key: "tds", width: 16, type: "money" }, { header: "Still to pay", key: "afterTds", width: 14, type: "money" }, { header: "Losses to carry forward", key: "carry", width: 20, type: "money" }],
      rows: v.holders.map(h => ({ ...h, netSt: h.tax.netSt, netLt: h.tax.netLt, exemptUsed: h.tax.exemptUsed, cgt: h.tax.capitalGainsTax, tds: h.tax.tdsPaid, afterTds: h.tax.afterTds, div: h.other.dividends, fno: h.other.fno, slabTax: h.tax.slabTax, tax: h.tax.tax, carry: h.tax.carryForward })), notes: [`STCG ${v.rules.stRate * 100}%, LTCG ${v.rules.ltRate * 100}% above ₹${v.rules.ltExemption.toLocaleString("en-IN")} per holder per year (listed equity); other assets short term at your slab rate (${v.slabRate * 100}%), long term 12.5%. Intraday, F&O, dividends and interest at the slab rate. Before surcharge and cess.`, ...v.notes] },
    { name: "Trades", columns: [{ header: "Sell date", key: "sellDate", type: "date", width: 12 }, { header: "Account", key: "accountLabel", width: 24 }, { header: "Symbol", key: "symbol", width: 13 }, { header: "Stock", key: "name", width: 26 }, { header: "Qty", key: "qty", type: "int", width: 7 },
      { header: "Buy date", key: "buyDate", type: "date", width: 12 }, { header: "Buy price", key: "buy", type: "money", width: 11 }, { header: "Sell price", key: "sell", type: "money", width: 11 }, { header: "Gain / loss", key: "gain", ...M }, { header: "Term", key: "term", width: 11 }, { header: "Days", key: "days", type: "int", width: 7 }, { header: "Charges", key: "charges", type: "money", width: 10 }],
      rows: v.trades },
    ...(v.dividends ? [{ name: "Dividends", columns: [{ header: "Stock", key: "stock", width: 24 }, { header: "Credited to bank", key: "credited", ...M }, { header: "Auto-added (est.)", key: "estimated", ...M }, { header: "Before TDS", key: "gross", ...M }, { header: "TDS cut (est.)", key: "tds", ...M }, { header: "Months", key: "mo", width: 30 }],
      rows: v.dividends.stocks.map(x => ({ ...x, estimated: x.estimated || null, tds: x.tds || null, mo: x.months.join(", ") })), totals: { stock: "Total", credited: v.dividends.credited, estimated: v.dividends.estimated || null, gross: v.dividends.gross, tds: v.dividends.tds },
      notes: [`${v.dividends.fy}, from Dividends received; counted in ${v.dividends.holder}'s tax at the slab rate on the amount before TDS. 10% TDS where a company paid more than ₹${v.dividends.tdsLimit.toLocaleString("en-IN")} in the year. Check against AIS / Form 26AS.`] }] : []),
    { name: "By month", columns: [{ header: "Month", key: "month", width: 10 }, { header: "Intraday", key: "intraday", ...M }, { header: "Short term", key: "st", ...M }, { header: "Long term", key: "lt", ...M }, { header: "Total", key: "total", ...M }], rows: v.months }
  ];
  const buf = buildXlsx(sheets);
  res.writeHead(200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Length": buf.length, "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="pnl-all-brokers-${v.fy.label.replace(/\s+/g, "-")}.xlsx"` });
  return res.end(buf);
}
// Dhan's trade history → the tradebook, tagged with the Dhan account. From the start of last financial year by default,
// in 90-day windows; re-running is safe (duplicates are ignored).
async function syncDhanTrades(fromDay = null) {
  const prof = await brokers.dhan.profile(); if (!prof?.userId) throw new Error("Dhan did not return a client id: log in on Integrations first.");
  const account = `dhan:${prof.userId}`, today = istDay(), fy = fyOf(today), from0 = fromDay && /^\d{4}-\d{2}-\d{2}$/.test(fromDay) ? fromDay : `${Number(fy.from.slice(0, 4)) - 1}-04-01`;
  const got = [];
  for (let a = from0; a <= today;) {
    const end = new Date(Date.parse(`${a}T00:00:00Z`) + 89 * 864e5).toISOString().slice(0, 10), b = end > today ? today : end;
    got.push(...await brokers.dhan.trades(a, b));
    a = new Date(Date.parse(`${b}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  }
  for (const t of got) t.account = account;
  const st = await readJson(taxFile(), { trades: [], imports: [] }), before = st.trades.length;
  st.trades = mergeTrades(st.trades, got);
  if (st.trades.length > before) st.imports = [...(st.imports || []), { at: new Date().toISOString(), file: `Dhan trade history (${prof.userId})`, rows: got.length, added: st.trades.length - before, from: from0, to: today }].slice(-30);
  await writeJson(taxFile(), st);
  const h = await readJson(taxHoldersFile(), { holders: {} }); h.dhanSync = { at: new Date().toISOString(), account, from: from0, rows: got.length, added: st.trades.length - before }; await writeJson(taxHoldersFile(), h);
  return { account, rows: got.length, added: st.trades.length - before };
}

// Today's trades from every connected broker, saved into the tradebook: Zerodha (Kite get_trades: today only, so this
// runs every weekday after the close) and Dhan (the last week, or from last April when asked). Read-only calls.
async function captureBrokerTrades({ dhanFrom = null } = {}) {
  dropPnlMemo();
  const res = { at: new Date().toISOString(), day: istDay(), kite: [], dhan: null };
  const master = await scripMaster(), isinOf = new Map(master.list.filter(m => m.isin).map(m => [m.symbol, m.isin]));
  const got = [];
  for (const slot of await kiteSlotList()) {
    const kc = await kiteFor(slot.id); if (!kc.config.enabled || !(await kc.hasSession())) continue;
    try {
      const prof = await kiteIdentity(kc, slot.id, { guess: false }); if (!prof?.userId) continue; // trades need the real account id
      const t = (await kc.trades()).map(x => { const isin = isinOf.get(x.symbol) || null; return { ...x, isin, key: isin || x.key, account: prof.userId }; });
      got.push(...t); res.kite.push({ account: prof.userId, rows: t.length });
    } catch (e) { res.kite.push({ slot: slot.id, error: e.loginRequired ? "Zerodha login needed today (Integrations → Log in)" : String(e.message).slice(0, 120) }); }
  }
  if (got.length) {
    const st = await readJson(taxFile(), { trades: [], imports: [] }), before = st.trades.length;
    st.trades = mergeTrades(st.trades, got);
    if (st.trades.length > before) st.imports = [...(st.imports || []), { at: res.at, file: `Zerodha trades of ${res.day}`, rows: got.length, added: st.trades.length - before, from: res.day, to: res.day }].slice(-30);
    await writeJson(taxFile(), st); res.kiteAdded = st.trades.length - before;
  }
  try { await brokers.dhan.profile(); res.dhan = await syncDhanTrades(dhanFrom || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)); }
  catch (e) { res.dhan = e.loginRequired || /log ?in/i.test(e.message) ? null : { error: String(e.message).slice(0, 120) }; }
  await withUserLock(async () => { const h = await readJson(taxHoldersFile(), { holders: {} }); h.capture = res; await writeJson(taxHoldersFile(), h); });
  return res;
}
// every weekday after 15:45 IST, once a day per login
setInterval(() => {
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts().reduce((a, p) => ({ ...a, [p.type]: p.value }), {});
  if (["Sat", "Sun"].includes(t.weekday) || Number(t.hour) * 60 + Number(t.minute) < 945) return;
  forEachUser(async () => { const h = await readJson(taxHoldersFile(), {}); if (h.capture?.day === istDay()) return; await captureBrokerTrades().catch(e => console.log(`[trades] ${e.message}`)); }).catch(() => {});
}, 20 * 60e3).unref();

// ---- Returns (XIRR) vs the index, dividends received, forward dividend calendar ----
// Index history: our NSE end-of-day files, topped up for older years from Yahoo (shared cache, weekly).
const indexHistFile = path.join(DATA_DIR, "index-history.json");
const BENCH = { NIFTY50: { label: "Nifty 50", yahoo: "^NSEI" }, NIFTY500: { label: "Nifty 500", yahoo: "^CRSLDX" }, SMALLCAP250: { label: "Nifty Smallcap 250", yahoo: "^CNXSC", yahooLabel: "Nifty Smallcap 100 (older years)" } , MIDCAP150: { label: "Nifty Midcap 150", yahoo: "NIFTYMIDCAP150.NS" } };
const indexFetch = new Map(); // index key -> { at: last try, p: running fetch }
async function indexBars(key) {
  const own = await eodBars(`_index-${key}`), cache = await readJson(indexHistFile, {}), c = cache[key];
  // Yahoo's 10-year history, refreshed weekly in the background (pages never wait for it, except a first-ever fetch for up
  // to 3 s); a failed try is not repeated for 30 minutes
  const job = indexFetch.get(key);
  if ((!c || Date.now() - c.at > 7 * 864e5) && BENCH[key]?.yahoo && !(barSources.yahoo > Date.now()) && !job?.p && !(job?.at > Date.now() - 30 * 60e3)) {
    const p = (async () => {
      try { const { bars } = await fetchChart(BENCH[key].yahoo, { raw: true, range: "10y" }); if (bars.length > 200) { const cc = await readJson(indexHistFile, {}); cc[key] = { at: Date.now(), bars: bars.map(b => ({ t: b.t, c: b.c })) }; await writeJson(indexHistFile, cc); } }
      catch (e) { if (e.rateLimited) barSources.yahoo = Date.now() + 15 * 60e3; }
      finally { indexFetch.set(key, { at: Date.now(), p: null }); }
    })();
    indexFetch.set(key, { at: Date.now(), p });
    if (!c && !own.length && !job) await Promise.race([p, new Promise(r => setTimeout(r, 2000))]);
  }
  // Yahoo for the years before our own data starts; ours from then on (scaled to Yahoo's level when the index differs)
  const yb = (c ? cache : await readJson(indexHistFile, {}))[key]?.bars || [];
  if (!own.length) return yb;
  const start = own[0].t, older = yb.filter(b => b.t < start - 43200);
  if (!older.length) return own;
  const overlap = yb.find(b => Math.abs(b.t - start) < 4 * 86400), k = overlap ? own[0].c / overlap.c : 1;
  return [...older.map(b => ({ t: b.t, c: b.c * k })), ...own];
}
// Holdings of one account (or all) with today's price
async function holdingsOf(account = "all") {
  const [store, stocks] = await Promise.all([readHoldStore(), readWatchlist()]);
  const wl = new Map(stocks.map(x => [symOf(x), x])), merged = new Map();
  for (const [id, a] of Object.entries(store.accounts || {})) {
    if (account !== "all" && id !== account) continue;
    for (const h of a.holdings || []) {
      const sym = String(h.symbol || "").toUpperCase(); if (!sym || !(h.qty > 0)) continue;
      const price = livePriceCache.get(`${h.exchange || "NSE"}:${sym}`)?.price ?? wl.get(sym)?.price ?? h.lastPrice ?? null;
      const m = merged.get(sym) || { symbol: sym, name: wl.get(sym)?.company || h.company || sym, qty: 0, cost: 0, price };
      m.qty += h.qty; m.cost += (h.avgPrice || 0) * h.qty; merged.set(sym, m);
    }
  }
  return [...merged.values()].map(m => ({ ...m, avgPrice: m.qty ? m.cost / m.qty : null }));
}
// Every known dividend (NSE corporate actions + Yahoo's dated history) as [{symbol, exDate, amount}]
async function allDividends(symbols) {
  const [ce, divCache] = await Promise.all([corpEvents(), readJson(dividendsFile, {})]);
  const m = new Map();
  for (const sym of symbols) for (const e of divCache[sym]?.events || []) if (e.a > 0) m.set(`${sym}:${e.d}`, { symbol: sym, exDate: e.d, amount: e.a, source: "Yahoo" });
  for (const a of ce.actions || []) if (a.kind === "dividend" && a.amount > 0 && symbols.has(a.symbol)) m.set(`${a.symbol}:${a.exDate}`, { symbol: a.symbol, exDate: a.exDate, amount: a.amount, source: "NSE" });
  return [...m.values()];
}
const accountsList = async () => Object.entries((await readHoldStore()).accounts || {}).map(([id, a]) => ({ id, label: a.label || id, broker: a.brokerName || a.broker || "" }));
async function returnsPage(account = "all") {
  const [tb, holdings, accounts, sw] = await Promise.all([readJson(taxFile(), { trades: [] }), holdingsOf(account), accountsList(), readJson(swingFile(), {})]);
  const single = accounts.length === 1 ? accounts[0].id : null;
  const trades = (tb.trades || []).filter(x => x.symbol && (account === "all" || (x.account || single) === account));
  const syms = new Set([...trades.map(x => x.symbol), ...holdings.map(h => h.symbol)]);
  const [dividends, ...benchBars] = await Promise.all([allDividends(syms), ...Object.keys(BENCH).map(k => indexBars(k))]);
  const benchmarks = Object.fromEntries(Object.keys(BENCH).map((k, i) => [k, benchBars[i]]).filter(([, b]) => b.length));
  const today = istDay(), view = returnsView({ trades, holdings, dividends, benchmarks, today, label: account === "all" ? "All accounts" : accounts.find(a => a.id === account)?.label || account });
  // Swing book: its own XIRR and index twin
  const swPrices = await livePrices([...(sw.positions || [])], LIVE_MAX_AGE(), { budgetMs: 0 });
  const swf = swingFlows(sw, swPrices, today);
  const swing = (sw.closed || []).length || (sw.positions || []).length ? { xirr: swf.xirr, value: swf.value, bench: Object.fromEntries(Object.entries(benchmarks).map(([k, b]) => [k, indexTwin(swf.flows, b, today)])) } : null;
  return { ...view, swing, accounts, account, benchmarks: Object.fromEntries(Object.entries(BENCH).map(([k, v]) => [k, { label: v.label, available: !!benchmarks[k], from: benchmarks[k]?.[0] ? new Date(benchmarks[k][0].t * 1000).toISOString().slice(0, 10) : null }])), tradeCount: trades.length, untaggedTrades: (tb.trades || []).filter(x => !x.account).length, today };
}
async function dividendIncomePage(account = "all") {
  const [tb, holdings, accounts, goals] = await Promise.all([readJson(taxFile(), { trades: [] }), holdingsOf(account), accountsList(), readJson(userFile("share-goals.json"), { goals: [] })]);
  const single = accounts.length === 1 ? accounts[0].id : null;
  const trades = (tb.trades || []).filter(x => x.symbol && (account === "all" || (x.account || single) === account));
  const syms = new Set([...trades.map(x => x.symbol), ...holdings.map(h => h.symbol)]), dividends = await allDividends(syms), today = istDay();
  const fyStart = `${Number(today.slice(5, 7)) >= 4 ? today.slice(0, 4) : Number(today.slice(0, 4)) - 1}-04-01`;
  const last12 = dividendsReceived({ trades, holdings, dividends, from: new Date(Date.parse(today) - 365 * 864e5).toISOString().slice(0, 10), to: today });
  const fy = last12.filter(d => d.exDate >= fyStart);
  return { account, accounts, today, received: { last12: last12, last12Total: last12.reduce((s, d) => s + d.income, 0), fyTotal: fy.reduce((s, d) => s + d.income, 0), fyFrom: fyStart, approx: last12.some(d => d.approx) }, forward: forwardDividends({ holdings, dividends, today }), goals: (goals.goals || []).map(g => { const held = g.market === "IN" ? holdings.find(h => h.symbol === g.symbol)?.qty ?? null : null, have = held ?? g.current ?? 0; return { ...g, held, have, pct: Math.min(100, Math.round(have / g.target * 1000) / 10), left: Math.max(0, g.target - have) }; }) };
}

// ---- Accumulation tracker (long-term basket: start small, add on dips up to a target per stock) ----
const accFile = () => userFile("accumulate.json");
async function accumulatePage() {
  const st = await readJson(accFile(), { baskets: [] }), lists = await readLists().catch(() => ({ lists: [] })), { rows } = await computeRows(), accounts = await accountsList();
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r]));
  const out = [];
  for (const b of st.baskets || []) {
    const symbols = b.listId ? (lists.lists.find(l => l.id === b.listId)?.symbols || b.symbols) : b.symbols;
    const hold = await holdingsOf(b.account || "all"), held = new Map(hold.map(h => [h.symbol, { qty: h.qty, avgPrice: h.avgPrice }]));
    const prices = await livePrices(symbols.map(s => ({ symbol: s, exchange: "NSE" })), LIVE_MAX_AGE(), { budgetMs: 1500 });
    const quotes = new Map(symbols.map(s => { const r = bySym.get(s), p = prices.get(s); return [s, { price: p?.price ?? r?.price ?? null, name: r?.company || hold.find(h => h.symbol === s)?.name || s, inZone: !!r?.verdict?.inZone, verdict: r?.verdict?.label || null }]; }));
    out.push(basketView({ ...b, symbols }, held, quotes));
  }
  return { baskets: out, lists: (lists.lists || []).map(l => ({ id: l.id, name: l.name, count: l.symbols.length })), accounts, defaults: DEFAULT_BASKET };
}

// ---- Listed-company list for search (shared, refreshed weekly) ----
const scripFile = path.join(DATA_DIR, "scrip-master.json");
let scripMem = null, scripLoading = null;
async function scripMaster() {
  if (scripMem && Date.now() - scripMem.fetchedAt < 7 * 864e5) return scripMem;
  const saved = await readJson(scripFile, null);
  if (saved?.list?.length > 500) { if (saved.list.some(x => x.exchange === "NSE" && /-(EQ|BE|BZ|BL|SM|ST|IL)$/.test(x.symbol))) saved.list = cleanMasterList(saved.list); /* lists saved before v5.90.1 kept "HFCL-BE" */ scripMem = saved; if (Date.now() - saved.fetchedAt > 7 * 864e5 || (/Zerodha/.test(saved.source || "") && !saved.list.some(x => x.token))) refreshScripMaster(); return saved; } // older lists lack Kite instrument tokens
  refreshScripMaster();
  return scripMem || { fetchedAt: 0, source: "built-in list", list: SCRIP_SEED };
}
function refreshScripMaster() {
  if (scripLoading) return scripLoading;
  scripLoading = (async () => {
    const got = [], notes = [], get = async (u, h = {}) => { const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36", ...h }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); };
    for (const ex of ["NSE", "BSE"]) { try { const l = parseKiteInstruments(await get(`https://api.kite.trade/instruments/${ex}`)); if (l.length) got.push(l); } catch (e) { notes.push(`Kite ${ex}: ${e.message}`); } }
    if (!got.length) { try { const l = parseNseEquityList(await get("https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv", { Referer: "https://www.nseindia.com/" })); if (l.length) got.push(l); } catch (e) { notes.push(`NSE: ${e.message}`); } }
    if (got.length) { scripMem = { fetchedAt: Date.now(), source: got.length > 1 ? "Zerodha instrument list (NSE + BSE)" : "listed companies list", list: mergeMaster(...got, SCRIP_SEED) }; await writeJson(scripFile, scripMem); console.log(`[search] Company list refreshed: ${scripMem.list.length} stocks.`); }
    else console.warn(`[search] Could not download the company list (${notes.join("; ")}); using the built-in list of ${SCRIP_SEED.length}.`);
  })().finally(() => { scripLoading = null; });
  return scripLoading;
}
// Yahoo online search, with a 10-minute pause after a rate-limit and a per-query cache.
const ySearchCache = new Map(); let ySearchPauseUntil = 0;
async function yahooSearch(q) {
  const k = q.toLowerCase(), hit = ySearchCache.get(k); if (hit && Date.now() - hit.at < 864e5) return { quotes: hit.quotes };
  if (ySearchPauseUntil > Date.now()) return { quotes: [], error: "Online search is paused (Yahoo rate limit)." };
  try {
    const r = await fetch(`https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=15&newsCount=0&listsCount=0`, { headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36" }, signal: AbortSignal.timeout(8000) });
    if (r.status === 429) { ySearchPauseUntil = Date.now() + 10 * 60e3; return { quotes: [], error: "Online search is busy (Yahoo rate limit)." }; }
    if (!r.ok) return { quotes: [], error: `Online search unavailable (HTTP ${r.status}).` };
    const quotes = (await r.json()).quotes || []; ySearchCache.set(k, { at: Date.now(), quotes }); if (ySearchCache.size > 500) ySearchCache.delete(ySearchCache.keys().next().value);
    return { quotes };
  } catch { return { quotes: [], error: "Online search unavailable." }; }
}

// ---- Swing trading: live prices (Kite quotes → Yahoo → saved prices), positions, swing watchlist, alerts ----
const swingFile = () => userFile("swing.json");
// ---- Swing book (swingbook.mjs): swing trading from your brokers' records only, never the hand-typed journal ----
async function swingBookPage(fyLabel = null) {
  const [v, st, accounts, master, stocks, hold] = await Promise.all([pnlPage(fyLabel), readJson(taxFile(), { trades: [] }), accountsList(), scripMaster(), readWatchlist(), readJson(taxHoldersFile(), {})]);
  const single = accounts.length === 1 ? accounts[0].id : null, byIsin = new Map(master.list.filter(m => m.isin).map(m => [m.isin, m]));
  const names = new Map(), trades = (st.trades || []).map(t => { const m = t.isin && byIsin.get(t.isin); if (m) names.set(t.key, m.name); return { ...t, account: t.account || single || "", symbol: m ? m.symbol : t.symbol }; });
  const lots = [...fifo(trades).lots].flatMap(([key, ls]) => ls.map(l => ({ ...l, key })));
  const wl = new Map(stocks.map(x => [symOf(x), x]));
  const price = sym => { const s2 = String(sym || "").toUpperCase(); return livePriceCache.get(`NSE:${s2}`)?.price ?? quoteCache.get(`NSE:${s2}`)?.price ?? wl.get(s2)?.price ?? null; };
  const labels = new Map([...accounts.map(a => [a.id, a.label]), ...v.rows.map(r => [r.id, r.label])]);
  const covered = new Map(v.reports.map(r => [r.account, r.to]));
  const reps = (await readJson(taxReportsFile(), { reports: [] })).reports.filter(r => r.fy === v.fy.label && r.open?.length);
  const reportOpen = reps.map(r => ({ account: r.account, accountLabel: labels.get(r.account) || r.broker, broker: r.broker, asOf: r.openAsOf, positions: r.open }));
  const book = swingBook({ sales: v.trades, lots, reportOpen, symbolOf: i => byIsin.get(i)?.symbol || null, price, labels, names, covered, fy: v.fy, today: istDay(), slabRate: v.slabRate });
  const manual = trades.filter(t => t.src === "manual").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200).map(t => ({ tradeId: t.tradeId, date: t.date, side: t.side, symbol: t.symbol, qty: t.qty, price: t.price, account: t.account, accountLabel: labels.get(t.account) || t.account }));
  return { ...book, fys: v.fys, accountsList: [...labels].map(([id, label]) => ({ id, label })).filter(a => a.id), manual, hasBroker: v.rows.some(r => r.trades) || lots.length > 0, reports: v.reports.map(r => ({ broker: r.broker, accountLabel: r.accountLabel, to: r.to })) };
}

// Closed swing trades from your brokers (the Tax view's records, via the Swing book) for the last 12 months: this
// financial year and the one before. Rows from a report without sale dates (Dhan's P&L) can't go into a month.
async function brokerSwingClosed() {
  const today = istDay(), now = fyOf(today), prev = fyOf(`${Number(now.from.slice(0, 4)) - 1}-06-01`), cut = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  const books = await Promise.all([now.label, prev.label].map(f => swingBookPage(f).catch(() => null)));
  const seen = new Set(), closed = [], undated = { trades: 0, gain: 0 };
  for (const b of books) for (const c of b?.closed || []) {
    if (seen.has(c.k)) continue; seen.add(c.k);
    if (!c.sellDay) { if (b === books[0]) { undated.trades++; undated.gain += c.gain; } continue; }
    if (c.sellDay.slice(0, 7) < cut) continue;
    closed.push({ symbol: c.symbol, account: c.accountLabel, qty: c.qty, buyAvg: c.buyAvg, sellAvg: c.sellAvg, pnl: c.gain, charges: c.charges, intraday: c.intraday, openedAt: c.buyDay ? `${c.buyDay}T06:00:00Z` : null, closedAt: `${c.sellDay}T06:00:00Z`, day: c.sellDay, days: c.days });
  }
  return { closed, undated: { trades: undated.trades, gain: Math.round(undated.gain) } };
}
// The Swing screen's Booked profit from your brokers (every financial year on file), and how it adds up to the Tax
// view: the Tax view counts every sale (long-term, mutual funds, debt and US too); Swing counts only short-term and
// same-day sales of stocks and ETFs.
async function brokerBooked() {
  const fys = (await pnlPage(null)).fys || [];
  const [views, books] = await Promise.all([Promise.all(fys.map(f => pnlPage(f).catch(() => null))), Promise.all(fys.map(f => swingBookPage(f).catch(() => null)))]);
  const rows = [], seen = new Set();
  for (const b of books) for (const c of b?.closed || []) {
    if (!c.sellDay || seen.has(c.k)) continue; seen.add(c.k);
    const opened = c.buyDay ? `${c.buyDay}T06:00:00Z` : `${c.sellDay}T06:00:00Z`;
    rows.push({ symbol: c.symbol, qty: c.qty, buyAvg: c.buyAvg, sellPrice: c.sellAvg, pnl: c.gain, openedAt: opened, closedAt: `${c.sellDay}T06:00:00Z`, lots: [{ qty: c.qty, price: c.buyAvg, at: opened }], intraday: c.intraday, account: c.accountLabel });
  }
  const group = t => (t.noDates ? "undated" : t.kind === "mf" ? "funds" : ["us", "debt"].includes(t.kind) ? "other" : ["STCG", "Intraday"].includes(t.term) ? "swing" : /LT/.test(t.term) ? "longTerm" : "other");
  const recon = views.filter(Boolean).map(v => {
    const tot = { swing: 0, longTerm: 0, funds: 0, other: 0, undated: 0 }, M = new Map();
    for (const t of v.trades || []) { if (t.gain === null) continue; const g = group(t); tot[g] += t.gain; if (g === "undated") continue; const m = M.get(t.sellDate.slice(0, 7)) || M.set(t.sellDate.slice(0, 7), { month: t.sellDate.slice(0, 7), swing: 0, longTerm: 0, funds: 0, other: 0 }).get(t.sellDate.slice(0, 7)); m[g] += t.gain; }
    const R = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, typeof x === "number" ? Math.round(x) : x]));
    const months = [...M.values()].map(m => R({ ...m, tax: m.swing + m.longTerm + m.funds + m.other })).sort((a, b) => a.month.localeCompare(b.month));
    return { fy: v.fy.label, ...R(tot), tax: Math.round(Object.values(tot).reduce((a, x) => a + x, 0)), months };
  });
  return { rows, recon };
}
const monthTrades = rows => { const M = {}; for (const t of rows) { const m = t.day.slice(0, 7); (M[m] ||= []).push(t); } for (const m in M) M[m].sort((a, b) => b.day.localeCompare(a.day)); return M; };

// ---- Swing journal ↔ broker (swingrecon.mjs): the journal's sales checked against the broker's records ----
async function swingRecon(fyLabel = null) {
  const [v, st, master] = await Promise.all([pnlPage(fyLabel), readJson(swingFile(), {}), scripMaster()]);
  const isin = new Map(master.list.filter(m => m.isin).map(m => [m.symbol, m.isin])), sym = new Map(master.list.filter(m => m.isin).map(m => [m.isin, m.symbol]));
  // also what the tradebooks / Zerodha reports say: a symbol and its ISIN side by side
  for (const t of v.trades) if (t.isin && /^[A-Z0-9&-]{1,20}$/.test(t.symbol || "")) { if (!isin.has(t.symbol)) isin.set(t.symbol, t.isin); if (!sym.has(t.isin)) sym.set(t.isin, t.symbol); }
  const r = reconcileSwing({ closed: st.closed || [], brokerRows: v.trades, fy: v.fy, isinOf: s => isin.get(String(s || "").toUpperCase()) || null, symbolOf: i => sym.get(i) || null, ignore: st.reconIgnore || [] });
  return { ...r, fys: v.fys, hasBroker: v.rows.some(x => x.trades), reports: v.reports.map(x => ({ broker: x.broker, to: x.to })) };
}
async function swingReconApply(b = {}) {
  const items = Array.isArray(b.items) ? b.items.slice(0, 500) : [], master = await scripMaster(), byIsin = new Map(master.list.filter(m => m.isin).map(m => [m.isin, m]));
  const cur = await swingRecon(b.fy || null);
  let notice = "";
  await withUserLock(async () => {
    const st = await readJson(swingFile(), {}); st.closed ||= [];
    if (b.action === "fix") { // matched sales whose prices / date differ: take the broker's
      let n = 0, cash = 0;
      for (const it of items) {
        const m = cur.matched.find(x => x.fixable && x.journal.ids.join(",") === String(it)); if (!m) continue;
        const r = applyBrokerFix(st.closed, m.journal.ids, { buyAvg: m.broker.buyAvg, sellAvg: m.broker.sellAvg, day: m.broker.day }, tradeDate); st.closed = r.closed; n += r.touched; cash += r.cashChange;
      }
      if (cash) moveCash(st, cash, `Journal matched to the broker (${n} sale${n === 1 ? "" : "s"})`);
      notice = n ? `${n} journal sale${n === 1 ? "" : "s"} now match${n === 1 ? "es" : ""} the broker${cash ? `; swing cash ${cash > 0 ? "+" : "−"}₹${Math.abs(Math.round(cash)).toLocaleString("en-IN")}` : ""}.` : "Nothing to fix.";
    } else if (b.action === "add") { // sales at the broker that aren't in the journal
      let n = 0;
      for (const it of items) {
        const x = cur.brokerOnly.find(y => y.k === it); if (!x || x.noDates) continue;
        const m = x.isin && byIsin.get(x.isin), symbol = m?.symbol || x.nse || String(x.symbol || "").toUpperCase();
        st.closed.push(tradeFromBroker(x, { symbol, name: m?.name || x.name || symbol, id: `t${Date.now().toString(36)}${n}${Math.random().toString(36).slice(2, 5)}`, tradeDate })); n++;
      }
      notice = n ? `${n} broker sale${n === 1 ? "" : "s"} added to the journal (swing cash not changed).` : "Nothing added.";
    } else if (b.action === "ignore") { st.reconIgnore = [...new Set([...(st.reconIgnore || []), ...items.map(String)])].slice(-2000); notice = `${items.length} hidden: they're not swing trades.`; }
    else if (b.action === "unignore") { st.reconIgnore = []; notice = "Hidden sales are back in the list."; }
    else throw new Error("Unknown action.");
    st.closed.sort((a, z) => String(z.closedAt).localeCompare(String(a.closedAt)));
    await writeJson(swingFile(), st);
  });
  return { ...(await swingRecon(b.fy || null)), notice };
}
const livePriceCache = new Map(); // "EX:SYM" -> { price, prevClose, source, at } (shared: prices are public)
// Live prices for the Swing page: NSE (the exchange's own quote) → Yahoo (batch, then live chart price) → Screener →
// the last saved price (marked). Kite only when PRICE_SOURCES includes it. maxAgeMs 0 = always fetch (Refresh).
const livePending = new Map(); // "EX:SYM" -> promise of a fetch already under way (no duplicate requests)
// Last good live price per stock, kept on disk (shared: prices are public) so a restart or a bad patch for every source
// still leaves a dated price to show instead of a blank.
const lastPricesFile = path.join(DATA_DIR, "last-prices.json");
const lastPrices = new Map(); let lastPricesTimer = null;
// Every new quote is announced here; each open page listens over /api/events (server-sent events) for its own stocks,
// so prices appear in the browser the moment they arrive instead of on the next poll.
const priceBus = new EventEmitter(); priceBus.setMaxListeners(0);
function setLive(key, v) {
  const prev = livePriceCache.get(key); v.at = v.at || Date.now();
  livePriceCache.set(key, v); rememberPrice(key, v);
  if (!prev || prev.price !== v.price || prev.asOf !== v.asOf || prev.stale) priceBus.emit("quote", key, v);
}
const notifyUser = (uid, event, data) => priceBus.emit("user", uid, event, data);
function rememberPrice(key, q) {
  lastPrices.set(key, { price: q.price, source: q.source, at: Date.now() });
  if (!lastPricesTimer) lastPricesTimer = setTimeout(async () => { lastPricesTimer = null; try { const all = await readJson(lastPricesFile, {}); for (const [k, v] of lastPrices) all[k] = v; lastPrices.clear(); await writeJson(lastPricesFile, all); } catch { /* best effort */ } }, 30e3); lastPricesTimer.unref?.();
}
async function fetchLiveQuote(i) {
  const ex = i.exchange || "NSE", key = `${ex}:${i.symbol}`;
  if (livePending.has(key)) return livePending.get(key);
  liveTried.set(key, Date.now());
  const run = (async () => {
    const tries = [];
    const tag = (src, f) => Object.assign(f, { src });
    if (PRICE_SOURCES.includes("nse") && ex === "NSE" && !nseCooldown()) tries.push(tag("NSE", async () => { const q = await paced("nse", 350, () => fetchNseQuote(i.symbol)); return q.price > 0 ? { price: q.price, prevClose: q.prevClose ?? null, low: q.low52 || null, high: q.high52 || null, source: "NSE", asOf: q.asOf || null } : null; }));
    // Yahoo's quote service is a separate endpoint from its chart service and often still answers when charts are rate-limited
    if (PRICE_SOURCES.includes("yahoo")) tries.push(tag("Yahoo quote", async () => { if (yahooCooldown() > Date.now()) throw new Error(`paused until ${new Date(yahooCooldown()).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}`); const q = (await yahooQuotes([{ symbol: i.symbol, exchange: ex }])).get(i.symbol); if (!(q?.price > 0)) throw new Error("no price in Yahoo's answer"); return { price: q.price, prevClose: Number.isFinite(q.pChange) ? Number((q.price / (1 + q.pChange / 100)).toFixed(2)) : null, low: q.low52 ?? null, high: q.high52 ?? null, source: "Yahoo", asOf: q.time || null }; }));
    if (PRICE_SOURCES.includes("yahoo")) tries.push(tag("Yahoo", async () => { if (chartCooldown()) return null; const q = await yahooQuote(i.symbol, ex); return { price: q.price, prevClose: q.prevClose ?? null, low: q.low, high: q.high, source: "Yahoo", asOf: q.asOf }; }));
    if (PRICE_SOURCES.includes("google")) tries.push(tag("Google", async () => { if (googleCooldown()) return null; const q = await paced("google", 500, () => fetchGoogleQuote(i.symbol, { exchange: ex === "BSE" ? "BOM" : googleConfig.exchange })); return { price: q.price, prevClose: q.prevClose ?? null, low: q.low || null, high: q.high || null, source: "Google", asOf: q.asOf }; }));
    if (PRICE_SOURCES.includes("screener") && ex === "NSE" && !isEtf(i.symbol, i.name || "")) tries.push(tag("Screener", async () => { if (screenerCooldown()) return null; const q = await paced("screener", 1200, () => fetchScreenerPrice({ symbol: i.symbol })); return { price: q.price, prevClose: null, source: "Screener", asOf: null }; })); // Screener has no ETF pages
    const errs = [], hm = t => new Date(t).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }); let best = null;
    // sources left out this time, and why (a paused source is not tried until its pause ends)
    const skipped = [];
    if (PRICE_SOURCES.includes("nse") && ex === "NSE" && nseCooldown()) skipped.push(`NSE paused until ${hm(nseCooldown())}${lastNseStatus ? ` (${lastNseStatus})` : ""}`);
    if (PRICE_SOURCES.includes("yahoo") && chartCooldown()) skipped.push(`Yahoo paused until ${hm(chartCooldown())}`);
    if (PRICE_SOURCES.includes("google") && googleCooldown()) skipped.push(`Google paused until ${hm(googleCooldown())}`);
    if (PRICE_SOURCES.includes("screener") && screenerCooldown()) skipped.push(`Screener paused until ${hm(screenerCooldown())}`);
    for (const t of tries) {
      try { const v = await t(); if (!v) continue; best = pickFresher(best, v); if (isFresh(best)) break; } catch (e) { errs.push(`${t.src ? `${t.src}: ` : ""}${errText(e)}`.slice(0, 110)); }
    }
    if (!best) errs.push(...skipped);
    liveErrs.set(key, errs.slice(0, 8));
    if (best && i.last > 0 && /Google|Screener/.test(best.source) && Math.abs(best.price / i.last - 1) > 0.4) { errs.push(`${best.source} ₹${best.price} is >40% from ₹${i.last}; ignored`); best = null; }
    if (best) { best.at = Date.now(); setLive(key, best); }
    console.log(`[live] ${i.symbol}: ${best ? `${best.source} ₹${best.price}${best.asOf ? ` @ ${new Date(best.asOf).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}` : ""}` : "no price"}${errs.length ? ` (failed: ${errs.join(" | ")})` : ""}`);
    return best;
  })().finally(() => livePending.delete(key));
  livePending.set(key, run);
  return run;
}
// Live prices for the Swing page. NSE first (the exchange's own quote); otherwise the freshest of Yahoo / Google by their
// market timestamps, then Screener. Waits at most budgetMs: whatever is still loading finishes in the background (so the
// next check has it) and the saved price stands in, marked, meanwhile. maxAgeMs 0 = ignore the cache (Refresh).
// Never makes a page wait for a price site: a stock already in the cache is answered from memory at once (and refreshed
// in the background when older than maxAgeMs; the new price is pushed to the page over /api/events). Only a stock with
// no price at all yet is waited for, at most budgetMs, before the newest saved price stands in.
const manualRetryAt = new Map();
const liveErrs = new Map(); // "EX:SYM" -> what each source said on the last try that found no price
const liveTried = new Map(); // "EX:SYM" -> when a fetch was last started (so a stock no source can price is not waited for every time)
// One request for many stocks at Yahoo's quote service (a different service from its price charts, and the one that
// keeps answering when the per-stock sources are refusing us). Every price path starts with it, as the header's
// Refresh prices button always did; per-stock requests are only for what it did not price. Fills the live cache.
// ---- Angel One (SmartAPI) market data: live quotes (50 stocks a request) and daily candles, from your own Angel
// account (official API, logs in by itself with the saved PIN + TOTP). On whenever an Angel account is connected;
// ANGEL_PRICES=0 turns it off. Instrument tokens come from Angel's public instrument list, refreshed weekly (shared).
const ANGEL_PRICES = process.env.ANGEL_PRICES !== "0";
const angelTokFile = path.join(DATA_DIR, "angel-tokens.json");
let angelTok = null, angelTokLoading = null, angelTokTriedAt = 0, angelDownUntil = 0, angelDownWhy = null;
async function angelTokens() {
  if (!angelTok) { const saved = await readJson(angelTokFile, null); if (saved?.map) angelTok = saved; }
  if ((!angelTok || Date.now() - angelTok.at > 7 * 864e5) && !angelTokLoading && Date.now() - angelTokTriedAt > 3600e3) {
    angelTokTriedAt = Date.now();
    angelTokLoading = (async () => {
      try {
        const r = await fetch(process.env.ANGEL_SCRIP_URL || "https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json", { signal: AbortSignal.timeout(60000) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const map = parseAngelScripMaster(await r.json()); if (Object.keys(map).length < 500) throw new Error("list too short");
        angelTok = { at: Date.now(), map }; await writeJson(angelTokFile, angelTok); console.log(`[angel] instrument list: ${Object.keys(map).length} stocks`);
      } catch (e) { console.warn(`[angel] could not download the instrument list: ${errText(e)}`); }
    })().finally(() => { angelTokLoading = null; });
  }
  if (!angelTok && angelTokLoading) await Promise.race([angelTokLoading, new Promise(r => setTimeout(r, 20000))]); // first time only
  return angelTok?.map || {};
}
// The Angel account to ask with: this account's own when it has one, else (background runs) any connected account.
async function angelAccount({ ignorePause = false } = {}) {
  if (!ANGEL_PRICES || (!ignorePause && angelDownUntil > Date.now())) return null;
  const mine = currentUser() ? await brokers.angel.connectedForData().catch(() => false) : false;
  if (mine) return currentUser();
  let found = null; await forEachUser(async () => { if (!found && await brokers.angel.connectedForData().catch(() => false)) found = currentUser(); });
  return found;
}
async function angelFail(e) {
  angelDownWhy = e.loginRequired ? "login required (Integrations → Angel One)" : e.rateLimited ? "too many requests" : String(e.message).slice(0, 100);
  angelDownUntil = Date.now() + (e.loginRequired ? 15 : e.rateLimited ? 1 : 3) * 60e3;
  console.warn(`[angel] market data unavailable: ${angelDownWhy}`);
}
// Live quotes for many stocks: fills the live cache, returns Map(symbol → quote)
async function batchAngel(items) {
  const out = new Map(); const user = await angelAccount(); if (!user) return out;
  const tok = await angelTokens(), want = new Map();
  for (const i of items) { const ex = i.exchange === "BSE" ? "BSE" : "NSE", t = tok[`${ex}:${i.symbol}`]; if (t) want.set(`${ex}|${t}`, i); }
  if (!want.size) return out;
  const byEx = {}; for (const k of want.keys()) { const [ex, t] = k.split("|"); (byEx[ex] ||= []).push(t); }
  try {
    const qs = await asUser(user, () => brokers.angel.quotes(byEx));
    for (const [k, i] of want) {
      const q = qs.get(k.split("|")[1]); if (!(q?.price > 0)) continue;
      if (i.last > 0 && Math.abs(q.price / i.last - 1) > 0.4) continue;
      const v = { price: q.price, prevClose: q.prevClose, low: q.low52, high: q.high52, source: "Angel One", asOf: q.asOf || new Date().toISOString(), at: Date.now() };
      setLive(`${k.split("|")[0]}:${i.symbol}`, v); out.set(i.symbol, v);
    }
    if (out.size) console.log(`[live] Angel One quotes: ${out.size}/${want.size} priced`);
  } catch (e) { await angelFail(e); }
  return out;
}
// Daily bars for one stock (about a year), for the swing scan and charts
async function angelBars(x) {
  const user = await angelAccount(); if (!user) return null;
  const ex = x.exchange === "BSE" ? "BSE" : "NSE", t = (await angelTokens())[`${ex}:${x.symbol}`]; if (!t) return null;
  const to = istDay(), from = shiftDay(to, -380);
  try { return await asUser(user, () => brokers.angel.candles(ex, t, from, to)); } catch (e) { await angelFail(e); return null; }
}
// ---- Charts (TradingView Lightweight Charts in the page): candles from your Angel One account; daily charts fall back
// to the app's own NSE closing prices, then Yahoo. Shared cache: intraday 1 minute, daily 30 minutes.
const CHART_TF = { "1D": { interval: "FIVE_MINUTE", days: 6, lastDay: true, yahooRange: "5d", yahooInterval: "5m" }, "1W": { interval: "FIFTEEN_MINUTE", days: 8, yahooRange: "1mo", yahooInterval: "15m" }, "1M": { interval: "ONE_HOUR", days: 32, yahooRange: "3mo", yahooInterval: "60m" },
  "6M": { interval: "ONE_DAY", days: 185 }, "1Y": { interval: "ONE_DAY", days: 370 }, "5Y": { interval: "ONE_DAY", days: 1830 } };
const chartCache = new Map();
// bars → { t, o, h, l, c, v }; a missing open (older saved closes, some Yahoo rows) is the previous close
const ohlc = bars => bars.map((x, i) => { const o = x.o ?? x.p ?? bars[i - 1]?.c ?? x.c; return { t: x.t, o, h: Math.max(x.h ?? x.c, o, x.c), l: Math.min(x.l ?? x.c, o, x.c), c: x.c, v: x.v ?? null }; });
const inTime = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} took too long`)), ms).unref?.())]);
async function chartBars(symbol, exchange, tf) {
  const spec = CHART_TF[tf] || CHART_TF["6M"], daily = spec.interval === "ONE_DAY", key = `${exchange}:${symbol}:${tf}`, hit = chartCache.get(key);
  if (hit && Date.now() - hit.at < (!hit.data.bars.length ? 2 * 60e3 : daily ? 30 * 60e3 : 60e3)) return hit.data; // a failed try is remembered for 2 minutes
  // daily charts carry ~300 extra days so the 200-day average starts on the first visible day (and you can scroll back)
  const to = istDay(), from = shiftDay(to, -spec.days), fetchFrom = daily ? shiftDay(to, -Math.min(1990, spec.days + 300)) : from, notes = [];
  let bars = null, source = null;
  const user = await angelAccount();
  if (user) {
    const t = (await angelTokens())[`${exchange}:${symbol}`];
    if (!t) notes.push("Angel One: no instrument token for this stock");
    else {
      try { bars = await inTime(asUser(user, () => brokers.angel.candles(exchange, t, fetchFrom, to, spec.interval)), 9000, "Angel One"); source = "Angel One"; }
      catch (e) { notes.push(`Angel One: ${String(e.message).slice(0, 100)}`); if (e.loginRequired || e.rateLimited) await angelFail(e); }
    }
  } else notes.push(ANGEL_PRICES ? "Angel One not connected (Integrations → Angel One)" : "Angel One charts are off (ANGEL_PRICES=0)");
  if ((!bars || !bars.length) && daily) {
    const own = exchange === "NSE" ? await eodBars(symbol).catch(() => []) : [];
    const cut = Date.parse(`${fetchFrom}T00:00:00Z`) / 1000;
    if (own.length >= 20) { const b = own.filter(x => x.t >= cut); if (b.length >= 20 && (b.length > (spec.days * 0.6) || chartCooldown())) { bars = ohlc(b); source = "NSE closing prices (saved)"; } }
    if ((!bars || !bars.length) && !chartCooldown()) {
      try { const r = await inTime(fetchChart(symbol, { exchange, range: tf === "5Y" ? "10y" : "2y" }), 2500, "Yahoo"); bars = ohlc(r.bars); source = "Yahoo"; }
      catch (e) { notes.push(`Yahoo: ${String(e.message).slice(0, 80)}`); }
    }
    if ((!bars || !bars.length) && tf !== "5Y") { // the Sector tracker's saved daily history (2 years, Yahoo + NSE closes)
      const tb = (await readJson(trackerBarsFile(symbol, exchange), null))?.bars || [];
      if (tb.length >= 20) { const b = tb.filter(x => x.t >= cut); if (b.length >= 20) { bars = ohlc(b); source = "Saved daily prices (Sector tracker)"; } }
    }
  }
  if ((!bars || !bars.length) && !daily && !chartCooldown()) { // intraday without Angel One candles: Yahoo's 5-minute / 15-minute / hourly bars
    try { const r = await inTime(fetchChart(symbol, { exchange, range: spec.yahooRange, interval: spec.yahooInterval }), 3000, "Yahoo"), cut = Date.parse(`${from}T00:00:00Z`) / 1000; bars = ohlc(r.bars.filter(b => b.t >= cut)); source = `Yahoo (${spec.yahooInterval} bars, about 15 minutes late)`; }
    catch (e) { notes.push(`Yahoo: ${String(e.message).slice(0, 80)}`); }
  }
  if (bars?.length && spec.lastDay) { const d = t => new Date((t + 19800) * 1000).toISOString().slice(0, 10), last = d(bars.at(-1).t); bars = bars.filter(b => d(b.t) === last); }
  if (bars?.length && daily) { // one bar per trading day (saved closes can carry two stamps for a day), oldest first
    const cut = Date.parse(`${fetchFrom}T00:00:00Z`) / 1000, byDay = new Map();
    for (const b of bars) if (b.t >= cut) byDay.set(new Date((b.t + 19800) * 1000).toISOString().slice(0, 10), b);
    bars = [...byDay.values()].sort((a, b) => a.t - b.t);
  }
  const data = { bars: bars || [], source, interval: spec.interval, viewFrom: daily ? Date.parse(`${from}T00:00:00Z`) / 1000 : null, notes };
  chartCache.set(key, { at: Date.now(), data });
  if (chartCache.size > 400) chartCache.delete(chartCache.keys().next().value);
  return data;
}
// Your own levels for the chart: swing position (average, targets, stop), holdings average, valuation zone and fair value
async function chartLevels(symbol) {
  const out = [];
  try {
    const [sw, view, { rows }] = await Promise.all([swingView().catch(() => null), kiteHoldingsView().catch(() => null), computeRows()]);
    const p = sw?.positions?.find(x => x.symbol === symbol);
    if (p) {
      out.push({ price: p.avgPrice, label: `Swing avg ₹${p.avgPrice}`, kind: "avg" });
      for (const t of p.targets || []) if (!t.done) out.push({ price: t.price, label: `T${t.n} +${t.pct}%`, kind: "target" });
      if (p.stopLoss) out.push({ price: p.stopLoss, label: "Stop-loss", kind: "stop" });
    }
    const h = view?.holdings?.find(x => x.symbol === symbol);
    if (h && Number.isFinite(h.avgPrice) && (!p || Math.abs(h.avgPrice - p.avgPrice) > 0.01)) out.push({ price: Math.round(h.avgPrice * 100) / 100, label: `Holding avg ₹${Math.round(h.avgPrice * 100) / 100}`, kind: "hold" });
    const r = rows.find(x => String(x.symbol).toUpperCase() === symbol);
    if (r?.zoneLow && r?.zoneHigh) { out.push({ price: r.zoneLow, label: "Buy zone low", kind: "zone" }, { price: r.zoneHigh, label: "Buy zone high", kind: "zone" }); }
    if (r?.fairValue?.base) out.push({ price: r.fairValue.base, label: "Fair value (base)", kind: "fair" });
    const rules = (await readJson(rulesFile(), { rules: [] })).rules || [];
    for (const x of rules) if (x.active && x.symbol === symbol && (x.type === "above" || x.type === "below")) out.push({ price: x.value, label: `🔔 ${x.type === "above" ? "Above" : "Below"} ₹${x.value.toLocaleString("en-IN")}`, type: x.type, kind: "alert", id: x.id });
    // Sector tracker: the entry levels the tracker shows for this stock
    if ((await trackerSymbols()).has(symbol)) {
      const lv = await trackerLevelsFor(symbol, "NSE");
      if (lv) { out.push({ price: lv.trigger, label: `Breakout ₹${lv.trigger}`, kind: "target" }); if (lv.zone) out.push({ price: lv.zone[0], label: "Pull-back zone", kind: "zone" }, { price: lv.zone[1], label: "Pull-back zone", kind: "zone" }); out.push({ price: lv.stop, label: `Tracker stop ₹${lv.stop}`, kind: "stop" }); }
    }
  } catch { /* levels are optional */ }
  return out.filter(l => Number.isFinite(l.price) && l.price > 0);
}
// ---- Company logos (shared cache, public data): Wikidata (by ISIN / ticker) → Commons logo or the website's icon ----
// The browser only ever asks this app (/api/logo/SYM), so no outside site learns which stocks you look at.
// LOGOS=0 turns the outside lookups off (rows then show initials). Never on a page's critical path.
const LOGOS = process.env.LOGOS !== "0";
const logoFile = path.join(DATA_DIR, "logos.json");
let logoLastError = null, logoMem = null, logoBusy = false, logoPauseUntil = 0, logoSaveTimer = null, isinRev = null;
const logoQueue = new Set();
async function logoStore() { if (!logoMem) logoMem = await readJson(logoFile, {}); return logoMem; }
const logoFresh = e => !!e && Date.now() - e.at < (e.data ? 90 : e.none ? 21 : 1) * 864e5; // a found logo for 90 days, "none" for 21, an error for 1
function saveLogosSoon() { if (!logoSaveTimer) logoSaveTimer = setTimeout(async () => { logoSaveTimer = null; try { await writeJson(logoFile, logoMem); } catch (e) { console.warn(`[logos] save: ${e.message}`); } }, 3000); }
async function queueLogos(symbols) {
  if (!LOGOS) return; const st = await logoStore();
  for (const x of symbols) if (!logoFresh(st[x])) logoQueue.add(x);
  if (logoQueue.size && !logoBusy) runLogos().catch(e => console.warn(`[logos] ${e.message}`));
}
async function logoGet(url, ms = 8000) {
  const r = await fetch(url, { headers: { "User-Agent": "EquityWatchlist/5 (personal portfolio app; logo lookup)", Accept: "image/png,image/*;q=0.8" }, signal: AbortSignal.timeout(ms), redirect: "follow" });
  if (!r.ok) return null; const buf = Buffer.from(await r.arrayBuffer()), type = imageKind(buf), size = type ? imageSize(buf) : null;
  if (!type || (size && Math.min(size.w, size.h) < 24)) return null; // a 16 px icon (or the "no icon" globe) looks worse than initials
  return { type, buf };
}
// Company websites the app already learnt from Screener / Yahoo (used when Wikidata has none)
async function knownWebsites() {
  const out = new Map();
  try { for (const [sym, e] of Object.entries(await readFundamentals())) if (e?.website) out.set(String(sym).toUpperCase(), e.website); } catch { /* none */ }
  try { for (const [sym, e] of Object.entries(await readJson(screenerExtraFile, {}))) if (e?.website) out.set(String(sym).toUpperCase(), e.website); } catch { /* none */ }
  return out;
}
async function runLogos() {
  logoBusy = true;
  try {
    while (logoQueue.size && Date.now() > logoPauseUntil) {
      const batch = [...logoQueue].slice(0, 40); for (const x of batch) logoQueue.delete(x);
      if (!isinRev) { const m = await isinMaster(); if (Object.keys(m).length) isinRev = new Map(Object.entries(m).map(([isin, sym]) => [sym, isin])); }
      const items = batch.map(symbol => ({ symbol, isin: isinRev?.get(symbol) || null }));
      let found;
      try {
        const r = await fetch(process.env.LOGO_SPARQL_URL || WIKIDATA_SPARQL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json", "User-Agent": "EquityWatchlist/5 (personal portfolio app; logo lookup)" }, body: new URLSearchParams({ query: logoQuery(items), format: "json" }), signal: AbortSignal.timeout(25000) });
        if (r.status === 429 || r.status >= 500) { logoPauseUntil = Date.now() + 30 * 60e3; for (const x of batch) logoQueue.add(x); logoLastError = `Wikidata HTTP ${r.status} (paused 30 min)`; console.warn(`[logos] Wikidata HTTP ${r.status}: paused 30 min`); break; }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        found = parseLogoResult(await r.json(), items);
      } catch (e) { logoPauseUntil = Date.now() + 10 * 60e3; const st = await logoStore(); for (const x of batch) st[x] = { at: Date.now(), error: String(e.message).slice(0, 80) }; saveLogosSoon(); logoLastError = `Wikidata: ${errText(e)}`; console.warn(`[logos] lookup failed: ${errText(e)}`); break; }
      const st = await logoStore(), known = await knownWebsites();
      for (const sym of batch) {
        const f = found.get(sym), domain = (st[sym]?.manual && st[sym].domain) || (f?.web ? domainOf(f.web) : null) || (known.get(sym) ? domainOf(known.get(sym)) : null), tries = [];
        if (f?.logo) tries.push(["Wikimedia Commons", commonsPng(f.logo)]);
        if (domain && !process.env.LOGO_FAVICON_BASE) for (const h of [`https://www.${domain}`, `https://${domain}`]) tries.push([`${domain} app icon`, `${h}/apple-touch-icon.png`]);
        if (domain) tries.push([`${domain} icon`, `${process.env.LOGO_FAVICON_BASE || "https://www.google.com"}/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`]);
        let got = null, src = null;
        for (const [label, u] of tries) { if (!u) continue; try { got = await logoGet(u); } catch { got = null; } if (got) { src = label; break; } }
        const manual = st[sym]?.manual || undefined;
        st[sym] = got ? { at: Date.now(), domain, src, manual, type: got.type, data: got.buf.toString("base64") } : { at: Date.now(), domain, none: true, manual };
        await new Promise(r => setTimeout(r, 250));
      }
      saveLogosSoon();
      console.log(`[logos] ${batch.filter(x => st[x]?.data).length}/${batch.length} logos found`);
    }
  } finally { logoBusy = false; }
}

// ---- Live prices pushed by Angel One (SmartAPI WebSocket, market data only) while the market is open ----
// One connection follows up to 1,000 of the stocks you follow (swing positions and holdings first). Each change lands in
// the shared price cache within a second; the 3-minute refresh then skips those stocks (their price is fresh), so the
// public sites are asked far less. ANGEL_STREAM=0 turns it off; ANGEL_WS_URL points it elsewhere (tests).
const ANGEL_STREAM = ANGEL_PRICES && process.env.ANGEL_STREAM !== "0";
const streamSym = new Map(); // "NSE|token" -> symbol
let streamListAt = 0, streamOpenAt = 0, streamBusy = false, streamWhy = "starting", streamCheckedAt = null;
const angelStream = createAngelStream({
  flushMs: Number(process.env.ANGEL_FLUSH_MS) || 500, // how often ticks are passed on (the page gets them ~0.2 s later)
  auth: async ({ fresh }) => { const u = await angelAccount({ ignorePause: true }); if (!u) throw new Error("Angel One is not connected"); return asUser(u, () => brokers.angel.streamAuth({ fresh })); },
  onTicks: ticks => {
    for (const t of ticks) {
      const sym = streamSym.get(`${t.exchange}|${t.token}`); if (!sym) continue;
      const key = `${t.exchange}:${sym}`, prev = livePriceCache.get(key);
      setLive(key, { price: t.price, prevClose: t.prevClose > 0 ? t.prevClose : prev?.prevClose ?? null, low: prev?.low ?? null, high: prev?.high ?? null, dayOpen: t.open > 0 ? t.open : null, dayHigh: t.high > 0 ? t.high : null, dayLow: t.low > 0 ? t.low : null, volume: t.volume ?? null,
        source: "Angel One", stream: true, asOf: new Date(t.at > 1e12 && t.at < 4e12 ? t.at : Date.now()).toISOString(), at: Date.now() });
    }
  },
  log: m => console.log(`[angel-live] ${m}`)
});
// What to follow, most important first: swing positions, holdings, swing watchlist, then lists and favourites
async function streamItems() {
  const tiers = [[], [], [], []], tok = await angelTokens();
  await forEachUser(async () => {
    const [st, hold, act, wl] = await Promise.all([readJson(swingFile(), {}), readHoldStore(), activeSymbols(), readWatchlist().catch(() => [])]);
    const exOf = new Map(wl.map(x => [symOf(x), x.exchange === "BSE" ? "BSE" : "NSE"]));
    for (const p of st.positions || []) tiers[0].push([p.exchange === "BSE" ? "BSE" : "NSE", p.symbol]);
    for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) tiers[1].push([h.exchange === "BSE" ? "BSE" : "NSE", String(h.symbol).toUpperCase()]);
    for (const w of st.watch || []) tiers[2].push([w.exchange === "BSE" ? "BSE" : "NSE", w.symbol]);
    for (const sym of act) tiers[3].push([exOf.get(sym) || "NSE", sym]);
  });
  const out = [], seen = new Set(); streamSym.clear();
  for (const [ex, sym] of tiers.flat()) {
    const t = tok[`${ex}:${sym}`] || (ex === "BSE" ? tok[`NSE:${sym}`] : null), e2 = tok[`${ex}:${sym}`] ? ex : "NSE";
    if (!t || seen.has(`${e2}|${t}`)) continue; seen.add(`${e2}|${t}`); streamSym.set(`${e2}|${t}`, sym); out.push({ exchange: e2, token: t });
  }
  return out;
}
async function streamCheck() {
  if (!ANGEL_STREAM || streamBusy) return; streamBusy = true;
  try {
    streamCheckedAt = new Date().toISOString();
    if (!marketIsOpen()) { streamWhy = "market-closed"; if (angelStream.running() && Date.now() - streamOpenAt > 10 * 60e3) { angelStream.stop(); console.log("[angel-live] market closed: feed stopped"); } return; }
    streamOpenAt = Date.now();
    if (!(await angelAccount({ ignorePause: true }))) { streamWhy = "no-account"; if (angelStream.running()) angelStream.stop(); return; }
    streamWhy = "ok";
    if (!angelStream.running() || Date.now() - streamListAt > 120e3) { streamListAt = Date.now(); angelStream.setTokens(await streamItems()); }
    if (!angelStream.running()) angelStream.start();
  } catch (e) { streamWhy = `error: ${e.message}`; console.warn(`[angel-live] ${e.message}`); }
  finally { streamBusy = false; }
}
if (ANGEL_STREAM) { setInterval(() => streamCheck(), 30e3).unref(); setTimeout(() => streamCheck(), 4000).unref(); }
const streamView = () => ({ enabled: ANGEL_STREAM, ...angelStream.status(), why: ANGEL_STREAM ? streamWhy : "off", checkedAt: streamCheckedAt, instruments: angelTok ? Object.keys(angelTok.map || {}).length : 0 });

// Marks on the chart: results, dividends, bonuses / splits, order wins and your own swing buys and sells
const chartLinesFile = () => userFile("chart-lines.json");
async function chartMarks(symbol) {
  try {
    const [corp, divCache, ord, st] = await Promise.all([corpEvents(), readJson(dividendsFile, {}), readJson(ordersFile, { orders: [] }), readJson(swingFile(), {})]);
    return chartEvents(symbol, { today: istDay(), corp, divs: divCache[symbol]?.events || [], orders: ord.orders || [], ledger: buildLedger(st.positions || [], st.closed || []).entries });
  } catch (e) { console.warn(`[chart] events for ${symbol}: ${e.message}`); return []; }
}
// Kite (Zerodha) LTP for many stocks in one request, when "kite" is in PRICE_SOURCES: exactly what the watchlist
// Refresh does. Used first by every live path (Swing page, ⟳, the 3-minute refresh, Favourites, Market today).
let kiteDownUntil = 0, kiteDownWhy = null;
async function batchKite(items) {
  const out = new Map(); if (!KITE_PRICES || kiteDownUntil > Date.now()) return out;
  const nse = [...new Set(items.filter(i => (i.exchange || "NSE") === "NSE" && /^[A-Z0-9&-]{1,20}$/.test(i.symbol || "")).map(i => i.symbol))]; if (!nse.length) return out;
  let kc = null, user = currentUser();
  if (user) kc = await anyKiteWithSession().catch(() => null);
  else await forEachUser(async () => { if (!kc) { const c = await anyKiteWithSession().catch(() => null); if (c) { kc = c; user = currentUser(); } } }); // background run: any account logged in to Kite
  if (!kc) return out;
  try {
    const ltp = await asUser(user, async () => { const m = new Map(); for (let i = 0; i < nse.length; i += 200) for (const [k, v] of await kc.ltp(nse.slice(i, i + 200))) m.set(k, v); return m; });
    const now = new Date().toISOString();
    for (const it of items) {
      const p = ltp.get(it.symbol); if (!(p > 0)) continue;
      const k = `${it.exchange || "NSE"}:${it.symbol}`, prev = livePriceCache.get(k);
      const v = { price: Number(p.toFixed(2)), prevClose: prev?.prevClose ?? null, low: prev?.low ?? null, high: prev?.high ?? null, source: "Kite", asOf: now, at: Date.now() };
      setLive(k, v); out.set(it.symbol, v);
    }
    if (out.size) console.log(`[live] Kite LTP (one request): ${out.size}/${nse.length} priced`);
  } catch (e) {
    kiteDownWhy = e.loginRequired ? "login required (Integrations → Zerodha)" : errText(e).slice(0, 100); kiteDownUntil = Date.now() + (e.loginRequired ? 15 : 3) * 60e3;
    console.warn(`[live] Kite LTP unavailable: ${kiteDownWhy}`);
  }
  return out;
}
let batchYahooAt = 0;
async function batchYahoo(items, { minGapMs = 20e3 } = {}) {
  const out = new Map(), list = items.filter(i => /^[A-Z0-9&-]{1,20}$/.test(i.symbol || ""));
  if (!list.length || !PRICE_SOURCES.includes("yahoo") || yahooCooldown() > Date.now() || Date.now() - batchYahooAt < minGapMs && minGapMs > 0) return out;
  batchYahooAt = Date.now();
  try {
    const qs = await yahooQuotes(list.map(i => ({ symbol: i.symbol, exchange: i.exchange || "NSE" })));
    for (const i of list) {
      const q = qs.get(i.symbol); if (!(q?.price > 0)) continue;
      if (i.last > 0 && Math.abs(q.price / i.last - 1) > 0.4) continue; // 40% off the last price: wrong instrument
      const v = { price: q.price, prevClose: Number.isFinite(q.pChange) ? Number((q.price / (1 + q.pChange / 100)).toFixed(2)) : null, low: q.low52 ?? null, high: q.high52 ?? null, source: "Yahoo", asOf: q.time || null, at: Date.now() };
      setLive(`${i.exchange || "NSE"}:${i.symbol}`, v); out.set(i.symbol, v);
    }
    if (out.size) console.log(`[live] Yahoo quote (one request): ${out.size}/${list.length} priced`);
  } catch (e) { console.log(`[live] Yahoo quote (one request) failed: ${errText(e).slice(0, 120)}`); }
  return out;
}
async function livePrices(items, maxAgeMs = LIVE_MAX_AGE(), { budgetMs = 1500 } = {}) {
  const out = new Map(), need = [], lateNeed = [], stale = [], deadline = Date.now() + budgetMs; // one time budget for the whole call
  for (const it of items) {
    const c = livePriceCache.get(`${it.exchange || "NSE"}:${it.symbol}`);
    if (c) { out.set(it.symbol, c); if (Date.now() - c.at >= maxAgeMs) stale.push(it); }
    else if (liveTried.has(`${it.exchange || "NSE"}:${it.symbol}`)) { lateNeed.push(it); if (!livePending.has(`${it.exchange || "NSE"}:${it.symbol}`) && Date.now() - liveTried.get(`${it.exchange || "NSE"}:${it.symbol}`) >= maxAgeMs) stale.push(it); } // asked before and still no price: do not wait again
    else need.push(it);
  }
  // one combined Yahoo quote request first (as the Refresh prices button does); per-stock fetches only for the rest
  if (need.length || stale.length) {
    const batch = batchAngel([...need, ...stale]).then(a => batchKite([...need, ...stale].filter(i => !a.has(i.symbol))).then(k => new Map([...a, ...k]))).then(k => { for (const [sym, v] of k) if (need.some(i => i.symbol === sym)) out.set(sym, v); return batchYahoo([...need, ...stale].filter(i => !k.has(i.symbol)), { minGapMs: maxAgeMs === 0 ? 0 : 20e3 }).then(y => new Map([...k, ...y])); }), got = need.length && budgetMs > 0 ? await Promise.race([batch, new Promise(r => setTimeout(() => r(new Map()), Math.max(0, deadline - Date.now())))]) : new Map();
    for (const [sym, v] of got) out.set(sym, v);
    batch.then(g => { for (const it of stale) if (!g.has(it.symbol)) fetchLiveQuote(it).catch(() => {}); }).catch(() => {});
  }
  let pending = items.filter(i => out.has(i.symbol) && livePending.has(`${i.exchange || "NSE"}:${i.symbol}`)).length;
  if (need.length || lateNeed.length) {
    const jobs = need.filter(i => !out.has(i.symbol)).map(i => fetchLiveQuote(i).then(v => { if (v) out.set(i.symbol, v); }).catch(() => {}));
    if (jobs.length) await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, Math.max(0, deadline - Date.now())))]);
    const still = [...need.filter(i => !out.has(i.symbol)), ...lateNeed]; pending += still.filter(i => livePending.has(`${i.exchange || "NSE"}:${i.symbol}`)).length;
    if (still.length) { // meanwhile: the newest saved price we have anywhere, marked with its date
      const [stocks, view, last, fund, etfBars] = await Promise.all([readWatchlist(), kiteHoldingsView().catch(() => ({ holdings: [] })), readJson(lastPricesFile, {}), readFundamentals(), readJson(etfBarsFile, {})]);
      const when = t => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
      for (const i of still) {
        const ex = i.exchange || "NSE", st = stocks.find(x => symOf(x) === i.symbol), h = view.holdings.find(x => x.symbol === i.symbol), lp = last[`${ex}:${i.symbol}`], f = fund[i.symbol], eb = etfBars[`${ex}:${i.symbol}`]?.bars?.at(-1);
        const cands = [
          st?.price > 0 && { price: st.price, t: Date.parse(st.priceAt || "") || 0, label: "saved price" },
          lp?.price > 0 && { price: lp.price, t: lp.at || 0, label: `last ${lp.source} price` },
          f?.price > 0 && { price: f.price, t: Date.parse(f.priceDate || f.asOf || "") || 0, label: "price in the valuation data" },
          eb?.c > 0 && { price: eb.c, t: (eb.t || 0) * 1000, label: "last close in the price history" },
          h?.syncPrice > 0 && { price: h.syncPrice, t: 0, label: "last broker sync" }
        ].filter(Boolean).sort((a, b) => b.t - a.t);
        const c = cands[0];
        if (c) out.set(i.symbol, { price: c.price, prevClose: null, source: `${c.label}${c.t ? ` (${when(c.t)})` : ""}`, at: Date.now(), stale: true });
      }
    }
  }
  out.pending = pending;
  return out;
}
// One price store for every screen. Whatever the live path fetched (Swing page, header refresh, the minute timer,
// Get valuation) sits in livePriceCache; this copies any quote newer than the saved one into this account's watchlist,
// so Valuation, Home, Portfolio and Swing always show the same price. Returns the (possibly updated) watchlist.
const liveTime = q => Math.min(Date.parse(q.asOf || "") || q.at || 0, q.at || Date.now());
async function syncLivePrices() {
  const stocks = await readWatchlist(), patch = new Map(), bySource = {};
  for (const x of stocks) {
    const sym = symOf(x); if (!sym) continue;
    const q = livePriceCache.get(`${x.exchange || "NSE"}:${sym}`);
    if (!q || q.stale || !(q.price > 0)) continue;
    let saved = Date.parse(x.priceAt || "") || 0; if (saved > Date.now() + 60e3) saved = 0; // a bad future stamp must not freeze the price
    const t = liveTime(q);
    if (t <= saved) continue;
    if (/google|screener/i.test(q.source) && x.price > 0 && Math.abs(q.price / x.price - 1) > 0.4) continue; // scraped page resolved the wrong instrument
    const hasRange = q.low > 0 && q.high > 0;
    patch.set(x.id, { price: q.price, ...(hasRange ? { low: q.low, high: q.high, rangeUpdated: new Date().toISOString() } : { low: x.low > 0 ? Math.min(x.low, q.price) : q.price, high: x.high > 0 ? Math.max(x.high, q.price) : q.price }), prevClose: q.prevClose ?? x.prevClose ?? null, priceAt: new Date(t).toISOString(), priceSource: q.source, feedStatus: "Price refreshed", updated: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) });
    bySource[q.source] = (bySource[q.source] || 0) + 1;
  }
  if (!patch.size) return { stocks, changed: 0, bySource };
  const next = await withWatchlistLock(async () => {
    const fresh = await readWatchlist(); // re-read right before writing so an edit made meanwhile is not lost
    const nx = fresh.map(x => (patch.has(x.id) ? { ...x, ...patch.get(x.id) } : x));
    await persistWatchlist(nx, fresh); return nx;
  });
  return { stocks: next, changed: patch.size, bySource };
}
// A quote is "fresh" when its market timestamp is within 3 minutes (or the market is closed); NSE counts as fresh.
function isFresh(q) { if (!q) return false; if (q.source === "NSE" || q.source === "Angel One") return true; if (!marketIsOpen()) return !!q.asOf || q.source !== "Screener"; return !!q.asOf && Date.now() - Date.parse(q.asOf) < 3 * 60e3; }
function pickFresher(a, b) { if (!a) return b; const ta = Date.parse(a.asOf || "") || 0, tb = Date.parse(b.asOf || "") || 0; return tb > ta ? b : a; }
// Profit after tax if every position were sold now: charges add up per position; tax is worked out once for the whole
// portfolio, so a loss in one stock offsets gains in another and the ₹1.25 L LTCG exemption is used only once.
function portfolioPat(list, exemptLeft, charges) {
  if (!list.length) return null;
  const sum = k => list.reduce((s, e) => s + k(e), 0);
  const gross = sum(e => e.gross), stt = sum(e => e.charges.stt), other = sum(e => e.charges.total - e.charges.stt);
  let st = sum(e => e.shortTerm.gain), lt = sum(e => e.longTerm.gain);
  if (st < 0) { lt += st; st = 0; } lt = Math.max(0, lt);
  const exemptUsed = Math.min(lt, exemptLeft), stTax = st * TAX_RULES.stRate, ltTax = (lt - exemptUsed) * TAX_RULES.ltRate, cess = (stTax + ltTax) * (charges.cessPct ?? 4) / 100;
  const tax = stTax + ltTax + cess, net = gross - stt - other - tax, R = v => Math.round(v);
  return { positions: list.length, sellValue: R(sum(e => e.sellValue)), gross: R(gross), stt: R(stt), otherCharges: R(other), stGain: R(st), ltGain: R(lt), exemptUsed: R(exemptUsed), stTax: R(stTax), ltTax: R(ltTax), cess: R(cess), tax: R(tax), net: R(net), keepPct: gross > 0 ? Math.round(net / gross * 1000) / 10 : null };
}
// Booked profit after charges and tax, per financial year (the ₹1.25L LTCG exemption applies once per year).
function realisedAfterTax(closed, charges) {
  const tx = swingTaxRows(closed); let ch = 0;
  for (const t of closed) { const e = sellTaxEstimate({ lots: Array.isArray(t.lots) && t.lots.length ? t.lots : [{ qty: t.qty, price: t.buyAvg, at: t.openedAt || t.closedAt }], sellPrice: t.sellPrice, sellDate: t.closedAt, ltExemptLeft: 0, charges }); if (e) ch += e.charges.total; }
  const tax = tx.years.reduce((s, y) => s + y.tax, 0) * (1 + (charges.cessPct ?? 4) / 100), gross = closed.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
  return { gross: Math.round(gross), charges: Math.round(ch), tax: Math.round(tax), net: Math.round(gross - ch - tax) };
}
// Alerts to the phone (Telegram), in the background: a slow or failing Telegram never holds up the app.
function phonePush(fresh) {
  const user = currentUser();
  (async () => {
    const cfg = await readJson(U.notifyFile, {});
    try { const n = await pushAlerts(cfg, fresh); if (n) await writeJson(U.notifyFile, { ...cfg, lastSent: new Date().toISOString(), lastError: null }); }
    catch (e) { console.error(`[telegram] ${user?.username}: ${e.message}`); await writeJson(U.notifyFile, { ...cfg, lastError: e.message, lastErrorAt: new Date().toISOString() }); }
  })().catch(() => {});
}
// ---- Alerts you set yourself, event heads-ups, and Telegram digests ----
const rulesFile = () => userFile("price-rules.json");
const userLocks = new Map(); // one rules / alerts update at a time per account
function withUserLock(fn) { const u = currentUser(), prev = userLocks.get(u.id) || Promise.resolve(); const run = prev.catch(() => {}).then(fn); userLocks.set(u.id, run.catch(() => {})); return run; }
// New alerts into the account's alert list (once per key), the open page (live stream) and Telegram
async function fireEvents(evs) {
  if (!evs.length) return [];
  const store = await readJson(U.alertsFile, { state: {}, events: [] }), have = new Set(store.events.map(e => e.key).filter(Boolean));
  const fresh = evs.filter(e => !e.key || !have.has(e.key)); if (!fresh.length) return [];
  await writeJson(U.alertsFile, { ...store, events: mergeEvents(store.events, fresh) });
  console.log(`[alerts] ${currentUser().username}: ${fresh.map(e => e.title).join(" | ")}`);
  phonePush(fresh); notifyUser(currentUser().id, "alert", { count: fresh.length, titles: fresh.map(e => e.title).slice(0, 3) });
  return fresh;
}
const rulesIndex = new Map(); // symbol -> Set of users with an active live rule on it
async function loadRulesIndex() {
  rulesIndex.clear();
  await forEachUser(async () => { const u = currentUser(); for (const r of (await readJson(rulesFile(), { rules: [] })).rules || []) if (r.active && RULE_TYPES[r.type]?.live) (rulesIndex.get(r.symbol) || rulesIndex.set(r.symbol, new Map()).get(r.symbol)).set(u.id, u); });
}
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => loadRulesIndex().catch(() => {}), 2000).unref();
const range52 = new Map(); // symbol -> { day, hi, lo } from our end-of-day history (yesterday and before)
async function hiLo52(sym) {
  const day = istDay(), c = range52.get(sym); if (c?.day === day) return c;
  const bars = (await eodBars(sym)).filter(b => new Date(b.t * 1000).toISOString().slice(0, 10) < day).slice(-252);
  const v = bars.length >= 100 ? { day, hi: Math.max(...bars.map(b => b.h ?? b.c)), lo: Math.min(...bars.map(b => b.l ?? b.c)) } : { day, hi: null, lo: null };
  range52.set(sym, v); return v;
}
// Swing stop-losses on the live feed: a held stock that comes within the near-stop band of its stop (or through it)
// runs that user's swing check at once (at most once a minute) instead of waiting for the 5-minute round.
const stopIndex = new Map(); // SYMBOL -> Map(userId -> { user, stop })
async function loadStopIndex() {
  const next = new Map();
  await forEachUser(async () => { const u = currentUser(); for (const p of (await readJson(swingFile(), {})).positions || []) if (p.stopLoss > 0) (next.get(p.symbol) || next.set(p.symbol, new Map()).get(p.symbol)).set(u.id, { user: u, stop: p.stopLoss }); });
  stopIndex.clear(); for (const [k, v] of next) stopIndex.set(k, v);
}
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => loadStopIndex().catch(() => {}), 2500).unref();
setInterval(() => loadStopIndex().catch(() => {}), 10 * 60e3).unref();
const stopCheckedAt = new Map(); // userId -> last check
priceBus.on("quote", (key, q) => {
  const sym = key.slice(key.indexOf(":") + 1), users = stopIndex.get(sym); if (!users?.size || q.stale || !(q.price > 0)) return;
  for (const [uid, x] of users) {
    if (q.price > x.stop * (1 + SWING_DEFAULTS.nearPct / 100) || Date.now() - (stopCheckedAt.get(uid) || 0) < 60e3) continue;
    stopCheckedAt.set(uid, Date.now());
    asUser(x.user, () => swingView()).catch(e => console.error(`[swing] stop check: ${e.message}`));
  }
});
const ruleCheckedAt = new Map(); // live-feed prices change every second: check a stock's alerts at most every 5 s
priceBus.on("quote", (key, q) => {
  const sym = key.slice(key.indexOf(":") + 1), users = rulesIndex.get(sym); if (!users?.size || q.stale || !(q.price > 0)) return;
  if (q.stream) { if (Date.now() - (ruleCheckedAt.get(key) || 0) < 5000) return; ruleCheckedAt.set(key, Date.now()); }
  for (const u of users.values()) asUser(u, () => withUserLock(async () => {
    const st = await readJson(rulesFile(), { rules: [] }), day = istDay(), hl = await hiLo52(sym), evs = []; let changed = false;
    st.rules = (st.rules || []).map(r => { if (r.symbol !== sym) return r; const x = checkLiveRule(r, { price: q.price, prevClose: q.prevClose, high: hl.hi, low: hl.lo }, day); if (!x) return r; changed = true; evs.push(x.event); return x.rule; });
    if (changed) { await writeJson(rulesFile(), st); await fireEvents(evs); loadRulesIndex().catch(() => {}); }
  })).catch(e => console.error(`[rules] ${e.message}`));
});
// Chart rules (volume, golden cross, 200-DMA, 52-week on the close): once a day, after the NSE end-of-day file
async function checkEodRules() {
  await forEachUser(() => withUserLock(async () => {
    const st = await readJson(rulesFile(), { rules: [] }); if (!(st.rules || []).some(r => r.active && RULE_TYPES[r.type]?.eod)) return;
    const day = istDay(), evs = []; let changed = false;
    for (let i = 0; i < st.rules.length; i++) { const r = st.rules[i]; if (!r.active || !RULE_TYPES[r.type]?.eod || RULE_TYPES[r.type]?.live && r.type !== "high52" && r.type !== "low52") continue; const x = checkEodRule(r, await eodBars(r.symbol), day); if (x) { st.rules[i] = x.rule; evs.push(x.event); changed = true; } }
    if (changed) { await writeJson(rulesFile(), st); await fireEvents(evs); }
  }));
}
// ---- Holding alerts: profit / loss levels on what you hold, per account (holdalerts.mjs) ----
// holding-alerts.json = { rules, fired: { holdKey: state }, autoSync: true, syncLog: { accountId: { at, ok, error } } }
const holdAlertsFile = () => userFile("holding-alerts.json");
let holdIndexDirty = true;
async function holdAccounts() {
  const [store, hs] = await Promise.all([readHoldStore(), readJson(taxHoldersFile(), { holders: {} })]);
  return Object.entries(store.accounts || {}).map(([id, a]) => ({ id, label: a.label || id, broker: brokerOf(a), owner: hs.holders?.[id] || null, syncedAt: a.syncedAt || null, via: a.via || null, slot: a.slot || null, imported: isImportedAcct(a), holdings: a.holdings || [] }));
}
function holdQuote(sym, ex = "NSE") {
  const other = ex === "BSE" ? "NSE" : "BSE";
  for (const k of [`${ex}:${sym}`, `${other}:${sym}`]) { const q = livePriceCache.get(k) || lastPrices.get(k); if (q?.price > 0) return { price: q.price, prevClose: q.prevClose ?? null, asOf: q.asOf || q.at || null }; }
  return null;
}
// One look for the signed-in user. dry: work out the status only (the page); quiet: a new or edited rule starts from
// where each stock is now, so levels already passed are not alerted.
async function runHoldAlerts({ dry = false, quiet = false } = {}) {
  return withUserLock(async () => {
    const st = await readJson(holdAlertsFile(), { rules: [], fired: {} }); if (!(st.rules || []).length) return { status: [], events: [] };
    const accounts = await holdAccounts(), quoteOf = (sym, ex) => holdQuote(sym, ex) || (() => { for (const a of accounts) for (const h of a.holdings) if (h.symbol === sym && h.lastPrice > 0) return { price: h.lastPrice, prevClose: null }; return null; })();
    const r = checkHoldAlerts(st.rules, accounts, quoteOf, st.fired || {}, { day: istDay(), quiet });
    if (dry) return { status: r.status, events: [] };
    st.fired = r.fired; st.lastCheck = new Date().toISOString(); await writeJson(holdAlertsFile(), st);
    if (r.events.length) await fireEvents(r.events);
    return { status: r.status, events: r.events };
  });
}
// symbol → users with an active holding alert covering it (rebuilt every 10 minutes and after a save or a sync)
const holdIndex = new Map();
async function loadHoldIndex() {
  const next = new Map();
  await forEachUser(async () => {
    const u = currentUser(), st = await readJson(holdAlertsFile(), { rules: [] }), rules = (st.rules || []).filter(r => r.active); if (!rules.length) return;
    const accounts = await holdAccounts();
    for (const r of rules) for (const h of ruleHoldings(r, accounts)) (next.get(h.symbol) || next.set(h.symbol, new Map()).get(h.symbol)).set(u.id, u);
  });
  holdIndex.clear(); for (const [k, v] of next) holdIndex.set(k, v); holdIndexDirty = false;
}
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => loadHoldIndex().catch(() => {}), 3000).unref();
setInterval(() => { if (holdIndexDirty || marketIsOpen()) loadHoldIndex().catch(() => {}); }, 10 * 60e3).unref();
const holdCheckedAt = new Map(); // userId → last live check (at most every 10 s per user)
priceBus.on("quote", (key, q) => {
  const sym = key.slice(key.indexOf(":") + 1), users = holdIndex.get(sym); if (!users?.size || q.stale || !(q.price > 0)) return;
  for (const [uid, u] of users) {
    if (Date.now() - (holdCheckedAt.get(uid) || 0) < 10e3) continue; holdCheckedAt.set(uid, Date.now());
    asUser(u, () => runHoldAlerts()).catch(e => console.error(`[holdalerts] ${e.message}`));
  }
});
// Every minute while the market is open: a look with the latest prices (covers stocks without a live feed). Every 15
// minutes: refresh the holdings of the API-connected accounts (Dhan, Angel One, Groww, INDmoney) these alerts watch,
// so today's swing buys and new average prices are picked up. Zerodha refreshes when you sync it (its login is daily).
setInterval(() => {
  if (!marketIsOpen()) return;
  forEachUser(async () => { const st = await readJson(holdAlertsFile(), { rules: [] }); if ((st.rules || []).some(r => r.active)) await runHoldAlerts(); }).catch(e => console.error(`[holdalerts] ${e.message}`));
}, 60e3).unref();
// Sync one stored account from its broker (Zerodha through its Kite card; the others through their API or MCP login).
// Imported CSV accounts can't be synced. → { id, label, ok, error?, skipped? }
async function syncStoredAccount(a) {
  const out = { id: a.id, label: a.label, at: new Date().toISOString() };
  try {
    if (a.imported) return { ...out, ok: false, skipped: true, error: "imported from a file: import a new one to update it" };
    if (a.broker === "zerodha") {
      const slot = a.slot || "main", kc = await kiteFor(slot);
      if (!kc.config.enabled || !(await kc.hasSession())) return { ...out, ok: false, error: "Zerodha login expired: log in again on Connect brokers" };
      const sl = (await kiteSlotList()).find(x => x.id === slot); await syncKiteSlot(kc, slot, sl?.label || null);
      return { ...out, ok: true };
    }
    const viaMcpFlag = a.via === "mcp" && !!brokerMcp[a.broker], client = viaMcpFlag ? brokerMcp[a.broker] : brokers[a.broker];
    if (!client) return { ...out, ok: false, error: "this broker isn't connected here" };
    await syncBrokerAccount(client, { viaMcpFlag, expectKey: a.id });
    return { ...out, ok: true };
  } catch (e) { return { ...out, ok: false, error: e.loginRequired ? "login expired: log in again on Connect brokers" : String(e.message || e).slice(0, 160) }; }
}
async function refreshHoldAccounts({ force = false } = {}) {
  const st = await readJson(holdAlertsFile(), { rules: [] }); if (!force && (st.autoSync === false || !(st.rules || []).some(r => r.active))) return [];
  const accounts = await holdAccounts(), want = new Set(); for (const r of (st.rules || []).filter(x => x.active)) for (const a of accounts) if (r.accounts === "all" || r.accounts.includes(a.id)) want.add(a.id);
  const out = [];
  for (const a of accounts.filter(x => want.has(x.id) && x.broker !== "zerodha" && !x.imported && (brokers[x.broker] || brokerMcp[x.broker]))) {
    const r = await syncStoredAccount(a); out.push({ id: r.id, at: r.at, ok: r.ok, ...(r.error ? { error: r.error } : {}) });
  }
  if (out.length) await withUserLock(async () => { const s2 = await readJson(holdAlertsFile(), { rules: [] }); s2.syncLog = { ...(s2.syncLog || {}), ...Object.fromEntries(out.map(o => [o.id, o])) }; await writeJson(holdAlertsFile(), s2); });
  return out;
}
setInterval(() => { if (marketIsOpen()) forEachUser(async () => { if ((await refreshHoldAccounts()).some(o => o.ok)) await runHoldAlerts(); }).catch(e => console.error(`[holdalerts] sync: ${e.message}`)); }, 15 * 60e3).unref();
async function holdAlertsView() {
  const [st, accounts, live] = await Promise.all([readJson(holdAlertsFile(), { rules: [], fired: {} }), holdAccounts(), runHoldAlerts({ dry: true })]);
  return { rules: (st.rules || []).map(r => ({ ...r, summary: describeHoldRule(r) })), defaults: HOLD_DEFAULTS, autoSync: st.autoSync !== false, lastCheck: st.lastCheck || null,
    accounts: accounts.map(a => ({ id: a.id, label: a.label, broker: a.broker, owner: a.owner, holdings: a.holdings.filter(h => h.qty > 0).length, syncedAt: a.syncedAt, autoRefresh: a.broker !== "zerodha", sync: st.syncLog?.[a.id] || null })),
    status: live.status.map(x => ({ id: x.rule.id, rows: x.rows.slice(0, 120) })), marketOpen: marketIsOpen() };
}

// Everything you track with its upcoming events (shared by the Home panel, heads-up alerts and the digests)
// What this login holds, swing-trades and watches: { where: Map sym → Set(tags), qty: Map sym → shares, names, prices }
async function trackedStocks() {
  const [stocks, sw, hold] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), readHoldStore()]);
  const where = new Map(), qty = new Map(), prices = new Map();
  const tag = (sym, t) => { if (!sym) return; sym = String(sym).toUpperCase(); (where.get(sym) || where.set(sym, new Set()).get(sym)).add(t); };
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) { tag(h.symbol, "holding"); const k = String(h.symbol).toUpperCase(); qty.set(k, (qty.get(k) || 0) + (Number(h.qty) || 0)); }
  for (const p of sw.positions || []) { tag(p.symbol, "swing"); qty.set(p.symbol, (qty.get(p.symbol) || 0) + p.qty); }
  for (const w of sw.watch || []) tag(w.symbol, "swing watchlist");
  for (const x of stocks) tag(symOf(x), "watchlist");
  const names = new Map([...stocks.map(x => [symOf(x), x.company]), ...(sw.positions || []).map(p => [p.symbol, p.name])]);
  for (const x of stocks) if (x.price > 0) prices.set(symOf(x), x.price);
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.lastPrice > 0 && !prices.has(String(h.symbol).toUpperCase())) prices.set(String(h.symbol).toUpperCase(), h.lastPrice);
  return { where, qty, names, prices };
}
// ---- Sector tracker (sectortracker.mjs): your sector-wise lists, matched to symbols, with trend and entry levels per stock ----
// Per login: tracker.json { groups: [{ id, title, items: [{ id, input, symbol, exchange, name, status, candidates }] }] }.
// Daily history: the saved NSE closes when there is a year of them, else Yahoo's 2 years, kept in DATA_DIR/tracker-bars
// (public data) and fetched in the background one stock at a time; a page never waits for it.
const trackerFile = () => userFile("tracker.json");
const trackerBarsDir = path.join(DATA_DIR, "tracker-bars"), trackerBarsFile = (sym, ex) => path.join(trackerBarsDir, `${ex}_${sym.replace(/[^A-Z0-9&-]/gi, "_")}.json`);
const trackerQueue = new Set(); let trackerFilling = null;
const tid = () => Math.random().toString(36).slice(2, 10);
async function trackerSymbols(ex = null) { const t = await readJson(trackerFile(), { groups: [] }); return new Set(t.groups.flatMap(g => g.items).filter(i => i.symbol && (!ex || i.exchange === ex)).map(i => i.symbol)); }
function fillTrackerBars() {
  if (trackerFilling) return trackerFilling;
  trackerFilling = (async () => {
    while (trackerQueue.size) {
      if (chartCooldown()) break;
      const key = trackerQueue.values().next().value; trackerQueue.delete(key);
      const [ex, sym] = key.split(":");
      try { const r = await fetchChart(sym, { exchange: ex, range: "2y" }); if (r?.bars?.length) await writeJson(trackerBarsFile(sym, ex), { at: Date.now(), bars: r.bars.map(b => ({ t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v })) }); else await writeJson(trackerBarsFile(sym, ex), { at: Date.now(), bars: [], error: "no history" }); }
      catch (e) { await writeJson(trackerBarsFile(sym, ex), { at: Date.now(), bars: [], error: String(e.message).slice(0, 120) }).catch(() => {}); }
      await new Promise(r => setTimeout(r, Number(process.env.TRACKER_SPACING_MS ?? 1500)));
    }
  })().finally(() => { trackerFilling = null; });
  return trackerFilling;
}
// daily bars for one stock from what is saved (never waits on an outside site); queues a background fetch when short
async function trackerBars(sym, ex) {
  const own = ex === "NSE" ? splitAdjust(await eodBars(sym).catch(() => [])) : [];
  const cached = await readJson(trackerBarsFile(sym, ex), null);
  if (own.length >= 220) return { bars: own, source: "NSE closes" };
  const stale = !cached || Date.now() - (cached.at || 0) > (cached.bars?.length ? 20 * 3600e3 : 6 * 3600e3);
  if (stale && process.env.TRACKER_FETCH !== "0") { trackerQueue.add(`${ex}:${sym}`); fillTrackerBars(); }
  let bars = cached?.bars || [];
  if (own.length && bars.length) { const lastT = bars.at(-1).t; bars = [...bars, ...own.filter(b => b.t > lastT + 3600)]; } else if (!bars.length) bars = own;
  return { bars, source: cached?.bars?.length ? "Yahoo + NSE closes" : own.length ? "NSE closes" : null, pending: stale && process.env.TRACKER_FETCH !== "0", error: cached?.error || null };
}
async function trackerLevelsFor(sym, ex) { const { bars } = await trackerBars(sym, ex), live = livePriceCache.get(`${ex}:${sym}`); return entryLevels(bars, live && live.at > (bars.at(-1)?.t || 0) * 1000 ? live.price : null); }
async function trackerView() {
  const t = await readJson(trackerFile(), { groups: [] }); let pending = 0;
  { // items matched before v5.90.1 could carry the NSE series ("STLTECH-BE"): use the bare symbol
    let fixed = false; for (const g of t.groups) for (const it of g.items) if (it.symbol && it.exchange !== "BSE" && cleanSymbol(it.symbol) !== it.symbol) { it.symbol = cleanSymbol(it.symbol); fixed = true; }
    if (fixed) await withUserLock(async () => { const cur = await readJson(trackerFile(), { groups: [] }); for (const g of cur.groups) for (const it of g.items) if (it.symbol && it.exchange !== "BSE") it.symbol = cleanSymbol(it.symbol); await writeJson(trackerFile(), cur); });
  }
  const groups = [];
  for (const g of t.groups) {
    const rows = [];
    for (const it of g.items) {
      let levels = null, source = null, day = null, fetching = false, noHistory = null;
      if (it.symbol) {
        const b = await trackerBars(it.symbol, it.exchange); if (b.pending && b.bars.length < 25) { pending++; fetching = true; } else if (b.bars.length < 25) noHistory = b.error || "no daily prices found";
        const live = livePriceCache.get(`${it.exchange}:${it.symbol}`), fresh = live && live.at > (b.bars.at(-1)?.t || 0) * 1000;
        levels = entryLevels(b.bars, fresh ? live.price : null); source = b.source;
        if (live?.prevClose > 0 && live.price > 0) day = Math.round((live.price / live.prevClose - 1) * 1000) / 10; else if (b.bars.length >= 2) day = Math.round((b.bars.at(-1).c / b.bars.at(-2).c - 1) * 1000) / 10;
      }
      rows.push({ ...it, levels, source, day, fetching, noHistory });
    }
    groups.push({ id: g.id, title: g.title, rows, summary: trackerSummary(rows) });
  }
  return { groups, pending, updatedAt: t.updatedAt || null, stocks: groups.reduce((a, g) => a + g.rows.length, 0) };
}
async function trackerResolveAll(names) {
  const master = (await scripMaster()).list || [];
  return names.map(n => { const r = trackerResolve(master, n); return { id: tid(), input: n, symbol: r.symbol, exchange: r.exchange || "NSE", name: r.name || n, status: r.status, candidates: r.candidates || [] }; });
}

// ---- Quality screens (quality.mjs): the 5-rule check and GARP over the Nifty 500 and your own stocks ----
// Shared public data (company figures from Screener.in) in DATA_DIR; which stocks a user follows never leaves their own view:
// the page shows the Nifty 500 plus that login's watchlist / holdings only. Built in the background, one stock every few
// seconds, resumable; a stock is re-read after 7 days.
const qualityFile = path.join(DATA_DIR, "quality-cache.json");
const QUALITY_FIELDS = ["companyName", "price", "pe", "pb", "roe", "roce", "debtToEquity", "profitCagr5", "profitCagr3", "salesCagr3", "salesCagr5", "epsCagr3", "epsCagr5", "roe5", "roa", "netNpa", "grossNpa", "sectorPe", "cfoToProfit3", "marketCap", "niLatest", "profile", "sector", "industry", "asOf"];
const QUALITY_TTL = 7 * 864e5, QUALITY_SPACING = () => Number(process.env.QUALITY_SPACING_MS ?? 8000); // gentle: Screener.in rate-limits bursts
let qualityMem = null, qualityJob = null;
const qualityStore = async () => (qualityMem ||= await readJson(qualityFile, { stocks: {}, run: null, wanted: [], first: [] }));
const qualityFacts = entry => Object.fromEntries(QUALITY_FIELDS.filter(k => entry?.[k] !== undefined && entry?.[k] !== null).map(k => [k, entry[k]]));
// the Nifty 500 list: a page reads what is saved (and asks NSE in the background); the background check waits for it
async function nifty500({ wait = false } = {}) {
  let c = (await idxStore()).lists[normIndex("NIFTY 500")] || null;
  if (wait) c = (await indexData("NIFTY 500").catch(() => ({ cached: c }))).cached || c;
  else if (!c || Date.now() - (c.at || 0) > idxTtl()) indexData("NIFTY 500").catch(() => {});
  // biggest first (free-float market cap from NSE when the list has it)
  return [...(c?.rows || [])].sort((a, b) => (b.ffmc || 0) - (a.ffmc || 0)).map(r => String(r.symbol || "").toUpperCase()).filter(Boolean);
}
// read one stock's figures (+ its 5-year median P/E, and P/B for lenders) into the shared cache
async function qualityFetchOne(sym) {
  const st = await qualityStore(), prev = st.stocks[sym];
  // the app's own fundamentals (your watchlist) when they are fresh and read with the new fields: no page request then
  const own = (await readFundamentals())[sym], fresh = own && own.profitCagr5 !== undefined && own.source === "Screener.in" && Date.now() - Date.parse(own.asOf || 0) < QUALITY_TTL;
  let entry = own, ids = prev?.ids || null;
  const multDue = !(prev?.facts?.pe5y && Date.now() - (prev.multAt || 0) < 30 * 864e5);
  if (!fresh || (!ids && multDue)) { const r = await fetchScreener({ marketSymbol: sym }, fetch, { peers: false }); entry = fresh ? own : r.entry; ids = { companyId: r.extra?.companyId || null, warehouseId: r.extra?.warehouseId || null }; }
  const facts = qualityFacts(entry); let mult = {};
  if (own?.sectorPe && !facts.sectorPe) facts.sectorPe = own.sectorPe;
  const multFresh = prev?.facts?.pe5y && Date.now() - (prev.multAt || 0) < 30 * 864e5; // 5-yr medians move slowly: monthly
  if (multFresh) mult = { pe5y: prev.facts.pe5y, pb5y: prev.facts.pb5y ?? null };
  else try { mult = await fetchMedianMultiples(ids || {}, { pb: qualityKind(facts) !== "general" }); } catch (e) { if (e instanceof ScreenerBlocked) throw e; }
  if (mult.pe5y !== null && mult.pe5y !== undefined) facts.pe5y = mult.pe5y;
  if (mult.pb5y !== null && mult.pb5y !== undefined) facts.pb5y = mult.pb5y;
  st.stocks[sym] = { at: Date.now(), name: entry.companyName || sym, facts, ids, multAt: multFresh ? prev.multAt : Date.now() };
  st.first = (st.first || []).filter(x => x !== sym);
  return st.stocks[sym];
}
function runQualityBuild({ force = false } = {}) {
  if (qualityJob) return qualityJob;
  qualityJob = (async () => {
    const st = await qualityStore(), syms = [...new Set([...(st.first || []), ...(st.wanted || []), ...(await nifty500({ wait: true }))])]; // asked-for, yours, then the Nifty 500 biggest first
    const due = syms.filter(s => { const e = st.stocks[s]; if (!e) return true; if (e.error && !e.facts && Date.now() - (e.errAt || 0) < 864e5) return false; return force || Date.now() - (e.at || 0) > QUALITY_TTL; });
    st.run = { startedAt: Date.now(), total: due.length, done: 0, running: true, paused: null, universe: syms.length };
    for (const sym of due) {
      if (screenerCooldown()) { st.run.paused = screenerCooldown(); break; }
      if (st.first?.length && st.first[0] !== sym && !st.stocks[st.first[0]]?.facts) { try { await qualityFetchOne(st.first[0]); } catch (e) { if (e instanceof ScreenerBlocked) { st.run.paused = screenerCooldown() || Date.now() + 10 * 60e3; break; } } } // "Check a stock" asked while running
      try { await qualityFetchOne(sym); }
      catch (e) { if (e instanceof ScreenerBlocked) { st.run.paused = screenerCooldown() || Date.now() + 10 * 60e3; break; } st.stocks[sym] = { ...(st.stocks[sym] || {}), error: String(e.message).slice(0, 160), errAt: Date.now() }; }
      st.run.done++;
      if (st.run.done % 10 === 0) await writeJson(qualityFile, st);
      await new Promise(r => setTimeout(r, QUALITY_SPACING()));
    }
    st.run.running = false; st.run.finishedAt = Date.now(); await writeJson(qualityFile, st);
  })().catch(e => console.warn(`[quality] ${e.message}`)).finally(() => { qualityJob = null; });
  return qualityJob;
}
const qualitySettingsFile = () => userFile("quality-settings.json");
// carry on by itself after Screener.in's pause (or when stocks fall due), whether or not anyone has the page open
if (process.env.AUTO_FUNDAMENTALS !== "0") setInterval(async () => {
  try { const st = await qualityStore(); if (!qualityJob && !screenerCooldown() && st.run && (st.run.paused || st.first?.length || Date.now() - (st.run.finishedAt || 0) > 864e5)) { st.run.paused = null; runQualityBuild(); } } catch { /* next time */ }
}, 10 * 60e3).unref();
async function qualityPage(q) {
  const [st, mine, nl, settings] = await Promise.all([qualityStore(), trackedStocks(), nifty500(), readJson(qualitySettingsFile(), null)]);
  const s = qualitySettingsClean(settings || {}), own = new Set([...mine.where.keys()]);
  // your own stocks join the background list (only their public figures are kept, never who follows them)
  const newOwn = [...own].filter(x => !nl.includes(x) && !(st.wanted || []).includes(x));
  if (newOwn.length) st.wanted = [...new Set([...(st.wanted || []), ...newOwn])].slice(-2000);
  const universe = [...new Set([...nl, ...own])];
  // start / resume in the background: never on a page request in tests or when the owner switched auto-fetching off
  const stale = universe.some(x => !st.stocks[x] || Date.now() - (st.stocks[x].at || 0) > QUALITY_TTL);
  if (!qualityJob && stale && process.env.AUTO_FUNDAMENTALS !== "0" && !(st.run?.paused > Date.now()) && !(st.run?.startedAt > Date.now() - 30 * 60e3 && !st.run?.running && st.run?.finishedAt > Date.now() - 30 * 60e3)) runQualityBuild();
  const stocks = universe.map(x => ({ symbol: x, name: st.stocks[x]?.name || mine.names.get(x) || x, facts: st.stocks[x]?.facts || null, at: st.stocks[x]?.at || null, mine: own.has(x) }));
  const rows = qualityView(stocks, { mode: q.mode, size: q.size, show: q.show, kind: q.kind, settings: s });
  const checked = stocks.filter(x => x.facts).length;
  return { mode: q.mode, size: q.size, show: q.show, kind: q.kind, rows: rows.slice(0, 400), count: rows.length, settings: s, defaults: QUALITY_DEFAULTS,
    progress: { checked, universe: universe.length, nifty500: nl.length, mine: [...own].filter(x => !nl.includes(x)).length, running: !!qualityJob, done: st.run?.done ?? 0, total: st.run?.total ?? 0, paused: st.run?.paused > Date.now() ? st.run.paused : null, finishedAt: st.run?.finishedAt || null, spacingMs: QUALITY_SPACING() } };
}
async function upcomingEvents({ pastDays = 3, aheadDays = 30 } = {}) {
  const [ce, { where, qty, names }] = await Promise.all([corpEvents(), trackedStocks()]);
  const today = istDay(), out = [];
  for (const [sym, tags] of where) for (const e of eventsFor(sym, { events: ce.events || [], actions: ce.actions || [], today, pastDays, aheadDays })) {
    const q = qty.get(sym) || 0;
    out.push({ symbol: sym, name: names.get(sym) || sym, kind: e.kind, label: e.label, date: e.date, days: e.days, amount: e.amount ?? null, factor: e.factor ?? null, estimate: !!e.estimate, detail: e.detail || null, where: [...tags], qty: q || null, income: e.kind === "dividend" && e.amount && q ? Math.round(e.amount * q) : null });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return { events: out, sources: ce.sources || null, updatedAt: ce.at || null, errors: ce.errors || [] };
}
// Heads-up alerts: results within 2 days or an ex-dividend date within 3, for what you hold or swing-trade
async function eventHeadsUps() {
  await forEachUser(() => withUserLock(async () => {
    const { events } = await upcomingEvents({ pastDays: 0, aheadDays: 3 }), evs = [];
    for (const e of events) {
      const mine = e.where.includes("holding") || e.where.includes("swing"); if (!mine) continue;
      const swing = e.where.includes("swing"), when = e.days === 0 ? "today" : e.days === 1 ? "tomorrow" : `in ${e.days} days`;
      if ((e.kind === "results" || e.kind === "board-dividend") && e.days <= 2) evs.push({ key: `ev-${e.symbol}-${e.kind}-${e.date}`, at: new Date().toISOString(), type: swing ? "swing-event" : "event-results", symbol: e.symbol, title: `${e.name}: results ${when}`, detail: swing ? "Swing position: open the Swing page for what to do before the results." : "Expect a bigger move than usual." });
      if (e.kind === "dividend" && e.days <= 3) evs.push({ key: `ev-${e.symbol}-div-${e.date}`, at: new Date().toISOString(), type: swing ? "swing-event" : "event-dividend", symbol: e.symbol, title: `${e.name}: ex-dividend ${when}${e.income ? ` (${"₹" + e.income.toLocaleString("en-IN")} for you)` : ""}`, detail: `${e.label}${e.amount ? ` ₹${e.amount} a share` : ""}. Hold the shares at the end of the day before the ex-date to get it; selling on the ex-date still gets it.` });
      if ((e.kind === "bonus" || e.kind === "split") && e.days <= 3) evs.push({ key: `ev-${e.symbol}-${e.kind}-${e.date}`, at: new Date().toISOString(), type: swing ? "swing-event" : "event-capital", symbol: e.symbol, title: `${e.name}: ${e.label} ${when}`, detail: "Share count goes up and the price down by the same factor; swing positions are adjusted automatically." });
    }
    await fireEvents(evs);
  }));
}
// Digests (Telegram): morning 09:00 IST and evening 16:00 IST on weekdays, when switched on
// Morning brief data (Home card and the Telegram morning note): buy-zone hits, last session's big moves in your
// holdings, order wins for your stocks, trailing stops raised. Saved data only: no outside site is asked.
async function briefData({ wait = false } = {}) {
  const today = istDay(), [{ rows }, hold, ord, st, stocks] = await Promise.all([computeRows(), readHoldStore(), readJson(ordersFile, { orders: [] }), readJson(swingFile(), {}), readWatchlist()]);
  const held = new Map(); for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) { const x = held.get(h.symbol) || { symbol: h.symbol, name: h.name, qty: 0, dayChangePct: h.dayChangePct }; x.qty += h.qty || 0; held.set(h.symbol, x); }
  const mine = new Set([...held.keys(), ...stocks.map(symOf), ...(st.positions || []).map(p => p.symbol), ...(st.watch || []).map(w => w.symbol)]);
  const zones = rows.filter(r => (r.status === "In zone" || r.status === "Below zone") && r.price > 0 && Number.isFinite(r.zoneLow) && Number.isFinite(r.zoneHigh))
    .map(r => { const sym = String(r.symbol || "").toUpperCase(); return { symbol: sym, company: r.company, price: r.price, zoneLow: r.zoneLow, zoneHigh: r.zoneHigh, status: r.status, held: held.has(sym) }; })
    .sort((a, b) => (b.held - a.held) || a.price / a.zoneHigh - b.price / b.zoneHigh);
  const nameOf = new Map(rows.map(r => [String(r.symbol || "").toUpperCase(), r.company]));
  const moves = [];
  for (const h of held.values()) {
    const q = livePriceCache.get(`NSE:${h.symbol}`), pct = q?.price > 0 && q.prevClose > 0 ? (q.price / q.prevClose - 1) * 100 : Number.isFinite(h.dayChangePct) ? h.dayChangePct : null;
    if (pct !== null && Math.abs(pct) >= 4) moves.push({ symbol: h.symbol, company: nameOf.get(h.symbol) || h.name || h.symbol, pct: Math.round(pct * 100) / 100 });
  }
  const from = shiftDay(today, -3);
  const orders = (ord.orders || []).filter(o => o.day >= from && mine.has(o.symbol)).sort((a, b) => b.day.localeCompare(a.day) || (b.valueCr || 0) - (a.valueCr || 0))
    .map(o => ({ symbol: o.symbol, name: nameOf.get(o.symbol) || o.name || o.symbol, day: o.day, valueCr: o.valueCr ?? null, text: o.text, held: held.has(o.symbol) }));
  const trails = trailChanges(st.positions || [], new Date(Date.now() - 24 * 3600e3).toISOString());
  const themes = (await readJson(themePlanFile(), null))?.themes?.length ? (await themesView().catch(() => null))?.bulkNow || [] : [];
  const inPlan = new Set(themes.map(x => x.symbol));
  const funds = (await syncedMutualFunds().catch(() => [])).length ? (await mfReview().catch(() => null))?.bulkNow || [] : [];
  // the Home card must not wait on a cold read of every saved chart: give these 1.5 s, the next open has them warm
  const soon = p => wait ? p.catch(() => null) : Promise.race([p.catch(() => null), new Promise(r => setTimeout(() => r(null), 1500).unref?.())]);
  const [pulse, harvest] = await Promise.all([soon(marketPulse({ mine })), soon(harvestNow())]);
  return { zones: zones.filter(z => !inPlan.has(z.symbol)), moves, orders, trails, themes, funds, pre: marketSection(pulse), post: harvestSection(harvest) };
}
// Regime (Trade desk), the 5 best sectors over 3 months and the last session's breakouts on volume: saved data only
async function marketPulse({ mine = new Set() } = {}) {
  const [reg, lc, rows] = await Promise.all([deskRegime().catch(() => null), leaderContext().catch(() => null), screenRows().catch(() => [])]);
  const last = rows.reduce((a, r) => (r.day > a ? r.day : a), "");
  return { day: last || null, regime: reg?.mode ? { key: reg.mode.key, label: reg.mode.label, advice: reg.mode.advice, score: reg.score, max: reg.max } : null,
    sectors: (lc?.sectors || []).map(s => ({ key: s.key, name: s.name, m3: s.m3 })), nifty3m: lc?.nifty3m ?? null,
    breakouts: pickBreakouts(rows.filter(r => r.day === last), { leaders: lc?.members, nifty3m: lc?.nifty3m, mine }) };
}
const mySymbols = async () => {
  const [hold, st, stocks] = await Promise.all([readHoldStore(), readJson(swingFile(), {}), readWatchlist()]), out = new Set([...stocks.map(symOf), ...(st.positions || []).map(p => p.symbol), ...(st.watch || []).map(w => w.symbol)]);
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) out.add(h.symbol);
  return out;
};
// Tax harvest (1 Jan – 31 Mar): per person (PAN), the long-term exemption still unused (your brokers' P&L when it has
// trades, else the tradebook) and the oldest-first shares that would use it, account by account
async function harvestNow(today = istDay()) {
  const m = Number(today.slice(5, 7)); if (m < 1 || m > 3) return null;
  const [st, accounts] = await Promise.all([readJson(taxFile(), { trades: [] }), accountsList()]); if (!accounts.length) return null;
  const pnl = await pnlPage(null).catch(() => null), single = accounts.length === 1 ? accounts[0].id : null, holders = [];
  const groups = pnl?.holders?.length && pnl.rows.some(r => r.trades) ? pnl.holders.map(h => ({ name: h.name, accounts: h.accounts, left: h.tax?.exemptLeft })) : [{ name: "Me", accounts: accounts.map(a => a.id), left: null }];
  for (const g of groups) {
    let left = Number.isFinite(g.left) ? g.left : null; const ideas = [];
    for (const id of g.accounts) {
      if (left !== null && left < 500) break;
      const v = taxView({ trades: (st.trades || []).filter(x => (x.account || single) === id), holdings: await taxHoldings(id), today, exemptLeft: left });
      if (left === null) left = v.realised.exemptLeft;
      for (const x of v.ideas.harvestGains) { ideas.push(x); left -= x.gain; }
    }
    const used = ideas.reduce((a, x) => a + x.gain, 0);
    holders.push({ name: g.name, exemptLeft: (left ?? 0) + used, ideas });
  }
  return harvestReminder({ today, holders });
}
// After the evening NSE file: breakouts on volume, a sector entering the top 5, a regime change → alerts (Telegram when
// connected). The state (yesterday's top 5 and regime) is kept even when the alerts are off, so switching on is quiet.
async function setupAlerts() {
  await forEachUser(() => withUserLock(async () => {
    const cfg = await readJson(U.notifyFile, {}), prefs = sanitizeSetups({}, cfg.setups || {}), file = userFile("setup-state.json"), prev = await readJson(file, null);
    const pulse = await marketPulse({ mine: await mySymbols() }); if (!pulse.day || prev?.day === pulse.day) return;
    const { events, state } = setupEvents({ day: pulse.day, prev, pulse, prefs });
    await writeJson(file, state); if (events.length) await fireEvents(events);
  }));
}
async function harvestAlerts() {
  await forEachUser(async () => { const cfg = await readJson(U.notifyFile, {}); if (!sanitizeSetups({}, cfg.setups || {}).harvest) return; const ev = harvestEvent(await harvestNow(), istDay()); if (ev) await fireEvents([ev]); });
}
async function briefView() {
  const [swing, up, rulesSt, extra] = await Promise.all([swingView({ alerts: false }).catch(() => null), upcomingEvents({ pastDays: 0, aheadDays: 7 }).catch(() => ({ events: [] })), readJson(rulesFile(), { rules: [] }), briefData()]);
  const b = briefSections({ swing, events: up.events || [], rules: (rulesSt.rules || []).filter(r => r.active).length, ...extra });
  const n = new Date(Date.now() + 5.5 * 3600e3), m = n.getUTCHours() * 60 + n.getUTCMinutes(), w = n.getUTCDay();
  return { day: istDay(), ...b, preOpen: w !== 0 && w !== 6 && m < 555, morning: m < 660, marketOpen: marketIsOpen(), counts: { zones: extra.zones.length, moves: extra.moves.length, orders: extra.orders.length, trails: extra.trails.length } };
}
async function digestData(kind) {
  const day = istDay(), [swing, up, cfg] = await Promise.all([swingView({ alerts: false }).catch(() => null), upcomingEvents({ pastDays: 0, aheadDays: 7 }), readJson(U.notifyFile, {})]);
  const appUrl = process.env.APP_URL || process.env.PUBLIC_URL || "";
  if (kind === "morning") { const rules = ((await readJson(rulesFile(), { rules: [] })).rules || []).filter(r => r.active).length, extra = await briefData({ wait: true }).catch(() => ({})); return { html: morningDigest({ day, swing, events: up.events, rules, appUrl, ...extra }), cfg }; }
  const hold = await holdingsOf("all"); let dayChange = 0, value = 0, prevValue = 0; const movers = [];
  for (const h of hold) { const q = livePriceCache.get(`NSE:${h.symbol}`); if (!(h.price > 0)) continue; value += h.price * h.qty; if (q?.prevClose > 0) { dayChange += (h.price - q.prevClose) * h.qty; prevValue += q.prevClose * h.qty; movers.push({ symbol: h.symbol, dayPct: (h.price / q.prevClose - 1) * 100 }); } }
  const store = await readJson(U.alertsFile, { events: [] }), fired = store.events.filter(e => String(e.at || "").slice(0, 10) === day && (e.type === "rule" || String(e.type).startsWith("swing")));
  const booked = (swing?.closed || []).filter(t => String(t.closedAt || "").slice(0, 10) === day);
  const ideas = await swingIdeas().then(x => x.ideas.filter(i => i.score >= 60)).catch(() => []);
  return { html: eveningDigest({ day, swing, holdings: hold.length ? { value, dayChange, dayPct: prevValue ? dayChange / prevValue * 100 : 0, movers: movers.sort((a, b) => Math.abs(b.dayPct) - Math.abs(a.dayPct)).slice(0, 3) } : null, booked, fired, ideas, events: up.events, appUrl }), cfg };
}
async function sendDigest(kind) {
  const { html, cfg } = await digestData(kind), t = cfg.telegram;
  if (!t?.enabled || !t.token || !t.chatId) throw new Error("Connect Telegram first (Alerts → Phone alerts).");
  await sendTelegram(t.token, t.chatId, html); return html;
}
let lastDigestTick = { morning: null, evening: null, headsUp: null, eodRules: null };
setInterval(() => {
  const n = new Date(Date.now() + 5.5 * 3600e3), m = n.getUTCHours() * 60 + n.getUTCMinutes(), w = n.getUTCDay(), day = n.toISOString().slice(0, 10);
  if (w === 0 || w === 6) return;
  if (m >= 510 && lastDigestTick.headsUp !== day) { lastDigestTick.headsUp = day; eventHeadsUps().catch(e => console.error(`[events] heads-up: ${e.message}`)); harvestAlerts().catch(e => console.error(`[harvest] ${e.message}`)); }
  for (const [kind, from, to] of [["morning", 540, 575], ["evening", 960, 1020]]) {
    if (m < from || m > to || lastDigestTick[kind] === day) continue; lastDigestTick[kind] = day;
    forEachUser(async () => { const cfg = await readJson(U.notifyFile, {}); if (!cfg.digest?.[kind] || !cfg.telegram?.enabled) return; try { await sendDigest(kind); console.log(`[digest] ${kind} sent to ${currentUser().username}`); } catch (e) { console.error(`[digest] ${currentUser().username}: ${e.message}`); } }).catch(() => {});
  }
}, 5 * 60e3).unref();

// ---- Corporate actions and company events (shared: public data), refreshed daily ----
// NSE's market-wide lists first (one request each for all stocks): corporate actions from 30 days back to 90 ahead, and
// the board-meeting calendar (results). If NSE does not answer, Yahoo's calendar and split / dividend history are asked
// for the stocks you hold or swing-trade only.
const corpEventsFile = path.join(DATA_DIR, "corp-events.json");
const ceState = { running: false, lastError: null };
const ddmmyyyy = d => { const [y, m, dd2] = d.split("-"); return `${dd2}-${m}-${y}`; };
const shiftDay = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
async function corpUniverse() { // symbols the decisions are needed for: swing positions / watchlist and holdings, every account
  const set = new Set();
  await forEachUser(async () => { const [st, hold] = await Promise.all([readJson(swingFile(), {}), readHoldStore()]); for (const x of [...(st.positions || []), ...(st.watch || [])]) set.add(x.symbol); for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) set.add(String(h.symbol).toUpperCase()); });
  return set;
}
async function refreshCorpEvents({ force = false } = {}) {
  if (ceState.running) return; ceState.running = true; ceState.lastError = null;
  try {
    const cur = await readJson(corpEventsFile, { actions: [], events: [] });
    if (!force && cur.at && Date.now() - cur.at < 12 * 3600e3 && !(cur.retryAt && Date.now() >= cur.retryAt)) return;
    const today = istDay(), errs = [];
    let nseActions = null, nseEvents = null;
    try { nseActions = parseNseActions(await fetchNseJson(`/api/corporates-corporateActions?index=equities&from_date=${ddmmyyyy(shiftDay(today, -30))}&to_date=${ddmmyyyy(shiftDay(today, 90))}`, { referer: "https://www.nseindia.com/companies-listing/corporate-filings-actions", timeoutMs: 30000 })); } catch (e) { errs.push(`NSE actions: ${errText(e).slice(0, 80)}`); }
    try { nseEvents = parseNseEvents(await fetchNseJson(`/api/event-calendar?index=equities&from_date=${ddmmyyyy(shiftDay(today, -14))}&to_date=${ddmmyyyy(shiftDay(today, 60))}`, { referer: "https://www.nseindia.com/companies-listing/corporate-filings-event-calendar", timeoutMs: 30000 })); } catch (e) { errs.push(`NSE events: ${errText(e).slice(0, 80)}`); }
    let yActions = [], yEvents = [];
    if (!nseActions || !nseEvents) { // Yahoo for the stocks that matter to you
      const syms = [...await corpUniverse()].slice(0, 80);
      for (const sym of syms) {
        if (!nseEvents && !(yahooCooldown() > Date.now())) { try { yEvents.push(...parseYahooCalendar(sym, await yahooSummary(sym, ["calendarEvents", "summaryDetail", "defaultKeyStatistics"]))); } catch (e) { if (e.rateLimited || /rate/i.test(e.message)) break; } }
        if (!nseActions && !(barSources.yahoo > Date.now())) { try { const { events } = await fetchChart(sym, { range: "2y", events: true }); yActions.push(...parseYahooEvents(sym, events)); } catch (e) { if (e.rateLimited) barSources.yahoo = Date.now() + 15 * 60e3; } }
        await new Promise(r => setTimeout(r, 1200));
      }
    }
    // keep older actions (dividends received use a year of history); drop events older than 30 days
    const actions = mergeActions(cur.actions || [], nseActions || [], yActions).filter(a => a.exDate >= shiftDay(today, -400));
    const events = [...(nseEvents || (cur.events || []).filter(e => e.source === "NSE")), ...yEvents, ...(nseEvents ? [] : (cur.events || []).filter(e => e.source === "Yahoo" && !yEvents.some(y => y.symbol === e.symbol)))].filter(e => e.date >= shiftDay(today, -30));
    // nothing came back from anywhere: keep what we had and try again in 30 minutes, not 12 hours
    const gotNothing = !nseActions && !nseEvents && !yActions.length && !yEvents.length;
    await writeJson(corpEventsFile, { at: Date.now(), ...(gotNothing ? { retryAt: Date.now() + 30 * 60e3 } : {}), actions, events, sources: { actions: nseActions ? "NSE" : yActions.length ? "Yahoo" : "none", events: nseEvents ? "NSE" : yEvents.length ? "Yahoo" : "none" }, errors: errs });
    console.log(`[events] ${actions.length} corporate actions (${nseActions ? "NSE" : "Yahoo"}), ${events.length} events${errs.length ? ` (${errs.join("; ")})` : ""}`);
  } catch (e) { ceState.lastError = e.message; console.error(`[events] ${e.message}`); }
  finally { ceState.running = false; }
}
// ---- Company info for the stock card (shared, public data): About / key points / shareholding from Screener, NSE
// filings, Google News, mutual funds in the X-ray library, and selling / buying pressure from the daily candles.
// The page never waits on these for long: cached parts come back at once and stale ones refresh in the background.
const infoFile = path.join(DATA_DIR, "company-info.json");
let infoMem = null; const infoBusy = new Map();
const INFO_TTL = { screener: 24 * 3600e3, news: 3 * 3600e3, ann: 6 * 3600e3 }, INFO_RETRY = 30 * 60e3;
async function infoStore() { infoMem ||= await readJson(infoFile, { companies: {} }); return infoMem; }
async function infoSave() { const st = await infoStore(), ks = Object.keys(st.companies); if (ks.length > 600) for (const k of ks.sort((a, b) => (st.companies[a].touched || 0) - (st.companies[b].touched || 0)).slice(0, ks.length - 600)) delete st.companies[k]; await writeJson(infoFile, st); }
async function infoFetch(sym, name, part) {
  const key = `${sym}:${part}`; if (infoBusy.has(key)) return infoBusy.get(key);
  const job = (async () => {
    const st = await infoStore(), c = (st.companies[sym] ||= {});
    try {
      if (part === "screener") { const html = await fetchScreenerHtml(sym); c.screener = { at: Date.now(), ...parseAbout(html), shp: parseShareholding(html) }; }
      else if (part === "news") { const q = encodeURIComponent(`"${String(name || sym).replace(/\b(limited|ltd)\b\.?/gi, "").trim()}" share`); const r = await fetch(`https://news.google.com/rss/search?q=${q}&hl=en-IN&gl=IN&ceid=IN:en`, { headers: { "User-Agent": "EquityWatchlist/0.1" }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`Google News HTTP ${r.status}`); c.news = { at: Date.now(), items: parseNewsRss(await r.text()) }; }
      else if (part === "ann") { const to = istDay(), from = shiftDay(to, -365); c.ann = { at: Date.now(), items: parseAnnouncements(await fetchNseJson(`/api/corporate-announcements?index=equities&symbol=${encodeURIComponent(sym)}&from_date=${ddmmyyyy(from)}&to_date=${ddmmyyyy(to)}`, { referer: "https://www.nseindia.com/companies-listing/corporate-filings-announcements", soft: true }), { limit: 20 }) }; }
    } catch (e) { c[part] = { ...(c[part] || {}), tried: Date.now(), error: String(e.message).slice(0, 160) }; }
    c.touched = Date.now(); await infoSave();
  })().finally(() => infoBusy.delete(key));
  infoBusy.set(key, job); return job;
}
async function companyInfo(sym, name) {
  const st = await infoStore(), c = st.companies[sym] || {}, wait = [];
  for (const part of ["screener", "news", "ann"]) {
    const x = c[part], fresh = x?.at && Date.now() - x.at < INFO_TTL[part], triedRecently = x?.tried && Date.now() - x.tried < INFO_RETRY;
    if (fresh || triedRecently) continue;
    const already = infoBusy.has(`${sym}:${part}`), job = infoFetch(sym, name, part).catch(() => {});
    if (!x?.at && !already) wait.push(job); // never fetched: wait a little the first time; stale or in flight: answer with what we have
  }
  if (wait.length) await Promise.race([Promise.all(wait), new Promise(r => setTimeout(r, 1500).unref?.())]); // first time only, short budget
  const cur = (await infoStore()).companies[sym] || {};
  const [xray, orders, bars, scan, { rows }] = await Promise.all([readJson(xrayFile, { funds: [] }), readJson(ordersFile, { orders: [] }), eodBars(sym).catch(() => []), readJson(swingScanFile, {}), computeRows()]);
  const row = rows.find(r => String(r.symbol).toUpperCase() === sym), coName = name || row?.company || sym;
  const inst = institutionView(cur.screener?.shp || null);
  const since = shiftDay(istDay(), -365), wins = (orders.orders || []).filter(o => o.symbol === sym && o.day >= since).slice(0, 12).map(o => ({ day: o.day, valueCr: o.valueCr ?? null, text: o.text, file: o.file || null }));
  const pending = ["screener", "news", "ann"].filter(p => infoBusy.has(`${sym}:${p}`));
  return {
    symbol: sym, name: coName, sector: row?.sector || null, about: cur.screener?.about || null, keyPoints: cur.screener?.keyPoints || [], shareholding: cur.screener?.shp || null, institutions: inst,
    funds: fundHolders(xray.funds || [], { symbol: sym, name: coName }), fundLibrary: (xray.funds || []).length,
    orders: wins, filings: (cur.ann?.items || []).slice(0, 12), news: cur.news?.items || [], pressure: pressure(bars, { nifty: scan.nifty?.bars || [], inst }),
    sources: { screener: cur.screener?.at || null, news: cur.news?.at || null, filings: cur.ann?.at || null }, errors: Object.fromEntries(["screener", "news", "ann"].filter(p => cur[p]?.error && !cur[p]?.at).map(p => [p, cur[p].error])), pending
  };
}
// ---- Order wins (shared, public): NSE corporate announcements about new orders / contracts, last 400 days ----
const ordersFile = path.join(DATA_DIR, "order-wins.json");
const ordState = { running: false, lastError: null, triedAt: 0 };
async function refreshOrders({ force = false } = {}) {
  if (ordState.running) return; ordState.running = true; ordState.triedAt = Date.now();
  try {
    const cur = await readJson(ordersFile, { orders: [] }), today = istDay();
    if (!force && cur.at && Date.now() - cur.at < 3 * 3600e3) return;
    // first fill: the last 90 days in 15-day pieces; after that the days since the last fetch (plus one for late filings)
    const from = cur.to ? shiftDay(cur.to, -1) : shiftDay(today, -90), pieces = [];
    for (let a = from; a <= today; a = shiftDay(a, 15)) pieces.push([a, [shiftDay(a, 14), today].sort()[0]]);
    const fx = (await usdInr().catch(() => null))?.rate || 88, got = [], errs = [];
    for (const [a, b] of pieces) {
      try { got.push(...parseOrderAnnouncements(await fetchNseJson(`/api/corporate-announcements?index=equities&from_date=${ddmmyyyy(a)}&to_date=${ddmmyyyy(b)}`, { referer: "https://www.nseindia.com/companies-listing/corporate-filings-announcements", soft: true }), { usdInr: fx })); }
      catch (e) { errs.push(`${a}: ${e.message}`); if (e.refused) break; }
      await new Promise(r => setTimeout(r, 800));
    }
    if (errs.length && !got.length) throw new Error(errs[0]);
    const orders = mergeOrders(cur.orders, got, shiftDay(today, -400));
    await writeJson(ordersFile, { at: Date.now(), to: errs.length ? cur.to || null : today, orders, errors: errs.slice(0, 3) });
    ordState.lastError = errs.length ? errs[0] : null;
    console.log(`[orders] ${got.length} order announcement(s) fetched, ${orders.length} kept${errs.length ? ` (${errs[0]})` : ""}`);
  } catch (e) { ordState.lastError = e.message; console.warn(`[orders] ${e.message}`); }
  finally { ordState.running = false; }
}
setInterval(() => { if (marketIsOpen() || Date.now() - ordState.triedAt > 6 * 3600e3) refreshOrders().catch(() => {}); }, 60 * 60e3).unref();
async function ordersView({ days = 90 } = {}) {
  const [cur, { rows }, fund, st, stocks, hold] = await Promise.all([readJson(ordersFile, { orders: [] }), computeRows(), readFundamentals(), readJson(swingFile(), {}), readWatchlist(), readHoldStore()]);
  if ((!cur.at || Date.now() - cur.at > 3 * 3600e3) && Date.now() - ordState.triedAt > 15 * 60e3) refreshOrders().catch(() => {}); // background, never waited on
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r])), held = new Set(), mine = new Set(stocks.map(symOf));
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) held.add(h.symbol);
  const syms = new Set(cur.orders.map(o => o.symbol)), facts = new Map();
  for (const sym of syms) { const r = bySym.get(sym), f = fund[sym] || {}; facts.set(sym, { sales: f.salesTtm ?? null, salesGrowth: f.salesGrowth ?? f.salesCagr3 ?? null, roce: r?.roce ?? f.roce ?? null, pe: r?.pe ?? f.pe ?? null, marketCapCr: r?.marketCap ?? f.marketCap ?? null, price: r?.price ?? null, verdict: r?.verdict?.key || null, verdictLabel: r?.verdict?.label || null, inZone: !!r?.verdict?.inZone, held: held.has(sym), tracked: mine.has(sym), swing: (st.positions || []).some(p => p.symbol === sym) }); }
  const today = istDay(), list = rankOrderWinners(cur.orders, { today, days, facts });
  return { at: cur.at || null, days, companies: list.slice(0, 150), recent: cur.orders.filter(o => o.day >= shiftDay(today, -14)).slice(0, 60), total: cur.orders.length, refreshing: ordState.running, error: cur.at ? null : ordState.lastError, untracked: list.filter(c => !c.tracked).length };
}
setInterval(() => refreshCorpEvents().catch(() => {}), 30 * 60e3).unref(); // does nothing until due (12 h, or 30 min after a check that got nothing)
if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => refreshCorpEvents().catch(() => {}), 12e3).unref();
let ceMem = { at: 0, data: null };
async function corpEvents() { if (!ceMem.data || Date.now() - ceMem.at > 60e3) ceMem = { at: Date.now(), data: await readJson(corpEventsFile, { actions: [], events: [] }) }; return ceMem.data; }

// "Hold or sell?" for one swing position (by id or symbol): used by the ⚖ dialog and by Ask AI
async function decideFor(b) {
  const view = await swingView({ alerts: false }), st = await readJson(swingFile(), {});
  const r = view.positions.find(x => x.id === b.id || (b.symbol && x.symbol === b.symbol)), p = r && (st.positions || []).find(x => x.id === r.id);
  if (!r || !p) throw Object.assign(new Error("That position no longer exists."), { status: 404 });
  if (!(r.price > 0)) throw Object.assign(new Error("No price for this stock right now."), { status: 400 });
  const ce = await corpEvents(), today = istDay(), evs = eventsFor(r.symbol, { events: ce.events || [], actions: ce.actions || [], today, pastDays: 0, aheadDays: 30 });
  const div = evs.find(e => e.kind === "dividend" && e.amount > 0), res2 = evs.find(e => e.kind === "results" || e.kind === "board-dividend");
  const bars = await eodBars(r.symbol), snap = (await readJson(swingScanFile, { snaps: {} })).snaps?.[r.symbol]?.s;
  const vol = dailyVol(bars.filter(x => Date.now() / 1000 - x.t < 120 * 86400).map(x => x.c)) ?? (snap?.atrPct ? snap.atrPct / 100 / 1.25 : null);
  const slabPct = b.slabPct !== undefined && b.slabPct !== "" ? Math.min(42.74, Math.max(0, Number(b.slabPct) || 0)) : st.settings?.slabPct ?? 30;
  const out = decideHoldSell({ qty: p.qty, avgPrice: p.avgPrice, price: r.price, lots: lotsOf(p), today, dividend: div ? { amount: div.amount, date: div.date, days: div.days } : null, results: res2 ? { date: res2.date, days: res2.days } : null, vol, health: r.health || (snap ? positionHealth(snap, p.avgPrice) : null), targets: r.targets || [], planQty: r.sellNow || r.targets?.find(t => !t.done && t.sellQty)?.sellQty || null, slabPct, exemptLeft: ((await brokerTaxNow().catch(() => null))?.exemptLeft ?? ltExemptionLeft(st.closed || [], st.settings?.ltUsedElsewhere || 0)), charges: { ...CHARGE_DEFAULTS, ...(st.settings?.charges || {}) } });
  return { ...out, symbol: r.symbol, name: r.name, priceSource: r.priceSource || null };
}
// The tax line in Swing for this year: your brokers' figure (all your accounts, after set-off) in place of the journal's
function withBrokerTax(b, bt, cessPct = 4) {
  if (!bt || !b) return b;
  const years = b.years.map(y => {
    if (y.fy !== bt.fy) return y;
    const tax = Math.round(bt.tax * (1 + cessPct / 100));
    return { ...y, journalTax: y.tax, tax, netSt: bt.netSt, netLt: bt.netLt, taxSource: "brokers", brokerGross: bt.gross, due: Math.max(0, tax - y.paid), over: Math.max(0, y.paid - tax) };
  });
  return { ...b, years, brokerTax: bt };
}
async function swingView({ alerts = true, fresh = false } = {}) {
  const st = await readJson(swingFile(), {}); let watch = st.watch || [];
  const dd = dedupePositions(st.positions || []); let positions = dd.list; // older versions could hold one stock twice: merge them
  if (dd.merged.length) { st.positions = positions; await writeJson(swingFile(), st); console.log(`[swing] merged duplicate positions: ${dd.merged.join(", ")}`); }
  // Bonuses and splits whose ex-date has passed: adjust quantity, average, lots and stop-loss (once per action)
  const ce = await corpEvents(), today = istDay(), adjusted = [];
  positions = positions.map(p => { const r = adjustPosition(p, ce.actions || [], today); adjusted.push(...r.applied.map(a => ({ ...a, symbol: p.symbol, name: p.name }))); return r.position; });
  watch = watch.map(w => adjustWatch(w, ce.actions || [], today).watch);
  if (adjusted.length || watch.some((w, i) => w !== (st.watch || [])[i])) {
    st.positions = positions; st.watch = watch; await writeJson(swingFile(), st);
    if (adjusted.length) {
      console.log(`[swing] corporate actions applied: ${adjusted.map(a => `${a.symbol} ${a.label}`).join(", ")}`);
      const store = await readJson(U.alertsFile, { state: {}, events: [] }), evs = adjusted.map(a => ({ key: `ca-${a.key}`, at: new Date().toISOString(), type: "swing-corp-action", symbol: a.symbol, title: `${a.name || a.symbol}: adjusted for ${a.label}`, detail: `${a.from.qty} → ${a.to.qty} shares, average ₹${a.from.avgPrice} → ₹${a.to.avgPrice} (ex-date ${a.exDate}). Targets and stop-loss moved with it.` }));
      await writeJson(U.alertsFile, { ...store, events: mergeEvents(store.events, evs) }); phonePush(evs);
    }
  }
  const prices = await livePrices([...positions, ...watch], fresh ? 0 : LIVE_MAX_AGE());
  syncLivePrices().catch(() => {}); // the same quotes go to the watchlist, so Valuation and Home match this page
  const pricePending = prices.pending || 0;
  // Trailing stop-losses: raise (never lower) the stop of every position that has the trail on
  if (positions.some(p => p.trail?.on)) {
    const scanT = await readJson(swingScanFile, { snaps: {} }); let raisedAny = false; const raisedEvs = [];
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i]; if (!p.trail?.on) continue;
      const q = prices.get(p.symbol); if (!(q?.price > 0) || q.stale) continue;
      let snap = scanT.snaps?.[p.symbol]?.s; if (!snap?.atr) { const own = await eodBars(p.symbol).catch(() => []); snap = own.length >= 60 ? swingSnapshot(own) : snap; }
      const r = applyTrail(p, { snap, price: q.price });
      if (r.position !== p) { positions[i] = r.position; raisedAny = true; }
      if (r.raised) raisedEvs.push({ key: `trail-${p.id}-${istDay()}`, at: r.raised.at, type: "swing-trail", symbol: p.symbol, company: p.name, read: false, title: `🪜 ${p.name}: trailing stop raised to ₹${r.raised.to}`, detail: `${r.raised.from ? `From ₹${r.raised.from}. ` : ""}${r.raised.why}` });
    }
    if (raisedAny) {
      const cur = await readJson(swingFile(), {}); cur.positions = (cur.positions || []).map(x => positions.find(y => y.id === x.id && y.trail) || x); await writeJson(swingFile(), cur);
      if (raisedEvs.length) { const store = await readJson(U.alertsFile, { state: {}, events: [] }); await writeJson(U.alertsFile, { ...store, events: mergeEvents(store.events, raisedEvs) }); }
      loadStopIndex().catch(() => {});
    }
  }
  const view = evaluateSwing({ positions, watch, prices, settings: st.settings || {}, cash: st.cash?.balance ?? null });
  if (alerts && (positions.length || watch.length)) {
    const store = await readJson(U.alertsFile, { state: {}, events: [] });
    const { next, fresh } = diffSwingAlerts(st.alertState || {}, view, { events: store.events });
    if (fresh.length) { await writeJson(U.alertsFile, { ...store, events: mergeEvents(store.events, fresh) }); console.log(`[swing] ${fresh.map(e => e.title).join(" | ")}`); phonePush(fresh); }
    if (JSON.stringify(next) !== JSON.stringify(st.alertState || {})) await writeJson(swingFile(), { ...st, alertState: next });
  }
  const all = st.closed || [], closed = all.slice(0, 100);
  const scan = await readJson(swingScanFile, { snaps: {} });
  for (const r of view.positions) { const sn = scan.snaps?.[r.symbol]; r.health = sn?.s ? { ...positionHealth(sn.s, r.avgPrice), asOf: sn.at } : null; const q = prices.get(r.symbol); r.priceAsOf = q?.asOf || null; r.priceStale = !!q?.stale; }
  view.totals.staleNames = view.positions.filter(r => r.priceStale).map(r => r.symbol);
  // Results, dividends, bonuses: what they mean for each position (and what is coming up for the swing watchlist)
  for (const r of view.positions) { const pos = positions.find(p => p.id === r.id); r.adjustments = pos?.adjustments || []; r.events = swingEventAdvice(r, eventsFor(r.symbol, { events: ce.events || [], actions: ce.actions || [], today })); }
  for (const w of view.watch) { const ev = eventsFor(w.symbol, { events: ce.events || [], actions: ce.actions || [], today, pastDays: 0, aheadDays: 30 }); w.upcoming = ev.slice(0, 3).map(e => ({ kind: e.kind, label: e.label, date: e.date, days: e.days, amount: e.amount ?? null })); }
  view.eventsSource = ce.sources || null; view.eventsAt = ce.at || null;
  // If sold now: charges, STT and tax on the whole position, and on the booking plan's "sell now" quantity
  // tax comes from your brokers' records (tax P&L reports, trades on file), not the journal you type; the journal only
  // when nothing from a broker is on file yet
  const bt = await brokerTaxNow().catch(() => null);
  const charges = { ...CHARGE_DEFAULTS, ...(st.settings?.charges || {}) }, exemptLeft = bt ? bt.exemptLeft : ltExemptionLeft(st.closed || [], st.settings?.ltUsedElsewhere || 0);
  for (const r of view.positions) if (r.price > 0) {
    const p = positions.find(x => x.id === r.id) || r;
    r.ifSold = sellTaxEstimate({ lots: lotsForSale(p, r.qty), sellPrice: r.price, exchange: r.exchange, ltExemptLeft: exemptLeft, charges });
    if (r.sellNow > 0 && r.sellNow < r.qty) r.ifSellNow = sellTaxEstimate({ lots: lotsForSale(p, r.sellNow), sellPrice: r.price, exchange: r.exchange, ltExemptLeft: exemptLeft, charges });
  }
  view.totals.pat = portfolioPat(view.positions.map(r => r.ifSold).filter(Boolean), exemptLeft, charges);
  return { ...view, closed, realised: { count: all.length, pnl: Math.round(all.reduce((a, t) => a + (Number(t.pnl) || 0), 0)) }, score: scorecard(all), journal: { ...journalStats(all), setups: SETUPS, mistakes: MISTAKES }, ledger: buildLedger(positions, all), booked: withBrokerTax(bookedSummary(all, { taxPaid: st.taxPaid || [], ltUsedElsewhere: st.settings?.ltUsedElsewhere || 0, cessPct: charges.cessPct ?? 4 }), bt, charges.cessPct ?? 4), taxInfo: { exemptLeft, charges, ltUsedElsewhere: st.settings?.ltUsedElsewhere || 0, source: bt ? "brokers" : "journal" }, realisedNet: realisedAfterTax(all, charges), pricePending, cash: st.cash ? { balance: st.cash.balance, setAt: st.cash.setAt, log: (st.cash.log || []).slice(0, 12) } : null, marketOpen: marketIsOpen(), checkedAt: new Date().toISOString() };
}
// Closed swing trades as an Excel file: one row per FIFO buy lot (short / long term), a yearly tax estimate and the scorecard.
async function sendSwingExport(res) {
  const st = await readJson(swingFile(), {}), closed = st.closed || [], tx = swingTaxRows(closed), sc = scorecard(closed); // also exported when nothing is closed yet (ledger of buys)
  const sumBy = (k, f = () => true) => Math.round(tx.rows.filter(f).reduce((a, r) => a + r[k], 0) * 100) / 100;
  const sheets = [
    { name: "Closed trades (FIFO)", columns: [
        { header: "FY", key: "fy", width: 11 }, { header: "Stock", key: "name", width: 24 }, { header: "Symbol", key: "symbol", width: 13 }, { header: "Qty", key: "qty", type: "int", width: 7 },
        { header: "Buy date", key: "buyDay", type: "date", width: 13 }, { header: "Buy price", key: "buyPrice", type: "money", width: 12 }, { header: "Sell date", key: "sellDay", type: "date", width: 13 }, { header: "Sell price", key: "sellPrice", type: "money", width: 12 },
        { header: "Cost", key: "cost", type: "money", width: 14 }, { header: "Sale value", key: "proceeds", type: "money", width: 14 }, { header: "Gain / loss", key: "gain", type: "money", width: 14 }, { header: "Days held", key: "days", type: "int", width: 10 },
        { header: "Term", key: "term", width: 8 }, { header: "At target", key: "tgt", width: 10 }],
      rows: tx.rows.map(r => ({ ...r, tgt: r.atTarget ? "Yes" : "" })),
      totals: { fy: "Total", cost: sumBy("cost"), proceeds: sumBy("proceeds"), gain: sumBy("gain") },
      notes: [`Each sale is matched to your oldest swing buys first (FIFO). Held more than ${tx.rules.ltMonths} months = LTCG, otherwise STCG.`, "Buy dates come from the dates you entered (Bought on) or recorded buys; positions imported from a sheet use the import date unless you set it.", "Brokerage, STT and other charges are not included. Check against your broker's tax P&L before filing."] },
    { name: "Tax by year", columns: [
        { header: "FY", key: "fy", width: 11 }, { header: "STCG gains", key: "stGain", type: "money", width: 14 }, { header: "STCG losses", key: "stLoss", type: "money", width: 14 }, { header: "LTCG gains", key: "ltGain", type: "money", width: 14 }, { header: "LTCG losses", key: "ltLoss", type: "money", width: 14 },
        { header: "Net STCG", key: "netSt", type: "money", width: 13 }, { header: "Net LTCG", key: "netLt", type: "money", width: 13 }, { header: "LTCG exemption used", key: "exemptUsed", type: "money", width: 20 }, { header: "Estimated tax", key: "tax", type: "money", width: 14 }],
      rows: tx.years,
      notes: [`Rates: STCG ${tx.rules.stRate * 100}%, LTCG ${tx.rules.ltRate * 100}% above ₹${tx.rules.ltExemption.toLocaleString("en-IN")} a year (${tx.rules.asOf}); before cess and surcharge.`, "These are your swing trades alone. The LTCG exemption and losses are shared with all your other sales in the year (see the Tax view)."] },
    { name: "Ledger", columns: [{ header: "Date", key: "date", type: "date", width: 13 }, { header: "Stock", key: "name", width: 24 }, { header: "Symbol", key: "symbol", width: 13 }, { header: "Type", key: "type", width: 7 }, { header: "Qty", key: "qty", type: "int", width: 7 }, { header: "Price", key: "price", type: "money", width: 12 }, { header: "Value", key: "value", type: "money", width: 14 }, { header: "P/L (sells)", key: "pnl", type: "money", width: 13 }, { header: "Details", key: "det", width: 40 }],
      rows: buildLedger(st.positions || [], closed).entries.map(e => ({ ...e, pnl: e.type === "SELL" ? e.pnl : null, det: e.type === "BUY" ? (e.sold ? `${e.held} held, ${e.sold} sold${e.soldOn.length ? ` (${e.soldOn.join(", ")})` : ""}` : "held") : `bought at ₹${e.buyAvg} avg${e.atTarget ? ", at target" : ""}` })) },
    { name: "Scorecard", columns: [{ header: "Measure", key: "k", width: 28 }, { header: "Value", key: "v", width: 18 }],
      rows: [["Closed trades", sc.trades], ["Wins / losses", `${sc.wins} / ${sc.losses}`], ["Win rate %", sc.winRate], ["Average win ₹", sc.avgWin], ["Average loss ₹", sc.avgLoss], ["Average win %", sc.avgWinPct], ["Average loss %", sc.avgLossPct], ["Profit factor", sc.profitFactor], ["Average P/L per trade ₹", sc.expectancy], ["Average days held", sc.avgHoldDays], ["Sold at a target", sc.atTargets], ["Total booked ₹", sc.total], ["Best trade", sc.best ? `${sc.best.name} ₹${sc.best.pnl} (${sc.best.pnlPct}%)` : null], ["Worst trade", sc.worst ? `${sc.worst.name} ₹${sc.worst.pnl} (${sc.worst.pnlPct}%)` : null]].map(([k, v]) => ({ k, v })) }
  ];
  const buf = buildXlsx(sheets);
  res.writeHead(200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Length": buf.length, "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="swing-trades-${istDay()}.xlsx"` });
  return res.end(buf);
}
// ETF entry: 5 years of daily prices (Yahoo), the iNAV (NSE quote) and the tracked index's P/E (NSE allIndices, cached 1 h).
let nseIndices = { at: 0, map: null };
// ETF price history from whichever source answers: Yahoo (5 years) → Kite (a logged-in account, ~5 years) → NSE's
// historical API → Screener's chart. Every success is saved (shared file: prices are public), so when all sources are
// busy the saved history plus today's live price still values the ETF. Yahoo answering 429 also rests the swing-ideas
// scan's use of Yahoo, which is what usually exhausts it.
const etfBarsFile = path.join(DATA_DIR, "etf-bars.json");
async function etfHistory(stock, { force = false } = {}) {
  const symbol = symOf(stock), exchange = stock.exchange || "NSE", errs = []; let limited = false;
  // Our own NSE end-of-day history: enough years and up to date → no other source needed
  const own = exchange === "NSE" ? await eodBars(symbol) : [];
  if (own.length >= 1000 && eodRecent(own)) return { bars: own, source: "NSE end-of-day", meta: {} };
  const ok = (bars, source, meta = {}) => (bars?.length >= 200 ? { bars, source, meta } : (errs.push(`${source}: only ${bars?.length || 0} days`), null));
  const tries = [
    async () => {
      if (barSources.yahoo > Date.now() && !force) { errs.push("Yahoo: resting after a rate limit"); limited = true; return null; } // you asked: one request is fine
      try { const r = await fetchChart(symbol, { exchange, range: "5y" }); return ok(r.bars, "Yahoo", r.meta); }
      catch (e) { if (e.rateLimited) { limited = true; barSources.yahoo = Date.now() + 15 * 60e3; } throw e; }
    },
    async () => {
      const kc = await anyKiteWithSession().catch(() => null); if (!kc) { errs.push("Kite: not logged in"); return null; }
      const token = (await scripMaster()).list.find(m => m.symbol === symbol && m.exchange === exchange && m.token)?.token; if (!token) { errs.push("Kite: no instrument token"); return null; }
      return ok(await kc.historical(token, 1850), "Kite");
    },
    async () => {
      if (exchange !== "NSE") return null;
      if (nseCooldown()) { errs.push("NSE: paused"); limited = true; return null; }
      return ok(await fetchNseHistory(symbol, { pace: fn => paced("nse", 500, fn) }), "NSE");
    },
    async () => {
      if (exchange !== "NSE") return null;
      if (screenerCooldown()) { errs.push("Screener: cooling down"); limited = true; return null; }
      const r = await fetchScreenerExtras({ marketSymbol: symbol, exchange }, { want: ["chart"] }); return ok(r.bars, "Screener");
    }
  ];
  for (const t of tries) {
    try { const r = await t(); if (r) { eodSeed(symbol, r.bars); const all = await readJson(etfBarsFile, {}); all[`${exchange}:${symbol}`] = { at: Date.now(), source: r.source, bars: r.bars.slice(-1300).map(b => ({ t: b.t, c: b.c, h: b.h ?? null, l: b.l ?? null })) }; await writeJson(etfBarsFile, all).catch(() => {}); return r; } }
    catch (e) { errs.push(errText(e).slice(0, 120)); if (e.rateLimited) limited = true; }
  }
  if (own.length >= 200 && eodRecent(own)) { console.log(`[etf] ${symbol}: sources unavailable; using our NSE end-of-day history (${own.length} days)`); return { bars: own, source: "NSE end-of-day", meta: {} }; }
  // Every source busy or failing: the saved history, with today's live price added as the latest day
  const saved = (await readJson(etfBarsFile, {}))[`${exchange}:${symbol}`];
  if (saved?.bars?.length >= 200) {
    const bars = [...saved.bars], live = (await livePrices([{ symbol, exchange }], LIVE_MAX_AGE(), { budgetMs: 6000 }).catch(() => new Map())).get(symbol);
    const today = Math.floor(Date.now() / 1000);
    if (live && !live.stale && live.price > 0) { if (bars.at(-1).t > today - 18 * 3600) bars[bars.length - 1] = { ...bars.at(-1), c: live.price }; else bars.push({ t: today, c: live.price, h: live.price, l: live.price }); }
    console.log(`[etf] ${symbol}: sources unavailable (${errs.join(" | ")}); using saved history from ${new Date(saved.at).toISOString().slice(0, 10)}`);
    return { bars, source: `saved ${saved.source} history (${new Date(saved.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}) + live price`, meta: {}, fromCache: true };
  }
  const err = new Error(errs.join("; ") || "no price-history source answered"); err.rateLimited = limited; throw err;
}
async function fetchEtfEntry(stock, { requireEtf = false, force = false } = {}) {
  const symbol = symOf(stock), exchange = stock.exchange || "NSE";
  let bars, meta, source;
  if (requireEtf) { ({ bars, meta } = await fetchChart(symbol, { exchange, range: "5y" })); if (meta.instrumentType !== "ETF") return null; source = "Yahoo"; }
  else ({ bars, meta, source } = await etfHistory(stock, { force }));
  const name = stock.company && stock.company.toUpperCase() !== symbol ? stock.company : meta.longName || symbol;
  let inav = null, indexStats = null; const index = indexFor(symbol, name);
  if (exchange === "NSE" && !nseCooldown()) {
    try { inav = (await fetchNseQuote(symbol)).inav; } catch { /* optional */ }
    if (index) {
      try { if (!nseIndices.map || Date.now() - nseIndices.at > 3600e3) nseIndices = { at: Date.now(), map: parseAllIndices(await fetchNseJson("/api/allIndices")) }; indexStats = nseIndices.map[index] || null; } catch { /* optional */ }
    }
  }
  const out = etfLens(bars, { symbol, name, inav, index, indexStats, today: istDay() });
  out.source = /^saved/.test(source) ? `ETF lens: ${source}` : `ETF lens: ${source} price history`;
  return out;
}
// Last resort when no price history at all can be had: value the ETF on where it sits in its 52-week range, from a live
// quote (NSE / Google / Yahoo all report the range). Low confidence; the full trend lens is tried again in 20 minutes.
async function etfRangeEntry(stock) {
  const symbol = symOf(stock), exchange = stock.exchange || "NSE";
  let q = null;
  if (exchange === "NSE" && !nseCooldown()) try { const n = await fetchNseQuote(symbol); if (n.price > 0 && n.high52 > 0 && n.low52 > 0) q = { price: n.price, high: n.high52, low: n.low52, inav: n.inav, source: "NSE" }; } catch { /* next */ }
  if (!q && !googleCooldown()) try { const g = await paced("google", 500, () => fetchGoogleQuote(symbol, { exchange: googleExchange(stock) })); if (g.price > 0 && g.high > 0 && g.low > 0) q = { ...g, source: "Google" }; } catch { /* next */ }
  if (!q) try { const y = await yahooQuote(symbol, exchange); if (y.high > 0 && y.low > 0) q = { ...y, source: "Yahoo" }; } catch { /* none */ }
  if (!q) return null;
  const name = stock.company && stock.company.toUpperCase() !== symbol ? stock.company : symbol;
  return { symbol, companyName: name, price: q.price, high52: q.high, low52: q.low, ...(q.inav > 0 ? { inav: q.inav, premium: Math.round((q.price / q.inav - 1) * 1e4) / 100 } : {}), profile: "etf", etfType: etfType(symbol, name), indexName: indexFor(symbol, name) || undefined, asOf: istDay(), priceDate: istDay(), thin: 1, source: `ETF: 52-week range only (${q.source} quote; price history unavailable right now)`, flags: "ETF valued on its 52-week range only until its price history can be fetched" };
}
// ---- NSE end-of-day data: the official daily price file → our own price history (shared: prices are public) ----
// Every evening the bhavcopy adds one bar to each tracked stock's history (eod/SYMBOL.json) and the index closes to
// eod/_index-*.json. A one-time backfill (about 15 months, one file every few seconds) seeds it. The swing scan and the
// ETF valuation read this history first, so they no longer need Yahoo; closing prices reach every screen as "NSE close".
const eodDir = path.join(DATA_DIR, "eod"), eodStateFile = path.join(DATA_DIR, "eod-state.json"), eodLatestFile = path.join(DATA_DIR, "eod-latest.json");
const eodFile = sym => path.join(eodDir, `${sym.replace(/[^A-Z0-9&-]/gi, "_")}.json`);
const eodState = { running: false, backfill: null, lastError: null };
const eodMem = new Map(); // symbol -> bars (read-through cache)
async function eodBars(sym) { if (eodMem.has(sym)) return eodMem.get(sym); const b = (await readJson(eodFile(sym), { bars: [] })).bars || []; eodMem.set(sym, b); return b; }
async function eodSave(sym, add) { const bars = mergeBars(await eodBars(sym), add); eodMem.set(sym, bars); await writeJson(eodFile(sym), { symbol: sym, bars }); return bars; }
const eodRecent = (bars, days = 6) => bars.length && Date.now() / 1000 - bars.at(-1).t < days * 86400;
// Everything worth keeping a history for: every account's watchlist, swing positions / watchlist and holdings, the scan list
async function eodUniverse() {
  const set = new Set(["NIFTYBEES"]);
  await forEachUser(async () => {
    const [stocks, st, hold] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), readHoldStore()]);
    for (const x of stocks) if (symOf(x) && (x.exchange || "NSE") === "NSE") set.add(symOf(x));
    for (const x of [...(st.positions || []), ...(st.watch || [])]) if ((x.exchange || "NSE") === "NSE") set.add(x.symbol);
    for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) set.add(String(h.symbol).toUpperCase());
    for (const x of await trackerSymbols("NSE")) set.add(x); // Sector tracker: closing prices kept for its charts
    { const m = await readJson(muhuratFile(), { picks: [] }); for (const p of [...(m.picks || []), ...(m.watch || [])]) if (p.symbol) set.add(String(p.symbol).toUpperCase()); } // Diwali Muhurat picks and watchlist: closing prices kept
  });
  for (const x of SEED_STOCKS) set.add(x.symbol);
  { const ss = await screensState().catch(() => null); for (const x of ss?.universe || []) set.add(x); for (const x of Object.keys(ss?.listings || {})) set.add(x); } // the Screens page's stocks
  { const sx = await sectorStore().catch(() => null); for (const x of sx?.wanted || []) set.add(x); } // sector stocks that had no saved history
  return set;
}
// One trading day → bars for the tracked symbols (returned, so a backfill can batch the writes)
async function eodFetchDay(day, universe) {
  const [bhav, idx] = await Promise.all([fetchBhavcopy(day), fetchIndexCloses(day).catch(() => null)]);
  if (!bhav) return null; // holiday or not published yet
  const t = dayToT(bhav.day || day), bars = new Map();
  for (const r of bhav.rows) if (universe.has(r.symbol)) bars.set(r.symbol, { t, o: r.open ?? null, c: r.close, h: r.high ?? r.close, l: r.low ?? r.close, v: r.volume ?? null, p: r.prev ?? null });
  const idxBars = new Map();
  for (const r of idx?.rows || []) { const k = INDEX_KEYS[String(r.name).toUpperCase()]; if (k) idxBars.set(k, { t, c: r.close, pe: r.pe, pb: r.pb, dy: r.dy }); }
  return { day: bhav.day || day, bars, idxBars, all: bhav.rows, idxAll: idx?.rows || [] };
}
async function eodIngest(day, universe) {
  const got = await eodFetchDay(day, universe); if (!got) return null;
  for (const [sym, b] of got.bars) await eodSave(sym, [b]);
  for (const [k, b] of got.idxBars) await eodSave(`_index-${k}`, [b]);
  // the full day's closes (every listed stock) for quick lookups, and the official close into the live store
  const prevLatest = await readJson(eodLatestFile, { day: "" });
  if (!prevLatest.day || got.day >= prevLatest.day) await writeJson(eodLatestFile, { day: got.day, prices: Object.fromEntries(got.all.map(r => [r.symbol, { c: r.close, p: r.prev, h: r.high, l: r.low, v: r.volume }])) }); // a backfilled older day must not replace it
  await screensOnDay(got.day, got.all).catch(e => console.error(`[screens] ${e.message}`));
  if (got.idxAll.length) await sectorOnDay(got.day, got.idxAll).catch(e => console.error(`[sectors] ${e.message}`)); // before the day joins the market store: it compares with the day before
  await recordMarketDay(got.day, got.all).catch(() => {});
  eodGen++;
  const asOf = new Date(`${got.day}T10:00:00Z`).toISOString();
  for (const [sym, b] of got.bars) { const k = `NSE:${sym}`, c = livePriceCache.get(k); if (!c || (Date.parse(c.asOf || "") || 0) < Date.parse(asOf) || /saved/.test(c.source || "")) setLive(k, { price: b.c, prevClose: b.p, low: null, high: null, source: "NSE close", asOf }); }
  return got;
}
async function runEod({ backfillDays = Number(process.env.EOD_BACKFILL_DAYS) || 320 } = {}) {
  if (eodState.running) return eodState; eodState.running = true; eodState.lastError = null;
  try {
    const st = await readJson(eodStateFile, { days: [] }), have = new Set(st.days || []), universe = await eodUniverse();
    // 1. the latest days (today after 18:00 IST, and anything missed in the last two weeks)
    const now = new Date(Date.now() + 5.5 * 3600e3), today = now.toISOString().slice(0, 10), afterPublish = now.getUTCHours() * 60 + now.getUTCMinutes() >= 18 * 60 + 10;
    for (const day of weekdaysBack(today, 10)) {
      if (have.has(day) || (day === today && !afterPublish)) continue;
      try { const g = await eodIngest(day, universe); if (g) { have.add(g.day); if (g.day === today) { checkEodRules().catch(e => console.error(`[rules] ${e.message}`)); setupAlerts().catch(e => console.error(`[setups] ${e.message}`)); } st.lastDay = [st.lastDay || "", g.day].sort().at(-1); console.log(`[eod] ${g.day}: ${g.bars.size} stocks, ${g.idxBars.size} indices`); } else if (day !== today) have.add(day); }
      catch (e) { eodState.lastError = e.message; if (e.rateLimited) break; }
      await new Promise(r => setTimeout(r, 1500));
    }
    st.days = [...have].sort().slice(-1500); await writeJson(eodStateFile, st);
    // 2. one-time backfill, oldest gaps last; bars are batched in memory and written every 20 days
    if (!st.backfilled && backfillDays > 0) {
      const todo = weekdaysBack(today, backfillDays).filter(d => !have.has(d) && d < today);
      eodState.backfill = { done: 0, total: todo.length };
      const pend = new Map(); const flush = async () => { for (const [sym, add] of pend) await eodSave(sym, add); pend.clear(); st.days = [...have].sort().slice(-1500); await writeJson(eodStateFile, st); };
      for (const day of todo) {
        try { const g = await eodFetchDay(day, universe); have.add(day); if (g) { for (const [s, b] of g.bars) (pend.get(s) || pend.set(s, []).get(s)).push(b); for (const [k, b] of g.idxBars) (pend.get(`_index-${k}`) || pend.set(`_index-${k}`, []).get(`_index-${k}`)).push(b); } }
        catch (e) { eodState.lastError = e.message; if (e.rateLimited) { await flush(); throw Object.assign(new Error("NSE archives are rate-limiting; backfill resumes later"), { soft: true }); } }
        eodState.backfill.done++;
        if (eodState.backfill.done % 20 === 0) await flush();
        await new Promise(r => setTimeout(r, Number(process.env.EOD_SPACING_MS) || 2500));
      }
      await flush(); st.backfilled = new Date().toISOString(); await writeJson(eodStateFile, st);
      console.log(`[eod] backfill finished: ${todo.length} days`);
    }
  } catch (e) { eodState.lastError = e.message; if (!e.soft) console.error(`[eod] ${e.message}`); }
  finally { eodState.running = false; }
  return eodState;
}
// Evenings after the file is published (18:10–23:30 IST, weekdays), every 30 minutes until today's day is in; and once at start.
setInterval(() => { const n = new Date(Date.now() + 5.5 * 3600e3), m = n.getUTCHours() * 60 + n.getUTCMinutes(), w = n.getUTCDay(); if (w > 0 && w < 6 && m >= 1090 && m <= 1410) runEod().catch(() => {}); }, 30 * 60e3).unref();
if (!process.env.NODE_TEST_CONTEXT && process.env.EOD !== "0") setTimeout(() => runEod().catch(() => {}), 20e3).unref();
// Other sources' history (Yahoo, Kite, NSE API, Screener) is kept too, so a stock fetched once never needs that site again
function eodSeed(sym, bars) { if (bars?.length && /^[A-Z0-9&-]+$/.test(sym)) eodSave(sym, bars.map(b => ({ t: b.t, c: b.c, h: b.h ?? b.c, l: b.l ?? b.c, v: b.v ?? null }))).catch(() => {}); }

// ---- Stock screens (screens.mjs): a Finviz-style screener on NSE's daily files (shared: prices are public) ----
// A one-time pass over ~330 daily files (oldest first) saves a price history for every liquid stock and notes each stock
// that starts trading during it (a new listing). After that the evening file keeps it current. All-time highs come from
// Yahoo's monthly full history, one stock at a time in the background; until a stock's is in, its high is the highest
// price in our saved history. The page itself only reads saved data.
const screensFile = path.join(DATA_DIR, "screens-state.json"), athFile = path.join(DATA_DIR, "ath.json"), ipoFile = path.join(DATA_DIR, "ipo-issues.json");
const SCREENS_MIN_CR = Number(process.env.SCREENS_MIN_VALUE_CR) || 2, SCREENS_DAYS = Number(process.env.SCREENS_DAYS) || 330, SCREENS_GAP = () => Number(process.env.SCREENS_GAP_MS ?? process.env.EOD_SPACING_MS ?? 2500), ATH_GAP = () => Number(process.env.SCREENS_ATH_GAP_MS ?? 1300);
let scrMem = null, athMem = null, ipoMem = null, scrRowsMemo = null, eodGen = 0, scrNames = null;
const scrJob = { running: false, done: 0, total: 0, error: null, at: 0 }, athJob = { running: false, done: 0, total: 0, error: null, at: 0 };
async function screensState() { if (!scrMem) { scrMem = await readJson(screensFile, { universe: [], known: null, listings: {}, doneThrough: null, built: null }); scrMem.listings ||= {}; scrMem.universe ||= []; } return scrMem; }
async function athStore() { return (athMem ||= await readJson(athFile, {})); }
async function ipoIssues() { return (ipoMem ||= await readJson(ipoFile, { at: 0, issues: {} })); }
const saveScreens = () => writeJson(screensFile, scrMem);
async function screenNames() { if (scrNames && Date.now() - scrNames.at < 6 * 3600e3) return scrNames.map; const m = new Map(); for (const x of (await scripMaster().catch(() => ({ list: [] }))).list || []) if (x.symbol && x.exchange !== "BSE" && !m.has(x.symbol)) m.set(x.symbol, x.name || x.symbol); scrNames = { at: Date.now(), map: m }; return m; }
// NSE's list of past public issues gives the issue price (best effort; without it the listing-day open is the IPO price)
function refreshIpoIssues() {
  (async () => { const cur = await ipoIssues(); if (Date.now() - (cur.tried || 0) < 24 * 3600e3) return; cur.tried = Date.now();
    try { const issues = parsePastIssues(await fetchNseJson("/api/public-past-issues", { referer: "https://www.nseindia.com/market-data/all-upcoming-issues-ipo", soft: true })); if (Object.keys(issues).length) { ipoMem = { ...cur, at: Date.now(), tried: cur.tried, issues: { ...cur.issues, ...issues } }; scrRowsMemo = null; } }
    catch { /* optional */ }
    await writeJson(ipoFile, ipoMem); })().catch(() => {});
}
async function runScreenBuild() {
  if (scrJob.running) return scrJob; Object.assign(scrJob, { running: true, error: null, at: Date.now(), done: 0, total: 0 });
  try {
    const st = await screensState(), now = new Date(Date.now() + 5.5 * 3600e3), today = now.toISOString().slice(0, 10), afterPublish = now.getUTCHours() * 60 + now.getUTCMinutes() >= 18 * 60 + 10;
    // which stocks: needs a few weeks of whole-market closes to rank by traded value
    for (const day of weekdaysBack(today, 18)) {
      const mk = await marketStore(); if (mk.days.length >= 10) break; if (mk.days.includes(day) || (day === today && !afterPublish)) continue;
      const b = await fetchBhavcopy(day); if (b?.rows?.length) await recordMarketDay(b.day || day, b.rows);
      await new Promise(r => setTimeout(r, SCREENS_GAP()));
    }
    const names = await screenNames(), liquid = liquidUniverse(await marketStore(), { minValueCr: SCREENS_MIN_CR }).filter(x => !isEtf(x, names.get(x) || ""));
    if (!liquid.length) throw new Error("NSE's daily price files could not be read yet; try again in a while.");
    st.universe = [...new Set([...st.universe, ...liquid])];
    const save = new Set([...st.universe, ...(await eodUniverse()), ...Object.keys(st.listings)]), known = st.known ? new Set(st.known) : null, K = { set: known };
    const todo = weekdaysBack(today, SCREENS_DAYS).reverse().filter(d => (d < today || afterPublish) && (!st.doneThrough || d > st.doneThrough));
    scrJob.total = todo.length;
    const pend = new Map(), flush = async day => { for (const [sym, add] of pend) await eodSave(sym, add); pend.clear(); if (day) st.doneThrough = day; st.known = K.set ? [...K.set] : null; await saveScreens(); eodGen++; };
    let n = 0, lastDay = null;
    for (const day of todo) {
      const b = await fetchBhavcopy(day);
      if (b?.rows?.length) {
        const d = b.day || day, t = dayToT(d);
        if (!K.set) K.set = new Set(b.rows.map(r => r.symbol)); // the first day: everything on it is an old listing
        else for (const x of newListings(K.set, b.rows, d)) { if (isEtf(x.symbol, names.get(x.symbol) || "")) continue; st.listings[x.symbol] = { day: x.day, open: x.open, high: x.high, low: x.low, close: x.close }; save.add(x.symbol); }
        for (const r of b.rows) { K.set.add(r.symbol); if (save.has(r.symbol)) (pend.get(r.symbol) || pend.set(r.symbol, []).get(r.symbol)).push({ t, o: r.open ?? null, c: r.close, h: r.high ?? r.close, l: r.low ?? r.close, v: r.volume ?? null, p: r.prev ?? null }); }
      }
      lastDay = day; scrJob.done++;
      if (++n % 20 === 0) await flush(day);
      await new Promise(r => setTimeout(r, SCREENS_GAP()));
    }
    await flush(lastDay); st.built = new Date().toISOString(); st.universeAt = Date.now(); await saveScreens(); scrRowsMemo = null;
    console.log(`[screens] history ready: ${st.universe.length} stocks, ${Object.keys(st.listings).length} new listings`);
    runAthSeed().catch(() => {}); refreshIpoIssues();
  } catch (e) { scrJob.error = e.rateLimited ? "NSE's file server is rate-limiting; the build resumes where it stopped when you open this page later." : e.message; if (scrMem) await saveScreens().catch(() => {}); }
  finally { scrJob.running = false; scrJob.at = Date.now(); }
  return scrJob;
}
// All-time highs: Yahoo's monthly bars over a stock's whole listed life (one small request a stock, paced; stops when Yahoo says so)
async function runAthSeed() {
  if (athJob.running || chartCooldown()) return athJob;
  const st = await screensState(), ath = await athStore(), week = 7 * 864e5;
  const todo = st.universe.filter(x => !st.listings[x] && (!ath[x] || (ath[x].none && Date.now() - ath[x].at > week)));
  if (!todo.length) return athJob;
  Object.assign(athJob, { running: true, error: null, at: Date.now(), done: 0, total: todo.length });
  try {
    for (const sym of todo) {
      try { const { bars } = await fetchChart(sym, { range: "max", interval: "1mo" }), a = athFromBars(bars); ath[sym] = a ? { ...a, at: Date.now() } : { none: true, at: Date.now() }; }
      catch (e) { if (e.rateLimited) { athJob.error = "Yahoo is rate-limiting; the rest is fetched later."; break; } ath[sym] = { none: true, at: Date.now() }; }
      athJob.done++; if (athJob.done % 25 === 0) { await writeJson(athFile, ath); scrRowsMemo = null; }
      await new Promise(r => setTimeout(r, ATH_GAP()));
    }
    await writeJson(athFile, ath); scrRowsMemo = null;
  } finally { athJob.running = false; athJob.at = Date.now(); }
  return athJob;
}
// Each evening's file: new listings, splits / bonuses against the saved all-time highs, and newly liquid stocks once a week
async function screensOnDay(day, rows) {
  const st = await screensState(); if (!st.built || !st.known || (st.doneThrough && day <= st.doneThrough)) return;
  const known = new Set(st.known), names = await screenNames(), t = dayToT(day);
  for (const x of newListings(known, rows, day)) {
    if (isEtf(x.symbol, names.get(x.symbol) || "")) continue;
    st.listings[x.symbol] = { day: x.day, open: x.open, high: x.high, low: x.low, close: x.close };
    const r = rows.find(q => q.symbol === x.symbol); await eodSave(x.symbol, [{ t, o: r.open ?? null, c: r.close, h: r.high ?? r.close, l: r.low ?? r.close, v: r.volume ?? null, p: r.prev ?? null }]);
  }
  for (const r of rows) known.add(r.symbol);
  const mk = await marketStore(), prevDay = (mk.days || []).filter(d => d < day).at(-1), P = prevDay ? mk.closes[prevDay] : null, ath = await athStore(); let changed = false;
  if (P) for (const r of rows) { const a = ath[r.symbol]; if (!a?.ath) continue; const f = adjFactor(r.prev, P[r.symbol]?.[0]); if (f) { a.ath = Math.round(a.ath * f * 100) / 100; changed = true; } }
  if (changed) await writeJson(athFile, ath);
  const old = Date.now() - 20 * 30.44 * 864e5; for (const [sym, l] of Object.entries(st.listings)) if (Date.parse(l.day) < old) delete st.listings[sym];
  if (Date.now() - (st.universeAt || 0) > 7 * 864e5) { const more = liquidUniverse(mk, { minValueCr: SCREENS_MIN_CR }).filter(x => !isEtf(x, names.get(x) || "")); st.universe = [...new Set([...st.universe, ...more])]; st.universeAt = Date.now(); }
  st.doneThrough = day; st.known = [...known]; await saveScreens(); scrRowsMemo = null;
}
// Every stock's numbers, worked out once per data change (the evening file, a build step, new all-time highs)
async function screenRows() {
  if (scrRowsMemo?.gen === eodGen && scrRowsMemo.rows) return scrRowsMemo.rows;
  if (scrRowsMemo?.gen === eodGen && scrRowsMemo.p) return scrRowsMemo.p;
  const gen = eodGen, p = (async () => {
    const [st, ath, ipo, names] = await Promise.all([screensState(), athStore(), ipoIssues(), screenNames()]), today = istDay(), rows = [];
    for (const sym of new Set([...st.universe, ...Object.keys(st.listings)])) {
      const bars = splitAdjust(await eodBars(sym)); if (bars.length < 2) continue;
      const l = st.listings[sym], row = screenRow(sym, barStats(l ? bars.filter(b => b.t >= dayToT(l.day) - 86400) : bars), { name: names.get(sym) || ipo.issues?.[sym]?.name || sym, ath: ath[sym]?.ath ? ath[sym] : null, listing: l || null, issue: l ? (ipo.manual?.[sym] > 0 ? { price: ipo.manual[sym], manual: true } : ipo.issues?.[sym]) : null, today });
      if (row && Date.parse(today) - Date.parse(row.day) < 12 * 864e5) rows.push(row); // stocks that stopped trading drop out
    }
    scrRowsMemo = { gen, rows }; return rows;
  })();
  scrRowsMemo = { gen, p };
  return p;
}
// The 5 best NSE sectors over 3 months (sector indices only, not themes) and their stocks, plus Nifty 50's 3-month
// return counted the same way a stock's is (63 sessions). Index lists come from the Smart indices cache (fetched in the
// background the first time). Used by the "Leaders in leading sectors" screen, setup alerts and the morning brief.
async function leaderContext({ top = 5 } = {}) {
  const st = await sectorStore(), lists = (await idxStore()).lists, ns = indexSeries(st.names.NIFTY50 || { c: [] });
  const nifty3m = ns.length > 64 ? Math.round((ns.at(-1)[1] / ns.at(-64)[1] - 1) * 1000) / 10 : null;
  const all = await allIndexNames().catch(() => []), liveKey = new Map(all.map(x => [idxKey(x.name), x.name])), secs = [];
  for (const [k, e] of Object.entries(st.names)) {
    if (classifyIndex(e.name) !== "sector") continue;
    const p = sectorPerf(indexSeries(e)); if (!p || !Number.isFinite(p.ret.m3) || Date.parse(st.days.at(-1)) - Date.parse(p.day) > 10 * 864e5) continue;
    secs.push({ key: k, name: e.name, nse: liveKey.get(k) || e.name, m3: p.ret.m3, m1: p.ret.m1, d1: p.ret.d1 });
  }
  secs.sort((a, b) => b.m3 - a.m3);
  const leading = secs.slice(0, top), map = new Map(); let loading = 0;
  for (const s of leading) { const c = lists[normIndex(s.nse)]; if (c?.rows?.length) { s.stocks = c.rows.length; for (const r of c.rows) if (!map.has(r.symbol)) map.set(r.symbol, s.name); } else { loading++; indexData(s.nse).catch(() => {}); } }
  return { sectors: leading, ranked: secs.map((s, i) => ({ key: s.key, name: s.name, rank: i + 1, m3: s.m3 })), members: map, nifty3m, loading, asOf: st.days.at(-1) || null };
}
async function screensView(q) {
  const st = await screensState(), f = sanitizeScreen(q);
  if (process.env.SCREENS_AUTO !== "0" && !process.env.NODE_TEST_CONTEXT) {
    if (!st.built && !scrJob.running && Date.now() - scrJob.at > 10 * 60e3) runScreenBuild().catch(() => {});
    else if (st.built && !athJob.running && Date.now() - athJob.at > 30 * 60e3) { runAthSeed().catch(() => {}); refreshIpoIssues(); }
  }
  // an index filter: its list of stocks comes from the Smart indices cache (fetched in the background the first time)
  let members = null, indexLoading = false, indexError = null;
  if (f.index) {
    const nm = SCREEN_INDEXES[f.index][1], key = normIndex(nm), c = (await idxStore()).lists[key];
    if (c?.rows?.length) members = new Set(c.rows.map(r => r.symbol));
    if (!c?.rows?.length || Date.now() - (c.at || 0) > 7 * 864e5) indexData(nm).catch(() => {}); // lists change twice a year: a weekly refresh is plenty
    if (!members) { members = new Set(); const job = idxJobs.get(key); if (job?.error && !job.p) indexError = `The list of ${SCREEN_INDEXES[f.index][0]} stocks could not be fetched from NSE (${String(job.error).slice(0, 120)}). It is tried again in a few minutes; Smart indices can also import the list from a file.`; else indexLoading = true; }
  }
  const lc = await leaderContext().catch(() => null), ctx = { members, leaders: lc?.members || null, nifty3m: lc?.nifty3m ?? null };
  const all = await screenRows(), rows = applyScreen(all.map(r => ({ ...r })), f, ctx), ath = await athStore(), ipo = await ipoIssues();
  const needAth = st.universe.filter(x => !st.listings[x]), haveAth = needAth.filter(x => ath[x]?.ath).length;
  return { ready: all.length > 0, built: st.built || null, asOf: all.reduce((a, r) => (r.day > a ? r.day : a), ""), stocks: all.length, listings: Object.keys(st.listings).length, historyDays: all.length ? Math.max(...all.map(r => r.days)) : 0,
    build: { running: scrJob.running, done: scrJob.done, total: scrJob.total, error: scrJob.error }, ath: { running: athJob.running, done: athJob.done, total: athJob.total, error: athJob.error, have: haveAth, need: needAth.length },
    ipoPrices: Object.keys(ipo.issues || {}).length + Object.keys(ipo.manual || {}).length, filter: f, total: rows.length, rows: rows.slice(0, 300),
    presets: Object.fromEntries(Object.entries(SCREEN_PRESETS).map(([k, p]) => [k, { label: p.label, icon: p.icon, hint: p.hint, count: applyScreen(all.map(r => ({ ...r })), sanitizeScreen({ preset: k }), ctx).length }])),
    leaders: lc ? { sectors: lc.sectors.map(s => ({ name: s.name, m3: s.m3, stocks: s.stocks ?? null })), nifty3m: lc.nifty3m, loading: lc.loading, noSectors: !lc.sectors.length } : null,
    indexes: Object.fromEntries(Object.entries(SCREEN_INDEXES).map(([k, v]) => [k, v[0]])), indexLoading, indexError, indexStocks: f.index && members?.size ? members.size : null,
    sorts: Object.fromEntries(Object.entries(SCREEN_SORTS).map(([k, v]) => [k, v[0]])), options: SCREEN_OPTIONS };
}
async function screenCharts(symbols, full = false) {
  const st = await screensState(), out = {};
  for (const sym of symbols.slice(0, full ? 1 : 24)) { if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) continue; const l = st.listings[sym], bars = splitAdjust(await eodBars(sym)); if (bars.length >= 2) out[sym] = miniChart(l ? bars.filter(b => b.t >= dayToT(l.day) - 86400) : bars, full ? 400 : 126); }
  return out;
}
// The IPO (issue) price of a new listing, typed in by a user when NSE's list has none (shared: it is public information). Blank clears it.
async function setIpoPrice(body) {
  const st = await screensState(), sym = String(body.symbol || "").trim().toUpperCase(), raw = String(body.price ?? "").replace(/[,₹\s]/g, "");
  if (!st.listings[sym]) throw new Error("An IPO price can be set only for a stock listed during the saved history.");
  const price = raw === "" ? null : Number(raw); if (price !== null && !(price > 0 && price < 1e6)) throw new Error("Enter the IPO issue price in rupees (for example 124), or leave it blank to clear it.");
  const cur = await ipoIssues(); cur.manual ||= {}; if (price === null) delete cur.manual[sym]; else cur.manual[sym] = Math.round(price * 100) / 100;
  await writeJson(ipoFile, cur); scrRowsMemo = null;
  return (await screenRows()).find(r => r.symbol === sym) || null;
}

// ---- Sector performance (sectors.mjs): every NSE sector / theme index and its stocks over 1 day … 1 year ----
// Index closes come from NSE's daily ind_close_all files (one small file a day: ~13 months read once in the background,
// then the evening ingest adds each day). Stock returns come from the saved daily bars (the Stock screens history).
const sectorFile = path.join(DATA_DIR, "sector-index.json"), SECTOR_DAYS = () => Number(process.env.SECTOR_DAYS) || 290;
let secMem = null; const secJob = { running: false, done: 0, total: 0, error: null, at: 0 };
async function sectorStore() { if (!secMem) { secMem = await readJson(sectorFile, { days: [], names: {}, missing: [], wanted: [] }); secMem.missing ||= []; secMem.wanted ||= []; } return secMem; }
const saveSectors = () => writeJson(sectorFile, secMem);
async function sectorOnDay(day, rows) { const st = await sectorStore(); addIndexDay(st, day, rows); trimIndexStore(st); await saveSectors(); }
async function runSectorBuild() {
  if (secJob.running) return secJob; Object.assign(secJob, { running: true, error: null, at: Date.now(), done: 0, total: 0 });
  try {
    const st = await sectorStore(), now = new Date(Date.now() + 5.5 * 3600e3), today = now.toISOString().slice(0, 10), afterPublish = now.getUTCHours() * 60 + now.getUTCMinutes() >= 18 * 60 + 10;
    const have = new Set([...st.days, ...st.missing]), todo = weekdaysBack(today, SECTOR_DAYS()).reverse().filter(d => !have.has(d) && (d < today || afterPublish));
    secJob.total = todo.length; let n = 0;
    for (const day of todo) {
      const got = await fetchIndexCloses(day);
      if (got?.rows?.length) addIndexDay(st, got.day || day, got.rows); else if (day < today) st.missing.push(day); // a holiday: not asked again
      secJob.done++; if (++n % 20 === 0) await saveSectors();
      await new Promise(r => setTimeout(r, SCREENS_GAP()));
    }
    st.missing = st.missing.slice(-120); trimIndexStore(st); await saveSectors();
  } catch (e) { secJob.error = e.rateLimited ? "NSE's file server is rate-limiting; the rest is read when you open this page later." : e.message; if (secMem) await saveSectors().catch(() => {}); }
  finally { secJob.running = false; secJob.at = Date.now(); }
  return secJob;
}
const SECTOR_GROUPS = { sectors: ["benchmark", "sector", "theme"], broad: ["benchmark", "broad"], all: ["benchmark", "sector", "theme", "broad", "strategy"] };
function sectorQuery(q) {
  const period = Object.keys(SECTOR_PERIODS).includes(q.period) || q.period === "custom" ? q.period : "m3";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(q.from || "") ? q.from : null;
  return { period: period === "custom" && !from ? "m3" : period, from, group: SECTOR_GROUPS[q.group] ? q.group : "sectors", sort: SECTOR_SORTS.includes(q.sort) ? q.sort : null, dir: q.dir === "asc" ? 1 : -1 };
}
// NSE's own name for an index (its live index list), so the list of stocks can be fetched; falls back to the file's name
async function liveIndexName(e) { const all = await allIndexNames().catch(() => []), k = idxKey(e.name); return all.find(x => idxKey(x.name) === k)?.name || e.name; }
async function sectorsView(q) {
  const f = sectorQuery(q), st = await sectorStore(), lists = (await idxStore()).lists;
  if (process.env.SECTORS_AUTO !== "0" && !process.env.NODE_TEST_CONTEXT && !secJob.running && Date.now() - secJob.at > 10 * 60e3 && st.days.length < SECTOR_DAYS() * 0.9 - st.missing.length) runSectorBuild().catch(() => {});
  const bench = sectorPerf(indexSeries(st.names.NIFTY50), { from: f.from }), kinds = new Set(SECTOR_GROUPS[f.group]), rows = [];
  const all = await allIndexNames().catch(() => []), liveKey = new Map(all.map(x => [idxKey(x.name), x.name]));
  for (const [k, e] of Object.entries(st.names)) {
    const kind = classifyIndex(e.name); if (!kinds.has(kind)) continue;
    const p = sectorPerf(indexSeries(e), { from: f.from }); if (!p || Date.parse(st.days.at(-1)) - Date.parse(p.day) > 10 * 864e5) continue; // an index NSE stopped publishing
    const c = lists[normIndex(liveKey.get(k) || e.name)];
    rows.push({ key: k, name: e.name, kind, period: f.period, ...p, rs: relStrength(p, bench), pe: e.pe ?? null, pb: e.pb ?? null, dy: e.dy ?? null, stocks: c?.rows?.length ?? null });
  }
  sortSectorRows(rows, f.sort || f.period, f.sort ? f.dir : -1);
  return { filter: f, periods: SECTOR_PERIODS, asOf: st.days.at(-1) || null, firstDay: st.days[0] || null, days: st.days.length, nifty: bench ? { last: bench.last, ret: bench.ret } : null,
    build: { running: secJob.running, done: secJob.done, total: secJob.total, error: secJob.error }, rows, screensBuilt: !!(await screensState()).built };
}
async function sectorStocks(key, q, { wait = true } = {}) {
  const f = sectorQuery(q), st = await sectorStore(), e = st.names[key]; if (!e) throw Object.assign(new Error("Unknown index."), { status: 404 });
  const nm = await liveIndexName(e), { cached, pending, error } = wait ? await indexData(nm) : { cached: (await idxStore()).lists[normIndex(nm)] || null, pending: false, error: null };
  const ip = sectorPerf(indexSeries(e), { from: f.from }), bench = sectorPerf(indexSeries(st.names.NIFTY50), { from: f.from }), rows = [], missing = [];
  for (const m of cached?.rows || []) {
    const bars = splitAdjust(await eodBars(m.symbol)), p = bars.length >= 2 ? sectorPerf(bars.map(b => [dayOfT(b.t), b.c]), { from: f.from }) : null;
    if (!p) { missing.push(m.symbol); continue; }
    rows.push({ symbol: m.symbol, name: m.name || m.symbol, industry: m.industry || null, weight: m.weight ?? null, period: f.period, ...p, rs: relStrength(p, bench), vsSector: relStrength(p, ip) });
  }
  if (missing.length) { const w = new Set(st.wanted); let add = false; for (const x of missing) if (!w.has(x)) { w.add(x); add = true; } if (add) { st.wanted = [...w].slice(-600); await saveSectors(); } } // kept from the next evening on
  sortSectorRows(rows, f.sort || f.period, f.sort ? f.dir : -1);
  return { filter: f, index: { key, name: e.name, nseName: nm, kind: classifyIndex(e.name), ...ip, rs: relStrength(ip, bench) }, rows, missing, pending: pending && !cached, error: cached ? null : error, source: cached?.source || null };
}
// A TradingView watchlist file: chosen stocks, or the top N of each chosen sector over the chosen period (one section each)
async function sectorWatchlist(b) {
  const sections = [], pending = [];
  if (Array.isArray(b.sections)) for (const s of b.sections.slice(0, 40)) sections.push({ title: String(s.title || ""), symbols: (s.symbols || []).map(x => String(x).toUpperCase()).filter(x => /^[A-Z0-9&-]{1,20}$/.test(x)).slice(0, 500) });
  if (Array.isArray(b.indexes)) {
    const top = Math.max(1, Math.min(50, Number(b.top) || 10)), st = await sectorStore();
    for (const key of b.indexes.slice(0, 40)) {
      if (!st.names[key]) continue;
      const v = await sectorStocks(key, { period: b.period, from: b.from });
      if (!v.rows.length) { pending.push(st.names[key].name); continue; }
      const f = v.filter, lbl = f.period === "custom" ? `since ${f.from}` : SECTOR_PERIODS[f.period];
      sections.push({ title: `${v.index.name} top ${Math.min(top, v.rows.length)} (${lbl})`, symbols: v.rows.slice(0, top).map(r => r.symbol) });
    }
  }
  const text = tvWatchlist(sections);
  return { text, count: text ? text.split(",").filter(x => !x.startsWith("###")).length : 0, sections: sections.length, pending };
}

// ---- Swing ideas: a daily scan of daily charts (shared cache: prices are public), ranked per account ----
const swingScanFile = path.join(DATA_DIR, "swing-scan.json");
const scanState = { running: false, done: 0, total: 0, startedAt: null, finishedAt: null, pausedUntil: 0, lastError: null };
const SCAN_MARKET = process.env.SWING_SCAN_MARKET === "1";
const SEED_STOCKS = SCRIP_SEED.filter(x => x.exchange !== "BSE" && !isEtf(x.symbol, x.name)).map(x => ({ symbol: x.symbol, name: x.name, exchange: "NSE" }));
async function scanUniverse() {
  const mine = new Map(), kiteUsers = [];
  await forEachUser(async () => {
    const [stocks, st, act] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), activeSymbols()]);
    for (const x of [...(st.positions || []), ...(st.watch || [])]) if (!mine.has(x.symbol)) mine.set(x.symbol, { symbol: x.symbol, name: x.name, exchange: x.exchange || "NSE" });
    for (const x of stocks) { const sym = symOf(x); if (sym && act.has(sym) && !mine.has(sym) && !isEtf(sym, x.company)) mine.set(sym, { symbol: sym, name: x.company || sym, exchange: x.exchange || "NSE" }); }
    if (!kiteUsers.length && await anyKiteWithSession().catch(() => null)) kiteUsers.push(currentUser());
  });
  // your holdings too; the ~170-stock market list only with SWING_SCAN_MARKET=1 (fewer chart requests = fewer blocks)
  await forEachUser(async () => { const hold = await readHoldStore(); for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol && !mine.has(h.symbol) && !isEtf(h.symbol, h.name || "")) mine.set(h.symbol, { symbol: h.symbol, name: h.name || h.symbol, exchange: h.exchange || "NSE" }); });
  if (SCAN_MARKET) for (const x of SEED_STOCKS) if (!mine.has(x.symbol)) mine.set(x.symbol, x);
  return { list: [...mine.values()].slice(0, 600), kiteUser: kiteUsers[0] || null };
}
const scanFresh = (e, force) => !!(e?.at && (!e.s || (e.s.v || 0) >= 3) && Date.now() - e.at < (e.s ? (force ? 6 : 18) : force ? 0 : 6) * 3600e3); // misses retried after 6 h (or on Scan now)
// Daily bars from whichever source answers: Yahoo, then Screener's price chart, then Kite (a logged-in account) to fill gaps. A source that rate-limits is rested for 15 minutes while the others carry on.
const barSources = { yahoo: 0, kite: 0 }; // cool-down until (ms); Screener keeps its own
function barsCooling() { return { kite: barSources.kite > Date.now(), yahoo: barSources.yahoo > Date.now(), screener: !!screenerCooldown() }; }
async function dailyBars(x, { kiteUser, tokens, sx }) {
  const errs = [], cool = barsCooling();
  // Our own NSE end-of-day history first: no network at all
  if ((x.exchange || "NSE") === "NSE") { const own = await eodBars(x.symbol); if (own.length >= 200 && eodRecent(own)) return { bars: own, source: "NSE EOD" }; }
  const seeded = r => { eodSeed(x.symbol, r.bars); return r; };
  { const ab = await angelBars(x).catch(() => null); if (ab?.length >= 60) return seeded({ bars: ab, source: "Angel One" }); } // your Angel account: no public-site limits
  const token = tokens.get(`${x.exchange || "NSE"}:${x.symbol}`);
  if (!cool.yahoo) {
    try { const { bars } = await fetchChart(x.symbol, { exchange: x.exchange, range: "1y" }); if (bars.length >= 60) return seeded({ bars, source: "Yahoo" }); errs.push("Yahoo: too little history"); }
    catch (e) { errs.push(`Yahoo: ${e.message}`); if (e.rateLimited) barSources.yahoo = Date.now() + 15 * 60e3; }
  }
  if (!screenerCooldown() && x.exchange !== "BSE") {
    try {
      const ids = sx[x.symbol]?.ids?.companyId ? sx[x.symbol].ids : null;
      const r = await fetchScreenerExtras({ marketSymbol: x.symbol, exchange: x.exchange }, { ids, want: ["chart"] });
      if (r.ids?.companyId && !ids) saveScreenerExtra(x.symbol, { ids: r.ids }).catch(() => {});
      if (r.bars?.length >= 60) return seeded({ bars: r.bars, source: "Screener" });
      errs.push("Screener: no chart");
    } catch (e) { errs.push(`Screener: ${e.message}`); }
  }
  // Kite last: its feed can lag when the connection is unstable, so it only fills gaps
  if (kiteUser && token && !cool.kite) {
    try { const b = await asUser(kiteUser, async () => { const kc = await anyKiteWithSession(); if (!kc) throw Object.assign(new Error("Kite login expired"), { off: true }); return kc.historical(token); }); if (b.length >= 60) return seeded({ bars: b, source: "Kite" }); errs.push("Kite: too little history"); }
    catch (e) { errs.push(`Kite: ${e.message}`); if (e.off || e.loginRequired || /historical|permission|not (enabled|allowed|subscribed)|Unrecognised/i.test(e.message)) barSources.kite = Date.now() + 6 * 3600e3; else if (/rate|429|too many/i.test(e.message)) barSources.kite = Date.now() + 5 * 60e3; }
  }
  const c = barsCooling();
  const err = new Error(errs.join("; ") || "No price-history source available right now");
  err.allCooling = (c.yahoo || barSources.yahoo > Date.now()) && !!screenerCooldown() && (!kiteUser || !token || c.kite);
  throw err;
}
function startSwingScan({ force = false } = {}) {
  if (force && !scanState.running) { scanState.pausedUntil = 0; barSources.kite = 0; barSources.yahoo = 0; resetScreener(); } // Scan now: try again (e.g. right after a Kite login)
  if (scanState.running || scanState.pausedUntil > Date.now()) return false;
  scanState.running = true; scanState.done = 0; scanState.startedAt = Date.now(); scanState.lastError = null; scanState.sources = {};
  (async () => {
    const cache = await readJson(swingScanFile, { snaps: {} }); cache.snaps ||= {};
    const save = () => writeJson(swingScanFile, cache);
    const spacing = { Kite: 400, "Angel One": 400, Yahoo: 2000, Screener: 2500 }, gap = Number(process.env.SWING_SCAN_SPACING_MS);
    try {
      const { list, kiteUser } = await scanUniverse();
      const master = await scripMaster(), tokens = new Map(master.list.filter(m => m.token).map(m => [`${m.exchange}:${m.symbol}`, m.token]));
      const sx = await readJson(screenerExtraFile, {});
      scanState.kite = !!kiteUser && tokens.size > 0;
      if (force || !cache.nifty?.at || Date.now() - cache.nifty.at > 18 * 3600e3) {
        try { const r = await dailyBars({ symbol: "NIFTYBEES", exchange: "NSE" }, { kiteUser, tokens, sx: {} }); cache.nifty = { at: Date.now(), source: r.source, bars: r.bars.slice(-260).map(b => ({ c: b.c })) }; } catch { /* strength vs Nifty is optional */ }
      }
      const due = list.filter(x => !scanFresh(cache.snaps[x.symbol], force));
      scanState.total = due.length;
      for (const x of due) {
        let src = null;
        try { const r = await dailyBars(x, { kiteUser, tokens, sx }); src = r.source; cache.snaps[x.symbol] = { s: swingSnapshot(r.bars, cache.nifty?.bars), at: Date.now(), name: x.name, exchange: x.exchange, source: r.source }; scanState.sources[r.source] = (scanState.sources[r.source] || 0) + 1; }
        catch (e) {
          if (e.allCooling) { const c = [barSources.yahoo, screenerCooldown(), kiteUser ? barSources.kite : 0].filter(t => t > Date.now()); const until = c.length ? Math.min(...c) : Date.now() + 15 * 60e3; throw Object.assign(new Error("all-cooling"), { until }); }
          cache.snaps[x.symbol] = { s: null, at: Date.now(), name: x.name, exchange: x.exchange, error: String(e.message).slice(0, 160) };
        }
        scanState.done++;
        if (scanState.done % 15 === 0) await save();
        await new Promise(r => setTimeout(r, Number.isFinite(gap) ? gap : spacing[src] || 1200));
      }
      cache.lastRun = Date.now(); scanState.finishedAt = Date.now();
    } catch (e) {
      if (e.until) {
        scanState.pausedUntil = e.until; scanState.lastError = `Price sources are busy (Yahoo / Screener rate limits)${scanState.kite ? "" : "; logging in to Zerodha in the app lets the scan fill gaps from Kite"}. Resumes at ${new Date(e.until).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}.`;
        setTimeout(() => { scanState.pausedUntil = 0; startSwingScan(); }, Math.max(60e3, e.until - Date.now() + 2000)).unref();
      } else scanState.lastError = e.message;
    } finally { await save().catch(() => {}); scanState.running = false; if (scanState.finishedAt && Date.now() - scanState.finishedAt < 60e3) forEachUser(() => checkIdeaAlerts()).catch(e => console.log(`[idea-alerts] ${e.message}`)); console.log(`[swing-scan] ${scanState.done}/${scanState.total} charts ${JSON.stringify(scanState.sources)}${scanState.lastError ? ` (${scanState.lastError})` : ""}`); }
  })();
  return true;
}
// New swing ideas of the setups the user picked (default: cup and handle, momentum) → alerts, and Telegram if connected.
// One alert per stock and setup every 10 days; at most 6 per scan.
async function checkIdeaAlerts() {
  const st0 = await readJson(swingFile(), {}); const A = st0.ideaAlerts; if (!A?.on) return;
  const out = await swingIdeas({ noScan: true }), today = istDay(), seen = { ...(A.seen || {}) }, evs = [];
  for (const k of Object.keys(seen)) if (Date.parse(today) - Date.parse(seen[k]) > 30 * 864e5) delete seen[k];
  for (const i of out.ideas) {
    const hits = [i, ...(i.alts || [])].filter(x => A.setups.includes(x.setup) && (x.score ?? i.score) >= A.minScore && !x.trigger);
    for (const x of hits) {
      const key = `${i.symbol}|${x.setup}`; if (seen[key] && Date.parse(today) - Date.parse(seen[key]) < 10 * 864e5) continue;
      seen[key] = today; if (evs.length >= 6) continue;
      evs.push({ key: `idea-${key}-${today}`, type: "swing-idea", symbol: i.symbol, company: i.name, at: new Date().toISOString(), read: false,
        title: `${x.icon || "💡"} ${i.name}: ${x.label || x.setup}`, detail: `Entry about ₹${x.entry} · stop ₹${x.stop} (−${x.riskPct}%) · target ₹${x.t1} (+${x.t1Pct}%). ${(x.why || [])[0] || ""} Rule-based screen, not advice.` });
    }
  }
  if (evs.length) await fireEvents(evs);
  await withUserLock(async () => { const cur = await readJson(swingFile(), {}); if (cur.ideaAlerts) { cur.ideaAlerts.seen = seen; await writeJson(swingFile(), cur); } });
}
// After the close on weekdays, once a day; and whenever someone opens the ideas with a stale scan.
setInterval(() => {
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts().reduce((a, p) => ({ ...a, [p.type]: p.value }), {});
  const mins = Number(t.hour) * 60 + Number(t.minute);
  if (!["Sat", "Sun"].includes(t.weekday) && mins >= 950 && mins <= 1320) readJson(swingScanFile, {}).then(c => { if (!c.lastRun || istDay(new Date(c.lastRun)) !== istDay() || new Date(c.lastRun).getTime() < Date.now() - 6 * 3600e3) startSwingScan(); }).catch(() => {});
}, 15 * 60e3).unref();
// Scanner track record (shared: same ideas for everyone): log today's ideas, judge older ones against the prices since
const ideasLogFile = path.join(DATA_DIR, "ideas-log.json");
let ideasJudgedAt = 0;
async function trackIdeas(ideas) {
  const day = istDay(); let { log } = logIdeas((await readJson(ideasLogFile, { log: {} })).log, ideas.filter(i => i.score >= 50), day);
  if (Date.now() - ideasJudgedAt > 3600e3) { // judge open ideas at most hourly
    ideasJudgedAt = Date.now();
    for (const [k, x] of Object.entries(log)) { if (x.outcome) continue; const v = judgeIdea(x, await eodBars(x.symbol)); if (v) log[k] = { ...x, ...v }; }
    const cutoff = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10); for (const k of Object.keys(log)) if (log[k].day < cutoff) delete log[k];
  }
  await writeJson(ideasLogFile, { log });
  return ideaStats(log);
}
async function swingIdeas({ noScan = false } = {}) {
  const [cache, st, stocks, { rows }] = await Promise.all([readJson(swingScanFile, { snaps: {} }), readJson(swingFile(), {}), readWatchlist(), computeRows()]);
  const snaps = cache.snaps || {};
  const mine = new Map(SCAN_MARKET ? SEED_STOCKS.map(x => [x.symbol, { ...x, src: "market" }]) : []);
  if (!SCAN_MARKET) { const hold = await readHoldStore(); for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol && !isEtf(h.symbol, h.name || "")) mine.set(h.symbol, { symbol: h.symbol, name: h.name || h.symbol, exchange: h.exchange || "NSE", src: "holdings" }); }
  const act = await activeSymbols();
  for (const x of stocks) { const sym = symOf(x); if (sym && act.has(sym) && !isEtf(sym, x.company)) mine.set(sym, { symbol: sym, name: x.company || sym, exchange: x.exchange || "NSE", src: "watchlist" }); }
  for (const x of st.watch || []) mine.set(x.symbol, { symbol: x.symbol, name: x.name, exchange: x.exchange, src: "swing watchlist" });
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r]));
  const items = [...mine.values()].map(x => { const r = bySym.get(x.symbol), v = r?.verdict; return { ...x, snap: snaps[x.symbol]?.s || null, verdict: v ? { key: v.key, label: v.label, inZone: v.inZone, fairBase: r.fairValue?.base ?? null, fairBull: r.fairValue?.bull ?? null } : null }; });
  const scanned = items.filter(i => i.snap).length, stale = items.filter(i => !scanFresh(snaps[i.symbol])).length;
  if (stale > items.length * 0.2 && !scanState.running && !noScan) startSwingScan();
  const sizing = { capital: st.cash?.balance ?? null, riskPct: st.settings?.riskPct ?? 1, perTrade: st.settings?.perTrade ?? 200000 };
  const ideas = rankIdeas(items, { held: new Set((st.positions || []).map(p => p.symbol)), watching: new Set((st.watch || []).map(w => w.symbol)), sizing, limit: 40 })
    .map(i => ({ ...i, source: mine.get(i.symbol)?.src || "market", asOf: snaps[i.symbol]?.at || null }));
  const failed = items.filter(i => !snaps[i.symbol]?.s && snaps[i.symbol]?.error).length;
  const track = await trackIdeas(ideas).catch(e => { console.error(`[ideas-track] ${e.message}`); return null; });
  return { ideas, sizing, track, alerts: st.ideaAlerts ? { on: !!st.ideaAlerts.on, setups: st.ideaAlerts.setups, minScore: st.ideaAlerts.minScore } : { on: false, setups: ["cup", "momentum"], minScore: 60 }, scan: { market: SCAN_MARKET, running: scanState.running, done: scanState.done, total: scanState.total, scanned, failed, universe: items.length, lastRun: cache.lastRun || null, error: scanState.lastError, pausedUntil: scanState.pausedUntil > Date.now() ? scanState.pausedUntil : null, sources: scanState.sources || {}, kite: !!scanState.kite } };
}
// Resolve names typed in a dip list: short names traders use (HDFC → HDFCBANK, HCL → HCLTECH), exact NSE symbols, then the company list
async function resolveDipNames(names) {
  const master = await scripMaster(), bySym = new Map(master.list.filter(x => x.exchange === "NSE").map(x => [x.symbol, x]));
  const rest = [], out = names.map((n, i) => {
    const k = String(n).toUpperCase().replace(/\s+/g, " ").replace(/\s+(LTD|LIMITED)\.?$/, "").trim(), alias = DIP_ALIASES[k], sym = alias || k.replace(/\s+/g, "");
    const hit = bySym.get(sym) || (alias ? { symbol: alias, name: alias, exchange: "NSE" } : null);
    if (hit) return { symbol: hit.symbol, name: hit.name, exchange: "NSE", how: alias ? "short name" : "NSE symbol", options: [] };
    rest.push(i); return null;
  });
  if (rest.length) { const found = await resolveNames(rest.map(i => names[i])); rest.forEach((i, j) => { out[i] = { ...found[j], options: searchMaster(master.list, names[i], 4).filter(x => x.exchange === "NSE").map(x => ({ symbol: x.symbol, name: x.name })) }; }); }
  return out;
}
// A swing-watchlist (or buy-the-dip) stock was bought: it becomes a swing position, or adds to the one you hold
function promoteWatch(st, w, b) {
  const bp = Number(b.price), ideaT = w.idea && bp > 0 ? [w.idea.t1, w.idea.t2].filter(t => t > bp * 1.005).map(t => Math.round((t / bp - 1) * 1000) / 10) : [];
  const p = sanitizePosition({ symbol: w.symbol, exchange: w.exchange, name: w.name, qty: b.qty, avgPrice: b.price, limit: b.limit ?? w.amount, notes: [w.notes, w.idea && !String(w.notes || "").includes(w.idea.label) ? `From swing idea: ${w.idea.label}` : "", w.list === "dip" ? `Bought the dip (level ₹${w.buyBelow})` : ""].filter(Boolean).join(" · ") || null, boughtOn: b.date || undefined, stopLoss: w.stopLoss ?? null, targets: ideaT.length ? ideaT.join(",") : undefined, setup: b.setup || setupFromIdea(w) || undefined });
  if (!b.keep) st.watch = st.watch.filter(x => x.id !== w.id);
  let notice = null;
  const held = st.positions.find(x => x.symbol === p.symbol && (x.exchange || "NSE") === p.exchange);
  if (held) { const m = mergePositions(held, p); st.positions = st.positions.map(x => (x.id === held.id ? m : x)); notice = `${p.name}: added to your existing position. Now ${m.qty} shares at an average of ₹${m.avgPrice.toLocaleString("en-IN")}.`; }
  else { if (st.positions.length >= 100) throw new Error("At most 100 swing positions."); st.positions.push(p); }
  moveCash(st, -p.qty * p.avgPrice, `Bought ${p.qty} ${p.symbol} @ ₹${p.avgPrice}`);
  return notice;
}
async function resolveNames(names) {
  const [master, stocks] = await Promise.all([scripMaster(), readWatchlist()]);
  const norm = x => String(x).toLowerCase().replace(/\b(ltd|limited|the|india|co)\b|[^a-z0-9&]/g, "");
  return names.map(n => {
    const tracked = stocks.find(s => norm(s.company) === norm(n) || symOf(s) === String(n).toUpperCase().replace(/\s+/g, ""));
    if (tracked) return { symbol: symOf(tracked), name: tracked.company, exchange: tracked.exchange || "NSE", how: "your watchlist" };
    const hit = searchMaster(master.list, n, 3)[0];
    return hit ? { symbol: hit.symbol, name: hit.name, exchange: hit.exchange, how: "company list" } : { symbol: null, name: n, exchange: "NSE", how: "not found" };
  });
}

// ---- Model portfolio (Indian stocks this app has valued) ----
async function modelView(b = {}) {
  const [{ rows }, view, nw] = await Promise.all([computeRows(), kiteHoldingsView(), readJson(networthFile(), {})]);
  const goals = (nw.goals || []).map(g => { const [y, m] = g.by.split("-").map(Number), [ty, tm] = istDay().split("-").map(Number); return { id: g.id, name: g.name, target: g.target, by: g.by, years: Math.round(((y - ty) * 12 + (m - tm)) / 12 * 10) / 10 }; });
  const goal = goals.find(g => g.id === b.goalId) || null;
  const years = goal ? goal.years : Number.isFinite(Number(b.years)) && Number(b.years) > 0 ? Number(b.years) : null;
  const profile = PROFILES[b.profile] ? b.profile : "balanced", style = STYLES[b.style] ? b.style : "blend";
  const amount = Math.max(0, Math.min(1e11, Number(String(b.amount ?? "").replace(/[,₹\s]/g, "")) || 0));
  const model = buildModel({ rows, profile, style, amount, n: Number(b.n) || null, years, held: new Set(view.holdings.map(h => h.symbol)) });
  // Dividend style needs each stock's dividend history: fetch what is missing in the background.
  let dividendPending = 0;
  if (style === "dividend") { const miss = rows.filter(r => Number.isFinite(r.ratio) && !r.dividend).map(r => r.symbol); dividendPending = miss.length; if (miss.length) fetchDividendsFor(miss).catch(() => {}); }
  // Your current mix, from Net worth (equity / debt incl. EPF, PPF, NPS, FDs, cash / gold), to compare with the target.
  let current = null;
  try {
    const nwv = await networthView(); const c = Object.fromEntries(nwv.classes.map(x => [x.id, x.value]));
    const eq = (c.equity || 0), debt = (c.debt || 0) + (c.retire || 0) + (c.cash || 0), gold = c.gold || 0, tot = eq + debt + gold;
    if (tot > 0) current = { equity: Math.round(eq / tot * 100), debt: Math.round(debt / tot * 100), gold: Math.round(gold / tot * 100), total: Math.round(tot) };
  } catch { /* no net worth yet */ }
  return { ...model, dividendPending, goal, goals, current, profiles: Object.fromEntries(Object.entries(PROFILES).map(([k, v]) => [k, { label: v.label, mix: v.mix, expected: v.expected }])), styles: STYLES };
}

// ---- US stocks: SEC EDGAR fundamentals (shared cache), Stooq / Yahoo prices ----
const usCacheFile = path.join(DATA_DIR, "us-cache.json"), usTickersFile = path.join(DATA_DIR, "us-tickers.json"), usPricesFile = path.join(DATA_DIR, "us-prices.json");
const usListFile = () => userFile("us-list.json"), usGrowthFile = () => userFile("us-growth.json");
let usTickers = null, usQueue = new Set(), usBusy = false, usLastError = null;
async function loadUsTickers(force = false) {
  if (usTickers && !force && Date.now() - usTickers.fetchedAt < 7 * 864e5) return usTickers.list;
  const saved = await readJson(usTickersFile, null);
  if (saved?.list?.length && !force && Date.now() - saved.fetchedAt < 7 * 864e5) { usTickers = saved; return saved.list; }
  try { const list = parseSecTickers(await fetchSecJson(SEC_TICKERS_URL)); usTickers = { fetchedAt: Date.now(), list }; await writeJson(usTickersFile, usTickers); return list; }
  catch (e) { usLastError = e.message; if (saved?.list) { usTickers = saved; return saved.list; } throw e; }
}
const usFresh = e => e && Date.now() - e.fetchedAt < (e.error ? 6 * 3600e3 : 7 * 864e5);
function queueUs(symbols, force = false) {
  readJson(usCacheFile, {}).then(cache => { for (const s of symbols) if (force || !usFresh(cache[s])) usQueue.add(s); drainUs(); });
}
async function drainUs() {
  if (usBusy || !usQueue.size) return; usBusy = true;
  try {
    let list; try { list = await loadUsTickers(); } catch (e) { usLastError = `SEC ticker list: ${e.message}`; usQueue.clear(); return; }
    const byTicker = new Map(list.map(t => [t.symbol, t]));
    while (usQueue.size) {
      const sym = usQueue.values().next().value; usQueue.delete(sym);
      const t = byTicker.get(sym); const cache = await readJson(usCacheFile, {});
      if (!t) { cache[sym] = { fetchedAt: Date.now(), error: "Not a US-listed SEC filer (check the ticker)." }; await writeJson(usCacheFile, cache); continue; }
      try { const series = seriesFromFacts(await fetchSecJson(companyFactsUrl(t.cik))); cache[sym] = { fetchedAt: Date.now(), cik: t.cik, name: series.name || t.name, series }; console.log(`[us] ${sym}: ${series.years.length} fiscal years from SEC`); usLastError = null; }
      catch (e) { cache[sym] = { ...(cache[sym] || {}), fetchedAt: Date.now(), error: e.message, name: cache[sym]?.name || t.name }; usLastError = e.message; if (e.rateLimited) { usQueue.clear(); } }
      await writeJson(usCacheFile, cache);
      await new Promise(r => setTimeout(r, 350)); // SEC asks for at most 10 requests a second
    }
  } finally { usBusy = false; }
}
let usPriceMem = null;
async function usPrices(symbols, force = false) {
  usPriceMem ||= await readJson(usPricesFile, {});
  const ttl = 20 * 60e3, due = symbols.filter(s => force || !usPriceMem[s] || Date.now() - usPriceMem[s].at > ttl);
  let errors = [];
  if (due.length) {
    const r = await fetchUsPrices(due); errors = r.errors;
    for (const [k, v] of r.prices) usPriceMem[k] = { ...v, at: Date.now() };
    if (r.prices.size) await writeJson(usPricesFile, usPriceMem);
  }
  return { prices: usPriceMem, errors };
}
// Prices for pages: saved prices at once, a refresh in the background; waits (at most budgetMs) only for never-priced symbols
let usPricesPending = null; const usTried = new Set();
async function usPricesFast(symbols, budgetMs = 1500) {
  usPriceMem ||= await readJson(usPricesFile, {});
  const stale = symbols.filter(s => !usPriceMem[s] || Date.now() - usPriceMem[s].at > 20 * 60e3);
  if (!stale.length) return { prices: usPriceMem, errors: [] };
  const run = usPricesPending ||= usPrices(stale).catch(e => ({ prices: usPriceMem, errors: [e.message] })).finally(() => { usPricesPending = null; });
  // wait (once) only for symbols that were never priced or tried
  const fresh = stale.filter(s => !usPriceMem[s] && !usTried.has(s)); for (const s of stale) usTried.add(s);
  if (!fresh.length) return { prices: usPriceMem, errors: [] };
  return Promise.race([run, new Promise(r => setTimeout(() => r({ prices: usPriceMem, errors: [] }), budgetMs))]);
}
async function usRows(symbols) {
  const [cache, ov] = await Promise.all([readJson(usCacheFile, {}), readJson(usGrowthFile(), {})]);
  const { prices, errors } = await usPricesFast(symbols);
  const rows = symbols.map(sym => {
    const c = cache[sym], p = prices[sym];
    if (!c?.series) return { symbol: sym, name: c?.name || null, price: p?.price ?? null, pending: !c || (!c.series && !c.error) || usQueue.has(sym), error: c?.error || null };
    const v = usValuation(c.series, p?.price ?? null, { growth: ov[sym] ?? null });
    return { symbol: sym, name: c.name, price: p?.price ?? null, priceDate: p?.date || null, priceSource: p?.source || null, high52: p?.high52 ?? null, low52: p?.low52 ?? null, fetchedAt: c.fetchedAt, error: v.error || null, ...v, why: undefined, years: undefined };
  });
  return { rows, priceErrors: errors };
}

// ---- Holdings outside Indian brokers: US stocks (INDmoney sync, Vested import) and mutual funds (CAS / CSV / by hand) ----
const otherFile = () => userFile("other-holdings.json");
const fxFile = path.join(DATA_DIR, "fx.json"), amfiFile = path.join(DATA_DIR, "amfi-nav.json");
let fxMem = null, fxPending = null, fxTried = false;
// Rupees per US dollar (Yahoo USDINR=X), refreshed every 30 minutes; the last rate is kept for when Yahoo does not answer.
async function usdInr() {
  fxMem ||= await readJson(fxFile, {});
  if (fxMem.rate > 0 && Date.now() - (fxMem.at || 0) < 30 * 60e3) return fxMem;
  fxPending ||= (async () => {
    try {
      const base = (process.env.YAHOO_CHART_BASE || "https://query1.finance.yahoo.com").replace(/\/+$/, "");
      const r = await fetch(`${base}/v8/finance/chart/USDINR%3DX?range=5d&interval=1d`, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0" } });
      const m = r.ok ? (await r.json())?.chart?.result?.[0]?.meta : null;
      if (m?.regularMarketPrice > 50 && m.regularMarketPrice < 200) { fxMem = { rate: Math.round(m.regularMarketPrice * 1e4) / 1e4, at: Date.now(), source: "Yahoo USDINR" }; await writeJson(fxFile, fxMem); }
    } catch { /* keep the last rate */ } finally { fxPending = null; }
    return fxMem;
  })();
  // answer with the saved rate at once when there is one; the very first time wait at most 1.5 s
  if (fxMem.rate > 0 || fxTried) return fxMem;
  fxTried = true; return Promise.race([fxPending, new Promise(r => setTimeout(() => r(fxMem), 1500))]);
}
let amfiMem = null, amfiPending = null;
// AMFI's daily NAV file for every scheme (about 2 MB), shared by all users; refreshed every 6 hours when funds are viewed.
async function amfiNav({ wait = false, force = false } = {}) {
  amfiMem ||= await readJson(amfiFile, { at: 0, byIsin: {} });
  const fresh = !force && Date.now() - (amfiMem.at || 0) < 6 * 3600e3;
  if (!fresh && !amfiPending) amfiPending = (async () => {
    try {
      const r = await fetch(process.env.AMFI_NAV_URL || "https://www.amfiindia.com/spages/NAVAll.txt", { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "Mozilla/5.0" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const byIsin = parseAmfiNav(await r.text());
      if (Object.keys(byIsin).length > 10) { amfiMem = { at: Date.now(), byIsin }; await writeJson(amfiFile, amfiMem); console.log(`[amfi] NAVs for ${Object.keys(byIsin).length} ISINs`); }
    } catch (e) { console.warn(`[amfi] ${e.message}`); amfiMem.at = Date.now() - 5 * 3600e3; /* retry in an hour */ } finally { amfiPending = null; }
  })();
  // pages never wait for AMFI: they use the last NAVs (or the statement / sync NAV) while the file downloads in the background;
  // only a search / import (which needs the list) waits, up to 15 s
  if (wait && amfiPending) await Promise.race([amfiPending, new Promise(r => setTimeout(r, force ? 25000 : 15000).unref?.())]);
  return amfiMem.byIsin;
}
// US holdings: INDmoney (from its sync: its values are in rupees) + statements you imported (Vested, any broker) + by hand
async function usHoldingItems() {
  const [store, other] = await Promise.all([readHoldStore(), readJson(otherFile(), {})]);
  const items = [];
  const hidden = new Set(other.hiddenUs || []);
  for (const [id, a] of Object.entries(store.accounts || {})) for (const [i, u] of (a.us || []).entries()) {
    if (hidden.has(id)) continue; // removed by the user: the sync keeps them out until shown again
    const sym = cleanUsTicker(u.symbol) || null;
    items.push({ key: `${id}:${sym || i}`, id: null, source: "sync", accountId: id, account: a.label || id, symbol: sym, name: u.name || sym, qty: Number.isFinite(u.qty) ? u.qty : null, avgUsd: null, investedUsd: null, investedInr: Number.isFinite(u.invested) ? u.invested : null, valueInr: Number.isFinite(u.value) ? u.value : null, syncedAt: a.syncedAt || null });
  }
  for (const u of other.us || []) items.push({ key: `us:${u.id}`, ...u, source: u.source || "import", syncedAt: u.importedAt || null });
  const dates = other.usDates || {}; // buy dates set from the page (synced holdings carry none)
  for (const it of items) it.boughtOn = dates[it.key] || it.boughtOn || null;
  return items;
}
async function usHoldings() {
  const items = await usHoldingItems(), syms = [...new Set(items.map(i => i.symbol).filter(Boolean))];
  const [{ prices, errors }, fx] = await Promise.all([syms.length ? usPricesFast(syms) : { prices: {}, errors: [] }, items.length ? usdInr() : null]);
  const v = usHoldingsView(items, prices, fx?.rate || null);
  const groupKey = i => (i.source === "sync" ? `sync|${i.accountId}` : `own|${i.account}`);
  // XIRR in rupees from the buy date (cost in ₹ as paid, or at today's rate when only $ is known) to today's value
  const today = istDay();
  const flowsOf = rs => rs.filter(r => r.boughtOn && r.boughtOn < today && r.investedInr > 0 && r.valueInr > 0).flatMap(r => [{ date: r.boughtOn, amount: -r.investedInr }, { date: today, amount: r.valueInr }]);
  const pct = x => (Number.isFinite(x) ? Math.round(x * 1000) / 10 : null);
  for (const r of v.rows) { r.accountKey = groupKey(r); const f = flowsOf([r]); r.xirr = f.length ? pct(xirr(f)) : null; }
  const summary = rs => { const pr = rs.filter(r => Number.isFinite(r.valueInr) && Number.isFinite(r.investedInr)), inv = pr.reduce((a, r) => a + r.investedInr, 0), val = pr.reduce((a, r) => a + r.valueInr, 0), f = flowsOf(rs), dated = rs.filter(r => r.boughtOn).length;
    return { count: rs.length, investedInr: Math.round(inv), valueInr: Math.round(val), pnlInr: Math.round(val - inv), pnlPct: inv > 0 ? Math.round((val / inv - 1) * 1000) / 10 : null, xirr: f.length ? pct(xirr(f)) : null, dated, investedUsd: Math.round(rs.reduce((a, r) => a + (r.investedUsd || 0), 0) * 100) / 100, valueUsd: Math.round(rs.reduce((a, r) => a + (r.valueUsd || 0), 0) * 100) / 100 }; };
  const accounts = [...new Map(items.map(i => [groupKey(i), { key: groupKey(i), source: i.source === "sync" ? "sync" : "own", accountId: i.accountId || null, account: i.account, at: i.syncedAt }])).values()].map(a => ({ ...a, ...summary(v.rows.filter(r => r.accountKey === a.key)) }));
  v.all = summary(v.rows);
  const [store, other] = await Promise.all([readHoldStore(), readJson(otherFile(), {})]);
  const hiddenAccounts = (other.hiddenUs || []).map(id => ({ accountId: id, account: store.accounts?.[id]?.label || id, count: (store.accounts?.[id]?.us || []).length }));
  return { ...v, fxAt: fx?.at || null, accounts, hiddenAccounts, priceErrors: errors.slice(0, 3) };
}
// Imported / hand-entered funds, valued at the latest AMFI NAV; funds a broker sync already brings are skipped (no double count)
const fundKeyName = n => String(n || "").toLowerCase().replace(/\b(plan|option|fund|scheme|the|direct|regular|growth|idcw|dividend|payout|reinvestment)\b|[^a-z0-9]/g, "");
// Save funds from a CAS / CSV into other.json (st already read; written here). A CAS is the full picture for one PAN:
// it replaces that PAN's earlier CAS rows only (yours and your wife's statements live side by side). Rows from before
// v5.81 have no PAN: a CAS replaces them when it shares a folio with them (same person). An older statement than the
// one already saved for that PAN is skipped (mail can arrive out of order). → { ids, count, skipped, key }
async function saveImportedFunds(st, funds, { source = "csv", statementTo = null, pan = null, owner = null, via = "upload", now = new Date().toISOString() } = {}) {
  st.mf ||= []; const key = source === "cas" ? panKey(pan || "") || (owner ? `name:${String(owner).toLowerCase()}` : null) : null;
  if (!owner && key) owner = (await casMailPeople()).find(p => p.key === key)?.name || null;
  if (source === "cas") {
    const mine = st.mf.filter(f => f.source === "cas" && key && f.panKey === key), newest = mine.map(f => f.statementTo || "").sort().at(-1);
    if (statementTo && newest && statementTo < newest) return { ids: new Set(), count: 0, skipped: true, key };
    const folios = new Set(funds.map(f => f.folio).filter(Boolean));
    st.mf = st.mf.filter(f => !(f.source === "cas" && (key ? f.panKey === key || (!f.panKey && (folios.has(f.folio) || !st.mf.some(x => x.source === "cas" && x.panKey))) : !f.panKey)));
  }
  const ids = new Set();
  for (const f of funds) {
    const ex = st.mf.find(x => x.isin && x.isin === f.isin && (x.folio || "") === (f.folio || "") && x.source !== "manual");
    const row = { id: ex?.id || crypto.randomUUID().slice(0, 8), source, isin: f.isin, name: f.name, amc: f.amc || null, folio: f.folio || null, units: f.units, cost: f.cost ?? null, nav: f.nav ?? null, navDate: f.navDate || null, value: f.value ?? null, registrar: f.registrar || null, importedAt: now, statementTo, ...(key ? { panKey: key } : {}), ...(owner ? { owner } : {}), via };
    if (ex) Object.assign(ex, row); else st.mf.push(row);
    ids.add(row.id);
  }
  st.mf = st.mf.slice(0, 400);
  await writeJson(otherFile(), st);
  return { ids, count: funds.length, skipped: false, key };
}

// ---- CAS from e-mail: a read-only look at your mailbox for CAMS / KFintech / MF Central statements ----
// cas-mail.json (secret: sealed at rest, never backed up, never sent to the browser) = { on, host, port, user, pass,
// folder, people: [{ name, password }] }; cas-mail-state.json = { uidValidity, lastUid, lastRun, watchUntil, log }.
const casMailFile = () => userFile("cas-mail.json"), casMailStateFile = () => userFile("cas-mail-state.json");
async function casMailPeople() { const c = await readJson(casMailFile(), {}); return (c.people || []).map(p => ({ name: p.name, key: panKey(p.password || "") || (p.name ? `name:${String(p.name).toLowerCase()}` : null) })); }
const CAS_MAIL_HOSTS = { "gmail.com": "imap.gmail.com", "googlemail.com": "imap.gmail.com", "outlook.com": "outlook.office365.com", "hotmail.com": "outlook.office365.com", "live.com": "outlook.office365.com", "yahoo.com": "imap.mail.yahoo.com", "yahoo.co.in": "imap.mail.yahoo.com", "icloud.com": "imap.mail.me.com", "me.com": "imap.mail.me.com", "zoho.com": "imap.zoho.com", "zohomail.in": "imap.zoho.in" };
function casMailPublic(c = {}, stt = {}) {
  return { on: !!c.on, user: c.user || "", host: c.host || "", port: c.port || 993, folder: c.folder || "INBOX", hasPass: !!c.pass,
    people: (c.people || []).map(p => ({ name: p.name, hasPassword: !!p.password, hint: /^[A-Z]{5}\d{4}[A-Z]$/.test(p.password || "") ? `PAN ${p.password.slice(0, 2)}•••••${p.password.slice(-2)}` : p.password ? "password saved" : "no password" })),
    lastRun: stt.lastRun || null, lastOk: stt.lastOk || null, lastError: stt.lastError || null, watchUntil: stt.watchUntil || null, log: (stt.log || []).slice(0, 15) };
}
let casMailRunning = new Set();
// One look at the mailbox: new CAS e-mails since the last look, oldest first; each PDF is opened with the saved
// passwords (and without one); funds go in with saveImportedFunds. → { checked, imported: [{ person, count }], log }
async function casMailRun({ reason = "schedule" } = {}) {
  const me = currentUser()?.id || "solo"; if (casMailRunning.has(me)) return { busy: true }; casMailRunning.add(me);
  const c = await readJson(casMailFile(), {}), stt = await readJson(casMailStateFile(), {}), now = new Date(), log = [], imported = [];
  let imap = null;
  try {
    if (!c.user || !c.pass) throw new Error("Add your e-mail address and app password first.");
    imap = await openImap({ host: c.host || CAS_MAIL_HOSTS[c.user.split("@")[1]?.toLowerCase()] || "imap.gmail.com", port: c.port || 993, secure: c.secure !== false });
    await imap.login(c.user, String(c.pass).replace(/\s+/g, ""));
    const box = await imap.examine(c.folder || "INBOX");
    if (stt.uidValidity && stt.uidValidity !== box.uidValidity) stt.lastUid = 0;
    const since = stt.lastRun ? new Date(Date.parse(stt.lastRun) - 3 * 864e5) : new Date(now - 60 * 864e5);
    const uids = (await imap.search(casSearch(since))).filter(u => u > (stt.lastUid || 0)).sort((a, b) => a - b).slice(-40);
    const heads = (await imap.headers(uids)).filter(h => looksLikeCas(h.headers)).sort((a, b) => a.uid - b.uid);
    const tries = [...(c.people || []).filter(p => p.password).map(p => ({ name: p.name, pw: p.password })), { name: null, pw: "" }];
    for (const h of heads) {
      const entry = { at: now.toISOString(), uid: h.uid, from: String(h.headers.from || "").replace(/<[^>]*>/g, "").trim().slice(0, 60), subject: String(h.headers.subject || "").slice(0, 120), date: h.headers.date ? new Date(h.headers.date).toISOString().slice(0, 10) : null };
      if (h.size > 25e6) { log.push({ ...entry, result: "skipped: larger than 25 MB" }); continue; }
      const raw = await imap.fetch(h.uid), { pdfs } = raw ? mailParts(raw) : { pdfs: [] };
      if (!pdfs.length) { log.push({ ...entry, result: "no PDF attached (a download link? open it and import the PDF by hand)" }); continue; }
      for (const pdf of pdfs) {
        let got = null, locked = false;
        for (const t of tries) {
          try { const r = parseCas(await pdfLines(pdf.data, t.pw)); got = { ...r, person: t.name }; break; }
          catch (e) { if (e.needPassword || /password/i.test(e.message)) { locked = true; continue; } got = { error: e.message }; break; }
        }
        if (!got) { log.push({ ...entry, file: pdf.filename, result: locked ? "could not open: none of the saved passwords fits (CAMS mailback: the password you chose; MF Central: as shown when you downloaded it)" : "could not read" }); continue; }
        if (got.error) { log.push({ ...entry, file: pdf.filename, result: `could not read: ${got.error}` }); continue; }
        if (!got.funds.length) { log.push({ ...entry, file: pdf.filename, result: "opened, but no fund balances in it (only CAMS / KFintech / MF Central CAS statements are read)" }); continue; }
        const st = await readJson(otherFile(), {});
        const r = await saveImportedFunds(st, got.funds, { source: "cas", statementTo: got.statementTo, pan: got.pan, owner: got.person, via: "mail" });
        if (r.skipped) { log.push({ ...entry, file: pdf.filename, result: "older than the statement already saved: skipped" }); continue; }
        const who = got.person || (await casMailPeople()).find(p => p.key === r.key)?.name || null;
        imported.push({ person: who, count: r.count, statementTo: got.statementTo });
        log.push({ ...entry, file: pdf.filename, result: `imported ${r.count} fund${r.count === 1 ? "" : "s"}${who ? ` for ${who}` : ""}${got.statementTo ? ` (statement to ${got.statementTo})` : ""}`, ok: true });
      }
    }
    if (heads.length || uids.length) stt.lastUid = Math.max(stt.lastUid || 0, ...uids);
    stt.uidValidity = box.uidValidity; stt.lastOk = now.toISOString(); stt.lastError = null;
    if (imported.length) stt.watchUntil = null;
  } catch (e) { stt.lastError = e.message; log.push({ at: now.toISOString(), result: `check failed: ${e.message}` }); }
  finally { await imap?.logout().catch(() => {}); casMailRunning.delete(me); }
  stt.lastRun = now.toISOString(); stt.log = [...log.reverse(), ...(stt.log || [])].slice(0, 40);
  await writeJson(casMailStateFile(), stt);
  if (imported.length) await fireEvents([{ key: `mf-mail-${now.getTime()}`, at: now.toISOString(), type: "mf-import", title: `🧺 Mutual funds updated from your CAS e-mail`, detail: imported.map(i => `${i.person || "Statement"}: ${i.count} fund${i.count === 1 ? "" : "s"}${i.statementTo ? ` (to ${i.statementTo})` : ""}`).join("\n") }]).catch(() => {});
  return { reason, checked: true, imported, log, error: stt.lastError };
}
// every 10 minutes: a mailbox is looked at every 6 hours, or every 10 minutes while you wait for a CAS you asked for
setInterval(() => {
  forEachUser(async () => {
    const c = await readJson(casMailFile(), {}); if (!c.on || !c.user || !c.pass) return;
    const stt = await readJson(casMailStateFile(), {}), last = Date.parse(stt.lastRun || 0) || 0, watching = Date.parse(stt.watchUntil || 0) > Date.now();
    if (Date.now() - last >= (watching ? 10 : 360) * 60e3) await casMailRun();
  }).catch(e => console.error(`[cas-mail] ${e.message}`));
}, 10 * 60e3).unref();

async function importedFunds(syncedRaw = null) {
  const [other, amfi] = await Promise.all([readJson(otherFile(), {}), amfiNav()]);
  const synced = syncedRaw || Object.values((await readHoldStore()).accounts || {}).flatMap(a => a.mf || []);
  const syncedIsins = new Set(synced.map(f => f.isin).filter(i => /^INF/.test(i || ""))), syncedNames = new Set(synced.map(f => fundKeyName(f.name)));
  return (other.mf || []).map(f => {
    const v = valueFund(f, amfi), dup = syncedIsins.has(f.isin) || (!!f.name && syncedNames.has(fundKeyName(v.amfiName || f.name)));
    return { ...v, name: f.name || v.amfiName || f.isin, invested: Number.isFinite(f.cost) ? f.cost : null, avgNav: Number.isFinite(f.cost) && f.units > 0 ? Math.round(f.cost / f.units * 1e4) / 1e4 : null, pnl: Number.isFinite(f.cost) && Number.isFinite(v.value) ? Math.round((v.value - f.cost) * 100) / 100 : null, duplicate: dup };
  });
}

// ---- This week: key indices and top gainers / losers (whole market, from NSE's daily files) ----
const eodMarketFile = path.join(DATA_DIR, "eod-market.json");
let mktMem = null, mktBackfill = { running: false, at: 0, done: 0, error: null };
async function marketStore() { return (mktMem ||= await readJson(eodMarketFile, { days: [], closes: {} })); }
async function recordMarketDay(day, rows) { mktMem = addMarketDay(await marketStore(), day, rows); await writeJson(eodMarketFile, mktMem); }
// The last ~5 weeks of whole-market closes, fetched once in the background (one file every 1.5 s); never waited for
async function ensureMarketDays() {
  const st = await marketStore();
  if (mktBackfill.running || st.days.length >= 22 || Date.now() - mktBackfill.at < 3 * 3600e3) return;
  mktBackfill = { running: true, at: Date.now(), done: 0, error: null };
  (async () => {
    const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
    for (const day of weekdaysBack(today, 34)) {
      if ((await marketStore()).days.includes(day)) continue;
      try { const b = await fetchBhavcopy(day); if (b?.rows?.length) { await recordMarketDay(b.day || day, b.rows); mktBackfill.done++; } }
      catch (e) { mktBackfill.error = e.message; if (e.rateLimited) break; }
      if ((await marketStore()).days.length >= 23) break;
      await new Promise(r => setTimeout(r, Number(process.env.EOD_SPACING_MS) || 1500));
    }
  })().finally(() => { mktBackfill.running = false; });
}
const KEY_INDICES = [["NIFTY 50", "NIFTY50", "^NSEI"], ["SENSEX", null, "^BSESN"], ["NIFTY BANK", "BANKNIFTY", "^NSEBANK"], ["NIFTY NEXT 50", "NEXT50", "^NSMIDCP"], ["NIFTY MIDCAP 150", "MIDCAP150", null], ["NIFTY SMALLCAP 250", "SMALLCAP250", null], ["NIFTY 500", "NIFTY500", "^CRSLDX"], ["NIFTY IT", "NIFTYIT", "^CNXIT"]];
const yIdxFile = path.join(DATA_DIR, "yahoo-index.json"); let yIdxMem = null; const yIdxJobs = new Map();
// Yahoo daily history for an index (Sensex, or an NSE index before our own daily files cover a month): background, 6-hourly
async function yahooIndexBars(ysym) {
  yIdxMem ||= await readJson(yIdxFile, {});
  const c = yIdxMem[ysym], job = yIdxJobs.get(ysym);
  if ((!c || Date.now() - c.at > 6 * 3600e3) && !job?.p && !(job?.at > Date.now() - 30 * 60e3) && !(barSources.yahoo > Date.now())) {
    const p = fetchChart(ysym, { raw: true, range: "2y" }).then(async ({ bars }) => { if (bars?.length > 20) { yIdxMem[ysym] = { at: Date.now(), bars: bars.map(b => ({ t: b.t, c: b.c })) }; await writeJson(yIdxFile, yIdxMem); } })
      .catch(e => { if (e.rateLimited) barSources.yahoo = Date.now() + 15 * 60e3; }).finally(() => yIdxJobs.set(ysym, { at: Date.now(), p: null }));
    yIdxJobs.set(ysym, { at: Date.now(), p });
  }
  return yIdxMem[ysym]?.bars || [];
}
async function weekView({ period = "week", universe = "nifty500" } = {}) {
  ensureMarketDays().catch(() => {});
  const [store, idx, live, master] = await Promise.all([marketStore(), idxStore(), allIndexNames().catch(() => []), scripMaster().catch(() => ({ list: [] }))]);
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), liveBy = new Map(live.map(x => [normIndex(x.name), x]));
  const indices = [];
  for (const [name, key, ysym] of KEY_INDICES) {
    const own = key ? await eodBars(`_index-${key}`) : [], yb = ysym ? await yahooIndexBars(ysym) : [];
    const bars = own.length >= 22 || !yb.length ? own : yb;
    const lastDay = bars.length ? new Date(bars.at(-1).t * 1000 + 5.5 * 3600e3).toISOString().slice(0, 10) : "";
    const l = liveBy.get(normIndex(name)), useLive = l?.last > 0 && lastDay < today && marketIsOpen();
    const ch = indexChanges(bars, useLive ? { last: l.last, pChange: l.pChange } : null);
    indices.push({ name, ...(ch || { last: l?.last ?? null, day: l?.pChange ?? null }), source: useLive ? "NSE live" : own.length >= 22 || !yb.length ? "NSE daily" : "Yahoo" });
  }
  // which stocks: an index's constituents (from Smart indices), your own, or every liquid stock
  let set = null, label = "All stocks trading ₹5 Cr+ a day";
  if (universe === "nifty500" || universe === "nifty50") {
    const nm = universe === "nifty500" ? "NIFTY 500" : "NIFTY 50", c = idx.lists[normIndex(nm)];
    if (c?.rows?.length) { set = new Set(c.rows.map(r => r.symbol)); label = universe === "nifty500" ? "Nifty 500" : "Nifty 50"; } else { indexData(nm).catch(() => {}); label += ` (the ${nm} list is still loading)`; }
  } else if (universe === "mine") {
    const [stocks, hold, sw] = await Promise.all([readWatchlist(), readHoldStore(), readJson(swingFile(), {})]);
    set = new Set([...stocks.map(symOf), ...Object.values(hold.accounts || {}).flatMap(a => (a.holdings || []).map(h => String(h.symbol).toUpperCase())), ...(sw.positions || []).map(p => p.symbol), ...(sw.watch || []).map(w => w.symbol)]);
    label = "My watchlist, holdings and swing";
  }
  const names = new Map((master.list || []).filter(x => x.exchange === "NSE").map(x => [x.symbol, x.name]));
  const m = marketMovers(store, { period, universe: set, names });
  const watch = new Set((await readWatchlist()).map(symOf));
  for (const r of [...(m.gainers || []), ...(m.losers || [])]) r.watching = watch.has(r.symbol);
  return { indices, movers: m, universe, universeLabel: label, backfill: { ...mktBackfill, days: store.days.length } };
}

// ---- Smart indices: the stocks inside any NSE index, valued and scored (shared public cache) ----
const indexCacheFile = path.join(DATA_DIR, "index-cache.json");
let idxMem = null; const idxJobs = new Map(); // index key -> { p, at, error }
let idxValueJob = { running: false, name: null, done: 0, total: 0, failed: 0, at: null };
async function idxStore() { return (idxMem ||= await readJson(indexCacheFile, { lists: {}, all: null })); }
const idxTtl = () => (marketIsOpen() ? 15 * 60e3 : 6 * 3600e3);
// best-effort file names of the constituents CSV on NSE's archive (niftyindices format), tried when the live API is blocked
// The constituents file (niftyindices.com format) for an index: known file names first, then the usual patterns.
// Used when NSE's live API refuses the request (it often throttles or blocks servers) — no NSE session needed.
const IDX_FILES = { NIFTY50: "ind_nifty50list.csv", NIFTYNEXT50: "ind_niftynext50list.csv", NIFTY100: "ind_nifty100list.csv", NIFTY200: "ind_nifty200list.csv", NIFTYMIDCAP150: "ind_niftymidcap150list.csv", NIFTYSMALLCAP250: "ind_niftysmallcap250list.csv", NIFTY500: "ind_nifty500list.csv",
  NIFTY200MOMENTUM30: "ind_nifty200Momentum30_list.csv", NIFTY500MOMENTUM50: "ind_nifty500Momentum50_list.csv", NIFTY500QUALITY50: "ind_nifty500Quality50_list.csv", NIFTY100QUALITY30: "ind_nifty100Quality30list.csv", NIFTY200QUALITY30: "ind_nifty200Quality30_list.csv",
  NIFTYMIDCAP150QUALITY50: "ind_niftymidcap150quality50list.csv", NIFTYALPHA50: "ind_nifty_Alpha_Index.csv", NIFTY500VALUE50: "ind_nifty500Value50_list.csv", NIFTY200VALUE30: "ind_nifty200Value30_list.csv", NIFTY100LOWVOLATILITY30: "ind_Nifty100LowVolatility30list.csv",
  NIFTYDIVIDENDOPPORTUNITIES50: "ind_niftydivopp50list.csv", NIFTYALPHALOWVOLATILITY30: "ind_nifty_Alpha_LowVol30list.csv", NIFTYBANK: "ind_niftybanklist.csv", NIFTYIT: "ind_niftyitlist.csv", NIFTYPHARMA: "ind_niftypharmalist.csv", NIFTYAUTO: "ind_niftyautolist.csv", NIFTYFMCG: "ind_niftyfmcglist.csv", NIFTYMETAL: "ind_niftymetallist.csv",
  // sector files whose names do not follow the usual pattern
  NIFTYPRIVATEBANK: "ind_nifty_privatebanklist.csv", NIFTYPVTBANK: "ind_nifty_privatebanklist.csv", NIFTYFINANCIALSERVICES: "ind_niftyfinancelist.csv", NIFTYFINSERVICE: "ind_niftyfinancelist.csv",
  NIFTYPSUBANK: "ind_niftypsubanklist.csv", NIFTYREALTY: "ind_niftyrealtylist.csv", NIFTYMEDIA: "ind_niftymedialist.csv", NIFTYENERGY: "ind_niftyenergylist.csv", NIFTYINFRASTRUCTURE: "ind_niftyinfralist.csv", NIFTYINFRA: "ind_niftyinfralist.csv",
  NIFTYPSE: "ind_niftypselist.csv", NIFTYCPSE: "ind_niftycpselist.csv", NIFTYMNC: "ind_niftymnclist.csv", NIFTYINDIACONSUMPTION: "ind_niftyconsumptionlist.csv", NIFTYCONSUMPTION: "ind_niftyconsumptionlist.csv", NIFTYCOMMODITIES: "ind_niftycommoditieslist.csv",
  NIFTYOILGAS: "ind_niftyoilgaslist.csv", NIFTYOILANDGAS: "ind_niftyoilgaslist.csv", NIFTYHEALTHCAREINDEX: "ind_niftyhealthcarelist.csv", NIFTYHEALTHCARE: "ind_niftyhealthcarelist.csv", NIFTYCONSUMERDURABLES: "ind_niftyconsumerdurableslist.csv", NIFTYSERVICESSECTOR: "ind_niftyservicelist.csv" };
const NIFTYINDICES_BASE = () => (process.env.NIFTYINDICES_BASE || "https://www.niftyindices.com").replace(/\/+$/, "");
const idxCsvUrls = name => {
  const words = String(name).trim().split(/[\s-]+/).filter(Boolean);
  const camel = words.map((w, i) => (i === 0 ? w.toLowerCase() : /^[A-Za-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w)).join("");
  const lower = words.join("").toLowerCase();
  const rest = lower.replace(/^nifty/, ""); // some files are named ind_nifty_<rest>list.csv (Nifty Private Bank)
  const files = [...new Set([IDX_FILES[normIndex(name)], `ind_${camel}_list.csv`, `ind_${camel}list.csv`, `ind_${lower}list.csv`, `ind_${lower}_list.csv`, rest ? `ind_nifty_${rest}list.csv` : null].filter(Boolean))];
  return [...files.map(f => `${NIFTYINDICES_BASE()}/IndexConstituent/${f}`), ...files.map(f => `${NSE_ARCHIVE_BASE()}/content/indices/${f}`)];
};
// Prices for a constituents file: the live store, then NSE's daily closes for the whole market (last ~5 weeks), then saved history
async function priceIndexRows(rows) {
  const mk = await marketStore(), days = mk.days || [], last = days.at(-1), C = d => mk.closes?.[d] || {};
  const back = k => days[Math.max(0, days.length - 1 - k)];
  const out = [];
  for (const row of rows) {
    let r = fillFromBars(row, await eodBars(row.symbol));
    const l = C(last)[row.symbol]?.[0], p1 = C(back(1))[row.symbol]?.[0], p21 = C(back(21))[row.symbol]?.[0];
    if (!(r.price > 0) && l > 0) r = { ...r, price: l };
    if (r.pChange == null && l > 0 && p1 > 0) r.pChange = Math.round((l / p1 - 1) * 1e4) / 100;
    if (r.ch30d == null && l > 0 && p21 > 0 && days.length > 21) r.ch30d = Math.round((l / p21 - 1) * 1e4) / 100;
    const q = livePriceCache.get(`NSE:${row.symbol}`); if (q?.price > 0 && !(r.price > 0)) r = { ...r, price: q.price };
    out.push(r);
  }
  return out;
}
const idxNseSkip = new Map();
async function fetchIndexNow(name) {
  // NSE's exact name for the index (from its index list), so the live API gets what it expects
  const live = (await idxStore()).all?.list || [], exact = live.find(x => normIndex(x.name) === normIndex(name))?.name || name;
  let err = null;
  // after NSE refuses an index list, go straight to the constituents file for 30 minutes (no hammering NSE)
  if (Date.now() < (idxNseSkip.get(normIndex(exact)) || 0)) err = "NSE refused this index list earlier";
  else try { const j = parseIndexStocks(await fetchNseJson(`/api/equity-stockIndices?index=${encodeURIComponent(exact)}`, { referer: "https://www.nseindia.com/market-data/live-equity-market", soft: true })); if (j.rows.length) return { ...j, source: "NSE live", at: Date.now() }; err = "NSE returned no stocks for this index"; }
  catch (e) { err = e.message; if (e.refused) idxNseSkip.set(normIndex(exact), Date.now() + 30 * 60e3); }
  for (const u of idxCsvUrls(exact)) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", Accept: "text/csv,*/*", Referer: `${NIFTYINDICES_BASE()}/` } }); if (!r.ok) continue;
      const rows = parseIndexCsv(await r.text()); if (!rows.length) continue;
      return { index: null, rows: await priceIndexRows(rows), source: `${u.includes("niftyindices") ? "niftyindices.com" : "NSE archive"} list + daily closes (NSE live: ${String(err).slice(0, 60)})`, at: Date.now() };
    } catch { /* next */ }
  }
  throw new Error(`${err || "not available"}; the niftyindices.com list could not be downloaded either`);
}
// Cached constituents; refreshed in the background. Waits (up to 4 s) only the first time an index was never loaded.
async function indexData(name, { force = false } = {}) {
  const st = await idxStore(), key = normIndex(name), c = st.lists[key], job = idxJobs.get(key);
  if ((force || !c || Date.now() - c.at > idxTtl()) && !job?.p && !(job?.at > Date.now() - (force ? 0 : 5 * 60e3))) {
    const p = fetchIndexNow(name).then(async d => { const s2 = await idxStore(); s2.lists[key] = { name, ...d }; await writeJson(indexCacheFile, s2); idxJobs.set(key, { at: Date.now(), p: null }); })
      .catch(e => { idxJobs.set(key, { at: Date.now(), p: null, error: e.message }); console.warn(`[index] ${name}: ${e.message}`); });
    idxJobs.set(key, { at: Date.now(), p });
    if (!c && !job) await Promise.race([p, new Promise(r => setTimeout(r, 4000))]);
  }
  return { cached: (await idxStore()).lists[key] || null, pending: !!idxJobs.get(key)?.p, error: idxJobs.get(key)?.error || null };
}
async function allIndexNames() {
  const st = await idxStore();
  if ((!st.all || Date.now() - st.all.at > 24 * 3600e3) && !idxJobs.get("__all")?.p && !(idxJobs.get("__all")?.at > Date.now() - 30 * 60e3)) {
    const p = fetchNseJson("/api/allIndices", { referer: "https://www.nseindia.com/market-data/live-market-indices" }).then(async j => { const list = parseIndexList(j); if (list.length) { const s2 = await idxStore(); s2.all = { at: Date.now(), list }; await writeJson(indexCacheFile, s2); } })
      .catch(() => {}).finally(() => idxJobs.set("__all", { at: Date.now(), p: null }));
    idxJobs.set("__all", { at: Date.now(), p });
  }
  return st.all?.list || [];
}
async function indicesHome() {
  const all = await allIndexNames(), st = await idxStore(), byKey = new Map(all.map(x => [normIndex(x.name), x]));
  const curated = SMART_INDICES.map(x => { const live = byKey.get(normIndex(x.name)), c = st.lists[normIndex(x.name)]; return { ...x, last: live?.last ?? c?.index?.last ?? null, pChange: live?.pChange ?? c?.index?.pChange ?? null, count: c?.rows?.length ?? null }; });
  const known = new Set(SMART_INDICES.map(x => normIndex(x.name)));
  return { curated, others: all.filter(x => !known.has(normIndex(x.name))).map(x => ({ name: x.name, category: x.category, last: x.last, pChange: x.pChange })), valueJob: idxValueJob };
}
async function indexView(name, opts = {}) {
  const meta = SMART_INDICES.find(x => normIndex(x.name) === normIndex(name)) || { name, group: "NSE index", blurb: null };
  ensureMarketDays().catch(() => {}); // daily closes price an index that came from a constituents file
  const { cached, pending, error } = await indexData(meta.name, opts);
  if (!cached) return { name: meta.name, meta, rows: [], summary: null, pending, error, valueJob: idxValueJob };
  const [fundamentals, stocks, hold, sw, scan] = await Promise.all([readFundamentals(), readWatchlist(), readHoldStore(), readJson(swingFile(), {}), readJson(swingScanFile, { snaps: {} })]);
  const live = new Map(); for (const r of cached.rows) { const q = livePriceCache.get(`NSE:${r.symbol}`); if (q?.price > 0 && (!r.price || (q.at || 0) > cached.at)) live.set(r.symbol, q.price); }
  const rows0 = cached.rows.map(r => (live.has(r.symbol) ? { ...r, price: live.get(r.symbol) } : r));
  const unpriced = rows0.filter(r => !(r.price > 0)).slice(0, 80);
  if (unpriced.length) livePrices(unpriced.map(r => ({ symbol: r.symbol, exchange: "NSE", name: r.name })), 10 * 60e3, { budgetMs: 0 }).catch(() => {}); // prices fill in on the next refresh
  // this app's valuation for every constituent whose fundamentals are known (fetched for anyone's watchlist, or by "Value this index")
  const withF = rows0.filter(r => fundamentals[r.symbol]);
  const vrows = withF.length ? computeAll(withF.map((r, i) => ({ id: `idx${i}`, company: r.name, ticker: r.symbol, marketSymbol: r.symbol, price: r.price, low: r.low52, high: r.high52 })), fundamentals) : [];
  const val = new Map(vrows.filter(v => v.view && v.view !== "No fundamentals").map(v => { v.verdict = classify(v); return [String(v.symbol).toUpperCase(), v]; }));
  const tech = new Map(Object.entries(scan.snaps || {}).filter(([, v]) => v?.s).map(([k, v]) => [k, v.s]));
  const held = new Set([...Object.values(hold.accounts || {}).flatMap(a => (a.holdings || []).map(h => String(h.symbol).toUpperCase())), ...(sw.positions || []).map(p => p.symbol)]);
  const watch = new Set(stocks.map(symOf));
  const rows = smartRows(rows0, { val, tech, held, watch });
  return { name: meta.name, meta, index: cached.index, rows, summary: indexSummary(rows), source: cached.source, at: cached.at, pending, error, valueJob: idxValueJob, fundamentalsMissing: rows.filter(r => !fundamentals[r.symbol]).length };
}
// Fetch fundamentals for an index's stocks that have none (largest weight first), one at a time, in the background
function startIndexValuation(view, limit = 120) {
  if (idxValueJob.running) return idxValueJob;
  const targets = view.rows.filter(r => !r.valuation).sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).slice(0, limit).map((r, i) => ({ id: `idx-${i}`, company: r.name, ticker: r.symbol, marketSymbol: r.symbol }));
  idxValueJob = { running: true, name: view.name, done: 0, total: targets.length, failed: 0, at: Date.now() };
  (async () => {
    for (const t of targets) {
      try { const [r] = await runFundamentalsFetch([t], false); if (!r?.entry && !r?.skipped) idxValueJob.failed++; if (r?.rateLimited) { idxValueJob.note = "Data sites are rate-limiting: paused; press again later to continue."; break; } }
      catch { idxValueJob.failed++; }
      idxValueJob.done++;
    }
  })().finally(() => { idxValueJob.running = false; idxValueJob.endedAt = Date.now(); });
  return idxValueJob;
}

// ---- Mutual fund X-ray library: shared by every account (fund portfolios are public data, fetched once for all) ----
// Stored in the data root (MongoDB: the shared store), not per user. Which funds YOU hold, their values, units and your
// links to these portfolios stay in your own files (networth.json, holdings). Each fund remembers who added it (an
// account id, never shown to others) so only that account or the owner can delete it.
const xrayFile = path.join(DATA_DIR, "mf-xray.json");
let xrayLock = Promise.resolve();
function withXrayLock(fn) { const run = xrayLock.then(fn, fn); xrayLock = run.catch(() => {}); return run; }
const sameFund = (a, b) => (a.source?.isin && b.source?.isin && a.source.isin === b.source.isin) || normName(a.name) === normName(b.name);
// An account's own funds.json from before v5.42 (or from an older backup): moved into the shared library. A fund that is
// already there (same id, ISIN or name) is not duplicated; the account's links are pointed at the shared copy.
async function absorbUserXray() {
  const own = userFile("funds.json"), mine = await readJson(own, null);
  if (!mine) return 0;
  const uid = currentUser().id, remap = {};
  await withXrayLock(async () => {
    const st = await readJson(xrayFile, { funds: [] });
    for (const f of mine.funds || []) {
      if (!f?.id || !Array.isArray(f.holdings)) continue;
      const hit = st.funds.find(x => x.id === f.id && normName(x.name) === normName(f.name)) || st.funds.find(x => sameFund(x, f));
      if (hit) { remap[f.id] = hit.id; if (String(f.updatedAt || "") > String(hit.updatedAt || "")) Object.assign(hit, { ...f, id: hit.id, addedBy: hit.addedBy || uid }); continue; }
      const id = st.funds.some(x => x.id === f.id) ? `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}` : f.id;
      st.funds.push({ ...f, id, addedBy: uid }); remap[f.id] = id;
    }
    await writeJson(xrayFile, st);
  });
  const moved = Object.entries(remap).filter(([a, b]) => a !== b);
  if (moved.length) { // point this account's links and hand-entered funds at the shared ids
    const nw = await readJson(networthFile(), {}), m = new Map(moved);
    if (nw.links) for (const k of Object.keys(nw.links)) if (m.has(nw.links[k])) nw.links[k] = m.get(nw.links[k]);
    if (Array.isArray(nw.items)) nw.items = nw.items.map(i => (i.fundId && m.has(i.fundId) ? { ...i, fundId: m.get(i.fundId) } : i));
    await writeJson(networthFile(), nw);
  }
  await fs.rm(own, { force: true });
  console.log(`[x-ray] ${currentUser().username}: ${Object.keys(remap).length} fund portfolio(s) moved to the shared X-ray library`);
  return Object.keys(remap).length;
}
if (!process.env.NODE_TEST_CONTEXT || process.env.XRAY_MIGRATE_IN_TESTS) setTimeout(() => forEachUser(() => absorbUserXray()).catch(e => console.error(`[x-ray] ${e.message}`)), 300).unref();
// ---- Mutual fund X-ray: fetch a fund's portfolio automatically (holdings API, or the fund house's monthly file) ----
async function saveXrayFund({ id = null, name, asOf = null, holdings, source = null }) {
  const fund = await withXrayLock(async () => {
    const st = await readJson(U.fundsFile, { funds: [] });
    // another account may have added the same fund already: update that one instead of keeping two copies
    const same = !(id && st.funds.some(f => f.id === id)) ? st.funds.find(f => sameFund(f, { name, source })) : null;
    const fid = id && st.funds.some(f => f.id === id) ? id : same ? same.id : `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const prev = st.funds.find(f => f.id === fid);
    const churn = prev?.holdings?.length && prev.asOf !== asOf ? portfolioChurn(prev.holdings, holdings) : null; // what changed since the last month's portfolio
    const fund = { id: fid, name: String(prev && same ? prev.name : name).slice(0, 80), asOf: asOf ? String(asOf).slice(0, 30) : null, updatedAt: new Date().toISOString(), holdings, source: source || prev?.source || null, addedBy: prev?.addedBy || currentUser().id, churn: churn ? { ...churn, from: prev.asOf || null, at: new Date().toISOString() } : prev?.churn || null };
    st.funds = [...st.funds.filter(f => f.id !== fid), fund]; await writeJson(U.fundsFile, st);
    return fund;
  });
  const map = await readJson(nameMapFile, {}); for (const h of holdings) if (h.symbol) map[h.isin || normName(h.name)] = { symbol: h.symbol, exchange: h.exchange || "NSE", label: null }; await writeJson(nameMapFile, map);
  for (const h of holdings) if (h.symbol) await ensureInPool(h.symbol, h.exchange || "NSE", h.name, `Added from fund X-ray (${fund.name}).`);
  queueFill(holdings.filter(h => h.symbol).map(h => h.symbol), 150).catch(() => {});
  return fund;
}
// ids: { id, name, isin, link } → tries the fund house link (given or saved), then the holdings API; saves on success
async function autoFetchFund(ids) {
  const amfi = await amfiNav({ wait: true }), st = await readJson(U.fundsFile, { funds: [] }), prev = ids.id ? st.funds.find(f => f.id === ids.id) : null;
  let isin = /^INF[0-9A-Z]{9}$/.test(ids.isin || "") ? ids.isin : prev?.source?.isin || null;
  if (!isin && ids.name) isin = searchAmfi(amfi, ids.name, 1)[0]?.isin || null;
  const a = isin ? amfi[isin] : null, code = a?.[2] || prev?.source?.code || null, name = String(ids.name || prev?.name || a?.[3] || "").trim();
  if (!name && !isin) throw new Error("Pick the fund (type its name).");
  const link = String(ids.link || prev?.source?.link || "").trim() || null;
  if (link && !/^https?:\/\/[^\s]+$/i.test(link)) throw new Error("The portfolio link must start with http(s)://");
  const tried = [];
  let got = null;
  if (link) { const r = await fetchFromLink(link, name); tried.push(...r.tried); if (r.holdings?.length) got = r; }
  if (!got) { const r = await fetchFromApi({ isin, code, name }); tried.push(...r.tried); if (r.holdings?.length) got = r; }
  if (!got) return { ok: false, name, isin, tried };
  // NSE symbols for the holdings (ISIN / name, the same matching as an upload)
  const holdings = got.holdings.map(h => ({ ...h, exchange: "NSE" }));
  for (let i = 0; i < holdings.length; i += 15) {
    const chunk = holdings.slice(i, i + 15), res = await resolveHoldingSymbols(chunk.map(h => ({ name: h.name, isin: /^INE[A-Z0-9]{9}$/.test(h.isin || "") ? h.isin : null })));
    res.forEach((x, k) => { if (!chunk[k].symbol && x?.symbol) { chunk[k].symbol = x.symbol; chunk[k].exchange = x.exchange || "NSE"; } });
  }
  const fund = await saveXrayFund({ id: prev?.id || null, name: prev?.name || name.replace(/\s*-\s*(direct|regular).*$/i, "").slice(0, 80), asOf: got.asOf || null, holdings: holdings.map(h => ({ name: h.name, isin: h.isin, weight: h.weight, sector: h.sector || null, symbol: h.symbol || null, exchange: h.exchange })),
    source: { kind: got.source.kind, url: got.source.url, page: got.source.page || null, link, isin, code, fetchedAt: new Date().toISOString() } });
  return { ok: true, fund: { id: fund.id, name: fund.name, count: fund.holdings.length, asOf: fund.asOf, source: fund.source }, tried };
}
const xrayJobs = new Map(); // per user
const XJ = () => { const id = currentUser().id; if (!xrayJobs.has(id)) xrayJobs.set(id, { running: false, done: 0, total: 0, ok: [], failed: [], at: null, kind: null }); return xrayJobs.get(id); };
// every fund you hold (Zerodha / INDmoney sync, CAS, by hand) that has no X-ray portfolio yet: fetch and link it
function startXrayAll() {
  const xrayJob = XJ(); if (xrayJob.running) return xrayJob;
  Object.assign(xrayJob, { running: true, done: 0, total: 0, ok: [], failed: [], at: Date.now(), kind: "all", endedAt: null });
  (async () => {
    const held = (await syncedMutualFunds()).filter(f => !f.fundId);
    const seen = new Set(), todo = held.filter(f => { const k = f.isin || normName(f.name); if (seen.has(k)) return false; seen.add(k); return true; });
    xrayJob.total = todo.length;
    for (const f of todo) {
      try {
        const r = await autoFetchFund({ name: f.amfiName || f.name, isin: /^INF/.test(f.isin || "") ? f.isin : null });
        if (r.ok) {
          xrayJob.ok.push(f.name);
          const nw = await readJson(networthFile(), {}); const links = { ...(nw.links || {}) };
          for (const g of held) if ((g.isin && g.isin === f.isin) || normName(g.name) === normName(f.name)) links[g.key] = r.fund.id;
          await writeJson(networthFile(), { ...nw, links });
        } else xrayJob.failed.push({ name: f.name, why: r.tried.slice(-2).join("; ") || "not found" });
      } catch (e) { xrayJob.failed.push({ name: f.name, why: e.message }); }
      xrayJob.done++;
    }
  })().finally(() => { xrayJob.running = false; xrayJob.endedAt = Date.now(); });
  return xrayJob;
}
// funds with an automatic source are refreshed when their portfolio is over a month old (new month's disclosure)
function refreshStaleXray(funds) {
  const xrayJob = XJ(); if (xrayJob.running) return;
  const due = funds.filter(f => f.source && f.source.kind !== "index" && Date.now() - Date.parse(f.updatedAt || 0) > 32 * 864e5 && !(Date.now() - Date.parse(f.source.lastTry || 0) < 24 * 3600e3)).slice(0, 6);
  if (!due.length) return;
  Object.assign(xrayJob, { running: true, done: 0, total: due.length, ok: [], failed: [], at: Date.now(), kind: "refresh", endedAt: null });
  (async () => {
    for (const f of due) {
      try { const r = await autoFetchFund({ id: f.id, name: f.name }); if (r.ok) xrayJob.ok.push(f.name); else { xrayJob.failed.push({ name: f.name, why: r.tried.slice(-1)[0] || "not found" }); const st = await readJson(U.fundsFile, { funds: [] }); const g = st.funds.find(x => x.id === f.id); if (g?.source) { g.source.lastTry = new Date().toISOString(); await writeJson(U.fundsFile, st); } } }
      catch (e) { xrayJob.failed.push({ name: f.name, why: e.message }); }
      xrayJob.done++;
    }
  })().finally(() => { xrayJob.running = false; xrayJob.endedAt = Date.now(); });
}

// ---- Favourites: stocks you heart anywhere in the app (per user) ----
const favFile = () => userFile("favourites.json");
async function favouritesView() {
  const fav = (await readJson(favFile(), { symbols: [] })).symbols || [];
  if (!fav.length) return { symbols: [], rows: [] };
  const [{ rows }, hv, sw, ce, master] = await Promise.all([computeRows(), kiteHoldingsView(), readJson(swingFile(), {}), corpEvents(), scripMaster().catch(() => ({ list: [] }))]);
  const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r])), held = new Map(hv.holdings.map(h => [h.symbol, h]));
  const names = new Map((master.list || []).filter(x => x.exchange === "NSE").map(x => [x.symbol, x.name]));
  const prices = await livePrices(fav.map(sym => ({ symbol: sym, exchange: "NSE" })), LIVE_MAX_AGE(), { budgetMs: 1200 });
  const today = istDay();
  return { symbols: fav, rows: fav.map(sym => {
    const r = bySym.get(sym), q = prices.get(sym), h = held.get(sym), p = (sw.positions || []).find(x => x.symbol === sym), w = (sw.watch || []).find(x => x.symbol === sym);
    const price = q?.price ?? r?.price ?? null, ev = eventsFor(sym, { events: ce.events || [], actions: ce.actions || [], today, pastDays: 0, aheadDays: 30 })[0] || null;
    return { symbol: sym, name: r?.company || names.get(sym) || sym, price, prevClose: q?.prevClose ?? null, dayPct: q?.prevClose > 0 && price ? Math.round((price / q.prevClose - 1) * 1e4) / 100 : null, priceSource: q?.source || null,
      inWatchlist: !!r, view: r?.view && r.view !== "No fundamentals" ? r.view : null, verdict: r?.verdict?.label || null, verdictCls: r?.verdict?.cls || null, fair: r?.fairValue?.base ?? null, upside: Number.isFinite(r?.upsideToBase) ? Math.round(r.upsideToBase * 100) : null, zone: r?.zoneLow ? [r.zoneLow, r.zoneHigh] : null, pe: r?.pe ?? null,
      held: h ? { qty: h.qty, value: h.value, pnl: h.pnl, pnlPct: h.invested ? Math.round((h.value / h.invested - 1) * 1000) / 10 : null } : null,
      swing: p ? { qty: p.qty, avg: p.avgPrice, pnlPct: price ? Math.round((price / p.avgPrice - 1) * 1000) / 10 : null } : w ? { watch: true, buyBelow: w.buyBelow, dip: w.list === "dip" } : null,
      event: ev ? { label: ev.label, date: ev.date, days: ev.days, kind: ev.kind, amount: ev.amount ?? null } : null };
  }) };
}

// ---- Ask AI: Claude with the user's own Anthropic key ----
// The key is stored per user, encrypted (AES-256-GCM) with AI_KEY_SECRET or a random server secret, never sent to the
// browser and left out of backups. Only the owner may fall back to the server's ANTHROPIC_API_KEY.
const aiFile = () => userFile("ai.json"), aiKeyFile = () => userFile("ai-key.json"), aiChatsFile = () => userFile("ai-chats.json");
const ANTHROPIC_BASE = () => (process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/+$/, "");
let aiSecretMem = null;
async function aiSecret() {
  if (process.env.AI_KEY_SECRET) return process.env.AI_KEY_SECRET;
  if (aiSecretMem) return aiSecretMem;
  const f = path.join(DATA_DIR, "ai-secret.json"); let v = await readJson(f, null);
  if (!v?.secret) { v = { secret: Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(32))).toString("base64") }; await writeJson(f, v); }
  return (aiSecretMem = v.secret);
}
async function aiSettings() { const st = await readJson(aiFile(), {}); return { ...AI_DEFAULTS, ...st, usage: st.usage?.month === monthKey() ? st.usage : { month: monthKey(), input: 0, output: 0, questions: 0 } }; }
async function aiKey() {
  const own = openKey(await readJson(aiKeyFile(), null), await aiSecret());
  if (own) return { key: own, source: "yours" };
  if (currentUser().role === "owner" && process.env.ANTHROPIC_API_KEY) return { key: process.env.ANTHROPIC_API_KEY, source: "server" };
  return { key: null, source: null };
}
async function aiStatus() {
  const [st, k, sealed] = await Promise.all([aiSettings(), aiKey(), readJson(aiKeyFile(), null)]);
  const provider = AI_PROVIDERS[st.provider] ? st.provider : "anthropic", keys = await readJson(aiKeysFile(), {}), owner = currentUser().role === "owner";
  const providers = Object.entries(AI_PROVIDERS).filter(([, p]) => !p.ownerOnly || owner).map(([id, p]) => ({ id, label: p.label, free: p.free, keyless: !!p.keyless, keyHint: p.keyHint, where: p.where, privacy: p.privacy, baseEditable: !!p.ownerBase && owner, base: p.ownerBase ? providerBase(id, st) : null, hasKey: id === "anthropic" ? !!k.key : !!keys[id], savedHint: id === "anthropic" ? sealed?.hint || null : keys[id]?.hint || null, ready: id === "anthropic" ? !!k.key : !!st.providerModels?.[id]?.length && (!!p.keyless || !!keys[id] || id === "custom") }));
  const cur = providers.find(p => p.id === provider), model = provider === "anthropic" ? st.model : st.providerModel?.[provider] || null;
  return { configured: !!cur?.ready, provider, providers, keySource: provider === "anthropic" ? k.source : "yours", keyHint: cur?.savedHint || null, model, models: provider === "anthropic" ? AI_MODELS : (st.providerModels?.[provider] || []).map(id => ({ id, label: id })), privacy: st.privacy, privacyOptions: AI_PRIVACY, monthlyTokens: st.monthlyTokens, usage: st.usage };
}
// Everything the AI sees, gathered from the same views the pages use (no outside calls beyond what pages make)
async function aiSnapshot() {
  const [hv, sw, nw, us, mf, ev] = await Promise.all([kiteHoldingsView(), swingView({ alerts: false }), networthView().catch(() => null), usHoldings().catch(() => null), syncedMutualFunds().catch(() => []), upcomingEvents().catch(() => ({ events: [] }))]);
  const holdings = hv.holdings.map(h => ({ symbol: h.symbol, qty: h.qty, avgPrice: h.avgPrice, price: h.qty && h.value > 0 ? h.value / h.qty : null, invested: h.invested, value: h.value > 0 ? h.value : null, pnlPct: h.invested && h.value > 0 ? (h.value / h.invested - 1) * 100 : null,
    view: h.valuation?.view || null, fair: h.valuation?.fairValue?.base ?? null, zone: h.valuation?.zoneLow ? `${h.valuation.zoneLow}-${h.valuation.zoneHigh}` : null, pe: h.valuation?.pe ?? null, sectorPe: h.valuation?.fairMultiple ?? null, stance: h.stance ? `${h.stance.action}: ${h.stance.summary || ""}` : null }));
  const mistakes = (sw.journal?.byMistake || []).filter(g => g.trades && !/unreviewed|none/i.test(g.key || g.label || "")).sort((a, b) => b.trades - a.trades).slice(0, 3).map(g => `${g.label || g.key} (${g.trades} trades, ₹${g.pnl})`).join(", ");
  return {
    today: istDay(), holdings, favourites: (await readJson(favFile(), { symbols: [] })).symbols || [],
    swing: { positions: sw.positions, watch: sw.watch, totals: sw.totals, score: sw.score ? { trades: sw.score.trades, winRate: sw.score.winRate, avgWinPct: sw.score.avgWinPct, avgLossPct: sw.score.avgLossPct, avgHoldDays: sw.score.avgHoldDays } : null, realised: sw.realised?.pnl, mistakes },
    networth: nw ? { assets: nw.totals?.assets, liabilities: nw.totals?.liabilities, mix: (nw.classes || []).map(c => ({ label: c.label, pct: c.pct })) } : null,
    us, mf: mf.map(f => ({ name: f.name, invested: f.invested, value: f.value })),
    events: (ev.events || []).filter(e => e.days >= 0).map(e => ({ date: e.date, symbol: e.symbol, label: e.label, amount: e.amount }))
  };
}
async function aiTool(name, input = {}) {
  if (name.startsWith("stockscans__")) { // StockScans research (only what the AI sends: a company, symbol or filter)
    const ss = stockscansU.get(), t = (await ss.aiTools()).find(x => x.name === name);
    if (!t) return { error: "StockScans is not connected (Settings → StockScans)." };
    const r = await ss.call(t.real, input); return { source: "StockScans", answer: r.json ?? r.text };
  }
  const sym = String(input.symbol || "").toUpperCase().replace(/[^A-Z0-9&-]/g, "").slice(0, 20);
  if (name === "quality_check") {
    if (!sym) return { error: "symbol needed" };
    const st = await qualityStore(), set = qualitySettingsClean((await readJson(qualitySettingsFile(), null)) || {});
    let e = st.stocks[sym]; if (!e?.facts) { try { e = await qualityFetchOne(sym); await writeJson(qualityFile, st); } catch (err) { return { error: `No figures for ${sym}: ${err.message}` }; } }
    const pick = r => ({ kind: r.kind, passed: r.passed, total: r.total, verdict: r.verdict, rules: r.rules.map(x => ({ rule: x.label, value: x.shown, needs: x.need, pass: x.pass })) });
    return { symbol: sym, name: e.name, asOf: e.facts.asOf, fiveRules: pick(fiveRules(e.facts, set)), garp: { ...pick(garpCheck(e.facts, set)), peg: garpCheck(e.facts, set).peg, core: garpCheck(e.facts, set).core } };
  }
  if (name === "stock_detail") {
    if (!sym) return { error: "symbol needed" };
    const [{ rows }, scan, ce, bars] = await Promise.all([computeRows(), readJson(swingScanFile, { snaps: {} }), corpEvents(), eodBars(sym)]);
    const r = rows.find(x => String(x.symbol || "").toUpperCase() === sym);
    let tech = scan.snaps?.[sym]?.s || null; if (!tech && bars.length >= 60) tech = swingSnapshot(bars);
    const ev = eventsFor(sym, { events: ce.events || [], actions: ce.actions || [], today: istDay(), pastDays: 5, aheadDays: 45 }).map(e => ({ kind: e.kind, label: e.label, date: e.date, days: e.days, amount: e.amount ?? null }));
    if (!r && !tech) return { symbol: sym, note: "Not in the user's watchlist and no price history here: no valuation available. Suggest adding it to the watchlist in the app." , events: ev };
    const pick = r ? Object.fromEntries(["company", "price", "view", "status", "ratio", "pe", "fairMultiple", "basis", "fairValue", "upsideToBase", "zoneLow", "zoneHigh", "gapToZone", "confidence", "roce", "roe", "promoter", "salesCagr3", "profitCagr3", "debtToEquity", "dividendYield", "low", "high", "rangePos", "sector", "industry", "growthStage"].map(k => [k, r[k]]).filter(([, v]) => v !== undefined && v !== null)) : null;
    if (pick?.reasons === undefined && r?.reasons) pick.reasons = r.reasons.slice(0, 6);
    return { symbol: sym, valuation: pick, technicals: tech && { price: tech.price, changePct: tech.changePct, sma20: tech.sma20, sma50: tech.sma50, sma200: tech.sma200, rsi: tech.rsi, atrPct: tech.atrPct, high52: tech.high52, low52: tech.low52, ret1m: tech.ret1m, ret3m: tech.ret3m, rs3mVsNifty: tech.rs3m ?? null, volRatio: tech.volRatio }, events: ev };
  }
  if (name === "hold_or_sell") {
    if (!sym) return { error: "symbol needed" };
    try { const d = await decideFor({ symbol: sym }); return { symbol: sym, headline: d.headline, lean: d.lean, why: d.why, scenarios: d.scenarios.map(x => ({ title: x.title, keep: x.keep, worst: x.worst, typical: x.typical, best: x.best, keepNow: x.keepNow, saved: x.saved, notes: x.notes })), facts: d.facts }; }
    catch (e) { return { symbol: sym, error: e.message }; }
  }
  if (name === "index_stocks") {
    const v = await indexView(String(input.index || "NIFTY 50").slice(0, 80)), f = input.filter || "all";
    if (!v.rows.length) return { index: v.name, error: v.error || "The index list is not available yet (NSE did not answer)." };
    const rows = v.rows.filter(r => f === "all" || (f === "top" ? r.score >= 65 : f === "not-watching" ? !r.watching : r.tags.includes(f))).sort((a, b) => (b.score ?? -1) - (a.score ?? -1)).slice(0, 40);
    return { index: v.name, about: v.meta?.blurb || null, summary: v.summary, stocks: rows.map(r => ({ symbol: r.symbol, industry: r.industry, price: r.price, ch1m: r.ch30d, ch1y: r.ch365d, fromHigh: r.fromHigh, weight: r.weight, valuation: r.valuation ? `${r.valuation.view}${r.valuation.upside != null ? ` (${r.valuation.upside}% to fair)` : ""}${r.valuation.pe ? `, P/E ${r.valuation.pe}` : ""}` : "not valued", score: r.score, partial: r.partial, tags: r.tags, held: r.held, watching: r.watching })) };
  }
  if (name === "fund_review") {
    const v = await mfReview();
    return { funds: v.rows.map(r => ({ name: r.name, category: r.category, call: r.verdict, lean: r.lean, sharePct: r.share, returns: r.stats ? { y1: r.stats.ret1y, y3: r.stats.ret3y, y5: r.stats.ret5y, fromHigh: r.stats.fromHigh } : null, index: r.benchLabel, indexReturns: r.benchStats, reasons: r.reasons.map(x => x.text) })), overlapPairs: v.pairs, bulkNow: v.bulkNow.map(b => b.name), notes: v.notes };
  }
  if (name === "chart_read") {
    if (!sym) return { error: "symbol needed" };
    const bars = splitAdjust(await eodBars(sym)); if (bars.length < 30) return { symbol: sym, error: "Not enough daily price history saved for this stock (it needs about 30 sessions; Stock screens keep it for liquid NSE stocks)." };
    const lc = await leaderContext().catch(() => null), facts = chartFacts(bars, { nifty: lc?.nifty3m ?? null }), sec = lc?.members?.get(sym) || null;
    return { symbol: sym, ...facts, leadingSector: sec, leadingSectors: lc?.sectors.map(s => `${s.name} ${s.m3}% (3 months)`) || [], note: "Closing prices only (no intraday). Levels are zones, not exact prices." };
  }
  if (name === "swing_ideas") {
    const x = await swingIdeas(), want = input.setup && input.setup !== "any" ? input.setup : null;
    return { ideas: x.ideas.filter(i => !want || i.setup === want).slice(0, 12).map(i => ({ symbol: i.symbol, setup: i.label || i.setup, entry: `${i.entryLow ?? i.entry}-${i.entryHigh ?? i.entry}`, stop: i.stop, t1: i.t1, t2: i.t2, score: i.score, verdict: i.verdict, rsi: i.snap?.rsi, rs3m: i.snap?.rs3m, watching: i.watching })), trackRecord: x.track?.summary || null, scannedAt: x.scan?.lastRun || null };
  }
  return { error: `unknown tool ${name}` };
}
// ---- Other AI providers (OpenAI-compatible): keys per provider, sealed like the Anthropic key ----
const aiKeysFile = () => userFile("ai-keys.json"); // { provider: sealed key } (a secret file: encrypted at rest, never in backups)
const providerBase = (provider, st) => {
  const p = AI_PROVIDERS[provider]; if (!p) return null;
  const env = process.env[`AI_BASE_${provider.toUpperCase()}`]; if (env) return env.replace(/\/+$/, "");
  return String((p.ownerBase && st?.bases?.[provider]) || p.base || "").replace(/\/+$/, "") || null;
};
async function providerKey(provider) {
  if (provider === "anthropic") return (await aiKey()).key;
  const sealed = (await readJson(aiKeysFile(), {}))[provider];
  return sealed ? openKey(sealed, await aiSecret()) : null;
}
async function providerModels(provider, base, key) {
  const r = await fetch(`${base}/models`, { signal: AbortSignal.timeout(15000), headers: key ? { Authorization: `Bearer ${key}` } : {} }).catch(e => { throw new Error(`Could not reach ${AI_PROVIDERS[provider].label} at ${base} (${e.cause?.code || e.message}).`); });
  if (!r.ok) throw new Error(friendlyProviderError(provider, r.status, await r.json().catch(() => ({}))));
  const ids = chatModelIds(await r.json().catch(() => ({})));
  if (!ids.length) throw new Error(`${AI_PROVIDERS[provider].label} answered but lists no chat models${provider === "ollama" ? ": run `ollama pull llama3.1` first" : ""}.`);
  return ids;
}
// One streamed chat completion
async function openAiStream({ provider, base, key, model, messages, tools, maxTokens, signal, onText }) {
  const body = { model, messages, tools, stream: true, max_tokens: maxTokens, stream_options: { include_usage: true } };
  const call = b => fetch(`${base}/chat/completions`, { method: "POST", signal, headers: { "content-type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(provider === "openrouter" ? { "HTTP-Referer": "https://github.com/equity-watchlist", "X-Title": "Equity Watchlist" } : {}) }, body: JSON.stringify(b) });
  let r = await call(body);
  if (r.status === 400) { const t = await r.text(); if (/stream_options|include_usage/i.test(t)) { delete body.stream_options; r = await call(body); } else throw new Error(friendlyProviderError(provider, 400, (() => { try { return JSON.parse(t); } catch { return {}; } })())); }
  if (!r.ok) throw Object.assign(new Error(friendlyProviderError(provider, r.status, await r.json().catch(() => ({})))), { status: r.status });
  const col = openAiCollector(onText), feed = sseParser(col.on), dec = new TextDecoder();
  for await (const chunk of r.body) feed(dec.decode(chunk, { stream: true }));
  const out = col.result(); if (out.error) throw new Error(`${AI_PROVIDERS[provider].label}: ${out.error}`);
  return out;
}
// One call to the Messages API, streamed. onText gets text as it arrives.
async function anthropicStream({ key, model, system, messages, tools, maxTokens, signal, onText }) {
  const r = await fetch(`${ANTHROPIC_BASE()}/v1/messages`, { method: "POST", signal, headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, tools, stream: true }) });
  if (!r.ok) { const body = await r.json().catch(() => ({})); throw Object.assign(new Error(friendlyApiError(r.status, body)), { status: r.status }); }
  const col = messageCollector(onText), feed = sseParser(col.on), dec = new TextDecoder();
  for await (const chunk of r.body) feed(dec.decode(chunk, { stream: true }));
  const out = col.result(); if (out.error) throw new Error(`Anthropic: ${out.error}`);
  return out;
}
async function aiChat(req, res, b) {
  const send = (event, data) => { try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ } };
  res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  const ac = new AbortController(); res.on("close", () => ac.abort());
  try {
    const [st, k] = await Promise.all([aiSettings(), aiKey()]);
    const provider = AI_PROVIDERS[st.provider] ? st.provider : "anthropic", other = provider !== "anthropic";
    const pKey = other ? await providerKey(provider) : k.key, pBase = other ? providerBase(provider, st) : null, pModel = other ? st.providerModel?.[provider] : st.model;
    if (!other && !k.key) throw new Error("Add your Anthropic API key first (Ask AI → Settings).");
    if (other && (!pModel || !pBase || (!pKey && !AI_PROVIDERS[provider].keyless && provider !== "custom"))) throw new Error(`Finish setting up ${AI_PROVIDERS[provider].label} in Ask AI → Settings.`);
    if (st.usage.input + st.usage.output >= st.monthlyTokens) throw new Error(`This month's AI limit (${st.monthlyTokens.toLocaleString("en-IN")} tokens) is used up. Raise it in Ask AI → Settings.`);
    const question = String(b.message || "").trim().slice(0, 4000); if (!question) throw new Error("Type a question.");
    const chats = await readJson(aiChatsFile(), { chats: [] });
    let chat = chats.chats.find(c => c.id === b.chatId);
    if (!chat) { chat = { id: Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(6))).toString("hex"), title: question.slice(0, 70), at: new Date().toISOString(), messages: [] }; chats.chats.unshift(chat); }
    send("chat", { id: chat.id, title: chat.title });
    send("status", { text: "Reading your portfolio…" });
    const context = buildContext(await aiSnapshot(), { privacy: st.privacy });
    const focus = b.focus?.symbol ? `\n\nThe user asked this from the ${String(b.focus.where || "app").slice(0, 30)} screen about ${String(b.focus.symbol).toUpperCase().slice(0, 20)}.` : "";
    const ssTools = (await stockscansU.get().aiTools().catch(() => [])).map(({ real, ...t }) => t), allTools = [...AI_TOOLS, ...ssTools];
    const ssNote = ssTools.length ? "\n\n# StockScans\nThe tools starting stockscans__ read StockScans (stockscans.in) research on Indian listed companies: financials, ratios, peers, shareholding, deals, concall summaries, reports, calendars, technicals. Send them only a company name, NSE symbol or screen filter, never the user's quantities, amounts, account names or anything else from the portfolio. Say \"from StockScans\" when an answer uses them." : "";
    const system = [{ type: "text", text: AI_SYSTEM + ssNote }, { type: "text", text: `# The user's portfolio now\n${context}`, cache_control: { type: "ephemeral" } }];
    const messages = [...chat.messages.slice(-16).map(m => ({ role: m.role, content: m.text })), { role: "user", content: question + focus }];
    const usage = { input: 0, output: 0, cacheRead: 0 }, tools = [];
    let answer = "";
    if (other) { // OpenAI-compatible provider: same snapshot, same tools, in that API's shape
      const msgs = [{ role: "system", content: `${AI_SYSTEM}${ssNote}\n\n# The user's portfolio now\n${context}` }, ...messages.map(m => ({ role: m.role, content: typeof m.content === "string" ? m.content : JSON.stringify(m.content) }))], oaTools = toOpenAiTools(allTools);
      for (let round = 0; round < 6; round++) {
        send("status", { text: round ? "Thinking it through…" : `Asking ${AI_PROVIDERS[provider].label.split(" (")[0]}…` });
        const out = await openAiStream({ provider, base: pBase, key: pKey, model: pModel, messages: msgs, tools: oaTools, maxTokens: st.maxAnswerTokens, signal: ac.signal, onText: t => { answer += t; send("delta", { text: t }); } });
        usage.input += out.usage.input || Math.round(JSON.stringify(msgs).length / 4); usage.output += out.usage.output || Math.round(out.text.length / 4);
        if (!out.toolCalls.length) break;
        msgs.push({ role: "assistant", content: out.text || null, tool_calls: out.toolCalls.map(c => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.input || {}) } })) });
        for (const c of out.toolCalls) {
          send("tool", { name: c.name, symbol: c.input?.symbol || null }); tools.push(`${c.name}${c.input?.symbol ? ` ${c.input.symbol}` : ""}`);
          const r = await aiTool(c.name, c.input).catch(e => ({ error: e.message }));
          msgs.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(r).slice(0, 12000) });
        }
        if (answer && !answer.endsWith("\n")) { answer += "\n\n"; send("delta", { text: "\n\n" }); }
      }
    }
    for (let round = 0; round < 6 && !other; round++) {
      send("status", { text: round ? "Thinking it through…" : "Asking Claude…" });
      const out = await anthropicStream({ key: k.key, model: st.model, system, messages, tools: allTools, maxTokens: st.maxAnswerTokens, signal: ac.signal, onText: t => { answer += t; send("delta", { text: t }); } });
      usage.input += out.usage.input + out.usage.cacheWrite; usage.cacheRead += out.usage.cacheRead; usage.output += out.usage.output;
      const calls = out.content.filter(c => c.type === "tool_use");
      if (out.stop_reason !== "tool_use" || !calls.length) break;
      messages.push({ role: "assistant", content: out.content });
      const results = [];
      for (const c of calls) {
        send("tool", { name: c.name, symbol: c.input?.symbol || null }); tools.push(`${c.name}${c.input?.symbol ? ` ${c.input.symbol}` : ""}`);
        const r = await aiTool(c.name, c.input).catch(e => ({ error: e.message }));
        results.push({ type: "tool_result", tool_use_id: c.id, content: JSON.stringify(r).slice(0, 12000) });
      }
      messages.push({ role: "user", content: results });
      if (answer && !answer.endsWith("\n")) { answer += "\n\n"; send("delta", { text: "\n\n" }); }
    }
    chat.messages.push({ role: "user", text: question, at: new Date().toISOString() }, { role: "assistant", text: answer || "(no answer)", at: new Date().toISOString(), model: pModel, provider, tools });
    chat.messages = chat.messages.slice(-40); chat.at = new Date().toISOString();
    chats.chats = chats.chats.slice(0, 30); await writeJson(aiChatsFile(), chats);
    const cur = await readJson(aiFile(), {}), u = cur.usage?.month === monthKey() ? cur.usage : { month: monthKey(), input: 0, output: 0, questions: 0 };
    await writeJson(aiFile(), { ...cur, usage: { ...u, input: u.input + usage.input + usage.cacheRead, output: u.output + usage.output, questions: (u.questions || 0) + 1 } });
    send("done", { usage, tools, model: pModel, provider });
  } catch (e) { if (!ac.signal.aborted) send("error", { message: e.name === "TimeoutError" ? "The AI took too long to answer." : e.message }); }
  res.end();
}

// ---- Net worth: synced stocks + Kite mutual funds + everything entered by hand ----
const networthFile = () => userFile("networth.json");
async function syncedMutualFunds() {
  const store = await readHoldStore(), links = (await readJson(networthFile(), {})).links || {};
  const xr = (await readJson(U.fundsFile, { funds: [] })).funds;
  const out = [], amfi = await amfiNav();
  const add = (f, key, account, accountLabel, syncedAt, extra = {}) => {
    const link = Object.hasOwn(links, key) ? links[key] : undefined;
    const auto = link === undefined ? matchFund(f.name, xr) : null;
    const fundId = link === undefined ? auto?.id || null : link && xr.some(x => x.id === link) ? link : null;
    out.push({ ...f, key, account, accountLabel, syncedAt, fundId, autoLinked: !!auto && link === undefined, xrayName: xr.find(x => x.id === fundId)?.name || null, ...extra });
  };
  const synced = [];
  for (const [userId, acct] of Object.entries(store.accounts || {})) for (const f0 of acct.mf || []) {
    synced.push(f0);
    // a newer official NAV than the sync carried (units × today's AMFI NAV)
    const syncDay = String(acct.mfSyncedAt || acct.syncedAt || "").slice(0, 10), f = f0.units > 0 ? valueFund({ ...f0, navDate: f0.navDate || syncDay || null }, amfi) : f0;
    // P/L is always value − invested: Kite's mutual fund holdings send pnl 0, and a sync may already carry today's NAV
    if (Number.isFinite(f.value) && Number.isFinite(f.invested)) f.pnl = Math.round((f.value - f.invested) * 100) / 100;
    if (!Number.isFinite(f.avgNav) && Number.isFinite(f.invested) && f.units > 0) f.avgNav = Math.round(f.invested / f.units * 1e4) / 1e4;
    add(f, `${userId}:${f.isin}:${f.folio || ""}`, userId, acct.label || userId, acct.mfSyncedAt || acct.syncedAt, { source: "sync" });
  }
  for (const f of await importedFunds(synced)) if (!f.duplicate) add(f, `import:${f.id}`, "import", f.source === "manual" ? "Added by hand" : f.source === "cas" ? `CAS statement${f.owner ? ` · ${f.owner}` : ""}` : "Imported file", f.importedAt, { source: f.source, owner: f.owner || null });
  return out.sort((a, b) => (b.value || 0) - (a.value || 0));
}
async function networthView() {
  const [view, mf, st, xrFile] = await Promise.all([kiteHoldingsView(), syncedMutualFunds(), readJson(networthFile(), {}), readJson(U.fundsFile, { funds: [] })]);
  const items = (Array.isArray(st.items) ? st.items : []).map(i => withRecurring(i)); // EPF / PPF … with their monthly contributions added
  const per = new Map();
  for (const h of view.holdings) {
    const px = h.qty ? h.value / h.qty : 0;
    for (const a of h.accounts) { const r = per.get(a.userId) || { value: 0, invested: 0 }; r.value += px * a.qty; r.invested += (a.avgPrice || 0) * a.qty; per.set(a.userId, r); }
  }
  // whose each broker account is: the names given in the Tax view (Whose accounts are these?)
  const holderOfAcc = (await readJson(taxHoldersFile(), { holders: {} })).holders || {};
  const stocks = view.accounts.map(a => ({ account: a.userId, label: `${a.brokerName || "Zerodha"} · ${a.label}`, value: Math.round(per.get(a.userId)?.value || 0), invested: Math.round(per.get(a.userId)?.invested || 0) || null, syncedAt: a.syncedAt, owner: holderOfAcc[a.userId] || null }));
  const accts = Object.entries((await readHoldStore()).accounts || {});
  let intl;
  try { intl = (await usHoldings()).rows.filter(r => Number.isFinite(r.valueInr)).map(r => ({ key: r.key, name: `${r.name}${r.symbol && r.symbol !== r.name ? ` (${r.symbol})` : ""} · ${r.account}`, value: Math.round(r.valueInr), invested: Number.isFinite(r.investedInr) ? Math.round(r.investedInr) : null, syncedAt: r.priceDate || r.syncedAt })); }
  catch { intl = accts.flatMap(([id, a]) => (a.us || []).map((u, i) => ({ key: `${id}:${u.symbol || i}`, name: `${u.name}${u.symbol ? ` (${u.symbol})` : ""} · ${a.label || id}`, value: u.value, invested: u.invested, syncedAt: a.syncedAt }))); }
  const nw = buildNetworth({ stocks, intl, mf: mf.map(f => ({ key: f.key, name: f.name, value: f.value, invested: f.invested, syncedAt: f.syncedAt, fundId: f.fundId, isin: f.isin, owner: f.owner || holderOfAcc[f.account] || null })), items });
  // Look-through uses synced funds plus hand-entered funds that are linked to an X-ray portfolio.
  const xray = new Map(xrFile.funds.map(f => [f.id, { name: f.name, holdings: f.holdings }]));
  const fundsForLook = [...mf.map(f => ({ key: f.key, name: f.name, value: f.value, fundId: f.fundId })), ...items.filter(i => i.category === "mf").map(i => ({ key: `manual:${i.id}`, name: i.name, value: i.value, fundId: i.fundId }))];
  const look = lookThrough({ direct: view.holdings.map(h => ({ symbol: h.symbol, name: h.company || h.symbol, value: h.value })), funds: fundsForLook, xray });
  let history = Array.isArray(st.history) ? st.history : [];
  const today = istDay();
  if (nw.totals.assets > 0) {
    const next = addSnapshot(history, today, nw.totals);
    if (JSON.stringify(next.at(-1)) !== JSON.stringify(history.find(h => h.day === today))) { history = next; await writeJson(networthFile(), { ...st, history }); } // saves the stored items, not the ones with contributions added
  }
  const mfAccounts = Object.entries((await readHoldStore()).accounts || {}).filter(([, a]) => (a.broker || "zerodha") === "zerodha" || Array.isArray(a.mf)).map(([id, a]) => ({ userId: id, label: a.label, mfSyncedAt: a.mfSyncedAt || null, mfError: a.mfError || null, mfCount: (a.mf || []).length }));
  const goals = (Array.isArray(st.goals) ? st.goals : []).map(g => goalStatus(g, { net: nw.totals.net, investable: nw.totals.investable, history, today }));
  const staleManual = items.filter(i => Date.now() - new Date(i.updatedAt).getTime() > 90 * 864e5).length;
  const otherAssets = accts.flatMap(([, a]) => (a.otherAssets || []).map(o => ({ ...o, account: a.label }))).filter(o => o.value > 0);
  return { ...nw, goals, staleManual, otherAssets, today, history: history.slice(-400), change: { d30: changeSince(history, today, 30), d365: changeSince(history, today, 365) }, assetCategories: ASSET_CATEGORIES, liabilityCategories: LIABILITY_CATEGORIES, mf, mfAccounts, xrayFunds: xrFile.funds.map(f => ({ id: f.id, name: f.name, count: f.holdings.length })), lookThrough: { ...look, rows: look.rows.slice(0, 60) }, kiteConnected: view.accounts.some(a => (a.broker || "zerodha") === "zerodha") };
}
function istDay(date = new Date()) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date); } // yyyy-mm-dd

// Diffs `next` against `previous` and records (1) any change to a research field as a
// timestamped event, and (2) at most one price point per stock per IST calendar day.
// This keeps the log a meaningful research audit trail rather than a price firehose.
async function recordChanges(previous, next) {
  const history = await readHistory();
  const prevById = new Map(previous.map(s => [s.id, s]));
  const now = new Date().toISOString();
  const today = istDay();
  let touched = false;

  for (const stock of next) {
    const prev = prevById.get(stock.id);
    if (prev) {
      for (const field of RESEARCH_FIELDS) {
        const before = prev[field] ?? null, after = stock[field] ?? null;
        if (before !== after) { history.changes.push({ id: stock.id, company: stock.company, field, from: before, to: after, at: now }); touched = true; }
      }
      const beforeVerdict = prev.longTermStory?.verdict ?? null, afterVerdict = stock.longTermStory?.verdict ?? null;
      if (beforeVerdict !== afterVerdict) { history.changes.push({ id: stock.id, company: stock.company, field: "longTermStory", from: beforeVerdict, to: afterVerdict, at: now }); touched = true; }
    }
    if (Number.isFinite(stock.price)) {
      const series = history.priceSeries[stock.id] ||= [];
      const last = series.at(-1);
      if (!last || last.date !== today) { series.push({ date: today, price: stock.price }); touched = true; if (series.length > MAX_PRICE_POINTS) series.shift(); }
      else if (last.price !== stock.price) { last.price = stock.price; touched = true; }
    }
  }
  if (history.changes.length > MAX_CHANGE_LOG) history.changes = history.changes.slice(-MAX_CHANGE_LOG);
  if (touched) await writeHistory(history);
  return history;
}
// The page sends back its own copy of the watchlist (edits, refresh). If it was open for a while, its prices are older than
// the ones the server fetched since: keep, per stock, whichever price is newer (priceAt), so a stale tab never undoes a refresh.
// "fetch failed" hides the reason; Node keeps it in e.cause (ENOTFOUND = DNS, ECONNREFUSED, ETIMEDOUT, certificate errors…).
const errText = e => { const c = e?.cause; const why = c ? (c.code || c.message || "").toString() : ""; const a = c?.address ? c : c?.errors?.find?.(x => x?.address) || null; const where = c?.hostname || (a ? `${a.address}${a.port ? `:${a.port}` : ""}` : ""); return `${e?.message || e}${why && !String(e?.message).includes(why) ? ` (${why}${where ? ` ${where}` : ""})` : ""}`; };
const PRICE_FIELDS = ["price", "low", "high", "rangeUpdated", "priceAt", "priceSource", "feedStatus", "updated"];
const priceTime = s => { const t = Date.parse(s?.priceAt || ""); return Number.isFinite(t) ? t : 0; };
function keepNewerPrices(incoming, stored) {
  const byId = new Map(stored.map(s => [s.id, s])), bySym = new Map(stored.map(s => [symOf(s), s]));
  let kept = 0;
  const out = incoming.map(s => {
    const old = byId.get(s.id) || (symOf(s) && bySym.get(symOf(s)));
    if (!old || priceTime(old) <= priceTime(s)) return s;
    kept++; const next = { ...s }; for (const k of PRICE_FIELDS) if (old[k] !== undefined) next[k] = old[k];
    return next;
  });
  if (kept) console.log(`[watchlist] kept ${kept} newer server price(s) over an older copy sent by the page`);
  return out;
}
async function persistWatchlist(nextStocks, previousStocks) {
  const previous = previousStocks || await readWatchlist();
  await recordChanges(previous, nextStocks);
  await writeWatchlist(nextStocks);
  const u = currentUser(); if (u && previous.length !== nextStocks.length) notifyUser(u.id, "symbols");
}

// Yahoo: the live price field of the chart endpoint (regularMarketPrice), not the last daily bar, which can lag.
async function yahooQuote(marketSymbol, exchange = "NSE") {
  const { bars, meta } = await fetchChart(marketSymbol, { exchange, range: "5d" });
  const price = meta.price > 0 ? meta.price : bars.at(-1)?.c;
  if (!(price > 0)) throw new Error("no price returned");
  return { price: Number(price.toFixed(2)), prevClose: meta.prevClose > 0 ? meta.prevClose : null, low: meta.low52 > 0 ? meta.low52 : null, high: meta.high52 > 0 ? meta.high52 : null, asOf: meta.time ? new Date(meta.time * 1000).toISOString() : null, source: "Yahoo Finance" };
}
// Google Finance is scraped, so guard against it resolving the wrong instrument: a price >40% away from the last
// stored close is rejected and the next source is tried (a genuine split or crash can be fixed with a manual refresh).
function plausible(stock, quote) {
  if (!Number.isFinite(stock.price) || stock.price <= 0) return;
  const move = Math.abs(quote.price / stock.price - 1);
  if (move > 0.4) throw new Error(`price ₹${quote.price} is ${(move * 100).toFixed(0)}% away from the last close ₹${stock.price}; ignored`);
}
// Returns a quote from the first working source in PRICE_SOURCES. `kitePrices` holds LTPs already fetched in one batch call.
async function getQuote(stock, kitePrices) {
  const sym = String(stock.marketSymbol).toUpperCase(), errors = [], trail = [];
  let quote = null, best = null;
  const ap = kitePrices?.angel?.get(sym); // Angel One quote fetched for every stock in one go: the exchange price with its 52-week range
  if (ap) { quote = { price: ap.price, low: ap.low ?? undefined, high: ap.high ?? undefined, source: "Angel One", asOf: ap.asOf }; console.log(`[price] ${sym}: angel: ✓ ₹${ap.price}`); return { ...quote, fallbackErrors: [] }; }
  for (const src of PRICE_SOURCES) {
    const t0 = Date.now();
    try {
      if (src === "kite") { const p = kitePrices.get(sym); if (!p) { trail.push("kite: no LTP"); continue; } quote = { price: Number(p.toFixed(2)), source: "Kite MCP (Zerodha LTP)" }; }
      else if (src === "nse") { if (stock.exchange === "BSE") { trail.push("nse: BSE stock, skipped"); continue; } if (nseCooldown()) { trail.push(`nse: cooling down until ${new Date(nseCooldown()).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })} (${lastNseStatus || "blocked"})`); errors.push("nse: cooling down"); continue; } const q = await paced("nse", 350, () => fetchNseQuote(sym)); if (!(q.price > 0)) throw new Error("answered without a price"); quote = { price: q.price, low: q.low52 || null, high: q.high52 || null, asOf: q.asOf || null, source: "NSE" }; plausible(stock, quote); }
      else if (src === "yahoo") quote = await yahooQuote(stock.marketSymbol, stock.exchange);
      else if (src === "screener") { if (stock.exchange === "BSE") { trail.push("screener: BSE stock, skipped"); continue; } if (screenerCooldown()) { trail.push(`screener: cooling down until ${new Date(screenerCooldown()).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}`); errors.push("screener: cooling down"); continue; } quote = await paced("screener", 1200, () => fetchScreenerPrice(stock)); plausible(stock, quote); }
      else { if (googleCooldown()) { trail.push("google: cooling down"); errors.push("google: cooling down"); continue; } quote = await paced("google", 500, () => fetchGoogleQuote(sym, { exchange: googleExchange(stock) })); plausible(stock, quote); }
      trail.push(`${src}: ✓ ₹${quote.price}${quote.asOf ? ` @ ${new Date(quote.asOf).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}` : ""} (${Date.now() - t0} ms)`);
    } catch (e) { quote = null; errors.push(`${src}: ${errText(e)}`); trail.push(`${src}: ✗ ${errText(e).slice(0, 160)} (${Date.now() - t0} ms)`); }
    // NSE is the exchange's own price: done. Other sites can lag (Yahoo's NSE feed is often ~15 min behind, Screener has no
    // time stamp), so while the market is open keep asking the next source and use the most recent quote.
    if (quote) { best = pickFresher(best, quote); quote = null; if (isFresh({ ...best, source: best.source === "NSE" ? "NSE" : best.source })) break; }
  }
  quote = best;
  if (quote && quote.source !== "NSE" && marketIsOpen() && !(quote.asOf && Date.now() - Date.parse(quote.asOf) < 3 * 60e3)) trail.push(`using ${quote.source} (${quote.asOf ? `${Math.round((Date.now() - Date.parse(quote.asOf)) / 60e3)} min old` : "no time stamp"})`);
  console.log(`[price] ${sym}: ${trail.join(" → ") || "no sources configured"}`);
  if (!quote) throw new Error(errors.join(" | ") || "no price source available (check PRICE_SOURCES)");
  // Kite's LTP has no 52-week range. Borrow it from Yahoo/Google when the stored range is missing or older than a day.
  if (!(quote.low > 0 && quote.high > 0)) {
    const stale = !(stock.low > 0 && stock.high > 0) || Date.now() - new Date(stock.rangeUpdated || 0).getTime() > RANGE_MAX_AGE_MS;
    if (stale) for (const src of PRICE_SOURCES.filter(s => s === "yahoo" || s === "google")) {
      try { const r = src === "yahoo" ? await yahooQuote(stock.marketSymbol, stock.exchange) : await fetchGoogleQuote(sym, { exchange: googleExchange(stock) }); if (r.low > 0 && r.high > 0) { quote.low = r.low; quote.high = r.high; quote.rangeSource = r.source; break; } } catch { /* range is optional */ }
    }
  }
  return { ...quote, fallbackErrors: errors };
}
// BSE-only stocks (often newly listed, usually a numeric scrip code) are priced from Yahoo ".BO" / Google "BOM"; Kite LTP is asked for NSE stocks only.
const googleExchange = stock => (stock.exchange === "BSE" ? "BOM" : googleConfig.exchange);
async function fetchKitePrices(stocks) {
  const kc = PRICE_SOURCES.includes("kite") ? await anyKiteWithSession() : null;
  if (!kc) return new Map(); // never logged in: do not contact Kite
  try { return await kc.ltp(stocks.filter(s => s.exchange !== "BSE").map(s => s.marketSymbol).filter(Boolean)); }
  catch (e) { console.warn(`[kite] LTP unavailable, using the next price source: ${e.loginRequired ? "login required (Integrations tab)" : e.message}`); return new Map(); }
}
async function refreshOne(stock, withNews, kitePrices = new Map()) {
  if (!stock.marketSymbol) { console.warn(`[refresh] ${stock.company}: skipped — ticker confirmation needed`); return { ...stock, feedStatus: "Ticker confirmation needed" }; }
  try {
    console.log(`[refresh] ${stock.company} (${stock.marketSymbol}): fetching price${withNews ? " and news" : ""}`);
    const quote = await getQuote(stock, kitePrices);
    if (quote.fallbackErrors.length) console.warn(`[refresh] ${stock.company}: used ${quote.source} after ${quote.fallbackErrors.join(" | ")}`);
    const hasRange = quote.low > 0 && quote.high > 0;
    // Keep the stored range when the source did not supply one, but never let the price sit outside it.
    const low = hasRange ? quote.low : (stock.low > 0 ? Math.min(stock.low, quote.price) : quote.price), high = hasRange ? quote.high : (stock.high > 0 ? Math.max(stock.high, quote.price) : quote.price);
    const values = { ...stock, price: quote.price, low, high, ...(hasRange ? { rangeUpdated: new Date().toISOString() } : {}), updated: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), priceAt: quote.asOf || new Date().toISOString(), priceSource: quote.source, feedStatus: "Price refreshed" };
    const newsAge = Date.now() - new Date(stock.newsUpdated || 0).getTime();
    if (withNews && newsAge > 6 * 60 * 60 * 1000) {
      try {
        const q = encodeURIComponent(`${stock.company} India stock`);
        const rss = await (await fetch(`https://news.google.com/rss/search?q=${q}&hl=en-IN&gl=IN&ceid=IN:en`, { headers: { "User-Agent": "EquityWatchlist/0.1 research@localhost" } })).text();
        const item = rss.match(/<item>[\s\S]*?<title><!\[CDATA\[(.*?)\]\]>/i) || rss.match(/<item>[\s\S]*?<title>(.*?)<\/title>/i);
        if (item) { values.latestNews = clean(item[1]); values.newsUpdated = new Date().toISOString(); values.newsSource = "Google News RSS"; }
      } catch { values.newsSource = "News refresh unavailable"; }
    }
    console.log(`[refresh] ${stock.company}: ₹${values.price}; 52W ₹${values.low}–₹${values.high}${values.latestNews ? "; news updated" : ""}`);
    return values;
  } catch (error) { console.error(`[refresh] ${stock.company}: ${error.message}`); return { ...stock, feedStatus: `Refresh failed: ${error.message}` }; }
}
async function mapLimit(items, limit, worker) { const results = new Array(items.length); let cursor = 0; async function run() { while (cursor < items.length) { const i = cursor++; results[i] = await worker(items[i]); } } await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run)); return results; }
// The stocks you actively follow: every watchlist, holdings, swing positions / watchlist and favourites. Stocks
// tracked only because they are inside an X-ray fund (hundreds of them) keep their saved numbers and are valued when
// the fund is opened, but are left out of the price refresh, the Refresh button and the daily chart scan: refreshing
// them all made the free data sites block the server.
async function activeSymbols() {
  const [lists, st, hold, fav, themes] = await Promise.all([readLists().catch(() => ({ lists: [] })), readJson(swingFile(), {}), readHoldStore(), readJson(favFile(), { symbols: [] }), readJson(themePlanFile(), null)]);
  const set = new Set();
  for (const l of lists.lists || []) for (const x of l.symbols || []) set.add(String(x).toUpperCase());
  for (const x of [...(st.positions || []), ...(st.watch || [])]) set.add(x.symbol);
  for (const a of Object.values(hold.accounts || {})) for (const h of a.holdings || []) if (h.symbol) set.add(String(h.symbol).toUpperCase());
  for (const x of fav.symbols || []) set.add(String(x).toUpperCase());
  { const m = await readJson(muhuratFile(), { picks: [] }); for (const p of [...(m.picks || []), ...(m.watch || [])]) if (p.symbol) set.add(String(p.symbol).toUpperCase()); } // Diwali Muhurat picks and watchlist
  for (const t of themes?.themes || []) for (const x of t.symbols || []) { const sym = typeof x === "string" ? x : x?.symbol; if (sym) set.add(String(sym).toUpperCase()); } // Long-term theme stocks
  for (const x of await trackerSymbols()) set.add(x); // Sector tracker
  return set;
}
async function refreshWatchlist(stocks, withNews = true, { only = null } = {}) { const act = only ? stocks.filter(s => only.has(symOf(s))) : stocks; console.log(`[refresh] Starting ${act.length}-stock refresh${withNews ? " with news" : ""}${only ? ` (${stocks.length - act.length} fund-only stocks left as they are)` : ""} (sources: ${PRICE_SOURCES.join(" → ")}).`); const kitePrices = await fetchKitePrices(act); kitePrices.angel = await batchAngel(act.map(s => ({ symbol: symOf(s), exchange: s.exchange || "NSE", last: s.price }))); const refreshed = await mapLimit(stocks, 3, stock => (only && !only.has(symOf(stock)) ? stock : refreshOne(stock, withNews, kitePrices))); await persistWatchlist(refreshed, stocks); if (refreshed.some(s => s.feedStatus === "Price refreshed")) { lastPriceRefreshAt = new Date().toISOString(); await writeJson(userFile("meta.json"), { ...(await readJson(userFile("meta.json"), {})), lastPriceRefresh: lastPriceRefreshAt }); } const bySrc = {}; for (const r of refreshed) if (r.feedStatus === "Price refreshed") bySrc[r.priceSource] = (bySrc[r.priceSource] || 0) + 1; console.log(`[refresh] Finished: ${refreshed.filter(s => s.feedStatus === "Price refreshed").length}/${stocks.length} prices refreshed ${JSON.stringify(bySrc)}; ${refreshed.filter(s => String(s.feedStatus).startsWith("Refresh failed")).length} failed.`); return refreshed; }
function marketIsOpen() { if (process.env.MARKET_ALWAYS_OPEN === "1") return true; // testing only
  return marketIsOpenNow(); }
function marketIsOpenNow() { const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts().filter(p => p.type !== "literal").map(p => [p.type, p.value])); const minutes = Number(parts.hour) * 60 + Number(parts.minute); return !["Sat", "Sun"].includes(parts.weekday) && minutes >= 555 && minutes <= 930; }
// Swing alerts: every 5 minutes during market hours, per account (positions hitting the profit target or add levels).
setInterval(() => { if (marketIsOpen()) forEachUser(async () => { const st = await readJson(swingFile(), {}); if ((st.positions || []).length || (st.watch || []).length) await swingView(); }); }, 5 * 60 * 1000).unref();
// Background work runs once per account, each inside that account's own context (its files, its Kite login).
async function forEachUser(fn) { for (const u of auth.listUsers()) { try { await asUser(u, fn); } catch (e) { console.error(`[background] ${u.username}: ${e.message}`); } } }
// ---- Live prices for every account, every PRICE_REFRESH_SECONDS (default 60) while the market is open ----
// Each stock is fetched once for all accounts: NSE one by one (paced), then Yahoo in batches of 40, then Yahoo's chart,
// Google and Screener for what is left, inside a time budget. A run that takes longer simply delays the next one.
// Every 3 minutes by default (was 1): the free price sites block an address that asks too often. PRICE_REFRESH_SECONDS overrides.
const PRICE_REFRESH_SEC = Math.max(30, Number(process.env.PRICE_REFRESH_SECONDS) || 180);
const LIVE_MAX_AGE = () => Math.max(60e3, PRICE_REFRESH_SEC * 800); // a cached quote younger than this is not fetched again
const priceState = { running: false, lastRun: null, lastDurationMs: null, lastCount: 0, lastFailed: 0, bySource: {}, lastError: null };
const quoteCache = new Map(); // "EX:SYM" -> { price, low, high, prevClose, asOf, source, at }
let priceRun = null;
async function fetchQuotesFast(items, budgetMs) {
  const out = new Map(), key = i => `${i.exchange}:${i.symbol}`, deadline = Date.now() + budgetMs;
  const fresh = q => q && (q.source === "NSE" || (q.asOf && Date.now() - Date.parse(q.asOf) < 3 * 60e3) || !marketIsOpen());
  const ok = (i, q) => { if (!(q?.price > 0)) return false; if (i.last > 0 && Math.abs(q.price / i.last - 1) > 0.4) return false; return true; }; // a quote 40% off the last price = wrong instrument
  // 1. Head start: one Yahoo request for every stock at once (a few hundred ms when it works).
  for (const [sym, v] of await batchAngel(items)) { const it = items.find(x => x.symbol === sym); if (it && ok(it, v)) out.set(key(it), v); }
  for (const [sym, v] of await batchKite(items.filter(i => !out.has(key(i))))) { const it = items.find(x => x.symbol === sym); if (it && ok(it, v)) out.set(key(it), v); }
  for (const [sym, v] of await batchYahoo(items.filter(i => !out.has(key(i))), { minGapMs: 0 })) { const it = items.find(x => x.symbol === sym); if (it && ok(it, v)) out.set(key(it), v); }

  // 2. Exactly the Swing page's path for everything else (NSE → Yahoo → Google → Screener, newest quote wins), four
  //    stocks at a time; each site keeps its own pacing. Whatever is unfinished at the deadline completes in the
  //    background into the shared cache, and syncLivePrices() writes it to the watchlists on the next check.
  const todo = items.filter(i => !fresh(out.get(key(i))));
  let next = 0;
  const worker = async () => { while (next < todo.length && Date.now() < deadline) { const i = todo[next++]; try { const v = await fetchLiveQuote(i); if (ok(i, v)) out.set(key(i), pickFresher(out.get(key(i)), v)); } catch { /* next stock */ } } };
  await Promise.race([Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker)), new Promise(r => setTimeout(r, Math.max(0, deadline - Date.now())))]);
  if (next < todo.length) { const rest = todo.slice(next); next = todo.length; (async () => { for (const i of rest) await fetchLiveQuote(i).catch(() => {}); })(); }
  return out;
}
async function refreshAllPrices({ user = null, force = false } = {}) {
  if (priceRun) { await priceRun.catch(() => {}); if (!force) return priceState; }
  priceRun = (async () => {
    const t0 = Date.now(); priceState.running = true; priceState.lastError = null;
    try {
      // Everything to price: watchlists + swing positions and swing watchlists, of one account or all
      const items = new Map(), accounts = [];
      const collect = async () => {
        const [stocks, st, act] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), activeSymbols()]);
        accounts.push(currentUser());
        for (const x of stocks) { const sym = symOf(x); if (sym && act.has(sym)) items.set(`${x.exchange || "NSE"}:${sym}`, { symbol: sym, exchange: x.exchange || "NSE", last: x.price }); }
        for (const x of [...(st.positions || []), ...(st.watch || [])]) { const k = `${x.exchange || "NSE"}:${x.symbol}`; if (!items.has(k)) items.set(k, { symbol: x.symbol, exchange: x.exchange || "NSE" }); }
        { const m = await readJson(muhuratFile(), { picks: [] }); for (const p of [...(m.picks || []), ...(m.watch || [])]) { const k = `NSE:${p.symbol}`; if (!items.has(k)) items.set(k, { symbol: p.symbol, exchange: "NSE" }); } } // Diwali Muhurat picks and watchlist
      };
      if (user) await asUser(user, collect); else await forEachUser(collect);
      const all = [...items.values()], need = all.filter(i => force || !(livePriceCache.get(`${i.exchange}:${i.symbol}`)?.at > Date.now() - LIVE_MAX_AGE()));
      // The header button waits ~12 s (the rest finishes in the background); the timer allows most of its interval.
      const got = await fetchQuotesFast(need, force ? 12e3 : Math.max(20e3, PRICE_REFRESH_SEC * 800));
      for (const [k, q] of got) quoteCache.set(k, { ...q, at: Date.now() });
      // Write each account's watchlist from the shared live cache (same store the Swing page reads) and check its alerts
      const bySource = {};
      for (const q of got.values()) bySource[q.source] = (bySource[q.source] || 0) + 1;
      for (const u of accounts) await asUser(u, async () => {
        const r = await syncLivePrices();
        if (r.changed) await runAlerts((await computeRows()).rows).catch(() => {});
      });
      Object.assign(priceState, { lastRun: new Date().toISOString(), lastDurationMs: Date.now() - t0, lastCount: got.size, lastFailed: Math.max(0, need.length - got.size), bySource });
      if (got.size) lastPriceRefreshAt = priceState.lastRun;
      if (need.length) console.log(`[prices] ${got.size}/${need.length} quotes in ${((Date.now() - t0) / 1000).toFixed(1)} s ${JSON.stringify(bySource)}${need.length - got.size ? `; ${need.length - got.size} without a price` : ""}${user ? ` (asked by ${user.username})` : ""}`);
    } catch (e) { priceState.lastError = e.message; console.error(`[prices] ${e.message}`); }
    finally { priceState.running = false; }
    return priceState;
  })();
  try { return await priceRun; } finally { priceRun = null; }
}
setInterval(() => { if (marketIsOpen() && !priceRun) refreshAllPrices().catch(() => {}); }, PRICE_REFRESH_SEC * 1000).unref();
// After the close (15:40–17:00 IST, weekdays), once a day: the official closing price, which is only published after 15:30.
// Without it the last automatic price of the day would be the one from 15:15–15:30.
let lastCloseRefreshDay = null;
setInterval(() => {
  const t = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts().reduce((a, p) => ({ ...a, [p.type]: p.value }), {});
  const mins = Number(t.hour) * 60 + Number(t.minute), day = istDay();
  if (["Sat", "Sun"].includes(t.weekday) || mins < 940 || mins > 1020 || lastCloseRefreshDay === day) return;
  lastCloseRefreshDay = day; console.log("[refresh] Closing-price refresh for every account.");
  forEachUser(async () => { const stocks = await readWatchlist(); if (stocks.length) { await refreshWatchlist(stocks, false, { only: await activeSymbols() }); await runAlerts((await computeRows()).rows); } });
}, 5 * 60 * 1000).unref();

// Daily (after 19:00 IST) refresh of stale or missing fundamentals, a few at a time. Disable with AUTO_FUNDAMENTALS=0.
let lastAutoDay = null;
async function autoFundamentals() {
  if (process.env.AUTO_FUNDAMENTALS === "0") return;
  const day = istDay(), hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format());
  if (hour < 19 || lastAutoDay === day || yahooCooldown()) return;
  lastAutoDay = day;
  await forEachUser(autoFundamentalsForUser);
}
async function autoFundamentalsForUser() {
  const [stocks, map] = await Promise.all([readWatchlist(), readFundamentals()]);
  const due = stocks.filter(s => symOf(s) && !(map[symOf(s)]?.asOf && Date.now() - new Date(map[symOf(s)].asOf).getTime() < 7 * 864e5)).slice(0, 15);
  if (!due.length) return;
  console.log(`[fundamentals] Scheduled refresh of ${due.length} stale/missing stock(s).`);
  for (let i = 0; i < due.length; i += 5) await runFundamentalsFetch(due.slice(i, i + 5), false).catch(e => console.error(`[fundamentals] scheduled run failed: ${e.message}`));
}
setInterval(() => { autoFundamentals().catch(() => {}); }, 30 * 60 * 1000).unref();
// On start, fill any watchlist stock that has never been valued (AUTO_FUNDAMENTALS=0 switches this off too).
if (process.env.AUTO_FUNDAMENTALS !== "0" && !process.env.NODE_TEST_CONTEXT) setTimeout(() => forEachUser(async () => { const st = await readLists(); await queueFill([...new Set(st.lists.flatMap(l => l.symbols))]); }), 15000).unref();

async function appHandler(req, res, url) {
  try {
    if (url.pathname === "/api/health") return reply(res, 200, { ok: true, lastPriceRefreshAt, marketOpen: marketIsOpen(), provider: `${PRICE_SOURCES.join(" → ")} price feeds + Google News RSS`, priceSources: PRICE_SOURCES, kiteEnabled: kite.config.enabled, scheduledRefresh: `Every ${PRICE_REFRESH_SEC} seconds during NSE cash-market hours, plus once after the close`, yahooCooldownUntil: yahooCooldown() || null, googleCooldownUntil: googleCooldown() || null, nseCooldownUntil: nseCooldown() || null });
    // "version" changes whenever any of this account's prices changes (also quotes that finished in the background).
    const priceVersion = stocks => stocks.reduce((m, x) => Math.max(m, Date.parse(x.updatedAt || "") || 0, Date.parse(x.priceAt || "") || 0), 0) + ":" + stocks.reduce((s, x) => s + (Number(x.price) || 0), 0).toFixed(2);
    const myPending = stocks => stocks.filter(x => livePending.has(`${x.exchange || "NSE"}:${symOf(x)}`)).length;
    // Results, dividends, bonuses for everything you track, next 30 days (and the last few)
    if (url.pathname === "/api/events/upcoming" && req.method === "GET") return reply(res, 200, await upcomingEvents());
    if (url.pathname === "/api/tracker" && req.method === "GET") return reply(res, 200, await trackerView());
    if (url.pathname === "/api/tracker/tradingview" && req.method === "GET") { // a TradingView watchlist file, one ### section per sector
      const t = await readJson(trackerFile(), { groups: [] });
      const seen = new Set(), body = t.groups.flatMap(g => { const syms = g.items.filter(i => i.symbol).map(i => `${i.exchange === "BSE" ? "BSE" : "NSE"}:${i.symbol.replace(/[&-]/g, "_")}`).filter(x => !seen.has(x) && seen.add(x)); return syms.length ? [`###${g.title.replace(/[,#\r\n]+/g, " ").trim().slice(0, 60)}`, ...syms] : []; }).join(",");
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": 'attachment; filename="sector-tracker-tradingview.txt"', "Cache-Control": "no-store" }); return res.end(body);
    }
    if (url.pathname.startsWith("/api/tracker/") && req.method === "POST") {
      const op = url.pathname.slice("/api/tracker/".length), b = await readBody(req);
      let err = null;
      await withUserLock(async () => {
        const t = await readJson(trackerFile(), { groups: [] }), g = t.groups.find(x => x.id === b.groupId);
        if (op === "import") {
          const parsed = parseTrackerText(b.text); if (!parsed.length) { err = "Nothing to add: put each sector on its own line (e.g. \"1. Optical Fiber\") and its stocks under it (\"* HFCL\")."; return; }
          if (b.mode === "replace") t.groups = [];
          for (const p of parsed) {
            let grp = t.groups.find(x => x.title.toLowerCase() === p.title.toLowerCase()); if (!grp) { grp = { id: tid(), title: p.title, items: [] }; t.groups.push(grp); }
            const have = new Set(grp.items.map(i => i.input.toLowerCase())); grp.items.push(...await trackerResolveAll(p.names.filter(n => !have.has(n.toLowerCase()))));
          }
        } else if (op === "item" && g) {
          const it = g.items.find(x => x.id === b.itemId);
          if (b.remove && it) g.items = g.items.filter(x => x !== it);
          else if (b.unlisted && it) Object.assign(it, { status: "unlisted", symbol: null });
          else if (it && b.symbol && /^[A-Z0-9&-]{1,20}$/.test(String(b.symbol).toUpperCase())) Object.assign(it, { symbol: b.exchange === "BSE" ? String(b.symbol).toUpperCase() : cleanSymbol(b.symbol), exchange: b.exchange === "BSE" ? "BSE" : "NSE", name: String(b.name || it.name).slice(0, 80), status: "ok", candidates: [] });
          else if (b.add) g.items.push(...await trackerResolveAll(String(b.add).split(/\s*[,;\n]\s*/).map(x => x.trim()).filter(Boolean).slice(0, 30)));
          else if (b.retry && it) Object.assign(it, (await trackerResolveAll([it.input]))[0], { id: it.id });
          else { err = "Which stock?"; return; }
        } else if (op === "group") {
          if (b.add) t.groups.push({ id: tid(), title: String(b.add).trim().slice(0, 60) || "New sector", items: [] });
          else if (g && b.remove) t.groups = t.groups.filter(x => x !== g);
          else if (g && b.title) g.title = String(b.title).trim().slice(0, 60);
          else if (g && (b.move === -1 || b.move === 1)) { const i = t.groups.indexOf(g), j = i + b.move; if (j >= 0 && j < t.groups.length) [t.groups[i], t.groups[j]] = [t.groups[j], t.groups[i]]; }
          else { err = "Which sector?"; return; }
        } else { err = "Unknown action."; return; }
        t.groups = t.groups.slice(0, 40); t.updatedAt = new Date().toISOString(); await writeJson(trackerFile(), t);
      });
      if (err) return reply(res, 400, { message: err });
      return reply(res, 200, await trackerView());
    }
    if (url.pathname === "/api/quality" && req.method === "GET") {
      const p = k => url.searchParams.get(k), pickOf = (v, list, d) => (list.includes(v) ? v : d);
      return reply(res, 200, await qualityPage({ mode: pickOf(p("mode"), ["rules", "garp"], "rules"), size: pickOf(p("size"), ["all", "large", "mid", "small", "mine"], "all"), show: pickOf(p("show"), ["pass", "near", "all"], "pass"), kind: pickOf(p("kind"), ["all", "general", "bank", "nbfc"], "all") }));
    }
    if (url.pathname === "/api/quality/stock" && req.method === "GET") { // one stock, read now if it was never checked
      const sym = String(url.searchParams.get("symbol") || "").toUpperCase().replace(/[^A-Z0-9&-]/g, "").slice(0, 20);
      if (!sym) return reply(res, 400, { message: "Enter an NSE symbol." });
      const st = await qualityStore(), s = qualitySettingsClean((await readJson(qualitySettingsFile(), null)) || {});
      let e = st.stocks[sym];
      if (!e?.facts || url.searchParams.get("fresh") === "1") {
        const queue = async why => { st.first = [sym, ...(st.first || []).filter(x => x !== sym)].slice(0, 50); await writeJson(qualityFile, st); const known = qualityFacts((await readFundamentals())[sym] || {}); const k = e?.facts || (Object.keys(known).length ? known : null);
          return reply(res, 202, { symbol: sym, queued: true, until: screenerCooldown() || null, why, name: e?.name || k?.companyName || sym, facts: k, rules: k ? fiveRules(k, s) : null, garp: k ? garpCheck(k, s) : null, partial: !e?.facts }); };
        if (screenerCooldown()) return queue("paused");
        try { e = await Promise.race([qualityFetchOne(sym), new Promise((_, no) => setTimeout(() => no(Object.assign(new Error("slow"), { slow: true })), 25000).unref())]); await writeJson(qualityFile, st); }
        catch (err) { if (err instanceof ScreenerBlocked || err.slow) return queue(err.slow ? "slow" : "paused"); return reply(res, 502, { message: err.message }); }
      }
      return reply(res, 200, { symbol: sym, name: e.name, at: e.at, facts: e.facts, rules: fiveRules(e.facts, s), garp: garpCheck(e.facts, s) });
    }
    if (url.pathname === "/api/quality/settings" && req.method === "POST") { const s = qualitySettingsClean(await readBody(req)); await writeJson(qualitySettingsFile(), s); return reply(res, 200, { settings: s }); }
    if (url.pathname === "/api/quality/run" && req.method === "POST") { const b = await readBody(req); runQualityBuild({ force: !!b.force }); return reply(res, 200, { started: true }); }
    if (url.pathname === "/api/events/dividend-months" && req.method === "GET") { // dividends by calendar month: who pays in Jan, Feb…
      const scope = url.searchParams.get("scope") === "all" ? "all" : "held", { where, qty, names, prices } = await trackedStocks();
      const syms = [...where.keys()].filter(s => scope === "all" || where.get(s).has("holding") || where.get(s).has("swing"));
      const divCache = await readJson(dividendsFile, {}), missing = syms.filter(s => !divCache[s]);
      if (missing.length) fetchDividendsFor(missing.slice(0, 60)).catch(() => {}); // history comes in the background, one stock a second
      const live = s => livePriceCache.get(`NSE:${s}`)?.price || prices.get(s) || null;
      const view = dividendMonths(syms.map(s => ({ symbol: s, name: names.get(s) || s, qty: qty.get(s) || 0, where: [...where.get(s)], price: live(s) })), await allDividends(new Set(syms)), istDay());
      return reply(res, 200, { ...view, scope, fetching: Math.min(missing.length, 60), failed: syms.filter(s => divCache[s]?.error).length });
    }
    if (url.pathname === "/api/events/refresh" && req.method === "POST") { refreshCorpEvents({ force: true }).catch(() => {}); return reply(res, 202, { started: true }); }
    if (url.pathname === "/api/eod/status" && req.method === "GET") { const st = await readJson(eodStateFile, {}); return reply(res, 200, { lastDay: st.lastDay || null, daysStored: (st.days || []).length, backfilled: st.backfilled || null, running: eodState.running, backfill: eodState.backfill, lastError: eodState.lastError }); }
    if (url.pathname === "/api/eod/run" && req.method === "POST") { if (currentUser().role !== "owner") return reply(res, 403, { message: "Owner only." }); runEod().catch(() => {}); return reply(res, 202, { started: true }); }
    if (url.pathname === "/api/prices/status" && req.method === "GET") {
      const { stocks } = await syncLivePrices(), latest = stocks.reduce((m, x) => Math.max(m, Date.parse(x.priceAt || "") || 0), 0);
      return reply(res, 200, { ...priceState, stream: streamView(), intervalSec: PRICE_REFRESH_SEC, marketOpen: marketIsOpen(), myLatestPriceAt: latest ? new Date(latest).toISOString() : null, version: priceVersion(stocks), pending: myPending(stocks) });
    }
    // Refresh now: answers at once; prices stream to the page over /api/events as they arrive, then a "refresh" event
    // carries the summary (wait=1 keeps the old behaviour of answering when done, for scripts).
    if (url.pathname === "/api/prices/refresh" && req.method === "POST") {
      const user = currentUser(), t0 = Date.now();
      const finish = async () => {
        const st = await refreshAllPrices({ user, force: true });
        return asUser(user, async () => {
          const { stocks } = await syncLivePrices(), latest = stocks.reduce((m, x) => Math.max(m, Date.parse(x.priceAt || "") || 0), 0);
          const pending = myPending(stocks);
          // Not priced in this refresh and not still loading = the sources had nothing for it
          const failedStocks = stocks.filter(x => symOf(x)).filter(x => !(livePriceCache.get(`${x.exchange || "NSE"}:${symOf(x)}`)?.at >= t0) && !livePending.has(`${x.exchange || "NSE"}:${symOf(x)}`)).map(symOf);
          const out = { ...st, intervalSec: PRICE_REFRESH_SEC, marketOpen: marketIsOpen(), myLatestPriceAt: latest ? new Date(latest).toISOString() : null, version: priceVersion(stocks), pending, failedStocks: failedStocks.slice(0, 8), failedCount: failedStocks.length, tookMs: Date.now() - t0 };
          notifyUser(user.id, "refresh", out);
          return out;
        });
      };
      // Start this account's quotes right away, even while the minute-timer's run is still busy (the two share in-flight requests)
      { const [stocks, sw] = await Promise.all([readWatchlist(), readJson(swingFile(), {})]); const items = new Map();
        for (const x of stocks) if (symOf(x)) items.set(`${x.exchange || "NSE"}:${symOf(x)}`, { symbol: symOf(x), exchange: x.exchange || "NSE", last: x.price });
        for (const x of [...(sw.positions || []), ...(sw.watch || [])]) items.set(`${x.exchange || "NSE"}:${x.symbol}`, { symbol: x.symbol, exchange: x.exchange || "NSE" });
        if (!priceRun) { /* the forced run below fetches them */ } else (async () => { const list = [...items.values()]; let k = 0; const w = async () => { while (k < list.length) await fetchLiveQuote(list[k++]).catch(() => {}); }; await Promise.all([w(), w(), w(), w()]); })(); }
      if (url.searchParams.get("wait") === "1") return reply(res, 200, await finish());
      finish().catch(e => notifyUser(user.id, "refresh", { error: e.message }));
      return reply(res, 202, { started: true });
    }
    // Live updates for this page: new prices for this account's stocks, refresh results. One stream per open tab.
    if (url.pathname === "/api/events" && req.method === "GET") {
      const user = currentUser(); let syms = new Set();
      const loadSyms = async () => { const [stocks, st, hold, act] = await Promise.all([readWatchlist(), readJson(swingFile(), {}), readHoldStore(), activeSymbols().catch(() => new Set())]); syms = new Set([...[...act].map(x => `NSE:${x}`), ...stocks.filter(x => symOf(x)).map(x => `${x.exchange || "NSE"}:${symOf(x)}`), ...[...(st.positions || []), ...(st.watch || [])].map(x => `${x.exchange || "NSE"}:${x.symbol}`), ...Object.values(hold.accounts || {}).flatMap(a => (a.holdings || []).filter(h => h.symbol).map(h => `${h.exchange === "BSE" ? "BSE" : "NSE"}:${String(h.symbol).toUpperCase()}`))]); };
      await loadSyms();
      res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
      const send = (event, data) => { try { res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ } };
      let batch = {}, timer = null;
      const onQuote = (key, q) => {
        if (!syms.has(key)) return;
        batch[key.slice(key.indexOf(":") + 1)] = { price: q.price, asOf: q.asOf || null, source: q.source, prevClose: q.prevClose ?? null, ...(q.stream ? { stream: true, dayOpen: q.dayOpen ?? null, dayHigh: q.dayHigh ?? null, dayLow: q.dayLow ?? null, volume: q.volume ?? null } : {}) };
        if (!timer) timer = setTimeout(() => { timer = null; const b = batch; batch = {}; send("prices", { quotes: b, at: Date.now() }); }, 150);
      };
      const onUser = (uid, event, data) => { if (uid === user.id) { if (event === "symbols") asUser(user, loadSyms).catch(() => {}); else send(event, data); } };
      priceBus.on("quote", onQuote); priceBus.on("user", onUser);
      const hb = setInterval(() => { try { res.write(": keep-alive\n\n"); } catch { /* closed */ } }, 25e3);
      const rs = setInterval(() => asUser(user, loadSyms).catch(() => {}), 60e3);
      send("hello", { marketOpen: marketIsOpen(), intervalSec: PRICE_REFRESH_SEC, symbols: syms.size, streaming: angelStream.status().state === "live" });
      req.on("close", () => { priceBus.off("quote", onQuote); priceBus.off("user", onUser); clearInterval(hb); clearInterval(rs); clearTimeout(timer); });
      return;
    }
    // Live price for a few stocks right now (Get valuation, opening a stock): the Swing page's path, then saved for every screen
    if (url.pathname === "/api/prices/live" && req.method === "POST") {
      const { symbols } = await readBody(req); const stocks = await readWatchlist();
      const items = (Array.isArray(symbols) ? symbols : []).slice(0, 20).map(s => String(s).toUpperCase()).map(sym => { const x = stocks.find(y => symOf(y) === sym); return { symbol: sym, exchange: x?.exchange || "NSE", last: x?.price }; });
      if (!items.length) return reply(res, 400, { message: "symbols required" });
      const got = await livePrices(items, 20e3, { budgetMs: 8000 });
      await syncLivePrices();
      return reply(res, 200, { prices: Object.fromEntries([...got].filter(([, v]) => !v.stale).map(([k, v]) => [k, { price: v.price, source: v.source, asOf: v.asOf || null }])), pending: got.pending });
    }
    // Logos for the stocks on screen: which ones are ready (with a version for the browser cache); the rest are looked up
    if (url.pathname === "/api/logos" && req.method === "POST") {
      const b = await readBody(req), syms = [...new Set((Array.isArray(b.symbols) ? b.symbols : []).map(x => String(x).toUpperCase()).filter(x => /^[A-Z0-9&-]{1,20}$/.test(x)))].slice(0, 400);
      const st = await logoStore(), have = {}, pending = [];
      const known = syms.some(x => st[x]?.none && !st[x].domain) ? await knownWebsites() : null;
      for (const x of syms) { const e = st[x]; if (e?.data) have[x] = e.at.toString(36); else if (LOGOS && (!logoFresh(e) || (e?.none && !e.domain && known?.has(x)))) { if (e?.none && !e.domain && known?.has(x)) delete st[x]; pending.push(x); } }
      if (pending.length) queueLogos(pending).catch(() => {});
      return reply(res, 200, { have, pending, enabled: LOGOS });
    }
    // You tell the app a company's website (when no logo was found): its icon is fetched from there
    if (url.pathname === "/api/logos/site" && req.method === "POST") {
      const b = await readBody(req), sym = String(b.symbol || "").toUpperCase(), web = String(b.website || "").trim(), domain = domainOf(/^https?:\/\//i.test(web) ? web : `https://${web}`);
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym) || !domain) return reply(res, 400, { message: "Type the company's website, for example lemontreehotels.com" });
      const st = await logoStore();
      const tries = [`https://www.${domain}/apple-touch-icon.png`, `https://${domain}/apple-touch-icon.png`, `${process.env.LOGO_FAVICON_BASE || "https://www.google.com"}/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`].filter(u => !process.env.LOGO_FAVICON_BASE || !u.includes(domain + "/apple"));
      let got = null; for (const u of tries) { try { got = await logoGet(u, 6000); } catch { got = null; } if (got) break; }
      st[sym] = got ? { at: Date.now(), domain, src: `${domain} (you)`, manual: true, type: got.type, data: got.buf.toString("base64") } : { at: Date.now(), domain, none: true, manual: true }; saveLogosSoon();
      return reply(res, got ? 200 : 404, got ? { ok: true, version: st[sym].at.toString(36) } : { message: `No usable icon found on ${domain}. Initials stay.` });
    }
    if (url.pathname === "/api/logos/status" && req.method === "GET") {
      const st = await logoStore(), v = Object.values(st);
      return reply(res, 200, { enabled: LOGOS, found: v.filter(e => e.data).length, none: v.filter(e => e.none).length, failed: v.filter(e => e.error).length, queued: logoQueue.size, running: logoBusy, pausedUntil: logoPauseUntil > Date.now() ? new Date(logoPauseUntil).toISOString() : null, lastError: logoLastError });
    }
    if (url.pathname.startsWith("/api/logo/") && req.method === "GET") {
      const sym = decodeURIComponent(url.pathname.slice(10)).toUpperCase(), e = (await logoStore())[sym];
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym) || !e?.data) { res.writeHead(404, { "Cache-Control": "no-store" }); return res.end(); }
      const buf = Buffer.from(e.data, "base64");
      res.writeHead(200, { "Content-Type": e.type, "Content-Length": buf.length, "Cache-Control": "private, max-age=2592000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" });
      return res.end(buf);
    }
    if (url.pathname === "/api/chart/lines" && req.method === "POST") {
      const b = await readBody(req), symbol = String(b.symbol || "").trim().toUpperCase();
      if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Which stock?" });
      try {
        let lines = [];
        await withUserLock(async () => { const st = applyDrawingOp(await readJson(chartLinesFile(), {}), symbol, b.op, b.line || b); await writeJson(chartLinesFile(), st); lines = st[symbol] || []; });
        return reply(res, 200, { lines });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/stock/info" && req.method === "GET") { // company info panel on the stock card
      const sym = String(url.searchParams.get("symbol") || "").trim().toUpperCase(); if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Which stock?" });
      return reply(res, 200, await companyInfo(sym, String(url.searchParams.get("name") || "").slice(0, 120) || null));
    }
    if (url.pathname === "/api/chart" && req.method === "GET") {
      const symbol = String(url.searchParams.get("symbol") || "").trim().toUpperCase(), exchange = url.searchParams.get("exchange") === "BSE" ? "BSE" : "NSE", tf = CHART_TF[url.searchParams.get("tf")] ? url.searchParams.get("tf") : "6M";
      if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Which stock?" });
      const [d, levels, events, lines, sw] = await Promise.all([chartBars(symbol, exchange, tf), chartLevels(symbol), chartMarks(symbol), readJson(chartLinesFile(), {}), readJson(swingFile(), {})]);
      const live = livePriceCache.get(`${exchange}:${symbol}`), pos = (sw.positions || []).find(p => p.symbol === symbol);
      return reply(res, 200, { symbol, exchange, tf, ...d, levels, events, lines: lines[symbol] || [], position: pos ? { id: pos.id, stopLoss: pos.stopLoss ?? null, avgPrice: pos.avgPrice } : null, streaming: angelStream.status().state === "live", live: live ? { price: live.price, prevClose: live.prevClose ?? null, source: live.source, asOf: live.asOf || null } : null });
    }
    if (url.pathname === "/api/prices/now" && req.method === "POST") { // manualRetryAt: per source, when ⟳ last lifted its pause
      // ⟳ on one stock: fetch it right now, first in line. Sources paused after a refusal get one more try, and a
      // logged-in Kite answers last if nothing else does (an explicit request, so a possibly late Kite price is better
      // than a two-day-old close). Answers with the price, or with what every source said.
      const b = await readBody(req), sym = String(b.symbol || "").trim().toUpperCase(), ex = b.exchange === "BSE" ? "BSE" : "NSE";
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Which stock?" });
      const key = `${ex}:${sym}`, before = livePriceCache.get(key);
      await livePending.get(key)?.catch(() => null); // a fetch already running for it: let it finish, then go again
      // A paused source gets one extra try per 15 minutes from ⟳, not one per click: pressing ⟳ on several stocks
      // in a row would otherwise ask a site that is refusing us again and again, and lengthen its ban.
      const now = Date.now(), retried = [];
      for (const [name, paused, reset] of [["NSE", nseCooldown, resetNse], ["Screener", screenerCooldown, resetScreener], ["Google", googleCooldown, resetGoogle], ["Yahoo", chartCooldown, () => chartBackoff.reset()]]) {
        if (!paused()) continue;
        if (now - (manualRetryAt.get(name) || 0) >= 15 * 60e3) { manualRetryAt.set(name, now); reset(); retried.push(name); }
      }
      const stocks = await readWatchlist(), x = stocks.find(y => symOf(y) === sym);
      if (KITE_PRICES && kiteDownUntil > Date.now() && !kiteDownWhy?.startsWith("login")) kiteDownUntil = 0; // ⟳: give Kite another go unless it needs a login
      if (angelDownUntil > Date.now() && !angelDownWhy?.startsWith("login")) angelDownUntil = 0;
      let q = (await batchAngel([{ symbol: sym, exchange: ex }])).get(sym) || (await batchKite([{ symbol: sym, exchange: ex }])).get(sym) || null;
      if (!q) q = await fetchLiveQuote({ symbol: sym, exchange: ex, last: x?.price, name: x?.company }).catch(() => null);
      const errs = q ? [] : [...(ANGEL_PRICES ? [`Angel One: ${angelDownUntil > Date.now() ? angelDownWhy : "not connected or no price"}`] : []), ...(KITE_PRICES ? [`Kite: ${kiteDownUntil > Date.now() ? kiteDownWhy : "no price"}`] : []), ...(liveErrs.get(key) || [])];
      if (!q && ex === "NSE" && !PRICE_SOURCES.includes("nse")) { // the exchange's own quote, asked for even when PRICE_SOURCES leaves it out
        try { const n = await fetchNseQuote(sym); if (n.price > 0) { q = { price: n.price, prevClose: n.prevClose ?? null, low: n.low52 || null, high: n.high52 || null, source: "NSE", asOf: n.asOf || new Date().toISOString(), at: Date.now() }; setLive(key, q); } }
        catch (e) { errs.unshift(`NSE: ${errText(e).slice(0, 90)} (NSE is not in your PRICE_SOURCES=${PRICE_SOURCES.join(",")})`); }
      }
      if (!q && !KITE_PRICES) {
        try { const kc = await anyKiteWithSession(); if (kc) { const p = (await kc.ltp([sym], ex)).get(sym); if (p > 0) { q = { price: p, prevClose: before?.prevClose ?? null, source: "Kite", asOf: new Date().toISOString(), at: Date.now() }; setLive(key, q); } else errs.push("Kite: no price returned"); } else errs.push("Kite: not logged in"); }
        catch (e) { errs.push(`Kite: ${errText(e).slice(0, 80)}`); }
      }
      if (q) await syncLivePrices().catch(() => {});
      console.log(`[live] ⟳ ${sym}: ${q ? `${q.source} ₹${q.price}` : `no price (${errs.join(" | ")})`}`);
      return reply(res, q ? 200 : 502, q ? { symbol: sym, price: q.price, source: q.source, asOf: q.asOf || null, prev: before?.price ?? null } : { symbol: sym, message: `No source gave ${sym} a price right now.`, errors: errs });
    }
    if (url.pathname === "/api/price-compare" && req.method === "GET") {
      // Every source for one symbol, one at a time, ignoring cool-downs: shows exactly what each site answers from this machine.
      const symbol = (url.searchParams.get("symbol") || "").trim().toUpperCase();
      if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Pass ?symbol=NSE_SYMBOL, for example ?symbol=RELIANCE." });
      const ex = url.searchParams.get("exchange") === "BSE" ? "BSE" : "NSE";
      const timed = async fn => { const t0 = Date.now(); try { const r = await fn(); return { ...r, ms: Date.now() - t0 }; } catch (e) { return { error: errText(e), ms: Date.now() - t0, rateLimited: !!e.rateLimited }; } };
      resetNse(); resetScreener(); resetGoogle();
      const out = { symbol, exchange: ex, at: new Date().toISOString(), order: PRICE_SOURCES, proxy: process.env.HTTPS_PROXY || process.env.https_proxy || null, sources: {} };
      out.sources.nse = ex === "BSE" ? { error: "BSE stock" } : await timed(async () => { const q = await fetchNseQuote(symbol); return { price: q.price, high: q.high52, low: q.low52, source: "NSE" }; });
      out.sources.yahoo = await timed(() => yahooQuote(symbol, ex));
      out.sources.screener = ex === "BSE" ? { error: "BSE stock" } : await timed(() => fetchScreenerPrice({ marketSymbol: symbol }));
      out.sources.google = await timed(() => fetchGoogleQuote(symbol, { exchange: ex === "BSE" ? "BOM" : googleConfig.exchange }));
      out.sources.kite = !KITE_PRICES ? { skipped: "not used for prices (add kite to PRICE_SOURCES to use it)" } : await timed(async () => { const kc = await anyKiteWithSession(); if (!kc) throw new Error("not logged in"); const p = (await kc.ltp([symbol])).get(symbol); if (!p) throw new Error("no LTP returned"); return { price: p, source: "Kite" }; });
      const prices = Object.values(out.sources).map(x => x.price).filter(Number.isFinite);
      out.maxSpreadPct = prices.length > 1 ? Number(((Math.max(...prices) / Math.min(...prices) - 1) * 100).toFixed(2)) : null;
      out.working = Object.entries(out.sources).filter(([, v]) => Number.isFinite(v.price)).map(([k]) => k);
      console.log(`[price-test] ${symbol}: ${Object.entries(out.sources).map(([k, v]) => `${k} ${Number.isFinite(v.price) ? `✓ ₹${v.price}` : v.skipped ? "–" : `✗ ${String(v.error).slice(0, 80)}`} (${v.ms ?? 0} ms)`).join(" | ")}`);
      return reply(res, 200, out);
    }
    if (url.pathname === "/api/debug/log" && req.method === "GET") {
      if (currentUser()?.role !== "owner") return reply(res, 403, { message: "Owner only (the log covers every account)." });
      const f = String(url.searchParams.get("filter") || "").toLowerCase(), n = Math.min(1500, Number(url.searchParams.get("lines")) || 400);
      const lines = DEBUG_LOG.filter(l => !f || l.toLowerCase().includes(f)).slice(-n);
      return reply(res, 200, { lines, total: DEBUG_LOG.length, priceSources: PRICE_SOURCES, node: process.version, marketOpen: marketIsOpen() });
    }
    if (url.pathname === "/api/thesis" && req.method === "GET") return reply(res, 200, await thesisView());
    if (url.pathname === "/api/thesis/save" && req.method === "POST") {
      const body = await readBody(req), symbol = String(body.symbol || "").trim().toUpperCase();
      if (!(await readWatchlist()).some(x => symOf(x) === symbol)) return reply(res, 404, { message: `${symbol || "(none)"} is not in the watchlist.` });
      const store = await readJson(U.thesesFile, {}); let clean;
      try { clean = sanitizeThesis(body, store[symbol]); } catch (error) { return reply(res, 400, { message: error.message }); }
      const prev = store[symbol];
      store[symbol] = { ...(prev || {}), ...clean, createdAt: prev?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      await writeJson(U.thesesFile, store);
      return reply(res, 200, await thesisView());
    }
    if (url.pathname === "/api/thesis/remove" && req.method === "POST") {
      const { symbol } = await readBody(req), store = await readJson(U.thesesFile, {}), key = String(symbol || "").toUpperCase();
      if (!store[key]) return reply(res, 404, { message: "No thesis for that stock." });
      delete store[key]; await writeJson(U.thesesFile, store);
      return reply(res, 200, await thesisView());
    }
    if (url.pathname === "/api/holdings" && req.method === "GET") return reply(res, 200, await kiteHoldingsView());
    if (url.pathname.startsWith("/api/stockscans/")) {
      const ss = stockscansU.get(), op = url.pathname.slice("/api/stockscans/".length);
      const fail = e => reply(res, e.authRequired ? 401 : 502, { message: e.authRequired ? "StockScans needs you to log in again: press Connect." : e.network ? `StockScans could not be reached: ${e.message}` : e.message, loginRequired: !!e.authRequired });
      if (op === "callback" && req.method === "GET") { // StockScans' Allow page sends the browser back here
        const code = url.searchParams.get("code"), state = url.searchParams.get("state"), err = url.searchParams.get("error_description") || url.searchParams.get("error");
        const page = (ok, msg) => reply(res, ok ? 200 : 400, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ok ? "StockScans connected" : "StockScans login did not finish"}</title><body style="font:15px system-ui;margin:40px auto;max-width:560px;padding:0 16px"><h2>${ok ? "✓ StockScans connected" : "Login did not finish"}</h2><p>${String(msg).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])}</p><p><a href="/#settings">Back to the app</a></p>`, "text/html; charset=utf-8");
        if (err) return page(false, `StockScans said: ${err}`);
        if (!code || !ss.ownsState(state)) return page(false, "This login link is old or was started from another login. Press Connect again in Settings.");
        try { await ss.finish({ code, state }); return page(true, "Ask AI can now read StockScans research, and stock pages show a StockScans panel. You can close this tab."); }
        catch (e) { return page(false, e.message); }
      }
      try {
        if (op === "status" && req.method === "GET") return reply(res, 200, ss.status());
        if (op === "kinds" && req.method === "GET") return reply(res, 200, { connected: ss.connected(), kinds: ss.connected() ? await ss.kinds() : [] });
        if (op === "test" && req.method === "GET") return reply(res, 200, { ...ss.status(), tools: await ss.test() });
        if (req.method !== "POST") return reply(res, 405, { message: "Use POST." });
        const b = await readBody(req);
        if (op === "connect") return reply(res, 200, await ss.connect({ redirectUri: `${baseOf(req)}/api/stockscans/callback` }));
        if (op === "disconnect") { await ss.disconnect(); return reply(res, 200, ss.status()); }
        if (op === "ai") { await ss.setAi(b.on); return reply(res, 200, ss.status()); }
        if (op === "lookup") {
          const symbol = String(b.symbol || "").toUpperCase().replace(/[^A-Z0-9&-]/g, "").slice(0, 20), kind = String(b.kind || "");
          if (!symbol || !SS_KINDS[kind]) return reply(res, 400, { message: "Pick a stock and what to look up." });
          return reply(res, 200, await ss.lookup({ kind, symbol, company: String(b.company || "").slice(0, 80) || null }));
        }
        return reply(res, 404, { message: "Unknown StockScans action." });
      } catch (e) { return fail(e); }
    }
    if (url.pathname.startsWith("/api/brokers/")) {
      // Angel One / Dhan / Groww: read-only login, holdings sync and disconnect (brokers.mjs). Secrets stay in .env.
      const fail = e => reply(res, e.setup ? 400 : e.loginRequired || e.authRequired ? 401 : 502, { message: e.message, loginRequired: !!(e.loginRequired || e.authRequired), loginUrl: e.loginUrl || null });
      if (url.pathname === "/api/brokers/mcp/callback" && req.method === "GET") {
        // The broker's OAuth consent page sends you back here; finish the login and tell the user to return to the app.
        const code = url.searchParams.get("code"), state = url.searchParams.get("state"), err = url.searchParams.get("error_description") || url.searchParams.get("error");
        const owner = MCP_BROKERS.map(id => brokerMcp[id]).find(b => b.ownsState(state));
        const page = (ok, msg) => reply(res, ok ? 200 : 400, `<!doctype html><meta charset="utf-8"><title>${ok ? "Connected" : "Login failed"}</title><body style="font:15px system-ui;margin:40px;max-width:560px"><h2>${ok ? "✓ Connected" : "Login did not finish"}</h2><p>${msg.replace(/[<>&]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</p><p>You can close this tab and return to the Integrations tab.</p></body>`, "text/html; charset=utf-8");
        if (err) return page(false, `The broker said: ${err}`);
        if (!owner || !code) return page(false, "This login link is stale or was not started from this app. Press Connect again.");
        try { await owner.finishOAuth({ code, state }); return page(true, `${owner.name} MCP is connected. Press Sync holdings in the ${owner.name} card.`); }
        catch (e) { return page(false, e.message); }
      }
      const mm = url.pathname.match(/^\/api\/brokers\/(angel|dhan|indmoney)\/mcp\/(status|config|connect|disconnect|tools|preview)$/);
      if (mm) {
        const b = brokerMcp[mm[1]], op = mm[2];
        try {
          if (op === "status" && req.method === "GET") return reply(res, 200, await b.status());
          if (op === "tools" && req.method === "GET") return reply(res, 200, { tools: await b.tools() });
          if (op === "preview" && req.method === "GET") return reply(res, 200, await b.preview());
          if (req.method !== "POST") return reply(res, 405, { message: "Use POST." });
          if (op === "config") { const body = await readBody(req); await b.setConfig(body); return reply(res, 200, b.config()); }
          if (op === "connect") return reply(res, 200, await b.connect());
          if (op === "disconnect") { await b.disconnect(); return reply(res, 200, { ok: true }); }
        } catch (e) { return reply(res, e.authRequired || e.loginRequired ? 401 : e.network ? 502 : 400, { message: e.message, loginRequired: !!e.loginRequired, authRequired: !!e.authRequired, loginUrl: e.loginUrl || null }); }
      }
      if (url.pathname === "/api/brokers/status" && req.method === "GET") {
        const list = (await Promise.all(Object.values(brokers).map(c => c.status()))).map(s => brokerMcp[s.id] ? { ...s, mcp: brokerMcp[s.id].config() } : s);
        return reply(res, 200, { brokers: list, readOnlyRoutes: READ_ONLY_ROUTES, accounts: kiteAccountsSummary(await readHoldStore()) });
      }
      const m = url.pathname.match(/^\/api\/brokers\/(angel|dhan|groww|indmoney)\/(login|sync|disconnect|settings)$/);
      if (!m || req.method !== "POST") return reply(res, 404, { message: "Unknown broker operation." });
      const viaMcp = op0 => op0 === "sync" && brokerMcp[m[1]]?.config().via === "mcp";
      const client = viaMcp(m[2]) ? brokerMcp[m[1]] : brokers[m[1]], op = m[2];
      try {
        if (op === "login") return reply(res, 200, await client.login(await readBody(req)));
        if (op === "disconnect") { await client.forget(); return reply(res, 200, { ok: true }); }
        // Saves the details typed on the Integrations tab (data/broker-credentials.json, mode 600), then reports the new
        // status, which logs in by itself when the saved details allow it.
        if (op === "settings") { const body = await readBody(req); await client.saveSettings({ values: body.values || {}, clear: Array.isArray(body.clear) ? body.clear : [] }); return reply(res, 200, await client.status()); }
        const { label } = await readBody(req);
        await syncBrokerAccount(client, { label, viaMcpFlag: viaMcp(op) });
        return reply(res, 200, await kiteHoldingsView());
      } catch (e) { return fail(e); }
    }
    if (url.pathname.startsWith("/api/kite/")) {
      const op = url.pathname.slice("/api/kite/".length);
      const fail = e => reply(res, e.loginRequired ? 401 : 502, { message: e.message, loginRequired: !!e.loginRequired });
      if (op === "callback" && req.method === "GET") { const out = await kiteOAuthCallback(url); return reply(res, out.ok ? 200 : 400, kiteCallbackPage(out), "text/html; charset=utf-8"); }
      if (op === "slots" && req.method === "GET") {
        const list = await kiteSlotList();
        const slots = await Promise.all(list.map(async sl => { const c = await kiteFor(sl.id); return { ...sl, removable: sl.id !== "main", ...(await c.status()) }; }));
        return reply(res, 200, { slots, enabled: kite.config.enabled });
      }
      if (op === "slots/add" && req.method === "POST") {
        const { label } = await readBody(req); const list = await kiteSlotList();
        if (list.length >= 8) return reply(res, 400, { message: "At most 8 Zerodha accounts." });
        const id = `acct${Date.now().toString(36)}`;
        await writeJson(U.kiteSlotsFile, { slots: [...list.filter(x => x.id !== "main"), { id, label: String(label || "").trim().slice(0, 60) || `Account ${list.length + 1}` }] });
        return reply(res, 200, { ok: true, id });
      }
      if (op === "slots/remove" && req.method === "POST") {
        const { slot } = await readBody(req); if (!slot || slot === "main") return reply(res, 400, { message: "The first account cannot be removed (disconnect it instead)." });
        try { await (await kiteFor(slot)).forget(); } catch {}
        kiteClients.delete(`${currentUser().id}:${slot}`); await fs.rm(userFile(`kite-session-${slot}.json`), { force: true }); await fs.rm(userFile(`kite-oauth-${slot}.json`), { force: true });
        await writeJson(U.kiteSlotsFile, { slots: (await kiteSlotList()).filter(x => x.id !== "main" && x.id !== slot) });
        return reply(res, 200, { ok: true });
      }
      const slotId = url.searchParams.get("slot") || "main";
      let kc; try { kc = await kiteFor(slotId); } catch (e) { return reply(res, 404, { message: e.message }); }
      const slotLabel = (await kiteSlotList()).find(x => x.id === slotId)?.label;
      if (op === "status" && req.method === "GET") return reply(res, 200, { ...(await kc.status()), readOnlyTools: READ_ONLY_TOOLS, accounts: kiteAccountsSummary(await readHoldStore()) });
      if (op === "tools" && req.method === "GET") { try { return reply(res, 200, { tools: await kc.listTools() }); } catch (e) { return fail(e); } }
      if (op === "login" && req.method === "POST") { try { return reply(res, 200, await kc.login({ redirectUri: `${PUBLIC_URL}/api/kite/callback` })); } catch (e) { return fail(e); } }
      if (op === "diagnose" && req.method === "GET") return reply(res, 200, await kc.diagnose());
      if (op === "disconnect" && req.method === "POST") { await kc.forget(); return reply(res, 200, { ok: true }); }
      if (op === "holdings" && req.method === "GET") return reply(res, 200, await kiteHoldingsView());
      if (op === "sync" && req.method === "POST") {
        // Reads the profile and holdings of the Zerodha account logged in on this slot and stores them, keyed by Kite user id.
        try {
          const { label } = await readBody(req);
          const out = await syncKiteSlot(kc, slotId, slotLabel, label);
          return reply(res, 200, { ...(await kiteHoldingsView()), mfSynced: out.mf.length, mfError: out.mfError });
        } catch (e) { return fail(e); }
      }
      if (op === "remove-account" && req.method === "POST") {
        const { userId } = await readBody(req); const store = await readJson(U.kiteHoldingsFile, { accounts: {} });
        if (!store.accounts?.[userId]) return reply(res, 404, { message: "Unknown account." });
        delete store.accounts[userId]; if (store.hiddenEq) store.hiddenEq = store.hiddenEq.filter(x => x !== userId); await writeJson(U.kiteHoldingsFile, store);
        return reply(res, 200, await kiteHoldingsView());
      }
      return reply(res, 404, { message: "Unknown Kite operation." });
    }
    if (url.pathname === "/api/freshness" && req.method === "GET") return reply(res, 200, await freshnessView());
    if (url.pathname === "/api/backups" && req.method === "GET") { const name = currentUser().username.replace(/[^\w.-]/g, "_"), status = backupState.last || await readJson(path.join(DATA_DIR, "backup-status.json"), null); return reply(res, 200, { list: await listLocal(backupDir(), name), status: status ? { day: status.day, at: status.at, mine: status.accounts.find(a => a.account === currentUser().username) || null, errors: currentUser().role === "owner" ? status.errors : [], s3: status.s3, dir: currentUser().role === "owner" ? status.dir : null, accounts: currentUser().role === "owner" ? status.accounts.length : null } : null, keepDays: backupConfig().keepDays, s3: !!backupConfig().s3, owner: currentUser().role === "owner" }); }
    if (url.pathname === "/api/backups/run" && req.method === "POST") { if (currentUser().role !== "owner") return reply(res, 403, { message: "Owner only." }); return reply(res, 200, await runBackups()); }
    if (url.pathname === "/api/backups/restore" && req.method === "POST") { const { day } = await readBody(req); if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) return reply(res, 400, { message: "Pick a backup day." }); const name = currentUser().username.replace(/[^\w.-]/g, "_"); let b; try { b = gunz(await readLocal(backupDir(), day, name)); } catch { return reply(res, 404, { message: "No backup of your account for that day." }); } const names = await restoreBackup(b, { replace: true }); console.log(`[backup] ${currentUser().username} restored the automatic backup of ${day}.`); return reply(res, 200, { ok: true, restored: names.length, day }); }
    if (url.pathname === "/api/backup" && req.method === "GET") {
      const b = await makeBackup(url.searchParams.get("secrets") === "1");
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="equity-watchlist-${b.account}-${istDay()}.json"` });
      return res.end(JSON.stringify(b, null, 2));
    }
    if (url.pathname === "/api/restore" && req.method === "POST") {
      try { const b = await readBody(req); const names = await restoreBackup(b.backup, { replace: !!b.replace }); console.log(`[backup] ${currentUser().username} restored ${names.length} file(s).`); return reply(res, 200, { ok: true, restored: names }); }
      catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/accumulate")) {
      const op = url.pathname.slice("/api/accumulate".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await accumulatePage());
        const b = await readBody(req), st = await readJson(accFile(), { baskets: [] }); st.baskets ||= [];
        if (op === "save") { const prev = b.id ? st.baskets.find(x => x.id === b.id) : null; const nb = sanitizeBasket(b, prev); if (!nb.listId && !nb.symbols.length) throw new Error("Add the stocks (or pick a watchlist)."); if (!prev && st.baskets.length >= 10) throw new Error("At most 10 baskets."); st.baskets = prev ? st.baskets.map(x => (x.id === nb.id ? nb : x)) : [...st.baskets, nb]; }
        else if (op === "delete") st.baskets = st.baskets.filter(x => x.id !== b.id);
        else return reply(res, 404, { message: "Unknown operation." });
        await writeJson(accFile(), st); return reply(res, 200, await accumulatePage());
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/returns" && req.method === "GET") return reply(res, 200, await returnsPage(String(url.searchParams.get("account") || "all").slice(0, 40)));
    if (url.pathname === "/api/dividend-income" && req.method === "GET") return reply(res, 200, await dividendIncomePage(String(url.searchParams.get("account") || "all").slice(0, 40)));
    if (url.pathname === "/api/share-goals" && req.method === "POST") {
      const { goals } = await readBody(req); if (!Array.isArray(goals) || goals.length > 30) return reply(res, 400, { message: "goals must be a list (30 max)" });
      const clean = goals.map(g => ({ symbol: String(g.symbol || "").toUpperCase().replace(/[^A-Z0-9.&-]/g, "").slice(0, 20), market: g.market === "US" ? "US" : "IN", target: Math.max(1, Math.round(Number(g.target) || 0)), current: Number.isFinite(Number(g.current)) ? Math.max(0, Number(g.current)) : null, note: String(g.note || "").slice(0, 80) })).filter(g => g.symbol && g.target > 0);
      await writeJson(userFile("share-goals.json"), { goals: clean }); return reply(res, 200, { goals: clean });
    }
    if (url.pathname.startsWith("/api/divledger")) {
      const op = url.pathname.slice("/api/divledger".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await divLedgerPage(url.searchParams.get("year")));
        if (req.method === "GET" && op === "export.xlsx") return sendDivLedgerExport(res, url.searchParams.get("year"));
        if (req.method === "GET" && op === "entries") { const y = String(url.searchParams.get("year") || ""); const st = await readJson(divLedgerFile(), { entries: [] }); return reply(res, 200, { entries: (st.entries || []).filter(e => e.month.startsWith(`${y}-`)) }); }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown operation." });
        const b = await readBody(req), today = istDay(); dropPnlMemo(); let notice = "", preview = null;
        const pending = op === "confirm" ? await divLedgerPage(b.year || null) : null; // worked out before the file is locked
        await withUserLock(async () => {
          const st = await readJson(divLedgerFile(), { entries: [] }); st.entries ||= [];
          if (op === "add") { const e = sanitizeDivEntry(b, today); if (st.entries.length >= 20000) throw new Error("Too many entries."); st.entries.push(e); notice = `₹${e.amount.toLocaleString("en-IN")} from ${e.stock} recorded.`; }
          else if (op === "edit") { const i = st.entries.findIndex(x => x.id === b.id); if (i < 0) throw new Error("That entry is gone."); st.entries[i] = sanitizeDivEntry({ ...b, id: b.id }, today); notice = "Updated."; }
          else if (op === "delete") { const ids = new Set([].concat(b.ids || b.id || [])); const n = st.entries.length; st.entries = st.entries.filter(x => !ids.has(x.id)); if (st.entries.length === n) throw new Error("That entry is gone."); notice = "Removed."; }
          else if (op === "confirm") { // an auto-added dividend: keep it (as it is, or with the amount / month you saw credited)
            const row = pending.rows.find(r => r.months.some(m => m.autos.some(x => x.id === b.autoId))), a = row?.months.flatMap(m => m.autos).find(x => x.id === b.autoId);
            if (!a || st.entries.some(e => e.fromAuto === b.autoId)) throw new Error("That dividend is no longer pending.");
            const mo = pending.rows.flatMap(r => r.months.map((m, i) => (m.autos.some(x => x.id === b.autoId) ? `${pending.year}-${String(i + 1).padStart(2, "0")}` : null))).find(Boolean);
            const e = sanitizeDivEntry({ stock: b.stock || row.stock, month: b.month || mo, amount: b.amount ?? a.amount, note: b.note ?? `${a.qty} shares × ₹${a.perShare} (ex-date ${a.exDate})` }, today);
            st.entries.push({ ...e, fromAuto: a.id }); notice = `Confirmed: ₹${e.amount.toLocaleString("en-IN")} from ${e.stock}.`;
          } else if (op === "dismiss") { st.dismissed = [...new Set([...(st.dismissed || []), String(b.autoId)])].slice(-2000); notice = "Hidden: it won't be added again."; }
          else if (op === "auto") { const from = String(b.from || "").slice(0, 10); if (from && (!/^\d{4}-\d{2}-\d{2}$/.test(from) || from > today)) throw new Error("Pick a date up to today."); st.auto = { on: !!b.on, from: from || st.auto?.from || `${today.slice(0, 7)}-01` }; notice = st.auto.on ? `Dividends from your holdings are added from ${st.auto.from}.` : "Auto-add is off."; }
          else if (op === "import") { // pasted from your sheet: the years in it are replaced (so pasting again doesn't double up), or added to
            const p = parseDivPaste(String(b.text || "").slice(0, 500000)); if (!p.entries.length) throw new Error("No amounts found. Copy the whole block including the header row (year, Jan … Dec).");
            const future = p.entries.filter(e => e.month > today.slice(0, 7)); if (future.length) throw new Error(`${future.length} amount${future.length === 1 ? " is" : "s are"} in months that haven't come yet (e.g. ${future[0].stock}, ${future[0].month}).`);
            const replace = b.mode !== "add", ys = new Set(p.years.map(String));
            preview = { entries: p.entries.length, years: p.years, total: Math.round(p.entries.reduce((a, e) => a + e.amount, 0) * 100) / 100, replacing: replace ? st.entries.filter(e => ys.has(e.month.slice(0, 4))).length : 0, skipped: p.skipped };
            if (b.dryRun) return;
            const fresh = p.entries.map((e, i) => sanitizeDivEntry({ ...e, id: `dv${Date.now().toString(36)}${i.toString(36)}` }, today));
            st.entries = [...(replace ? st.entries.filter(e => !ys.has(e.month.slice(0, 4))) : st.entries), ...fresh];
            notice = `${fresh.length} dividends imported for ${p.years.join(", ")}${replace && preview.replacing ? ` (replaced ${preview.replacing} earlier entries for ${p.years.length === 1 ? "that year" : "those years"})` : ""}.`;
          } else throw new Error("Unknown operation.");
          if (!b.dryRun) await writeJson(divLedgerFile(), st);
        });
        if (b.dryRun) return reply(res, 200, { preview });
        return reply(res, 200, { ...(await divLedgerPage(b.year || null)), notice });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/muhurat")) {
      const op = url.pathname.slice("/api/muhurat".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await muhuratPage());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown operation." });
        const b = await readBody(req), today = istDay(); let notice = "";
        await withUserLock(async () => {
          const st = await readJson(muhuratFile(), { picks: [], years: {} }); st.picks ||= []; st.years ||= {};
          if (op === "add" || op === "edit") {
            const p = sanitizePick(b, { today, years: st.years });
            if (op === "edit") { const i = st.picks.findIndex(x => x.id === b.id); if (i < 0) throw new Error("That pick is gone."); st.picks[i] = { ...p, id: b.id }; notice = `${p.symbol} updated.`; }
            else { if (st.picks.length >= 1000) throw new Error("That's a lot of picks: remove some first."); st.picks.push(p); notice = `${p.symbol} added to ${p.year}.`; }
          } else if (op === "delete") { const n = st.picks.length; st.picks = st.picks.filter(x => x.id !== b.id); if (st.picks.length === n) throw new Error("That pick is gone."); notice = "Removed."; }
          else if (op === "watch-add" || op === "watch-edit") {
            st.watch ||= [];
            const sym = String(b.symbol || "").trim().toUpperCase().replace(/^(NSE|BSE):/, ""), eb = /^[A-Z0-9&-]{1,20}$/.test(sym) ? await eodBars(sym) : [];
            const q = livePriceCache.get(`NSE:${sym}`)?.price ?? quoteCache.get(`NSE:${sym}`)?.price ?? (eb.length ? eb.at(-1).c : null); // price when added: live, else the last close
            if (op === "watch-edit") { const i = st.watch.findIndex(x => x.id === b.id); if (i < 0) throw new Error("That stock is gone."); st.watch[i] = sanitizeMuhuratWatch({ ...st.watch[i], ...b, id: b.id, addedOn: st.watch[i].addedOn, addedPrice: st.watch[i].addedPrice }, { today }); notice = `${st.watch[i].symbol} updated.`; }
            else { const w = sanitizeMuhuratWatch(b, { today, price: q }); if (st.watch.some(x => x.symbol === w.symbol)) throw new Error(`${w.symbol} is already on the watchlist.`); if (st.watch.length >= 300) throw new Error("The watchlist is full."); st.watch.push(w); notice = `${w.symbol} added to the Muhurat watchlist.`; }
          } else if (op === "watch-delete") { const n = (st.watch || []).length; st.watch = (st.watch || []).filter(x => x.id !== b.id); if (st.watch.length === n) throw new Error("That stock is gone."); notice = "Removed from the watchlist."; }
          else if (op === "watch-bought") { // bought it in the Muhurat session: becomes that year's pick, leaves the watchlist
            const w = (st.watch || []).find(x => x.id === b.id); if (!w) throw new Error("That stock is gone.");
            const p = sanitizePick({ ...b, symbol: w.symbol, note: b.note ?? w.note, id: undefined }, { today, years: st.years }); st.picks.push(p); st.watch = st.watch.filter(x => x.id !== b.id); notice = `${p.symbol} moved to your ${p.year} picks.`;
          }
          else if (op === "year") { const y = sanitizeYear(b, today); st.years[y.year] = { ...(st.years[y.year] || {}), ...y }; delete st.years[y.year].year; if (b.niftyThen === "") delete st.years[y.year].niftyThen; notice = `${y.year} saved.`; }
          else throw new Error("Unknown operation.");
          await writeJson(muhuratFile(), st);
        });
        return reply(res, 200, { ...(await muhuratPage()), notice });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/sectors" && req.method === "GET") return reply(res, 200, await sectorsView(Object.fromEntries(url.searchParams)));
    if (url.pathname === "/api/sectors/stocks" && req.method === "GET") { try { return reply(res, 200, await sectorStocks(String(url.searchParams.get("index") || ""), Object.fromEntries(url.searchParams))); } catch (e) { return reply(res, e.status || 400, { message: e.message }); } }
    if (url.pathname === "/api/sectors/build" && req.method === "POST") { runSectorBuild().catch(() => {}); await new Promise(r => setTimeout(r, 50)); return reply(res, 200, { build: { running: secJob.running, done: secJob.done, total: secJob.total, error: secJob.error } }); }
    if (url.pathname === "/api/sectors/watchlist" && req.method === "POST") { try { return reply(res, 200, await sectorWatchlist(await readBody(req))); } catch (e) { return reply(res, 400, { message: e.message }); } }
    if (url.pathname === "/api/screens" && req.method === "GET") return reply(res, 200, await screensView(Object.fromEntries(url.searchParams)));
    if (url.pathname === "/api/screens/charts" && req.method === "GET") return reply(res, 200, { charts: await screenCharts(String(url.searchParams.get("symbols") || "").toUpperCase().split(",").filter(Boolean), url.searchParams.get("full") === "1") });
    if (url.pathname === "/api/screens/ipo-price" && req.method === "POST") { try { return reply(res, 200, { row: await setIpoPrice(await readBody(req)) }); } catch (e) { return reply(res, 400, { message: e.message }); } }
    if (url.pathname === "/api/screens/build" && req.method === "POST") { runScreenBuild().catch(() => {}); await new Promise(r => setTimeout(r, 50)); return reply(res, 200, { build: { running: scrJob.running, done: scrJob.done, total: scrJob.total, error: scrJob.error } }); }
    if (url.pathname === "/api/desk" || url.pathname.startsWith("/api/desk/")) {
      const op = url.pathname.slice("/api/desk".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await deskView());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown trade desk operation." });
        const b = await readBody(req);
        if (op === "settings") {
          await withUserLock(async () => { const d = await readJson(deskFile(), {}), cur = await deskSettings(); const next = sanitizeDesk(b, cur); if (["auto", "journal", "brokers"].includes(b.positionsFrom)) next.positionsFrom = b.positionsFrom; await writeJson(deskFile(), { ...d, settings: next }); });
          return reply(res, 200, await deskView());
        }
        if (op === "check") return reply(res, 200, await deskCheck(b));
        if (op === "compare") { startDeskCompare(b); return reply(res, 200, await deskView()); }
        return reply(res, 404, { message: "Unknown trade desk operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/swingbook")) {
      const op = url.pathname.slice("/api/swingbook".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await swingBookPage(url.searchParams.get("fy")));
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown swing book operation." });
        const b = await readBody(req); dropPnlMemo();
        if (op === "trade") { // a trade you add by hand: into the tradebook, so the Tax view and this page both use it
          const t = sanitizeManualTrade(b, istDay());
          await withUserLock(async () => { const st = await readJson(taxFile(), { trades: [], imports: [] }); st.trades = mergeTrades(st.trades, [t]); await writeJson(taxFile(), st); });
          dropPnlMemo(); return reply(res, 200, { ...(await swingBookPage(b.fy || null)), notice: `Added: ${t.side} ${t.qty} ${t.symbol} at ₹${t.price.toLocaleString("en-IN")} on ${t.date}.` });
        }
        if (op === "trade-delete") {
          await withUserLock(async () => { const st = await readJson(taxFile(), { trades: [] }); const n = st.trades.length; st.trades = st.trades.filter(t => !(t.src === "manual" && t.tradeId === b.tradeId)); if (st.trades.length === n) throw new Error("Only trades you added by hand can be removed here."); await writeJson(taxFile(), st); });
          dropPnlMemo(); return reply(res, 200, { ...(await swingBookPage(b.fy || null)), notice: "Trade removed." });
        }
        return reply(res, 404, { message: "Unknown swing book operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/tax")) {
      const op = url.pathname.slice("/api/tax".length).replace(/^\//, "");
      if (req.method === "POST") dropPnlMemo();
      try {
        const acct = String(url.searchParams.get("account") || "all").slice(0, 40);
        if (req.method === "GET" && !op) return reply(res, 200, await taxPage(acct));
        if (req.method === "GET" && op === "pnl") return reply(res, 200, await pnlPage(url.searchParams.get("fy")));
        if (req.method === "GET" && op === "pnl.xlsx") return sendPnlExport(res, url.searchParams.get("fy"));
        if (req.method === "POST" && op === "report-delete") { const b = await readBody(req); await withUserLock(async () => { const st = await readJson(taxReportsFile(), { reports: [] }); st.reports = st.reports.filter(r => r.id !== b.id); await writeJson(taxReportsFile(), st); }); return reply(res, 200, await pnlPage(b.fy || null)); }
        if (req.method === "POST" && op === "report-term") { // a stock from a report without dates: held over a year or not
          const b = await readBody(req); await withUserLock(async () => { const st = await readJson(taxReportsFile(), { reports: [] }), r = st.reports.find(x => x.id === b.id); if (!r) throw new Error("Report not found."); const set = new Set(r.longIsins || []); if (b.long) set.add(String(b.isin)); else set.delete(String(b.isin)); r.longIsins = [...set].slice(0, 500); await writeJson(taxReportsFile(), st); });
          return reply(res, 200, await pnlPage(b.fy || null));
        }
        if (req.method === "POST" && op === "div-holder") { const b = await readBody(req), n = String(b.holder || "").replace(/[<>]/g, "").trim().slice(0, 40); await withUserLock(async () => { const h = await readJson(taxHoldersFile(), { holders: {} }); if (n) h.divHolder = n; else delete h.divHolder; await writeJson(taxHoldersFile(), h); }); return reply(res, 200, await pnlPage(b.fy || null)); }
        if (req.method === "POST" && op === "slab") { const b = await readBody(req), r = Number(b.slabRate); if (![0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3].includes(r)) throw new Error("Pick a slab rate."); await withUserLock(async () => { const h = await readJson(taxHoldersFile(), { holders: {} }); h.slabRate = r; await writeJson(taxHoldersFile(), h); }); return reply(res, 200, await pnlPage(b.fy || null)); }
        if (req.method === "POST" && op === "holders") {
          const b = await readBody(req), accs = new Set((await accountsList()).map(a => a.id)), h = await readJson(taxHoldersFile(), { holders: {} });
          for (const r of (await readJson(taxReportsFile(), { reports: [] })).reports) accs.add(r.account);
          h.holders = Object.fromEntries(Object.entries(b.holders || {}).filter(([k]) => accs.has(k)).map(([k, v]) => [k, String(v || "").replace(/[<>]/g, "").trim().slice(0, 30)]).filter(([, v]) => v));
          await writeJson(taxHoldersFile(), h); return reply(res, 200, await pnlPage(b.fy || null));
        }
        if (req.method === "POST" && op === "capture") { const b = await readBody(req); const r = await captureBrokerTrades({ dhanFrom: b.full ? `${Number(fyOf(istDay()).from.slice(0, 4)) - 1}-04-01` : null }); return reply(res, 200, { ...(await pnlPage(b.fy || null)), captured: r }); }
        if (req.method === "POST" && op === "dhan-sync") { const b = await readBody(req); const r = await syncDhanTrades(b.from || null); return reply(res, 200, { ...(await pnlPage(b.fy || null)), synced: r }); }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown tax operation." });
        const b = await readBody(req), st = await readJson(taxFile(), { trades: [], imports: [] });
        if (op === "import") {
          let tables;
          if (b.data) { const buf = Buffer.from(String(b.data), "base64"); if (buf.length > 20e6) throw new Error("File is larger than 20 MB."); tables = readSheetFile(buf, b.filename || ""); }
          else tables = [{ rows: parseDelimited(String(b.text || "")) }];
          const rep = parseTaxReport(tables);
          if (rep) { if (!rep.rows.length && !Object.values(rep.other).some(Boolean)) throw new Error(`No sales found in this ${rep.broker} tax report.`); const r = await importTaxReport(rep, b.filename); return reply(res, 200, { ...(await taxPage(b.account && b.account !== "all" ? String(b.account).slice(0, 40) : "all")), report: r }); }
          const parsed = tables.map(t => parseTradebook(t.rows)).sort((a, z) => z.trades.length - a.trades.length)[0];
          if (!parsed?.trades.length) throw new Error(parsed?.note || "No trades found in that file.");
          const tagAs = b.account && b.account !== "all" ? String(b.account).slice(0, 40) : null; // which account (PAN) these trades belong to
          if (tagAs) for (const x of parsed.trades) x.account = tagAs;
          const before = st.trades.length; st.trades = mergeTrades(st.trades, parsed.trades);
          if (st.trades.length > before) st.imports = [...(st.imports || []), { at: new Date().toISOString(), file: String(b.filename || "pasted").slice(0, 80), rows: parsed.trades.length, added: st.trades.length - before, from: parsed.trades[0].date, to: parsed.trades.at(-1).date }].slice(-30);
          if (st.trades.length > 50000) throw new Error("Too many trades (50,000 max).");
          await writeJson(taxFile(), st);
          return reply(res, 200, { ...(await taxPage(tagAs || "all")), imported: { rows: parsed.trades.length, added: st.trades.length - before, skipped: parsed.skipped } });
        }
        if (op === "clear") { await writeJson(taxFile(), { trades: [], imports: [] }); return reply(res, 200, await taxPage()); }
        // older imports had no account: assign them to one
        if (op === "tag") { const to = String(b.account || "").slice(0, 40); if (!to) throw new Error("Pick the account."); let n = 0; for (const x of st.trades) if (!x.account) { x.account = to; n++; } await writeJson(taxFile(), st); return reply(res, 200, { ...(await taxPage(to)), tagged: n }); }
        return reply(res, 404, { message: "Unknown tax operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/model")) {
      try {
        if (req.method === "GET") return reply(res, 200, await modelView(Object.fromEntries(url.searchParams)));
        if (req.method === "POST") return reply(res, 200, await modelView(await readBody(req)));
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/us")) {
      const op = url.pathname.slice("/api/us".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) {
          const mine = (await readJson(usListFile(), { symbols: [] })).symbols || [];
          const which = url.searchParams.get("list") === "popular" ? "popular" : "mine";
          const held = which === "mine" ? (await usHoldingItems().catch(() => [])).map(i => i.symbol).filter(Boolean) : [];
          const symbols = which === "popular" ? US_POPULAR : [...new Set([...mine, ...held])]; // what you hold is valued too
          queueUs(symbols);
          const out = await usRows(symbols);
          return reply(res, 200, { list: which, mine, ...out, pending: out.rows.filter(r => r.pending).length, queue: usQueue.size, secError: usLastError, model: { discount: 9, terminal: 3 } });
        }
        if (req.method === "GET" && op === "search") { let list; try { list = await loadUsTickers(); } catch (e) { return reply(res, 502, { message: `Could not load the SEC ticker list: ${e.message}` }); } return reply(res, 200, { results: searchTickers(list, url.searchParams.get("q"), 10) }); }
        if (req.method === "GET" && op === "stock") {
          const sym = cleanUsSymbol(url.searchParams.get("symbol")); const cache = await readJson(usCacheFile, {}), c = cache[sym];
          if (!c?.series) { queueUs([sym]); return reply(res, 202, { symbol: sym, pending: true, error: c?.error || null }); }
          const ov = (await readJson(usGrowthFile(), {}))[sym] ?? null, { prices } = await usPrices([sym]), p = prices[sym];
          return reply(res, 200, { symbol: sym, name: c.name, cik: c.cik, fetchedAt: c.fetchedAt, price: p?.price ?? null, priceDate: p?.date || null, priceSource: p?.source || null, high52: p?.high52 ?? null, low52: p?.low52 ?? null, valuation: usValuation(c.series, p?.price ?? null, { growth: ov }), years: c.series.years.slice(-6), inList: ((await readJson(usListFile(), { symbols: [] })).symbols || []).includes(sym) });
        }
        if (req.method === "GET" && op === "holdings") return reply(res, 200, await usHoldings());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown US operation." });
        const b = await readBody(req);
        if (op.startsWith("holdings/")) { // US stocks you hold through Vested / INDmoney / any US broker
          const st = await readJson(otherFile(), {}); st.us ||= [];
          const label = String(b.account || "").replace(/\s+/g, " ").trim().slice(0, 40) || "Vested";
          let notice = null;
          if (op === "holdings/import") {
            let tables = [];
            if (b.data) { const buf = Buffer.from(String(b.data), "base64"); if (buf.length > 10e6) throw new Error("File is larger than 10 MB."); tables = readSheetFile(buf, b.filename || ""); }
            else if (b.text && /[,\t]/.test(String(b.text).split(/\r?\n/)[0] || "") && /qty|quantity|shares|units/i.test(String(b.text).split(/\r?\n/)[0])) tables = [{ rows: parseDelimited(String(b.text)) }];
            const rows = parseUsHoldings(tables, b.data ? "" : String(b.text || ""));
            if (!rows.length) throw new Error("No holdings found. Expected columns like Symbol, Quantity, Average price (USD), or lines like “AAPL 10 150.25”.");
            const now = new Date().toISOString();
            st.us = [...st.us.filter(u => u.account !== label), ...rows.slice(0, 300).map(r => ({ id: crypto.randomUUID().slice(0, 8), source: "import", account: label, ...r, importedAt: now }))];
            notice = `${label}: ${rows.length} US holding${rows.length === 1 ? "" : "s"} imported${rows.some(r => !r.symbol) ? " (some without a ticker: add it with ✎ to price them)" : ""}.`;
          } else if (op === "holdings/save") {
            const sym = cleanUsTicker(b.symbol), qty = Number(b.qty), avg = b.avgUsd === "" || b.avgUsd == null ? null : Number(b.avgUsd), invInr = b.investedInr === "" || b.investedInr == null ? null : Number(String(b.investedInr).replace(/[,₹\s]/g, ""));
            if (!sym) throw new Error("Enter the US ticker (e.g. AAPL)."); if (!(qty > 0)) throw new Error("Enter the number of shares (fractions are fine).");
            if (avg !== null && !(avg > 0)) throw new Error("Average price must be in dollars, above 0."); if (invInr !== null && !(invInr > 0)) throw new Error("Invested in rupees must be above 0.");
            const prev = b.id ? st.us.find(u => u.id === b.id) : null;
            const bought = b.boughtOn ? String(b.boughtOn).slice(0, 10) : prev?.boughtOn || null; if (bought && !/^\d{4}-\d{2}-\d{2}$/.test(bought)) throw new Error("Buy date: YYYY-MM-DD.");
            const row = { id: prev?.id || crypto.randomUUID().slice(0, 8), source: prev?.source || "manual", account: prev?.account || label, symbol: sym, name: String(b.name || "").trim().slice(0, 80) || prev?.name || sym, qty: Math.round(qty * 1e4) / 1e4, avgUsd: avg, investedUsd: avg ? Math.round(avg * qty * 100) / 100 : null, investedInr: invInr, boughtOn: bought, importedAt: new Date().toISOString() };
            st.us = prev ? st.us.map(u => (u.id === prev.id ? row : u)) : [...st.us, row];
          } else if (op === "holdings/delete") {
            // one holding (id), one imported account (account), one synced account (syncId: hidden, the sync keeps them out), or everything (all)
            const before = st.us.length, hid0 = (st.hiddenUs || []).length;
            if (b.all) { st.us = []; const store = await readJson(U.kiteHoldingsFile, { accounts: {} }); st.hiddenUs = [...new Set([...(st.hiddenUs || []), ...Object.entries(store.accounts || {}).filter(([, a]) => (a.us || []).length).map(([id]) => id)])]; }
            else if (b.syncId) st.hiddenUs = [...new Set([...(st.hiddenUs || []), String(b.syncId).slice(0, 80)])];
            else st.us = b.id ? st.us.filter(u => u.id !== b.id) : b.account ? st.us.filter(u => u.account !== b.account) : st.us;
            if (st.us.length === before && (st.hiddenUs || []).length === hid0) throw new Error("Nothing to remove.");
            notice = b.all ? "All US holdings removed." : b.syncId ? "Removed. Its synced US holdings stay out (Show again brings them back)." : b.account ? `${b.account}: all holdings removed.` : null;
          } else if (op === "holdings/date") { // buy date (and ₹ paid) for any holding, synced ones included: used for XIRR
            const key = String(b.key || "").slice(0, 120), d = b.boughtOn ? String(b.boughtOn).slice(0, 10) : null;
            if (!key) throw new Error("Which holding?"); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error("Buy date: YYYY-MM-DD.");
            st.usDates = { ...(st.usDates || {}) }; if (d) st.usDates[key] = d; else delete st.usDates[key];
            if (key.startsWith("us:") && b.investedInr !== undefined) { const inr = b.investedInr === "" || b.investedInr == null ? null : Number(String(b.investedInr).replace(/[,₹\s]/g, "")); st.us = st.us.map(u => (`us:${u.id}` === key ? { ...u, investedInr: inr > 0 ? inr : null } : u)); }
          } else if (op === "holdings/unhide") {
            st.hiddenUs = (st.hiddenUs || []).filter(x => x !== b.syncId); notice = "Synced US holdings shown again.";
          } else return reply(res, 404, { message: "Unknown US operation." });
          await writeJson(otherFile(), st);
          return reply(res, 200, { ...(await usHoldings()), notice });
        }
        if (op === "list") {
          const st = await readJson(usListFile(), { symbols: [] }); let syms = st.symbols || [];
          const add = (Array.isArray(b.add) ? b.add : []).map(cleanUsSymbol).filter(Boolean), rem = new Set((Array.isArray(b.remove) ? b.remove : []).map(cleanUsSymbol));
          if (add.length) { const list = await loadUsTickers().catch(() => null); if (list) { const known = new Set(list.map(t => t.symbol)); const bad = add.filter(x => !known.has(x)); if (bad.length) throw new Error(`${bad.join(", ")} is not a US SEC-registered ticker.`); } }
          syms = [...new Set([...syms.filter(x => !rem.has(x)), ...add])].slice(0, 200);
          await writeJson(usListFile(), { symbols: syms }); queueUs(add);
          return reply(res, 200, { mine: syms });
        }
        if (op === "growth") {
          const sym = cleanUsSymbol(b.symbol), st = await readJson(usGrowthFile(), {});
          if (b.growth === null || b.growth === "") delete st[sym]; else { const g = Number(b.growth); if (!Number.isFinite(g) || g < -10 || g > 40) throw new Error("Growth must be between -10% and 40% a year."); st[sym] = g; }
          await writeJson(usGrowthFile(), st); return reply(res, 200, { ok: true });
        }
        if (op === "refresh") { const syms = (Array.isArray(b.symbols) ? b.symbols : []).map(cleanUsSymbol).filter(Boolean).slice(0, 60); queueUs(syms, true); await usPrices(syms, true); return reply(res, 200, { queued: syms.length }); }
        return reply(res, 404, { message: "Unknown US operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/swing")) {
      const op = url.pathname.slice("/api/swing".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) {
          const v = await swingView({ fresh: url.searchParams.get("fresh") === "1" }), st = await readJson(swingFile(), {});
          // Booked profit: your brokers' trades (as the Tax view has them) unless you picked the journal
          const bb = await brokerBooked().catch(() => ({ rows: [], recon: [] })), source = st.settings?.incomeSource === "brokers" ? "brokers" : "journal"; // the journal unless you switch: it knows which sales were swing trades
          const charges = { cessPct: 4, ...(v.taxInfo?.charges || {}) };
          const booked = source === "brokers" && bb.rows.length ? withBrokerTax(bookedSummary(bb.rows, { taxPaid: st.taxPaid || [], ltUsedElsewhere: st.settings?.ltUsedElsewhere || 0, cessPct: charges.cessPct ?? 4 }), v.booked?.brokerTax || null, charges.cessPct ?? 4) : v.booked;
          return reply(res, 200, { ...v, booked, bookedSource: source === "brokers" && bb.rows.length ? "brokers" : "journal", bookedCounts: { brokers: bb.rows.length, journal: v.realised?.count || 0 }, bookedRecon: bb.recon });
        }
        if (req.method === "GET" && op === "summary") { // for the strip on Home
          const st = await readJson(swingFile(), {}); if (!(st.positions || []).length && !(st.watch || []).length) return reply(res, 200, { has: false });
          const v = await swingView(), t = v.totals;
          return reply(res, 200, { has: true, positions: v.positions.length, watch: v.watch.length, takeProfit: t.takeProfit, deploy: t.deploy, deployNow: t.deployNow, near: [...v.positions, ...v.watch].filter(r => /^near/.test(r.status)).length, pnl: t.pnl, pnlPct: t.pnlPct, cash: t.cash, cashShort: t.cashShort, top: [...v.positions, ...v.watch].filter(r => r.status === "take-profit" || r.status === "deploy").slice(0, 3).map(r => ({ symbol: r.symbol, name: r.name, status: r.status, note: r.note })), marketOpen: v.marketOpen });
        }
        if (op === "income") { // Swing income tracker: monthly booked profit against your target, and the capital it takes
          if (req.method === "POST") { const b = await readBody(req); if (b.source) { const src = b.source === "journal" ? "journal" : "brokers"; await withUserLock(async () => { const st = await readJson(swingFile(), {}); st.settings = { ...(st.settings || {}), incomeSource: src }; await writeJson(swingFile(), st); }); } else { const t = Number(String(b.target ?? "").replace(/[,₹\s]/g, "")); if (!(t >= 1000 && t <= 1e8)) return reply(res, 400, { message: "Enter a monthly target between ₹1,000 and ₹10 Cr." }); await withUserLock(async () => { const st = await readJson(swingFile(), {}); st.settings = { ...(st.settings || {}), incomeTarget: Math.round(t) }; await writeJson(swingFile(), st); }); } }
          else if (req.method !== "GET") return reply(res, 405, { message: "GET or POST." });
          const st = await readJson(swingFile(), {}), open = (st.positions || []).reduce((a, p) => a + (Number(p.buyAvg ?? p.avgPrice) || 0) * (Number(p.qty) || 0), 0);
          const capital = Number.isFinite(st.cash?.balance) ? st.cash.balance + open : open > 0 ? open : null;
          // which trades: your brokers' (the Tax view's records; the default once there are any) or the hand-typed journal
          const bk = await brokerSwingClosed(), journal = (st.closed || []).filter(t => t.closedAt);
          const source = st.settings?.incomeSource === "brokers" ? "brokers" : "journal";
          const rows = source === "brokers" ? bk.closed : journal.map(t => ({ symbol: t.symbol, account: null, qty: Number(t.qty) || null, buyAvg: Number(t.buyAvg) || null, sellAvg: Number(t.sellPrice ?? t.sellAvg) || null, pnl: Number(t.pnl), intraday: false, openedAt: t.openedAt || null, closedAt: t.closedAt, day: new Date(new Date(t.closedAt).getTime() + 19800e3).toISOString().slice(0, 10), days: t.openedAt ? Math.max(1, Math.round((new Date(t.closedAt) - new Date(t.openedAt)) / 864e5)) : null })).filter(t => Number.isFinite(t.pnl));
          return reply(res, 200, { ...swingIncome(rows, { target: st.settings?.incomeTarget || INCOME_DEFAULTS.target, capital, today: istDay() }), openCost: Math.round(open), cash: Number.isFinite(st.cash?.balance) ? Math.round(st.cash.balance) : null,
            source, counts: { brokers: bk.closed.length, journal: journal.length }, undated: source === "brokers" ? bk.undated : null, monthTrades: monthTrades(rows) });
        }
        if (req.method === "GET" && op === "export.xlsx") return sendSwingExport(res);
        if (req.method === "GET" && op === "recon") return reply(res, 200, await swingRecon(url.searchParams.get("fy")));
        if (req.method === "POST" && op === "recon-apply") return reply(res, 200, await swingReconApply(await readBody(req)));
        if (req.method === "POST" && op === "tax") { // sell preview / calculator: { id, qty, price, date } or { buyPrice, boughtOn, qty, price, date }
          const b = await readBody(req), st = await readJson(swingFile(), {}), qty = Number(b.qty), price = Number(b.price);
          if (!(qty > 0 && price > 0)) return reply(res, 400, { message: "Enter quantity and price." });
          const p = b.id ? (st.positions || []).find(x => x.id === b.id) : null;
          if (b.id && !p) return reply(res, 404, { message: "That position no longer exists." });
          const lots = p ? lotsForSale(p, Math.min(qty, p.qty)) : [{ qty, price: Number(b.buyPrice), at: b.boughtOn ? tradeDate(b.boughtOn) : new Date().toISOString() }];
          if (!(lots[0]?.price > 0)) return reply(res, 400, { message: "Enter the buy price." });
          const charges = { ...CHARGE_DEFAULTS, ...(st.settings?.charges || {}) };
          return reply(res, 200, sellTaxEstimate({ lots, sellPrice: price, sellDate: b.date ? tradeDate(b.date) : new Date().toISOString(), exchange: p?.exchange || "NSE", ltExemptLeft: b.ltExemptLeft !== undefined ? Number(b.ltExemptLeft) : ((await brokerTaxNow().catch(() => null))?.exemptLeft ?? ltExemptionLeft(st.closed || [], st.settings?.ltUsedElsewhere || 0)), charges }));
        }
        // Hold or sell? scenarios for one position: sell now, hold to the ex-date, book part + stop, wait for long-term rates
        if (req.method === "POST" && op === "decide") {
          try { return reply(res, 200, await decideFor(await readBody(req))); } catch (e) { return reply(res, e.status || 400, { message: e.message }); }
        }
        if (op === "backtest") { // GET: last result + job status; POST { setup, exit, maxDays }: run it in the background
          if (req.method === "POST") startBacktest(await readBody(req));
          return reply(res, 200, await backtestView());
        }
        if (op === "ideas" || op === "ideas/scan") {
          if (op === "ideas/scan" && req.method === "POST") { startSwingScan({ force: true }); }
          return reply(res, 200, await swingIdeas());
        }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown swing operation." });
        const b = await readBody(req), st = await readJson(swingFile(), {}); st.positions ||= []; st.watch ||= []; st.closed ||= [];
        let notice = null; st.positions = dedupePositions(st.positions).list;
        const find = (list, i) => { const x = st[list].find(y => y.id === i); if (!x) throw new Error("That entry no longer exists."); return x; };
        if (op === "position") {
          const prev = b.id ? find("positions", b.id) : null, p = sanitizePosition(b, prev);
          const held = !prev && st.positions.find(x => x.symbol === p.symbol && (x.exchange || "NSE") === p.exchange);
          if (held) { const m = mergePositions(held, p); st.positions = st.positions.map(x => (x.id === held.id ? m : x)); notice = `${p.name}: added to your existing position. Now ${m.qty} shares at an average of ₹${m.avgPrice.toLocaleString("en-IN")}.`; }
          else { if (!prev && st.positions.length >= 100) throw new Error("At most 100 swing positions."); st.positions = prev ? st.positions.map(x => (x.id === p.id ? p : x)) : [...st.positions, p]; }
        }
        else if (op === "watch") { const prev = b.id ? find("watch", b.id) : null; if (!prev && st.watch.length >= 100) throw new Error("At most 100 swing watchlist entries."); const w = sanitizeWatch(b, prev); st.watch = prev ? st.watch.map(x => (x.id === w.id ? w : x)) : [...st.watch, w]; }
        else if (op === "stop") { // set or clear just the stop-loss (from the chart)
          const p = find("positions", b.id), v = b.stopLoss === null || b.stopLoss === "" ? null : Math.round(Number(String(b.stopLoss).replace(/[₹,\s]/g, "")) * 100) / 100;
          if (v !== null && !(v > 0)) throw new Error("Enter a stop-loss price.");
          st.positions = st.positions.map(x => (x.id === p.id ? { ...x, stopLoss: v } : x)); notice = v === null ? `${p.name}: stop-loss removed.` : `${p.name}: stop-loss set at ₹${v.toLocaleString("en-IN")}.`;
        }
        else if (op === "trail") { // automatic trailing stop-loss on / off for one position: { id, on, rule: atr|low20, mult }
          const p = find("positions", b.id), trail = sanitizeTrail(b, p.trail || null);
          st.positions = st.positions.map(x => (x.id === p.id ? { ...x, trail } : x));
          notice = trail.on ? `${p.name}: trailing stop on (${trail.rule === "atr" ? `${trail.mult} × ATR under the highest price` : TRAIL_RULES[trail.rule]}). It only moves up.` : `${p.name}: trailing stop off. The stop-loss stays at ${p.stopLoss ? `₹${p.stopLoss}` : "none"}.`;
          setTimeout(() => loadStopIndex().catch(() => {}), 50);
        }
        else if (op === "delete") { st.positions = st.positions.filter(x => x.id !== b.id); st.watch = st.watch.filter(x => x.id !== b.id); }
        else if (op === "buy") { const p = find("positions", b.id), q = Number(b.qty), pr = Number(b.price); if (!(q > 0 && Number.isInteger(q) && pr > 0)) throw new Error("Enter whole shares and a price."); const at = tradeDate(b.date); st.positions = st.positions.map(x => (x.id === p.id ? applyBuy(x, q, pr, at) : x)); moveCash(st, -q * pr, `Bought ${q} ${p.symbol} @ ₹${pr} on ${at.slice(0, 10)}`); }
        else if (op === "sell") {
          const p = find("positions", b.id), q = Number(b.qty), pr = Number(b.price);
          const ev0 = evaluateSwing({ positions: [p], prices: new Map([[p.symbol, { price: pr }]]), settings: st.settings || {} }).positions[0];
          const atTarget = pr > 0 && ev0.hitLevel > 0; // sold at or above T1
          const at = tradeDate(b.date), r = applySell(p, q, pr, at, { atTarget }); r.trade.t1Price = ev0.targets?.[0]?.price ?? null; // journal: what selling before T1 left on the table
          if (b.review) r.trade.review = sanitizeReview(b.review); st.positions = r.position ? st.positions.map(x => (x.id === p.id ? r.position : x)) : st.positions.filter(x => x.id !== p.id); st.closed = [r.trade, ...st.closed].slice(0, 500);
          moveCash(st, q * pr, `Sold ${q} ${p.symbol} @ ₹${pr} on ${at.slice(0, 10)}`);
        }
        else if (op === "review") { // journal: what went right or wrong on a closed trade
          const t = st.closed.find(x => x.id === b.id); if (!t) throw new Error("That closed trade no longer exists.");
          t.review = sanitizeReview(b); if (b.setup !== undefined) t.setup = SETUPS[b.setup] ? b.setup : null;
        }
        else if (op === "reopen" || op === "delete-trade") { // undo an accidental sale, or just drop the record
          const t = st.closed.find(x => x.id === b.id); if (!t) throw new Error("That closed trade no longer exists.");
          if (op === "reopen") { if (!st.positions.some(x => x.symbol === t.symbol) && st.positions.length >= 100) throw new Error("At most 100 swing positions."); st.positions = reopenTrade(st.positions, t); moveCash(st, -t.qty * t.sellPrice, `Undid sale of ${t.qty} ${t.symbol}`); }
          st.closed = st.closed.filter(x => x.id !== t.id);
        }
        else if (op === "tax-paid") { // tax you paid on swing profits (advance tax / self-assessment): reduces "tax due"
          st.taxPaid = [...(st.taxPaid || []), sanitizeTaxPayment(b)].slice(-200);
          notice = `Recorded ₹${Math.round(st.taxPaid.at(-1).amount).toLocaleString("en-IN")} tax paid for ${st.taxPaid.at(-1).fy}.`;
        }
        else if (op === "tax-paid-delete") { const n = (st.taxPaid || []).length; st.taxPaid = (st.taxPaid || []).filter(x => x.id !== b.id); if (st.taxPaid.length === n) throw new Error("That payment no longer exists."); }
        else if (op === "ledger-buy") { // edit / delete a held buy from the ledger: the position's quantity and average follow
          const p = st.positions.find(x => x.id === b.posId) || st.positions.find(x => x.symbol === b.symbol); if (!p) throw new Error("That position no longer exists.");
          const r = editHeldBuy(p, { date: b.date, price: b.price, newQty: b.qty, newPrice: b.newPrice, newDate: b.newDate, remove: !!b.remove });
          st.positions = r.position ? st.positions.map(x => (x.id === p.id ? r.position : x)) : st.positions.filter(x => x.id !== p.id);
          if (r.costChange) moveCash(st, -r.costChange, `Edited a ${p.symbol} buy (${r.costChange > 0 ? "+" : "−"}₹${Math.abs(Math.round(r.costChange)).toLocaleString("en-IN")} cost)`);
          notice = r.position ? `${p.name}: now ${r.position.qty} shares at an average of ₹${r.position.avgPrice.toLocaleString("en-IN")}.` : `${p.name}: no shares left, the position was removed.`;
        }
        else if (op === "ledger-sold-buy") { // fix the price / date of a buy that was already sold: P/L, tax and cash follow
          const r = editSoldBuy(st.closed || [], { symbol: b.symbol, date: b.date, price: b.price, newPrice: b.newPrice, newDate: b.newDate });
          st.closed = r.trades.sort((a, z) => String(z.closedAt).localeCompare(String(a.closedAt)));
          if (r.costChange) moveCash(st, -r.costChange, `Fixed a ${b.symbol} buy price (${r.costChange > 0 ? "+" : "−"}₹${Math.abs(Math.round(r.costChange)).toLocaleString("en-IN")} cost)`);
          const t = st.closed.find(x => x.id === r.ids[0]);
          notice = `${t?.name || b.symbol}: buy fixed to ₹${Number(String(b.newPrice).replace(/[,₹\s]/g, "")).toLocaleString("en-IN")}${r.touched > 1 ? ` in ${r.touched} sales` : ""}; booked P/L now ${t ? `${t.pnl >= 0 ? "+" : "−"}₹${Math.abs(Math.round(t.pnl)).toLocaleString("en-IN")}` : "updated"}.`;
        }
        else if (op === "ledger-sell") { // fix a sale's price / date
          const t = st.closed.find(x => x.id === b.id); if (!t) throw new Error("That sale no longer exists.");
          const r = editSale(t, { newPrice: b.newPrice, newDate: b.newDate });
          st.closed = st.closed.map(x => (x.id === t.id ? r.trade : x)).sort((a, z) => String(z.closedAt).localeCompare(String(a.closedAt)));
          if (r.cashChange) moveCash(st, r.cashChange, `Edited the ${t.symbol} sale price`);
          notice = `${t.name} sale: now ₹${r.trade.sellPrice.toLocaleString("en-IN")}, P/L ${r.trade.pnl >= 0 ? "+" : "−"}₹${Math.abs(Math.round(r.trade.pnl)).toLocaleString("en-IN")}.`;
        }
        else if (op === "lots") { const p = find("positions", b.id); st.positions = st.positions.map(x => (x.id === p.id ? setLots(x, b.lots) : x)); }
        else if (op === "promote") notice = promoteWatch(st, find("watch", b.id), b); // a swing-watchlist stock was bought: move it to positions
        else if (op === "dip-parse") { // buy-the-dip list typed in one go: preview with the symbols found
          const rows = parseDipText(b.text); if (!rows.length) throw new Error('Nothing found. Write it like "TCS below 2100, INFY below 1000".');
          const found = await resolveDipNames(rows.map(r => r.name));
          return reply(res, 200, { rows: rows.map((r, i) => ({ ...r, ...found[i], typed: r.name })) });
        }
        else if (op === "dip-add") { // add (or update the level of) several dip entries at once
          const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 60), def = parseSwingAmount(b.amount);
          let added = 0, updated = 0;
          for (const r of rows) {
            if (!r || !r.symbol) continue;
            const sym = String(r.symbol).toUpperCase(), lvl = Number(r.buyBelow);
            // same stock at (about) the same level: update it; a different level is a second rung of the ladder
            const ex = st.watch.find(x => x.list === "dip" && x.symbol === sym && Math.abs(x.buyBelow / lvl - 1) < 0.005);
            if (!ex && st.watch.length >= 100) throw new Error("At most 100 swing watchlist entries.");
            const w = sanitizeWatch({ symbol: sym, name: r.name, exchange: r.exchange, list: "dip", buyBelow: r.buyBelow, amount: r.amount ?? def, stopLoss: r.stopLoss ?? null, notes: r.notes }, ex);
            st.watch = ex ? st.watch.map(x => (x.id === w.id ? w : x)) : [...st.watch, w]; ex ? updated++ : added++;
          }
          if (!added && !updated) throw new Error("Pick at least one stock.");
          notice = `Buy-the-dip list: ${added} added${updated ? `, ${updated} updated` : ""}. You get an alert when each reaches its price.`;
        }
        else if (op === "bulk-buy") { // bought several dips together: each becomes a swing position (or adds to one)
          const items = (Array.isArray(b.items) ? b.items : []).slice(0, 60), done = [];
          for (const it of items) {
            const q = Number(it.qty), pr = Number(it.price); if (!(q > 0) || !(pr > 0)) continue;
            if (!Number.isInteger(q)) throw new Error("Whole shares only.");
            const w = find("watch", it.id); promoteWatch(st, w, { qty: q, price: pr, date: b.date, keep: !!b.keep, setup: w.list === "dip" ? "dip" : undefined }); done.push(`${q} ${w.symbol}`);
          }
          if (!done.length) throw new Error("Enter a quantity and price for at least one stock.");
          notice = `Recorded ${done.length} buy${done.length === 1 ? "" : "s"}: ${done.join(", ")}.${b.keep ? " Their dip levels stay on the list." : ""}`;
        }
        else if (op === "idea-alerts") { // alerts (and Telegram) when the daily scan finds a new idea of these setups
          const ok = new Set(["cup", "momentum", "high52", "breakout", "pullback", "bounce", "value", "golden"]);
          st.ideaAlerts = { on: !!b.on, setups: (Array.isArray(b.setups) ? b.setups : ["cup", "momentum"]).filter(x => ok.has(x)).slice(0, 8), minScore: Math.max(40, Math.min(90, Number(b.minScore) || 60)), seen: st.ideaAlerts?.seen || {} };
          notice = st.ideaAlerts.on ? "You'll get an alert when the daily scan finds a new idea of these setups." : "Idea alerts off.";
        }
        else if (op === "settings") {
          const t = parseTargets(b.targets ?? b.targetPct), d = Number(b.dipPct), plan = b.bookPlan === undefined ? st.settings?.bookPlan ?? null : parseBookPlan(b.bookPlan);
          if (!t) throw new Error("Enter at least T1."); if (!(d > 0 && d <= 90)) throw new Error("Dip must be 1–90%.");
          const riskPct = b.riskPct === undefined || b.riskPct === "" ? st.settings?.riskPct ?? 1 : Number(b.riskPct), perTrade = b.perTrade === undefined || b.perTrade === "" ? st.settings?.perTrade ?? 200000 : parseSwingAmount(b.perTrade);
          if (!(riskPct > 0 && riskPct <= 10)) throw new Error("Risk per trade: 0.1–10% of your swing cash."); if (!(perTrade > 0)) throw new Error("Max per trade: enter an amount like 2L.");
          const chg = { ...(st.settings?.charges || {}) };
          for (const [k, lim] of [["dpPerSale", 100], ["txnPctNse", 0.1], ["sttPct", 1], ["cessPct", 10]]) if (b[k] !== undefined && b[k] !== "") { const v = Number(b[k]); if (!(v >= 0 && v <= lim)) throw new Error(`${k}: 0–${lim}`); chg[k] = v; }
          const ltUsed = b.ltUsedElsewhere === undefined || b.ltUsedElsewhere === "" ? st.settings?.ltUsedElsewhere || 0 : parseSwingAmount(b.ltUsedElsewhere);
          const slab = b.slabPct === undefined || b.slabPct === "" ? st.settings?.slabPct ?? 30 : Number(b.slabPct); if (!(slab >= 0 && slab <= 42.74)) throw new Error("Income-tax slab: 0–42.74%.");
          st.settings = { targets: t, dipPct: d, riskPct, perTrade, charges: chg, ltUsedElsewhere: ltUsed || 0, slabPct: slab, ...(plan ? { bookPlan: plan } : {}) };
          if (b.cash !== undefined) { // cash set aside for swing: blank stops tracking it
            const c = String(b.cash).trim() === "" ? null : parseSwingAmount(b.cash);
            if (String(b.cash).trim() !== "" && c === null) throw new Error("Cash: enter an amount like 5L or 250000.");
            if (c === null) st.cash = null;
            else if (c !== st.cash?.balance) { const at = new Date().toISOString(); st.cash = { balance: c, setAt: at, log: [{ at, amount: null, why: "Set by you", balance: c }, ...(st.cash?.log || [])].slice(0, 60) }; }
          }
        }
        else if (op === "parse") { const rows = parseSheet(b.text).slice(0, 100); const found = await resolveNames(rows.map(r => r.name)); return reply(res, 200, { rows: rows.map((r, i) => ({ ...r, ...found[i], sheetName: r.name })) }); }
        else if (op === "import") {
          for (const r of Array.isArray(b.rows) ? b.rows.slice(0, 100) : []) {
            if (r.kind === "position") { const ex = st.positions.find(x => x.symbol === String(r.symbol).toUpperCase()); const p = sanitizePosition({ ...r, addBelow: r.addBelow, addAmount: r.addAmount }, ex); st.positions = ex ? st.positions.map(x => (x.id === p.id ? p : x)) : [...st.positions, p]; }
            else { const ex = st.watch.find(x => x.symbol === String(r.symbol).toUpperCase() && x.list !== "dip"); const w = sanitizeWatch({ ...r, buyBelow: r.addBelow ?? r.buyBelow, amount: r.addAmount ?? r.amount }, ex); st.watch = ex ? st.watch.map(x => (x.id === w.id ? w : x)) : [...st.watch, w]; }
          }
        }
        else if (op === "resolve") return reply(res, 200, { results: await resolveNames([String(b.name || "")]) });
        else return reply(res, 404, { message: "Unknown swing operation." });
        await writeJson(swingFile(), st); notifyUser(currentUser().id, "symbols"); loadStopIndex().catch(() => {}); // the page's live stream now follows a new position too
        return reply(res, 200, { ...(await swingView()), ...(notice ? { notice } : {}) });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/indices" || url.pathname.startsWith("/api/indices/")) { // Smart indices
      const op = url.pathname.slice("/api/indices".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await indicesHome());
        if (req.method === "GET" && op === "view") return reply(res, 200, await indexView(String(url.searchParams.get("name") || "NIFTY 50").slice(0, 80), { force: url.searchParams.get("fresh") === "1" }));
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown index operation." });
        const b = await readBody(req);
        if (op === "value") { const v = await indexView(String(b.name || "").slice(0, 80)); if (!v.rows.length) throw new Error("The index list has not loaded yet."); return reply(res, 200, { valueJob: startIndexValuation(v) }); }
        if (op === "add") { // add several index stocks to the watchlist (and a list), then value the new ones in the background
          const syms = (Array.isArray(b.symbols) ? b.symbols : []).map(x => String(x).toUpperCase()).filter(x => /^[A-Z0-9&-]{1,20}$/.test(x)).slice(0, 100);
          if (!syms.length) throw new Error("Pick at least one stock.");
          const names = b.names && typeof b.names === "object" ? b.names : {};
          const stocks = await readWatchlist(), have = new Set(stocks.map(symOf)), fresh = syms.filter(x => !have.has(x));
          let id = Math.max(0, ...stocks.map(s => Number(s.id) || 0));
          const added = fresh.map(sym => ({ id: ++id, company: String(names[sym] || sym).slice(0, 80), ticker: sym, marketSymbol: sym, bucket: "Growth", action: "Watch", note: b.from ? `From ${String(b.from).slice(0, 60)}` : "", exchange: "NSE" }));
          if (added.length) await persistWatchlist([...stocks, ...added], stocks);
          await addToList(b.list || DEFAULT_ID, syms);
          const fund = await readFundamentals(), need = added.filter(st => !fund[st.marketSymbol]);
          if (need.length) (async () => { for (const st of need) { try { const [r] = await runFundamentalsFetch([st], false); if (r?.rateLimited) break; } catch { /* next */ } } })();
          return reply(res, 200, { added: added.length, already: syms.length - added.length, valuing: need.length });
        }
        if (op === "import") { // the constituents CSV from niftyindices.com, when NSE's live data is blocked
          const name = String(b.name || "").slice(0, 80), rows = parseIndexCsv(String(b.csv || "").slice(0, 400000));
          if (!name || !rows.length) throw new Error("Choose the index and its constituents CSV (from niftyindices.com: Company Name, Industry, Symbol, Series, ISIN Code).");
          const filled = await priceIndexRows(rows);
          const st = await idxStore(); st.lists[normIndex(name)] = { name, index: null, rows: filled, source: "Imported file + daily closes", at: Date.now() }; await writeJson(indexCacheFile, st);
          return reply(res, 200, await indexView(name));
        }
        return reply(res, 404, { message: "Unknown index operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/favourites" || url.pathname === "/api/favourites/view") { // ❤ favourites
      try {
        if (req.method === "GET" && url.pathname === "/api/favourites") return reply(res, 200, { symbols: (await readJson(favFile(), { symbols: [] })).symbols || [] });
        if (req.method === "GET") return reply(res, 200, await favouritesView());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown favourites operation." });
        const b = await readBody(req), sym = String(b.symbol || "").trim().toUpperCase();
        if (!/^[A-Z0-9&.-]{1,20}$/.test(sym)) throw new Error("Which stock?");
        const st = await readJson(favFile(), { symbols: [] }); let list = (st.symbols || []).filter(x => x !== sym);
        if (b.on !== false) { if (list.length >= 200) throw new Error("At most 200 favourites."); list = [sym, ...list]; }
        await writeJson(favFile(), { symbols: list });
        return reply(res, 200, { symbols: list });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/ai/")) { // Ask AI
      const op = url.pathname.slice("/api/ai/".length);
      try {
        if (req.method === "GET" && op === "status") return reply(res, 200, await aiStatus());
        if (req.method === "GET" && op === "preview") { const st = await aiSettings(), privacy = AI_PRIVACY[url.searchParams.get("privacy")] ? url.searchParams.get("privacy") : st.privacy, text = buildContext(await aiSnapshot(), { privacy }); return reply(res, 200, { privacy, text, chars: text.length, approxTokens: Math.round(text.length / 3.5) }); }
        if (req.method === "GET" && op === "chats") return reply(res, 200, await readJson(aiChatsFile(), { chats: [] }));
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown AI operation." });
        const b = await readBody(req);
        if (op === "chat") return aiChat(req, res, b);
        if (op === "provider") { // switch provider (and save its key / address): checks the key by listing the provider's models
          const id = String(b.provider || ""), p = AI_PROVIDERS[id], owner = currentUser().role === "owner";
          if (!p || (p.ownerOnly && !owner)) throw new Error("Unknown AI provider.");
          const cur = await readJson(aiFile(), {}), next = { ...cur, provider: id };
          if (id === "anthropic") { await writeJson(aiFile(), next); return reply(res, 200, await aiStatus()); }
          if (b.base !== undefined && p.ownerBase) {
            if (!owner) throw new Error("Only the owner can change the server address.");
            const u = String(b.base || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\/[^\s/]+(\/[^\s]*)?$/i.test(u)) throw new Error("The address must start with http:// or https://");
            next.bases = { ...(cur.bases || {}), [id]: u || null };
          }
          const base = providerBase(id, next); if (!base) throw new Error("Enter the server address (e.g. http://127.0.0.1:1234/v1).");
          const keys = await readJson(aiKeysFile(), {}), typed = String(b.key || "").trim();
          if (typed && !looksLikeAnyKey(typed)) throw new Error("That does not look like an API key.");
          const key = typed || (keys[id] ? openKey(keys[id], await aiSecret()) : null);
          if (!key && !p.keyless && id !== "custom") throw new Error(`Paste your ${p.label} API key (${p.where}).`);
          const ids = await providerModels(id, base, key);
          if (typed) { keys[id] = sealKey(typed, await aiSecret()); await writeJson(aiKeysFile(), keys); }
          const prevModel = cur.providerModel?.[id];
          next.providerModels = { ...(cur.providerModels || {}), [id]: ids };
          next.providerModel = { ...(cur.providerModel || {}), [id]: ids.includes(prevModel) ? prevModel : pickModel(id, ids) };
          await writeJson(aiFile(), next);
          return reply(res, 200, { ...(await aiStatus()), notice: `${p.label} connected: ${ids.length} model${ids.length === 1 ? "" : "s"}${typed ? ", key saved (encrypted on this server)" : ""}.` });
        }
        if (op === "provider-key-remove") { const keys = await readJson(aiKeysFile(), {}); delete keys[String(b.provider)]; await writeJson(aiKeysFile(), keys); return reply(res, 200, await aiStatus()); }
        if (op === "settings") {
          const cur = await readJson(aiFile(), {}), next = { ...cur }, prov = AI_PROVIDERS[cur.provider] ? cur.provider : "anthropic";
          if (b.model !== undefined && prov !== "anthropic") { const m = String(b.model).trim(); if (!(cur.providerModels?.[prov] || []).includes(m)) throw new Error("Pick one of the provider's models."); next.providerModel = { ...(cur.providerModel || {}), [prov]: m }; delete b.model; }
          if (b.model !== undefined) { const m = String(b.model).trim(); if (!/^claude-[a-z0-9.-]{3,60}$/.test(m)) throw new Error("Pick a Claude model."); next.model = m; }
          if (b.privacy !== undefined) { if (!AI_PRIVACY[b.privacy]) throw new Error("Unknown privacy setting."); next.privacy = b.privacy; }
          if (b.monthlyTokens !== undefined) { const n = Math.round(Number(String(b.monthlyTokens).replace(/[,\s]/g, ""))); if (!(n >= 10000 && n <= 1e9)) throw new Error("Monthly limit: between 10,000 and 1,000,000,000 tokens."); next.monthlyTokens = n; }
          await writeJson(aiFile(), next); return reply(res, 200, await aiStatus());
        }
        if (op === "key") {
          if (b.remove) { await writeJson(aiKeyFile(), {}); return reply(res, 200, await aiStatus()); }
          const key = String(b.key || "").trim(); if (!looksLikeKey(key)) throw new Error("That does not look like an Anthropic API key (it starts with sk-ant-).");
          // check it with the smallest possible request before saving
          const st = await aiSettings();
          const r = await fetch(`${ANTHROPIC_BASE()}/v1/messages`, { method: "POST", signal: AbortSignal.timeout(20000), headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model: st.model, max_tokens: 1, messages: [{ role: "user", content: "ping" }] }) }).catch(e => ({ ok: false, status: 0, json: async () => ({ error: { message: e.message } }) }));
          if (!r.ok && r.status !== 429 && r.status !== 529) throw new Error(r.status ? friendlyApiError(r.status, await r.json().catch(() => ({}))) : "Could not reach Anthropic to check the key.");
          await writeJson(aiKeyFile(), sealKey(key, await aiSecret()));
          return reply(res, 200, { ...(await aiStatus()), notice: "Key saved (encrypted on this server)." });
        }
        if (op === "chats/delete") { const c = await readJson(aiChatsFile(), { chats: [] }); c.chats = b.all ? [] : c.chats.filter(x => x.id !== b.id); await writeJson(aiChatsFile(), c); return reply(res, 200, c); }
        return reply(res, 404, { message: "Unknown AI operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/buckets" && req.method === "GET") return reply(res, 200, await bucketsPage());
    if (url.pathname === "/api/buckets/path" && req.method === "POST") {
      try { const b = await readBody(req); await withUserLock(async () => { const prev = await readJson(pathFile(), {}); await writeJson(pathFile(), sanitizePath(b, prev)); }); return reply(res, 200, await bucketsPage()); }
      catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/buckets/save" && req.method === "POST") {
      const b = await readBody(req);
      try { await withUserLock(async () => { const prev = await readJson(bucketsFile(), {}); await writeJson(bucketsFile(), sanitizeBucketPlan(b, prev)); if ("age" in b || "retireAge" in b) { const f = await readJson(fireFile(), {}); await writeJson(fireFile(), sanitizeFirePlan({ ...("age" in b ? { age: b.age } : {}), ...("retireAge" in b ? { retireAge: b.retireAge } : {}) }, f)); } }); return reply(res, 200, await bucketsPage()); }
      catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/expenses" || url.pathname.startsWith("/api/expenses/")) {
      const op = url.pathname.slice("/api/expenses".length).replace(/^\//, "");
      try {
        const view = async (month, notice = null) => {
          const st = await expenseStore(), m = st.months[month] || null;
          return { month, data: m, exists: !!m, summary: m ? monthSummary(m, { budgets: st.budgets }) : null, modes: st.modes, categories: Object.entries(EXP_CATEGORIES).map(([k, v]) => ({ key: k, ...v, budget: st.budgets[k] ?? v.budget ?? null })), planTypes: PLAN_TYPES,
            months: Object.keys(st.months).sort(), template: st.template ? { lines: st.template.plan.length, income: st.template.income.length, savedAt: st.template.savedAt } : null, items: [...new Set(Object.values(st.months).flatMap(x => (x.entries || []).map(e => e.item)))].slice(-300), notice, people: peopleOf(st), settle: settleUp(st.months, peopleOf(st), month), invest: m ? await investSplit(st, m) : null };
        };
        const monthOf = v => { const m = String(v || "").slice(0, 7); if (!MONTH_RE.test(m)) throw new Error("Pick a month."); return m; };
        if (req.method === "GET" && op === "") return reply(res, 200, await view(monthOf(url.searchParams.get("month") || istDay().slice(0, 7))));
        if (req.method === "GET" && op === "insights") { // this month against last month / your usual / last year, 12-month trend
          const st = await expenseStore(), vs = String(url.searchParams.get("vs") || "prev");
          return reply(res, 200, expenseInsights(st.months, monthOf(url.searchParams.get("month") || istDay().slice(0, 7)), { vs: /^(prev|avg3|lastyear|\d{4}-\d{2})$/.test(vs) ? vs : "prev", today: istDay() }));
        }
        if (req.method === "GET" && op === "year") { const st = await expenseStore(); return reply(res, 200, yearReport(st.months, monthOf(url.searchParams.get("month") || istDay().slice(0, 7)), { budgets: st.budgets })); }
        if (req.method === "GET" && op === "money-map.xlsx") { // one month in the Money Map layout (expenses, investments, portfolio)
          const month = monthOf(url.searchParams.get("month") || istDay().slice(0, 7)), st = await expenseStore(), nw = await networthView().catch(() => ({ lines: [] }));
          const label = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
          const d = moneyMapData({ month, label, data: st.months[month] || { income: [], plan: [], entries: [] }, budgets: st.budgets, nwLines: nw.lines || [], basis: url.searchParams.get("basis") === "budget" ? "budget" : "actual" });
          res.writeHead(200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="Money-Map-${month}.xlsx"`, "Cache-Control": "no-store" });
          return res.end(buildMoneyMap(d));
        }
        if (req.method === "GET" && (op === "export.csv" || op === "export.xlsx")) { // round-trip format: CSV (one file, Section column) or Excel (Spends / Budget / Income / Settle up)
          const st = await expenseStore(), scope = url.searchParams.get("scope") || "all", m0 = monthOf(url.searchParams.get("month") || istDay().slice(0, 7));
          const fy = (() => { const [y, mo] = m0.split("-").map(Number), start = mo >= 4 ? y : y - 1; return Array.from({ length: 12 }, (_, i) => { const mm = ((3 + i) % 12) + 1; return `${start + (3 + i >= 12 ? 1 : 0)}-${String(mm).padStart(2, "0")}`; }); })();
          const keys = scope === "month" ? [m0] : scope === "fy" ? fy : Object.keys(st.months), rows = exportRows(st.months, keys, { investKey });
          const tag = scope === "month" ? m0 : scope === "fy" ? `FY${fy[0].slice(0, 4)}-${fy[11].slice(2, 4)}` : "all";
          if (op === "export.csv") { res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="expenses-${tag}.csv"`, "Cache-Control": "no-store" }); return res.end("\ufeff" + toCsvAll(rows)); }
          res.writeHead(200, { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="expenses-${tag}.xlsx"`, "Cache-Control": "no-store" }); return res.end(buildXlsx(toSheets(rows)));
        }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown expense operation." });
        const b = await readBody(req), month = monthOf(b.month); let notice = null, skipWrite = false, preview = null;
        await withUserLock(async () => {
          const raw = await readJson(expensesFile(), {}), st = { months: raw.months || {}, modes: Array.isArray(raw.modes) && raw.modes.length ? raw.modes : [...DEFAULT_MODES], learned: raw.learned || {}, budgets: raw.budgets || {}, template: raw.template || null, people: Array.isArray(raw.people) ? raw.people : null };
          const M = () => (st.months[month] ||= newMonth(st.months[Object.keys(st.months).filter(k => k < month).sort().at(-1)] || null, st.template));
          const keepStandard = () => { if (b.standard) { st.template = toTemplate(st.months[month]); notice = `${notice ? `${notice} ` : ""}Saved as your standard monthly budget: every new month starts with these ${st.template.plan.length} lines.`; } };
          if (op === "start") { const had = !!st.months[month], m = M(); notice = had ? null : m.plan.length ? `Started ${month} from your ${st.template ? "standard monthly budget" : "last month's plan"}.` : `Started ${month}.`; if (b.applyStandard && st.template) { const t = newMonth(null, st.template); m.plan = t.plan; m.income = t.income; notice = `${month}: budget reset to your standard ${t.plan.length} lines.`; } }
          else if (op === "entry") { // add / edit one spend
            const m = M(), e = sanitizeSpend(b, { month, modes: st.modes, learned: st.learned });
            if (b.category && EXP_CATEGORIES[b.category] && guessCategory(e.item, {}) !== b.category) st.learned[e.item.toLowerCase()] = b.category; // learn your correction
            if (e.mode && !st.modes.includes(e.mode)) st.modes.push(e.mode);
            const i = m.entries.findIndex(x => x.id === e.id); if (i >= 0) m.entries[i] = e; else { if (m.entries.length >= 2000) throw new Error("At most 2,000 entries a month."); m.entries.push(e); }
            m.entries.sort((a, z) => a.date.localeCompare(z.date));
          }
          else if (op === "entry-delete") { const m = M(); m.entries = m.entries.filter(x => x.id !== b.id); }
          else if (op === "plan") { const m = M(); m.plan = (Array.isArray(b.plan) ? b.plan : []).slice(0, 80).map(sanitizePlanLine); m.income = (Array.isArray(b.income) ? b.income : m.income).slice(0, 20).map(sanitizeIncome); keepStandard(); }
          else if (op === "standard-clear") { st.template = null; notice = "Standard monthly budget removed: new months start from the previous month."; }
          else if (op === "plan-done") { const m = M(), p = m.plan.find(x => x.id === b.id); if (!p) throw new Error("That line no longer exists."); p.done = !!b.done; if (p.type === "invest") { const k = investKey(p.name); (m.invested ||= {})[k] = { ...(m.invested[k] || {}), done: p.done, at: new Date().toISOString() }; } }
          else if (op === "paste") { // from your spreadsheet: the budget block, the daily log, or both
            const m = M(), out = [];
            if (b.plan) { const p = parsePlanPaste(b.plan); if (p.plan.length) { m.plan = p.plan.slice(0, 80).map(sanitizePlanLine); out.push(`${p.plan.length} budget lines`); } if (p.income.length) { m.income = p.income.map(sanitizeIncome); out.push(`${p.income.length} income lines`); } }
            if (b.log) {
              const rows = parseLogPaste(b.log, { month, modes: st.modes }); let added = 0, skipped = 0;
              for (const r of rows) { if (r.date.slice(0, 7) !== month) { skipped++; continue; } if (r.mode && !st.modes.includes(r.mode)) st.modes.push(r.mode); m.entries.push(sanitizeSpend({ ...r, mode: r.mode || "Not given" }, { month, modes: st.modes, learned: st.learned })); added++; }
              m.entries.sort((a, z) => a.date.localeCompare(z.date)); out.push(`${added} spends${skipped ? ` (${skipped} outside ${month} skipped)` : ""}`);
            }
            if (!out.length) throw new Error("Nothing recognised in what you pasted.");
            notice = `Added ${out.join(", ")}.`; if (b.plan) keepStandard();
          }
          else if (op === "settings") {
            if (Array.isArray(b.modes)) { const ms = [...new Set(b.modes.map(x => String(x).replace(/[<>]/g, "").trim().slice(0, 30)).filter(Boolean))].slice(0, 15); if (!ms.length) throw new Error("Keep at least one payment method."); st.modes = ms; }
            if (b.budgets && typeof b.budgets === "object") for (const [k, v] of Object.entries(b.budgets)) if (EXP_CATEGORIES[k]) { const t = String(v || "").replace(/[<>]/g, "").trim().slice(0, 50); if (t) st.budgets[k] = t; else st.budgets[k] = null; }
          }
          else if (op === "settle-add") { const m = M(), x = sanitizeSettlement(b, { month, people: peopleOf(st) }); m.settlements ||= []; const i = m.settlements.findIndex(z => z.id === x.id); if (i >= 0) m.settlements[i] = x; else { if (m.settlements.length >= 200) throw new Error("Too many payments this month."); m.settlements.push(x); } notice = `Recorded: ${x.dir === "paid" ? `you paid ${x.person}` : `${x.person} paid you`} ₹${Math.round(x.amount).toLocaleString("en-IN")}.`; }
          else if (op === "settle-delete") { const m = M(); m.settlements = (m.settlements || []).filter(z => z.id !== b.id); }
          else if (op === "people") { st.people = [...new Set((Array.isArray(b.people) ? b.people : []).map(x => String(x).replace(/[<>]/g, "").trim().slice(0, 30)).filter(Boolean))].slice(0, 12); notice = st.people.length ? `Settle up with: ${st.people.join(", ")}.` : "Back to automatic: payment methods that are names."; if (!st.people.length) st.people = null; }
          else if (op === "invest-plan") { if (b.reset) { delete raw.investPlan; notice = "Invest plan back to the suggested lines."; } else { raw.investPlan = sanitizeInvestPlan(b.plan || {}); notice = "Invest plan saved."; } }
          else if (op === "import") { // a spreadsheet in the export format (or a plain list of spends): add, or replace the months it covers
            const buf = Buffer.from(String(b.data || ""), "base64"); if (!buf.length) throw new Error("Choose a file."); if (buf.length > 10e6) throw new Error("File is larger than 10 MB.");
            const parsed = parseImport(readSheetFile(buf, String(b.name || "")));
            if (!parsed.counts.length) throw new Error(parsed.errors.length ? `Nothing could be read: ${parsed.errors.slice(0, 3).join("; ")}` : "No rows found. The file needs a header row with Date, Item, Amount (or the Section / Month columns from an export).");
            const replace = b.mode === "replace", res0 = [];
            for (const [k, x] of Object.entries(parsed.months).sort()) {
              if (!st.months[k]) st.months[k] = x.budget.length || x.income.length ? { income: [], plan: [], entries: [] } : newMonth(st.months[Object.keys(st.months).filter(z => z < k).sort().at(-1)] || null, st.template);
              const m = st.months[k], r = { month: k, added: 0, dup: 0, bad: 0, budget: 0, income: 0, settle: 0 };
              if (replace) { if (x.spends.length) m.entries = []; if (x.budget.length) { m.plan = []; m.invested = {}; } if (x.income.length) m.income = []; if (x.settle.length) m.settlements = []; }
              const have = new Set((m.entries || []).map(spendKey));
              for (const e of x.spends) {
                const mode = e.mode || "Not given"; if (!st.modes.includes(mode)) st.modes.push(mode);
                try { const ent = sanitizeSpend({ ...e, mode }, { month: k, modes: st.modes, learned: st.learned }), key = spendKey(ent); if (have.has(key)) { r.dup++; continue; } have.add(key); if (m.entries.length >= 2000) throw new Error("full"); m.entries.push(ent); r.added++; } catch { r.bad++; }
              }
              m.entries.sort((a, z) => a.date.localeCompare(z.date));
              for (const p of x.budget) { const line = sanitizePlanLine(p), old = m.plan.find(z => z.name.toLowerCase() === line.name.toLowerCase()); if (old) Object.assign(old, { amount: line.amount, bank: line.bank, type: line.type, done: line.done }); else m.plan.push(line); if (line.type === "invest" && p.actual !== null) (m.invested ||= {})[investKey(line.name)] = { done: true, actual: p.actual, at: new Date().toISOString() }; r.budget++; }
              for (const i of x.income) { const inc = sanitizeIncome(i), old = m.income.find(z => z.name.toLowerCase() === inc.name.toLowerCase()); if (old) old.amount = inc.amount; else m.income.push(inc); r.income++; }
              const sk = z => `${z.date}|${z.person.toLowerCase()}|${z.amount}|${z.dir}`, hs = new Set((m.settlements || []).map(sk));
              for (const x2 of x.settle) { try { const y = sanitizeSettlement(x2, { month: k }); if (hs.has(sk(y))) continue; (m.settlements ||= []).push(y); hs.add(sk(y)); r.settle++; } catch { /* skipped */ } }
              res0.push(r);
            }
            const tot = res0.reduce((a, r) => ({ added: a.added + r.added, dup: a.dup + r.dup, bad: a.bad + r.bad, budget: a.budget + r.budget, income: a.income + r.income, settle: a.settle + r.settle }), { added: 0, dup: 0, bad: 0, budget: 0, income: 0, settle: 0 });
            preview = { months: res0, total: tot, errors: parsed.errors, kind: parsed.kind, mode: replace ? "replace" : "add" };
            if (b.dryRun) skipWrite = true;
            else notice = `Imported ${res0.length} month${res0.length === 1 ? "" : "s"}: ${tot.added} spend${tot.added === 1 ? "" : "s"}${tot.dup ? ` (${tot.dup} already there, skipped)` : ""}${tot.budget ? `, ${tot.budget} budget lines` : ""}${tot.income ? `, ${tot.income} income lines` : ""}${tot.settle ? `, ${tot.settle} payments` : ""}${tot.bad + parsed.errors.length ? `; ${tot.bad + parsed.errors.length} rows could not be read` : ""}.`;
          }
          else if (op === "invest-mark") { // tick an investment as done and / or record what actually went in
            const m = M(), name = String(b.name || "").replace(/[<>]/g, "").trim().slice(0, 50); if (!name) throw new Error("Which investment?");
            const k = investKey(name), cur = (m.invested ||= {})[k] || {};
            if ("done" in b) cur.done = !!b.done;
            if ("actual" in b) { const v = b.actual === "" || b.actual === null ? null : Number(String(b.actual).replace(/[,₹\s]/g, "")); if (v !== null && !(v >= 0 && v <= 1e8)) throw new Error("Enter the amount invested."); cur.actual = v; if (v > 0) cur.done = true; }
            cur.at = new Date().toISOString(); m.invested[k] = cur;
            const line = m.plan.find(p => p.type === "invest" && investKey(p.name) === k); if (line) line.done = !!cur.done; // keep the budget's done tick in step
          }
          else if (op === "invest-apply") { // write the plan's amounts into this month's investment lines (and the standard budget)
            const m = M(), sp = await spendAverage().catch(() => null), income = (m.income || []).reduce((a, x) => a + (x.amount || 0), 0);
            const split = buildSplit({ income, spend: sp?.avgMonthly ?? 0, current: [], plan: raw.investPlan || DEFAULT_INVEST_PLAN });
            if (!split.total) throw new Error("Nothing to invest: add your income in Budget → Edit first.");
            const old = new Map(m.plan.filter(p => p.type === "invest").map(p => [p.name.toLowerCase(), p]));
            m.plan = [...m.plan.filter(p => p.type !== "invest"), ...split.lines.filter(l => l.amount > 0).map(l => sanitizePlanLine({ name: l.name, amount: l.amount, type: "invest", bank: old.get(l.name.toLowerCase())?.bank || null, done: !!old.get(l.name.toLowerCase())?.done }))];
            notice = `Budget updated: ${split.lines.filter(l => l.amount > 0).length} investment lines, ₹${split.total.toLocaleString("en-IN")} a month.`; keepStandard();
          }
          else if (op === "month-delete") { delete st.months[month]; notice = `${month} deleted.`; }
          else throw new Error("Unknown expense operation.");
          if (!skipWrite) await writeJson(expensesFile(), { ...raw, ...st });
        });
        return reply(res, 200, { ...(await view(month, notice)), ...(preview ? { importPreview: preview } : {}) });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/mf/review" && req.method === "GET") return reply(res, 200, await mfReview());
    if (url.pathname === "/api/mf/review/settings" && req.method === "POST") { const b = await readBody(req); await withUserLock(async () => { const cur = await readJson(mfReviewFile(), {}); await writeJson(mfReviewFile(), { ...cur, alerts: !!b.alerts }); }); return reply(res, 200, { ok: true, alerts: !!b.alerts }); }
    if (url.pathname === "/api/holdings/refresh" && req.method === "POST") {
      // ⟳ on the Holdings page. { account: "all" | id } → sync those accounts from the broker, fetch fresh prices for
      // what they hold, and queue a valuation refresh for those stocks (in the background). { symbol } → one stock:
      // its price now and, when it is on the watchlist, its valuation.
      try {
        const b = await readBody(req), stocks = await readWatchlist(), onList = new Map(stocks.filter(x => symOf(x)).map(x => [symOf(x), x]));
        if (b.symbol) {
          const sym = String(b.symbol).trim().toUpperCase(); if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Which stock?" });
          const st = onList.get(sym), ex = st?.exchange || "NSE";
          const [q, f] = await Promise.all([livePrices([{ symbol: sym, exchange: ex, last: st?.price }], 0, { budgetMs: 12000 }).catch(() => null), st ? runFundamentalsFetch([st], true, "auto").catch(e => [{ error: e.message }]) : null]);
          await syncLivePrices().catch(() => {});
          const got = livePriceCache.get(`${ex}:${sym}`), valuation = f ? (f[0]?.entry ? "updated" : f[0]?.rateLimited || f[0]?.retryLater ? "busy" : "failed") : "not on watchlist";
          return reply(res, 200, { ...(await kiteHoldingsView()), refreshed: { symbol: sym, price: got?.price ?? null, priceAt: got?.at ? new Date(got.at).toISOString() : null, source: got?.source || null, valuation } });
        }
        const all = await holdAccounts(), scope = !b.account || b.account === "all" ? all : all.filter(a => a.id === b.account);
        if (!scope.length) return reply(res, 400, { message: "That account isn't here any more." });
        const synced = [];
        for (const a of scope) synced.push(await Promise.race([syncStoredAccount(a), new Promise(r => setTimeout(() => r({ id: a.id, label: a.label, ok: false, error: "the broker took too long: try again" }), 30e3).unref())]));
        const after = await holdAccounts(), held = new Map();
        for (const a of after.filter(x => scope.some(s => s.id === x.id))) for (const h of a.holdings) if (h.symbol && h.qty > 0) held.set(h.symbol, { symbol: h.symbol, exchange: h.exchange === "BSE" ? "BSE" : "NSE", last: h.lastPrice });
        const t0 = Date.now(); await livePrices([...held.values()], 0, { budgetMs: 15000 }).catch(() => null); await syncLivePrices().catch(() => {});
        const priced = [...held.values()].filter(h => (livePriceCache.get(`${h.exchange}:${h.symbol}`)?.at || 0) >= t0).length;
        const toValue = [...held.keys()].filter(sym => onList.has(sym)), rv = b.valuations !== false && toValue.length ? queueRevalue(toValue) : { queued: 0 };
        holdIndexDirty = true;
        return reply(res, 200, { ...(await kiteHoldingsView()), refreshed: { synced, prices: { asked: held.size, got: priced }, valuationsQueued: rv.queued, valuationsBusy: !!rv.busy } });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/holdalerts" || url.pathname.startsWith("/api/holdalerts/")) { // profit / loss alerts on holdings, per account
      const op = url.pathname.slice("/api/holdalerts".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await holdAlertsView());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown operation." });
        const b = await readBody(req);
        if (op === "save") {
          const ids = (await holdAccounts()).map(a => a.id);
          await withUserLock(async () => {
            const st = await readJson(holdAlertsFile(), { rules: [], fired: {} }); st.rules ||= [];
            const prev = b.id ? st.rules.find(r => r.id === b.id) : null; if (b.id && !prev) throw new Error("That alert was removed.");
            if (!prev && st.rules.length >= 30) throw new Error("At most 30 holding alerts.");
            const r = sanitizeHoldRule(b, prev, ids); st.rules = prev ? st.rules.map(x => (x.id === r.id ? r : x)) : [...st.rules, r];
            await writeJson(holdAlertsFile(), st);
          });
          await runHoldAlerts({ quiet: true }); holdIndexDirty = true; loadHoldIndex().catch(() => {});
          return reply(res, 200, await holdAlertsView());
        }
        if (op === "delete" || op === "toggle") {
          await withUserLock(async () => {
            const st = await readJson(holdAlertsFile(), { rules: [], fired: {} });
            if (op === "delete") { st.rules = (st.rules || []).filter(r => r.id !== b.id); st.fired = Object.fromEntries(Object.entries(st.fired || {}).filter(([k]) => !k.startsWith(`${b.id}|`))); }
            else st.rules = (st.rules || []).map(r => (r.id === b.id ? { ...r, active: !!b.active } : r));
            await writeJson(holdAlertsFile(), st);
          });
          if (op === "toggle" && b.active) await runHoldAlerts({ quiet: true });
          holdIndexDirty = true; loadHoldIndex().catch(() => {});
          return reply(res, 200, await holdAlertsView());
        }
        if (op === "settings") { await withUserLock(async () => { const st = await readJson(holdAlertsFile(), { rules: [] }); st.autoSync = b.autoSync !== false; await writeJson(holdAlertsFile(), st); }); return reply(res, 200, await holdAlertsView()); }
        if (op === "refresh") { const synced = await refreshHoldAccounts({ force: true }); const r = await runHoldAlerts(); return reply(res, 200, { ...(await holdAlertsView()), synced, fired: r.events.length }); }
        return reply(res, 404, { message: "Unknown operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/mf/mail" || url.pathname.startsWith("/api/mf/mail/")) { // CAS statements picked up from your mailbox
      const op = url.pathname.slice("/api/mf/mail".length).replace(/^\//, "");
      try {
        const pub = async () => casMailPublic(await readJson(casMailFile(), {}), await readJson(casMailStateFile(), {}));
        if (req.method === "GET" && !op) return reply(res, 200, await pub());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown operation." });
        const b = await readBody(req);
        if (op === "save") {
          await withUserLock(async () => {
            const c = await readJson(casMailFile(), {}), user = String(b.user ?? c.user ?? "").trim().toLowerCase();
            if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(user)) throw new Error("Enter the e-mail address your CAS statements come to.");
            const host = String(b.host || "").trim() || CAS_MAIL_HOSTS[user.split("@")[1]] || c.host || "";
            if (!host) throw new Error("Enter the mail server (IMAP), e.g. imap.yourcompany.com.");
            const port = Number(b.port) || 993; if (!(port > 0 && port < 65536)) throw new Error("Port: a number such as 993.");
            const pass = String(b.pass || "").trim() || c.pass; if (!pass) throw new Error("Enter an app password for this mailbox.");
            const old = new Map((c.people || []).map(p => [String(p.name).toLowerCase(), p.password]));
            const people = (Array.isArray(b.people) ? b.people : []).map(p => ({ name: String(p.name || "").trim().slice(0, 40), password: String(p.password || "").trim() })).filter(p => p.name)
              .map(p => ({ name: p.name, password: p.password ? (/^[a-z]{5}\d{4}[a-z]$/i.test(p.password) ? p.password.toUpperCase() : p.password).slice(0, 64) : old.get(p.name.toLowerCase()) || "" })).slice(0, 6);
            if (!people.length) throw new Error("Add at least one person with their CAS password (usually the PAN in capitals).");
            const secure = !(b.plainLocal === true && /^(127\.0\.0\.1|localhost)$/.test(host)); // plain IMAP only to a server on this machine (tests)
            await writeJson(casMailFile(), { on: b.on !== false, host, port, secure, user, pass, folder: String(b.folder || "").trim().slice(0, 80) || "INBOX", people });
            const stt = await readJson(casMailStateFile(), {}); if (c.user && c.user !== user) { stt.lastUid = 0; stt.uidValidity = 0; stt.lastRun = null; }
            stt.watchUntil = new Date(Date.now() + 6 * 3600e3).toISOString(); await writeJson(casMailStateFile(), stt);
          });
          const r = await casMailRun({ reason: "saved" });
          return reply(res, 200, { ...(await pub()), result: r });
        }
        if (op === "run") { const r = await casMailRun({ reason: "manual" }); return reply(res, 200, { ...(await pub()), result: r }); }
        if (op === "watch") { await withUserLock(async () => { const stt = await readJson(casMailStateFile(), {}); stt.watchUntil = new Date(Date.now() + 6 * 3600e3).toISOString(); await writeJson(casMailStateFile(), stt); }); return reply(res, 200, await pub()); }
        if (op === "off") { await withUserLock(async () => { const c = await readJson(casMailFile(), {}); if (c.user) await writeJson(casMailFile(), { ...c, on: !!b.on }); }); return reply(res, 200, await pub()); }
        if (op === "forget") { await withUserLock(async () => { await writeJson(casMailFile(), {}); await writeJson(casMailStateFile(), {}); }); return reply(res, 200, await pub()); }
        return reply(res, 404, { message: "Unknown operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/mf" || url.pathname.startsWith("/api/mf/")) { // mutual funds outside Zerodha Coin: CAS / CSV import, by hand
      const op = url.pathname.slice("/api/mf".length).replace(/^\//, "");
      try {
        const view = async notice => {
          const all = await syncedMutualFunds(), amfi = amfiMem?.at ? amfiMem : null, dups = (await importedFunds()).filter(f => f.duplicate);
          const priced = all.filter(f => Number.isFinite(f.value)), withCost = priced.filter(f => Number.isFinite(f.invested));
          const sum = (arr, k) => Math.round(arr.reduce((a, f) => a + (f[k] || 0), 0));
          return { funds: all, duplicates: dups.map(f => ({ id: f.id, name: f.name, folio: f.folio })), totals: { value: sum(priced, "value"), invested: sum(withCost, "invested"), pnl: sum(withCost, "value") - sum(withCost, "invested"), count: all.length }, amfiAt: amfi?.at || null, ...(notice ? { notice } : {}) };
        };
        if (req.method === "GET" && !op) return reply(res, 200, await view());
        if (req.method === "GET" && op === "search") return reply(res, 200, { results: searchAmfi(await amfiNav({ wait: true }), url.searchParams.get("q"), 12) });
        if (req.method === "POST" && op === "refresh") { // ⟳ Refresh: re-sync the accounts that hold funds, then today's official NAVs
          const store = await readHoldStore(), scope = (await holdAccounts()).filter(a => (store.accounts?.[a.id]?.mf || []).length), synced = [];
          for (const a of scope) synced.push(await Promise.race([syncStoredAccount(a), new Promise(r => setTimeout(() => r({ id: a.id, label: a.label, ok: false, error: "the broker took too long: try again" }), 30e3).unref())]));
          const before = amfiMem?.at || 0; await amfiNav({ wait: true, force: true });
          const amfiOk = (amfiMem?.at || 0) > before, navDates = Object.values(amfiMem?.byIsin || {}).map(x => x[1]).filter(Boolean).sort();
          return reply(res, 200, { ...(await view()), refreshed: { synced, nav: { ok: amfiOk, latest: navDates.at(-1) || null, error: amfiOk ? null : "AMFI didn't answer: showing the last NAVs it sent" } } });
        }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown mutual fund operation." });
        const b = await readBody(req), st = await readJson(otherFile(), {}); st.mf ||= [];
        let notice = null; const now = new Date().toISOString();
        if (op === "import") {
          let funds = [], source = "csv", statementTo = null, casPan = null;
          const buf = b.data ? Buffer.from(String(b.data), "base64") : null; if (buf && buf.length > 20e6) throw new Error("File is larger than 20 MB.");
          if (buf && buf.subarray(0, 5).toString("latin1") === "%PDF-") {
            try { const r = parseCas(await pdfLines(buf, String(b.password || "").trim())); funds = r.funds; statementTo = r.statementTo; casPan = r.pan; source = "cas"; }
            catch (e) { if (e.needPassword) return reply(res, 400, { message: e.message, needPassword: true }); throw e; }
            if (!funds.length) throw new Error("No fund balances found in that PDF. Use the CAMS / KFintech Consolidated Account Statement (CAS), detailed or summary.");
          } else {
            const tables = buf ? (readSheetFile(buf, b.filename || "")) : [{ rows: parseDelimited(String(b.text || "")) }];
            const rows = parseMfRows(tables, buf ? "" : String(b.text || "")); if (!rows.length) throw new Error("No funds found. Expected columns like Scheme name (or ISIN), Units, Invested.");
            const amfi = await amfiNav({ wait: true });
            funds = rows.map(r => { const isin = r.isin || searchAmfi(amfi, r.name, 1)[0]?.isin || null; return { isin, name: r.name || amfi[isin]?.[3] || isin, folio: r.folio, units: r.units, cost: r.cost, nav: null, navDate: null, value: null }; });
          }
          const r = await saveImportedFunds(st, funds, { source, statementTo, pan: casPan, now });
          const v = await view(), dup = v.duplicates.filter(d => r.ids.has(d.id)).length;
          notice = `${funds.length} fund${funds.length === 1 ? "" : "s"} imported${source === "cas" ? " from your CAS" : ""}.${dup ? ` ${dup === 1 ? "One is" : `${dup} are`} already in a broker sync (Zerodha / INDmoney), so ${dup === 1 ? "it is" : "they are"} counted once.` : ""}`;
          return reply(res, 200, { ...v, notice });
        }
        if (op === "save") { // add or edit one fund by hand
          const amfi = await amfiNav({ wait: true }), isin = String(b.isin || "").trim().toUpperCase();
          if (!/^INF[0-9A-Z]{9}$/.test(isin)) throw new Error("Pick the fund from the list (so its NAV can be updated every day).");
          const units = Number(String(b.units ?? "").replace(/,/g, "")), cost = b.cost === "" || b.cost == null ? null : Number(String(b.cost).replace(/[,₹\s]/g, ""));
          if (!(units > 0)) throw new Error("Enter the units you hold (from the fund's statement or app)."); if (cost !== null && !(cost > 0)) throw new Error("Invested amount must be above 0.");
          const prev = b.id ? st.mf.find(f => f.id === b.id) : null;
          const row = { id: prev?.id || crypto.randomUUID().slice(0, 8), source: prev?.source || "manual", isin, name: amfi[isin]?.[3] || String(b.name || "").slice(0, 120) || isin, amc: amfi[isin]?.[4] || null, folio: String(b.folio || "").trim().slice(0, 30) || null, units: Math.round(units * 1e4) / 1e4, cost, nav: null, navDate: null, value: null, importedAt: now };
          st.mf = prev ? st.mf.map(f => (f.id === prev.id ? row : f)) : [...st.mf, row];
        } else if (op === "delete") {
          const before = st.mf.length; st.mf = b.id ? st.mf.filter(f => f.id !== b.id) : b.source ? st.mf.filter(f => f.source !== b.source) : st.mf;
          if (st.mf.length === before) throw new Error("Nothing to remove (funds from a broker sync go away when you disconnect it).");
        } else return reply(res, 404, { message: "Unknown mutual fund operation." });
        await writeJson(otherFile(), st);
        return reply(res, 200, await view(notice));
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/networth")) {
      const op = url.pathname.slice("/api/networth".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await networthView());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown net worth operation." });
        const b = await readBody(req), st = await readJson(networthFile(), {}); st.items = Array.isArray(st.items) ? st.items : [];
        if (op === "item") {
          const prev = b.id ? st.items.find(i => i.id === b.id) : null;
          if (b.id && !prev) return reply(res, 404, { message: "That entry no longer exists." });
          if (!prev && st.items.length >= 500) throw new Error("At most 500 entries.");
          const item = sanitizeItem(b, prev);
          st.items = prev ? st.items.map(i => (i.id === prev.id ? item : i)) : [...st.items, item];
        } else if (op === "delete") {
          st.items = st.items.filter(i => i.id !== b.id);
        } else if (op === "goal") {
          st.goals = Array.isArray(st.goals) ? st.goals : [];
          const prev = b.id ? st.goals.find(g => g.id === b.id) : null;
          if (!prev && st.goals.length >= 10) throw new Error("At most 10 goals.");
          const g = sanitizeNwGoal(b, prev, istDay());
          st.goals = prev ? st.goals.map(x => (x.id === prev.id ? g : x)) : [...st.goals, g];
        } else if (op === "goal-delete") {
          st.goals = (st.goals || []).filter(g => g.id !== b.id);
        } else if (op === "link") {
          // Link a synced fund to an X-ray portfolio (null = "not linked", so auto-matching stops guessing).
          if (!/^[\w.-]+(:[\w.-]+)?:[A-Z0-9:]+:[\w /-]*$/i.test(String(b.key || "")) || String(b.key).length > 160) throw new Error("Unknown fund.");
          st.links = { ...(st.links || {}), [b.key]: b.fundId ? String(b.fundId).slice(0, 40) : null };
        } else if (op === "sync") {
          // Pull stocks + mutual funds again from every Zerodha account that is logged in.
          const done = [], failed = [];
          for (const sl of await kiteSlotList()) {
            const c = await kiteFor(sl.id); if (!c.config.enabled || !(await c.hasSession())) continue;
            try { const x = await syncKiteSlot(c, sl.id, sl.label); done.push({ account: x.profile.userId, mf: x.mf.length, mfError: x.mfError }); }
            catch (e) { failed.push({ slot: sl.label, error: e.loginRequired ? "Kite login expired: log in again on Connect brokers." : String(e.message).slice(0, 160) }); }
          }
          if (!done.length && !failed.length) return reply(res, 400, { message: "No Zerodha account is logged in. Connect Kite on Connect brokers first." });
          return reply(res, 200, { ...(await networthView()), synced: done, failed });
        } else return reply(res, 404, { message: "Unknown net worth operation." });
        await writeJson(networthFile(), st);
        return reply(res, 200, await networthView());
      } catch (e) { return reply(res, e.loginRequired ? 401 : 400, { message: e.message }); }
    }
    if (url.pathname === "/api/diagnose" && req.method === "GET") {
      // One probe each, ignoring cooldowns, so you can see exactly what Yahoo and NSE answer from THIS machine/network.
      const probe = async (u, h) => { try { const r = await fetch(u, { headers: h, signal: AbortSignal.timeout(12000) }); return { status: r.status, ok: r.ok }; } catch (e) { return { error: e.message }; } };
      const ua = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36" };
      return reply(res, 200, { googleFinance: await probe("https://www.google.com/finance/quote/TCS:NSE?hl=en", { ...ua, Accept: "text/html" }), kiteMcp: kite.config.enabled ? await probe(kite.config.url, { Accept: "text/event-stream" }) : "disabled (KITE_MCP_ENABLED=0 in .env)", googleCooldownUntil: googleCooldown() || null, yahooChart: await probe("https://query1.finance.yahoo.com/v8/finance/chart/TCS.NS?range=5d&interval=1d", ua), yahooCrumbHost: await probe("https://fc.yahoo.com", ua), nseHome: await probe("https://www.nseindia.com", { ...ua, Accept: "text/html" }), screenerHome: await probe("https://www.screener.in/company/TCS/consolidated/", { ...ua, Accept: "text/html" }), angelOneApi: await probe("https://apiconnect.angelone.in", ua), dhanApi: await probe("https://api.dhan.co/v2/profile", ua), growwApi: await probe("https://api.groww.in/v1/user/detail", ua), yahooCooldownUntil: yahooCooldown() || null, nseCooldownUntil: nseCooldown() || null, hint: "429 = this IP is throttled (wait, or switch network/hotspot/VPN). 403 = blocked as a bot. error = no internet/DNS/proxy." });
    }
    if (url.pathname === "/api/custom-list") {
      // Your own wishlist of up to 10 watchlist stocks (by NSE symbol).
      if (req.method === "GET") return reply(res, 200, { symbols: (await readJson(U.customListFile, { symbols: [] })).symbols || [] });
      if (req.method === "POST") {
        const { symbols } = await readBody(req);
        if (!Array.isArray(symbols)) return reply(res, 400, { message: "symbols must be an array" });
        const known = new Set((await readWatchlist()).map(symOf));
        const clean = [...new Set(symbols.map(x => String(x).trim().toUpperCase()))].filter(x => known.has(x)).slice(0, 10);
        await writeJson(U.customListFile, { symbols: clean });
        return reply(res, 200, { symbols: clean });
      }
    }
    if (url.pathname === "/api/stocks" && req.method === "GET") return reply(res, 200, { stocks: (await syncLivePrices()).stocks });
    if (url.pathname === "/api/history" && req.method === "GET") {
      const history = await readHistory();
      const id = url.searchParams.get("id");
      if (id) return reply(res, 200, { changes: history.changes.filter(c => String(c.id) === id), priceSeries: history.priceSeries[id] || [] });
      return reply(res, 200, history);
    }
    if (url.pathname === "/api/watchlist" && req.method === "POST") { let { stocks } = await readBody(req); if (!Array.isArray(stocks)) return reply(res, 400, { message: "stocks must be an array" }); await withWatchlistLock(async () => { const cur = await readWatchlist(); stocks = keepNewerPrices(stocks, cur); await persistWatchlist(stocks, cur); }); try { const st = await readLists(); await writeJson(U.listsFile, prune(st, stocks.map(symOf))); } catch {} return reply(res, 200, { ok: true, count: stocks.length }); }
    if (url.pathname === "/api/refresh" && req.method === "POST") { const { stocks } = await readBody(req); const saved = await readWatchlist(); const target = Array.isArray(stocks) && stocks.length ? keepNewerPrices(stocks, saved) : saved; if (!target.length) return reply(res, 400, { message: "Watchlist is empty. Open the app once to publish it." }); const refreshed = await refreshWatchlist(target, true, { only: target.length > 20 ? await activeSymbols() : null }); return reply(res, 200, { ok: true, stocks: refreshed, refreshed: refreshed.filter(s => s.feedStatus === "Price refreshed").length }); }
    if (url.pathname === "/api/valuation" && req.method === "GET") {
      const { fundamentals, rows } = await computeRows();
      // the daily verdict log and alert checks run after the answer is sent, not in the page's way
      const u = currentUser(); setImmediate(() => asUser(u, async () => { await logVerdicts(rows); await runAlerts(rows); }).catch(() => {}));
      return reply(res, 200, { model: MODEL, rows, fundamentalsCount: Object.keys(fundamentals).length });
    }
    if (url.pathname === "/api/fundamentals/refresh-all" && req.method === "POST") {
      if (job.running) return reply(res, 409, { message: "A refresh is already running.", job: { ...job } });
      const { force = false, source = "auto" } = await readBody(req);
      const stocks = (await readWatchlist()).filter(s => symOf(s));
      runJob(stocks, !!force, ["screener", "yahoo", "nse"].includes(source) ? source : "auto").catch(e => { job.running = false; job.note = `Job crashed: ${e.message}`; });
      return reply(res, 200, { started: true, total: stocks.length });
    }
    if (url.pathname === "/api/fundamentals/job" && req.method === "GET") return reply(res, 200, { ...job });
    if (url.pathname === "/api/fundamentals/job/cancel" && req.method === "POST") { job.cancel = true; return reply(res, 200, { ok: true }); }
    if (url.pathname === "/api/fundamentals/fetch" && req.method === "POST") {
      // Body: { ids: number[], force?: boolean }. Free sources only: Yahoo Finance + NSE quote API. Max 10 per call.
      const { ids, force = false, source = "auto" } = await readBody(req);
      const stocks = await readWatchlist();
      const targets = (Array.isArray(ids) && ids.length ? stocks.filter(s => ids.includes(s.id)) : []).slice(0, 10);
      if (!targets.length) return reply(res, 400, { message: "No matching stocks (max 10 per call)." });
      console.log(`[fundamentals] Fetching ${targets.length} stock(s).`);
      // "Get valuation" on one stock is an explicit request: a paused source gets one real try (at most once per 15
      // minutes per source, shared with ⟳), so a ban that has already lifted is noticed at once.
      if (force && targets.length <= 2) {
        const now = Date.now();
        for (const [name, paused, reset] of [["Screener", screenerCooldown, resetScreener], ["Yahoo fundamentals", yahooCooldown, resetYahooSession], ["NSE", nseCooldown, resetNse]]) {
          if (paused() > now && now - (manualRetryAt.get(name) || 0) >= 15 * 60e3) { manualRetryAt.set(name, now); reset(); console.log(`[fundamentals] ${name} paused: one manual retry`); }
        }
      }
      const [results] = await Promise.all([runFundamentalsFetch(targets, force, ["screener", "yahoo", "nse"].includes(source) ? source : "auto"),
        // and the live price at the same time, on the Swing page's path, so the valuation uses today's price
        livePrices(targets.filter(t => symOf(t)).map(t => ({ symbol: symOf(t), exchange: t.exchange || "NSE", last: t.price })), 20e3, { budgetMs: 8000 }).catch(() => null)]);
      await syncLivePrices().catch(() => {});
      // Rate-limited: keep the stock and try again by itself in 20 minutes (the timer keeps this user's context).
      const limited = results.filter(r => r.rateLimited || r.retryLater).map(r => targets.find(t => t.company === r.company)).filter(Boolean).map(symOf);
      if (limited.length) setTimeout(() => queueFill(limited).catch(() => {}), 20 * 60e3).unref();
      return reply(res, 200, { results, saved: results.filter(r => r.entry).length, retryInMin: limited.length ? 20 : null });
    }
    if (url.pathname === "/api/valuation/performance" && req.method === "GET") return reply(res, 200, performance(await readJson(U.valuationLogFile, {}), Number(url.searchParams.get("minDays")) || 14));
    if (url.pathname === "/api/compare" && req.method === "GET") { const ref = await readJson(referenceFile, { reference: {} }); return reply(res, 200, { ...compare(await readFundamentals(), ref.reference || {}), referenceAsOf: ref.asOf || null }); }
    if (url.pathname.startsWith("/api/funds")) {
      const op = url.pathname.slice("/api/funds".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) {
          const st = await readJson(U.fundsFile, { funds: [] }); refreshStaleXray(st.funds);
          const held = await syncedMutualFunds().catch(() => []), missing = held.filter(f => !f.fundId);
          const me = currentUser();
          return reply(res, 200, { shared: true, funds: st.funds.map(f => ({ id: f.id, name: f.name, asOf: f.asOf, count: f.holdings.length, updatedAt: f.updatedAt, mine: !f.addedBy || f.addedBy === me.id, canDelete: !f.addedBy || f.addedBy === me.id || me.role === "owner", source: f.source ? { kind: f.source.kind, url: f.source.url, link: f.source.link || null } : null, ageDays: Math.floor((Date.now() - Date.parse(f.updatedAt || 0)) / 864e5) })),
            heldWithout: missing.map(f => ({ name: f.name, isin: f.isin })).slice(0, 40), job: XJ() });
        }
        if (req.method === "GET" && op === "search") return reply(res, 200, { results: searchAmfi(await amfiNav({ wait: true }), url.searchParams.get("q"), 10) });
        if (req.method === "GET" && op === "view") {
          const st = await readJson(U.fundsFile, { funds: [] }), f = st.funds.find(x => x.id === url.searchParams.get("id"));
          if (!f) return reply(res, 404, { message: "Unknown fund." });
          const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView()]);
          const bySym = Object.fromEntries(rows.map(r => [String(r.symbol).toUpperCase(), r])), mine = new Map(view.holdings.map(h => [h.symbol, h.weightPct || 0]));
          const missing = f.holdings.filter(h => !h.symbol).length, fixing = missing > 0 && fixFundSymbols(f.id);
          const holdings = f.holdings.map(h => { const r = h.symbol ? bySym[h.symbol] : null; return { ...h, held: mine.has(h.symbol), pe: r?.pe ?? null, sectorPe: r?.sectorPe ?? r?.sectorPeEst ?? null, sectorPeEst: !r?.sectorPe && !!r?.sectorPeEst, view: r && Number.isFinite(r.ratio) ? r.view : null, verdict: r?.verdict?.label || null, verdictCls: r?.verdict?.cls || null, verdictKey: r?.verdict?.key || null, growth: r?.growthLens ? { verdict: r.growthLens.verdict, key: r.growthLens.key, growth: r.growthLens.growth, implied: r.growthLens.impliedGrowth } : null, roce: r ? (r.profile === "financial" ? r.roe : r.roce) : null, valued: !!(r && Number.isFinite(r.ratio)) }; });
          return reply(res, 200, { fund: { id: f.id, name: f.name, asOf: f.asOf, updatedAt: f.updatedAt }, holdings, summary: fundSummary(f.holdings, bySym, mine), pending: holdings.filter(h => h.symbol && !h.valued).length, missing, matching: !!fixing || fundFixRunning(f.id) });
        }
        // Two funds side by side: how much of the money is in the same stocks, what each adds, and how each overlaps your other funds
        if (req.method === "GET" && op === "compare") {
          const st = await readJson(U.fundsFile, { funds: [] }), fa = st.funds.find(x => x.id === url.searchParams.get("a")), fb = st.funds.find(x => x.id === url.searchParams.get("b"));
          if (!fa || !fb) return reply(res, 404, { message: "Pick two saved funds." });
          if (fa.id === fb.id) return reply(res, 400, { message: "Pick two different funds." });
          const [{ rows }, view, held] = await Promise.all([computeRows(), kiteHoldingsView(), syncedMutualFunds().catch(() => [])]);
          const bySym = Object.fromEntries(rows.map(r => [String(r.symbol).toUpperCase(), r])), mine = new Map(view.holdings.map(h => [h.symbol, h.weightPct || 0]));
          const ov = fundOverlap(fa.holdings, fb.holdings), others = st.funds.filter(f => f.id !== fa.id && f.id !== fb.id);
          const yours = f => { const hs = held.filter(x => x.fundId === f.id); if (!hs.length) return null; const sum = k => hs.reduce((a, x) => a + (Number.isFinite(x[k]) ? x[k] : 0), 0); return { value: Math.round(sum("value")) || null, invested: Math.round(sum("invested")) || null, accounts: hs.length }; };
          const side = f => ({ id: f.id, name: f.name, asOf: f.asOf, updatedAt: f.updatedAt, index: f.source?.kind === "index", approx: !!f.source?.approx, summary: fundSummary(f.holdings, bySym, mine), held: yours(f),
            withOthers: others.map(o => ({ id: o.id, name: o.name, overlapPct: fundOverlap(f.holdings, o.holdings).overlapPct })).sort((x, y) => y.overlapPct - x.overlapPct).slice(0, 6) });
          const dec = x => ({ ...x, pe: x.symbol ? bySym[x.symbol]?.pe ?? null : null, held: !!(x.symbol && mine.has(x.symbol)) });
          return reply(res, 200, { a: side(fa), b: side(fb), overlap: { ...ov, common: ov.common.map(dec), onlyA: ov.onlyA.map(dec), onlyB: ov.onlyB.map(dec) } });
        }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown fund operation." });
        const b = await readBody(req);
        // An NSE index as an X-ray "fund" (for index funds / ETFs): its stocks, weighted by free-float size (capped like the index)
        if (op === "index") {
          const name = String(b.name || "").trim().toUpperCase().slice(0, 60); if (!name) throw new Error("Pick an index.");
          let d = await indexData(name);
          if (!d.cached && d.pending) { const job = idxJobs.get(normIndex(name)); await Promise.race([job?.p, new Promise(r => setTimeout(r, 15000))]); d = await indexData(name); }
          const list = d.cached?.rows || []; if (!list.length) throw new Error(`Could not load the stocks of ${name}${d.error ? ` (${d.error})` : ""}. Try again in a few minutes, or load your index fund's own portfolio file.`);
          const { rows } = await computeRows(), bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r]));
          const w = indexWeights(name, list.map(r => ({ symbol: r.symbol, ffmc: r.ffmc ?? null, weight: r.weight ?? null, marketCap: bySym.get(r.symbol)?.marketCap ?? null })));
          const holdings = list.map((r, i) => ({ name: r.name || r.symbol, isin: /^INE[A-Z0-9]{9}$/.test(r.isin || "") ? r.isin : null, weight: w.weights[i], sector: r.industry || null, symbol: r.symbol, exchange: "NSE" })).filter(h => h.weight > 0).sort((x, y) => y.weight - x.weight);
          const st = await readJson(U.fundsFile, { funds: [] }), prev = st.funds.find(f => f.source?.kind === "index" && f.source.index === name);
          const fund = await saveXrayFund({ id: prev?.id || null, name: `${name} (index)`, asOf: new Date().toISOString().slice(0, 10), holdings, source: { kind: "index", index: name, approx: w.approx, basis: w.basis } });
          return reply(res, 200, { ok: true, id: fund.id, count: holdings.length, basis: w.basis, approx: w.approx });
        }
        if (op === "parse") {
          let tables;
          if (b.data) { const buf = Buffer.from(String(b.data), "base64"); if (buf.length > 15e6) throw new Error("File is larger than 15 MB."); tables = readSheetFile(buf, b.filename || ""); }
          else tables = [{ name: "Pasted table", rows: parseDelimited(b.text || "") }];
          const found = tables.map(t => { const x = extractHoldings(t.rows), info = sheetInfo(t.rows, t.name); return { sheet: t.name, title: info.title, asOf: info.asOf, holdings: x.holdings, note: x.note }; }).filter(t => t.holdings.length >= 3).sort((a, z) => z.holdings.length - a.holdings.length);
          if (!found.length) return reply(res, 400, { message: "No equity holdings table found. Use the AMC's monthly portfolio file (Excel), or copy the holdings table (company name and % of net assets) from Value Research or Moneycontrol and paste it." });
          return reply(res, 200, { tables: found.slice(0, 40) });
        }
        if (op === "auto") { const r = await autoFetchFund({ id: b.id || null, name: String(b.name || "").slice(0, 160), isin: String(b.isin || "").toUpperCase(), link: b.link ? String(b.link).slice(0, 600) : null }); return r.ok ? reply(res, 200, r) : reply(res, 422, { message: `Could not fetch the holdings of ${r.name || "this fund"} automatically.`, tried: r.tried }); }
        if (op === "auto-all") return reply(res, 200, { job: startXrayAll() });
        if (op === "resolve") { const items = (Array.isArray(b.items) ? b.items : []).slice(0, 15).map(i => ({ name: String(i.name || "").slice(0, 120), isin: /^INE[A-Z0-9]{9}$/.test(i.isin || "") ? i.isin : null })); return reply(res, 200, { results: await resolveHoldingSymbols(items, { searchBudget: 6 }) }); }
        if (op === "save") {
          const name = String(b.name || "").trim().slice(0, 80); if (!name) throw new Error("Give the fund a name.");
          const holdings = (Array.isArray(b.holdings) ? b.holdings : []).map(h => ({ name: String(h.name || "").slice(0, 120), isin: /^INE[A-Z0-9]{9}$/.test(h.isin || "") ? h.isin : null, weight: Number(h.weight) || 0, sector: h.sector ? String(h.sector).slice(0, 60) : null, symbol: /^[A-Z0-9&-]{1,20}$/.test(String(h.symbol || "").toUpperCase()) ? String(h.symbol).toUpperCase() : null, exchange: h.exchange === "BSE" ? "BSE" : "NSE" })).filter(h => h.name && h.weight > 0).slice(0, 300);
          if (!holdings.length) throw new Error("No holdings to save.");
          // learn the confirmed mappings, track the stocks, and fetch their fundamentals in the background
          const fund = await saveXrayFund({ id: b.id || null, name, asOf: b.asOf || null, holdings });
          return reply(res, 200, { ok: true, id: fund.id });
        }
        if (op === "delete") {
          const me = currentUser();
          await withXrayLock(async () => {
            const st = await readJson(U.fundsFile, { funds: [] }), f = st.funds.find(x => x.id === b.id); if (!f) return;
            if (f.addedBy && f.addedBy !== me.id && me.role !== "owner") throw new Error("This X-ray is shared with every account on this app: only the account that added it or the owner can delete it.");
            st.funds = st.funds.filter(x => x.id !== b.id); await writeJson(U.fundsFile, st);
          });
          return reply(res, 200, { ok: true });
        }
        return reply(res, 404, { message: "Unknown fund operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/dividend-plan")) {
      const op = url.pathname.slice("/api/dividend-plan".length).replace(/^\//, "");
      try {
        if (req.method === "GET" && !op) return reply(res, 200, await dividendPlanView());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown planner operation." });
        const b = await readBody(req), cur = sanitizePlan(await readJson(U.divPlanFile, {}));
        const curGoal = (await readJson(U.divPlanFile, {})).goal;
        const save = async next => writeJson(U.divPlanFile, { ...sanitizePlan(next), goal: sanitizeGoal(next.goal ?? curGoal) });
        if (!op) { await save({ settings: b.settings || cur.settings, rows: b.rows || cur.rows, goal: b.goal ?? curGoal }); return reply(res, 200, await dividendPlanView()); }
        if (op === "add") {
          const symbol = String(b.symbol || "").trim().toUpperCase(), exchange = b.exchange === "BSE" ? "BSE" : /^\d{6}$/.test(symbol) ? "BSE" : "NSE";
          if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Pick a stock from the suggestions, or type an NSE symbol / BSE code." });
          const shares = Number(b.shares) > 0 ? Number(b.shares) : 0;
          const rows = cur.rows.some(r => r.symbol === symbol) ? cur.rows.map(r => (r.symbol === symbol ? { ...r, shares: shares || r.shares } : r)) : [...cur.rows, { symbol, exchange, shares, dpsOverride: null }];
          await save({ settings: cur.settings, rows });
          if (await ensureInPool(symbol, exchange, b.name || null)) queueFill([symbol]).catch(() => {});
          await Promise.race([fetchDividendsFor([symbol]), new Promise(r => setTimeout(r, 15000))]).catch(() => {});
          return reply(res, 200, await dividendPlanView());
        }
        if (op === "import-holdings") {
          const view = await kiteHoldingsView(); if (!view.holdings.length) return reply(res, 400, { message: "No synced holdings yet: connect a broker or import a CSV under My holdings first." });
          const rows = [...cur.rows];
          for (const h of view.holdings) { const i = rows.findIndex(r => r.symbol === h.symbol); if (i >= 0) rows[i] = { ...rows[i], shares: h.qty }; else rows.push({ symbol: h.symbol, exchange: "NSE", shares: h.qty, dpsOverride: null }); }
          await save({ settings: cur.settings, rows });
          for (const h of view.holdings) await ensureInPool(h.symbol, "NSE", h.company || null, "Added from holdings (dividend planner).");
          fetchDividendsFor(view.holdings.map(h => h.symbol)).catch(() => {});
          return reply(res, 200, { ...(await dividendPlanView()), imported: view.holdings.length });
        }
        if (op === "refresh") { fetchDividendsFor(cur.rows.map(r => r.symbol), true).catch(() => {}); return reply(res, 200, { started: true, count: cur.rows.length }); }
        return reply(res, 404, { message: "Unknown planner operation." });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/decide" && req.method === "GET") { const a = Number(url.searchParams.get("amount")); return reply(res, 200, await decideView({ amount: a > 0 && a < 1e11 ? a : null })); }
    if (url.pathname === "/api/opportunity" && req.method === "GET") return reply(res, 200, await oppPage());
    if (url.pathname.startsWith("/api/opportunity/") && req.method === "POST") {
      const op = url.pathname.slice("/api/opportunity/".length);
      try {
        const b = await readBody(req); let notice = null;
        await withUserLock(async () => {
          const st = await readJson(oppFile(), {});
          if (op === "save") { st.plan = sanitizeOppPlan(b.plan || {}, st.plan || {}); st.cycleStart ||= istDay(); notice = "Opportunity fund saved."; }
          else if (op === "deploy") { const d = sanitizeDeployment(b, istDay()); (st.deployments ||= []).push(d); if (st.deployments.length > 500) st.deployments = st.deployments.slice(-500); notice = `Recorded ₹${d.amount.toLocaleString("en-IN")} into ${d.where}.`; }
          else if (op === "deploy-delete") { st.deployments = (st.deployments || []).filter(d => d.id !== b.id); notice = "Removed."; }
          else if (op === "new-cycle") { st.fired = {}; st.cycleStart = istDay(); notice = "Started a new cycle: the steps count from today."; }
          else throw new Error("Unknown action.");
          await writeJson(oppFile(), st);
        });
        return reply(res, 200, { ...(await oppPage()), notice });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/fire" && req.method === "GET") return reply(res, 200, await firePage());
    if (url.pathname === "/api/fire/save" && req.method === "POST") {
      try { const b = await readBody(req); await withUserLock(async () => { const prev = await readJson(fireFile(), {}); await writeJson(fireFile(), b.reset ? sanitizeFirePlan({}, { age: prev.age, retireAge: prev.retireAge, goals: prev.goals }) : sanitizeFirePlan(b, prev)); }); return reply(res, 200, await firePage()); }
      catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/ui/menu") { // the user's own side-menu arrangement
      if (req.method === "GET") return reply(res, 200, await readJson(userFile("menu.json"), { order: {}, pinned: [], hidden: [] }));
      if (req.method === "POST") { try { const m = sanitizeMenu(await readBody(req)); await withUserLock(() => writeJson(userFile("menu.json"), m)); return reply(res, 200, m); } catch (e) { return reply(res, 400, { message: e.message }); } }
    }
    if (url.pathname === "/api/themes" && req.method === "GET") return reply(res, 200, await themesView());
    if (url.pathname === "/api/themes/save" && req.method === "POST") {
      const b = await readBody(req);
      try {
        await withUserLock(async () => { const prev = await readJson(themePlanFile(), null); await writeJson(themePlanFile(), sanitizeThemePlan(b, prev)); });
        themeTrackAt.delete(currentUser().id); return reply(res, 200, await themesView());
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/themes/presets" && req.method === "GET") { // ready-made themes, symbols checked against the scrip master
      const master = (await scripMaster()).list || [];
      return reply(res, 200, { presets: checkPresets(THEME_PRESETS, master.length > 500 ? master : [], n => trackerResolve(master, n)) });
    }
    if (url.pathname === "/api/themes/paste" && req.method === "POST") { // a pasted list → themes with NSE symbols to confirm
      const { text } = await readBody(req), groups = parseThemePaste(String(text || "").slice(0, 20000));
      if (!groups.length || !groups.some(g => g.items.length)) return reply(res, 400, { message: "Nothing to read: paste your columns (theme names on top) or lines like \"Growth: BSE, MCX\"." });
      const all = groups.flatMap(g => g.items), found = await resolveDipNames(all); let k = 0;
      return reply(res, 200, { themes: groups.map(g => ({ name: g.name, ...themeDefaults(g.name), items: g.items.map(input => { const f = found[k++] || {}; return { input, symbol: f.symbol || null, name: f.name || input, how: f.how || "not found", options: f.options || [] }; }) })) });
    }
    if (url.pathname === "/api/brief" && req.method === "GET") return reply(res, 200, await briefView());
    if (url.pathname === "/api/holdings/review" && req.method === "GET") return reply(res, 200, await holdingsReview());
    if (url.pathname === "/api/orders" && req.method === "GET") { const d = Number(url.searchParams.get("days")); return reply(res, 200, await ordersView({ days: [30, 90, 180, 365].includes(d) ? d : 90 })); }
    if (url.pathname === "/api/orders/track" && req.method === "POST") { // value the order winners you are not tracking yet
      const { symbols } = await readBody(req), list = (Array.isArray(symbols) ? symbols : []).map(x => String(x).toUpperCase()).filter(x => /^[A-Z0-9&-]{1,20}$/.test(x)).slice(0, 60);
      let n = 0; for (const sym of list) if (await ensureInPool(sym, "NSE", null, "Added from Order wins.")) n++;
      if (n) queueFill(list).catch(() => {});
      return reply(res, 200, { added: n });
    }
    if (url.pathname.startsWith("/api/lists")) {
      const op = url.pathname.slice("/api/lists".length).replace(/^\//, "");
      try {
        let st = await readLists();
        if (req.method === "GET" && !op) { await writeJson(U.listsFile, st); return reply(res, 200, { lists: (await withHoldingsList(st)).lists.map(l => ({ ...l, count: l.symbols.length })) }); }
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown lists operation." });
        const b = await readBody(req); let created = null;
        if (b.id === HOLDINGS_LIST_ID && op !== "create") throw new Error("My holdings follows your broker accounts: it changes when you sync or remove holdings on My holdings.");
        if (op === "create" && /^(my )?holdings$/i.test(String(b.name || "").trim())) throw new Error('"My holdings" is already there: it follows your broker accounts. Pick another name.');
        if (op === "create") { const r = createList(st, { name: b.name, symbols: b.symbols }); st = r.store; created = r.list.id; }
        else if (op === "rename") st = renameList(st, b.id, b.name);
        else if (op === "delete") st = deleteList(st, b.id);
        else if (op === "members") { st = setMembers(st, b.id, { add: b.add, remove: b.remove }); if (Array.isArray(b.add) && b.add.length) setTimeout(() => queueFill(b.add).catch(() => {}), 500); }
        else return reply(res, 404, { message: "Unknown lists operation." });
        await writeJson(U.listsFile, st);
        return reply(res, 200, { lists: (await withHoldingsList(st)).lists.map(l => ({ ...l, count: l.symbols.length })), created });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname.startsWith("/api/notify")) { // Telegram phone alerts (per account)
      const op = url.pathname.slice("/api/notify".length).replace(/^\//, "");
      try {
        const cfg = await readJson(U.notifyFile, {}), t = cfg.telegram || {};
        const pub = c => { const x = c.telegram || {}; return { digest: { morning: !!c.digest?.morning, evening: !!c.digest?.evening }, setups: sanitizeSetups({}, c.setups || {}), telegram: { connected: !!(x.token && x.chatId), enabled: !!x.enabled, token: maskToken(x.token), bot: x.bot || null, chat: x.chatLabel || null, scope: x.scope || "all" }, lastSent: c.lastSent || null, lastError: c.lastError || null, lastErrorAt: c.lastErrorAt || null }; };
        if (req.method === "GET" && !op) return reply(res, 200, pub(cfg));
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown notify operation." });
        const b = await readBody(req);
        if (op === "connect") { // token (new or kept) → bot name → chat that last messaged the bot
          const token = String(b.token || "").trim() || t.token; if (!validToken(token)) throw new Error("Paste the bot token from @BotFather (it looks like 123456789:AA…).");
          const bot = await botInfo(token), chat = await findChat(token);
          cfg.telegram = { token, bot: bot.username, chatId: chat.chatId, chatLabel: chat.label, scope: b.scope === "swing" ? "swing" : t.scope || "all", enabled: true };
          await sendTelegram(token, chat.chatId, "✅ <b>Equity Watchlist</b> is connected. Your alerts will arrive here.");
          cfg.lastError = null;
        } else if (op === "settings") { if (!t.token) throw new Error("Connect a bot first."); cfg.telegram = { ...t, enabled: b.enabled !== false, scope: b.scope === "swing" ? "swing" : "all" }; }
        else if (op === "test") { if (!t.token || !t.chatId) throw new Error("Connect a bot first."); await sendTelegram(t.token, t.chatId, "🔔 <b>Test alert</b> from Equity Watchlist. Phone alerts are working."); cfg.lastSent = new Date().toISOString(); cfg.lastError = null; }
        else if (op === "digest") { cfg.digest = { morning: !!b.morning, evening: !!b.evening }; if (b.setups) cfg.setups = sanitizeSetups(b.setups, cfg.setups || {}); }
        else if (op === "digest-test") { await writeJson(U.notifyFile, cfg, { mode: 0o600 }); const html = await sendDigest(b.kind === "evening" ? "evening" : "morning"); return reply(res, 200, { ...pub(cfg), sent: html }); }
        else if (op === "disconnect") delete cfg.telegram;
        else return reply(res, 404, { message: "Unknown notify operation." });
        await writeJson(U.notifyFile, cfg, { mode: 0o600 });
        return reply(res, 200, pub(cfg));
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/digest/preview" && req.method === "GET") { const { html } = await digestData(url.searchParams.get("kind") === "evening" ? "evening" : "morning"); return reply(res, 200, { html }); }
    // Alerts you set yourself
    if (url.pathname.startsWith("/api/rules")) {
      const op = url.pathname.slice("/api/rules".length).replace(/^\//, "");
      try {
        const st = await readJson(rulesFile(), { rules: [] }); st.rules ||= [];
        const out = () => ({ rules: st.rules.map(r => ({ ...r, text: describeRule(r) })), types: Object.fromEntries(Object.entries(RULE_TYPES).map(([k, v]) => [k, { label: v.label, unit: v.unit || null, live: !!v.live, eod: !!v.eod }])) });
        if (req.method === "GET" && !op) return reply(res, 200, out());
        if (req.method !== "POST") return reply(res, 404, { message: "Unknown operation." });
        const b = await readBody(req);
        await withUserLock(async () => {
          const cur = await readJson(rulesFile(), { rules: [] }); st.rules = cur.rules || [];
          if (op === "save") { const prev = b.id ? st.rules.find(r => r.id === b.id) : null; const r = sanitizeRule(b, prev); if (!prev && st.rules.length >= 200) throw new Error("At most 200 alerts."); if (prev && b.active !== false) r.active = true; st.rules = prev ? st.rules.map(x => (x.id === r.id ? r : x)) : [r, ...st.rules]; }
          else if (op === "delete") st.rules = st.rules.filter(r => r.id !== b.id);
          else if (op === "toggle") st.rules = st.rules.map(r => (r.id === b.id ? { ...r, active: !!b.active } : r));
          else throw new Error("Unknown operation.");
          await writeJson(rulesFile(), st);
        });
        await loadRulesIndex().catch(() => {});
        // a new price rule is checked at once against the current price
        if (op === "save") { const r = st.rules[0]; const q = livePriceCache.get(`${r.exchange}:${r.symbol}`); if (q && !b.id) priceBus.emit("quote", `${r.exchange}:${r.symbol}`, { ...q, stale: false }); else if (!q) livePrices([{ symbol: r.symbol, exchange: r.exchange }], 0, { budgetMs: 0 }).catch(() => {}); }
        return reply(res, 200, out());
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/alerts" && req.method === "GET") {
      await runAlerts((await computeRows()).rows);
      const store = await readJson(U.alertsFile, { state: {}, events: [] });
      return reply(res, 200, { events: store.events, unread: store.events.filter(e => !e.read).length });
    }
    if (url.pathname === "/api/alerts/read" && req.method === "POST") {
      const { ids, all } = await readBody(req); const store = await readJson(U.alertsFile, { state: {}, events: [] });
      for (const e of store.events) if (all || (Array.isArray(ids) && ids.includes(e.id))) e.read = true;
      await writeJson(U.alertsFile, store);
      return reply(res, 200, { unread: store.events.filter(e => !e.read).length });
    }
    if (url.pathname === "/api/growth-lens" && req.method === "POST") {
      // Save your own growth assumptions for one stock ({ symbol, growth, years, exitPE, required }); send reset: true to go back to the defaults.
      const b = await readBody(req), sym = String(b.symbol || "").toUpperCase();
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Invalid symbol." });
      const all = await readJson(U.growthOverridesFile, {});
      if (b.reset) delete all[sym];
      else { const o = {}; for (const k of ["growth", "years", "exitPE", "required"]) if (Number.isFinite(Number(b[k])) && b[k] !== null && b[k] !== "") o[k] = Number(b[k]); all[sym] = o; }
      await writeJson(U.growthOverridesFile, all);
      const row = (await computeRows()).rows.find(r => String(r.symbol).toUpperCase() === sym);
      return reply(res, 200, { growthLens: row?.growthLens || null, verdict: row?.verdict || null });
    }
    if (url.pathname === "/api/stock-extras" && req.method === "GET") {
      // Stock card: dividend lens, swing overlay and peer comparison. Screener first (same site as the fundamentals), Yahoo as a
      // fallback; everything is cached so opening a card again costs no requests.
      const symbol = String(url.searchParams.get("symbol") || "").trim().toUpperCase();
      if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Invalid symbol." });
      const errors = {}, stock = (await readWatchlist()).find(st => symOf(st) === symbol) || { marketSymbol: symbol, exchange: "NSE" };
      let sx = (await readJson(screenerExtraFile, {}))[symbol] || {};
      const fresh = (part, ms) => sx[part]?.at && Date.now() - sx[part].at < ms;
      const want = [...(fresh("peers", 7 * 864e5) ? [] : ["peers"]), ...(fresh("swing", 6 * 3600e3) ? [] : ["chart"])];
      const etfCard = isEtf(symbol, stock.company) || (await readFundamentals())[symbol]?.profile === "etf"; // no Screener page for ETFs
      if (!etfCard && (want.length || !sx.div)) {
        try {
          const x = await fetchScreenerExtras(stock, { ids: sx.ids || null, want });
          const patch = { ids: x.ids };
          if (x.extra) { patch.div = { yield: x.extra.dividendYield, annual: x.extra.divAnnual, at: Date.now() }; if (x.extra.website) patch.website = x.extra.website; }
          if (x.peersTable) patch.peers = { table: x.peersTable, at: Date.now() };
          if (x.bars) patch.swing = { t: computeTechnicals(x.bars), at: Date.now(), source: "Screener" };
          await saveScreenerExtra(symbol, patch); sx = { ...sx, ...patch };
        } catch (e) { errors.screener = e.message; }
      }
      // Swing fallback: Yahoo daily prices (often rate-limited when the app has been refreshing prices from Yahoo)
      let technicals = sx.swing?.t || null, techSource = sx.swing?.source || null;
      if (!technicals) {
        try { technicals = computeTechnicals(await fetchBars(symbol, { exchange: stock.exchange })); techSource = "Yahoo"; await saveScreenerExtra(symbol, { swing: { t: technicals, at: Date.now(), source: "Yahoo" } }); }
        catch (e) { errors.technicals = `Price history unavailable from Screener${errors.screener ? ` (${errors.screener})` : ""} and Yahoo (${e.rateLimited ? "rate-limited" : e.message}).`; }
      }
      const { rows } = await computeRows(), row = rows.find(r => String(r.symbol).toUpperCase() === symbol);
      let dividend = row?.dividend || (sx.div?.annual?.length ? dividendsFromAnnual(sx.div.annual, { price: row?.price ?? null, profitCagr3: row?.profitCagr3 ?? null, dividendYield: sx.div.yield }) : null);
      if (!dividend && etfCard) errors.dividend = "ETF: most Indian ETFs reinvest dividends inside the fund, so there is no dividend history to show.";
      else if (!dividend) errors.dividend = sx.div ? "Screener shows no dividend history for this company." : `Dividend data unavailable right now${errors.screener ? ` (${errors.screener})` : ""}.`;
      // Mark which Screener peers you track / hold, with the app's verdict
      const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r]));
      const screenerPeers = sx.peers?.table ? { ...sx.peers.table, at: sx.peers.at, rows: sx.peers.table.rows.map(p => { const r = p.symbol && bySym.get(p.symbol); return { ...p, self: p.symbol === symbol, tracked: !!r, verdict: r?.verdict?.label || null, verdictCls: r?.verdict?.cls || null }; }) } : null;
      return reply(res, 200, { symbol, dividend, technicals: technicals ? { ...technicals, source: techSource } : null, peers: peerCompare(symbol, rows), screenerPeers, errors });
    }
    if (url.pathname === "/api/allocate" && req.method === "POST") {
      const b = await readBody(req);
      try {
        const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView()]);
        const held = Object.fromEntries(view.holdings.map(h => [h.symbol, h.value || 0]));
        const inScope = Array.isArray(b.symbols) ? new Set(b.symbols.map(x => String(x).toUpperCase())) : null;
        const pool = (b.scope === "holdings" ? rows.filter(r => held[String(r.symbol).toUpperCase()] !== undefined) : rows).filter(r => !inScope || inScope.has(String(r.symbol).toUpperCase()));
        const out = allocate({ amount: b.amount, rows: pool, held, maxPerStockPct: Number(b.maxPerStockPct) || 15, maxPerSectorPct: Number(b.maxPerSectorPct) || 30, maxPerStockAmount: Number(b.maxPerStockAmount) > 0 ? Number(b.maxPerStockAmount) : null, tag: ["Value", "Growth", "Dividend"].includes(b.tag) ? b.tag : null, minTicket: 1000 });
        return reply(res, 200, { ...out, portfolioValue: Math.round(view.totals?.value || 0) });
      } catch (e) { return reply(res, 400, { message: e.message }); }
    }
    if (url.pathname === "/api/market/week" && req.method === "GET") return reply(res, 200, await weekView({ period: ["day", "week", "month"].includes(url.searchParams.get("period")) ? url.searchParams.get("period") : "week", universe: ["nifty500", "nifty50", "all", "mine"].includes(url.searchParams.get("universe")) ? url.searchParams.get("universe") : "nifty500" }));
    if (url.pathname === "/api/market" && req.method === "GET") {
      const list = url.searchParams.get("list") || "52high", source = url.searchParams.get("source") === "nse" ? "nse" : "mine";
      if (!MARKET_LISTS[list]) return reply(res, 400, { message: `Unknown list. Use one of: ${Object.keys(MARKET_LISTS).join(", ")}.` });
      if (url.searchParams.get("fresh") === "1") marketCache.delete(`${currentUser().id}:${list}:${source}`);
      const data = await marketList(list, source);
      // Enrich with what the app knows: tracked? held? P/E, sector P/E, valuation verdict.
      const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView()]);
      const bySym = new Map(rows.map(r => [String(r.symbol).toUpperCase(), r])), held = new Map(view.holdings.map(h => [h.symbol, h.qty]));
      return reply(res, 200, { ...data, rows: data.rows.map(x => { const r = bySym.get(x.symbol); return { ...x, name: x.name || r?.company || null, tracked: !!r, held: held.get(x.symbol) ?? null, pe: r?.pe ?? null, sectorPe: r?.sectorPe ?? r?.sectorPeEst ?? null, sectorPeEst: !r?.sectorPe && !!r?.sectorPeEst, view: r && Number.isFinite(r.ratio) ? r.view : null, verdict: r?.verdict?.label || null, verdictCls: r?.verdict?.cls || null }; }) });
    }
    if (url.pathname === "/api/portfolio/focus" && req.method === "GET") {
      const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView()]);
      const bySym = Object.fromEntries(rows.map(r => [String(r.symbol).toUpperCase(), r]));
      const acc = url.searchParams.get("account");
      const hs = view.holdings.map(h => { const a = acc ? h.accounts.find(x => x.userId === acc) : null; if (acc && !a) return null; const price = h.syncPrice ?? h.watchlistPrice; return { symbol: h.symbol, company: h.company, value: a ? (Number.isFinite(price) ? price * a.qty : 0) : h.value, stance: h.stance, thesis: h.thesis }; }).filter(Boolean);
      const tot = hs.reduce((x, h) => x + (h.value || 0), 0); hs.forEach(h => { h.weightPct = tot > 0 ? h.value / tot * 100 : null; });
      return reply(res, 200, rankFocus({ holdings: hs, rowsBySym: bySym, candidates: rows, n: Number(url.searchParams.get("n")) || 30 }));
    }
    if (url.pathname === "/api/portfolio/health" && req.method === "GET") {
      const [{ rows }, view] = await Promise.all([computeRows(), kiteHoldingsView()]);
      const bySym = Object.fromEntries(rows.map(r => [String(r.symbol).toUpperCase(), r]));
      return reply(res, 200, portfolioHealth(view.holdings, bySym));
    }
    if (url.pathname === "/api/search" && req.method === "GET") {
      // Search-as-you-type: tracked stocks (with their numbers) first, then the offline list of listed companies
      // (always works), then Yahoo's online search only when the offline list has little to offer.
      const q = String(url.searchParams.get("q") || "").trim().slice(0, 40);
      if (q.length < 1) return reply(res, 200, { results: [] });
      const [{ rows }, lists, master] = await Promise.all([computeRows(), readLists(), scripMaster()]);
      const local = searchMaster(master.list, q, 10).map(x => ({ symbol: `${x.symbol}.${x.exchange === "BSE" ? "BO" : "NS"}`, longname: x.name, quoteType: "EQUITY" }));
      let online = [], note = null;
      if (q.length >= 3 && local.length < 3) { const r = await yahooSearch(q); online = r.quotes; if (r.error && !local.length) note = `${r.error} Type the exact NSE symbol (e.g. IOC) and press Enter.`; }
      const results = mergeSuggestions(q, rows, [...local, ...online], lists.lists);
      return reply(res, 200, { results, note: results.length ? null : note, source: master.source });
    }
    if (url.pathname === "/api/quote-preview" && req.method === "GET") {
      // Quick price / P/E / sector P/E for a suggestion that is not tracked yet (best effort; nothing is saved).
      const symbol = String(url.searchParams.get("symbol") || "").trim().toUpperCase(), ex = url.searchParams.get("exchange") === "BSE" ? "BSE" : "NSE";
      if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) return reply(res, 400, { message: "Invalid symbol." });
      const out = { symbol, exchange: ex };
      try { const qt = await yahooQuote(symbol, ex); Object.assign(out, { price: qt.price, low: qt.low, high: qt.high }); } catch (e) { out.priceError = e.message; }
      if (ex === "NSE" && !nseCooldown()) { try { const n = await fetchNseQuote(symbol); Object.assign(out, { pe: n.pe, sectorPe: n.sectorPe, sector: n.sector, price: out.price ?? n.price }); } catch { /* optional */ } }
      return reply(res, 200, out);
    }
    if ((url.pathname === "/api/holdings/remove" || url.pathname === "/api/holdings/unhide") && req.method === "POST") {
      // Remove one broker account's (or every account's) stock holdings from this app. Imported CSV accounts are deleted;
      // synced ones are hidden (kept out of every screen even after a re-sync) until Show again. Nothing changes at a broker.
      const b = await readBody(req), store = await readJson(U.kiteHoldingsFile, { accounts: {} }); store.accounts ||= {};
      const hid = new Set(store.hiddenEq || []); let notice;
      if (url.pathname.endsWith("/unhide")) {
        const id = String(b.account || "");
        if (b.all) hid.clear(); else if (!hid.delete(id)) return reply(res, 404, { message: "That account is not removed." });
        notice = b.all ? "Removed accounts are shown again." : `${store.accounts[id]?.label || id} is shown again.`;
      } else {
        const ids = b.all ? Object.keys(store.accounts).filter(id => !hid.has(id) && (store.accounts[id].holdings || []).length) : [String(b.account || "")];
        if (!ids.length) return reply(res, 400, { message: "Nothing to remove." });
        let deleted = 0, hidden = 0, n = 0;
        for (const id of ids) {
          const a = store.accounts[id]; if (!a) return reply(res, 404, { message: "Unknown account." });
          if (hid.has(id)) continue;
          n += (a.holdings || []).length;
          if (isImportedAcct(a) && !(a.mf || []).length && !(a.us || []).length) { delete store.accounts[id]; deleted++; } else { hid.add(id); hidden++; }
        }
        notice = `Removed ${n} holding${n === 1 ? "" : "s"}${deleted ? ` · ${deleted} imported account${deleted === 1 ? "" : "s"} deleted` : ""}${hidden ? ` · ${hidden} synced account${hidden === 1 ? "" : "s"} hidden until you press Show again` : ""}.`;
      }
      store.hiddenEq = [...hid].filter(id => store.accounts[id]);
      if (!store.hiddenEq.length) delete store.hiddenEq;
      await writeJson(U.kiteHoldingsFile, store);
      return reply(res, 200, { ...(await kiteHoldingsView()), notice });
    }
    if (url.pathname === "/api/holdings/import" && req.method === "POST") {
      // Brokers with no public holdings API (INDmoney, or any app that exports a statement): paste/upload a CSV with
      // symbol, quantity and average price columns. Stored as one account per label, read-only like the others.
      const { csv, label, broker } = await readBody(req);
      const text = String(csv || "");
      if (text.length < 5 || text.length > 500000) return reply(res, 400, { message: "Paste the CSV text (a header row plus one row per holding)." });
      const rows = parseCsvLoose(text);
      if (rows.length < 2) return reply(res, 400, { message: "The CSV needs a header row and at least one holding." });
      const head = rows[0].map(h => h.toLowerCase().replace(/[^a-z]/g, ""));
      const col = names => head.findIndex(h => names.includes(h));
      const ci = { sym: col(["symbol", "ticker", "scrip", "scripname", "stocksymbol", "tradingsymbol", "instrument"]), qty: col(["qty", "quantity", "shares", "units", "netqty"]), avg: col(["avgprice", "averageprice", "avgcost", "averagecost", "avgbuyprice", "buyprice", "avgcostprice", "costprice"]), last: col(["ltp", "lastprice", "price", "currentprice", "cmp"]) };
      if (ci.sym < 0 || ci.qty < 0) return reply(res, 400, { message: `Could not find the symbol and quantity columns. Found: ${rows[0].join(", ")}. Expected something like: symbol, quantity, average price.` });
      const holdings = [], skipped = [];
      for (const r of rows.slice(1)) {
        const symbol = cleanSymbol(r[ci.sym]);
        if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) { skipped.push(String(r[ci.sym] || "(blank)")); continue; }
        const h = makeHolding({ symbol, qty: String(r[ci.qty]).replace(/,/g, ""), avg: ci.avg >= 0 ? String(r[ci.avg]).replace(/[₹,]/g, "") : null, last: ci.last >= 0 ? String(r[ci.last]).replace(/[₹,]/g, "") : null });
        if (h.qty > 0) holdings.push(h); else skipped.push(symbol);
      }
      if (!holdings.length) return reply(res, 400, { message: `No usable rows. Symbols must be NSE symbols (e.g. TCS, not company names). Skipped: ${skipped.slice(0, 5).join(", ")}` });
      const b = ["indmoney", "other"].includes(broker) ? broker : "indmoney";
      const name = String(label || "").trim().slice(0, 60) || (b === "indmoney" ? "INDmoney - Demat" : "Imported holdings");
      const store = await readJson(U.kiteHoldingsFile, { accounts: {} }); store.accounts ||= {};
      store.accounts[`${b}:${name}`] = { broker: b, via: "csv", clientId: name, label: name, name: null, syncedAt: new Date().toISOString(), priceNote: "Imported from CSV: valued at the latest watchlist price.", holdings };
      await writeJson(U.kiteHoldingsFile, store);
      return reply(res, 200, { ok: true, imported: holdings.length, skipped });
    }
    if (url.pathname === "/api/holdings/add-to-watchlist" && req.method === "POST") {
      // Adds every held stock that is not on the watchlist yet (or just the symbols given), then fetches fundamentals for them in
      // the background job so each gets a valuation. Existing rows are left untouched.
      const { symbols, list: listId } = await readBody(req);
      const view = await kiteHoldingsView();
      const want = new Set((Array.isArray(symbols) && symbols.length ? symbols : view.holdings.map(h => h.symbol)).map(s => String(s).toUpperCase()));
      const list = await readWatchlist(), have = new Set(list.map(symOf));
      let nextId = Math.max(0, ...list.map(s => s.id)) + 1;
      const added = [];
      for (const h of view.holdings) {
        if (!want.has(h.symbol) || have.has(h.symbol)) continue;
        const accounts = [...new Set(h.accounts.map(a => a.label))];
        added.push({ id: nextId++, company: h.company || h.symbol, ticker: h.symbol, marketSymbol: h.symbol, bucket: "Imported", action: "Watch", valuation: "Fair", price: Number.isFinite(h.syncPrice) ? h.syncPrice : null, low: null, high: null, kpi: "", note: "Added from broker holdings.", updated: "Needs refresh", accounts });
      }
      if (added.length) await persistWatchlist([...list, ...added], list);
      await addToList(listId, [...want].filter(x => have.has(x) || added.some(a => a.marketSymbol === x)));
      let started = false;
      if (!job.running) {
        const targets = (await readWatchlist()).filter(s => want.has(symOf(s)));
        if (targets.length) { runJob(targets, false, "auto").catch(e => { job.running = false; job.note = `Job crashed: ${e.message}`; }); started = true; }
      }
      return reply(res, 200, { ok: true, added: added.length, alreadyThere: [...want].filter(s => have.has(s)).length, started, jobRunning: job.running });
    }
    if (url.pathname === "/api/stocks/add" && req.method === "POST") {
      const { company, symbol, accounts, bucket, action, note, list, exchange } = await readBody(req);
      const sym = String(symbol || "").trim().toUpperCase(), name = String(company || "").trim() || sym;
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Need an NSE symbol or BSE scrip code (letters, digits, & or -), for example INDIGO or 544252." });
      const stocks = await readWatchlist();
      if (stocks.some(s => symOf(s) === sym)) { await addToList(list, [sym]); return reply(res, 409, { message: `${sym} is already tracked; it was added to the selected watchlist.` }); }
      const stock = { id: Math.max(0, ...stocks.map(s => s.id)) + 1, company: name, ticker: sym, marketSymbol: sym, bucket: ["Core", "Growth", "Turnaround", "Speculative", "Imported"].includes(bucket) ? bucket : "Growth", action: ["Watch", "Buy on dips"].includes(action) ? action : "Buy on dips", valuation: "Fair", price: null, low: null, high: null, kpi: "Core business KPIs and operating metrics.", note: String(note || "Added manually.").slice(0, 200), exchange: exchange === "BSE" ? "BSE" : "NSE", updated: "Needs refresh", accounts: Array.isArray(accounts) ? accounts.map(String) : [] };
      await persistWatchlist([...stocks, stock], stocks);
      await addToList(list, [sym]);
      return reply(res, 200, { ok: true, stock });
    }
    if (url.pathname === "/api/stocks/symbol" && req.method === "POST") {
      // Fix a wrong ticker mapping (e.g. Apollo -> APOLLO instead of APOLLOHOSP). Clears price data so the next refresh repopulates it.
      const { id, symbol } = await readBody(req);
      const sym = String(symbol || "").trim().toUpperCase();
      if (!/^[A-Z0-9&-]{1,20}$/.test(sym)) return reply(res, 400, { message: "Invalid NSE symbol." });
      const stocks = await readWatchlist(), prev = stocks.map(s => ({ ...s }));
      const stock = stocks.find(s => s.id === id);
      if (!stock) return reply(res, 404, { message: "Stock not found." });
      if (stocks.some(s => s.id !== id && symOf(s) === sym)) return reply(res, 409, { message: `${sym} is already used by another watchlist row.` });
      Object.assign(stock, { marketSymbol: sym, ticker: sym, price: null, low: null, high: null, updated: "Needs refresh", feedStatus: "Ticker changed - refresh sources" });
      await persistWatchlist(stocks, prev);
      return reply(res, 200, { ok: true, stock });
    }
    if (url.pathname === "/api/plan" && req.method === "GET") {
      const store = await readJson(U.positionsFile, { settings: DEFAULT_SETTINGS, positions: {} });
      const settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) };
      const { stocks, fundamentals, rows: vrows } = await computeRows();
      const bySym = new Map(stocks.map(s => [symOf(s), s])), vBySym = new Map(vrows.map(r => [r.symbol?.toUpperCase(), r]));
      const rows = Object.entries(store.positions || {}).filter(([sym]) => bySym.has(sym)).map(([sym, pos]) => ({ company: bySym.get(sym).company, id: bySym.get(sym).id, ...positionRow(sym, pos, bySym.get(sym).price, vBySym.get(sym), settings) }));
      const sectorOf = sym => fundamentals[sym]?.sector || null;
      const totalInvested = rows.reduce((a, r) => a + r.invested, 0), totalMax = rows.reduce((a, r) => a + r.maxAmount, 0);
      const stressRows = stress(rows).map(x => ({ ...x, shortfall: Math.max(0, x.cash - settings.cashReserve) }));
      return reply(res, 200, { settings, ladders: LADDERS, rows, exposure: exposure(rows, sectorOf), stress: stressRows, totals: { invested: totalInvested, maxPlanned: totalMax, remaining: Math.max(0, totalMax - totalInvested), due: rows.filter(r => /^(ADD|START)/.test(r.action)).length } });
    }
    if (url.pathname.startsWith("/api/plan/") && req.method === "POST") {
      const body = await readBody(req), op = url.pathname.slice("/api/plan/".length);
      const store = await readJson(U.positionsFile, { settings: DEFAULT_SETTINGS, positions: {} });
      store.settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) }; store.positions ||= {};
      if (op === "settings") {
        const t = Number(body.trancheSize ?? store.settings.trancheSize), c = Number(body.cashReserve ?? store.settings.cashReserve);
        if (!(t > 0) || !(c >= 0)) return reply(res, 400, { message: "trancheSize must be > 0 and cashReserve >= 0." });
        store.settings = { trancheSize: Math.round(t), cashReserve: Math.round(c) };
      } else {
        const sym = String(body.symbol || "").trim().toUpperCase();
        if (!(await readWatchlist()).some(s => symOf(s) === sym)) return reply(res, 404, { message: `${sym || "(none)"} is not in the watchlist. Add it first.` });
        if (op === "position") {
          if (body.ladder !== undefined && !LADDERS[body.ladder]) return reply(res, 400, { message: `ladder must be one of ${Object.keys(LADDERS).join(", ")}` });
          const cur = store.positions[sym] || { ladder: "standard", buys: [] };
          store.positions[sym] = { ...cur, ladder: body.ladder || cur.ladder };
        } else if (op === "buy") {
          let buy; try { buy = sanitizeBuy(body); } catch (error) { return reply(res, 400, { message: error.message }); }
          const cur = store.positions[sym] || { ladder: "standard", buys: [] };
          store.positions[sym] = { ...cur, buys: [...cur.buys, buy] };
        } else if (op === "undo") { if (store.positions[sym]) store.positions[sym].buys = store.positions[sym].buys.slice(0, -1); }
        else if (op === "remove") delete store.positions[sym];
        else return reply(res, 404, { message: "Unknown plan operation." });
      }
      await writeJson(U.positionsFile, store);
      return reply(res, 200, { ok: true });
    }
    if (url.pathname === "/api/fundamentals" && req.method === "GET") return reply(res, 200, { fields: FIELDS, fundamentals: await readFundamentals() });
    if (url.pathname === "/api/fundamentals" && req.method === "POST") {
      // Accepts { entries: [...] } or { csv: "symbol,price,pe,..." }. Upserts by symbol; fields you omit are kept.
      const body = await readBody(req);
      let entries;
      try { entries = typeof body.csv === "string" ? parseCsv(body.csv) : body.entries; if (!Array.isArray(entries) || !entries.length) throw new Error("Provide entries[] or csv."); entries = entries.map(sanitizeEntry); }
      catch (error) { return reply(res, 400, { message: error.message }); }
      const map = await readFundamentals();
      for (const e of entries) map[e.symbol] = { ...(map[e.symbol] || {}), ...e, asOf: e.asOf || istDay(), source: e.source || map[e.symbol]?.source || "Manual entry" };
      await writeFundamentals(map);
      return reply(res, 200, { ok: true, count: entries.length, total: Object.keys(map).length });
    }
    if (url.pathname === "/api/advise" && req.method === "POST") {
      const { id, lens = "balanced" } = await readBody(req);
      if (!Object.hasOwn(ADVISOR_LENSES, lens)) return reply(res, 400, { message: "lens must be balanced, value, growth, or momentum." });
      const stock = (await readWatchlist()).find(s => s.id === id);
      if (!stock) return reply(res, 404, { message: "Stock not found." });
      try { console.log(`[advisor] ${stock.company}: requesting ${lens} reassessment (${ADVISOR_MODEL})`); const suggestion = await callAdvisor(stock, lens, (await readFundamentals())[(stock.marketSymbol || stock.ticker || "").toUpperCase()]); console.log(`[advisor] ${stock.company}: ${suggestion.style || "no style"} / ${suggestion.valuation} / ${suggestion.longTermStory?.verdict || "no verdict"}`); return reply(res, 200, { id, suggestion }); }
      catch (error) { console.error(`[advisor] ${stock.company}: ${error.message}`); return reply(res, 502, { message: error.message }); }
    }
    if (url.pathname === "/api/advise/bulk" && req.method === "POST") {
      const { ids, lens = "balanced" } = await readBody(req);
      if (!Object.hasOwn(ADVISOR_LENSES, lens)) return reply(res, 400, { message: "lens must be balanced, value, growth, or momentum." });
      const stocks = await readWatchlist();
      const targets = Array.isArray(ids) && ids.length ? stocks.filter(s => ids.includes(s.id)) : [];
      const fundamentalsMap = await readFundamentals();
      if (!targets.length) return reply(res, 400, { message: "No matching stocks." });
      console.log(`[advisor] Bulk ${lens} run starting for ${targets.length} stocks (${ADVISOR_MODEL}).`);
      const results = await mapLimit(targets, 2, async stock => {
        try { return { id: stock.id, company: stock.company, suggestion: await callAdvisor(stock, lens, fundamentalsMap[(stock.marketSymbol || stock.ticker || "").toUpperCase()]) }; }
        catch (error) { console.error(`[advisor] ${stock.company}: ${error.message}`); return { id: stock.id, company: stock.company, error: error.message }; }
      });
      console.log(`[advisor] Bulk run finished: ${results.filter(r => r.suggestion).length}/${targets.length} succeeded.`);
      return reply(res, 200, { results });
    }
    if (url.pathname === "/api/advise/apply" && req.method === "POST") {
      const { updates } = await readBody(req);
      if (!Array.isArray(updates) || !updates.length) return reply(res, 400, { message: "updates must be a non-empty array" });
      const stocks = await readWatchlist();
      const previous = stocks.map(s => ({ ...s }));
      const byId = new Map(stocks.map(s => [s.id, s]));
      const reviewedAt = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
      for (const u of updates) {
        const stock = byId.get(u.id);
        if (!stock) continue;
        if (u.action) stock.action = u.action;
        if (u.valuation) stock.valuation = u.valuation;
        if (u.style) stock.style = u.style;
        if (u.longTermStory) stock.longTermStory = { verdict: u.longTermStory.verdict, reasoning: u.longTermStory.reasoning, assessedAt: new Date().toISOString() };
        if (u.keyRisk) stock.keyRisk = u.keyRisk;
        stock.advisorReviewed = reviewedAt;
      }
      await persistWatchlist(stocks, previous);
      console.log(`[advisor] Applied ${updates.length} reviewed suggestion(s) to the watchlist.`);
      return reply(res, 200, { ok: true, count: updates.length, stocks });
    }
    let filePath = url.pathname === "/" ? path.join(root, "public", "index.html") : path.join(root, "public", url.pathname);
    filePath = path.normalize(filePath);
    if (!filePath.startsWith(path.join(root, "public"))) return reply(res, 403, "Forbidden", "text/plain");
    try { return await sendStatic(req, res, filePath, types[path.extname(filePath)] || "application/octet-stream"); } catch (e) { if (e.code === "ENOENT" || e.code === "EISDIR") return reply(res, 404, { message: "Not found" }); throw e; }
  } catch (error) { return reply(res, 500, { message: error.message }); }
}

// ---- Front door: sign-in, accounts, and the per-user context every other route runs in ----
const HOST = process.env.HOST || "127.0.0.1";
const TRUST_PROXY = process.env.TRUST_PROXY === "1"; // set when an AWS load balancer / Caddy / nginx terminates HTTPS in front
const isHttps = req => process.env.COOKIE_SECURE === "1" || (TRUST_PROXY && String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https");
// City / country from the CDN or load balancer in front, when it adds them (CloudFront viewer headers, Cloudflare).
const placeOf = req => {
  if (!TRUST_PROXY) return null;
  const h = req.headers, city = h["cloudfront-viewer-city"] || h["cf-ipcity"] || null, region = h["cloudfront-viewer-country-region-name"] || h["cf-region"] || null, country = h["cloudfront-viewer-country-name"] || h["cloudfront-viewer-country"] || h["cf-ipcountry"] || null;
  const s = [city, region, country].filter(Boolean).map(x => { try { return decodeURIComponent(String(x)); } catch { return String(x); } }).join(", ");
  return s ? s.slice(0, 80) : null;
};
const clientAddr = req => (TRUST_PROXY && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "?";
// The install manifest, service worker and icons must load without a session (browsers fetch them without cookies).
const PUBLIC_FILES = new Set(["/login", "/login.html", "/login.js", "/favicon.ico", "/manifest.webmanifest", "/sw.js", "/icons/icon.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png"]);
const OWNER_ONLY = [
  // Shared market data every account reads: only the owner may overwrite it by hand.
  { method: "POST", test: p => p === "/api/fundamentals" },
  // The AI advisor spends the owner's Anthropic key; open it to everyone with ALLOW_MEMBER_ADVISOR=1.
  { method: "POST", test: p => p.startsWith("/api/advise") && process.env.ALLOW_MEMBER_ADVISOR !== "1" }
];
const LEGACY_FILES = ["swing.json", "us-list.json", "us-growth.json", "meta.json", "networth.json", "tradebook.json", "watchlist.json", "history.json", "positions.json", "valuation-log.json", "custom-list.json", "theses.json", "kite-holdings.json", "lists.json", "dividend-plan.json", "growth-overrides.json", "funds.json", "alerts.json", "kite-slots.json", "kite-session.json", "kite-oauth.json", "broker-sessions.json", "broker-credentials.json", "broker-mcp.json"];
// Before accounts existed everything sat directly in data/. The owner inherits it; files already in the owner's folder win.
async function migrateLegacyData(owner) {
  const dest = userDir(owner); let moved = [];
  await fs.mkdir(dest, { recursive: true, mode: 0o700 });
  const names = [...LEGACY_FILES, ...(await fs.readdir(DATA_DIR).catch(() => [])).filter(n => /^kite-(session|oauth)-[\w-]+\.json$/.test(n))];
  for (const name of new Set(names)) {
    const from = path.join(DATA_DIR, name), to = path.join(dest, name);
    try { await fs.access(from); } catch { continue; }
    try { await fs.access(to); continue; } catch { /* not there yet: move it */ }
    await fs.rename(from, to); moved.push(name);
  }
  if (moved.length) console.log(`[auth] Moved ${moved.length} existing data file(s) into the owner's private folder.`);
  return moved;
}
// Content Security Policy: scripts only from this app (plus the one small inline theme script in the page head, by its
// hash), no plugins, no framing, data only to this server. A script injected into a page could not run or send data out.
const INLINE_SCRIPT_HASHES = (() => {
  const out = new Set();
  for (const f of ["index.html", "login.html"]) {
    try { const html = fsNode.readFileSync(path.join(root, "public", f), "utf8"); for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) out.add(`'sha256-${nodeCrypto.createHash("sha256").update(js).digest("base64")}'`); } catch { /* missing page */ }
  }
  return [...out];
})();
const CSP = ["default-src 'self'", `script-src 'self' ${INLINE_SCRIPT_HASHES.join(" ")}`.trim(), "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join("; ");
function secHeaders(res, secure) {
  res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("X-Frame-Options", "DENY"); res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Content-Security-Policy", CSP); res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()"); res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  if (secure) res.setHeader("Strict-Transport-Security", "max-age=15552000");
}
const sameSite = req => {
  if (req.headers["sec-fetch-site"] === "cross-site") return false;
  const o = req.headers.origin; if (!o) return true;
  try { const h = new URL(o).host; return h === req.headers.host || o === PUBLIC_URL || h === `localhost:${port}` || h === `127.0.0.1:${port}`; } catch { return false; }
};
// ---- single sign-on settings (secrets sealed in data/auth/signup.json) and the sign-ins in flight ----
const SSO_IDS = Object.keys(sso.PROVIDERS), ssoPending = new Map();
// The app's own address for links that leave it (invites, provider redirects): PUBLIC_URL, else the address in use
const baseOf = req => process.env.PUBLIC_URL ? PUBLIC_URL : `${isHttps(req) ? "https" : "http"}://${String(req.headers.host || "").replace(/[^\w.:[\]-]/g, "") || `localhost:${port}`}`;
const ssoRedirect = (id, req) => `${baseOf(req)}/api/auth/sso/${id}/callback`;
function ssoConfig(id) {
  const c = auth.signupSettings().sso?.[id]; if (!c?.on || !c.clientId) return null;
  const open = v => { try { return v ? openText(v) : ""; } catch { return ""; } };
  return { ...c, clientSecret: open(c.secretSealed), privateKey: open(c.keySealed) };
}
const ssoEnabled = () => SSO_IDS.filter(id => ssoConfig(id)).map(id => ({ id, label: sso.providerLabel(id, ssoConfig(id)) }));
function ssoSettingsPublic(req) {
  const all = auth.signupSettings().sso || {};
  return Object.fromEntries(SSO_IDS.map(id => { const c = all[id] || {}; return [id, { on: !!c.on, clientId: c.clientId || "", hasSecret: !!c.secretSealed, hasKey: !!c.keySealed, tenant: c.tenant || "", issuer: c.issuer || "", name: c.name || "", teamId: c.teamId || "", keyId: c.keyId || "", redirectUri: ssoRedirect(id, req), console: sso.PROVIDERS[id].console, label: sso.providerLabel(id, c) }]; }));
}
async function saveSsoProvider(b) {
  const id = String(b.id || ""); if (!SSO_IDS.includes(id)) throw Object.assign(new Error("Unknown provider."), { status: 400 });
  const all = { ...(auth.signupSettings().sso || {}) }, c = { ...(all[id] || {}) }, t = (v, n = 300) => String(v ?? "").trim().slice(0, n);
  if (b.clientId !== undefined) c.clientId = t(b.clientId);
  if (b.clientSecret) c.secretSealed = sealText(t(b.clientSecret, 2000));
  if (b.privateKey) { const k = String(b.privateKey).trim(); try { nodeCrypto.createPrivateKey(k); } catch { throw Object.assign(new Error("That is not a valid .p8 private key (paste the whole file, BEGIN/END lines included)."), { status: 400 }); } c.keySealed = sealText(k); }
  for (const k of ["tenant", "name", "teamId", "keyId"]) if (b[k] !== undefined) c[k] = t(b[k], 80);
  if (b.issuer !== undefined) { const iss = t(b.issuer).replace(/\/+$/, ""); if (iss && !/^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(iss)) throw Object.assign(new Error("Issuer: the provider's https address, e.g. https://auth.example.com/realms/home"), { status: 400 }); c.issuer = iss; }
  if (b.on !== undefined) c.on = !!b.on;
  if (b.clear) { delete all[id]; await auth.saveSignupSettings({ sso: all }); return { ok: true }; }
  if (c.on) {
    if (!c.clientId) throw Object.assign(new Error("Enter the client ID first."), { status: 400 });
    if (id === "apple" && !(c.teamId && c.keyId && c.keySealed)) throw Object.assign(new Error("Apple needs the Team ID, Key ID and the .p8 key."), { status: 400 });
    if (id === "oidc" && !c.issuer) throw Object.assign(new Error("Enter the issuer address."), { status: 400 });
    if ((id === "google" || id === "microsoft" || id === "oidc") && !c.secretSealed) throw Object.assign(new Error("Enter the client secret."), { status: 400 });
  }
  all[id] = c; await auth.saveSignupSettings({ sso: all });
  // check the provider answers (it is fine to save while offline: the sign-in button says so if it can't reach it)
  let reach = null; if (c.on) { try { sso.clearSsoCache(); await sso.discover(id, c); reach = { ok: true }; } catch (e) { reach = { ok: false, message: e.message }; } }
  return { ok: true, reach };
}
async function readForm(req) { let text = ""; for await (const chunk of req) { text += chunk; if (text.length > 64 * 1024) throw Object.assign(new Error("Request is too large."), { status: 413 }); } return Object.fromEntries(new URLSearchParams(text)); }
async function serveFile(res, name, req) { return sendStatic(req, res, path.join(root, "public", name), types[path.extname(name)]); }
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://app.local"), p = url.pathname, secure = isHttps(req), meta = { addr: clientAddr(req), ua: req.headers["user-agent"], place: placeOf(req) };
  res.acceptsGzip = /gzip/.test(String(req.headers["accept-encoding"] || ""));
  secHeaders(res, secure);
  if (req.method !== "GET" && req.method !== "HEAD" && !sameSite(req) && !/^\/api\/auth\/sso\/[a-z]+\/callback$/.test(p)) return reply(res, 403, { message: "Blocked: requests that change data must come from this app's own page." });
  try {
    const signIn = async ({ user, token }) => { res.setHeader("Set-Cookie", auth.cookie(token, { secure })); return reply(res, 200, { user: publicUser(user) }); };
    const fail = e => reply(res, e.status || 500, { message: e.message, ...(e.needCode ? { needCode: true } : {}) });
    // Load-balancer / uptime check: public, reveals nothing.
    if (p === "/healthz") { const db = await pingStorage(); return reply(res, db ? 200 : 503, { ok: db }); }
    if (p === "/api/auth/state" && req.method === "GET") return reply(res, 200, { needsSetup: auth.needsSetup(), user: publicUser(auth.userFor(req.headers.cookie)), signup: auth.signupState(url.searchParams.get("invite")), providers: ssoEnabled() });
    if (p === "/api/auth/signup" && req.method === "POST") {
      try { const r = await auth.signUp(await readBody(req), meta); console.log(`[auth] Account "${r.user.username}" signed up${r.pending ? " (waiting for approval)" : ""}.`); if (r.pending) return reply(res, 200, { pending: true }); return signIn(r); } catch (e) { return fail(e); }
    }
    if (p === "/api/auth/sso/code" && req.method === "POST") { try { const b = await readBody(req); return signIn(await auth.ssoSecondStep(b.ticket, b.code, meta)); } catch (e) { return fail(e); } }
    const ssoM = p.match(/^\/api\/auth\/sso\/([a-z]+)\/(start|callback)$/);
    if (ssoM && SSO_IDS.includes(ssoM[1])) {
      const [, id, step] = ssoM, cfg = ssoConfig(id), back = (to) => { res.writeHead(302, { Location: to, "Cache-Control": "no-store" }); return res.end(); };
      if (step === "start" && req.method === "GET") {
        const mode = ["signin", "signup", "link"].includes(url.searchParams.get("mode")) ? url.searchParams.get("mode") : "signin", invite = url.searchParams.get("invite") || null;
        const err = m => back(mode === "link" ? `/?sso_error=${encodeURIComponent(m)}` : `/login?sso_error=${encodeURIComponent(m)}${invite ? `&invite=${encodeURIComponent(invite)}` : ""}`);
        if (!cfg) return err(`${sso.providerLabel(id)} sign-in is not set up on this app.`);
        const linkUid = mode === "link" ? auth.userFor(req.headers.cookie)?.id : null; if (mode === "link" && !linkUid) return back("/login");
        try {
          const st = await sso.start(id, cfg, { redirectUri: ssoRedirect(id, req) });
          for (const [k, v] of ssoPending) if (Date.now() - v.at > 10 * 60e3) ssoPending.delete(k);
          if (ssoPending.size > 500) ssoPending.delete(ssoPending.keys().next().value);
          ssoPending.set(st.state, { ...st.pending, mode, invite, linkUid });
          return back(st.url);
        } catch (e) { return err(`Could not reach ${sso.providerLabel(id, cfg)}: ${e.message}`); }
      }
      if (step === "callback" && (req.method === "GET" || req.method === "POST")) {
        const params = req.method === "POST" ? await readForm(req).catch(() => ({})) : Object.fromEntries(url.searchParams), pend = ssoPending.get(params.state); ssoPending.delete(params.state);
        const err = m => back(pend?.mode === "link" ? `/?sso_error=${encodeURIComponent(m)}` : `/login?sso_error=${encodeURIComponent(m)}${pend?.invite ? `&invite=${encodeURIComponent(pend.invite)}` : ""}`);
        if (!cfg) return err("This sign-in method was switched off.");
        try {
          const ident = await sso.finish(id, cfg, params, pend);
          const r = await auth.ssoSignIn({ ...ident, label: sso.providerLabel(id, cfg) }, { mode: pend.mode, invite: pend.invite, linkUid: pend.linkUid }, meta);
          if (r.linked) return back(`/?sso=linked&provider=${id}`);
          if (r.pending) return back("/login?pending=1");
          if (r.ticket) return back(`/login?ticket=${encodeURIComponent(r.ticket)}&via=${encodeURIComponent(sso.providerLabel(id, cfg))}`);
          console.log(`[auth] "${r.user.username}" ${r.created ? "signed up" : "signed in"} with ${sso.providerLabel(id, cfg)}.`);
          res.setHeader("Set-Cookie", auth.cookie(r.token, { secure })); return back("/");
        } catch (e) { return err(e.message); }
      }
    }
    if (p === "/api/auth/setup" && req.method === "POST") {
      try { const out = await auth.setup(await readBody(req), meta); await migrateLegacyData(out.user); console.log(`[auth] Owner account "${out.user.username}" created.`); return signIn(out); } catch (e) { return fail(e); }
    }
    if (p === "/api/auth/login" && req.method === "POST") { try { return signIn(await auth.login(await readBody(req), meta)); } catch (e) { return fail(e); } }
    if (p === "/api/auth/logout" && req.method === "POST") { await auth.logout(req.headers.cookie); res.setHeader("Set-Cookie", auth.cookie("", { secure, clear: true })); return reply(res, 200, { ok: true }); }
    const sess = auth.sessionFor(req.headers.cookie, meta), user = sess?.user || null;
    if (PUBLIC_FILES.has(p)) {
      if (p === "/favicon.ico") { res.writeHead(301, { Location: "/icons/icon.svg" }); return res.end(); }
      if (p === "/sw.js") res.setHeader("Service-Worker-Allowed", "/");
      if (user && (p === "/login" || p === "/login.html")) { res.writeHead(302, { Location: "/" }); return res.end(); }
      return serveFile(res, p === "/login" ? "login.html" : p.slice(1), req);
    }
    if (!user && p === "/api/kite/callback" && req.method === "GET" && url.searchParams.get("state")) {
      // sign-in finished in a private window: find which account's Zerodha card started it
      let out = null;
      for (const u of auth.listUsers()) { const r = await asUser(u, () => kiteOAuthCallback(url)).catch(e => ({ ok: false, msg: e.message })); if (!r.stale) { out = r; break; } }
      out ||= { ok: false, msg: "This login link is stale or was not started from this app. Press Log in again." };
      return reply(res, out.ok ? 200 : 400, kiteCallbackPage(out), "text/html; charset=utf-8");
    }
    if (!user) {
      if (p.startsWith("/api/")) return reply(res, 401, { message: "Please sign in.", authRequired: true, signIn: true });
      if (p === "/" && url.searchParams.get("invite")) { res.writeHead(302, { Location: `/login?invite=${encodeURIComponent(url.searchParams.get("invite"))}`, "Cache-Control": "no-store" }); return res.end(); }
      res.writeHead(302, { Location: "/login", "Cache-Control": "no-store" }); return res.end();
    }
    if (OWNER_ONLY.some(r => r.method === req.method && r.test(p)) && user.role !== "owner") return reply(res, 403, { message: "Only the app owner can do that." });
    // The owner requires two-step sign-in: until it is on, only the account settings answer
    if (p.startsWith("/api/") && !p.startsWith("/api/auth/") && auth.mustSetup2fa(user)) return reply(res, 403, { message: "Turn on two-step sign-in first: the app owner requires it for every account.", need2fa: true });
    if (p === "/api/storage" && req.method === "GET") return user.role === "owner" ? reply(res, 200, storageInfo()) : reply(res, 403, { message: "Owner only." });
    if (p.startsWith("/api/auth/")) {
      try {
        if (p === "/api/auth/activity" && req.method === "GET") return reply(res, 200, auth.activity(user, sess.key));
        if (p === "/api/auth/revoke" && req.method === "POST") { const b = await readBody(req); const n = await auth.revoke(user, sess.key, { id: b.id ? String(b.id).slice(0, 24) : null, others: !!b.others }); return reply(res, 200, { signedOut: n, ...auth.activity(user, sess.key) }); }
        if (p === "/api/auth/me" && req.method === "GET") return reply(res, 200, { user: publicUser(user), seedDefault: user.role === "owner", onboarding: user.onboarding || null, need2fa: auth.mustSetup2fa(user), require2fa: auth.signupSettings().require2fa });
        if (p === "/api/auth/onboarding" && req.method === "POST") { const b = await readBody(req); return reply(res, 200, { onboarding: await auth.onboardingDone(user, b.step === "2fa" ? "2fa" : "tour") }); }
        if (p === "/api/auth/methods" && req.method === "GET") return reply(res, 200, { hasPassword: !!user.hash, identities: publicUser(user).identities, providers: ssoEnabled(), username: user.username });
        if (p === "/api/auth/methods/unlink" && req.method === "POST") { await auth.unlinkIdentity(user, String((await readBody(req)).provider || "")); return reply(res, 200, { hasPassword: !!user.hash, identities: publicUser(user).identities, providers: ssoEnabled() }); }
        if (p === "/api/auth/password" && req.method === "POST") {
          const b = await readBody(req); await auth.changePassword(user, { current: b.current, next: b.next });
          return signIn({ user, token: await auth.newSession(user, meta) });
        }
        // Two-step sign-in (authenticator app) for this account
        if (p === "/api/auth/2fa" && req.method === "GET") return reply(res, 200, auth.mfaStatus(user));
        if (p === "/api/auth/2fa/setup" && req.method === "POST") return reply(res, 200, await auth.mfaSetup(user));
        if (p === "/api/auth/2fa/enable" && req.method === "POST") { const r = await auth.mfaEnable(user, (await readBody(req)).code, meta); console.log(`[auth] Two-step sign-in turned on for "${user.username}".`); return reply(res, 200, { ...r, ...auth.mfaStatus(user) }); }
        if (p === "/api/auth/2fa/disable" && req.method === "POST") { const b = await readBody(req); await auth.mfaDisable(user, { password: b.password, code: b.code }, meta); console.log(`[auth] Two-step sign-in turned off for "${user.username}".`); return reply(res, 200, auth.mfaStatus(user)); }
        if (p === "/api/auth/security" && req.method === "GET") return reply(res, 200, { twoStep: auth.mfaStatus(user), secrets: secretsInfo(), https: secure, cookieSecure: secure, owner: user.role === "owner" });
        if (user.role !== "owner") return reply(res, 403, { message: "Only the app owner can manage accounts." });
        if (p === "/api/auth/users" && req.method === "GET") return reply(res, 200, { users: auth.allUsers() });
        // sign-up: who may create an account, invite links, two-step requirement, single sign-on providers
        if (p === "/api/auth/signup-settings" && req.method === "GET") { const st = auth.signupSettings(); return reply(res, 200, { mode: st.mode, require2fa: st.require2fa, providers: ssoSettingsPublic(req), invites: auth.invites(), pending: auth.allUsers().filter(u => u.pending), publicUrl: baseOf(req), publicUrlSet: !!process.env.PUBLIC_URL, https: /^https:/.test(baseOf(req)) }); }
        if (p === "/api/auth/signup-settings" && req.method === "POST") {
          const b = await readBody(req); let reach = null;
          if (b.provider) reach = (await saveSsoProvider(b.provider)).reach;
          if (b.mode !== undefined || b.require2fa !== undefined) {
            if (b.require2fa === true && !user.mfa?.on) throw Object.assign(new Error("Turn on two-step sign-in for your own account first (Your account → Two-step sign-in)."), { status: 400 });
            await auth.saveSignupSettings({ mode: b.mode, require2fa: b.require2fa });
          }
          console.log(`[auth] Sign-up settings changed by ${user.username}.`);
          const st = auth.signupSettings(); return reply(res, 200, { mode: st.mode, require2fa: st.require2fa, providers: ssoSettingsPublic(req), invites: auth.invites(), pending: auth.allUsers().filter(u => u.pending), publicUrl: baseOf(req), publicUrlSet: !!process.env.PUBLIC_URL, https: /^https:/.test(baseOf(req)), reach });
        }
        if (p === "/api/auth/invites" && req.method === "POST") { const inv = await auth.createInvite(await readBody(req), user.username); return reply(res, 200, { invite: { ...inv, link: `${baseOf(req)}/login?invite=${inv.token}` }, invites: auth.invites() }); }
        const invM = p.match(/^\/api\/auth\/invites\/([a-f0-9]{10})\/revoke$/);
        if (invM && req.method === "POST") return reply(res, 200, { invites: await auth.revokeInvite(invM[1]) });
        if (p === "/api/auth/users" && req.method === "POST") { const u = await auth.createUser(await readBody(req)); console.log(`[auth] Account "${u.username}" created by ${user.username}.`); return reply(res, 200, { user: publicUser(u), users: auth.allUsers() }); }
        const m = p.match(/^\/api\/auth\/users\/([a-f0-9]{16})\/(reset|disable|enable|remove|reset-2fa|approve)$/);
        if (m && req.method === "POST") {
          const [, id, op] = m;
          if (op === "reset") await auth.resetPassword(id, (await readBody(req)).password);
          if (op === "approve") { const u = await auth.approve(id); console.log(`[auth] Account "${u.username}" approved by ${user.username}.`); }
          if (op === "reset-2fa") { await auth.mfaReset(id, user.username); console.log(`[auth] Two-step sign-in reset for account ${id} by ${user.username}.`); }
          if (op === "disable" || op === "enable") await auth.setDisabled(id, op === "disable");
          if (op === "remove") {
            const gone = await auth.removeUser(id);
            for (const s of [brokersU, kiteMain, brokerMcpU]) s.drop(id);
            for (const k of [...kiteClients.keys()]) if (k.startsWith(`${id}:`)) kiteClients.delete(k);
            await fs.rm(userDir(gone), { recursive: true, force: true });
            console.log(`[auth] Account "${gone.username}" and its data removed by ${user.username}.`);
          }
          return reply(res, 200, { users: auth.allUsers() });
        }
        return reply(res, 404, { message: "Unknown account operation." });
      } catch (e) { return fail(e); }
    }
    return await asUser(user, () => appHandler(req, res, url), sess.key);
  } catch (error) { if (!res.headersSent) return reply(res, error instanceof SyntaxError ? 400 : 500, { message: error.message }); }
});
server.listen(port, HOST, () => { // warm-up: app files compressed and every tracked price fetched once, so the first visit is instant
  for (const f of ["index.html", "login.html"]) staticAsset(path.join(root, "public", f)).catch(() => {});
  if (!process.env.NODE_TEST_CONTEXT) setTimeout(() => refreshAllPrices().catch(() => {}), 3000).unref();
  console.log(`Equity tracker running at http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${port}${HOST !== "127.0.0.1" ? ` (listening on ${HOST})` : ""}`); const code = auth.ensureSetupCode(); if (code) console.log(`\n[auth] No owner account yet. Open the app and create it with this one-time setup code:\n\n    ${code}\n\n       (${process.env.SETUP_CODE ? "from SETUP_CODE in the environment" : `also saved in ${path.join(auth.dir, "setup-code.txt")}`}; it stops working once the owner exists)\n`); else { const o = auth.owner(); if (o) migrateLegacyData(o).catch(e => console.error(`[auth] migration: ${e.message}`)); } console.log(`[config] price sources: ${PRICE_SOURCES.join(" → ")}; Kite MCP: ${kiteDefaults.config.enabled ? "ENABLED" : "disabled"}; Angel One / Dhan / Groww: enabled (details on the Integrations tab)${loadedFromEnvFile.length ? `; from .env: ${loadedFromEnvFile.join(", ")}` : ""}`); });
// Docker / systemd stop: finish pending database writes before exiting.
for (const sig of ["SIGTERM", "SIGINT"]) process.once(sig, async () => { console.log(`[server] ${sig}: saving and shutting down…`); server.close(); await closeStorage().catch(() => {}); process.exit(0); });
