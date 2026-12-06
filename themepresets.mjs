// Ready-made long-term themes: starting lists of well-known listed companies in each theme, for the Long-term themes
// page (pick a theme, untick what you don't want, and it is added to your plan). These are starting points, not
// recommendations: the page itself values every stock and says when one is cheap. Symbols are checked against the
// scrip master when the list is shown (a renamed company is found by its name). Pure data.
export const THEME_PRESETS = [
  { id: "power", name: "Power & grid", icon: "⚡", dipPct: 25, why: "India's rising power demand and record transmission spending: utilities, grid equipment, cables.",
    stocks: [["POWERGRID", "Power Grid Corporation of India"], ["NTPC", "NTPC"], ["CGPOWER", "CG Power and Industrial Solutions"], ["POWERINDIA", "Hitachi Energy India"], ["GVT&D", "GE Vernova T&D India"], ["ABB", "ABB India"], ["SIEMENS", "Siemens"], ["BHEL", "Bharat Heavy Electricals"], ["KPIL", "Kalpataru Projects International"], ["KEC", "KEC International"], ["APARINDS", "Apar Industries"], ["POLYCAB", "Polycab India"], ["KEI", "KEI Industries"]] },
  { id: "defence", name: "Defence", icon: "🛡️", dipPct: 30, why: "Government push to make defence equipment in India, and growing exports.",
    stocks: [["HAL", "Hindustan Aeronautics"], ["BEL", "Bharat Electronics"], ["BDL", "Bharat Dynamics"], ["MAZDOCK", "Mazagon Dock Shipbuilders"], ["COCHINSHIP", "Cochin Shipyard"], ["GRSE", "Garden Reach Shipbuilders & Engineers"], ["DATAPATTNS", "Data Patterns (India)"], ["SOLARINDS", "Solar Industries India"], ["BEML", "BEML"], ["ASTRAMICRO", "Astra Microwave Products"], ["PARAS", "Paras Defence and Space Technologies"], ["ZENTEC", "Zen Technologies"]] },
  { id: "ems", name: "Electronics manufacturing", icon: "🏭", dipPct: 30, why: "Phones, electronics and components made in India, helped by production-linked incentives.",
    stocks: [["DIXON", "Dixon Technologies (India)"], ["KAYNES", "Kaynes Technology India"], ["SYRMA", "Syrma SGS Technology"], ["AMBER", "Amber Enterprises India"], ["AVALON", "Avalon Technologies"], ["CYIENTDLM", "Cyient DLM"], ["PGEL", "PG Electroplast"], ["CPPLUS", "Aditya Infotech"]] },
  { id: "capmkt", name: "Capital markets", icon: "🏦", dipPct: 25, why: "More Indians investing every month: exchanges, depositories, registrars, fund houses, brokers.",
    stocks: [["BSE", "BSE"], ["MCX", "Multi Commodity Exchange of India"], ["CDSL", "Central Depository Services (India)"], ["CAMS", "Computer Age Management Services"], ["KFINTECH", "KFin Technologies"], ["ANGELONE", "Angel One"], ["HDFCAMC", "HDFC Asset Management Company"], ["NAM-INDIA", "Nippon Life India Asset Management"], ["360ONE", "360 ONE WAM"], ["MOTILALOFS", "Motilal Oswal Financial Services"], ["NUVAMA", "Nuvama Wealth Management"]] },
  { id: "cdmo", name: "Pharma CDMO & APIs", icon: "💊", dipPct: 25, why: "Research and manufacturing for global drug makers, as they look beyond China.",
    stocks: [["DIVISLAB", "Divi's Laboratories"], ["LAURUSLABS", "Laurus Labs"], ["SAILIFE", "Sai Life Sciences"], ["NEULANDLAB", "Neuland Laboratories"], ["SYNGENE", "Syngene International"], ["PPLPHARMA", "Piramal Pharma"], ["GLAND", "Gland Pharma"], ["ANTHEM", "Anthem Biosciences"], ["ACUTAAS", "Acutaas Chemicals"], ["JUBLPHARMA", "Jubilant Pharmova"]] },
  { id: "rail", name: "Railways", icon: "🚆", dipPct: 30, why: "Rail modernisation: new trains, wagons, stations and freight corridors.",
    stocks: [["IRCTC", "Indian Railway Catering and Tourism Corporation"], ["IRFC", "Indian Railway Finance Corporation"], ["RVNL", "Rail Vikas Nigam"], ["TITAGARH", "Titagarh Rail Systems"], ["JWL", "Jupiter Wagons"], ["TEXRAIL", "Texmaco Rail & Engineering"], ["RAILTEL", "RailTel Corporation of India"], ["IRCON", "IRCON International"], ["RKFORGE", "Ramkrishna Forgings"], ["CONCOR", "Container Corporation of India"]] },
  { id: "consumption", name: "Premium consumption", icon: "🛍️", dipPct: 25, why: "Rising incomes: jewellery, fashion, quick commerce, eating out, hotels.",
    stocks: [["TITAN", "Titan Company"], ["TRENT", "Trent"], ["DMART", "Avenue Supermarts"], ["ETERNAL", "Eternal"], ["SWIGGY", "Swiggy"], ["NYKAA", "FSN E-Commerce Ventures"], ["INDHOTEL", "The Indian Hotels Company"], ["KALYANKJIL", "Kalyan Jewellers India"], ["VBL", "Varun Beverages"], ["ETHOSLTD", "Ethos"], ["VMM", "Vishal Mega Mart"]] },
  { id: "health", name: "Hospitals & diagnostics", icon: "🏥", dipPct: 25, why: "More hospital beds, wider health insurance, and organised diagnostics.",
    stocks: [["APOLLOHOSP", "Apollo Hospitals Enterprise"], ["MAXHEALTH", "Max Healthcare Institute"], ["FORTIS", "Fortis Healthcare"], ["MEDANTA", "Global Health"], ["NH", "Narayana Hrudayalaya"], ["KIMS", "Krishna Institute of Medical Sciences"], ["RAINBOW", "Rainbow Children's Medicare"], ["LALPATHLAB", "Dr. Lal PathLabs"], ["METROPOLIS", "Metropolis Healthcare"]] },
  { id: "renewables", name: "Renewable energy", icon: "☀️", dipPct: 35, why: "The solar and wind build-out toward India's 500 GW clean-power goal.",
    stocks: [["WAAREEENER", "Waaree Energies"], ["PREMIERENE", "Premier Energies"], ["SUZLON", "Suzlon Energy"], ["INOXWIND", "Inox Wind"], ["NTPCGREEN", "NTPC Green Energy"], ["ACMESOLAR", "ACME Solar Holdings"], ["TATAPOWER", "Tata Power Company"], ["ADANIGREEN", "Adani Green Energy"], ["BORORENEW", "Borosil Renewables"], ["KPIGREEN", "KPI Green Energy"]] },
  { id: "dividend", name: "Dividend payers", icon: "💰", dipPct: 15, minYield: 3, why: "Cash-rich companies that pay out a large share of their profits, for steady income.",
    stocks: [["COALINDIA", "Coal India"], ["ITC", "ITC"], ["POWERGRID", "Power Grid Corporation of India"], ["ONGC", "Oil and Natural Gas Corporation"], ["HINDZINC", "Hindustan Zinc"], ["RECLTD", "REC"], ["PFC", "Power Finance Corporation"], ["NMDC", "NMDC"], ["GAIL", "GAIL (India)"], ["OIL", "Oil India"], ["BPCL", "Bharat Petroleum Corporation"], ["PETRONET", "Petronet LNG"]] },
  { id: "digital", name: "Digital, AI & data centres", icon: "🤖", dipPct: 30, why: "Cloud and GPU capacity, data centres, and engineering software for global clients.",
    stocks: [["E2E", "E2E Networks"], ["NETWEB", "Netweb Technologies India"], ["TATACOMM", "Tata Communications"], ["ANANTRAJ", "Anant Raj"], ["PERSISTENT", "Persistent Systems"], ["COFORGE", "Coforge"], ["KPITTECH", "KPIT Technologies"], ["TATAELXSI", "Tata Elxsi"], ["LTIM", "LTIMindtree"], ["AFFLE", "Affle 3i"]] },
  { id: "ev", name: "EV & auto parts", icon: "🚗", dipPct: 30, why: "Electric two-wheelers and the component makers that supply every carmaker.",
    stocks: [["TVSMOTOR", "TVS Motor Company"], ["BAJAJ-AUTO", "Bajaj Auto"], ["ATHERENERG", "Ather Energy"], ["OLAELEC", "Ola Electric Mobility"], ["SONACOMS", "Sona BLW Precision Forgings"], ["UNOMINDA", "UNO Minda"], ["MOTHERSON", "Samvardhana Motherson International"], ["ARE&M", "Amara Raja Energy & Mobility"], ["EXIDEIND", "Exide Industries"], ["BOSCHLTD", "Bosch"]] }
];

// Each preset with its stocks checked against the scrip master: a symbol that is listed stays; otherwise the company
// name is looked up (renames); a stock found neither way is marked missing. resolve(name) → { status, symbol, exchange, name }.
export function checkPresets(presets, master, resolve) {
  const bySym = new Map(); for (const m of master || []) if (m?.symbol && (m.exchange || "NSE") === "NSE") bySym.set(m.symbol, m);
  const check = !!bySym.size;
  return presets.map(p => ({ id: p.id, name: p.name, icon: p.icon, why: p.why, dipPct: p.dipPct, minYield: p.minYield ?? null,
    stocks: p.stocks.map(([symbol, name]) => {
      if (!check || bySym.has(symbol)) return { symbol, name, exchange: "NSE", ok: true };
      const r = resolve(name);
      return r?.status === "ok" && r.symbol ? { symbol: r.symbol, name, exchange: r.exchange || "NSE", ok: true, renamed: symbol } : { symbol, name, exchange: "NSE", ok: false };
    }) }));
}
