# Equity Watchlist MVP

## v5.90.1: "STLTECH-BE" fix

- Zerodha's instrument list writes an NSE stock outside the regular series with the series on the symbol (`HFCL-BE`, `STLTECH-BE`; `-SM`/`-ST` for SME boards). The company list now keeps the bare symbol (`HFCL`, `STLTECH`), which is what NSE quotes, Yahoo, TradingView and your holdings use. Saved lists are fixed on load, and Sector tracker rows saved as `…-BE` switch to the bare symbol by themselves, then fetch their price history.
- Sector tracker: a stock with no price history now says so (and why) instead of "Fetching price history…" forever.

## v5.90.0: New colour themes and ready-made investing themes

- **Five new colour themes** in the 🎨 picker: **Ocean** (white with a deep sea-blue header), **Lavender** (soft pastel violet, extra-rounded), **Sunlight (high contrast)** (black on white, bigger text, firm borders, for reading outdoors), **Mocha** (warm coffee-brown dark with caramel) and **Arctic night** (cool blue-grey dark with frosty cyan). Green and red stay for gains and losses only.
- **Long-term themes → ✨ Ready-made themes:** 12 starting lists of well-known listed companies: Power & grid, Defence, Electronics manufacturing, Capital markets, Pharma CDMO & APIs, Railways, Premium consumption, Hospitals & diagnostics, Renewable energy, Dividend payers (3% minimum yield), Digital/AI & data centres, EV & auto parts. Each has a one-line reason and its own dip level. Tick the themes, untick any stock, and they join your plan (merged into a theme of the same name; 8 themes at most). Symbols are checked against the current stock list, a renamed company is found by its name, and one no longer listed is shown struck out. Starting points, not recommendations: the page values every stock as usual.
- New theme icons: 💊 🚆 🛍️ 🏥 ☀️ 🤖 🚗 🏗️.

## v5.89.0: Sector tracker

- **New menu entry 📌 Sector tracker** (Find stocks): keep your sector-wise lists in one place. **＋ Paste a list** takes a list the way you wrote it (a sector on its own line such as "1. Optical Fiber", "Pharma:" or "## Auto", its stocks under it, one per line or comma-separated). Company names are matched to NSE/BSE symbols for you; a name that can't be matched shows likely matches, a box to type the symbol, or "Not listed" (for unlisted or upcoming IPOs such as NSE, ESDS or Milky Mist).
- **Each stock:** price and today's move, trend (above a rising 50-day that is above the 200-day = uptrend), where it stands (🚀 broke out, 🎯 near breakout, 🪃 in pull-back zone, ⏳ building a base, 🔥 extended, 🔻 downtrend), the entry levels (**Breakout above** = 55-day high + 0.5%; **Dips** = between the 20- and 50-day averages), a **stop** (under the 20-day low or 50-day average, less half the daily range) with the % risk, distance from the 52-week high and the 3-month return. Chart levels only: for timing, not a buy call.
- **Charts:** 📈 opens the in-app TradingView chart with the breakout, pull-back zone and stop drawn on it; **TV** opens the stock on tradingview.com. **⬇ TradingView watchlist** downloads a file TradingView imports as one watchlist with a section per sector.
- **Per sector:** stocks in uptrend, near breakout and in pull-back, average 1-month and 3-month return; rename, reorder, fold, add or remove stocks. Filters: Near breakout, Pull-back, Uptrend.
- Daily history comes from saved NSE closes, else Yahoo (two years, fetched in the background a stock at a time, saved and shared); the page never waits for it and fills in by itself. Tracked stocks join the daily closing-price history and live prices.

## v5.88.0: StockScans, up front

- **Home spotlight** (top of the page, above everything): what StockScans adds and a **Connect StockScans** button. Once connected it becomes "Research any stock with StockScans": a symbol box that opens the stock straight at its StockScans panel, plus one-tap Ask AI prompts (health-check my holdings, concall highlights of my top holdings). ✕ hides it; it comes back once when you connect.
- **Menu:** a new **🔬 StockScans research** entry at the top with a NEW badge (an amber dot when the menu is collapsed); it opens the StockScans card and highlights it.
- **Stock pages:** the StockScans panel now sits first in the company details with a highlighted frame. Not connected yet: a one-line invite with Connect, right there.
- **Ask AI:** with StockScans connected, the first suggestions are "Holdings health check" and "Concall highlights", and Ask AI says it can use StockScans.

## v5.87.2: StockScans "should be a valid list" fix

- StockScans tools that take an optional list of companies (`companyKeys`, written as "a list or nothing") now get a list (`["ONGC"]`), not a single value. This was the "Input should be a valid list" error on Results & events. If StockScans still says a field should be a list, the app wraps it and tries once more.

## v5.87.1: StockScans panel and Quality screens fixes

- **StockScans panel:** answers are shown as proper tables, lists and headings (StockScans replies in Markdown or JSON), with numbers right-aligned and written the Indian way and readable dates. Tools that take StockScans' own company keys (`companyKeys`, e.g. Concall summary) now get them: the app looks the company up with StockScans' search tool once and remembers the key; a field StockScans says is missing is filled and the call tried once more. Market-wide lists (the results calendar of every company) are no longer used for a single stock's button. Errors read as a sentence, with the detail in small print.
- **Quality screens → Change the rules:** rebuilt as simple rows (label, box) that line up in every browser.
- **Quality screens, filling the list faster and without being blocked:** your own stocks are checked first, then the Nifty 500 from the largest company down (Polycab, TCS, ICICI Bank and the like come early). About two Screener.in requests a stock instead of four or five (no industry-peers request; the app's own fresh figures for your watchlist are reused; 5-year P/E medians re-read monthly), one stock every 8 seconds, and it carries on by itself after Screener.in asks for a pause, even with the page closed. The page says how far it has got and roughly how long the rest takes.
- **Check a stock during a pause:** the stock goes to the front of the queue and the page shows what the app already knows, then fills in when it is read.

## v5.87.0: Quality screens (5-rule check and GARP)

New **🏅 Quality screens** tab (Find stocks group), over the Nifty 500 plus your own watchlist and holdings:

- **5-rule check** for companies: ROE > 15%, ROCE > 20%, debt / equity < 0.5, P/E below its own 5-year median, 5-year profit growth > 10%. **Banks**: ROE ≥ 15%, ROA > 1.5%, net NPA < 1%, profit growth > 10%, P/B below its 5-year median. **NBFCs**: ROE > 15%, profit growth > 10%, P/E below its 5-year median, debt / equity < 6×, ROCE > 10%. Each stock shows every rule with its value and ✓ / ✗, and "Misses one: …" when it misses one.
- **GARP** (growth at a reasonable price): PEG ≤ 1 (P/E ÷ the lower of 3- and 5-year profit growth), earnings growth 12–40%, sales growth ≥ 10%, ROE ≥ 15%, debt / equity ≤ 0.5, P/E not above its 5-year median (else its industry's), operating cash ≥ 0.7× profit. Lenders skip debt and cash.
- Filter by size (large / mid / small by market-cap rank, or just yours), type (companies, banks, NBFCs) and show "Pass all", "Within one" or everything. **Check a stock** shows both screens for any NSE symbol. **Change the rules** to set your own thresholds (e.g. debt / equity under 1.5).
- Figures from Screener.in company pages (now also read: 5-year profit and sales growth, EPS growth, debt / equity, ROA, net and gross NPA) and its 5-year median P/E and P/B. Checked in the background, one stock every few seconds (the first full pass takes about an hour), re-read weekly. Shared public data; which stocks you follow stays in your login.
- Ask AI can run both checks for a stock (`quality_check`).

## v5.86.0: StockScans research (MCP)

Connect your **StockScans** account (stockscans.in; a free account works, daily limits depend on your plan) under **Connect brokers → 🔎 StockScans research**: press Connect, log in to StockScans, press Allow.

- **Ask AI** can then read StockScans research on Indian companies: financials, 400+ ratios, peers, shareholding, insider and bulk deals, concall summaries, StockScans AI reports, results calendars, technicals. It says "from StockScans" when it uses them. Switch it off with "Let Ask AI use StockScans".
- **Stock pages** get a StockScans panel: one tap for the concall summary, shareholding, insider and bulk deals, financials, peers, report or technicals (whichever StockScans offers). Answers are kept for a day to save your daily limit.
- **Test connection** lists every StockScans tool and which ones the app may call.
- Read-only: tools that save, change or delete anything in StockScans (it can save notes) are blocked. Only company names, symbols or screen filters are sent, never your holdings. The login is sealed at rest like your broker logins, per app login.
- Disconnect here; to remove the app on StockScans' side too: StockScans → Profile → Connected apps.

## v5.85.0: Dividends by month, ⟳ Refresh on Mutual funds

- **Results & dividends → 📅 Dividends by month:** tap any months (Jan, Feb, Jul, Nov… or Next 3 months / All 12 / Jan–Mar) to see which of your stocks pay then, the amount per share, what it comes to on your shares, the yield, and how regularly each has paid in that month ("6 of 7 yrs"). Each month's bar is what your shares are likely to earn: the ex-date and amount NSE has announced, else what the company paid in that month last year. Stocks that paid in a month before but not last year are listed separately and not counted. Switch between stocks you hold and everything you track; missing dividend history is fetched in the background.
- **Mutual funds → ⟳ Refresh:** re-syncs the broker accounts that hold your funds (Zerodha Coin, INDmoney…) and fetches today's official NAVs from AMFI straight away (before, NAVs were checked every 6 hours). Says which accounts synced, which need a login, and the NAV date.
- **Results & dividends:** NSE's corporate-action and results lists get 30 s to answer (they are big and were timing out at 8 s), and a check that gets nothing is tried again after 30 minutes instead of 12 hours.

## v5.84.1: Mutual fund P/L fixed

- Mutual funds showed **+₹0 / 0.0%** P/L on every Zerodha Coin fund. Zerodha's fund list (through Kite) sends a P/L of 0; the app used it whenever the sync already carried the latest NAV. P/L is now always current value − invested, for every fund, on Mutual funds, Holdings and Net worth. No re-sync needed: the page shows it on the next load.

## v5.84.0: Expense insights

Monthly expenses has a new **📊 Insights** tab (between Month and Year):

- **Compare with** last month, your usual (average of the 3 months before), the same month last year, or any month you pick. A month still in progress is compared day for day (1–10 Dec against 1–10 Nov), with where it is on track to end.
- **What changed:** plain-language headlines, e.g. "Food delivery up ₹2,856 (+42%): 15 spends vs 10, mostly Swiggy".
- **Where you spent more, and less:** every category that moved, with the items behind it and how many times.
- **Charts:** month-by-month spends for the last 12 months stacked by category (hover or tap for the split, tap a month to open it), and a running-total line for this month against the comparison.
- **Where the money goes:** every category over 12 months, most expensive first, with a small bar per month, your usual per month and this month against it.
- **Top items** and **biggest single spends** for the month.

Daily spends only: budget lines (rent, EMIs, SIPs) stay on the Month tab, because a Grocery budget line is the same money as the grocery spends. Private to your login, never sent to Ask AI.

## v5.83.2: Values in plain colour, only profit and loss in green or red

- Holdings: **Current value** is now plain black (the summary card stays blue); only the **P/L** column is green or red.
- Same rule on the other pages: Net worth shows loans in plain colour (the "−" sign marks them), and the Dividends "Next 12 months (expected)" card is no longer green. Mutual funds, US stocks, Swing and Buckets already followed it.
- Live price ticks still colour only P/L and the day's change; a value flashes briefly when it moves and goes back to plain.

## v5.83.1: Holdings show today's prices, with ⟳ Refresh on the page and on each stock
- **Fresher values by default.** Holdings used to be valued at the price the broker gave at the last sync, so a sync from earlier in the week kept ITC at that day's price. Now each stock is valued at the newest price the app has (it refreshes held stocks every few minutes, or streams them), and only falls back to the broker's price when that is newer. Under a price older than 6 hours the row shows how old it is.
- **⟳ Refresh** (above the summary cards, for the account tab you are on, or all accounts): syncs those accounts from the broker (Zerodha through its Kite login; Dhan, Angel One, Groww, INDmoney through theirs; imported files can't sync and say so), fetches fresh prices for every stock in them, and refreshes valuations older than a day in the background (one at a time, so Screener and Yahoo aren't hammered). A toast says what was synced, how many prices came in, and which account needs its login again. The bar shows how old the prices and the last sync are.
- **⟳ on each stock** (next to 📈): that stock's price now and, if it's on the watchlist, its valuation (P/E, fair value, buy zone, verdict).

API: `POST /api/holdings/refresh` (`{ account }` or `{ symbol }`); `GET /api/holdings` rows carry `priceAt`, `priceSource` (live | broker | watchlist). Server: `syncStoredAccount()` (shared with holding alerts), `queueRevalue()`. Test: `test/v584-holdings-refresh.test.mjs`.

## v5.83.0: holding alerts per account (e.g. "tell me when my Dhan swing stocks are up 10% / 20%")
**Alerts → 🎯 Holding alerts.** Make as many rules as you like; each one is yours alone (per login) and watches the accounts you pick:
- **Accounts:** any synced account (Dhan, each Zerodha login, Angel One, Groww, INDmoney) or *All my accounts* (including ones you add later).
- **Levels:** *Alert when up* `10, 20, 30` and/or *down* `5, 8` (% from **your average buy price in that account**), and optionally *±% in a day*. Only some stocks / never these stocks, if you like.
- **How it fires:** each level once per holding (a gap straight past 10% and 20% sends one alert, for 20%). Buying more (a new average) starts the ladder again. A level re-arms when the stock falls back 3 points below it (you can change the 3). Levels already passed when you save a rule are not alerted; the next one is.
- **Where:** the Alerts list, the open page, and Telegram (also with the "Swing only" Telegram setting). Tapping it opens Holdings.
- **When:** on every live price for those stocks, and a check every minute while the market is open.
- **Holdings kept fresh:** while the market is open the Dhan / Angel One / Groww / INDmoney accounts the rules watch re-sync every 15 minutes (read-only), so today's buys and new averages are picked up (switch off in the same box). Zerodha refreshes when you sync it (its login lasts a day). **🔄 Refresh holdings & check now** does both at once.
- Each rule shows its holdings: average, price now, profit, the levels reached and the next alert.

Files: `holdalerts.mjs` (new, pure), `public/holdalerts.js` (new, loaded when Alerts opens), `server.mjs` (`runHoldAlerts`, `refreshHoldAccounts`, `syncBrokerAccount` shared with the Sync button, `/api/holdalerts`), `notify.mjs`. Tests: `test/v583-holding-alerts.test.mjs`.

## v5.82.1: the app tour now has a voice-over
The tour video (Your account → 🎬 App tour, and the welcome for new accounts) is narrated: one short spoken line per screen, timed to the captions, 2 min 1 s. The voice is Piper text-to-speech with a LibriTTS voice (CC BY 4.0; credited under the video). Scenes were lengthened slightly so each line finishes before the picture moves on.

## v5.82.0: sign up with a password or Google / Apple / Microsoft, a two-step question for new accounts, and an app tour video
**Sign-up (you decide who gets in).** Your account → **🚪 Sign-up & sign-in** (owner):
- **Who can create an account:** *Only accounts I add* (default, as before) · *Invite links* · *Anyone, after my approval* · *Anyone*. People waiting for approval are listed there with **Approve / Remove**.
- **Invite links:** for one person or a few, valid 1, 7 or 30 days; copy or share the link (`/login?invite=…`), revoke any time. A link works even while sign-up is off.
- **Everyone must use two-step sign-in:** when on, an account without it can only reach the two-step setup (turn it on for your own account first).
- The sign-in page now has **Sign in / Create account** tabs (Create account shows only when sign-up is open or you came with an invite).

**Sign in with Google, Apple, Microsoft or any OpenID Connect provider** (Keycloak, Authentik, Okta, Auth0, Zoho…):
- Set up each one in the same dialog: the redirect URL to register is shown with a Copy button, plus a link to the provider's console. Google, Microsoft and generic OIDC need a client ID and secret; Apple needs the Apple Developer Program (Services ID, Team ID, Key ID and the .p8 key). Secrets are encrypted on the server and never sent back to the browser.
- The providers need an **https** address: set `PUBLIC_URL` to it (without it the app uses the address you opened it with).
- A Google / Apple / Microsoft login is tied to an account by the provider's account id, never by e-mail address alone. New people sign up with one (when sign-up allows), existing people **link** one under Your account → **🔗 Sign-in methods** (also: set a password on an account made with Google, remove a linked login).
- With two-step sign-in on, a Google / Apple / Microsoft sign-in still asks for the 6-digit code.

**New accounts are asked about two-step sign-in**, then shown **the app tour**: a 2-minute video with a spoken voice-over (captions in the picture too, so it works on mute) of what the app does and how to start tracking, with the first four steps under it. Anyone can watch it again from Your account → **🎬 App tour**. The video is made from a demo account with sample data.

Under the hood: `sso.mjs` (new: OpenID Connect discovery, PKCE, id_token signature / issuer / audience / expiry / nonce checks, Apple's ES256 client secret; no packages), `auth.mjs` (sign-up modes, invites, approvals, linked identities, a 5-minute ticket for the code after single sign-on, onboarding flags), `public/people.js` (new, loaded on first use), `public/login.js`, `static.mjs` (byte ranges for video, which iPhones need). Tests: `test/v582-signup.test.mjs` (a fake OpenID provider: sign-up, approval, invite reuse, replayed sign-ins, linking, two-step after SSO, the two-step requirement, video ranges).

## v5.81.0: mutual funds from your CAS e-mails, automatically
**Mutual funds → 📧 Auto-import from e-mail.** Ask for a CAS (MF Central or CAMS "CAS – CAMS + KFintech") to be e-mailed, and the app picks it up from your mailbox and imports every fund under that PAN. No more downloading and uploading the PDF.
- **Read-only.** The app signs in over IMAP (Gmail: an *app password*, not your Gmail password) and opens the folder read-only. Nothing is marked read, moved or deleted. It looks only at mail from CAMS / KFintech / MF Central (or with "Consolidated Account Statement" in the subject) and only at PDFs attached to them.
- **More than one person.** Add each person with their CAS password (usually the PAN in capitals; for CAMS mailback, the password you chose). Each statement is opened with the password that fits and filed under that person: yours and your wife's funds live side by side, and **a statement now replaces only that PAN's earlier one** (hand uploads too). Net worth → by person uses these names.
- **When it checks.** Every 6 hours; every 10 minutes for 6 hours after you save or press **⏳ I just asked for a CAS**; **🔄 Check now** any time. An older statement than the one already saved is skipped. A list of recent checks says what happened to each e-mail (imported, wrong password, no PDF attached, …). When funds come in you get an alert (Telegram too, if connected).
- **Kept safe.** The e-mail login and CAS passwords are encrypted on your server (`cas-mail.json`, a secret file), never sent back to the browser and never included in backups. **Disconnect** removes them; imported funds stay.
- Gmail, Outlook / Hotmail, Yahoo, iCloud and Zoho servers are filled in; any other IMAP server works under "Other mail services" (a label such as `CAS` can be used as the folder).

Why not "link by PAN + OTP" like INDmoney: that goes through MF Central's partner access, which needs a business agreement. AMFI also asked MF Central in September 2025 to stop sharing investor data directly with apps, so the CAS PDF is the route open to a personal app.

Files: `imapmail.mjs` (new: small IMAP reader + MIME attachments, no packages), `public/casmail.js` (new, loaded on first use); `holdings-extra.mjs` (`parseCas` returns the PAN, kept only as a hash), `server.mjs` (`saveImportedFunds`, `casMailRun`, `/api/mf/mail`), `secrets.mjs`. Tests: `test/v581-cas-mail.test.mjs` with encrypted CAS fixtures and a fake IMAP server.

## v5.80.0: easier to use on a phone, and a plan for iPhone and Android apps
On phones (under 700 px wide):
- **The page starts sooner.** The "prices refreshed a while ago" / "fundamentals older than 30 days" banners fold into one line with **+N more**. Long intro text under each title shows two lines, tap ▾ for the rest. The small "YOUR PORTFOLIO" label is gone and the header buttons are icons only. Together about 200 px more of each screen is content.
- **Ask AI steps aside** while you scroll down or type, and comes back when you scroll up. Nothing floats over the field you are typing in, and the bottom bar hides while the keyboard is up.
- **↑ Back to the top** button on long pages (Swing, Holdings, Net worth) once you are two screens down.
- **More fits on a screen.** Table cards are tighter, the rank "#" cell is dropped, and the watchlist cards leave out Style, Order book / KPI and Last update (still on a tablet or computer). The Path to ₹100 Cr year table stays a small table instead of one card per year.
- **Opens faster.** Settings → Connect brokers (`integrations.js`, 40 KB) now loads only when you open it. The first load is 866 KB of scripts and styles before compression (was 905).

**MOBILE-APP.md**: the plan for iPhone and Android apps. A Capacitor shell around this same app (not a rewrite), web push first, then Android and iPhone, with costs, effort, testing and the decisions to make.

Checks: `scripts/perf.mjs` now says what it measures (the first-load size is uncompressed: Node's fetch unpacks the files; over the wire it is about a third).

## v5.79.0: Path to ₹100 Cr, leaders in leading sectors, setup alerts, market in the morning brief, chart reads by Ask AI, tax-harvest reminder
**🏁 Path to ₹100 Cr** (Bucket strategy, above "Till you retire")
- Your bucket lines (today's value, what you add each month, each line's return, the yearly raise from Settings) grown month by month: when you reach **₹10 Cr and ₹100 Cr**, your age then, and what that is worth in today's money (inflation from Settings).
- **Reach ₹100 Cr by (year)**: how much more a month (into long-term growth) gets you there, the same with your swing income counted, or the return the long-term bucket would need instead.
- **Swing trading income to add**: the same path with a steady monthly amount from trading put into the long-term bucket (default ₹1 L; 0 to leave it out), and how many years it saves.
- Count all buckets (net worth) or only long-term + retirement; change the milestones (e.g. 5Cr, 25Cr, 100Cr). A pace line compares the plan's first year with your actual net-worth growth. PPF stays within ₹1.5 L a year; FD / bonds / cash are not counted in the long-term return.

**Stock screens: two new screens**
- **👑 Leaders in leading sectors**: stocks of the 5 best NSE sector indices over 3 months that beat Nifty 50 over 3 months, are within 15% of the 52-week high and above the 50 and 200 DMA. The leading sectors and their 3-month returns are shown above the results.
- **⚡ Momentum breakout**: closed above its 20-day range today on 1.5× volume, RSI 60–75 (strong, not stretched), above the 50 DMA, beating Nifty 50 over 3 months. (The rule part of the "Breakout Stocks AI Prompt".)
- New filters: RSI band, "In one of the 5 best sectors", "Beating Nifty 50 over 3 months", "Closed above its 20-day range"; sort by RSI or by strength against Nifty. Cards show RSI, vs Nifty and the leading sector.
- **⬇ TradingView / 📋 Copy** on every screen: the stocks on screen as a TradingView watchlist file (one section, named after the screen).

**🤖 Read chart** (on every chart card and the full-screen chart): Ask AI describes the chart from the numbers: the pattern (base, range breakout, pullback, extended run), support and resistance zones (swing highs / lows of the last year, with touches and % away), early or extended (distance from the 10 / 20 / 50 DMA, RSI, up-day streak) and the volume. It is told not to give a buy, sell or hold call, an entry or a target. New Ask AI tool `chart_read`.

**🚀 Setup alerts** (Alerts → Digests and setup alerts…; off until you switch them on): after the evening NSE file, one alert for **breakouts on volume** (20-day range breakout or new all-time high on 1.5× volume; yours and leading-sector stocks first; "only my stocks" option), **a sector entering the top 5** over 3 months, and **a market regime change** (Trade desk: full / half / defensive size). In the app and on Telegram when connected ("Swing only" Telegram scope lets them through). Stop-loss alerts stay with Swing.

**☀️ Morning brief** (Home card and the 9:00 Telegram note) now starts with the **market regime**, the **5 leading sectors** and the **last session's breakouts**; results this week and positions near stops were already there.

**🧾 Tax-harvest reminder** (1 January – 31 March): per person (PAN), the ₹1.25 lakh long-term exemption still unused this year (your brokers' P&L when it has trades) and the oldest-first shares that would use it. Shown at the end of the morning brief, and as an alert on 5 Jan, 1 Feb, 1 Mar, 15 Mar and 25 Mar. Sell before 31 March and buy back the next trading day (same-day sell + buy counts as intraday). Switch it off in the same dialog.

Files: `wealthpath.mjs`, `setups.mjs` (new); `screens.mjs` (RSI, 20-day range, leaders / momentum, `chartFacts`), `digest.mjs`, `notify.mjs`, `tax.mjs` (`exemptLeft`), `ai.mjs`; API `/api/buckets/path`, `/api/notify/digest` (`setups`). Tests: `test/v579-features.test.mjs`.

## v5.78.1: Sector performance: Nifty Private Bank's stocks load
- Fix: opening **Nifty Private Bank** said "The list of stocks in this index could not be fetched". NSE's live list timed out and the backup file on niftyindices.com has an unusual name (`ind_nifty_privatebanklist.csv`) the app did not try. It is now tried, along with the known file names of other sector indices (Financial Services, PSU Bank, Realty, Media, Energy, Infrastructure, PSE, CPSE, MNC, Consumption, Commodities, Oil & Gas, Healthcare, Consumer Durables, Services) and a general `ind_nifty_<name>list.csv` guess.

## v5.78.0: Sector performance: every NSE sector and its stocks over 1 day … 1 year, and a TradingView watchlist of the leaders
A new screen, **🧭 Sector performance** (side menu), in the spirit of a broker's "performance table".

**All sectors**
- Every NSE sector and theme index (Bank, Pharma, IT, Auto, FMCG, Metal, Realty, PSU Bank, Capital Markets, Defence, PSE, Digital, Energy, Tourism… whatever NSE publishes; new indices appear by themselves) with its last value and returns over **1D, 1W, 1M, 3M, 6M and 1Y**, or **since a date** you pick. Nifty 50 sits in the list as the benchmark row.
- Shaded green / red by the size of the move; rank by any period (the chips) or sort by any column: returns, **vs Nifty 50** (the sector's return minus Nifty's, in points), distance from the 52-week high and low, P/E.
- **Show**: Sectors & themes (default), Broad market (Nifty 50, Next 50, Midcap 150, Smallcap 250…), or All Nifty indices (with strategy indices such as Alpha 50, Momentum 30).

**A sector's stocks**: click a row. Its constituents (from NSE / niftyindices, the same lists as Smart indices) with price, the same returns, **vs Nifty 50** and **vs the sector**, distance from the 52-week high and low, weight in the index, and 📈 for the chart. Sort by any column.

**TradingView watchlist**
- In a sector: tick stocks (or **Tick the top 10**) → **⬇ TradingView watchlist** saves a .txt file; **Copy symbols** puts them on the clipboard.
- On the sector list: tick sectors (or **Tick the top 5**), choose **Top 5 / 10 / 15 / 20 / 30**, and export the leaders of each sector over the chosen period, one TradingView section per sector ("Nifty Pharma top 10 (3 months)").
- In TradingView: Watchlist panel → list name → **Import list…** → the file. Symbols are written the way TradingView spells NSE tickers (M&M → NSE:M_M, BAJAJ-AUTO → NSE:BAJAJ_AUTO). TradingView has no way for another app to add to your watchlist directly, so the file (or copy-paste) is the route.

**Where the numbers come from**
- Index values: NSE's daily index-close files. The first time the page opens it reads about 290 of them (one small file every few seconds, about 13 minutes, once; it resumes if NSE throttles); after that the evening update adds each day. Periods are measured from the close on or before the same calendar date (1 month = since the same date last month), as broker tools do.
- Stock returns: the saved daily prices of the Stock screens history (stocks that trade ₹2 Cr+ a day), adjusted for splits and bonuses. A constituent without saved history is named under the table and is kept from the next evening on.

Files: `sectors.mjs`, `public/sectors.js`; API `/api/sectors`, `/api/sectors/stocks`, `/api/sectors/build`, `/api/sectors/watchlist`; shared data `sector-index.json`. Tests: `test/v578-sectors.test.mjs`.

## v5.77.3: Stock screens: expand a chart to the full screen, switch DMA lines on and off, IPO price on every chart
- **Full-screen chart**: click any chart (or its "⛶ Expand" tag). It fills the screen with all the saved history of that stock (about 15 months, or since listing), a finer price scale and bigger volume bars. **← →** (buttons or arrow keys) step through the stocks of the screen without closing, **Esc** or **✕ Close** goes back, **📈 Chart tool** opens the app's own chart for other time frames. On a phone the chart is drawn tall.
- **DMA lines are switches**: a row of buttons, **10 DMA · 20 DMA · 50 DMA · 200 DMA · 220 DMA**, sits next to Charts / Table and in the full-screen view. IPO screens start with only the **10 DMA**; the high screens start with only the **220 DMA**. Click a button to add or remove a line; your choice is remembered on this device, separately for IPO screens and the others.
- **IPO price**: every new listing's chart has a dashed line at the IPO price with its value (or a note when the price is far below or above the chart), and the card says "IPO price ₹… +…%" with where the price comes from and the listing date. The Table has an "IPO price" column.
- **Enter the issue price yourself**: when NSE's list of issue prices cannot be read the app falls back to the listing-day opening price, which is not the IPO price. In the full-screen view, **✎ Enter the issue price** (or Change) lets you type it; it is used for the line, the gain and the "above IPO price" filter, and a blank clears it.

## v5.77.2: Stock screens: index filter (Nifty 50, Next 50, Midcap 150, Smallcap 250…), and the Filters box stays open
- **Index** filter, first in Filters: Any, Nifty 50, Nifty Next 50, Nifty 100, Nifty 200, Nifty Midcap 150, Nifty Smallcap 250, Nifty 500. It works with every screen and filter, the three screens' counts follow it, and it stays selected when you switch screens. The list of stocks comes from NSE (the same lists Smart indices uses), fetched in the background the first time you pick an index and refreshed weekly; if NSE refuses, the page says so and tries again.
- Fix: the **Filters** box closed by itself every time the page refreshed (after each change, when charts loaded, and every few seconds while all-time highs were being fetched), which also shut any open drop-down. The filters are now drawn separately from the results: they stay open until you close them (remembered on this device), keep the keyboard on the control you just changed, and are never redrawn by a background refresh while you are using them.

## v5.77.1: Stock screens: DMA lines, 10 DMA on IPO charts and 220 DMA on the high screens
- The charts and filters now say **DMA** (day moving average) instead of SMA: "10 DMA", "220 DMA". The numbers are the same simple average of daily closes.
- **IPO screens** (IPO winners, or any filter on listing age / IPO price) draw the **10 DMA**, with the 20 and 50 DMA.
- **High screens** (near all-time high, new all-time high) draw the **220 DMA**, with the 20 and 50 DMA, in place of the 200-day line.
- Any average you tick under "Price above its" is drawn as well. A new listing shows "not enough days" for an average it is too young for.

## v5.77.0: Stock screens: a Finviz-style screener for NSE stocks, with a page of charts
A new screen, **🔭 Stock screens** (side menu). It works on NSE's own daily price files, so it covers every stock that trades about ₹2 Cr or more a day (not only your watchlist), plus every new listing.

**Three ready-made screens** (each shows how many stocks pass today)
- **🚀 Near all-time high + heavy volume**: price 0–10% below the all-time high and an average volume over 20 lakh shares a day (Finviz's "0–10% below high" with "average volume over 2M").
- **🆕 IPO winners**: listed in the last 18 months, above the IPO price and above the 10-day average.
- **🏔 New all-time high, above 220-DMA**: made a new all-time high in the last 5 sessions and trades above the 220-day average.

**Filters** (open "Filters"; changing one makes it your own mix): all-time or 52-week high · distance from the high (0–3% … 0–30%) · made a new high (today, last 5 / 10 / 20 sessions) · average volume (1 lakh … 50 lakh shares) · average traded value (₹1 Cr … ₹100 Cr a day) · volume today against its average (1.5×, 2×, 3×) · listed in the last 3 / 6 / 12 / 18 months · price above its 10 / 20 / 50 / 200 / 220-day average · above the IPO price · order by closeness to the high, volume surge, traded value, today's change, 1-month or 3-month return, gain over the IPO price, newest listing.

**Charts or Table**
- **Charts** (default): 12 daily candle charts a page, about 6 months each, with the 20 / 50 / 200-day averages, volume bars, the last price tag, and how far the stock is from its high. 📈 opens the app's full chart.
- **Table**: price, today's change, distance from the high (with the high and its date), average volume and traded value, today's volume against average, 1-month and 3-month return, above / below the 10, 50 and 220-day averages, and for new listings the listing date and gain over the IPO price.

**Where the numbers come from**
- **Price history**: the first time you open the page the app reads about 330 of NSE's daily files, oldest first, one every few seconds (about 15 minutes, once; it resumes if NSE throttles). After that the evening file keeps it current. Prices are adjusted for splits and bonuses using the previous close NSE prints in the file.
- **All-time highs**: from Yahoo's monthly history of each stock's whole listed life, one stock at a time in the background. Until a stock's is in, its "high" is the highest price in the saved history (about 15 months) and is marked with **\***. The status line shows how many are known.
- **New listings**: a stock that starts trading during the saved history. The IPO price is the issue price from NSE's list of past issues when that can be read, otherwise the listing-day opening price (the page says which). A renamed stock can look like a new listing.
- ETFs are left out. Settings: `SCREENS_MIN_VALUE_CR` (default 2), `SCREENS_DAYS` (330).

A screen is a list to study, not a buy list. Files: `screens.mjs`, `public/screens.js`; API `/api/screens`, `/api/screens/charts`, `/api/screens/build`; shared data `screens-state.json`, `ath.json`, `ipo-issues.json`, `eod/`. Tests: `test/v577-screens.test.mjs` (the whole build against fake NSE files and a fake Yahoo).

## v5.76.0: Trade desk: market regime, risk guard, your edge from real trades, every setup backtested
A new screen, **🎯 Trade desk** (side menu), with four tools for swing trading. Everything on the page is read from data the app already has; only "Test all setups" fetches price history, in the background.

**🌦 Market regime: full size, half size, or stay in liquid funds**
- Reads Nifty (NIFTYBEES) against its 200-day and 50-day averages, whether the 200-day average is rising, and breadth from the Swing ideas scan: the share of scanned stocks above their 50-day and 200-day averages, and how many sit near 1-year highs against lows.
- Scores it (out of 8) into **Market is helping: full size**, **Mixed market: half size** or **Weak market: stay mostly in liquid funds**, with each check shown as a tick or a cross. Breadth is measured on the stocks the scan reads, not the whole market.

**🛡 Risk on the table, and 🧮 Size the next trade**
- *If every stop is hit today*: the loss across open swing positions as ₹ and % of your swing capital, against your limit; room left for new risk; positions without a stop-loss (counted as a 10% loss each and listed); the largest position and sector.
- Positions come from your Swing trading journal (it has the stops), or from the brokers' records (shares bought in the last 12 months, stops looked up in the journal); one click switches.
- **Size the next trade**: enter a stock, buy price, stop-loss and target. The size is the smallest of: your risk per trade (cut to half or a quarter in a mixed or weak market), the open-risk room left, the largest-position and largest-sector limits, and swing cash. It checks stop distance (and against the stock's average daily range), reward against risk (under 1 : 1 is refused), the 200-day trend, results due in the next 10 days, and whether you already hold it; the verdict is *Fits your rules*, *Fits, with warnings* or *Skip or resize*.
- **⚙ Limits**: swing capital, risk per trade (default 1%), total open risk (6%), largest position (25%), largest sector (35%), loss assumed without a stop (10%), monthly target, and whether the market regime cuts size. Kept per login in `desk.json`.

**📊 Your edge, from your brokers' records**
- From every closed swing trade in the Swing book (all years): profit per trade (expectancy), win rate against the break-even win rate for your payoff, average win and loss, profit factor.
- Plain findings: whether losses are too big for the win rate, how much of all losses the 3 biggest ones are, the best and worst holding period and trade size, repeat losers.
- Tables by holding period and trade size; the stocks that paid and cost you most. After "Test all setups" also by **setup at entry** (was one of the scanner's setups on in the three days before you bought?), **trend at entry** (above the 200-day average or not) and **market at entry** (Nifty above its 200-day average or not).
- **What ₹1 L a month after tax needs**: the pre-tax figure, what you booked a month over the last 12 months, and the number of trades or the trade size your own per-trade result would need. Sales without dates (Dhan) count in totals only.

**🧪 Which setups have paid on your stocks**
- One run tests all seven setups side by side on about 5 years of daily prices of the stocks you hold, trade and track: trades, win rate, average trade, profit factor, profit on ₹1 L a trade after costs and **after 20.8% tax** (per financial year), worst dip, and the results split by **Nifty above / below its 200-day average** on the entry day (the test of the regime rule). Verdicts: *Has paid* (30+ trades, profit factor 1.3+, more than 0.3% a trade), *Thin edge*, *Lost money*, *Too few trades*.
- The momentum setup is now tested too (it needs Nifty's history, which the single-setup backtest did not pass in).
- New setup **✨ Golden cross**: the 50-day average moved above the 200-day in the last 10 days, price above both, RSI above 50. It appears in Swing ideas (filter and alerts) after the next scan, and in both backtests.

Notes: results are arithmetic on your own trades and public prices, not advice. The backtest uses today's list of stocks, so it flatters the past. Files: `tradedesk.mjs`, `public/desk.js`, additions to `backtest.mjs` / `swingideas.mjs`; API `/api/desk` (+ `settings`, `check`, `compare`). Tests: `test/v576-desk.test.mjs`. First page load is 898 KB of the 900 KB budget.

## v5.75.6: Zerodha: the "same account" check looks at the cards' current logins, not at older synced data
- Fix: Sync holdings could be refused with "This card is signed in to the same Zerodha account as …" because of data saved earlier (a card that was synced while it sat on the other login), even after the cards were on different logins.
- The check now asks each other connected Zerodha card who it is signed in to right now (its Zerodha id, or its current holdings when Zerodha's server does not name the account). A card that is logged out or unreachable never blocks a sync.
- When two cards really are on one login, neither syncs and the message names the other card and the fix (Disconnect one, Log in there through a private window).
- An older copy of the same holdings saved under another card is removed on the next sync, so nothing is counted twice.

## v5.75.5: Zerodha (Kite MCP): two accounts (yours and a family member's) can be connected again
- Fix: the second Zerodha card always signed in to the first account. Zerodha's OAuth sign-in page reuses whichever Kite account the browser is already logged in to, so both cards ended up on the same login.
- **Log in** on a card while another Zerodha card is connected no longer opens the page by itself. It shows **Copy sign-in link** with the steps: paste the link into a **private / incognito window** on the same computer and sign in with the other account (or log out at kite.zerodha.com first and open the link normally). The card turns to *Connected* by itself.
- The return page (`/api/kite/callback`) now works from a private window, where there is no app sign-in: the card that started the login is found by the one-time OAuth state (random, single-use, 15 minutes). Nothing else in the app opens without a sign-in.
- **Sync holdings** refuses a card that is signed in to the same Zerodha account as another card (same Zerodha id, or identical holdings when Zerodha's server does not name the account) and says how to fix it, so holdings are never counted twice. Press **Disconnect** on that card, then **Log in** again.
- The return page names the card it connected ("Zerodha is connected for …").
- Tests: `test/v5755-kite-private-window.test.mjs`, more cases in `test/v5754-kite-sync.test.mjs`.

## v5.75.4: Zerodha (Kite MCP): Sync holdings works when the server does not name the account
- Fix: after v5.75.3, Diagnose showed holdings (22 rows) and mutual funds (10 rows) reading fine, but **Sync holdings** failed (HTTP 502) because the server's session reply had no user id where the app looked ("profile: reply had no user id").
- The app now looks for the user id anywhere in the reply, and tries each read-only profile / status action the server offers. If none names the user, the sync still goes through: the account already synced on that slot is reused (holdings are replaced, never doubled), and a first-time sync is named after the slot (`ZERODHA-1`) with your label.
- The card says "Connected (Zerodha's server did not name the account)" in that case. Daily trade capture only runs for a slot whose real Zerodha id is known (from the server or an earlier sync), so trades never land under a made-up account.
- **Diagnose**: when no user id is found it lists the field names of the reply (never the values), and for holdings it shows any extra fields in the reply (such as paging).
- Tests: `test/v5754-kite-sync.test.mjs` (the whole Sync path against a fake grouped server).

## v5.75.3: Zerodha (Kite MCP): works with the hosted server's new grouped tools
- Fix: after the OAuth sign-in the card said `Unreachable: Kite MCP error -32602: unknown tool "get_profile"` and Log in said `unknown tool "login"`. The hosted server replaced its one-tool-per-job list (`get_profile`, `get_holdings`, `login`…) with 8 grouped tools: `alerts, gtt, help, market, mutual_funds, orders, portfolio, session`, each taking an action.
- The app now reads the server's tool list and finds, for each of its read-only jobs, the tool and action to use (profile → `session`, holdings → `portfolio`, mutual funds → `mutual_funds`, prices / quotes / history → `market`, today's trades → `orders`). Old and self-hosted servers keep working with the old names.
- Still read-only: only the actions listed in `KITE_OPS` can be chosen; anything that places, modifies, cancels, deletes or creates is refused, and `gtt` / `alerts` are never called.
- **Log in** on a server with no `login` tool: says "Already signed in" when you are, and starts the Zerodha sign-in again when Zerodha has signed you out. To switch accounts, press Disconnect first.
- **Diagnose** now shows which tool and action the app uses for each job, tests profile, holdings and mutual fund holdings, and prints the server's tool descriptions, argument lists and its `help` text (no account data), so a future change on Zerodha's side can be read straight from the screen.
- Tests: `test/v5753-kite-grouped.test.mjs`.

## v5.75.2: Zerodha (Kite MCP) login works again: OAuth sign-in for the hosted server
- Fix: **Log in** on a Zerodha card failed with `Login failed: Kite MCP HTTP 401: no bearer token`. The hosted Kite MCP server now wants an OAuth sign-in before it answers anything, and the app sent no token.
- **Log in** now does it: when the server answers 401, the app finds the server's OAuth details, registers itself, and opens Zerodha's sign-in page (a new tab, plus a link if the tab is blocked). After you sign in the browser returns to `/api/kite/callback`, the card turns to *Connected*, and **Sync holdings** works as before.
- The token is kept per Zerodha account slot in `kite-oauth*.json` (a secret file: left out of backups, never sent to the browser) and sent on every call; it is refreshed automatically, and **Disconnect** forgets it. Removing a slot deletes its file.
- The return link is `PUBLIC_URL` + `/api/kite/callback` (default `http://localhost:4173`). Behind a domain, set `PUBLIC_URL` to the https address.
- **Diagnose** now says when the server wants an OAuth sign-in and whether a saved token was rejected. If the server publishes no OAuth details, the message points to self-hosting (`KITE_MCP_URL`).
- Servers that still use the older session-tied `login` link keep working as before. Still read-only: the tool allow-list is unchanged.
- Tests: `test/v5752-kite-oauth.test.mjs` runs a fake Kite server that answers 401 until you sign in (PKCE, registration, refresh, per-slot files, revoked token).

## v5.75.1: Swing trading back on your journal by default; the gap to the Tax view explained month by month
- Fix: v5.74 / v5.75 switched the Swing trading screen's Booked profit and Swing income to broker trades on their own, which replaced your correct journal months with every short-term sale on file and left out Dhan (whose P&L reports carry no sale dates). Both are back on **✍️ My journal** unless you pick 🏦 Brokers yourself.
- **🧾 "Your journal vs the Tax view: why they differ"** (under Booked profit): month by month, your journal, your brokers' short-term sales, and the Tax view's total, plus a "No sale date (Dhan)" row. The reasons are spelled out: the Tax view counts every sale (long-term, funds, debt, US); not every short-term sale is a swing trade; Dhan's reports have no dates.
- On 🏦 Brokers, the same panel splits the Tax view into swing, long-term and funds / other.

## v5.75.0: Swing trading's Booked profit matches your brokers, with the gap to the Tax view explained
- **📅 Booked profit** on the Swing trading screen now has the same **🏦 Brokers / ✍️ My journal** switch as Swing income (one setting for both). On Brokers, the months, totals, trade counts and tax ≈ come from the Tax view's trades, not from what was typed into the journal.
- **🧾 "Tax view says … why the difference?"**: for the year or months you pick, a month-by-month table of Tax view, Swing, Long term and Funds / other. The Tax view counts every sale (long-term sales of shares held over a year, mutual funds, debt ETFs, US stocks); Swing counts only short-term and same-day sales of stocks and ETFs. Sales from a report without sale dates (Dhan's P&L) are named too.
- The closed-trades list under it is still your journal and says so.

## v5.74.0: Swing trading's monthly income tracker uses your broker trades
- **💰 Swing income** on the Swing trading screen has a new switch: **🏦 Brokers** (the Tax view's trades: tax P&L reports, tradebooks, Dhan, the daily pick-up and trades you add in the Swing book) or **✍️ My journal** (what you typed in). It starts on Brokers once there are broker trades. Your choice is remembered.
- The chart, the month's progress to your target, win rate, average win / loss, streaks and the capital the target needs are all worked out from the trades you pick. Swing = short-term and same-day sales of stocks and ETFs over the last 12 months, across the two financial years.
- **📅 Month by month**: a table of every month (trades, win rate, booked, after tax, % of target, ✅ hit / 🔻 loss). Click a month or its bar to list that month's sales: date, stock, account, quantity, buy and sell price, profit and days held.
- Dhan P&L reports carry no sale dates, so their sales can't be put in a month; the note under the tracker says how many are left out.
- Fix: v5.73's mobile table rule broke words mid-way in narrow table cells; words now wrap whole.

## v5.73.0: works on phones and tablets of every size, in a browser or an in-app web view
- **Automated mobile check** (`npm run mobile`, also part of `npm run check`): opens all 39 screens on 13 Android and iOS sizes, from the Galaxy Fold cover screen (280 px) and the first iPhone SE (320 px) up to the iPad Mini and Galaxy Tab, plus phones held sideways. It fails when a screen scrolls sideways or something sticks out past the edge, when a script error is thrown, when a text box is under 16px (iPhone zooms the page when you tap it), when a button or checkbox is smaller than 24 × 24 px, or when a dialog doesn't fit the screen. It also checks the viewport tag and the iPhone home-bar padding. Options: `--device "iPhone SE"`, `--view networth`, `--shots folder/` (a screenshot of every screen), `--webkit` (iOS sizes on WebKit when it's installed). It needs Playwright (`npm i -D playwright && npx playwright install chromium`) and is skipped without it.
- **Fixed what it found (412 problems → 0)**:
  - Pickers (Swing ideas setup, Market source, Plan / Thesis stock, Invest "From"), the INDmoney CSV file box and the Model portfolio's choice cards ran off the right edge on 320–430 px phones; they now fit and wrap.
  - Every touch screen, not only narrow phones, gets 16px text boxes, so iPads and phones on their side no longer zoom in when you tap a box.
  - Finger-sized controls on touch screens: checkboxes are 24 px, and the favourite ♥, banner ✕, chart and "price now" buttons are 32 px. Expandable sections are taller and quicker to tap, with no tap delay or grey flash.
  - Phones on their side: a one-line header and compact banners, so the screen shows content, not chrome. Safe areas are respected on notched phones.
- **Older phones and in-app web views** (iOS 15+, Android WebView / Chrome 90+): styles that only new browsers understand now get a plain fallback added automatically when the server loads them. Missing script helpers are filled in for older web views.
- **Running it inside an app's web view**: turn on JavaScript, DOM storage and cookies. On Android, also handle file choosers (`onShowFileChooser`) so the tax / Excel imports can pick a file. Pinch-zoom is left on.

## v5.72.0: family members in Net worth (your wife's PF, PPF…)
- **By person** on the Net worth screen: a card for you and for each family member with their own net worth, share of the family total and what they hold (EPF, PPF, stocks…).
- **＋ Add a family member**: type a name (e.g. Wife), pick the first account (EPF / PF, PPF, NPS, FD, mutual fund, gold, bank) and fill it in. Each person's card has **+ PF**, **+ PPF** and **+ Other** buttons that open the form with that person already filled in. Monthly contributions (EPF, PPF) are added on their own, the same as for your own accounts.
- Click a person's card to list only their entries, with their net total. The Owner box suggests the names already used; empty means you, and joint assets or loans can go under "Joint".
- Broker accounts (stocks, mutual funds) count under the person named for that account in Tax → *Whose accounts are these?*
- The family total (top of the screen) still includes everyone.

## v5.71.0: dividends in the Tax view
- **Dividend income is now part of your tax**: the Tax view pulls this financial year's (April–March) dividends from 📅 Dividends received, covering every broker: what you recorded plus the ones added from your holdings (≈). They are taxed at your slab rate (30% by default; change it under *Your income-tax slab*).
- **Before TDS**: tax is on the gross dividend. A company that paid you more than ₹10,000 in the year (₹5,000 before FY 2025-26) cut 10% TDS, so what reached your bank is grossed up. The TDS already cut is taken off: the tax card shows *Estimated tax*, *Less TDS* and *Still to pay*.
- New **Dividends** card at the top of the Tax view: click it for stock by stock (credited, auto-added, before TDS, TDS) and to pick whose income they are (tax is per person).
- When the ledger has dividends for the year they replace the dividends in a broker's tax report (Zerodha's report lists only Zerodha's), which is shown alongside for comparison. Years with nothing in the ledger still use the reports.
- The Received tab shows the year's dividend tax with a link to the Tax view. *Excel for your CA* has a new Dividends sheet and TDS / Still to pay columns.

## v5.70.1: dividends added from your holdings, share counts
- **Any stock can be recorded**: the stock box in *Record a dividend* is a full-width text box. Type any name or symbol (e.g. IOC); your current holdings and names already in the ledger are suggested as you type.
- **Auto-add from holdings**: when a stock you hold goes ex-dividend, the credit (shares held on the ex-date × dividend per share) appears in the month it should reach your bank (about 3 weeks after the ex-date), shown as **≈ amount** in italics. Click it to confirm (with the exact amount credited and the month) or hide it. Stocks with an entry of yours within a month of it are not added twice. Turned on from the first time you open the tab; earlier months stay as you recorded them. Change the start date or turn it off under *Auto-add from your holdings*.
- **Shares column**: how many shares of each stock you hold today (all accounts), next to the stock name; "—" for stocks you no longer hold. Stocks you hold that haven't paid you yet this year get their own row when a dividend is announced.
- The "Paid in 2025, nothing yet in 2026" note says whether you still hold the stock.

## v5.70.0: dividends received, month by month

- **Dividend income planner → 📅 Received:** your dividend sheet inside the app. One grid per year, with stocks down the side and months across, and for each stock its total and last year's total. Below the grid: each month's total, last year's month totals, and **Paid by** (who paid each month).
  - **+ Record a dividend** when one is credited: stock, month, amount, and an optional note. Click any cell to add one there, or to change or remove it. A month with two credits from one stock lists both.
  - **📋 Paste from Excel:** copy your existing sheet (the year row with Jan … Dec, then a row per stock; several years at once) and paste it. TOTAL rows and the "who paid" lists are skipped. A preview shows the count and total first. **Replace** (the default) swaps out the years in the paste, so you can paste again after editing in Excel; **Add** appends.
  - **Cards:** received this year so far, change on last year (same months), average per month and best month, and the three biggest payers with their share.
  - **Bars:** each month against last year's. A warning lists stocks that paid last year but not yet this year, with the months they paid.
  - **⬇ Excel:** the year's grid, plus a "who paid when" sheet.
  - Stock names match loosely ("HDFC Bank Ltd" = "hdfc bank") and stay in the order of your sheet. Months after today are dimmed and can't be filled.
- Stored per login (`dividend-ledger.json`); not sent to Ask AI. Lint now covers this screen too, and the perf baseline is refreshed for `/api/divledger`.

## v5.69.1: Muhurat watchlist

- **Muhurat picks → 👀 Watchlist:** a shortlist of stocks you're considering for the next Diwali.
  - Each stock shows today's price, the change since you added it, how far it is from your **buy-below** price (✅ when at or under it, sorted first), how far it is below its 52-week high (from saved closing prices), and the valuation status and buy zone from your main watchlist when the stock is in it. It also shows your **planned amount** and about how many shares that buys at today's price.
  - Cards show the next Muhurat date and days to go, how many stocks are at their buy-below price, and the total planned against that year's budget (flagged when over).
  - **✓ Bought** moves a stock into that year's picks, with quantity and price prefilled from the planned amount and today's price. ✎ edits and ✕ removes.
- Watchlist stocks get prices and closing history like the picks.

## v5.69.0: Diwali Muhurat picks

- **New screen: 🪔 Muhurat picks** (Your portfolio). It tracks the stocks you buy each Diwali in the Muhurat session and hold for 10–20 years. Entries are made by hand; nothing is sold here.
  - **Year tabs** (2026, 2025, …) plus **All years**, and **+ Another year** for older Diwalis.
  - **Each pick:** quantity, buy price, buy date (defaults to that year's Muhurat date; NSE dates 2016–2026 built in), today's price, worth, gain, and **CAGR** with how many years the money takes to double at that rate. CAGR shows only once a pick is a year old, because a few months annualised is misleading. Until then it shows when the pick turns long term. Edit or remove a pick at any time.
  - **Each year:** invested, worth today, CAGR, and the **same money in Nifty** (NIFTYBEES) from the same day, with how far ahead or behind you are. NIFTYBEES's price that day comes from saved closing prices, or you can type it in the year's ⚙ settings, along with the Muhurat date and an optional budget.
  - **All years:** total invested and worth, **XIRR** across every year's buys, winners, the best compounder, and each Diwali side by side (click a year to open it).
- **Prices:** Muhurat stocks join the regular price refresh and daily closing prices, like your watchlist and holdings. A stock never priced before gets one quick try (up to 1.5 s) when the page opens.
- Picks are stored per login (`muhurat.json`) and never sent to Ask AI. Perf baseline refreshed for `/api/muhurat`.

## v5.68.2: click a figure to see its sales

- **Tax view → P&L across all your brokers:** click any figure in an account's row (sales, intraday, short term, long term, other assets, realised, charges, net) to jump to **Every sale** filtered to that account and type. The heading shows the filter, with **show all** to clear it. The "All brokers" row works the same way across accounts. The type filter gains **All sales** and **Other assets**.
- Click **Unrealised** to see the open positions behind it: from the broker's report where it lists them (Dhan's P&L report), else it goes to My holdings.
- **Lint now also checks the screens that load on demand** (Tax P&L, Swing book, Opportunity fund…), not only the scripts loaded at start. It caught a duplicate name in this release before it shipped.

## v5.68.1: Dhan P&L Report

- **Dhan → Reports → P&L Report (.xls)** now imports. Unlike the "Realised P&L" file, it states its date range and lists open positions.
  - **Realised per stock:** the cost of what was sold is taken as the sale minus Dhan's realised P&L (its FIFO). The segment's charges are shared across the stocks, so the net matches Dhan's.
  - **Open positions** (quantity, average price, closing rate, unrealised P&L) now set the **Unrealised** figure for the Dhan account in the Tax view, from the file instead of synced holdings. They also appear as open positions in the Swing book (at today's price when known, else the file's closing rate) when no buy trades for that account are on file.
  - Importing it replaces an earlier Dhan report for the same year. Name, UCC, phone and email are not stored.

## v5.68.0: Swing book (brokers)

- **New screen: 📗 Swing book (brokers)**, next to Swing trading. It's built only from your brokers' records: imported tax P&L reports (Zerodha, INDmoney, Dhan, used as they are), tradebooks, Dhan's trade history, the daily pick-up, and trades you add here. The old Swing trading journal is left as it is and not read; it will be retired later.
  - **Cards:** swing P&L for the year (before and after charges), win rate, average win and loss, profit factor, average hold, best and worst trade, tax on these trades, and open swing positions.
  - **Month by month** bars. Dhan's dateless report is counted in the totals but not in a month.
  - **📂 Open swing positions:** shares bought in the last 12 months that the trades on file show you still hold, at today's price, with the date each turns long term.
  - **✅ Closed swing trades:** every short-term and intraday sale of stocks and ETFs. You can filter by account, wins, losses, intraday or stock. Long-term sales, mutual funds, debt ETFs and US stocks are left out.
  - **By account** P&L and win rate.
  - **⬆ Import tax P&L or tradebook** right here. **+ Add a trade** for a fill the broker's file doesn't have yet: it goes into the same tradebook the Tax view uses, so both always agree, and you can remove it later.
- **Tax view:** "Unrealised" is marked * as the one figure not from your files. It is what each account holds now (synced from the broker) at today's price, and it's not part of tax. Nothing in the Tax view comes from the swing journal.
- Perf baseline refreshed for the new `/api/swingbook`.

## v5.67.0: swing journal matched to your brokers

- **Tax comes from your brokers, never from the journal you type.** The **🧾 Tax to pay** strip, the payments dialog, the long-term exemption left in "if sold now" and hold-or-sell, and Holdings clean-up now use the combined P&L of your brokers (tax P&L reports and trades on file), with cess. The journal's own estimate is only used while nothing from a broker is on file. The payments dialog also shows what the journal alone would have said.
- **Swing → 🔁 Match with your broker** checks every journal sale of the year against your brokers' records:
  - **Differ:** the same sale (same stock, within 3 days) with a different quantity, buy or sell price, or date. **Use broker's** (or all at once) sets the journal's prices and date to the broker's, and swing cash moves by the P&L change. When the quantity differs, partial sales are flagged for fixing in the Ledger.
  - **Missing from journal:** short-term and intraday sales at a broker that aren't in the journal. **Add** (or Add all), or **Hide** the ones that aren't swing. Long-term shares and debt ETFs are left out as investments.
  - **Only in journal:** sales no broker has, usually a typo in the date or stock, or an account whose report isn't imported yet.
  - Totals: journal P&L, swing P&L at your brokers, and the gap.
- Stocks match on NSE symbol or ISIN, so INDmoney's and Dhan's company names meet the journal's symbols. Dhan's dateless report is matched on each stock's total for the year.
- The combined P&L is kept for a minute per login (dropped on any tax change), so Swing's refresh stays fast. The perf baseline is refreshed for the new `/api/swing/recon`.

## v5.66.1: Dhan realised P&L report

- **Dhan → Reports → Realised P&L (.xls)** now imports like the Zerodha and INDmoney reports. It gives one total per stock (FIFO) with no dates. The segment's charges are shared across the stocks by turnover. Name, UCC, phone and email are not stored.
- **Short or long term:** Dhan's report has no buy dates, so the app splits each stock from your Dhan trades on file (⟳ Get trades from brokers) where it can. Otherwise the stock counts as short term, and **Mark long term** on its line changes it. Its lines show as "period total" and stay out of the month chart.
- Download it for the whole financial year (1 Apr to today), since the report itself doesn't say which dates it covers.

## v5.66.0: import brokers' tax P&L reports

- **⬆ Import tax P&L report** (Tax view, or the same Import button as tradebooks): the app recognises
  - **Zerodha** Console → Reports → Tax P&L (xlsx): every section (intraday, short and long term, debt ETF, non-equity, mutual funds), grandfathered taxable profit, per-trade charges, dividends, interest and F&O profit.
  - **INDmoney** → Reports → Tax report (xlsx): Indian stocks, ETFs, mutual funds (all brokers), US stocks (in ₹), dividends, intraday and F&O.
- **The broker's figures are used as they are** (its FIFO, grandfathering, expenses) for that account up to the report's last day. Sales after that come from trades on file (the daily pick-up). A newer report for the same account and year replaces the older one.
- **No double counting:** INDmoney's report covers mutual funds at every broker. A fund sold on the same day in both reports counts once; the screen says how many were matched.
- **Fuller tax rules** in Tax by person:
  - Other assets (debt and gold ETFs, debt funds, US stocks): short term at your slab rate, long term at 12.5% with no exemption.
  - Set-off: short-term losses reduce short-term gains (slab-rate ones first), then long-term gains. Long-term losses only reduce long-term gains, and what's left is shown as carried forward.
  - Intraday, F&O, dividends and interest are added to your income at **your slab rate** (a new setting, 0–30%).
- **Privacy:** the PAN and full name in these files are never stored. The PAN becomes a one-way key, so reports of the same person group together, and a family member's report gets their own first name as the holder. Folio numbers are dropped.
- The Excel for your CA adds the other-asset columns and a fuller tax-by-person sheet.

## v5.65.0: opportunity-fund ready list, automatic daily trade pick-up

- **Opportunity fund → 🛒 Ready list for the next step:** shows what you'll buy when Nifty reaches the next step (e.g. −10%), before the fall happens: your core fund and the Top 5 from What to do now, with amounts (or % shares if the fund size isn't set), today's price and buy zone. If there are no stocks yet, it explains where they come from (holdings, ♥ favourites and theme stocks in their buy zone).
- **Trades picked up automatically:** every weekday after 3:45 pm, today's trades are saved from every logged-in Zerodha account (Kite's read-only `get_trades`, which only gives today's trades) and the last week of Dhan trades. The P&L card shows when this last ran and any problem (e.g. "Zerodha login needed today").
  - **⟳ Get trades from brokers** runs it now; for Dhan it reads everything since last April.
  - Zerodha trades before today still need the Console tradebook, imported once.
- **No double counting:** trades are matched by the exchange's trade ID, so a trade picked up from Kite and the same trade in a later Console tradebook count once. Older imports without IDs are matched by their details.

## v5.64.1: stock card fix

- **Are FIIs and DIIs buying?** The summary lines (e.g. "FIIs raised their stake…") showed as overlapping text at the left edge. They used the same style name as the Swing income chart's dashed target line. They have their own style now, and the chart's line style only applies inside that chart.

## v5.64.0: cup and handle, momentum, idea alerts

- **Swing ideas: ☕ Cup and handle.** The scan looks for a rounded 12–35% dip over 6 weeks to 7 months that has come back to within 5% of the old high, then a short, shallow handle (1–5 weeks, in the upper half of the cup). The stock must also be above its 200-DMA.
  - The buy point is the handle's high. A breakout on volume becomes a trade plan; a stock within 3% under the buy point shows **Buy above ₹…** and scores lower until it breaks out.
  - Stop: under the handle low. Target: the cup's depth added to the buy point.
- **Swing ideas: 📈 Momentum above 200-DMA.** Stocks 5%+ above a rising 200-DMA, up 10%+ in 3 months and beating Nifty by 5%+, within 10% of the 52-week high and near the 20-day average (not stretched). Stop: under the 20-day average or the recent low.
- Both setups can be picked in the Setup filter and tested in **Backtest a setup**.
- **🔔 Alert me (Swing ideas):** after the daily scan, new ideas of the setups you pick (default: cup and handle, momentum) go to Alerts, and to Telegram if it's connected. You get at most one alert per stock and setup every 10 days, and only ideas above a minimum score.
- Saved chart scans are refreshed once, so the new patterns are found.

## v5.63.0: P&L across all brokers

- **Tax view → 📊 P&L across all your brokers:** profit booked in a financial year from every account together (Zerodha, Dhan, family accounts). It shows:
  - totals: realised, after charges, short term, long term, intraday and unrealised
  - a table by account with an "All brokers" total
  - tax per person (PAN): set-off and the ₹1.25 L exemption are applied once across all of that person's brokers
  - month by month, and every sale, which you can filter by account, type or stock
- **⟳ Get Dhan trades:** reads your Dhan trade history through Dhan's read-only `GET /v2/trades`. It starts from last April, with Dhan's own charges per trade. Running it again is safe.
- **Zerodha:** import the Console tradebook as before. CSVs from other brokers are recognised too, including column names like Trading Symbol, Transaction Type, Traded Qty, Traded Price and Product Type. F&O rows are skipped.
- **Correct matching:**
  - FIFO now runs per demat account: a sale in Dhan uses Dhan's shares.
  - A buy and sell of a stock on the same day in one account is counted as intraday, which is taxed at your slab rate, not as short-term gain.
- **Whose accounts are these?** Name the person for each account so a spouse's or parent's account gets its own exemption.
- **⬇ Excel for your CA:** four sheets: by account, tax by holder, trades, and by month.
- Charges for trades without them (Zerodha tradebooks) are estimated from Zerodha's published rates. Grandfathering and F&O are not covered. Check against each broker's tax P&L before filing; this is not tax advice.
- Perf baseline refreshed for the new `/api/tax/pnl` page.

## v5.62.0: what to do when the market moves fast

- **What to do now** gets a playbook for sharp moves. When Nifty is up 2% or more in 2 days (or 3.5% in 5 days), a "The market just ran up" card shows Nifty's 1, 2 and 5-day change, four steps for your money, and your stocks sorted into four groups:
  - **Still at a fair price:** good businesses in or near their buy zone that didn't run with the market. This is where new money goes.
  - **Swing: breakouts:** breakouts, 52-week highs and pullbacks with a swing score of 50 or more, each with an entry, a stop and a target.
  - **Book some profit:** holdings now far above their buy zone after a big gain. Sell 20–30% and keep the rest.
  - **Don't chase:** stocks you like that just jumped. Each one shows the price to wait for.
- A sharp fall shows the mirror card, pointing to the Opportunity fund. On a normal day a single line says there's no sharp move.
- Prices use the saved daily closes plus today's live price. Rule-based, not advice.

## v5.61.0: Opportunity fund (dip-buying plan)

- **New screen: Main → 📉 Opportunity fund.** Money kept aside in an arbitrage or liquid fund for market falls, invested in steps as Nifty (NIFTYBEES) falls from its 1-year high. By default that's 33% at −10%, 33% at −15% and 34% at −20%; the steps are editable.
- **Shows:**
  - how far Nifty is below its high (live when available), on a gauge with the steps
  - the fund size, what's been invested this cycle and what's left
  - **Invest now:** the amount due once a step is reached
- **Where it goes:** 50% to your core fund (Parag Parikh Flexi Cap by default), the rest split equally across the Top picks from **What to do now**, with each stock's price and buy zone.
  - **✓ Invested** records each line; there's also a log of everything put in.
- **Alerts:** a notification (and Telegram, if set up) the first time each step is reached. The steps reset when Nifty is back within 3% of its high, or with "Start a new cycle".
- Private to your login (`opportunity.json`). Perf baseline refreshed for the new `/api/opportunity`.

## v5.60.0: Monthly contributions on Net worth lines (EPF, PPF, RD…)

- **"↻ Adds every month"** on any hand-entered asset in Net worth: monthly contribution, day of the month, and interest % a year. When the interest box is empty, typical rates are used: EPF 8.25%, PPF 7.1%, NPS 10%, FD 7%, bonds 7.5%.
- **The line grows by itself.** On each contribution day the amount is added and interest compounds monthly; the invested amount rises too. PPF stops at ₹1.5 L per financial year. The list shows "↻ +₹37,000/mo", and the edit form shows what was added and the interest since the value was entered.
- **Correct it any time from your passbook:** saving a value restarts from that balance, so nothing is counted twice. The stored balance is never changed by the automatic additions; they're worked out when the page is read.
- **Bucket strategy / Till you retire** take that monthly amount for the line automatically ("auto in Net worth"), unless you typed your own.

## v5.59.0: Chart price axis, 1D charts without Angel candles, company info on the stock card

- **Chart price axis is back.** The app's table and cell styles were also applied to the chart library's own internal layout, which pushed the right-hand price scale (and the last date) out of view. They no longer apply inside the chart.
- **1D / 1W / 1M charts without Angel One candles.** When Angel One has no candles for a stock (or isn't connected), intraday charts now fall back to Yahoo's 5-minute, 15-minute or hourly bars (about 15 minutes late). Before, they showed "No price history". The footer says which source was used.
- **Stock card: new company section** (loads on demand; public data, shared cache):
  - 🏢 **What the company does:** Screener's About and key points.
  - 📦 **Orders and filings:** order wins from the last year (with ₹ Cr values) and recent NSE announcements, with order-related ones marked and PDF links.
  - 📰 **Latest news:** Google News headlines with source and age.
  - 🏦 **Are FIIs and DIIs buying?** The quarterly shareholding table (Promoters / FIIs / DIIs / Government / Public, last 6 quarters, change on the quarter and the year), in plain words, plus the mutual funds in your Fund X-ray library that hold the stock.
  - ⚖️ **Buying or selling pressure:**
    - 20 / 50 / 200-day averages
    - heavy-volume down vs up days in the last 5 weeks
    - volume on down vs up days
    - 3-month strength against Nifty
    - the institutions' last quarterly move
- `/api/stock/info?symbol=` never waits more than 1.5 s, and only the first time; after that it answers from cache and refreshes in the background. Perf baseline refreshed for it.

## v5.58.0: Fix the buy price of a sold swing trade

- Every **Buy** row in the Swing ledger now has ✎, including buys that were already sold (they showed "—" before).
- **Fully sold buy:** fix the price or date. Each closed trade with shares from that buy gets the new lot price. Its average buy price, booked P/L, P/L %, holding period, tax view and swing cash are recalculated, and other buys of the same stock are untouched. Quantity can't change here; reopen the trade to change it.
- **Partly sold buy:** the existing edit (quantity, price, date, delete) now applies a new price or date to the sold shares too, so the buy stays one row.
- The date can't be after the sale or in the future.

## v5.57.0: Expenses export & import (CSV / Excel)

- **⬇ Export** in Monthly expenses: this month, this financial year or everything.
  - **Excel:** four sheets: Spends, Budget, Income, Settle up.
  - **CSV:** one file with a Section column: Spend / Budget / Income / Payment.
  - Includes done ticks, actual invested amounts, shared spends ("Shared with", "Who owes", "Their part") and payments.
- **⬆ Import** reads the same format back, or any plain sheet with a header row: Date, Item, Amount, Paid by, Category, Note.
  - Dates: 05-10-2026, 05/10/2026, 2026-10-05, 5 Oct 2026 or Excel dates.
  - Files: .xlsx, .xls or .csv.
  - **Add** (default): spends already in the app (same date, item, amount, paid by) are skipped; budget and income lines with the same name are updated.
  - **Replace:** each month in the file is replaced by the file's rows.
  - A preview shows new and duplicate rows per month, and rows that couldn't be read, before anything is saved.
  - New payment methods are added; categories are guessed when blank; a name in "Paid by" (e.g. Sophia) counts in Settle up as usual.

## v5.56.0: Invest plan — done ticks and actual amounts

- **✓ Done column** on every Invest plan line (and on budget investment lines not in the plan). It stays in step with the Budget's done tick, both ways.
- **"Actually invested" amount** per line: leave it empty when it went as planned, or type what really went in. Short or extra against the plan is shown.
- **New summary card: "Actually invested · n of m done"**, with the % of the plan and how much of this month's money hasn't been invested yet. The total row shows actual vs plan.
- A tick without an amount counts what your budget line says (else the plan's amount).

## v5.55.0: Invest plan (Monthly expenses)

- **💡 Invest plan** section in Monthly expenses: income − average spending (− an optional buffer) = what you can invest each month.
- **The split:** fixed lines come off first: yearly-expenses liquid fund ₹15k, PPF ₹12.5k, crypto ₹2k. The rest is shared out 30 / 10 / 10 / 15 / 15:
  - Parag Parikh Flexi Cap
  - UTI Nifty200 Momentum 30
  - Kids education (Nifty 50 index)
  - IND Stocks (buy zone only)
  - US Stocks (VOO / QQQ)
- **Comparison with today's budget:** each line shows plan, %, today and the change. Budget lines the plan replaces are listed, with the money "with no job yet" and the equity share.
- **✎ Edit lines:** names, fixed ₹ or share of the rest, type and why. **Use in my budget** writes the lines into this month's investments (and the standard monthly budget if ticked); needs and wants are untouched.
- **Bucket strategy matching:** a budget line named after a fund ("Parag Parikh Flexi Cap", "UTI Nifty200 Momentum 30") now feeds that fund only, not every equity fund by size.

## v5.54.0: Swing income tracker

- **💰 Swing income** card at the top of Swing. It compares your booked profit with a monthly income target: ₹1 L after tax by default, editable.
- **What it shows:**
  - This month so far against the target before tax (short-term gains tax of 20% + cess taken into account).
  - A 12-month chart: months that hit the target in dark green, losing months in red.
  - Average month before and after tax, and months at target out of months tracked.
  - Win rate, trades a month, average holding period, average win and loss, how much bigger wins are than losses, and profit per trade.
  - Current and worst losing streak, and the deepest dip.
  - **The swing capital your own results say the target needs**, against what you have (cash plus open positions).
- **Tells you plainly** whether it's too early to judge (fewer than 20 trades or 6 months), on track, profitable but short, or losing money.
- Loads only when you open Swing. Perf baseline refreshed for the new `/api/swing/income`.

## v5.53.0: Instant live prices

- **Prices change in place, like a trading app.** With Angel One live, each new price is written straight into the screen about half a second after Angel sends it. A green or red flash shows the move up or down.
- **Where:** My holdings (price, current value and P/L), the Watchlist table, Favourites (price and day %), and Swing (positions and watchlists).
- **Totals and verdicts** refresh with a full redraw every 30 s while the feed is live. That was every 10 s, and it was the only way prices used to update.
- **Faster pipeline:** Angel ticks are passed on every 0.5 s (was 1 s; `ANGEL_FLUSH_MS` to change it). The page batch went from 0.3 s to 0.15 s.
- The page now also gets live prices for ❤ favourites, watchlists and Long-term theme stocks.

## v5.52.0: Settle up (Monthly expenses)

- **🤝 Settle up** section below Daily spends. It tracks money between you and family or friends, for example Sophia.
- **Spends paid by a person** count as "you owe them" automatically: their name as Paid by, as in your sheet's Sophia column.
- **When adding or editing a spend,** pick "Sophia paid · I owe" or "I paid for Sophia · owes me". Edit (✎) can also split it, e.g. half.
- **Record a payment** ("I paid Sophia" / "Sophia paid me"), or settle the balance in one click.
- **Shows, per person:**
  - this month's lists both ways, with payments
  - this month's net
  - the **overall balance carried across months**: "You owe Sophia ₹X" or "Sophia owes you ₹X"
- People come from payment methods that are names, or a list in ⚙ Settings.

## v5.51.0: Bucket strategy — Till you retire

- **📈 Till you retire** card in Bucket strategy. Each line in Safety, Short term, Long-term growth and Retirement is grown month by month until your retirement age, using what you add each month and its expected return. Today's contributions stay the same unless you set a yearly increase.
- **Per line, editable:**
  - "Adding / month" starts from your Monthly expenses plan. PPF goes to PPF, EPF / VPF to EPF, NPS to NPS, arbitrage / liquid to those funds, and MF / SIP to your equity funds (split by size).
  - "Return % a yr" starts from typical rates: EPF 8.25%, PPF 7.1%, NPS 10%, arbitrage 6.5%, hybrid 9.5%, equity 12–14%, and so on.
  - Clear a box to go back to the tracked or typical number.
  - The bucket tables show the value at your retirement age for each line.
- **Card shows:**
  - value at retirement, also in today's money
  - what you put in, and the growth on top
  - a stacked chart by bucket at Now, 1, 3, 5, 10, 15, 20 years and retirement
  - the same as a table, with ages
- PPF deposits stop at ₹1.5 L a year. Plan lines with no matching net worth line are listed so you can add them. Age and retirement age are shared with the FIRE planner.

## v5.50.0: Live-price status for Angel One

- **Integrations → Price sources** now opens with a "⚡ Live prices from Angel One" card. It shows whether the live feed is Live, Waiting for the market, Angel One not logged in, Off, or has a Problem. It also shows how many of your stocks it follows, how many price updates arrived and when the last one came, and what to do when it isn't live.
- **Long-term theme stocks** are now on the live feed and in the regular price refresh, alongside holdings, swing positions, watchlists and favourites.
- `/api/prices/status` → `stream` adds `why` (market-closed / no-account / ok / error), `checkedAt` and `instruments`.

## v5.49.0: Weight in My holdings

- **Weight column** right after the stock name: each holding's share of the current value, with a bar scaled to the biggest holding. It is worked out per tab, so "All accounts" and each account have their own weights. Holdings at 10% or more show in amber. Click the header (or Sort → Weight) to rank by it.
- **Concentration summary** above the table:
  - the biggest holding, Top 5 and Top 10 share, and how many stocks make up 80% of the value
  - weight by sector
  - a warning when a stock is 10%+ or a sector is 30%+ of the portfolio
- On phones the weight shows next to the value and P/L at the top of each card.
- Speed: the US stocks screen now loads when you first open it. The first page load drops from 899 KB to 862 KB compressed (budget 900 KB).

## v5.48.0: What to do now

New screen at the top of the menu (Main → 🚦 What to do now). It gives one call per stock across your holdings, ❤ favourites and Long-term theme stocks, so you don't have to piece it together from Focus list, Holdings clean-up, Swing and Themes.
- **Market mood** from Nifty (NIFTYBEES in the daily swing scan): healthy / mild dip / weak / bear.
  - In a weak or bear market, long-term buys are split into 3 parts (now, −5%, −10%).
  - The ranking also leans to quality and to stocks holding up better than Nifty.
- **One lane per stock:**
  - 🟢 Long-term buy now: quality ≥ 55 and a fair price.
  - ⏳ Long-term wait for price: shows the price to wait for and how far away it is.
  - ⚡ Swing trade: a chart setup on a stock that isn't a keeper, with entry / stop / target.
  - ✋ Hold, don't add.
  - ✂️ Trim / exit: from Holdings clean-up.
  - Skip.
- **🏆 Top 5 to focus on now:** best long-term buys from your own list, at most 2 per sector. Add "Money to invest now" to see the split, and a "Next to watch" list of good businesses nearest their buy zone.
- Private to your login; uses saved data only (no outside site on the request). New module `nowcall.mjs`.

## v5.47.0: FIRE planner

New screen in the menu (Your portfolio → 🔥 FIRE planner). It is built from your own numbers and private to your login. It is never sent to Ask AI.
- **Inputs:** spends and investing come from Monthly expenses (last 6 months). Plan lines named PPF / EPF / VPF / NPS count as PF; the rest count as equity. What you hold comes from Net worth / Bucket strategy. Override anything; amounts accept 1.2L, 50L, 10Cr.
- **Your rules, month by month:**
  - New money fills a 36-month arbitrage reserve first. The reserve grows with inflation. You can choose what share of new money goes to it.
  - PF-type money goes to PF until ₹50 L, then to equity (or keep adding, for mandatory EPF).
  - Everything else goes to equity. Anything above the reserve moves to equity once a year.
- **Shows:**
  - When you reach FIRE (Lean / regular / Fat / Coast).
  - Milestones from 1 Cr to 100 Cr with age, year and today's value.
  - A log-scale chart.
  - What it takes to stop working by a chosen age.
- **Get there faster:** each lever ranked by how many months it saves for your targets and FIRE:
  - Invest more.
  - A higher SIP step-up.
  - Spend 10% less.
  - 1% lower costs.
  - A smaller reserve, or filling it with half your new money.
  - The PF cap.
  - Halving your top discretionary spends.
- **Also:**
  - The monthly SIP needed to hit each target 3 or 5 years sooner.
  - Return sensitivity (equity ±2%).
  - A year-by-year table.

## v5.46.0: Arrange the menu

- **✎ in the menu header** turns on arrange mode. Drag any item to a new place, inside its group or into another group. On a phone, use ▲▼ instead (at the edge of a group they move the item into the next group).
- **☆ pins an item** to a **⭐ Pinned** group at the top of the menu. ★ unpins it, and it goes back to its own group.
- **👁 hides an item** you don't use. Hidden items show faded while arranging, so you can bring them back.
- **Reset** puts the default menu back. **Done** saves.
- **Saved to your login** (`/api/ui/menu`, `menu.json` in your own folder), so your phone and laptop show the same menu. Each login arranges its own. A copy is kept in the browser so the menu is in order before the server answers.
- Items added in later versions appear in their default group until you move them.
- Perf: the baseline was refreshed for the new `/api/ui/menu` page. First page load is now 896 KB compressed (budget 900 KB).

## v5.45.1: Money Map in lakh and crore
- Every amount in the Money Map (and the Details sheet) has a lakh / crore label beside it (₹30.60 L, ₹1.41 Cr). The label is a formula, so it follows when you change the number.
- Amounts use Indian digit grouping (₹1,40,74,230); the spending side shows "-" for nothing; NET SURPLUS / (DEFICIT) keeps its sign as (₹1,06,565).

## v5.45.0: Money Map download
- Monthly expenses → **⬇ Money Map**: the month as an Excel file in your Money Map layout. Responsible spending (rent + maintenance, utilities, groceries, domestic help, car, mobile, insurance, child education, EMIs, elderly care, family, transport) and bonus spending (food delivery, dining out, entertainment, subscriptions, gadgets, grooming, clothing, fitness, travel, other) on the left. Monthly investments (SIPs, direct equities, EPF / PPF / NPS, FD / RD, crypto, gold, emergency fund), savings spent and the current portfolio (from Net worth) on the right.
- Blue numbers come from the app; the orange TOTAL rows and NET SURPLUS / (DEFICIT) are live Excel formulas, so you can still change any number.
- Choose actual spends (Grocery, Milk, Petrol… from Daily spends) or the budgeted amounts.
- A **Details** sheet shows where every number came from (budget line, daily spend, net worth line), with your income; a **Spends** sheet lists the month's spends. Prints on one page width.
- New API: `GET /api/expenses/money-map.xlsx?month=YYYY-MM&basis=actual|budget` (per login).

## v5.44.1: standard monthly budget
- Monthly expenses: tick **"Make this my standard monthly budget"** when you edit or paste a budget, and every new month starts with those fixed lines (rent, maintenance, maid, SIPs, PPF…) with their amounts and banks, nothing ticked as done. One-off costs go in Daily spends as they happen.
- "Reset this month to it" puts a month's budget back to the standard lines; ⚙ settings can remove the standard budget.
- Pasted lines named Additional / Credit card stay in the Unplanned group even when marked WANTS.

## v5.44.0: bucket strategy for your net worth, and a monthly expense tracker
- **Bucket strategy** (Your portfolio → 🪣): your net worth split into four buckets.
  - **Safety:** bank, FDs, liquid / arbitrage / overnight funds. Sized in months of expenses (default ₹1 L a month, at least 12 and at most 36 months = ₹36 L): it says when to top up and how much above the cap could move to growth.
  - **Short term:** balanced advantage / hybrid / flexi-cap and debt funds, PPF: for goals like the house or the kids' education.
  - **Long-term growth:** stocks, small / mid / large-cap and other equity funds, US stocks, crypto, gold.
  - **Retirement:** EPF, NPS.
  - Every line is placed automatically (funds by their category from the NAV data, else by name); move any line with its menu, or leave it out (your home, a car). Tag lines with goals (House, Kids education, your own) with a target and year to see progress. Optional target % per bucket.
- **Monthly expenses** (Your portfolio → 💸): per month, your income and budget (needs / wants / investments / unplanned, which bank, done ✓) and a daily log of spends (item, amount, how you paid: Pluxee, GPay, credit card, a family member…, and a category guessed from the item that learns from your corrections).
  - Paste straight from your spreadsheet: the budget block (Rent 47500 HDFC Expense NEEDS DONE…) and the daily list with Pluxee / Gpay / Credit Card columns.
  - A new month starts from the last month's budget. Budget vs spent for Grocery / Milk / Petrol (which category counts against which line is editable).
  - **Year (April–March):** income, budget, savings and day-to-day spends by month, every category by month, top categories, payment methods; download every spend as CSV.
  - The safety bucket shows your tracked monthly spending next to the amount it is sized on.
- Both are private to your login (other accounts can't see them) and are not sent to Ask AI.
- The styles of the screens that load on demand (Holdings clean-up, Long-term themes, Fund review, Bucket strategy, Monthly expenses) moved to `screens.css`, loaded with the first of them: the first page load is 17 KB smaller.
- New APIs: `GET /api/buckets`, `POST /api/buckets/save`, `GET /api/expenses?month=`, `GET /api/expenses/year?month=`, `GET /api/expenses/export.csv`, `POST /api/expenses/{start,entry,entry-delete,plan,plan-done,paste,settings,month-delete}`. Perf: the new GET APIs added; baseline refreshed.

## v5.43.0: Fund review (keep / build / exit), and free AI providers for Ask AI
- **Fund review** (Your portfolio → 🩺): one call per mutual fund you hold — **Build, Keep, Hold (don't add), Exit / switch** or **Review** — with every reason:
  - 1, 3 and 5-year returns from the fund's NAV history (mfapi.in, public data, cached for everyone and refreshed daily) against the index its category follows (Nifty 50 / 500 / Midcap 150 / Smallcap 250);
  - overlap with your other funds (X-ray): a fund that is mostly a copy of a better one you hold is the one to fold; two funds in the same category: keep the stronger;
  - what it holds through this app's valuation (share in buy zones / expensive, weighted P/E), and how much is in stocks you also own directly;
  - a fund under 3% of your fund money when you hold many;
  - a big change in its portfolio since the last month's X-ray.
  - **Bulk-buy zone:** NAV 10% under its 52-week high (strong at 20%) for funds you keep or build, with alerts (bell, phone, morning brief).
  - **Needs your review:** funds new in your portfolio, without an X-ray, with an old X-ray, whose portfolio changed a lot, or that the review says to exit.
  - **Funds to consider:** funds in the shared X-ray library you don't hold, least overlapping with yours.
  - Exit / switch always reminds you of exit loads and capital-gains tax first.
- **Ask AI with other providers:** besides Claude, pick Google Gemini (free tier), Groq (free tier), OpenRouter (free models), OpenAI (paid API), Ollama on your own computer (free and private) or, for the owner, any OpenAI-compatible server. The key is checked by listing the provider's models, stored encrypted and left out of backups; the same privacy-limited snapshot and tools are used. ChatGPT's app itself has no API, so it can't be connected directly.
- Ask AI has a new **fund_review** tool, so questions about your mutual funds use the review above.
- New APIs: `GET /api/mf/review`, `POST /api/mf/review/settings`, `POST /api/ai/provider`, `POST /api/ai/provider-key-remove`. Env: `MFAPI_BASE` (NAV history source), `AI_BASE_<PROVIDER>` (override a provider's address). Nifty Midcap 150 added as a benchmark (Returns vs index too). Perf: `/api/mf/review` added; baseline refreshed.

## v5.42.2: reorder long-term themes by drag and drop
- Long-term themes: drag a theme table by its ⠿ handle, or drag the tiles at the top, to change the order (for example Dividends and High growth above Growth). ↑ ↓ buttons beside ⚙ Edit do the same on a phone. The order is saved with your plan.
- The tiles at the top jump to their table when clicked (they no longer change the page address).

## v5.42.1: theme editor with one row per stock
- Long-term themes → ⚙ Edit: the stocks are now a list (company name and symbol, ✕ to remove) with a search box that suggests companies as you type. The best match is highlighted: Enter adds it, ↑ ↓ pick another, Esc clears the search (the dialog stays open).
- Symbols that are not a listed NSE stock (for example a typed `WAREEENERGIES` or `HINDUSTANCOPPER`) are marked ⚠ on the page and in the editor, and the theme can't be saved until they are replaced.
- Fix: a theme saved without a target share now gets its default (Growth 50%, Dividends 30%, Others 20%) instead of 0%.

## v5.42.0: long-term themes with bulk-buy alerts; one shared mutual fund X-ray
- **Long-term themes** (Your portfolio → 🧭): your long-term stocks in themes (Growth, Dividends, Others, or any names). Paste the columns straight from your spreadsheet (theme names on the top row); company names and short names (Sky gold, Maruthi, Kayne, waree energies…) are matched to NSE symbols for you to check.
  - **Bulk-buy signal** per stock: in the app's buy zone, or N% under its 52-week high (Growth 25%, Dividends 15%, Others 20% by default, editable), or (dividend themes) a dividend yield at or above your minimum (3% default). A dip alone does not count while the valuation still says Rich. **Strong** = below the buy zone, or in it after a big dip: the plan puts 1.5× your bulk amount there.
  - Each theme: target share of the plan, bulk amount per stock, what you already hold in it (all your accounts), and the price at which each stock becomes a bulk buy.
  - **Alerts** (bell, phone, Telegram) when a stock turns into a bulk-buy chance (once per 3 days per stock, again if it turns strong); the morning brief lists them too.
  - Stocks new to the app are tracked (not added to a watchlist) and valued in the background.
- **Mutual fund X-ray is shared by every account** on the app (stored in the shared data store / MongoDB): a fund's portfolio is fetched once and every family account can use it. Only the fund's stocks and weights are shared; which funds you hold, units, values and links stay in your own account. Only the account that added a fund, or the owner, can delete it. Existing per-account X-rays are merged into the shared library at startup (duplicates by ISIN / name become one; links follow), and so are X-rays in an older backup you restore.
- The Holdings clean-up and Long-term themes screens load the first time you open them (keeps the first page load under the 900 KB budget).
- New APIs: `GET /api/themes`, `POST /api/themes/save`, `POST /api/themes/paste`. Perf: `/api/themes` added; baseline refreshed.

## v5.41.0: holdings clean-up, trailing stops, backtests, results by setup, morning brief
- **Holdings clean-up** (Your portfolio → 🧹): one call per stock you hold — **Keep, Add, Trim or Exit** — with every reason listed. It starts from the holding's stance (valuation, buy zone, thesis, your rating, weight) and adds: the long-term trend (price vs a rising / falling 200-day average), how much you already own through your mutual funds (X-ray), the tax if you sold today (short / long term, and "wait N days until these shares turn long-term"), losses that would cancel short-term gains booked this year, and tiny positions (under ₹5,000 or 0.3%) to build up or let go. Uses saved data only.
- **Automatic trailing stop-loss** (Swing → 🪜 on a position): N × ATR under the highest price since you switched it on (default 2), or the 20-day low. It only moves up, never above the price, and every raise is recorded. You now get an alert when the price comes **near** the stop (as well as when it hits it), checked on each live price update and every 5 minutes.
- **Backtest a setup** (Swing ideas → 🧪): the 52-week-high breakout (or pullback / breakout / bounce) on ~5 years of daily prices of your own stocks, with the scan's exact rules; bought at the next open, sold at the stop, target 1 / 2, a trailing stop or after max days, costs taken off. Shows win rate, average gain and loss, days held, worst losing streak, drawdown, profit factor, by year and by stock. Runs in the background.
- **Swing results by setup:** the journal's "By setup" table now shows average win, average loss, days held and profit factor. Stocks bought from a swing idea or the dip list are tagged automatically; older trades are tagged from their notes. New setups: 52-week high breakout, Order win.
- **Morning brief:** a card on Home (open in the morning, one line later in the day) and the Telegram morning digest (now 9:00 am) add holdings and watchlist stocks in the buy zone, last session's big moves (4%+) in your holdings, order wins for your stocks, and trailing stops raised.
- New APIs: `GET /api/holdings/review`, `GET /api/brief`, `GET|POST /api/swing/backtest`, `POST /api/swing/trail`. All per user; brokers stay read-only.
- Perf: the three new GET APIs are in `npm run perf`; the baseline was refreshed (`--update`) to add them.

## v5.40.0: Breeze and Breeze night (broker-terminal style)
- 🎨 menu → Full redesigns adds **Breeze** (light) and **Breeze night** (charcoal): the calm look of a trading terminal you keep open all day — plain white page, a soft blue for the active tab, buttons and menu item, a slim header, small grey upper-case column names, tight rows and small corner radii; green / red only for gains and losses. Menu on the left with labels (Layout → Menu side changes it). Works with Compact density for even tighter rows.
- Its own name and colours (no broker names, logos or exact brand colours).

## v5.39.0: more logos, and Sage / Regal / Mono redesigns
- **Logos for more companies.** Besides Wikidata, the app now uses the company website it already learns while fetching fundamentals (Screener's company links, Yahoo's company profile). Companies that showed initials before are looked up again once their website is known.
- **Add a missing logo yourself:** click a badge that shows initials, type the company's website (e.g. `lemontreehotels.com`) and its icon becomes the logo (kept for everyone on this server; remembered for later look-ups).
- 🎨 menu → Full redesigns adds:
  - **Sage:** calm muted green on warm off-white, soft rounded cards.
  - **Regal:** deep navy and gold, a private-banking feel (dark).
  - **Mono:** black and white only, hairlines and big bold numbers; colour only for gains and losses.
- Checked: logo column, menus and badges in all 19 themes, wide screen and phone.

## v5.38.2: folded menu closes after you pick a page
- With the menu folded to icons, clicking a page left the menu expanded over the screen (the clicked item kept focus, which counted as "in use"). Now the menu opens while you point at it or move through it with the keyboard, and folds as soon as you pick a page or move the pointer away — in every theme and on either side. "Labels" / 📌 still keeps it open.

## v5.38.1: account recovery from the server
- `node scripts/reset-password.mjs` with no username lists every account (owner, disabled, two-step on, last sign-in), for when you forgot the username too.
- `--reset-2fa` also switches off two-step sign-in (lost phone and recovery codes); it is recorded in that account's sign-in history.
- The script now reads the app's `.env` (MongoDB address, `SECRETS_KEY`), so it works on the same data as the app. Docker: `docker compose stop app`, run it with `docker compose run --rm app node scripts/reset-password.mjs …`, then `docker compose start app` (restarting also clears a wrong-password lock-out).

## v5.38.0: security — encrypted broker secrets, two-step sign-in, content security policy
- **Broker secrets encrypted at rest.** Broker API keys, PINs, TOTP secrets, broker session tokens, Kite / broker MCP logins, the Telegram bot token and the sign-in authenticator secret are stored encrypted (AES-256-GCM, random IV per write), on disk and in MongoDB. The rest of the app is unchanged: the storage layer seals on write and opens on read. Existing plain files are sealed on the first start.
  - Key: set **`SECRETS_KEY`** in `.env` (long random string, kept outside the database) — see `.env.example`. Without it the app generates a key and keeps it in the data store (better than nothing, but a full copy of the data includes it). Setting `SECRETS_KEY` later re-seals everything automatically and removes the stored key; no need to log in to brokers again.
  - A file that can't be decrypted (key changed) reads as "not saved": log in to that broker again; never garbage.
  - The key file and the 2-step secret are never included in backups.
- **Two-step sign-in** (👤 → Two-step sign-in): after the password, a 6-digit code from an authenticator app (Google / Microsoft Authenticator, Authy, 1Password…). Scan the QR code (or type the key), confirm with a code, and save the 8 one-time recovery codes. A code can't be reused; wrong codes count towards the 15-minute lock-out and appear in Sign-in activity. Turning it off needs your password and a code. The owner can reset it for someone who lost their phone (it shows in their sign-in history). QR codes: qrcode-generator 1.4.4 (MIT, `public/vendor/`, loaded only when setting up).
- **Content Security Policy** on every page: scripts only from this app (the one inline theme script in the page head is allowed by its hash), no plugins, no framing, data only to this server, fonts only from Google Fonts. Also `Permissions-Policy` (no camera / mic / location / payment) and `Cross-Origin-Opener-Policy`. The last inline `onclick` / `onload` handlers were removed. Checked: no policy violations on any page.
- **👤 → Security check**: HTTPS, two-step sign-in, encryption of secrets, whether the key is kept apart from the data, read-only brokers, private data — with what to fix.

## v5.37.1: logo no longer covers the stock name
- With Layout → Density → Compact, the compact cell padding overrode the space kept for the logo, so the badge sat on top of the first letters of the name and ticker. The logo column now keeps its room in both densities, every theme, and on phones (checked across all 16 themes).

## v5.37.0: Saffron, Onyx and Chilli redesigns; better logos
- 🎨 menu → Full redesigns adds three looks built on the Clean layout (menu with labels on the left, airy cards):
  - **Saffron:** warm orange and cream, a soft orange glow behind the header, orange buttons and active tabs, orange top edge on the summary tiles.
  - **Onyx:** deep black, white pills for the active choice, mint-green gains, black-to-charcoal cards.
  - **Chilli:** a bold red header band with white text over light, airy cards; red buttons and active tabs.
  - Original looks with their own names (no brand names, logos or exact brand colours).
- Fixed: the "Coming up for your stocks" card on Home stayed white in dark themes.
- Logos: also try each company's own high-resolution app icon (`apple-touch-icon.png`) before the small site icon, and skip icons under 24 px (the "no icon" globe), which look worse than initials.
- Logos: on phones the logo stays inside its card (it could float to the top of the page).
- 🎨 menu → Layout → Logos now shows how the lookups are going: how many found, how many show initials, and the last problem (for example Wikidata unreachable). Also `GET /api/logos/status`.

## v5.36.0: company logos beside every stock
- Every stock row that gets a ♡ (Value a stock, watchlists, holdings, swing, favourites, ideas, order wins…) and the Value a stock card now show the company's logo to the left of its name and ticker.
- Until a logo is found, or when a company has none, the row shows the company's initials in a coloured badge (each company keeps its own colour).
- Where logos come from: the server looks each company up on Wikidata (by ISIN from NSE's list, else by its NSE / BSE ticker, Indian companies only), then downloads a small picture: the logo file on Wikimedia Commons, else the icon of the company's own website. Lookups run in the background, 40 companies at a time, and pause if Wikidata asks.
- Privacy: the browser only loads logos from this app (`/api/logo/SYMBOL`, login required). No outside site sees which stocks you look at; the server's lookups carry no account information.
- Safety: only PNG / JPEG / GIF / WebP / ICO images up to 80 KB are kept (never SVG or HTML), served with `nosniff` and a no-content CSP.
- Cache: shared `logos.json` in the data folder; found logos are kept 90 days, "no logo" for 21 days.
- 🎨 menu → Layout → **Logos**: Logos (default), Initials, Off.
- `LOGOS=0` turns the outside lookups off (rows then show initials).

## v5.35.0: Clean redesign and layout options
- 🎨 menu → **Full redesigns** now has **Clean** and **Clean night**, next to Terminal, Glass, Editorial, Vibe and Vibe night. Clean is a calm white dashboard: soft grey page, white cards with hairline borders, near-black type, a black pill for the active choice, green / red only for gains and losses, no dark table headers, quiet grey menu icons with labels, and the menu on the left.
- 🎨 menu → **Layout** (works with every theme, remembered per browser, applied before the page draws):
  - **Menu side:** Auto (the theme decides: Clean → left, others → right), Left, Right. Also moves the drawer on tablets.
  - **Menu:** Icons (folded, opens when you point at it) or Labels (always open, same as 📌).
  - **Density:** Comfortable or Compact (tighter table rows, cards and header: more on screen).
- Phones keep the bottom tab bar in every theme.

## v5.34.1: simpler look for favourites (theme menu option)
- Favourite (❤) stocks no longer get a heavy red box by default: a thin red stripe on the left of the row instead.
- Theme menu → **Favourites look**: **Stripe** (default), **Tint** (faint pink background), **Heart** (only the ❤ icon), **Box** (the old red box). Remembered per browser and applied before the page draws (no flash).
- The Favourites page cards and the Value a stock card follow the same choice.

## v5.34.0: compare two funds (overlap) in the mutual fund X-ray
- **⚖ Compare / overlap** on the Mutual funds X-ray page: pick any two saved funds.
- **Overlap (money):** each fund's stocks scaled to 100% (cash and debt left out), then the smaller weight of every common stock added up: the share of money in the same stocks. Below 20% low, 20–40% moderate, 40–60% high, above 60% very high.
- Also shown: stocks in both (and what share of each fund's stock list that is), what each fund holds that the other doesn't (% of its money), top-10 concentration, weighted P/E, % in buy zone / expensive, overlap with the stocks you hold, each fund's biggest overlap with your **other** saved funds, your money in each (when linked to synced holdings), common stocks with both weights, and sectors side by side.
- **Points to weigh:** a plain summary of those facts, plus what the page can't see (expense ratio, tracking error, long-term returns, exit load, tax on selling). Stopping a SIP doesn't mean selling the units.
- **Add an index** (for index funds / ETFs): Nifty 50 … Midcap 150, Smallcap 250, Nifty200 Momentum 30, Midcap150 Quality 50 and more. Broad indices are weighted by free-float market cap from NSE. Factor indices (momentum, quality, value, low volatility) also tilt by a score NSE doesn't publish per stock, so their weights are approximate (marked "≈ weights"). For exact numbers load the index fund's own monthly portfolio. Index entries aren't auto-refreshed from fund houses.
- Matching is by NSE symbol, then ISIN, then company name. Funds stay private to your login.

## v5.33.0: live prices from Angel One, and events and actions on the chart
**Live prices pushed by Angel One**
- While the market is open, the app keeps one connection to Angel One's live market-data feed (SmartAPI WebSocket 2.0) and follows up to 1,000 of your stocks: swing positions and holdings first, then the swing watchlist, your lists and favourites.
- Each price change reaches the app within a second and is pushed to open pages. The header shows **Live · Angel One**; the open screen redraws every 10 s (prices themselves are current to the second).
- Stocks on the feed don't need the 3-minute refresh any more (their price is already fresh), so NSE / Yahoo / Screener / Google are asked far less often.
- Market data only: the feed has no order functions. It logs in with your saved Angel One details (the login now keeps Angel's feed token), reconnects by itself, logs in again after repeated failures, and stops 10 minutes after the close.
- Price alerts on a stock on the feed are checked at most every 5 seconds. **Price status** (`/api/prices/status`) shows the feed's state, how many stocks it follows and the last tick.
- `ANGEL_STREAM=0` turns the feed off (prices then work as before).

**Chart: events**
- Marks on the candles: **B / S** your swing buys and sells, **R** results, **D** dividend ex-dates, **O** order-win announcements (with the order value), bonus / split. Hover a candle to read them. "Coming up" shows the next results / dividend dates.
- An **Events** checkbox hides them.

**Chart: click a price**
- Click anywhere on the chart to get a menu for that price: **🔔 alert me when it goes above / below**, **🛑 set (or move) the stop-loss** of your swing position, **➖ draw a line**, or **📐 start a trend line** (click a second point; the line carries on to today).
- Your price alerts show on the chart as red dotted lines. **✏️ My lines** lists your lines and alerts on that stock, with ✕ to delete each one.
- Lines are saved per stock in your account (`chart-lines.json`, private to your login).
- With the live feed on, the last candle moves as the price changes and the title shows **● Live**.

Tests: the live feed (Angel's binary layout, subscribe / unsubscribe, one tick per stock per second, reconnect, and the full path to the page through a stand-in Angel One server); chart events, lines, alert and stop-loss from the chart. Perf: unchanged (the feed works in the background; no page waits for it).

## v5.32.1: holdings tiles colours
- My holdings: only **Profit / loss** is red or green now. **Current value** has its own blue colour, so a loss no longer turns it red.

## v5.32.0: price charts (TradingView Lightweight Charts, data from Angel One)
- **📈 Chart** on any stock: the Value a stock card, your holdings, swing positions, the swing watchlist and ideas, Favourites and Order wins. Opens a full-screen candlestick chart with volume.
- **Periods:** 1D (5-minute candles), 1W (15-minute), 1M (1-hour), 6M / 1Y / 5Y (daily). Intraday candles refresh every minute while the chart is open.
- **20 / 50 / 200-day averages** on daily charts. Each daily chart carries about 300 extra days, so the 200-day line starts on the first visible day, and you can scroll back.
- **Your levels as lines:** swing average price, open targets (T1–T3), stop-loss, holding average, buy zone and fair value. Each can be switched off.
- **Data:** candles come from your Angel One account (read-only historical-data endpoint, same login as prices). Daily charts fall back to the app's saved NSE closing prices, then Yahoo; intraday needs Angel One. The page never waits more than ~2.5 s on Yahoo, and a failed try is remembered for 2 minutes.
- The chart library (TradingView Lightweight Charts 4.2.3, Apache-2.0, `public/vendor/`) loads only when you open a chart, so the app's normal page weight is unchanged.
- Saved NSE closes now keep the day's open, so charts drawn from them get real candles over time.
- Perf: new "Price chart (6M)" page in `npm run perf` (first call ~2.5 s when Angel One isn't connected and Yahoo hangs; repeats ~40 ms). Baseline refreshed.

## v5.31.1: Get valuation doesn't re-fetch current company numbers
- Company numbers (P/E, ROCE, sales, profit) change with quarterly results. **Get valuation** no longer re-fetches them when they are under 7 days old: it updates only the live price (Angel One / Kite) and says how old the numbers are. That means no request to Screener / Yahoo, and no warning.
- When a re-fetch of older numbers fails and they are under 30 days old, a calm blue note replaces the amber warning. The warning remains for numbers older than 30 days.

## v5.31.0: Angel One as the main price and chart source
- **Prices and charts now come from your own Angel One account first** (SmartAPI market data: free, official, made for programs). It isn't subject to the public sites' bans, and it logs in by itself every day with the saved PIN + TOTP.
  - **Live prices:** up to 50 stocks per request, with previous close and the 52-week range, the exchange's own price.
  - **Daily charts:** about a year, for the swing-ideas scan.
- **Order everywhere** (Swing page, ⟳, the 3-minute refresh, the Refresh button, Favourites, Market today, Value a stock's price): Angel One → Kite (if in `PRICE_SOURCES`) → Yahoo quote (one request) → stock by stock (NSE, Yahoo, Google, Screener) only for what's still missing.
- **Read-only**: only two new Angel endpoints are allowed, quote and daily candles. The app still refuses every order, modify or cancel endpoint.
- Symbols are matched to Angel's instrument tokens from its public instrument list, downloaded once a week and shared by all accounts.
- If Angel needs a login, it is left alone for 15 minutes and ⟳ says "Angel One: login required (Integrations → Angel One)". `ANGEL_PRICES=0` turns it off.
- **Not covered:** company numbers (P/E, ROCE, results) still come from Screener / Yahoo / NSE. Brokers don't provide fundamentals.
- Performance: `npm run perf` is all within budget.

## v5.30.0: Value a stock shows the last fetched data when a new fetch fails
- When Screener / Yahoo / NSE refuse, **Get valuation** now shows everything already saved for the stock: fair value, buy zone, growth lens, key numbers, peers. An amber banner says how old the numbers are and where they came from ("These are CARTRADE's numbers from 15 days ago (Screener.in): they need to be fetched again"), why the fetch failed, and has a **↻ Try again** button.
- A stock never fetched before shows its price and range with "no company numbers yet".
- Performance: browser-only change; `npm run perf` is all within budget.

## v5.29.0: background work only for the stocks you follow
- **Why the sites started blocking**: saving X-ray funds adds every holding to the tracked stocks so they can be valued (Bandhan Small Cap alone has 258). The tracked list grew from roughly 100–150 to 536. Every background job ran over all of them: the 3-minute price refresh, the Refresh button (price, 52-week range and news per stock), the after-close refresh and the daily chart scan. That was 4–5× yesterday's traffic.
- **Now these jobs cover only the stocks you follow**: every watchlist, holdings, swing positions and swing watchlist, favourites. Fund-only stocks keep their saved numbers, are valued when the fund is opened, and are never dropped from the watchlist. The log says how many were left out ("24 fund-only stocks left as they are").
- Performance: `npm run perf` is all within budget.

## v5.28.1: Get valuation tries again for real
- **Get valuation** on a stock is an explicit request: a paused fundamentals source (Screener, Yahoo fundamentals, NSE) now gets one real try, at most once per 15 minutes per source, shared with ⟳. Before, while a source was paused (up to an hour since v5.26), the button only reported "busy" even if the site had already let the server back in.
- The "saved, retrying" card shows what the sources said (e.g. "Screener: connection refused, paused until 5:56 pm").

## v5.28.0: Kite first in every live path (when "kite" is in PRICE_SOURCES)
- The watchlist **Refresh** asked Kite for every stock's LTP in **one request** and used it first. The live paths only asked Kite for stocks never priced before, so once a stock had any price, they skipped Kite and went to the blocked sites. Those paths are the Swing page and its Refresh, the automatic 3-minute refresh (`[prices] 0/536`), ⟳, Favourites and Market today.
- **Now every live path does what Refresh does**, in this order:
  1. Kite LTP for all stocks in one request (when `kite` is in `PRICE_SOURCES` and an account is logged in);
  2. one combined Yahoo quote request for the rest;
  3. stock by stock only for what is still missing.

  ⟳ asks Kite first too.
- If Kite needs a login it is left alone for 15 minutes, and the ⟳ note says "Kite: login required (Integrations → Zerodha)". Other Kite errors are retried after 3 minutes.
- Performance: `npm run perf` is all within budget.

## v5.27.0: every price path works like "Refresh prices"
- **Why the header's Refresh prices worked while the Swing page didn't**: the header button first asks Yahoo's *quote* service for all stocks in **one request**, then fetches stock by stock only for what's missing. The Swing page (its Refresh, the automatic checks, ⟳) and the other screens went straight to stock-by-stock requests. Those try NSE, Yahoo's *chart* service and Google first (the sites blocking the server) and reached Yahoo's quote service only near the end.
- **Now every path starts with that one combined Yahoo quote request**: Swing page, live checks, Favourites, Market today, Value a stock. Per-stock requests are only for stocks it didn't price, which also means far fewer requests overall.
- **Per stock**, Yahoo's quote service now comes right after NSE (before Yahoo charts, Google, Screener). When it has no price it says so instead of being silently skipped.
- Performance: `npm run perf` is all within budget.

## v5.26.1: what changed — ⟳ no longer extends bans
- ⟳ lifts a paused source's pause **at most once every 15 minutes** (per source), not on every click. Pressing ⟳ on several stocks in a row used to ask NSE again each time, and each refusal lengthened NSE's pause.
- Pause times in messages are in India time (Google's showed UTC).

## v5.26.0: what changed — much lighter on NSE, Yahoo, Screener and Google
The free price sites had started refusing the server (NSE 403, Screener refusing connections, Yahoo rate limits). This release cuts how often the app asks, and stops it retrying a site that is refusing:
- **Escalating pauses**: a site that blocks is left alone for 10 → 20 → 40 → 60 minutes on repeated blocks (NSE starts at 5), and the first success clears it. A site's own Retry-After is honoured. New cases now count as a block:
  - **Yahoo charts** "too many requests" (before, every stock asked again, which kept the ban going);
  - **Screener** refused or reset connections (how it bans an address);
  - **Google** "unusual traffic" pages, or three pages in a row without a price.

  Paused sources are named in the `[live]` log.
- **Prices refresh every 3 minutes** in market hours (was 1); `PRICE_REFRESH_SECONDS` changes it. The Swing page checks every 2 minutes (was 1). A price younger than about 2.4 minutes isn't fetched again. ⟳ and Refresh still fetch at once.
- **The daily swing-ideas chart scan covers your own stocks**: watchlists, swing positions and watchlist, holdings. The ~170-stock market list is added only with `SWING_SCAN_MARKET=1`, which roughly halves chart requests for most setups.
- ⟳ still retries a paused source once, but a repeat refusal pauses it for longer.
- Performance: `npm run perf` is all within budget.

## v5.25.0: what changed — Kite reconnects by itself; ⟳ always asks NSE
- **Kite "HTTP 400: Invalid session ID"**: Zerodha's server answers an expired connection session this way (not 404). The app now starts a new session and retries. If Zerodha then wants a fresh login, it says "Kite session expired: log in to Kite again". This applies to holdings sync too, and to other MCP brokers.
- **⟳ always asks NSE** (the exchange's own quote), even when `PRICE_SOURCES` leaves NSE out. The note then says so: "NSE is not in your PRICE_SOURCES=…".
- **Refused connections show the address** even when several addresses were tried (IPv4 + IPv6), e.g. `ECONNREFUSED 13.235.1.2:443`.
- Performance: `npm run perf` is all within budget.

## v5.24.0: what changed — ⟳ live price for one stock, old closes flagged
- **⟳ next to every swing position's price** fetches that stock's live price right away, ahead of everything else:
  - Sources resting after a refusal (NSE, Screener, Google) get one more try.
  - A logged-in Kite answers last if nothing else does (only on this button; Kite stays out of the automatic sources).
  - On success the row updates and a note shows the new price and its source. If nothing answers, the note lists what each source said.
- **Old closes are flagged**: a price from an earlier trading day now shows its date ("NSE close · 19 Oct · not today", in amber while the market is open) instead of just "03:30 pm", which looked current.
- Performance: one request per click; `npm run perf` is all within budget.

## v5.23.0: what changed — clearer "no price" messages
- **Every live-price failure now names its source** and, for a refused connection, the address: `NSE: … | Yahoo: … | Google: … | Yahoo quote: … | Screener: fetch failed (ECONNREFUSED 1.2.3.4:443)`.
- **Paused sources are listed** when no price was found, e.g. `NSE paused until 11:52 (quote HTTP 403)`. Before, a source resting after being blocked was silently left out of the line.
- **Google Finance**: its "unusual traffic" check page is now reported as a block and pauses Google for 10 minutes, instead of "layout not recognised" being retried on every stock.
- Kite stays out of the price sources (as decided in v4.7.3); add `kite` to `PRICE_SOURCES` to use it.
- Performance: `npm run perf` is all within budget.

## v5.22.0: what changed — edit the swing ledger
- **✎ on every ledger row** (Swing trading → Ledger):
  - **A buy you still hold**: change the quantity, buy price or date, or delete it (two clicks). The position above follows straight away: quantity, average price, P/L and targets. Deleting the last buy removes the position.
  - **A sale**: fix the sale price or date. Its P/L, booked profit (by month / FY) and the tax tile follow. To undo a sale entirely, use Reopen in Closed trades.
  - Swing cash is adjusted by the difference, with a line in its log.
  - A buy that was already sold shows "—"; change it through its sale.
- Performance: browser + one small server operation; `npm run perf` is all within budget.

## v5.21.0: what changed — 52-week-high breakouts, Order wins, and a data-safety fix
- **Swing ideas → 🏔 52-week high breakout (above 200-DMA)**: a new setup and filter. A stock qualifies when it's:
  - at or up to 6% through last year's high;
  - at least 5% above a rising 200-day average, with the 50-DMA above the 200-DMA;
  - trading on 1.2×+ normal volume, with RSI 55–85 and no more than 10% above its 20-day average.

  The plan puts the stop under the breakout level (a close back below last year's high means it failed), targets at 2R and 3.5R, and sizes the position to your risk settings. A stock that fits several setups shows this plan when you filter for it. It scans the usual scanner universe: your lists plus about 170 large and mid caps.
- **📦 Order wins** (menu → Research):
  - Companies announcing new orders or contracts on NSE (a listed company must disclose material orders), for 30 days / 90 days / 6 months / 1 year.
  - The order value is read from each filing (₹ crore / lakh, US$ / € million) and compared with the company's yearly sales: 20%+ in 90 days is a strong pipeline.
  - Alongside: sales growth, return on capital (ROCE), P/E, the app's valuation, and whether you hold it. The order book is shown when a filing mentions it.
  - Filters: big vs sales, in buy zone, return on capital 20%+, in my lists. There's a latest-announcements feed and one-click valuation of untracked winners.
  - Court / tax / tribunal "orders" are left out. Data is fetched in the background, a shared public cache, refreshed hourly in market hours; the page never waits.
- **Data-safety fix (important)**:
  - Data files on disk are now written to a temporary file and swapped into place. Before, a page load could read the watchlist while it was being saved, see it empty, and save that back, wiping the list (found in testing: 75 stocks became 1).
  - An unreadable watchlist is now an error, never "empty".
  - Changes to the watchlist are made one at a time.
  - If a save would drop more than 30% of the stocks, the previous list is kept in `watchlist.before-shrink.json`.
  - A regression test reproduces the old failure (622 bad reads in under a second) and now passes with 0.
- Performance: `npm run perf` is all within budget. The baseline was refreshed to add the new Order wins page (8 ms cold).

## v5.20.0: what changed — "My holdings" in the watchlist picker
- **My holdings (N)** now appears in the Watchlist drop-down next to your own lists. It holds every stock you own across all broker accounts, so Valuation, Value · Growth · Dividend picks, Reports and every other screen can be switched to just your holdings.
- **It follows your brokers**: a sync adds or drops stocks, and accounts removed on My holdings are left out. It can't be edited by hand ("Choose stocks" is greyed out).
  - Adding a stock while it's selected goes to My watchlist.
  - A list you create can't use the name "Holdings".
- Held stocks that weren't tracked yet are added to the pool and valued in the background. This happens once, when your holdings change, and the page never waits for it.
- Each login sees only its own holdings.
- Performance: `npm run perf` is all within budget.

## v5.19.0: what changed — booked-profit period picker (April to March)
- **📅 Booked profit at the top of Swing trading**:
  - Pick the **financial year** (April to March), then a **From – To** month range, e.g. Oct 2026 – Dec 2026 for a consolidated view.
  - Quick picks: *This month*, *Last month*, *Q1 Apr–Jun*, *Q2 Jul–Sep*, *Q3 Oct–Dec*, *Q4 Jan–Mar*, *Full FY*.
  - Twelve month bars show each month's booked profit. Click a month to see just that month; Shift+click extends the range.
  - The panel shows the period's booked profit, number of trades, how many were in profit, and **tax ≈** for those months (short- and long-term split per month, plus cess).
  - The choice is remembered, and the default is the current FY from April to this month.
- **Closed trades** follow the same period (the drop-downs inside it are gone).
- Fix: a sale late in the evening (after 6:30 pm, which is the next day in UTC) now counts in the right Indian month and FY for tax.
- Performance: `npm run perf` is all within budget.

## v5.18.0: what changed — ₹ profit at each target, booked profit by month / FY, tax to pay
- **Targets show ₹ profit**: each target row (T1 +5%, T2 +10%, T3 +20%…) shows what you'd make if the whole position sold at that price, e.g. 104 shares at ₹958.6 → T1 +₹4,985. Below the targets, **Plan books +₹X** sums the planned sales still to come. Hovering a target shows the profit on just that sale.
- **Closed trades by Financial year and Month**: two drop-downs, each option showing that period's booked profit. Month bars let you jump to a month, and totals cover every closed trade (the table lists the latest 100).
- **🧾 Tax to pay tile** (top row): tax on this FY's booked swing profits, minus what you've paid:
  - 20% short-term, 12.5% long-term above ₹1.25 L, + 4% cess.
  - Losses are set off.
  - The "LTCG used elsewhere" setting is respected.
- **Record a payment**: amount, date, which FY it counts for, and a note (e.g. "Advance tax 15 Dec"). The tile drops to what's still due and shows ✓ ₹0 when cleared. Payments can be removed.
- Performance: `npm run perf` is all within budget, with the same swing timing.

## v5.17.0: what changed — compact swing summary, text size
- **Swing trading**: the second row of cards (To book profit, Deploy signals, Booked so far, Free cash) is now one slim line of coloured chips. A green chip means there's profit to book, blue means deploy signals, and red means a stop-loss hit or short of cash. **▾ Details** opens the full cards and **▴ Fewer cards** closes them; your choice is remembered.
- **Text size for the whole app**: 🎨 theme menu → *Text size* → A−− (80%), A− (90%), A (100%), A+ (110%). Every screen scales together, the choice is remembered in this browser, and it applies before the page draws, so there's no flash.
- Performance: browser-only change; `npm run perf` is all within budget.

## v5.16.0: what changed — fund X-ray matches every listed stock
- **Why holdings showed "no symbol"**: each holding was looked up with a separate Screener search. Long portfolios (Bandhan Small Cap has 258 holdings) hit Screener's rate limit, so well-known stocks like Canara Bank, SBI and Titan were left unmatched.
- **Now matched offline first**, in this order:
  1. Mappings you confirmed before.
  2. The ISIN, using NSE's full company list (`EQUITY_L.csv`, downloaded once and refreshed weekly).
  3. Your watchlist.
  4. The exact company name in the listed-company list.
  5. A capped number of Screener searches, only for what is left. A rate-limit stops the searching instead of failing every remaining stock.
- **Funds you already saved are fixed automatically**: opening a fund with unmatched holdings matches them in the background (at most once an hour). It shows "matching…" and the page refreshes by itself as they get valued.
- Bug fix: NSE's company list has spaces in its header, so its ISIN column was never read. It is now.
- Performance: matching runs in the background; `npm run perf` is all within budget.

## v5.15.0: what changed — picking a fund shows it straight away
- **Mutual fund X-ray**: clicking a fund tab closes the open *Add a mutual fund* form and scrolls the page to that fund's details. The details briefly glow and show "Loading…" while they arrive, so it's clear something happened.
- The same happens after saving an uploaded portfolio or fetching one automatically.
- Background refreshes (fundamentals arriving) never move the page.
- Performance: browser-only change; `npm run perf` is all within budget.

## v5.14.0: what changed — old Excel (.xls) files work everywhere
- **Mutual fund X-ray reads `.xls` (Excel 97-2003)**, the format Helios and many other fund houses still use for monthly portfolios. Upload it as-is; there's no need to re-save it as .xlsx. A new built-in reader (`xls.mjs`, no new dependency) handles:
  - shared strings split across records
  - numbers in every Excel encoding
  - cached formula results
  - `.xls` files that are really HTML tables or Excel 2003 XML
  - Password-protected and Excel 95 files get a clear message.
- **Auto-fetch** follows `.xls` portfolio links on fund house pages too, instead of stopping with "save as .xlsx".
- **Fund name and portfolio date are filled in from the file**: "Helios Flexi Cap Fund · 30 Sep 2026" instead of "Helios Mutual Fund". This includes Excel's numeric dates.
- The tradebook, US holdings and mutual fund imports also accept `.xls`.
- Performance: `npm run perf` is all within budget with no baseline change. The reader only runs when a file is uploaded.

## v5.13.0: what changed — US holdings in ₹ or $
- **₹ INR / $ USD toggle** on *US stocks → My US holdings*, next to the dollar rate. It switches every amount at once: the summary cards, the broker comparison (Vested vs INDmoney), the account chips, the table, the summary line, sorting and the filters (Invested and P/L use $ steps in $ mode). The other currency stays in small text underneath. Your choice is remembered in this browser.
- In $, P/L % is the stocks' own return. In ₹ it also includes the rupee's move against the dollar, so the two can differ. XIRR stays in ₹ terms.
- A cost known only in rupees (an INDmoney sync) is shown in $ at today's rate and marked ≈.
- Performance: `npm run perf` is all within budget, with no baseline change and no new server calls (the switch happens in the browser).

## v5.12.0: what changed — remove Indian broker holdings
- **My holdings** now shows one chip per broker account (synced or imported, holdings count, current value) with **Remove all**, plus **🗑 Remove all** for every account at once. Each asks to confirm first. The same buttons are in *Add or sync holdings → 1. Get your holdings*.
- **Imported (CSV) accounts** are deleted; import the CSV again any time.
- **Synced accounts** (Kite, Angel One, Dhan, Groww, INDmoney) are hidden, not disconnected. Their stocks stay out of every screen (My holdings, Net worth, Swing, Ask AI and the rest) even after the next sync, until you press **Show again**. That account's mutual funds and US stocks are not touched. Nothing changes at your broker.
- Each login can only remove its own accounts.
- Performance: `npm run perf` is all within budget with no baseline change.

## v5.11.0: what changed — ❤ Favourites

- Every stock row in the app has a **♡**: valuation table, watchlists, My holdings, swing positions, dip list and watchlist, swing ideas, Smart indices, Market pulse, mutual fund X-ray, the valuation card on Value a stock. Tap it to make the stock a favourite; tap ❤ again to remove it.
- A favourite shows a **red border and ❤ on every screen** (on phones the card's border turns red).
- New **Favourites** screen (menu → Main): a card per favourite with price and today's move, valuation, fair value and upside, buy zone, what you hold (long term, swing or watch list) and the next result / dividend, with Details and ✨ Ask AI; add favourites by name there too.
- Ask AI knows your favourites. Favourites are private to your login.

## v5.10.0: what changed — Mutual fund X-ray fetches fund portfolios automatically

- **⚡ Auto-fetch my funds**: every fund you hold (Zerodha Coin, INDmoney, CAS, by hand) that has no X-ray yet gets its portfolio fetched and linked in one go (Net worth's look-through uses it straight away). Funds it can't find are listed.
- **⚡ Fetch the holdings automatically** when adding a fund: pick it by name (the official AMFI list) and optionally paste the **fund house's portfolio page or file link**. On a page the newest monthly portfolio file is followed; in a workbook with one sheet per scheme the sheet for this fund is used. The link is remembered.
- Sources, in order: the fund house link (official, most complete), then a free holdings API (**mfdata.in**, `MFDATA_BASE` to change; its endpoints are read from its OpenAPI description). Every attempt is shown when nothing works.
- Auto-fetched funds (⚡ on the tab) are **refreshed every month** when the X-ray is opened; "↻ Refetch" does it now. A portfolio over 45 days old is flagged.
- Fixed: Excel files written by some tools (relationships listed Target-first) read as empty; they now open (also helps tradebook and statement imports).

## v5.9.0: what changed — US holdings by broker (INDmoney vs Vested), XIRR, filters

US stocks → My US holdings:
- **Broker tabs** (All brokers · INDmoney · Vested · …): the cards, the table and the totals show only that broker.
- **Which broker is doing better**: a comparison table with each broker's holdings, invested, value now, P/L, P/L % and **XIRR**, the best one marked; click a broker to switch to it.
- **XIRR** (yearly return, counting how long the money was invested) per holding, per broker and overall, in rupees. It needs the buy date: a "Purchase date" column in the imported statement is read automatically; for INDmoney's synced holdings (which come without dates) or anything else press 📅 on the row. With some dates missing the XIRR covers the dated holdings and says how many.
- **Filters and sort like My holdings**: All · In profit · In loss, Invested (₹25 K+ … ₹5 L+, under ₹50 K), P/L % and P/L ₹ bands, search, sort by value, invested, P/L ₹, P/L %, XIRR, day change, % of total or name; a line totals what is shown. Remembered in this browser.

## v5.8.1: what changed — smart-beta indices load even when NSE refuses them

NSE's live index API often refuses requests for strategy (smart-beta) indices from servers (HTTP 403) while it still serves the broad ones. Before, that one refusal also paused every NSE request for 5 minutes, so the smart-beta indices showed "Could not load from NSE" (and a broad index opened next failed too). Now:
- a refused index list no longer pauses NSE for anything else (quotes, broad indices keep working);
- the app falls back to the index's official constituents file from **niftyindices.com** (known file names for Nifty500 Quality 50, Nifty200 Momentum 30, Nifty500 Momentum 50, the Quality 30s, Alpha 50, Value 50 / 30, Low Volatility 30, Dividend Opportunities 50 and the broad indices), priced from NSE's daily closes and live quotes (prices fill in within a few seconds);
- after a refusal it goes straight to the file for 30 minutes instead of asking NSE again; NSE's exact index name (from its own index list) is used for the request.
If neither source answers, "import it here" (bottom of the page) still takes the CSV you download from niftyindices.com.

Also fixed: a price alert set to repeat "once a day" could fire twice between midnight and 5:30 am IST (the day was read in UTC).

## v5.8.0: what changed — works properly on phones, and installs as an app

**Phones (any browser).** Every table turns into cards on a phone: the stock's name on top, each figure labelled underneath (current value and P/L first on My holdings), less useful columns hidden, empty "—" cells dropped, and the action buttons full-width and easy to tap. Swing positions keep their status colour on the card's edge, and the dividend / results decision joins its card. The header shrinks to a one-line title with icon buttons; warning banners are compact; dialogs open as bottom sheets with the buttons always in reach; form fields are 16 px so iPhone does not zoom in when you tap one; the bottom tabs are Value · Holdings · Swing · Net worth · More; the ✨ Ask AI button sits above the tabs (it used to cover "More"). Checked on every screen at 390 px (iPhone), 820 px (tablet) and phone landscape: nothing runs off the screen.

**Install as an app.** Menu → **📲 Install app**: on Android / Chrome / Edge it installs directly; on iPhone it shows the three Safari steps (Share → Add to Home Screen). The installed app opens full-screen with your login kept, respects the notch and home bar, and has shortcuts (long-press the icon) to Value a stock, My holdings, Swing trading, Net worth and Smart indices. Phones only install from an **https** address (as in DEPLOYMENT.md).

## v5.7.0: what changed — filter and sort your holdings like a broker app

My holdings has a filter / sort bar: **All · In profit · In loss** (with counts), **Invested** (₹25 K+ … ₹10 L+, or under ₹50 K), **P/L %** bands (+50% or more, +20% or more, 0 to +20%, 0 to −10%, −10% to −20%, −20% or worse), **P/L ₹** (+₹1 L or more, −₹1 L or worse, …), search, and **Sort** by current value, invested, P/L ₹, P/L %, day change, % of total or name, high-to-low or low-to-high (click the Invested / Current value / P/L / % of total headers too). A line under the bar totals what is shown (invested, value, P/L and its share of your holdings). Works with the account tabs and the valuation chips; your choices are remembered in this browser; **Clear filters** resets.

## v5.6.2: what changed — page heading follows the menu

The big heading at the top now changes with the screen you are on (e.g. "YOUR PORTFOLIO · Swing trading — Positions with targets and stops, your buy-the-dip list, and when to book or deploy."), and so does the browser tab title. "Is this stock worth buying?" stays on Value a stock.

## v5.6.1: what changed — remove US holdings in one go

US stocks → My US holdings: each account (Vested, INDmoney, …) shows as a chip with its holdings count and value and a **Remove all** button, plus **🗑 Remove all** for every US holding at once (with a confirmation). Imported and hand-added holdings are deleted; INDmoney's synced ones are kept out of the app, Net worth and Ask AI until you press **Show again** (otherwise the next sync would bring them back). Nothing changes at your broker.

## v5.6.0: what changed — 📅 Market pulse (key indices, top gainers and losers of the week)

At the top of **Market today**: Nifty 50, Sensex, Bank Nifty, Nifty Next 50, Midcap 150, Smallcap 250, Nifty 500 and Nifty IT with their level and change **today / this week / this month**, and the **top 10 gainers and losers** for the same period among the Nifty 500 (or Nifty 50, every stock trading ₹5 Cr+ a day, or only your own stocks). ＋ adds a stock to your watchlist.

How: NSE publishes every stock's closing price each evening (the "bhavcopy"); the app now keeps the last ~5 weeks of these for the whole market (fetched once in the background, then one file each evening) and compares today's close with the one 5 (week) or 21 (month) trading days earlier. Index levels come from NSE's daily index file and live index data in market hours; Sensex (BSE) from Yahoo. Pages never wait for these downloads (checked by `npm run perf`).

## v5.5.0: what changed — 🧠 Smart indices

A new screen (menu → **Smart indices**) that opens any NSE index and lists every stock in it: broad indices (Nifty 50, Next 50, 100, Midcap 150, Smallcap 250, 500), smart-beta indices (Nifty500 Quality 50, Nifty200 Momentum 30, Nifty500 Momentum 50, Nifty100 / Nifty200 / Midcap150 Quality, Alpha 50, Value 50 / 30, Low Volatility 30, Dividend Opportunities 50, Alpha Low-Volatility 30) and every other NSE index from a drop-down (sector and thematic ones too).

For each stock: price, today / 1-month / 1-year change, distance from the 52-week high, index weight, this app's valuation (fair value, upside, P/E) where it has the fundamentals, whether you hold it or already watch it, and a **smart score** (0–100: valuation 35%, quality 20%, momentum within the index 30%, trend 15%; hover to see why). Filters: Smart score 70+, Undervalued, Momentum leaders, Pullback in uptrend, Near 52-week low, Not in my watchlist, I hold. The header shows what the index picks, how much of it you already own and its sector mix.

Tick stocks and **Add to watchlist** (to any list) in one go; they are valued in the background. **Value the rest** fetches fundamentals for the index's stocks the app has not valued yet (largest first). **✨ Ask AI: best picks here** asks Claude for a shortlist (it can read any index's table through a new tool). Lists come from NSE's live index data (cached, refreshed every 15 minutes in market hours); if NSE is blocked, import the index's constituents CSV from niftyindices.com.

Performance check: both new APIs are in `npm run perf` (repeat calls well under budget; the first-ever load of an index waits at most 4 s for NSE, then answers from cache).

## v5.4.0: what changed — ✨ Ask AI (Claude with your own key) and a performance check on every release

**✨ Ask AI**, on every screen (bottom-right button, also ✨ on each swing position, "Ask AI about my dips" on the dip list, and "Ask AI: buy X?" on a valued stock). Claude sees your long-term holdings with their valuation and stance, swing positions with targets / stops / trend / upcoming results and dividends, your buy-the-dip list and swing watchlist, US stocks, mutual funds, the net-worth mix and the next 30 days of events. While answering it can look up, through the app, one stock's valuation and technicals, the "Hold or sell?" numbers for a swing position, and today's swing setups. One-tap questions: review my swing trades, which dips to buy, best swing setups this week, portfolio check-up, where to put ₹1 L, and "book or wait for the dividend?" when one is coming. Answers stream in; conversations are kept in your account (last 30).

Setup: Ask AI → ⚙ → paste your key from console.anthropic.com. It is checked with Anthropic, then stored **encrypted** (AES-256-GCM) on your server for your login only, never sent back to the browser and left out of backups. Pick the model (Sonnet 5.5 default, Opus 5.5 deepest, Haiku 5.5 cheapest) and a monthly token limit.

Privacy: the request goes from your server straight to Anthropic's API. It carries a summary of your portfolio (👁 "see exactly what" shows it) and your question; never account names, client IDs, broker logins, PAN, email or folio numbers, and nothing of other users. "Amounts as % only" mode drops quantities and rupee values. Anthropic's commercial API terms say API data is not used for training by default; check their current retention policy.

**Performance check (`npm run perf`, `npm run check`).** Runs the app on a throw-away account (108-stock watchlist, holdings, swing, dips, US, funds) with every outside site hanging and fails when any page's API is slow or got slower than the saved baseline. It caught and fixed in this release: Net worth, US holdings and the US list waiting 1.5 s on every load for US prices / the USD rate, Returns waiting 15 s on every load for index history, and Mutual funds waiting for the AMFI file; all now answer from saved data in milliseconds and refresh in the background. Current numbers: every page's API answers repeat calls in under 50 ms (p95), first calls under 2.1 s with sites down.

## v5.3.0: what changed — buy-the-dip list, US holdings (INDmoney, Vested), mutual funds from anywhere

**Swing trading → 📉 Buy-the-dip list.** A separate list of "buy below" levels, typed in one go: `TCS below 2100, INFY below 1000, HCL below 1200, VBL below 400, HDFC below 680` (short names work: HDFC → HDFCBANK, HCL → HCLTECH, SBI, L&T, HUL…; add `for 2L` after a level for a different amount; two levels for the same stock make a ladder). Each row shows the live price, the fall still needed (bar + % + ₹), the amount, the shares it buys at the level, and upcoming dividends / results. You get an alert (and Telegram, if set) when a stock reaches its level. **Bulk buy reached** records every stock that got there in one go: quantity from the amount at today's price, all editable, total against your swing cash; each becomes a swing position tagged "Buy the dip" (or adds to the one you hold), optionally keeping the level for a further dip.

**US stocks → 💼 My US holdings.** INDmoney's sync already carried US stocks; they now show here, re-priced live in dollars. Vested (no personal API) and any other US broker: import the holdings statement (CSV / Excel with Symbol, Quantity, Average price) or paste `AAPL 10 150.25` lines; importing again replaces that account. Invested, current value and P/L in ₹ and $ at today's USD/INR (Yahoo `USDINR=X`, every 30 min); add what you paid in rupees for an exact rupee P/L. Held stocks are also valued in "My US list". All of it flows into Net worth (international).

**🧺 Mutual funds (new screen).** Every fund in one table with invested, current value and P/L, valued daily at the official AMFI NAV: Zerodha Coin and INDmoney funds from their sync, funds held directly with the AMC (Axis, Quant…) from the **CAMS / KFintech CAS PDF** (one statement for every fund house; password = your PAN, used once and never stored), a CSV (Scheme / ISIN, Units, Invested), or **+ Add a fund** (search by name, type units and invested). A fund that a broker sync already brings is counted once. Net worth and the stocks look-through include them.

New dependency: `pdfjs-dist` (reads the CAS PDF; loaded only when a PDF is imported). New optional settings: `AMFI_NAV_URL`, `STOOQ_BASE`.

## v5.2.0: what changed — valuing companies that are not profitable yet (Ather, Swiggy, Meesho…)

Loss-making companies have no P/E, so they showed "Can't value yet". They now get a **growth-stage valuation**
(`growthstage.mjs`):

- **Price-to-sales** on the last 12 months' sales (from the quarterly results).
- **Path to profit:** sales grow at the company's recent rate, slowing steadily to 12% over 10 years; by then it earns
  a mature net margin for its kind of business (e-commerce 7%, autos/EV 8%, healthcare / energy 12%, software 15%…),
  valued at its sector's P/E (capped 15–35) and discounted back at 14% a year, plus half its net cash. Bear and bull
  cases change the growth and margin. That gives a fair value, a buy zone and the usual Undervalued … Very rich view.
- **Implied growth:** the sales growth today's price needs, shown next to what the company has actually delivered.
  Well above its record = you are paying a premium; below = the market expects a slowdown (possible value).
- Operating margin trend (improving / worsening), net cash and how many years of the current loss it covers.
- Verdicts: "Loss-making: priced below its growth path (speculative buy)", "…fairly priced for its growth", or
  "…paying a premium (price needs ~X% growth)". Always marked low confidence; the stock card has a **Path to profit**
  panel with the two growth bars and every assumption.

Also fixed: for companies that publish no consolidated accounts, Screener shows a consolidated page with a price but
blank statements; the app now notices and reads the standalone page (Ather's sales, borrowings and book value were
blank). Loss-making stocks saved before this version are re-fetched automatically to pick up the sales figures.

## v5.1.1: what changed — Invested and Current value on My holdings

- My holdings: new **Invested** (quantity × average cost) and **Current value** columns, and tiles for both at the top
  with **Profit / loss** in rupees and %. Totals compare like with like: holdings without a price yet are left out of
  both and the tile says how many.
- Profit is bold green and loss bold red in the table and the tiles (both themes); P/L shows +₹ / −₹.
- Holdings imported without an "invested" figure now get it from quantity × average cost (they showed ₹0 before).

## v5.1.0: what changed — "Hold or sell?" for every swing position

A **⚖ Hold or sell?** button on each swing position (and in its results / dividend line) compares, with your own numbers:

- **Sell all now:** what you keep after STT, charges, STCG/LTCG and cess.
- **Hold to the ex-dividend date (or results) and sell after:** the dividend shown for what it is (the price drops by
  about the same on the ex-date, and it is taxed at your income slab, set in ⚙ Settings), plus the risk of waiting:
  a normal and a bad move over those days, from the stock's own daily swings.
- **Sell part now, keep the rest with a stop:** booked today, worst case if the stop is hit, and the upside; the stop is
  the trailing stop (2 ATR / 20-day low) or target 1. One click sets it as the position's stop-loss and a price alert.
- **Wait for long-term rates** when some shares turn 12 months old within 45 days: the tax saved.

Each view ends with a rule-based lean ("book now", "book part and protect the rest", "hold with your stop") and why.
It is a comparison to help you decide, not investment advice.

## v5.0.0: what changed — events and decisions, true returns, your own alerts, digests, backups

**Swing page: a decision under each stock.** Upcoming results, dividends, bonuses and splits for each position, with
what to do: *"Wait for the dividend: sell on or after 27 Oct"* (amount for your shares, the last day to hold, and the
honest catch: the price drops by about the dividend on the ex-date and the dividend is taxed at your slab), *"Results in
3 days: protect the gain"* (book part or raise the stop), *"near your stop with results due: decide before"*. Swing
watchlist rows get small chips ("Div ₹11 in 3d", "Results in 2d").

1. **Bonuses and splits handled.** On the ex-date, swing positions bought before it get their quantity, average,
   buy lots, stop-loss and add level adjusted (once), with an alert explaining the change. A 1:1 bonus no longer looks
   like a 50% loss or trips the stop.
2. **Results & dividends calendar** (📅 in the menu, and a "Coming up" panel on Home): next 30 days for everything you
   hold, swing-trade or watch, with your dividend amount. Source: NSE's corporate-action and board-meeting lists
   (one request each for the whole market), Yahoo's calendar as a fallback. Heads-up alerts 2 days before results and
   3 days before an ex-dividend date.
3. **NSE end-of-day data.** Every evening the app downloads NSE's official daily price file (bhavcopy) and index closes,
   and keeps its own price history (`DATA_DIR/eod/`), backfilled once for ~15 months. The swing scan, the ETF
   valuation and chart alerts read it first, so they no longer depend on Yahoo; official closes reach every screen.
4. **Returns vs index** (📈 in the menu): XIRR per stock, per account and in total from your tradebook (buys, sells and
   dividends, dated), next to the same cash flows put into Nifty 50 / Nifty 500 / Nifty Smallcap 250. The swing book
   gets its own XIRR.
5. **Scanner track record** (Swing ideas): every idea scoring 50+ is remembered and judged on the prices that followed:
   hit rate to target 1, stop-outs and average return per setup.
6. **Swing journal:** tag a setup and reason when you add a position, review a sale (mistake tags + lesson); the
   scorecard shows profit by setup and by mistake, and what selling before T1 left on the table.
7. **Dividends you received** (Dividends screen): last 12 months and this financial year (shares held the day before
   each ex-date), a 12-month forward calendar, biggest payers, and share goals (e.g. 400 SCHD).
8. **Tax view per account:** pick the account (each PAN has its own ₹1.25 L long-term exemption); tradebook imports
   are tagged to an account, older ones can be linked in one click.
9. **Your own price alerts** (Alerts screen): price above / below, ±% day move, new 52-week high / low (checked on
   every live price), volume spike, golden cross with RSI > 50, crossing the 200-DMA (checked on the daily close).
   Once or every day; to the app, the open page and Telegram.
10. **Telegram digests:** morning (8:45) and evening (4:00) summaries, switch on in Alerts → Daily Telegram digests;
    preview and "send now".
11. **Accumulate** (🪴 in the menu): long-term baskets (e.g. 20 small caps: ₹20k first, add on 10/20/30/40% dips up to
    ₹1 L each) with progress per stock, the next add level and "buy these with ₹X this month".
12. **Automatic daily backups** with a read-back check, 30 days kept, optional S3 copy; restore any day from
    👤 → Backup & restore.
13. **Code health:** new features live in their own modules (`eod`, `corpactions`, `events`, `returns`,
    `ideastrack`, `alertrules`, `digest`, `accumulate`, `backup`, `static`); `npm run lint` checks every server and
    browser file for names used but never defined.

Fixed on the way: Telegram alerts had silently stopped sending in v4.8.0 (a helper went missing), and a new alert could
then break the Swing page; restored and now covered by the lint check. The Swing tables no longer scroll inside a box.

## v4.9.0: what changed — speed (new price architecture)

Measured with a price site that takes 3 s per answer and a 41-stock watchlist:

| | before | after |
|---|---|---|
| Swing page opened again after a minute | 3.1 s (waited for the price site) | 0.3 s |
| Any page's data request | up to 3–8 s | 10–40 ms |
| Header Refresh prices | 30 s, button blocked | answers at once, prices stream in, button shows "Updating 18/50" |
| App files downloaded | ~550 KB on every visit | ~140 KB once, then from the browser cache |
| Background reloads | everything every 4 s | only the open screen, only when a price changed |

How it works now:

- **Pages never wait for a price site.** All prices live in one in-memory store on the server. A page request is
  answered from it at once; if a price is older than a minute it is fetched in the background. Only a stock that has
  never had a price is waited for (at most 1.5 s, once).
- **The server pushes prices to the page** (`/api/events`, server-sent events, one connection per tab, 25 s
  keep-alive). New quotes for your stocks arrive within a fraction of a second of the server getting them; the open
  screen redraws at most every 2 s; other screens catch up when you switch to them. If a proxy blocks the stream the
  page falls back to checking every 30 s.
- **Refresh prices** starts your quotes immediately, even while the automatic run is busy, and reports when done.
- **App files** are compressed (brotli / gzip), kept in memory, and linked as `file.js?v=<hash>` so the browser keeps
  them for a year and only downloads a file again when it changes. API answers are gzipped. Web fonts no longer block
  the first paint.
- **Warm start:** after a restart the app compresses its files and fetches every tracked price once in the background,
  so the first visit is fast too.
- Valuation reads no longer write the verdict log / check alerts in the request (done right after, in the background).
- The banner "Watchlist prices were last refreshed …" now counts live price updates.

## v4.8.4: what changed — ETF prices on the Swing page, totals with a missing price

- **ITBEES had no price** because every live source failed for it (Yahoo's chart service rate-limited, Google not
  answering, Screener has no ETF pages) and there was no saved price to fall back on.
- **One more live source:** Yahoo's quote service (a separate endpoint that often answers when its charts are
  rate-limited). Screener is no longer asked for ETF prices.
- **Better fallback when live sources fail:** the newest of the saved watchlist price, the last good live price (now kept
  on disk in `last-prices.json`, survives restarts), the price in the valuation data, the last close in the ETF price
  history, or the last broker sync, shown with its date.
- **Totals no longer go blank:** Value now and Profit / loss add up the positions that have a price and say what is left
  out ("excl. ITBEES (no price)") or estimated ("ITBEES on last saved price").

## v4.8.3: what changed — ETFs no longer fail when Yahoo is busy

- **Why ETFs failed:** an ETF is valued on 5 years of daily prices, which came only from Yahoo. The evening swing-ideas
  scan reads hundreds of charts from the same Yahoo service, so Yahoo started rate-limiting the server and every ETF
  showed "data sources busy". Stocks were fine because they use Screener first.
- **More history sources for ETFs:** Yahoo → Kite (when you are logged in to Zerodha in the app) → NSE's historical
  data → Screener's chart, first one that answers wins.
- **Saved history:** each successful download is kept (`etf-bars.json`, shared, public prices). When every source is
  busy, the saved history plus today's live price values the ETF; a full reading saved earlier is never downgraded.
- **Last resort:** with no history anywhere, the ETF is valued on its place in the 52-week range from a live quote
  (marked low confidence) and the full trend view is retried every 20 minutes, and whenever you press Get valuation.
- A Yahoo rate limit on an ETF also rests the swing scan's Yahoo use for 15 minutes, and the scan now spaces Yahoo
  requests 2 s apart (was 1.2 s).

## v4.8.2: what changed — one price for every screen

- **Valuation, Home and Portfolio now use the Swing page's price path.** Every live quote (Swing page, the header
  Refresh, the automatic refresh, Get valuation) goes into one shared store, and every screen reads from it, so INFY
  shows the same price everywhere.
- **Why prices were stuck:** the watchlist refresh asked NSE first, one stock at a time. When NSE does not answer
  (instead of refusing), each stock waited up to 15 s and NSE was never paused, so the refresh ran out of time after a
  few stocks. NSE now waits 8 s at most and pauses for 5 minutes after three silent failures; the refresh starts with
  one Yahoo request for all stocks, then takes the Swing page's per-stock path (NSE → Yahoo → Google → Screener,
  newest quote wins) for the rest. Anything unfinished completes in the background and appears by itself.
- **Get valuation fetches the live price** at the same time as the fundamentals.
- **The "Stock to value" card updates itself** when a newer price arrives and shows its source and time
  (for example "Yahoo · 3:28 pm"), the same label as the Swing page.
- Header button shows "Loading N…" while quotes finish in the background; the toast names stocks no source could price.

## v4.8.1: what changed — PAT tile, profit and loss colours

- **🧾 Profit after tax (PAT)** tile on Swing trading: what you would keep if you sold every position now, after STT (0.1% each side), the other charges (exchange, SEBI, stamp, GST, DP) and tax.
  - Tax is STCG 20% on shares held 12 months or less; LTCG 12.5% above the ₹1.25 L yearly exemption, counted once, less what is already used; plus 4% cess.
  - Tax is worked out across the whole portfolio, so a loss in one stock offsets gains in others.
  - "How it is worked out" shows the full breakdown.
- **Colours:** profit is bold green and loss bold red everywhere (cards, tables, notes), in light and dark themes, even where a theme sets its own card colours.
- The summary cards sit in two rows of four.

## v4.8.0: what changed — live prices on every tab

- **Prices update every minute while the market is open** (9:15 am–3:30 pm IST, weekdays). Before, the interval was 15 minutes. Set the interval with `PRICE_REFRESH_SECONDS` (default 60, minimum 30).
  - One shared run prices every account's watchlist, swing positions and swing watchlist, fetching each stock once.
  - Sources: NSE (one by one, spaced), then Yahoo in batches of 40, then Yahoo's chart, Google and Screener for anything still missing or delayed, inside a time budget.
  - A run that takes longer delays the next one; runs never overlap.
  - The closing-price refresh after 3:30 pm stays.
- **⟳ Refresh prices in the top bar, on every tab:**
  - It shows "Live · 10:32 am" when prices are fresh, and turns amber when they are more than 5 minutes old during market hours.
  - Click it to refresh now; it spins while working and tells you which stocks got no fresh price.
- **Open pages update by themselves:** every page checks for newer prices every 20 seconds and redraws the screen you are on (Watchlist, Valuation, Home, Swing trading, …), with no click needed.
- New endpoints: `GET /api/prices/status` and `POST /api/prices/refresh`.

## v4.7.5: what changed — Swing page updates, tax on swing profits, closing prices

- **Swing page updates reliably:**
  - ⟳ Refresh prices shows a spinner ("Updating prices…") and then "Updated hh:mm:ss".
  - Each update waits at most 8 seconds. Prices still loading finish in the background and appear about 4 seconds later ("N still loading…").
  - An older, slower answer can no longer replace a newer one, and the page updates again when you come back to the tab.
  - Every price shows its source and age (e.g. "NSE · live", "Yahoo · 4 min old"), with saved prices marked in amber.
- **Tax and charges on swing trades** (estimates):
  - Each position shows "net ₹… after tax" if sold now; click it for the full breakdown.
  - The Sell box shows the breakdown live for the quantity, price and date you enter, and 🧮 Tax calculator works for any buy and sell.
  - Charges are Zerodha's delivery rates: STT 0.1% each side, NSE 0.00307%, SEBI ₹10/crore, stamp 0.015% on buys, GST 18%, DP ₹15.34 per stock sold.
  - Each FIFO lot is taxed by holding period: STCG 20%, or LTCG 12.5% above the ₹1.25 lakh yearly exemption (less long-term gains already booked this financial year and anything you enter as used elsewhere), plus 4% cess.
  - "Booked so far" also shows the amount after tax and charges.
- **Freshest price wins:** NSE quotes now carry their time stamp. When NSE is not available, a refresh keeps asking Yahoo, Screener and Google and uses the most recent quote, rather than the first one that answers.
- **Closing prices:** a refresh runs once after the close (15:40–17:00 IST). Before this, the day's last automatic price was from 15:15–15:30, which explained small differences in the evening.

## v4.7.4: what changed — prices that stick, and price debugging

- **Fix: an open page could put old prices back.** The page sends its own copy of the watchlist to the server when you edit or refresh. If it had been open for a while, its older prices overwrote newer ones the server had fetched (e.g. by the 15-minute refresh).
  - Now, for each stock, the newer price (by its timestamp) is kept.
  - Refresh starts from the server's current copy.
  - A price you type in the editor is stamped "Entered by you", so it still wins.
- **Refresh tells you what happened:** for example "✓ 98 of 107 prices refreshed (NSE 80, Screener 18). 9 failed, e.g. XYZ: …".
- **Integrations → Price sources → Compare sources** asks NSE, Yahoo, Screener and Google for one symbol, ignoring cool-downs. Kite is listed as not used. Each source shows its price, time taken and result, with a plain reason for failures:
  - could not connect (the network cause, e.g. ENOTFOUND, ECONNREFUSED, a certificate error);
  - blocked (401/403);
  - rate-limited (429);
  - timed out;
  - page changed.
- **Debug log (owner):** the server's last 1,500 log lines, filterable to price lines, with a Copy button. Each stock's refresh writes one `[price]` line, e.g. `[price] INFY: nse: ✗ HTTP 403 (210 ms) → yahoo: ✓ ₹1062.1 (380 ms)`. Each refresh ends with a `[refresh]` summary by source.
- NSE, Screener and Google requests are now spaced out (one at a time per site), since they block bursts of requests.

## v4.7.3: what changed — prices no longer from Kite

- **Kite is not used for prices any more:** its quotes go stale when the MCP connection drops. Default `PRICE_SOURCES=nse,yahoo,screener,google`:
  1. **NSE:** the exchange's own quote.
  2. **Yahoo:** the live `regularMarketPrice`.
  3. **Screener:** the "Current Price" on the company page.
  4. **Google Finance.**
- This applies everywhere: watchlist / valuation refresh, the Swing page's live prices and the market lists. Kite stays for syncing holdings and mutual funds, and as a last resort for the swing-ideas chart history. Add `kite` back to `PRICE_SOURCES` only if you want it.
- **Refresh always fetches a real-time quote:** Swing trading's "⟳ Refresh prices" skips the 45-second price cache. A saved price used as a last resort is labelled with its time.

## v4.7.2: what changed — correct live prices

- **The problem:** a stock could show an old price (INFY ₹1,048.85 while NSE showed ₹1,062.10) even after Refresh, labelled "Price refreshed".
  - Yahoo's feed was read from its last *daily bar*, which lags during the day, instead of its live price field. Its custom identity was also quick to be rate-limited.
  - When Kite and Yahoo failed, Google Finance was read from the first `data-last-price` on the page, which can belong to a related stock or index shown there.
- **Fixes:**
  - **NSE's own quote is now a price source**, right after Kite (default `PRICE_SOURCES=kite,nse,yahoo,google`). It is the exchange's price, the same as nseindia.com.
  - Yahoo uses `regularMarketPrice` (live) and Yahoo's own 52-week high/low, with a normal browser identity and the second Yahoo host as backup.
  - Google Finance takes the quote's own main price, or the tag naming the stock, before anything else.
  - The Swing page's live prices also try NSE and Yahoo's live price before falling back to the saved price.
  - **Every price shows where and when it came from**, e.g. "Price refreshed (NSE, 13 Oct, 3:30 pm)". If a refresh fails it says so, with the time of the price still shown.
  - The Integrations page lists NSE among the price sources, with its cool-down.

## v4.7.1: what changed — one position per stock

- Adding a swing position for a stock you already hold (+ Add swing position, "Bought" from the swing watchlist or from a swing idea) now adds to that position. The new buy becomes another dated buy, and quantity and average price are recalculated. A message confirms the new quantity and average.
  - The existing plan (limit, add level, targets, stop-loss, booking plan) is kept; anything blank is filled from the new entry.
  - The booking plan starts a new cycle, as with Buy.
- Duplicate entries saved by earlier versions are merged automatically the next time the Swing page opens. Every buy stays in the ledger and the 📒 Buys list.
- Fix: the green "Sell N now" badge in the Targets column was stretched across the column and hard to read.

## v4.7: what changed — Swing ideas scan no longer depends on Yahoo alone

- The ideas scan used only Yahoo's price history, so a Yahoo rate limit stopped it before the first chart ("No charts scanned yet"). Each stock now tries three sources, in order:
  1. **Zerodha Kite:** when an account is logged in to Kite in the app, using Kite's daily candles (`get_historical_data`). This is the fastest and most reliable source. The instrument numbers come from Zerodha's company list, which refreshes itself.
  2. **Yahoo:** if the main host refuses, the second host is tried.
  3. **Screener's price chart.**
- A source that rate-limits rests (Yahoo 15 min) while the others carry on. Only when every source is resting does the scan pause; it shows when it resumes and restarts by itself. **Scan now** clears the rests and tries again at once, for example right after logging in to Kite.
- Your own swing positions, swing watchlist and watchlists are scanned before the market list, so your stocks get ideas first. Stocks with no data are retried after 6 hours instead of 3 days.
- The status line shows which sources were used (e.g. "via Kite 180, Screener 61") and how many stocks had no data.

## v4.6: what changed — Swing ideas, stop-losses, trend health

- **💡 Swing ideas** (Swing trading page): the app scans daily charts after every market close (and when you press **Scan now**). It covers ~185 liquid NSE stocks plus everything in your watchlists and swing watchlist, and finds four rule-based setups:
  - **↘↗ Pullback in an uptrend:** 50-DMA above 200-DMA, price dipped back to its 20/50-day average, RSI 38–55.
  - **🚀 Breakout on volume:** close above the 55-day high on 1.5× average volume, in an uptrend, not more than 8% above the 20-day EMA.
  - **🪃 Oversold bounce:** still above the 200-day average, RSI ≤ 35, 8%+ off the 20-day high; target is the 20-day average.
  - **💎 Value stock turning up:** the app's valuation says it is in its buy zone, and the price has just moved back above its 20-day average.
- **Each idea is a full trade plan:**
  - entry, stop-loss (at least ½ ATR away, at most 12%), target 1 and 2 (capped at +25% / +40% for a swing horizon), reward:risk (only ideas with at least 1.5:1);
  - a score out of 100: setup, trend, 3-month strength vs Nifty, volume, reward:risk, valuation, liquidity and volatility;
  - a suggested size: no more than **Max per trade**, and a stop-out costs at most **Risk per trade** % of your swing cash (both in ⚙).
- **Acting on an idea:** filter by setup or "only my watchlists". Stocks you already hold are left out, with one idea per stock.
  - **+ Swing watchlist** adds the stock with its buy level, amount, stop-loss and targets.
  - **Bought** creates the position directly, with the stop and the targets (as T1/T2 %).
- **Stop-loss** on swing positions and swing-watchlist stocks: the row turns red with 🛑 when the price reaches it, with an alert (and Telegram if connected) and a "near stop-loss" warning within 2.5%. The stop carries over when a watchlist stock is bought.
- **Trend health** on each position (under LTP): ▲ Uptrend / ◆ Pausing (under the 20-day average) / ▼ Below 50-DMA / ▼ Below 200-DMA. The hover text and the edit box suggest a trailing stop: 2 ATR under the price or the 20-day low, whichever is higher.
- The scan pauses for 15 minutes if Yahoo rate-limits and resumes by itself. Chart data is a shared cache (`swing-scan.json`); ideas, positions and sizing stay per account.

## v4.5: what changed — ETFs valued, standalone-only companies fixed, swing ledger

- **ETFs are valued now** (NIFTYBEES, JUNIORBEES, BANKBEES, GOLDBEES, SILVERBEES, LIQUIDBEES and other ETFs, recognised by symbol or name, or by Yahoo marking it an ETF). An ETF has no earnings, so P/E does not apply.
  - **How it's valued:** the app reads up to 5 years of daily prices and measures the gap between the price and its 200-day average on every day. Today's gap is then ranked against that history.
  - **Buy zone:** the cheapest 20% of its history. **Fair value:** its median level. **Bull value:** its 80th percentile.
  - **Verdicts:** ETF: accumulate (cheap vs its trend) / fair, continue SIPs / stretched, go slow on lump sums / expensive vs its trend, wait.
  - **Also shown:** the 52-week range and distance from the high, 1/3/5-year returns, the premium to iNAV (from NSE), and the tracked index's P/E, P/B and yield (from NSE's index list, e.g. NIFTY 50 for NIFTYBEES).
  - **Special cases:** liquid and debt ETFs are labelled "for parking cash", with no zone. Gold and silver ETFs carry a hedge note. ETFs with under 200 days of history use the 52-week range and are marked low confidence.
  - ETF data refreshes daily. ETF cards skip Screener and the Growth lens.
- **Tips Music, Thangamayil and other companies without subsidiaries now get valued.** Screener's "consolidated" page for them loads but every figure is blank, and the app used to stop there. It now falls back to the standalone page.
  - "Data sources busy (rate limit)" now appears only when every source really was rate-limited. Otherwise the real error is shown.
- **Swing ledger (📒):**
  - **Ledger section:** every buy (date, qty, price, how much is still held or was sold, and when) and every sale (date, price, P/L, average bought price, whether at target), newest first. Filter it by stock to see totals bought, sold, booked and held.
  - **📒 Buys on each position:** enter the dates and prices you actually bought at; split an imported position into several buys. Quantity and average follow from them, and the FIFO tax export uses these dates.
  - **Dated trades:** Buy, Sell and "Bought" from the swing watchlist take a trade date (today by default; future dates are refused).
  - **Excel export:** gains a **Ledger** sheet.
  - **Fix:** saving a position's edit box no longer merges its separate buys into one. Quantity and average are locked there when a position has several buys; change them in 📒 Buys.

## v4.4: what changed — Swing: booking plan, scorecard, cash, Telegram, Home strip, Excel

- **Booking plan:** how much of each position to sell at T1, T2 and T3. The default is a third at each (33, 33, 34); you can set your own in ⚙, or per position (e.g. "50, 50", or "25, 25" to keep a runner).
  - The Targets column shows "sell N" next to each price. The row shows **Sell N now** when a target is reached, and the Sell box is filled in with that number.
  - Once that step is sold, the row turns **✓ Booked · riding** (light green) until the next target. Skipping T1 means T2 asks for both steps.
  - Buying more starts a new cycle.
- **Swing scorecard** (built from closed trades):
  - win rate and wins/losses;
  - average win and average loss (₹ and %);
  - profit factor and average P/L per trade;
  - average days held, and sales made at a target;
  - best and worst trade, plus booked P/L by month.
- **Free cash:** set the cash you keep for swing trades in ⚙ (e.g. 5L).
  - Recorded buys take from it, sales add to it, and Reopen reverses the sale. Every movement is listed under "Cash movements".
  - The card turns red when deploy signals need more than you have.
- **Phone alerts on Telegram** (🔔 Alerts → 📱 Phone alerts): create a bot with @BotFather, press Start in it, then paste the token. The app finds your chat and sends a confirmation.
  - Alerts are sent from the server, so they arrive with the app closed.
  - Choose all alerts or swing only; you can pause, send a test, or disconnect.
  - The token is per account and is never shown again in full. WhatsApp is not used because its API needs a paid business account.
- **Swing on Home:** a strip on the Home page shows to-book and to-deploy counts, signals near a level, P/L, free cash and any shortfall. Tap it to open Swing trading.
- **⬇ Excel (tax):** downloads `swing-trades-<date>.xlsx` with three sheets:
  - **Closed trades (FIFO):** one row per buy lot sold, with buy and sell dates, cost, sale value, gain, days held and STCG/LTCG.
  - **Tax by year:** an estimate per financial year using the same rules as the Tax view.
  - **Scorecard.**
- **Buy dates:** positions now keep their buy lots; set **First bought on** in a position's edit box so the export gets STCG/LTCG right. Imported positions otherwise use the import date.

## v4.3: what changed — Undo a closed swing trade

- Each row under **Closed trades** (Swing trading) now has **↩ Reopen** and **✕**.
  - **Reopen** (the sale never happened): the shares go back into your positions at the price you bought them, merged with any you still hold. The limit, add plan and targets come back too. The trade's P/L comes off **Booked so far**.
  - **✕ Delete** (wrong record): removes the trade and its P/L from **Booked so far**. Positions are not changed.
- Both ask for confirmation first. **Booked so far** now counts every closed trade, not just the latest 100 shown.

## v4.2: what changed — Swing targets T1 / T2 / T3

- **Targets column** on Swing trading: the sell price for each level next to every position. Defaults: T1 = +10%, T2 = +20%, T3 = +40% from your average price. Levels already reached are green with ✓, and the next one is underlined. Hover a level to see the profit at that price.
- **An alert at each level:** 🎯 when T1 is reached, then again at T2 and at T3 (title names the level, its price and the LTP). Falling back below a level does not alert again.
- **Your own levels:** ⚙ Targets sets T1/T2/T3 for all positions. A single position can have its own (e.g. "8, 15, 30") in its edit box. An older single-target setting carries over as T1.

## v4.1: what changed — Swing trading

A new **⚡ Swing trading** page (side menu) tracks your swing positions at live market prices.

- **Positions:** qty, average price, limit (e.g. 3L) and an "add X below Y" rule. Each row shows LTP, value, P/L and how much limit is left.
- **🎯 Book profit (green):** a position up 10% or more from your average (change the target in ⚙ Settings, or per position). An alert fires once and repeats only after 24 hours.
- **💰 Deploy (blue):** the price is at or below your add level. The amount shown is the smaller of your add amount and the limit left. Positions without an add level signal on an 8% dip from average.
- **Near (amber):** within 2.5% of either level.
- **Swing watchlist:** stocks you plan to buy, with a "buy below" price and an amount. Deploy alerts work the same way; **Bought** moves a row into positions.
- **Paste from my sheet:** paste rows straight from Excel/Google Sheets ("Add 2L below 4.7k" is understood). Names are matched to NSE symbols and you can fix any before importing.
- **Sell / Buy more:** records trades, recalculates the average and keeps closed trades with booked P/L.
- **Prices:** Zerodha Kite quotes when logged in, else Yahoo, else the last saved price (labelled). Checked every minute while the page is open and every 5 minutes in the background during market hours. Alerts appear under 🔔 and as browser notifications.
- Data is per user (`swing.json`, or MongoDB when enabled) like everything else.

## v4.0: what changed — MongoDB storage and Docker

- **Data now lives in MongoDB** when `MONGO_URL` is set, which `docker-compose.yml` does for you. Redeploying, rebuilding or replacing the app no longer resets it. Stored there:
  - accounts, sign-ins and sign-in history;
  - every user's watchlists, synced holdings (all brokers), broker logins, net worth and goals, tax lots, fund X-rays and alerts;
  - the shared market-data caches.

  Each user's documents carry their account id, so users still see only their own data.
- **First start on an empty database imports your existing `data` folder**, so nothing from earlier versions is lost.
- **Dockerised:**
  - `Dockerfile` (Node 22 Alpine, non-root, health check);
  - `docker-compose.yml` (app + MongoDB 7 with a persistent volume, database not exposed);
  - `docker-compose.aws.yml` (adds Caddy with automatic HTTPS).

  Runs the same on Windows (Docker Desktop), a Mac mini and AWS. See **DOCKER.md**.
- **Backups:** `scripts/backup-mongo.sh` / `.ps1` and `scripts/restore-mongo.sh` (mongodump / mongorestore).
- **Health and status:** `/healthz` now also checks the database (503 when MongoDB is down); `/api/storage` (owner) shows the storage mode and any failed writes.
- **Without `MONGO_URL`** the app still runs with JSON files, exactly as before.

## v3.4: what changed — INDmoney through its official MCP server

- **INDmoney** (Connect brokers → INDmoney) now connects by default through INDmoney's own MCP server at `https://mcp.indmoney.com/mcp`, which is built in.
  - **Login:** press **Connect**, sign in on INDmoney's page (mobile, OTP, MPIN) and approve. No API key or daily access token. Standard MCP OAuth (PKCE, dynamic client registration); tokens are stored only in your account folder.
  - **Sync holdings** reads `networth_holdings` once per asset type the tool accepts (Indian stocks, mutual funds, US stocks, …; taken from the tool's own schema, v3.4.1):
    - Indian stocks go to **My holdings** (names without a symbol are matched against the listed-companies list);
    - mutual funds go to **Net worth → Mutual funds** (linkable to an X-ray portfolio for the look-through);
    - US stocks go to **Net worth → US / global stocks**.
  - INDmoney's other assets (EPF, FDs, …) are listed on Net worth as a reminder, not added, so nothing is counted twice.
  - **Read-only:** INDmoney's server has no trading tools, and this app still only allows its named read tools.
  - **Test holdings** shows exactly what the server returned and what the app understood, for checking the first sync.
  - The old INDstocks access-token route is still available under "Broker API".
- **Angel One** keeps its SmartAPI connection (read-only `getAllHolding`), unchanged.

## v3.3: what changed — search always works, Watchlists page

- **Search works when online sources are busy.** IOC, ONGC and similar searches failed because suggestions came only from Yahoo's online search, which was rate-limiting this server (HTTP 429). Search now uses a local list of every NSE and BSE company:
  - downloaded weekly from Zerodha's public instrument list (or NSE's EQUITY_L.csv), with ~170 large and mid caps built in for the first run;
  - matches both symbols and names ("IOC", "indian oil", "ongc");
  - calls Yahoo only when the local list has fewer than 3 matches, caches its answers for a day and pauses 10 minutes after a rate-limit.
- **Rate-limited valuation:** when Screener / Yahoo refuse a fundamentals fetch, the stock stays saved and is retried automatically after 20 minutes, with a clear message instead of an error.
- **⭐ Watchlists page** (menu → Main, and the mobile tab bar):
  - every watchlist as a tab, with a search box to add stocks straight into the list;
  - per stock: price, P/E vs sector, verdict, buy zone and status, upside to fair value, 52-week range and dividend yield;
  - filters (In buy zone, Buy ideas, Growth, Expensive, Not valued yet), sorting, ⇄ copy / move to another list, ✕ remove with Undo, ⟳ retry for stocks without data, rename and delete;
  - "+ New watchlist" opens straight into the new list.
- The watchlist picker bar now appears only on screens that use it (Value a stock, Valuation table, Picks, Plan, Reports, Thesis), with an "Open watchlist" button. The mobile tab bar is Value · Lists · Holdings · Net worth · More.

## v3.2: what changed — Model portfolio and US stocks

- **🧩 Model portfolio** (menu → Your portfolio): pick a risk profile (Conservative 40/50/10, Balanced 60/30/10, Aggressive 80/10/10 equity/debt/gold), a style (Dividend income, Growth, Value, All-weather blend), an amount, and a goal from Net worth (or years until you need the money).
  - **Asset split** with amounts and what to use for each part, next to your current mix from Net worth. Equity is cut automatically for goals under 3 or 5 years away.
  - **Stock basket** from the stocks this app has valued, scored for the chosen style. Filters per profile: quality score, debt, no small caps for Conservative. Weights respect per-stock (8 / 9 / 10%), per-sector (20 / 25 / 30%) and small-cap (0 / 15 / 40%) caps.
  - **Per stock:** amount, approximate shares, verdict, "Buy now / in 2–3 parts / on dips", why it is in and any red flags. Click a stock for its valuation.
  - **Save as watchlist** or download as CSV. The Dividend style fetches missing dividend histories in the background and refreshes itself.
- **🇺🇸 US stocks** (menu → Main): your own US list (search any SEC-registered ticker or company name) or 40 popular large caps.
  - **Data:** fundamentals from **SEC EDGAR** (10-K XBRL company facts, free and official); prices from **Stooq**, falling back to Yahoo.
  - **Valuation:** fair value = average of a fair P/E (from growth and a 0–100 quality score) and a 10-year free-cash-flow DCF at 9%, with bear / bull ±20%. It also shows the growth today's price already assumes.
  - **Screens:** Undervalued, Quality compounders, High growth, Dividend payers, Low P/E value; sortable columns.
  - **Detail sheet:** 6 years of revenue, profit, EPS and FCF; set your own growth assumption to see fair value change.
  - **Not covered:** banks / insurers are valued on earnings only; foreign 20-F filers are not covered.
  - **Server setting:** set `SEC_USER_AGENT="Your Name your@email.com"`, as the SEC asks of every client.

## v3.1: what changed — sign-in activity and "sign out everywhere"

- **👤 → Sign-in activity**: every device signed in to your account right now (browser and OS, network address or city, when it signed in, last active), with **Sign out** per device and **Sign out all other devices**. Below that, the last 30 events: sign-ins, wrong passwords, password changes, sign-outs.
- **Alerts in the top banner**: a sign-in from a device your account has not used before (last 7 days), and 3+ wrong-password attempts in 24 hours, each with a "Review sign-ins" button.
- **Location**: shown when the app runs behind CloudFront (forward the `CloudFront-Viewer-City` / `-Country-Name` headers) or Cloudflare; otherwise the IP address. No third-party lookup service is called.
- Wrong-password attempts are recorded only against existing accounts. Session tokens are never shown; each session has a separate short id used for "Sign out".
- Long dialogs now scroll inside the window.

## v3.0: what changed — backup, freshness warnings, goals, tax view, install as an app

- **Backup & restore** (👤 → Backup & restore): download one JSON file with everything in your account (watchlists, holdings, net worth, goals, alerts, plans, fund X-rays, tradebook). Broker logins and API keys are left out unless you tick the box (only for moving servers). Restore replaces matching files; "remove data not in the backup" makes it an exact copy. Before every restore the current data is saved to `.before-restore.json` in your folder.
- **Freshness warnings**: a banner when a Zerodha login has expired (they end every morning), when a broker's holdings were last synced 2+ trading days ago, when watchlist prices are old, or when Coin mutual funds could not be read. Each has a one-click fix (Log in / Sync now / Refresh prices) and can be dismissed for the session.
- **Net worth goals**: "₹5 Cr by Mar 2036" with a monthly investment and expected return. Shows the yearly growth needed, your assumption, your actual growth (from the daily history, after 2 months), projected value, On track / Stretch / Behind, and how much more to invest monthly to close a gap. Measure against net worth or investable assets (excludes property). A note appears when hand-entered values are 3+ months old.
- **Tax view** (menu → 🧾 Tax view): import your Zerodha Console tradebook (Equity, and Mutual funds) as CSV or Excel; re-importing is safe. FIFO lots give long- vs short-term gains per holding (click a row for its lots), this financial year's realised gains after set-off, exemption left and estimated tax. Ideas follow the sell-oldest-first rule: long-term gains to harvest within the ₹1.25 lakh exemption, positions that turn fully long term within 60 days, and losses at the front of the queue you could book. Rates: 12.5% LTCG above ₹1.25 L, 20% STCG, long term after 12 months (Finance Act 2024, unchanged in Budget 2026). Not handled: pre-2018 grandfathering, surcharge/cess, F&O, intraday, debt funds. An estimate, not tax advice.
- **Install as an app**: the app is installable (Android / desktop Chrome & Edge: 👤 → Install as an app; iPhone: Share → Add to Home Screen). Opens full screen with its own icon; shortcuts to Value a stock, My holdings and Net worth; a friendly offline page. Needs https (or localhost). Your data is never cached on the device.
- Views now have their own address (`/#networth`, `/#tax`, `/#portfolio`…), so a reload or a bookmark opens the same screen.

## v2.9: what changed — Net worth tab and Zerodha mutual funds

- **Net worth tab** (menu → Your portfolio → 🏦 Net worth): one number for everything you own minus everything you owe, with 30-day / 1-year change and a daily trend line (a snapshot is saved each day you open the page).
  - **Pulled automatically:** stocks from every synced broker account, and mutual funds from Zerodha Coin.
  - **Entered by hand:** EPF / PF, PPF, NPS, gold, real estate, fixed deposits, bonds / small savings, bank & cash, US stocks, crypto, insurance cash value, other assets. Liabilities: home, vehicle, personal and education loans, credit cards, other. Each entry has today's value, optional invested amount (for gain %), owner (Self / Spouse / Joint) and a note.
  - Asset mix by class (equity, debt, NPS, gold, real estate, cash, other), category cards (empty ones show where to add), one table of every entry with edit / delete.
- **Zerodha mutual funds:** the Kite MCP read-only tool `get_mf_holdings` is now allowed. *Sync from Zerodha* (on Net worth) or *Sync holdings* (on Connect brokers) reads stocks and Coin mutual funds for every logged-in Zerodha account: units, average NAV, NAV, value, P/L, folio. Funds held elsewhere are added by hand as "Mutual funds".
- **Look-through: what you really own.** Link each fund to its portfolio from **Mutual fund X-ray** (matched by name automatically when it is clearly the same scheme, e.g. "HELIOS FLEXI CAP FUND - DIRECT PLAN - GROWTH" → "Helios Flexi Cap"). The app then adds up each stock held directly plus its share inside every fund (fund value × the stock's weight), shows stocks you own both ways, how much of each fund overlaps your direct holdings, and your concentration. Click a stock for its valuation.
- No third-party MCP publishes the stocks inside an Indian mutual fund (AMFI / mftool MCPs give NAVs and returns only), so the fund's monthly portfolio file from its AMC website is still the source for the look-through.

## v2.8: what changed — sign-in and private data per account

- **Stock details open in place:** clicking a stock in My holdings, Focus list, Where to invest, Market today, Mutual fund X-ray or Alerts now slides its full valuation in over the page you are on. "← Back to …", Esc or a click outside closes it and you are exactly where you were (same tab, filter and scroll position).

The app now needs a sign-in, and every account's data is kept apart. Safe to put on a server (AWS or anywhere): nobody can see your holdings without your password, and other people you invite only ever see their own.

- **First run:** the server prints a one-time **setup code** (also in `data/auth/setup-code.txt`). Open the app, enter the code and create the **owner** account. Everything already in the app (watchlist, synced holdings, Kite/broker logins, lists, alerts, dividend plan, funds) moves into the owner's private folder `data/users/<id>/`. The code stops working once the owner exists.
- **No public sign-up.** Only the owner adds accounts (👤 → Manage accounts): reset a password, disable or remove an account (removing deletes that account's data).
- **What is private per account:** watchlist and lists, synced holdings from every broker, Kite / Angel One / Dhan / Groww / INDmoney logins and saved API keys, alerts, theses, buying plan, dividend plan, fund X-rays, valuation log, growth overrides. **Shared:** public market data caches only (fundamentals, Screener extras, dividends history, swing data), which hold no personal information.
- **Owner only:** broker keys in `.env` (other accounts enter their own on Connect brokers), manual fundamentals import (shared data), and the AI advisor (spends your Anthropic key; open it with `ALLOW_MEMBER_ADVISOR=1`). New accounts start with an empty watchlist rather than your curated list.
- **Security:** passwords hashed with scrypt + per-user salt; 256-bit session token in an `HttpOnly; SameSite=Lax` cookie (plus `Secure` on HTTPS), only its SHA-256 stored on disk; 5 wrong passwords lock that username for 15 minutes; changing a password signs out every other device; writes from other websites are refused; `nosniff`, `X-Frame-Options: DENY` and HSTS (on HTTPS) headers.

### Deploying on AWS (EC2 or Lightsail)

1. Run it behind HTTPS, never plain HTTP on the internet (the password and cookie would travel in clear text). Easiest: **Caddy** on the same box gets a free certificate automatically:
   ```
   # /etc/caddy/Caddyfile
   watchlist.example.com {
     reverse_proxy 127.0.0.1:4173
   }
   ```
   Or an **Application Load Balancer** with an ACM certificate forwarding to the instance.
2. Start the app with:
   ```
   PUBLIC_URL=https://watchlist.example.com TRUST_PROXY=1 COOKIE_SECURE=1 node server.mjs
   ```
   Keep the default `HOST=127.0.0.1` when Caddy is on the same machine. With a load balancer use `HOST=0.0.0.0` and let the security group allow port 4173 **only from the load balancer**.
3. Security group: open 443 (and 80 for the certificate) only; SSH (22) only from your own IP.
4. Keep `data/` on the instance's disk (or point `DATA_DIR` at a mounted EBS volume) and back it up; it contains broker sessions, so treat it like a password file (the app writes them with mode 600).
5. Read the setup code from the log (`journalctl -u equity-watchlist` if you run it as a systemd service) and create your owner account straight away.

| Setting | Default | Use |
|---|---|---|
| `HOST` | `127.0.0.1` | Address to listen on (`0.0.0.0` behind a load balancer) |
| `PUBLIC_URL` | `http://localhost:4173` | Your https address (OAuth return link for Angel One / Dhan MCP) |
| `TRUST_PROXY` | off | `1` when Caddy / nginx / ALB sits in front (reads `X-Forwarded-Proto` / `-For`) |
| `COOKIE_SECURE` | off | `1` to always mark the session cookie Secure |
| `SESSION_DAYS` | `30` | How long a sign-in lasts |
| `DATA_DIR` | `./data` | Where all data lives |
| `SETUP_CODE` | random | Fix the first-run setup code instead of a random one |
| `ALLOW_MEMBER_ADVISOR` | off | Let other accounts use the AI advisor (your API key) |

Kite note: Zerodha's Kite MCP login opens on kite.zerodha.com and links to the session the app started, so it works from a server too; each account logs into its own Zerodha.

## v2.7: what changed

- **Full redesigns** (🎨 menu → "Full redesigns"; optional, Indigo ledger stays the default). Each changes type, shapes, spacing, surfaces, header and menu, not just colours:
  - **Terminal**: trading-terminal look: black, monospace (JetBrains Mono), compact square tables with zebra rows, amber headings, green data, bracketed [ BUTTONS ], one-line header with a blinking cursor.
  - **Glass**: aurora gradient background, frosted translucent cards and dialogs, gradient pill buttons, a floating rounded menu.
  - **Editorial**: financial-newspaper style: salmon paper, Playfair Display / Source Serif headlines, centred masthead with a double rule, hairline rules instead of cards, underlined tabs.
  - **Vibe** and **Vibe night**: the Gen-Z neo-brutal look, now optional.
- Theme picker groups colour themes and full redesigns, with a one-line description for each redesign.

## v2.6: what changed

- **Theme reverted**: the Gen-Z "Vibe" themes are removed and Indigo ledger is the default again (anyone who picked Vibe is moved back to Indigo). The other themes stay in the 🎨 picker.
- **Menu**: fully open on the right with labels on screens 1400px and wider; a slim icon rail that expands on hover between 1100 and 1400px; drawer / bottom tab bar on smaller screens.

## v2.5: what changed

- **Growth lens** (stock card): values a stock on where its earnings could be in 5-15 years: your expected growth for 5 years, then half of it, an exit P/E that follows return on capital (25 / 20 / 15), discounted at your required return (12%). Shows growth-adjusted fair value (bear / base / bull), the growth today's price already assumes, your expected yearly return and PEG. Edit the assumptions live and save them per stock. Fast compounders that pass the growth and durability gates and are fairly priced for their growth are no longer marked "avoid": they read "Growth buy (growth justifies P/E)" or "Quality growth: fair for its growth" (cyclicals excluded). The Focus list and Where-to-invest use it too.
- Model fix: lenders (banks, NBFCs) are no longer failed on operating-cash-flow tests, which do not fit lending businesses.
- **Mutual fund X-ray** (menu → Screens): upload a fund's monthly portfolio Excel (or CSV, or a table pasted from Value Research / Moneycontrol). Equity holdings are kept, matched to NSE symbols (your watchlist, then Screener's search; fix any by hand), tracked and valued in the background. The fund page shows weighted P/E, valuation mix by weight, growth-justified share, overlap with your holdings and each holding's verdict and growth lens.
- **In-app dialogs** replace every browser prompt / confirm / alert, including a richer "Create a watchlist" dialog (quick-pick names, start empty / from your holdings / as a copy).

## v2.4: what changed

- **Layout fixed** for the right-hand menu: on wide screens it is a slim icon rail that expands over the page on hover / keyboard focus (no more squeezed, clipped content); medium screens use the ☰ Menu drawer; phones get a bottom tab bar (Value · Market · Holdings · Dividends · More).
- **Gen-Z "Vibe" look is the new default** (light) plus "Vibe night" (dark): chunky outlined cards with hard shadows, pill buttons, a lime sticker label, a gradient headline and the Bricolage Grotesque display font. All earlier themes are still in the 🎨 picker; once you pick one it is remembered.

## v2.3: what changed

- **Menu is a permanent right-hand sidebar** on screens 1100px and wider (icons, compact rows); on narrower screens it is still a drawer opened with ☰ Menu.
- **Market today works from your Kite login**: today's movers among your watchlist and holdings from Kite's live quotes (Yahoo if Kite is not logged in): 52-week highs / lows (within 2%), most active by volume and by value, top gainers and losers. NSE's whole-market lists are still available as a source but NSE blocks many home connections, so they are no longer the default; "Volume gainers" was removed (needs average-volume data Kite does not provide).

## v2.2: what changed

- **Peer comparison reworked**: the stock card shows Screener's own peer table (same industry, same columns: CMP, P/E, market cap, dividend yield, quarterly profit and sales with growth, ROCE, plus the industry median), with your stock highlighted and each peer's verdict in this app (or a Value button). Below it, a plain-English comparison with the stocks you track in the same industry (falls back to the sector when you track fewer than 2 in the industry).
- **Dividend lens and swing overlay now come from Screener** (the same site as the fundamentals) instead of Yahoo, which rate-limits many home connections: yearly dividend per share (EPS × payout %), dividend yield, years paid, 5-year growth, payout; and Screener's price/volume chart data for the 50/200-day averages, RSI and breakouts. Yahoo is only a fallback. Each panel now says what it is.
- Cached in `data/screener-extra.json` (peers 7 days, swing 6 hours); the dividend planner and its goal tab use the Screener dividend figures too.

## v2.1: what changed

- **P/E for synced holdings**: My holdings now shows P/E and sector P/E (official, or "~" estimate from tracked peers) for every holding.
- **Header status**: the "Price + news auto-refresh" pill was only a status label, not a button. It is now a plain status line: "● Prices updated 3:45 pm" (or "Server running" / "Server not running"), with the refresh schedule on hover.
- **Market today** (menu → Main): NSE-style lists of new 52-week highs, new 52-week lows, most active by volume, most active by value and volume gainers, with LTP, change, volume, value (₹ Cr), P/E, sector P/E, whether you track/hold it and its verdict. Uses NSE's market-wide APIs when NSE answers your network; otherwise ranks your own watchlist + holdings from Yahoo quotes (and says so). Cached 5 minutes in market hours.

## v2.0: what changed

- **Themes** (🎨 in the header): Indigo ledger (default), Indigo night, Midnight amber (the Dividend Income Planner palette), Ivory & espresso, Forest and Slate (high contrast). Remembered per browser.
- **Dividend planner → Goal planner tab**: the "Dividend Income Planner" page rebuilt in the dashboard style: monthly goal, three allocation methods, up to 15 stocks (top 15 by yield), editable price / dividend with live values for tracked stocks, plan table, capital-allocation donut, CSV download. Fixed the original page's "Equal capital per stock" maths, which planned only 1/n of the goal.
- **INDmoney via its official API** (INDstocks): paste the daily access token in the INDmoney card under Connect brokers; read-only `GET /user/profile` and `GET /portfolio/holdings`. The CSV import stays as a fallback.
- **Focus list** (Your portfolio → Focus list): ranks your holdings (65% business quality + 35% valuation), marks the top 25–30, and sorts each into Accumulate / Hold / Trim / Exit / Review with reasons, weight now → equal-weight target and a suggested ₹ move; suggests watchlist ideas when you hold fewer stocks than the list size.

## v1.9: what changed

- **Sync feedback**: Sync buttons show a spinner, and a toast confirms "Synced N holdings from <account>" with a **View holdings** shortcut (also for Angel One / Dhan / Groww and CSV imports). Failures show a red toast.
- **My holdings** (was "Portfolio & broker import"): holdings are now at the top, with one tab per broker account (All accounts · each Zerodha login · Angel One · INDmoney CSV …). Inside an account tab, quantity, cost, value and P/L are that account's own. Syncing and CSV import moved into the collapsible "Add or sync holdings" panel; Connect brokers only handles connections.
- **Menu**: Value, Growth and Dividend screens are one entry ("Value · Growth · Dividend screens") with tabs, and follow the selected watchlist. Your curated research (curated watchlist tabs, buying plan, thesis, reports) sits in a collapsible "My research" group.
- **Dividend income planner**: add dividend stocks (search, or import your holdings), see dividend per share (last 12 months, editable), yield, annual and monthly income, safety, years paid, 5-year growth and payment months; an income calendar; progress to a monthly-income target; a year-by-year projection with monthly investment, dividend growth and reinvestment; and dividend ideas from your tracked stocks. Saved in `data/dividend-plan.json`.
- Dividend history that cannot be downloaded is marked "history unavailable" and retried after 6 hours (and Yahoo rate-limits pause requests for 10 minutes) instead of being re-requested on every page view.

## v1.8: what changed

- **Search as you type**: suggestions appear while you type a company name, NSE symbol or BSE code. Stocks you track come first with price, P/E, sector P/E and verdict; NSE and BSE listings from Yahoo's search follow (a company on both shows once, as NSE). Arrow keys + Enter to value, **+ Watchlist** (or Ctrl+Enter) to move a suggestion into the selected watchlist; its data is fetched in the background. Untracked suggestions show a quick price / P/E preview.
- **Your own watchlists**: the existing list is the default "My watchlist". Create more (+ New watchlist), pick stocks for each (Choose stocks), switch with the Watchlist selector; every screen follows the selected list.
- **BSE-listed / newly listed stocks**: add by BSE scrip code (e.g. 544252) or from a BSE suggestion. Prices come from Yahoo `.BO` / Google `BOM`, fundamentals from Screener; NSE-only sources are skipped for them.
- **Sector P/E**: it used to come only from NSE's quote API, which blocks most non-browser clients, so it was missing for every stock. It now also comes from Screener's peer table (industry median, saved on the next fundamentals refresh: use Valuation table → Refresh all with "Re-fetch even if fresh" once). Until then a "~" estimate shows the median P/E of the same-sector stocks you track (display only; not used in the valuation).
- **Data for every listed stock**: stocks on a watchlist with no fundamentals are fetched automatically in the background (on start and when added). Selecting a stock whose refresh fails now shows its saved data with its age instead of nothing.

## v1.7: what changed

- **Several Zerodha accounts at once** (Connect brokers): each account is its own login slot with Log in / Sync / Disconnect; add up to 8. Zerodha expires logins daily, so log in again when a slot says so.
- **Alerts** (🔔 in the header): logged when a stock enters its buy zone or its verdict changes class; checked after each 15-minute price refresh and whenever the app is opened; optional browser notifications.
- **Where to invest ₹X**: splits an amount across buy-zone stocks, weighted by quality and upside, capped per stock and per sector against your synced portfolio.
- **Stock card extras**: dividend lens (yield, unbroken years, 5-yr growth, payout, Safe / Watch / At risk), swing overlay (50/200 DMA, golden cross, RSI(14), 20-day volume breakout), and a peer comparison drawn from the stocks you track. A "Dividend" tag (Safe payer yielding 2%+) joins Value / Growth.
- **Portfolio health card**: concentration by stock, sector and market cap, valuation mix, value/growth/dividend tilt, and warnings.
- New files: `classify.mjs` (server-side verdicts), `dividends.mjs`, `technicals.mjs`, `peers.mjs`, `alerts.mjs`, `allocate.mjs`, `health.mjs`; tests in `test/features.test.mjs`. Dividend and price history come from Yahoo's public chart endpoint (best effort, cached).

## v1.6: what changed

- **Home = "Value a stock".** Type an NSE symbol or company name; the stock is added and valued (fair value bear/base/bull, buy zone, Value / Growth / Buy verdict, reasons). Everything else moved into the **☰ More** side menu.
- **Portfolio & broker import** (side menu): holdings from Kite, Angel One, Dhan and Groww (set up under *Connect brokers*), plus a CSV import for INDmoney or any broker (`symbol, quantity, average price`; INDmoney has no public holdings API). "Add all holdings & value them" adds them to the watchlist and fetches fundamentals; the table filters by Buy zone / Value / Growth / Wait / Expensive.
- New endpoints: `GET /api/search`, `POST /api/holdings/import`, `POST /api/holdings/add-to-watchlist`. Verdicts are rule-based screens, not advice.

Run locally:

```bash
npm start
```

Open `http://localhost:4173`.

This MVP stores the watchlist server-side, refreshes daily prices and 52-week ranges through a Yahoo Finance market-feed fallback, and retrieves one recent headline per stock through Google News RSS. It runs a 15-minute scheduled price refresh during NSE cash-market hours while the server is running. Use a licensed India-market provider before relying on it for investment decisions or production use.

The `Refresh sources` button immediately refreshes the full published watchlist, writes it to `data/watchlist.json`, and makes the current state available to later sessions. Price/news feeds update facts only. Valuation labels and investment actions require a reviewed research update with evidence.

## Category Tabs & Pagination

The Watchlist is split into distinct tabs with counts and pagination (max 10 stocks per page):

- **Core** — high-conviction compounders and durable-moat businesses suited for large, long-hold allocations.
- **Satellite** — growth, turnaround, thematic, and speculative opportunities.
- **Avoid** — avoid-rated businesses with structural headwinds, poor capital allocation, or unattractive risk/reward.
- **All Stocks** — full portfolio view across all categories.
- **Value / Quality top 10**, **Momentum top 10**, and **Growth top 10** — curated, ranked candidates selected from the current watchlist.
- **New Age candidates** — a higher-risk shortlist of newer platform, technology, and emerging-business names. These are not predicted multibaggers.

These four factor tabs are curated research lists, not quantitative live screens. The current app does not calculate audited fundamental-value scores or benchmark-relative price/volume momentum. Confirm financial statements, current valuation, price history, and risk independently; use the list as a starting point for research, not a buy recommendation.

Each tab supports sorting, searching by company/ticker, filtering by account or action, and quick page navigation (`‹ Prev`, page numbers, `Next ›`).

## Dark Theme

A theme toggle in the header (`🌙 Dark` / `☀️ Light`) lets you switch between a bright daytime theme and an eye-friendly dark palette. Theme preferences are persisted locally in `localStorage` and automatically detect your operating system's color scheme preference on initial load.

## Reports

A second top-level view (`Watchlist` / `Reports`) adds three report types, built from the same `data/watchlist.json` plus a new `data/history.json` audit log:

- **Dashboard** — portfolio summary cards, bucket/action/valuation breakdown bars, a "needs attention" list (stale prices, unconfirmed tickers, failed refreshes) and a "least recently reviewed" list (stocks whose action/valuation/notes haven't been touched in the longest time).
- **Printable report** — a clean, print-styled view for either the full watchlist (grouped by action, e.g. all "Buy gradually" names together, then "Watch", then "Avoid") or a single stock (full detail plus its change history). Use the `Print / save as PDF` button — it uses the browser's native print dialog, so "Save as PDF" there produces a PDF with no extra dependencies.
- **Change history** — a searchable, timestamped log of every change to a stock's bucket, action, valuation, KPI or research note, newest first.

### How the change log works

`server.mjs` now diffs every write to `data/watchlist.json` against the previous version:

- Changes to **bucket / action / valuation / kpi / note** are logged as individual timestamped events (`data/history.json` → `changes`). These are rare and meaningful, so every change is kept (capped at the most recent 2,000).
- **Price** is logged as at most one snapshot per stock per IST calendar day (`data/history.json` → `priceSeries`), not on every 15-minute refresh — otherwise the log would be almost entirely price noise. This is what powers the small price-trend sparkline in the stock detail panel and in the single-stock printable report.

New endpoint: `GET /api/history` (optionally `?id=<stockId>` to scope to one stock).

## Financial advisor

A fourth Reports tab (**Advisor**), plus an "Ask the advisor" button in the stock detail panel, calls the real Claude API — using **your own** Anthropic API key, at **your own** cost — to suggest, per stock:

- a recommended **investment action** (Buy gradually / Buy on dips / Buy on correction / Wait for correction / Watch / Avoid),
- a refreshed **valuation** label,
- a **style** tag: exactly one of **Core** (durable-moat, large long-hold allocation), **Satellite** (smaller/thematic, more idiosyncratic risk, sized smaller), **Growth** (prioritises expansion over current profitability), or **Momentum** (case rests on price action/a re-rating catalyst rather than durable quality — needs tighter risk management),
- a **long-term-story verdict** (Intact / Weakening / Broken / Too early to tell) with one paragraph of reasoning,
- a one-line key risk, a confidence level, and a caveat about data/knowledge limitations.

Both advisor entry points include a **Research lens** selector: Balanced, Value, Growth, or Momentum. The lens changes which evidence the model prioritizes; it is not a quantitative screener. The Value lens requires verified earnings/cash-flow and balance-sheet data, and the Momentum lens requires price history, relative-strength benchmarks, and volume. When those inputs are missing from the watchlist, the advisor is instructed to say the factor is unassessed rather than invent evidence. The selected lens is remembered in this browser.

**Nothing is ever applied automatically.** Every suggestion — single-stock or bulk — is shown for your review first; you tick/accept the ones you agree with, and only those are written to `data/watchlist.json` (which also logs them to the change-history audit trail, so you can see exactly what the advisor changed and when).

### Setup

1. Get an API key at https://console.anthropic.com.
2. Either `export ANTHROPIC_API_KEY=sk-ant-...` before `npm start`, or copy `.env.example` to `.env`, fill it in, and run `npm run start:advisor` (requires Node 20.6+ for `--env-file`).
3. Optionally set `ADVISOR_MODEL` to a different model name (defaults to `claude-sonnet-5`). A faster/cheaper model is a reasonable choice if you plan to run the advisor across many stocks at once.

Every advisor call is billed to your key under Anthropic's usage-based pricing (see https://www.anthropic.com/pricing for current rates). The rest of the app — prices, news, reports, history — works fully without this key; the advisor is the only feature that needs it, and it fails with a clear message rather than crashing if the key isn't set.

### Bulk-refreshing the Watch list

Reports → Advisor → scope "All Watch stocks" → **Run advisor**. It calls the API twice-concurrently (a light rate limit) and shows results as they come in — action, valuation, style, verdict, confidence — with a checkbox per row (pre-ticked on success, unticked on error). Review, untick anything you disagree with, then **Apply selected**.

The Watchlist also has a dedicated **Downturn top 10** tab. It displays the ten curated names in rank order; select any row to review its full thesis, KPI, notes, recent changes, and available price history in the detail panel. This downturn list is separate from the AI research lens and is not automatically recalculated from Value/Growth/Momentum runs.

## Product roadmap ideas

- Add licensed, timestamped financial-statement and price/volume feeds, with visible source links and freshness status before generating scores.
- Once data quality is in place, calculate explainable factor scores (value, growth, momentum, quality, and risk) from explicit metrics, then let users choose weights and create a screened Top 10.
- Add portfolio-aware exposure, concentration, drawdown, and watchlist-change alerts, with configurable thresholds and a reviewable audit trail.
- For a commercial launch, add user accounts, encrypted per-user credentials or managed model billing, rate limits, entitlement plans, data-provider licensing, and legal/compliance review for the markets served.

### On accuracy

The advisor is a large language model reasoning from what it knows about each business, not a live data feed — it has no access to real-time financial statements or filings, and its knowledge has a training cutoff. It's designed to say so ("caveat" field) rather than guess confidently at very recent numbers. Treat its output the way you'd treat a well-read analyst's first pass: a useful starting point to verify against actual filings and current data, not a final answer — this app does not attach a screen for evaluating AI-model accuracy, so use ordinary judgement about how much to trust any given suggestion. This is a personal research tool, not licensed financial advice.

### Data-integrity fix

Previously, the app republished its full local state to the server on *every* page load, regardless of whether the server already had newer data. Opening the app in a fresh browser or device (empty `localStorage`) would silently overwrite `data/watchlist.json` — including any research you'd already saved — with the app's built-in defaults. The app now loads from the server first and only republishes when the server is confirmed empty (first run ever) or after an explicit edit/refresh, so a second browser or device no longer clobbers the server's live data.

## Valuation tab (rule-based verdict + buy zones)

A top-level **Valuation** view shows, for every stock with fundamentals: price, 52W range, P/E, fair P/E, P/B, ROCE, ROE, promoter %, a valuation view (Undervalued / Fair / Fair to rich / Rich / Very rich), a buy zone, the gap to that zone, and a status (In zone / Below zone / Above zone / Wait (far above)). Nothing is written to your watchlist automatically.

- **Where the data comes from:** click **Fetch from Yahoo** (or the ↻ on a row). `fundamentals-yahoo.mjs` calls Yahoo Finance's free, unofficial endpoints (no API key): `quoteSummary` for price, P/E, P/B, ROE, 52W range and insider holding, and `fundamentals-timeseries` for annual revenue, net income, EBIT, assets, current liabilities, debt and equity. The app derives the rest itself: 3-year sales/profit CAGR, ROCE (EBIT ÷ (assets − current liabilities)), and borrowings vs equity. Results are cached in `data/fundamentals-cache.json` (created on first fetch; no seed file) and re-fetched only when older than 7 days or forced with ↻.
- **Limits you should know:** Yahoo's endpoints are unofficial and can change or rate-limit without notice (errors are shown per stock; set `YAHOO_DEBUG=1` to log which data blocks came back). Coverage of Indian small caps is patchy, so some fields can be missing; the row then shows what was missing and the model falls back to a 10% growth assumption. Numbers will not match Screener exactly: ROCE is derived by this app, and "promoter %" is Yahoo's insider holding (approximate, and there is no 3-year promoter-change figure, so the promoter-selling penalty is not applied). A `CHECK:` flag appears when Yahoo's price differs >20% from your watchlist price or the company name does not match the ticker.
- The maths lives in `valuation.mjs` (`MODEL` holds every threshold; the rules are printed under the table). P/E is re-scaled to the live price using the EPS implied when the fundamentals were captured.
- Manual override: **Manual CSV override** or `POST /api/fundamentals` with `{csv}` / `{entries}`. `GET /api/valuation` returns computed rows; `GET /api/fundamentals` returns the cache.
- The optional Claude advisor (needs `ANTHROPIC_API_KEY`) includes a stock's fundamentals and computed view when available.

## v0.2: more accurate valuation, Plan tab, checks

- **Sector-aware rules** (`valuation.mjs`, profile auto-set from Yahoo's industry, override with a `profile` column): *financial* (banks/lenders) uses P/B vs a fair P/B from ROE; *cyclical* normalises P/E on 4-year average profit; everything else uses P/E vs a fair P/E.
- **Cash-flow quality:** fair P/E is cut for weak cash conversion, negative free cash flow, and heavy debtor/inventory days.
- **Sector P/E (NSE):** `nse.mjs` pulls the NSE quote (P/E, sector P/E, industry) as a supplement, and as a fallback when Yahoo fails. NSE blocks many non-browser clients, so this is best-effort and never fatal.
- **Fair value range:** bear / base / bull (0.75× / 1× / 1.25× the fair multiple) with upside to base.
- **Data freshness:** rows older than 90 days are faded and marked ⚠. A daily job (after 19:00 IST) refreshes fundamentals older than 7 days, up to 15 stocks; set `AUTO_FUNDAMENTALS=0` to disable.
- **Plan tab:** record buys per stock; triggers are measured from your first buy (Standard −15/−25/−35/−45%, Smaller −25/−40%). ADD only appears when the valuation gate is OK, otherwise HOLD. Shows invested vs planned maximum, average cost and P/L, sector exposure (⚑ above 25% of the plan), and a stress table (cash needed if every stock falls 10–40%, vs your cash reserve). Data is in `data/positions.json`.
- **Manage stocks:** add a stock or fix a wrong ticker (e.g. Apollo) from the Plan tab. Four stocks from the small-cap plan (Anand Rathi Wealth, Gravita, Safari, Shaily) are pre-added.
- **Data checks:** *Yahoo vs Screener* compares cached Yahoo numbers with 20 Screener figures captured by hand on 1 Oct 2026 (`data/reference-check.json`, never used for valuation). *Forward tracker* logs each verdict daily (`data/valuation-log.json`) and reports what prices did afterwards by verdict. A true historical back-test needs historical fundamentals, which this app does not have.
- **Tests:** `npm test` (Node's built-in runner; no dependencies).

## v0.3: Best 30 tab and Yahoo rate-limit handling

- **Best 30 (10-yr) tab** in the Watchlist: 12 core compounders, 12 quality-growth names and 6 small-cap compounders, shortlisted on 4 Oct 2026 from this watchlist (durable business, returns, runway; excludes loss-making, theme-driven and governance-flag names). It is a research shortlist, not a recommendation or a return forecast. The list lives in `best30` at the top of `public/app.js`. On the Valuation tab, tick **Best 30 only** and set **Max stocks** to 30 to fetch fundamentals for exactly these.
- **429 from Yahoo (`crumb request failed (HTTP 429)`):** Yahoo throttles by IP, and retrying only prolongs it. The fetcher now tries three crumb routes (query1, query2, finance.yahoo.com cookie), then starts a cooldown (10 minutes, or Yahoo's `Retry-After` up to 30). During the cooldown no Yahoo requests are made, a batch stops after the first throttled chunk, and the UI says when to retry. Stocks already fetched are kept. Calls are spaced 1.2 s apart, and the 15-minute price refresh now runs 3 requests at a time instead of 5, to avoid triggering the throttle. `GET /api/health` shows `yahooCooldownUntil`.

## v0.4 – NSE as a real fallback
- Source selector on the Valuation tab: **Yahoo, NSE if blocked** (default) or **NSE only**. Env `FUNDAMENTALS_SOURCE=nse` sets the default for scheduled runs.
- If Yahoo is rate-limited (HTTP 429) or cooling down, the app asks NSE instead of giving up.
  - Stock already has cached statements: keeps growth/ROCE/cash-flow and refreshes only price, P/E, sector P/E and 52-week range (`nseRefreshedAt`).
  - No cached data: builds a thin entry; the valuation is marked **low confidence** (P/E vs sector P/E only).
- NSE has its own 5-minute cooldown and 15 s timeout when it returns 403/429.
- NSE's quote API has no sales/profit growth, ROCE or cash flow, so those still need Yahoo (or the CSV override).

### Diagnosing blocks
Open `http://localhost:4173/api/diagnose` – it probes Yahoo and NSE once and shows the HTTP status each returns from your network. 429 = your IP is throttled (wait 30–60 min, or try a phone hotspot/another network); 403 = treated as a bot. Restart the server to clear the in-memory cooldowns.

## v0.5 – Screener.in source and P/E on the watchlist
- **Source "Screener → Yahoo → NSE"** (default): the app reads the public Screener.in company page (consolidated, else standalone) for P/E, ROCE, ROE, book value, 3-yr sales/profit CAGR, borrowings, reserves, cash conversion, debtor/inventory days, promoter holding and sector. It falls back to Yahoo, then NSE, each with its own cooldown. Other choices: Screener only / Yahoo only / NSE only.
- Screener is polite-rate-limited (2.5 s between stocks, 10-minute cooldown on 429). Fetch 5–10 stocks at a time. Respect Screener's terms; this is for personal research.
- Parsing follows Screener's current page layout. If the layout changes you get "layout not recognised" rather than wrong numbers; the Manual CSV override remains the fallback.
- The Watchlist table has a **P/E (fair)** column: today's P/E (re-scaled to the latest price), the model's fair multiple and the valuation view. It shows "—" until fundamentals are fetched.

## v0.6 – Value picks tab
- **Value picks → Undervalued & fair**: every stock the model rates Undervalued or Fair, cheapest versus its fair multiple first. Filters: only in/below buy zone, include Fair to rich, hide low-confidence (NSE-only) rows.
- **Value picks → My 10 wishlist**: drag stocks from the list (or press +) into your own list of up to 10; it is saved in `data/custom-list.json`. The table shows the fetched data for those stocks and "Fetch data for my list" pulls only those, which keeps requests to Screener/Yahoo/NSE low.

## v0.7 – Refresh all
Valuation tab → **Refresh all** runs a background job over the whole watchlist (one stock at a time, spaced out), skipping stocks fetched in the last 7 days unless "Re-fetch even if fresh" is ticked. Progress shows in the page and survives reloads; Cancel stops it. If every source rate-limits three stocks in a row it pauses; run it again later and it continues with the stocks that are still missing.

## v0.8 – Largecap / Midcap / Smallcap tags
Each stock with fundamentals gets a cap tag next to its name (Watchlist, Valuation, Value picks) and a cap filter on the Valuation and Value picks tabs. Market cap comes from Screener (or Yahoo), scaled to the latest price. Classes follow the SEBI/AMFI scheme (large = top 100, mid = 101–250, small = rest) using approximate rupee cut-offs in `MODEL.capBands` (`valuation.mjs`: large ≥ ₹1,00,000 Cr, mid ≥ ₹33,000 Cr). AMFI republishes the real list each January and July; adjust the two numbers when it does.

## v0.9 – Visual refresh
`public/theme.css` restyles the app (indigo header band, segmented main nav, stat tiles with a colour edge, verdict/status chips). Each valuation row gets a **gauge** (today's multiple against fair, left of the centre mark = cheaper) and each price a **52-week range bar**. Works in light and dark themes. Delete the theme.css link in `index.html` to go back to the old look.

## v1.0 – Quick add
Valuation tab → **+ Add a new stock**: type an NSE symbol (the part in `screener.in/company/SYMBOL`), optionally a name, and press **Add & get valuation**. The stock is added to the watchlist and its fundamentals are fetched immediately (Source setting applies). If no name is given the real company name is filled in from the data source. IndiGo (`INDIGO`) is now in the default watchlist.

## v1.1 – Google Finance prices and Zerodha Kite (MCP)

New **Integrations** tab, a **price-source chain**, and an optional read-only **Kite MCP** connection.

### Price sources
Prices are taken from the first working source in `PRICE_SOURCES` (default `kite,yahoo,google`; set e.g. `PRICE_SOURCES=google,yahoo`). Yahoo behaves exactly as before; **Google Finance** is the new fallback, and **Kite** is skipped unless enabled and logged in. Each stock records which source priced it (`priceSource`).
- **Google Finance** (`googlefinance.mjs`): Google has no public API, so this reads the public quote page (`google.com/finance/quote/SYMBOL:NSE`). It reads price, 52-week range and previous close. If the layout is not recognised it fails with a clear message and the next source is used, never a guessed number. A price more than 40% away from the stored close is rejected as a probable wrong instrument. A 403/429 starts a 10-minute cooldown. For a fully supported Google route, use Google Sheets' `GOOGLEFINANCE()` function instead.
- **Kite last-traded price** comes in one batched call per refresh. Kite has no 52-week range, so that is topped up from Yahoo/Google at most once a day (`rangeUpdated`).
- **Compare sources:** Integrations tab, or `GET /api/price-compare?symbol=RELIANCE`, shows Google, Yahoo and Kite side by side. Run this first on your network to confirm each feed works. `GET /api/diagnose` also probes Google and Kite now.

### Zerodha Kite via MCP (read-only)
`kite-mcp.mjs` is a small dependency-free MCP client (Streamable HTTP, JSON or SSE replies) for [Zerodha's Kite MCP server](https://github.com/zerodha/kite-mcp-server).
1. Start with `KITE_MCP_ENABLED=1` (optionally `KITE_MCP_URL`, default hosted `https://mcp.kite.trade/mcp`; use your own URL if you self-host).
2. Integrations tab → **Log in to Kite**. Zerodha's login page opens; sign in there. No API key, secret or password is stored by this app.
3. **Sync holdings** stores your holdings in `data/kite-holdings.json` (git-ignored) and lists them against the watchlist: quantity, average cost, value, P/L, and which held stocks are not on the watchlist.
4. **Several Zerodha accounts:** one login is one account. Sync, press **Disconnect**, log in as the next account, sync again; holdings are combined per symbol and show which account holds what.
- **Read-only by design:** only `login`, `get_profile`, `get_holdings`, `get_positions`, `get_margins`, `get_quotes`, `get_ltp`, `get_ohlc`, `get_historical_data` and `search_instruments` can be called (`READ_ONLY_TOOLS`). Order, modify, cancel and GTT tools are refused in code before any request is made, even on a self-hosted server that exposes them.
- The MCP session id is saved in `data/kite-session.json` (git-ignored, mode 600) so a restart does not force a new login. Kite expires logins daily, so log in again each trading day; until you do, refreshes quietly use the next price source.
- Endpoints: `GET /api/kite/status`, `POST /api/kite/login`, `POST /api/kite/sync` (`{label}`), `GET /api/kite/holdings`, `POST /api/kite/disconnect`, `POST /api/kite/remove-account`, `GET /api/kite/tools`.
- Holdings are not written into the Plan tab automatically; the Plan's ladder depends on your first-buy price and date, which holdings do not carry.

### Verification status
Covered by `npm test` (Google parser and fetch/cooldown logic, and the Kite client against a fake MCP server over JSON and SSE, including session reuse, expiry, login-required and the read-only guard). The Google parser is built from the known page markup but was **not** checked against a live Google page, and the Kite client was **not** run against the live Zerodha server (neither was reachable where this was built). Run `/api/price-compare` and the Kite login once on your machine to confirm both.

### Kite login troubleshooting
- Integrations tab → **Log in to Kite** shows the Zerodha link (use it if no tab opened) and then polls: the status turns to "Connected" by itself once you finish signing in. Then press **Sync holdings**.
- **Diagnose** (or `GET /api/kite/diagnose`) runs connect → tools/list → login → get_profile and shows which step fails.
- The login link is decoded from prose, markdown or JSON (Go escapes `&` as `&`, which used to produce a broken link).
- Kite's login is tied to the MCP session that asked for it, and Zerodha lists the AI clients it supports; if Diagnose shows the login link arrives but get_profile stays "not logged in" after you sign in, the hosted server is not linking this client's session. In that case self-host the Kite MCP server (needs your own Kite Connect API key) and set `KITE_MCP_URL`.

## v1.2 – Thesis tracker
Thesis tab: for each stock, write **why you own it** and the measurable conditions under which that reason stops being true ("thesis holds while ROCE ≥ 15"). Stored in `data/theses.json`.
- Metrics: ROCE, ROE, 3-yr sales/profit growth, promoter holding and 3-yr change, borrowings ÷ reserves, cash conversion, P/E, P/E ÷ fair multiple, fall from 52-week high. Operators: ≥ ≤ > <. One-click starting points are offered in the form.
- Each condition shows ✓ holds, ✗ broken (with the date it first broke) or "no data". A thesis is **Broken** if any condition fails, **Intact** if none fail and at least one is checkable, otherwise "No data yet".
- Conditions are re-checked whenever the tab or `GET /api/thesis` is loaded, so they follow every fundamentals refresh. When the overall status flips, an entry (field `thesis`) is added to Reports → Change history.
- Broken theses on stocks held in a synced Zerodha account are shown first and counted separately.
- Caveats: it is only as current as the fundamentals (the "as of" date is shown); a condition with no data is never treated as broken; lenders and conglomerates with finance arms (for example M&M) can show high borrowings ÷ reserves, so choose conditions that suit the business. A tracker for your own reasoning, not advice.
- Endpoints: `GET /api/thesis`, `POST /api/thesis/save` (`{symbol, reasons, conditions[]}`), `POST /api/thesis/remove`.

### Turning on settings (Kite, advisor key, price order)
Settings are environment variables. **`npm start KITE_MCP_ENABLED=1` does not work** (npm treats it as an argument). Use a `.env` file instead, which works the same on Windows, macOS and Linux: create a file named `.env` in the project folder (next to `server.mjs`; copy `.env.example`) containing, for example,

```
KITE_MCP_ENABLED=1
```

then restart with plain `npm start`. The console prints `[config] ... Kite MCP: ENABLED` when it took effect. Variables already set in your shell win over `.env`. Shell alternatives: macOS/Linux `KITE_MCP_ENABLED=1 npm start`; Windows PowerShell `$env:KITE_MCP_ENABLED=1; npm start`; Windows cmd `set KITE_MCP_ENABLED=1 && npm start`.

## v1.3 – Click a holding for details and a stance
Integrations tab → click any synced holding to open a popup (same style as the Watchlist popup) with:
- **Suggested stance**: Accumulate / Hold / Hold (don't add) / Review / Trim / No view, with confidence and every reason listed (✓ for, ✗ against), plus "what would change this".
- **Your position** (quantity, cost, value, P/L, share of synced holdings, per-account split), **valuation** (view, buy zone, fair-value range, ROCE/ROE/growth/promoter), your **thesis** status, and your **watchlist** rating and note.
- Buttons: fetch/refresh fundamentals, or for a stock not on the watchlist **Add to watchlist & fetch valuation**; **Write/Edit thesis** jumps to the Thesis tab. The table also gets `% of total` and `Stance` columns and a stance count line.

How the stance is decided (`stance.mjs`, all rules shown in the popup): a score from the valuation view (Undervalued +2 … Very rich −2), buy-zone status (+1 in/below zone, −1 far above), thesis (Intact +1, Broken −2), and the watchlist action (Buy gradually +1, Wait −1, Avoid −2). Score ≥ 3 → Accumulate; 0–2 → Hold; below 0 → Hold (don't add). Caps: a stock above 12% of your synced holdings is never "Accumulate"; a broken thesis or an Avoid rating on a stock you hold → Review; above 20% **and** Rich/Very rich or thesis broken → Trim. Missing valuation → No view; stale (>90 days) or NSE-only data → Low confidence. Thresholds are `LIMITS` in `stance.mjs`.
Limits: it uses cached fundamentals, ignores your tax position, goals, time horizon and holdings outside the synced Zerodha accounts (weights are % of those only), and is a checklist, not advice.
Tests: `npm test` now also boots the real server and checks the read-only endpoints.

## v1.4 – Angel One, Dhan and Groww holdings (always on)

Integrations tab → **Angel One · Dhan · Groww**. All three brokers and Zerodha Kite are **always enabled**: no `.env` editing or restart. Open a broker's **Settings**, type your details (each field says where to find it in that broker's app or website), press **Save details**, then **Sync holdings**. Its holdings join your Zerodha holdings in the same table. Stance, % of total, thesis "held" flags and the holding popup all work across brokers. A symbol held at several brokers is one row, and "Held in" shows the split (e.g. `Angel One - Vinay (4), Dhan - 1100 (2)`). Several accounts per broker work the same way as Kite: sync, disconnect, connect the next account, sync again.

| Broker | Details to enter | Automatic daily login when you also save | Prices |
|---|---|---|---|
| **Angel One** (SmartAPI, free) | SmartAPI key (smartapi.angelone.in → My Profile → My APIs → Create an App), client ID (Angel One app → profile) | PIN + TOTP secret (smartapi.angelone.in/enable-totp, the text code shown with the QR) | Come with the holdings |
| **Dhan** (DhanHQ v2, free) | Client ID (Dhan app → Profile); or just paste the daily access token (web.dhan.co → My Profile → Access DhanHQ APIs) | PIN + TOTP secret (web.dhan.co → DhanHQ Trading APIs → Setup TOTP) | Market-feed LTP needs Dhan's paid Data API plan. Without it: a live price another broker returned for the same stock, else the watchlist price (marked `*`) |
| **Groww** (Trade API, paid subscription) | API key (groww.in → Settings → Trading APIs); or just paste the daily access token | TOTP secret (or API secret, but then the key must be approved on Groww each day) | LTP endpoint, 50 symbols per call |

- **Always on, logs in by itself**: when a broker's daily session expires, the next status check or sync logs in again using the saved details (PIN + TOTP secret, or API key + TOTP secret). A failed automatic login is retried at most every 2 minutes, so a wrong or expired secret cannot hammer the broker. Without those optional fields, you type the 6-digit TOTP (or paste the day's token) once a day.
- **Where details are kept**: `data/broker-credentials.json` on this computer only (git-ignored, file mode 600). PINs and TOTP secrets are never sent back to the page, not even partly; the page shows `••••` for saved secrets. **Remove saved** deletes a field. Values in `.env` (`ANGEL_API_KEY`, `DHAN_CLIENT_ID`, `GROWW_API_KEY`, … see `.env.example`) still work as a fallback; details saved in the app win. A PIN plus TOTP secret is enough to log in to your broker account, so keep this computer and that file private. Leave those two fields empty if you prefer to type the code daily.
- **Kite** is now on by default too. Press **Log in to Kite**; no key is needed. Set `KITE_MCP_ENABLED=0` in `.env` to switch it off. The 15-minute price refresh only asks Kite once you have logged in.
- **Read-only by design** (`brokers.mjs`, `READ_ONLY_ROUTES`): the only endpoints that can be called are login/token, profile, holdings and last-traded price. Order, modify, cancel, GTT and fund-transfer endpoints are refused in code before any request is made, and the list cannot be extended from the UI or `.env`.
- **Sessions**: kept in `data/broker-sessions.json` (git-ignored, mode 600). Changing the API key, client ID or access token drops the old session.
- **Storage**: holdings from every broker are kept in `data/kite-holdings.json` (the v1.1 name, so existing Zerodha syncs carry over). Zerodha accounts are keyed by Kite user id, others by `angel:<client ID>`, `dhan:<client ID>` or `groww:<UCC>`.
- **Symbols**: Angel's series suffix is removed (`RELIANCE-EQ` → `RELIANCE`) so holdings match watchlist symbols. A BSE-only holding keeps the broker's symbol and may show as "not on watchlist".
- **Endpoints**: `GET /api/brokers/status`, `POST /api/brokers/{angel|dhan|groww}/settings` (`{values: {...}}` or `{clear: [field]}`), `POST /api/brokers/{id}/login` (`{mode, pin, totp, accessToken, clientCode}`), `POST /api/brokers/{id}/sync` (`{label}`), `POST /api/brokers/{id}/disconnect`, `GET /api/holdings` (all brokers combined; `/api/kite/holdings` returns the same). `GET /api/diagnose` also probes the three broker API hosts.
- **Verification status**: `npm test` (88 tests) covers TOTP against the RFC 6238 vectors, each broker's login → profile → holdings flow against fake servers (session expiry, missing data plan, Groww's 50-symbol LTP batching and approval checksum), saved settings (file mode, masking, `.env` fallback, automatic re-login, the retry pause) and the read-only guard. The app was also run in a browser end to end with the broker APIs faked. It was **not** run against the live Angel One, Dhan or Groww servers, because that needs real accounts. Connect one account per broker on your machine and compare the synced quantities with the broker's app before relying on them. The "where to find it" paths describe each broker's site as documented; brokers do move menus.
- Holdings are not written into the Plan tab, for the same reason as Kite: a holding has no first-buy date.

## v1.5 – Angel One and Dhan through MCP (like Kite MCP)

The Angel One and Dhan cards now have **Connection: Broker API | MCP server**. With **MCP server**, the app talks to the broker's MCP server the same way it talks to Zerodha's Kite MCP: it passes your saved account details, finds the server's holdings and profile tools, and syncs into the same holdings table. **Sync holdings** uses whichever connection is selected; you can switch back to Broker API at any time.

**Dhan.** Dhan publishes an official MCP server ([docs.dhanhq.co/mcp](https://docs.dhanhq.co/mcp/)). Copy its server URL from Dhan's MCP installation page into the card and press **Save URL**, then **Connect**.
- If the server uses the standard MCP login (OAuth), a Dhan consent page opens. After you approve, it returns to `http://localhost:4173/api/brokers/mcp/callback` and the card turns "MCP connected".
- Your saved client ID and access token are also sent as `client-id` / `access-token` headers, for servers that take a token instead.

**Angel One.** Angel One does not publish an MCP server. You have two options:
- **Hosted:** enter the URL of an MCP server you run.
- **Local:** set a command in `.env` to start one on this computer, e.g. `ANGEL_MCP_COMMAND=python -m angelone_mcp.server` for the community [pyalgobot/angelone-mcp](https://github.com/pyalgobot/angelone-mcp) (`pip install` it first). The saved API key, client ID, PIN and TOTP secret are passed to it as `ANGELONE_API_KEY`, `ANGELONE_CLIENT_CODE`, `ANGELONE_PIN`, `ANGELONE_TOTP_SECRET` (and `ANGEL_*`). If it reports "not logged in", the app calls its `login` tool first. Review any community server's code before running it: it receives your credentials, and most can also trade (this app never calls those tools, but the server has the ability).

**How it connects:**
- **Transports:** Streamable HTTP (JSON or SSE replies, session ids) and stdio (a local process; newline-delimited JSON-RPC). A URL wins over a command if both are set. `DHAN_MCP_URL` / `ANGEL_MCP_URL` / `DHAN_MCP_COMMAND` work in `.env` too. Commands can only come from `.env`, never from the browser.
- **Logins supported:** MCP OAuth (protected-resource discovery, dynamic client registration, PKCE S256, refresh tokens); a Kite-style `login` tool that returns a link (the link is shown in the card); and servers that log themselves in from the details you saved.
- **Read-only guard** (`isReadOnlyTool` in `broker-mcp.mjs`): only `get_`/`fetch_`/`list_`/`search_`/`view_` tools and a login tool can run. Anything mentioning orders, trades, GTT, alerts, funds transfer, margin, convert, exit or similar is refused before a request is made. **Show tools** lists every tool the server offers, marked usable or blocked.
- **Data:** holdings in Angel, Dhan, Kite or Groww field formats are recognised. A server that returns plain text instead of JSON gives a clear error. Holdings without prices are valued like the Dhan REST case (another broker's live price, else the watchlist price, marked `*`).
- **Storage:** MCP session ids and OAuth tokens are kept in `data/broker-mcp.json` (git-ignored, mode 600). **Disconnect** forgets them.
- **Security fix in this version:** every request that changes data must now come from the app's own page (`Origin` check). Previously another website open in your browser could have posted to `localhost:4173`. That mattered more now that a saved server URL receives your tokens.
- **`.env` fix:** a value made of several quoted parts (a command line such as `"C:\Program Files\Python\python.exe" -m pkg`) is no longer mangled.
- **Verification status:** `npm test` (93 tests) runs both connections against fake servers. For Dhan, a hosted MCP server with OAuth (PKCE checked, forged state rejected, account headers present). For Angel One, a local stdio server that needs its own login, plus a Kite-style login-link server; in both cases the trading tools stay blocked. The browser flow was also run end to end, including the consent tab and the callback, for both brokers. It was **not** run against Dhan's real MCP server, whose exact URL, login method and tool names are not public in a form this build could read. If its holdings tool has an unusual name or format, the card says which tools it found. Send me that list and the mapping is a one-line change.
