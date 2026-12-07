const { Plugin, ItemView, Modal, Notice, PluginSettingTab, Setting, requestUrl, TFile, TFolder, normalizePath } = require("obsidian");

const VIEW_TYPE_GAMEDECK = "gamedeck-view";
const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "bmp"]);

const DEFAULT_SETTINGS = {
  gamesFolder: "Games",
  coversFolder: "Attachments/GameCovers",
  language: "en",
  onlineSearch: true,
  openNoteImmediately: false,
  yearlyGoal: 12,
  yamlSchema: "en",
  mirrorDailyNote: false,
  dailyNotesFolder: "Daily Notes",
  dailyNoteHeading: "## Gaming",
  showStoreUrlField: true,
  showQuickGoals: true,
  showCompanionTemplates: true,
  showQuickLinks: true,
  showLinkStore: true,
  showLinkTwitch: true,
  showLinkSteamDB: true,
  showLinkProtonDB: true,
  showLinkHLTB: true,
  showLinkWiki: true,
  steamApiKey: "",
  steamId64: ""
};

const STATUSES = ["playing", "backlog", "completed", "paused", "dropped", "wishlist"];
const DEFAULT_PLATFORMS = ["Steam", "Epic Games", "GOG", "PlayStation", "Xbox", "Nintendo", "Switch", "PC", "Steam Deck", "Retro", "Mobile"];
const COMPLETIONS = ["", "main", "main_extra", "100"];

const STORES = [
  { id: "steam", label: "Steam", platform: "Steam", webUrl: (q) => `https://store.steampowered.com/search/?term=${encodeURIComponent(q)}` },
  { id: "playstation", label: "PlayStation", platform: "PlayStation", webUrl: (q) => `https://store.playstation.com/en-us/search/${encodeURIComponent(q)}` },
  { id: "nintendo", label: "Nintendo", platform: "Nintendo", webUrl: (q) => `https://www.nintendo.com/en-gb/Search/Search-299117.html?q=${encodeURIComponent(q)}` },
  { id: "xbox", label: "Xbox", platform: "Xbox", webUrl: (q) => `https://www.xbox.com/en-US/Search/Results?q=${encodeURIComponent(q)}` },
  { id: "epic", label: "Epic Games", platform: "Epic Games", webUrl: (q) => `https://store.epicgames.com/en-US/browse?q=${encodeURIComponent(q)}` },
  { id: "gog", label: "GOG", platform: "GOG", webUrl: (q) => `https://www.gog.com/en/games?query=${encodeURIComponent(q)}` }
];

const I18N = {
  en: {
    myGames: "My Games",
    findGame: "Find Game",
    searchLibrary: "Search games, genre, developer...",
    all: "All",
    playing: "Playing",
    backlog: "Backlog",
    completed: "Completed",
    paused: "Paused",
    dropped: "Dropped",
    wishlist: "Wishlist",
    allPlatforms: "All platforms",
    sortTitle: "Title",
    sortRating: "Rating",
    sortPlaytime: "Playtime",
    sortRecent: "Recently changed",
    gridView: "Grid",
    listView: "List",
    fetchMissing: "Fetch missing covers",
    stopFetch: "Stop",
    fetchingCovers: "Fetching covers...",
    noMissingCovers: "All games already have local covers!",
    coversBatchDone: "Downloaded covers:",
    goalText: "completed in",
    loggedHours: "h logged",
    openNote: "Open note",
    fetchSteam: "Fetch Steam",
    uploadCover: "Upload cover",
    status: "Status",
    platform: "Platform",
    rating: "Rating (0-5)",
    playtime: "Playtime (h)",
    completion: "Completion",
    compNone: "-",
    compMain: "Main Story",
    compExtra: "Main + Extras",
    comp100: "100% / Platinum",
    edition: "Edition",
    storeUrl: "Store URL (Steam, Epic, PS, Xbox, Nintendo...)",
    twitchUrl: "Twitch URL (optional)",
    logSession: "Log Play Session",
    hoursShort: "Hours",
    sessionNote: "Session note (optional)...",
    logBtn: "+ Log session",
    sessionLogged: "Session logged!",
    coverUpdated: "Cover updated (<= 50 KB)!",
    steamApplied: "Updated from Steam!",
    searchStorePlaceholder: "Search game title...",
    searchBtn: "Search",
    addManually: "+ Add manually",
    openWebStore: "Open web store",
    onlineDisabled: "Online search is disabled in Settings. Use Add manually or enable Online search.",
    noResults: "No games found in this store. Try another store or open the web store directly.",
    previewAdd: "Preview & Add",
    previewTitle: "Preview & Create Game Note",
    fetchModalTitle: "Fetch metadata & cover from Steam",
    overwriteCover: "Overwrite existing cover",
    selectBtn: "Select",
    title: "Title",
    fileName: "File name",
    year: "Year",
    developer: "Developer",
    genre: "Genre",
    coverUrl: "Cover URL (auto-compressed <= 50 KB)",
    previewYaml: "Preview YAML & Markdown",
    openImmediately: "Open note immediately",
    cancel: "Cancel",
    createNote: "Create note",
    createdNotice: "Created game note:",
    existsNotice: "A note with that name already exists.",
    emptyLibrary: "No games found in your games folder yet. Use Find Game or Add manually.",
    settingsTitle: "GameDeck Settings",
    langLabel: "Interface language",
    gamesFolderLabel: "Games folder",
    coversFolderLabel: "Local covers folder",
    onlineSearchLabel: "Enable online search (Steam, PS, Nintendo, Xbox, Epic, GOG)",
    openImmLabel: "Open note immediately after creation",
    goalLabel: "Yearly completion goal",
    schemaLabel: "YAML field language for new notes",
    mirrorLabel: "Mirror play sessions to Daily Note",
    dailyFolderLabel: "Daily Notes folder",
    dailyHeadingLabel: "Daily Note heading",
    storeLink: "Store",
    wikiUrl: "Wiki URL (optional)",
    quickGoals: "Quick Goals",
    addGoalPlaceholder: "Add goal (e.g. 100 Hardwood)...",
    addGoalBtn: "+",
    noGoalsYet: "No goals yet. Add one above or insert a Companion block.",
    companionTitle: "Insert Companion Block (collapsed)",
    tplGoals: "Goals & Resources",
    tplGifts: "Characters & Gifts",
    tplNext: "Next Session",
    tplBuilds: "Builds & Loadouts",
    tplInserted: "Inserted companion block!",
    panelVisHeading: "Detail panel visibility",
    showStoreUrlLabel: "Show Store URL field",
    showQuickGoalsLabel: "Show Quick Goals checklist",
    showCompanionLabel: "Show Insert Companion buttons",
    quickLinksHeading: "Quick links bar",
    showQuickLinksLabel: "Show quick links bar",
    showLinkStoreLabel: "Store link (Steam / Epic / PS / Xbox / Nintendo)",
    showLinkTwitchLabel: "Twitch link & URL field",
    showLinkSteamDBLabel: "SteamDB link",
    showLinkProtonDBLabel: "ProtonDB link",
    showLinkHLTBLabel: "HowLongToBeat (HLTB) link",
    showLinkWikiLabel: "Wiki link & URL field",
    hideMenu: "Hide menu",
    showMenu: "Show menu",
    syncSteamBtn: "Sync Steam playtime",
    syncingSteam: "Syncing Steam playtime...",
    steamSyncDone: "Updated Steam playtime for",
    steamSyncEmpty: "No owned games returned. Check SteamID64, API key, and that Game Details are public.",
    steamSyncError: "Steam playtime sync failed. Check API key and SteamID64.",
    steamSyncHeading: "Steam Playtime Sync (optional)",
    steamApiKeyLabel: "Steam Web API Key",
    steamApiKeyDesc: "Free key from steamcommunity.com/dev/apikey",
    steamId64Label: "SteamID64",
    steamId64Desc: "Your 17-digit Steam ID (Game details must be public)"
  },
  sv: {
    myGames: "Mina spel",
    findGame: "Hitta spel",
    searchLibrary: "S\u00f6k spel, genre, utvecklare...",
    all: "Alla",
    playing: "Spelar",
    backlog: "Backlog",
    completed: "Avklarade",
    paused: "Pausade",
    dropped: "Avbrutna",
    wishlist: "\u00d6nskelista",
    allPlatforms: "Alla plattformar",
    sortTitle: "Titel",
    sortRating: "Betyg",
    sortPlaytime: "Speltid",
    sortRecent: "Senast \u00e4ndrad",
    gridView: "Rutn\u00e4t",
    listView: "Lista",
    fetchMissing: "H\u00e4mta saknade omslag",
    stopFetch: "Stoppa",
    fetchingCovers: "H\u00e4mtar omslag...",
    noMissingCovers: "Alla spel har redan lokala omslag!",
    coversBatchDone: "Nedladdade omslag:",
    goalText: "avklarade",
    loggedHours: "h loggade",
    openNote: "\u00d6ppna anteckning",
    fetchSteam: "H\u00e4mta Steam",
    uploadCover: "Ladda upp omslag",
    status: "Status",
    platform: "Plattform",
    rating: "Betyg (0-5)",
    playtime: "Speltid (h)",
    completion: "Avklarat",
    compNone: "-",
    compMain: "Huvudstory",
    compExtra: "Story + Extra",
    comp100: "100% / Platinum",
    edition: "Utg\u00e5va",
    storeUrl: "Butiksl\u00e4nk (Steam, Epic, PS, Xbox, Nintendo...)",
    twitchUrl: "Twitch-l\u00e4nk (valfri)",
    logSession: "Logga spelsession",
    hoursShort: "Timmar",
    sessionNote: "Kommentar (valfri)...",
    logBtn: "+ Logga session",
    sessionLogged: "Session loggad!",
    coverUpdated: "Omslag uppdaterat (<= 50 KB)!",
    steamApplied: "Uppdaterad fr\u00e5n Steam!",
    searchStorePlaceholder: "S\u00f6k speltitel...",
    searchBtn: "S\u00f6k",
    addManually: "+ L\u00e4gg till manuellt",
    openWebStore: "\u00d6ppna webbutiken",
    onlineDisabled: "Onlines\u00f6kning \u00e4r avst\u00e4ngd i inst\u00e4llningarna. Anv\u00e4nd manuellt l\u00e4ge eller sl\u00e5 p\u00e5 onlines\u00f6kning.",
    noResults: "Inga spel hittades i den h\u00e4r butiken. Prova en annan butik eller \u00f6ppna webbutiken direkt.",
    previewAdd: "F\u00f6rhandsgranska",
    previewTitle: "F\u00f6rhandsgranska & skapa spelanteckning",
    fetchModalTitle: "H\u00e4mta metadata & omslag fr\u00e5n Steam",
    overwriteCover: "Skriv \u00f6ver befintligt omslag",
    selectBtn: "V\u00e4lj",
    title: "Titel",
    fileName: "Filnamn",
    year: "\u00c5r",
    developer: "Utvecklare",
    genre: "Genre",
    coverUrl: "Omslags-URL (komprimeras <= 50 KB)",
    previewYaml: "F\u00f6rhandsgranska YAML & Markdown",
    openImmediately: "\u00d6ppna anteckning direkt",
    cancel: "Avbryt",
    createNote: "Skapa anteckning",
    createdNotice: "Skapade spelanteckning:",
    existsNotice: "En anteckning med det namnet finns redan.",
    emptyLibrary: "Inga spel hittades i din spelmapp \u00e4nnu. Anv\u00e4nd Hitta spel eller L\u00e4gg till manuellt.",
    settingsTitle: "GameDeck-inst\u00e4llningar",
    langLabel: "Gr\u00e4nssnittsspr\u00e5k",
    gamesFolderLabel: "Spelmapp",
    coversFolderLabel: "Mapp f\u00f6r lokala omslag",
    onlineSearchLabel: "Aktivera onlines\u00f6kning (Steam, PS, Nintendo, Xbox, Epic, GOG)",
    openImmLabel: "\u00d6ppna anteckning direkt efter skapande",
    goalLabel: "\u00c5rsm\u00e5l (avklarade spel)",
    schemaLabel: "YAML-f\u00e4ltspr\u00e5k f\u00f6r nya anteckningar",
    mirrorLabel: "Spegla spelsessioner till Daily Note",
    dailyFolderLabel: "Dagboksmapp (Daily Notes)",
    dailyHeadingLabel: "Rubrik i Daily Note",
    storeLink: "Butik",
    wikiUrl: "Wiki-länk (valfri)",
    quickGoals: "Snabb-mål",
    addGoalPlaceholder: "Nytt mål (t.ex. 100 Hardwood)...",
    addGoalBtn: "+",
    noGoalsYet: "Inga mål ännu. Lägg till ovan eller infoga en Companion-mall.",
    companionTitle: "Infoga Companion-block (ihopfällt)",
    tplGoals: "Byggmål & Resurser",
    tplGifts: "Karaktärer & Gåvor",
    tplNext: "Nästa session",
    tplBuilds: "Builds & Utrustning",
    tplInserted: "Companion-block infogat!",
    panelVisHeading: "Synlighet i sidopanelen",
    showStoreUrlLabel: "Visa fältet Store URL",
    showQuickGoalsLabel: "Visa Snabb-mål (checklista)",
    showCompanionLabel: "Visa Companion-mallknappar",
    quickLinksHeading: "Snabblänkar",
    showQuickLinksLabel: "Visa snabblänksraden",
    showLinkStoreLabel: "Butikslänk (Steam / Epic / PS / Xbox / Nintendo)",
    showLinkTwitchLabel: "Twitch-länk & URL-fält",
    showLinkSteamDBLabel: "SteamDB-länk",
    showLinkProtonDBLabel: "ProtonDB-länk",
    showLinkHLTBLabel: "HowLongToBeat (HLTB)-länk",
    showLinkWikiLabel: "Wiki-länk & URL-fält",
    hideMenu: "Dölj meny",
    showMenu: "Visa meny",
    syncSteamBtn: "Synka Steam-speltid",
    syncingSteam: "Synkar Steam-speltid...",
    steamSyncDone: "Uppdaterade Steam-speltid för",
    steamSyncEmpty: "Inga spel hittades. Kontrollera SteamID64, API-nyckel och att speldetaljer är publika.",
    steamSyncError: "Steam-synk misslyckades. Kontrollera API-nyckel och SteamID64.",
    steamSyncHeading: "Steam-speltidssynk (valfri)",
    steamApiKeyLabel: "Steam Web API-nyckel",
    steamApiKeyDesc: "Gratis nyckel från steamcommunity.com/dev/apikey",
    steamId64Label: "SteamID64",
    steamId64Desc: "Ditt 17-siffriga Steam-ID (Speldetaljer måste vara publika)"
  }
};

function normalizeStatus(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (["playing", "spelar", "active", "in progress", "p\u00e5g\u00e5ende"].includes(s)) return "playing";
  if (["completed", "avklarad", "avklarade", "finished", "beaten", "klar"].includes(s)) return "completed";
  if (["paused", "pausad", "on hold"].includes(s)) return "paused";
  if (["dropped", "avbruten", "abandoned"].includes(s)) return "dropped";
  if (["wishlist", "\u00f6nskelista", "want"].includes(s)) return "wishlist";
  if (["backlog", "ospelad", "ospelat", "unplayed", "att spela"].includes(s)) return "backlog";
  return "backlog";
}

function parseSafeNumber(val) {
  if (val === null || val === undefined || val === "") return 0;
  const cleaned = String(val).replace(",", ".").replace(/[^0-9.\-]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function extractUrl(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "---") return "";
  const mdMatch = s.match(/\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
  if (mdMatch) return mdMatch[1];
  const plainMatch = s.match(/(https?:\/\/[^\s"'<>]+)/i);
  if (plainMatch) return plainMatch[1];
  return "";
}

function extractSteamAppId(fm, storeUrl) {
  if (fm && fm.steam_appid) return String(fm.steam_appid).trim();
  const m = String(storeUrl || "").match(/store\.steampowered\.com\/app\/(\d+)/i);
  return m ? m[1] : "";
}

function detectStoreLabel(url, platform, fallbackLabel) {
  const u = String(url || "").toLowerCase();
  const p = String(platform || "").toLowerCase();
  if (u.includes("steampowered.com") || u.includes("steamcommunity.com")) return "Steam";
  if (u.includes("epicgames.com") || u.includes("cheapshark.com")) return "Epic";
  if (u.includes("gog.com")) return "GOG";
  if (u.includes("playstation.com")) return "PlayStation";
  if (u.includes("xbox.com") || u.includes("microsoft.com")) return "Xbox";
  if (u.includes("nintendo.com") || u.includes("nintendo.se") || u.includes("nintendo.co")) return "Nintendo";
  if (u.includes("itch.io")) return "Itch.io";
  if (u.includes("humblebundle.com")) return "Humble";
  if (p.includes("steam")) return "Steam";
  if (p.includes("epic")) return "Epic";
  if (p.includes("gog")) return "GOG";
  if (p.includes("playstation") || p === "ps5" || p === "ps4") return "PlayStation";
  if (p.includes("xbox")) return "Xbox";
  if (p.includes("nintendo") || p.includes("switch")) return "Nintendo";
  return fallbackLabel || "Store";
}

function sanitizeFileName(name) {
  return String(name || "Untitled Game").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim() || "Untitled Game";
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isImageFile(f) {
  return f instanceof TFile && IMAGE_EXTS.has(String(f.extension || "").toLowerCase());
}

function getFolderMarkdownFiles(app, folderPath) {
  const clean = normalizePath(folderPath || "");
  const root = clean ? app.vault.getAbstractFileByPath(clean) : app.vault.getRoot();
  if (!root || !(root instanceof TFolder)) return [];
  const results = [];
  const walk = (folder) => {
    for (const child of folder.children || []) {
      if (child instanceof TFile && child.extension === "md") {
        results.push(child);
      } else if (child instanceof TFolder) {
        walk(child);
      }
    }
  };
  walk(root);
  return results;
}

async function ensureFolder(app, folderPath) {
  const clean = normalizePath(folderPath || "");
  if (!clean) return;
  const parts = clean.split("/");
  let current = "";
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    const existing = app.vault.getAbstractFileByPath(current);
    if (!existing) {
      await app.vault.createFolder(current);
    }
  }
}

async function compressImageTo50KB(arrayBuffer, maxDim = 450, maxBytes = 51200) {
  const blob = new Blob([arrayBuffer]);
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid image data"));
      el.src = url;
    });
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error("Zero-dimension image");
    const scale = Math.min(1, maxDim / Math.max(w, h));
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    for (let attempt = 0; attempt < 6; attempt++) {
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      for (let q = 0.82; q >= 0.35; q -= 0.12) {
        const outBlob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", q));
        if (outBlob && outBlob.size <= maxBytes) {
          return await outBlob.arrayBuffer();
        }
      }
      w = Math.max(120, Math.round(w * 0.8));
      h = Math.max(120, Math.round(h * 0.8));
    }
    const fallback = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.35));
    if (!fallback) throw new Error("Compression failed");
    return await fallback.arrayBuffer();
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function saveCompressedCover(app, coversFolder, baseName, rawBuffer) {
  const compressed = await compressImageTo50KB(rawBuffer, 450, 51200);
  const cFolder = normalizePath(coversFolder || "Attachments/GameCovers");
  await ensureFolder(app, cFolder);
  const coverPath = normalizePath(`${cFolder}/${sanitizeFileName(baseName)}.jpg`);
  const existingCover = app.vault.getAbstractFileByPath(coverPath);
  if (existingCover instanceof TFile) {
    await app.vault.modifyBinary(existingCover, compressed);
  } else {
    await app.vault.createBinary(coverPath, compressed);
  }
  return coverPath;
}

async function tryDownloadCover(app, coversFolder, baseName, candidateUrls) {
  for (const cUrl of candidateUrls) {
    if (!cUrl) continue;
    try {
      const resp = await requestUrl({ url: cUrl, headers: { "User-Agent": "GameDeck/0.3.1 (Obsidian plugin)" } });
      if (resp.status === 200 && resp.arrayBuffer && resp.arrayBuffer.byteLength > 500) {
        return await saveCompressedCover(app, coversFolder, baseName, resp.arrayBuffer);
      }
    } catch (e) {
      // Try next URL
    }
  }
  return "";
}

/* ==================== MULTI-STORE SEARCH PROVIDERS ==================== */
async function searchStore(storeId, query) {
  const q = query.trim();
  if (!q) return [];

  if (storeId === "steam") {
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=US`;
    const resp = await requestUrl({ url });
    const json = resp.json || JSON.parse(resp.text);
    const items = (json && json.items) ? json.items.slice(0, 12) : [];
    return items.map((it) => ({
      id: String(it.id),
      title: it.name,
      platform: "Steam",
      storeLabel: "Steam",
      storeUrl: `https://store.steampowered.com/app/${it.id}`,
      thumbUrl: it.tiny_image || "",
      coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${it.id}/library_600x900.jpg`,
      fallbackCoverUrl: it.tiny_image || "",
      steamAppId: String(it.id),
      developer: "",
      genre: "",
      year: ""
    }));
  }

  if (storeId === "nintendo") {
    const url = `https://searching.nintendo-europe.com/en/select?q=${encodeURIComponent(q)}&fq=type:GAME&rows=12&wt=json`;
    const resp = await requestUrl({ url });
    const json = resp.json || JSON.parse(resp.text);
    const docs = (json && json.response && json.response.docs) ? json.response.docs : [];
    return docs.map((d) => {
      const relUrl = d.url ? (d.url.startsWith("http") ? d.url : `https://www.nintendo.com/en-gb${d.url}`) : "";
      const img = d.image_url_sq_s || d.image_url_h2x1_s || d.image_url || "";
      const fullImg = img.startsWith("//") ? `https:${img}` : img;
      const yr = d.dates_released_dts && d.dates_released_dts[0] ? String(d.dates_released_dts[0]).slice(0, 4) : "";
      const genres = Array.isArray(d.pretty_game_categories_txt) ? d.pretty_game_categories_txt.slice(0, 3).join(", ") : "";
      const sys = Array.isArray(d.system_names_txt) && d.system_names_txt[0] ? d.system_names_txt[0] : "Nintendo";
      return {
        id: String(d.fs_id || d.title),
        title: d.title || "Untitled",
        platform: sys.includes("Switch") ? "Switch" : "Nintendo",
        storeLabel: "Nintendo",
        storeUrl: relUrl,
        thumbUrl: fullImg,
        coverUrl: fullImg,
        fallbackCoverUrl: "",
        steamAppId: "",
        developer: d.publisher || "",
        genre: genres,
        year: yr
      };
    });
  }

  if (storeId === "xbox") {
    const url = `https://www.microsoft.com/msstoreapiprod/api/autosuggest?market=en-us&clientId=7F27B536-CF6B-4C65-8638-A0F8CBDFCA65&sources=DCatAll-Products&filter=%2BClientType%3AStoreWeb&counts=12,0,0&query=${encodeURIComponent(q)}`;
    const resp = await requestUrl({ url });
    const json = resp.json || JSON.parse(resp.text);
    const sets = (json && json.ResultSets) ? json.ResultSets : [];
    const suggests = sets[0] && sets[0].Suggests ? sets[0].Suggests : [];
    return suggests.slice(0, 12).map((s) => {
      let sUrl = s.Url || "";
      if (sUrl.startsWith("//")) sUrl = `https:${sUrl}`;
      let img = s.ImageUrl || "";
      if (img.startsWith("//")) img = `https:${img}`;
      return {
        id: String(s.Title || Math.random()),
        title: s.Title || "Untitled",
        platform: "Xbox",
        storeLabel: "Xbox",
        storeUrl: sUrl,
        thumbUrl: img,
        coverUrl: img,
        fallbackCoverUrl: "",
        steamAppId: "",
        developer: "",
        genre: "",
        year: ""
      };
    });
  }

  if (storeId === "epic") {
    const url = `https://www.cheapshark.com/api/1.0/deals?storeID=25&title=${encodeURIComponent(q)}&pageSize=12`;
    const resp = await requestUrl({ url });
    const items = resp.json || JSON.parse(resp.text);
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    const out = [];
    for (const it of items) {
      const key = String(it.title || "").toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const steamId = it.steamAppID ? String(it.steamAppID) : "";
      const epicFallback = `https://store.epicgames.com/en-US/browse?q=${encodeURIComponent(it.title)}`;
      const cover = steamId
        ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamId}/library_600x900.jpg`
        : (it.thumb || "");
      out.push({
        id: String(it.gameID || it.dealID),
        title: it.title,
        platform: "Epic Games",
        storeLabel: "Epic",
        storeUrl: it.dealID ? `https://www.cheapshark.com/redirect?dealID=${it.dealID}` : epicFallback,
        thumbUrl: it.thumb || cover,
        coverUrl: cover,
        fallbackCoverUrl: it.thumb || "",
        steamAppId: steamId,
        developer: "",
        genre: "",
        year: ""
      });
    }
    return out;
  }

  if (storeId === "gog") {
    const url = `https://catalog.gog.com/v1/catalog?limit=12&order=desc:score&productType=in:game,pack&page=1&countryCode=US&locale=en-US&currencyCode=USD&query=like:${encodeURIComponent(q)}`;
    const resp = await requestUrl({ url, headers: { "User-Agent": "GameDeck/0.3.1 (Obsidian plugin)" } });
    const json = resp.json || JSON.parse(resp.text);
    const prods = (json && json.products) ? json.products.slice(0, 12) : [];
    return prods.map((p) => {
      const vImg = p.coverVertical || "";
      const hImg = p.coverHorizontal || "";
      const slug = p.slug ? String(p.slug).replace(/-/g, "_") : "";
      const sUrl = p.storeLink || (slug ? `https://www.gog.com/en/game/${slug}` : `https://www.gog.com/en/games?query=${encodeURIComponent(p.title || q)}`);
      const devs = Array.isArray(p.developers) ? p.developers.join(", ") : "";
      const genres = Array.isArray(p.genres)
        ? p.genres.map((g) => (typeof g === "string" ? g : (g && g.name) || "")).filter(Boolean).slice(0, 3).join(", ")
        : "";
      const yrMatch = String(p.releaseDate || "").match(/\d{4}/);
      return {
        id: String(p.id || p.title),
        title: p.title || "Untitled",
        platform: "GOG",
        storeLabel: "GOG",
        storeUrl: sUrl,
        thumbUrl: hImg || vImg,
        coverUrl: vImg || hImg,
        fallbackCoverUrl: hImg || vImg,
        steamAppId: "",
        developer: devs,
        genre: genres,
        year: yrMatch ? yrMatch[0] : ""
      };
    });
  }

  if (storeId === "playstation") {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q + " PlayStation video game")}&gsrlimit=12&prop=pageimages|description&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&formatversion=2`;
    const resp = await requestUrl({ url: wikiUrl, headers: { "User-Agent": "GameDeck/0.3.1 (Obsidian plugin)" } });
    const json = resp.json || JSON.parse(resp.text);
    const pages = (json && json.query && json.query.pages) ? json.query.pages : [];
    pages.sort((a, b) => (a.index || 999) - (b.index || 999));
    return pages
      .filter((p) => p && p.title && !/^List of /i.test(p.title) && !/PlayStation \d/i.test(p.title))
      .slice(0, 12)
      .map((p) => {
        const cleanTitle = String(p.title).replace(/\s*\([^)]*video game[^)]*\)\s*$/i, "").trim();
        const desc = String(p.description || "");
        const yrMatch = desc.match(/\b(199\d|20[0-2]\d)\b/) || String(p.title).match(/\b(199\d|20[0-2]\d)\b/);
        const img = (p.thumbnail && p.thumbnail.source) ? p.thumbnail.source : "";
        return {
          id: String(p.pageid || cleanTitle),
          title: cleanTitle,
          platform: "PlayStation",
          storeLabel: "PlayStation",
          storeUrl: `https://store.playstation.com/en-us/search/${encodeURIComponent(cleanTitle)}`,
          thumbUrl: img,
          coverUrl: img,
          fallbackCoverUrl: "",
          steamAppId: "",
          developer: "",
          genre: desc && !/^Wikipedia/i.test(desc) ? desc : "",
          year: yrMatch ? yrMatch[1] : ""
        };
      });
  }

  return [];
}

/* ==================== MODALS ==================== */
class SteamFetchModal extends Modal {
  constructor(app, plugin, game, onDone) {
    super(app);
    this.plugin = plugin;
    this.game = game;
    this.onDone = onDone;
    this.overwriteCover = true;
    this.results = [];
  }

  t(key) {
    const lang = this.plugin.settings.language || "en";
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: this.t("fetchModalTitle") });

    const bar = contentEl.createDiv({ cls: "gd-find-bar" });
    const inp = bar.createEl("input", { cls: "gd-find-input", type: "search", value: this.game.title });
    const btn = bar.createEl("button", { cls: "mod-cta", text: this.t("searchBtn") });

    const chkWrap = contentEl.createDiv({ cls: "gd-field" });
    const chkLbl = chkWrap.createEl("label");
    const chk = chkLbl.createEl("input", { type: "checkbox" });
    chk.checked = this.overwriteCover;
    chk.addEventListener("change", () => { this.overwriteCover = chk.checked; });
    chkLbl.appendText(" " + this.t("overwriteCover"));

    const listEl = contentEl.createDiv({ cls: "gd-steam-pick-list" });

    const run = async () => {
      const q = inp.value.trim();
      if (!q) return;
      listEl.empty();
      listEl.createDiv({ cls: "gd-empty", text: "..." });
      try {
        this.results = await searchStore("steam", q);
      } catch (e) {
        console.error("Steam fetch error:", e);
        this.results = [];
      }
      listEl.empty();
      if (this.results.length === 0) {
        listEl.createDiv({ cls: "gd-empty", text: this.t("noResults") });
        return;
      }
      for (const item of this.results) {
        const row = listEl.createDiv({ cls: "gd-steam-pick-row" });
        if (item.thumbUrl) {
          row.createEl("img", { cls: "gd-steam-pick-thumb", attr: { src: item.thumbUrl, alt: item.title } });
        }
        row.createDiv({ cls: "gd-steam-pick-name", text: item.title });
        const pickBtn = row.createEl("button", { cls: "mod-cta", text: this.t("selectBtn") });
        pickBtn.addEventListener("click", async () => {
          pickBtn.disabled = true;
          await this.applySteamItem(item);
        });
      }
    };

    btn.addEventListener("click", run);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
    run();
  }

  async applySteamItem(item) {
    let dev = "";
    let genre = "";
    let year = "";
    const coverCandidates = [item.coverUrl, item.fallbackCoverUrl].filter(Boolean);

    try {
      const det = await requestUrl({ url: `https://store.steampowered.com/api/appdetails?appids=${item.id}` });
      const dj = det.json || JSON.parse(det.text);
      const info = dj && dj[String(item.id)] && dj[String(item.id)].data;
      if (info) {
        dev = (info.developers || []).join(", ");
        genre = (info.genres || []).map((g) => g.description).slice(0, 3).join(", ");
        const yrMatch = String(info.release_date && info.release_date.date || "").match(/\d{4}/);
        if (yrMatch) year = yrMatch[0];
        if (info.header_image) coverCandidates.push(info.header_image);
      }
    } catch (e) {
      console.warn("Steam details skipped:", e);
    }

    let savedCover = "";
    if (this.overwriteCover || !this.game.cover) {
      savedCover = await tryDownloadCover(this.app, this.plugin.settings.coversFolder, this.game.file.basename, coverCandidates);
    }

    await this.app.fileManager.processFrontMatter(this.game.file, (fm) => {
      fm.steam_appid = Number(item.id) || item.id;
      if ("lank" in fm && !("store_url" in fm)) {
        if (!extractUrl(fm.lank)) fm.lank = item.storeUrl;
      } else if (!extractUrl(fm.store_url)) {
        fm.store_url = item.storeUrl;
      }
      if (savedCover) fm.cover = savedCover;
      if (dev && !fm.developer && !fm.utvecklare) fm.developer = dev;
      if (genre && !fm.genre && !fm.typ_av_spel) fm.genre = genre;
      if (year && !fm.year && !fm["\u00e5r"]) fm.year = Number(year) || year;
    });

    new Notice(this.t("steamApplied"));
    this.close();
    if (this.onDone) this.onDone();
  }
}

class GamePreviewModal extends Modal {
  constructor(app, plugin, initialData, onCreated) {
    super(app);
    this.plugin = plugin;
    this.data = Object.assign({
      title: "",
      status: "backlog",
      platform: "Steam",
      rating: 0,
      playtime: 0,
      completion: "",
      edition: "",
      year: "",
      developer: "",
      genre: "",
      storeUrl: "",
      twitchUrl: "",
      coverUrl: "",
      fallbackCoverUrl: "",
      steamAppId: ""
    }, initialData || {});
    this.fileName = sanitizeFileName(this.data.title || "New Game");
    this.openNow = this.plugin.settings.openNoteImmediately;
    this.localCoverBuffer = null;
    this.onCreated = onCreated;
  }

  t(key) {
    const lang = this.plugin.settings.language || "en";
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  buildNoteContent(coverValue) {
    const isSv = this.plugin.settings.yamlSchema === "sv";
    const lines = ["---"];
    if (isSv) {
      lines.push("typ: spel");
      lines.push(`titel: "${String(this.data.title || "").replace(/"/g, '\\"')}"`);
      lines.push(`status: ${this.data.status}`);
      lines.push(`plattform: ${this.data.platform}`);
      lines.push(`betyg: ${Number(this.data.rating) || 0}`);
      lines.push(`speltid: ${Number(this.data.playtime) || 0}`);
      if (this.data.completion) lines.push(`completion: ${this.data.completion}`);
      if (this.data.edition) lines.push(`edition: "${String(this.data.edition).replace(/"/g, '\\"')}"`);
      if (this.data.year) lines.push(`year: ${this.data.year}`);
      if (this.data.developer) lines.push(`developer: "${String(this.data.developer).replace(/"/g, '\\"')}"`);
      if (this.data.genre) lines.push(`genre: "${String(this.data.genre).replace(/"/g, '\\"')}"`);
      if (this.data.storeUrl) lines.push(`lank: "${String(this.data.storeUrl).replace(/"/g, '\\"')}"`);
      if (this.data.twitchUrl) lines.push(`twitch_url: "${String(this.data.twitchUrl).replace(/"/g, '\\"')}"`);
      if (this.data.steamAppId) lines.push(`steam_appid: ${this.data.steamAppId}`);
      if (coverValue) lines.push(`cover: "${coverValue}"`);
    } else {
      lines.push("type: game");
      lines.push(`title: "${String(this.data.title || "").replace(/"/g, '\\"')}"`);
      lines.push(`status: ${this.data.status}`);
      lines.push(`platform: ${this.data.platform}`);
      lines.push(`rating: ${Number(this.data.rating) || 0}`);
      lines.push(`playtime: ${Number(this.data.playtime) || 0}`);
      if (this.data.completion) lines.push(`completion: ${this.data.completion}`);
      if (this.data.edition) lines.push(`edition: "${String(this.data.edition).replace(/"/g, '\\"')}"`);
      if (this.data.year) lines.push(`year: ${this.data.year}`);
      if (this.data.developer) lines.push(`developer: "${String(this.data.developer).replace(/"/g, '\\"')}"`);
      if (this.data.genre) lines.push(`genre: "${String(this.data.genre).replace(/"/g, '\\"')}"`);
      if (this.data.storeUrl) lines.push(`store_url: "${String(this.data.storeUrl).replace(/"/g, '\\"')}"`);
      if (this.data.twitchUrl) lines.push(`twitch_url: "${String(this.data.twitchUrl).replace(/"/g, '\\"')}"`);
      if (this.data.steamAppId) lines.push(`steam_appid: ${this.data.steamAppId}`);
      if (coverValue) lines.push(`cover: "${coverValue}"`);
    }
    if (this.data.status === "completed") {
      lines.push(`completed_date: ${getTodayISO()}`);
    }
    lines.push("---", "", `# ${this.data.title || "Untitled Game"}`, "", "## Notes", "", "## Play Log", "");
    return lines.join("\n");
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: this.t("previewTitle") });

    const grid = contentEl.createDiv({ cls: "gd-modal-grid" });

    const addInput = (label, value, onChange, full = false, type = "text") => {
      const wrap = grid.createDiv({ cls: full ? "gd-field gd-modal-full" : "gd-field" });
      wrap.createEl("label", { text: label });
      const inp = wrap.createEl("input", { type, value: String(value ?? "") });
      inp.addEventListener("input", () => {
        onChange(inp.value);
        updatePreview();
      });
      return inp;
    };

    const addSelect = (label, value, options, onChange) => {
      const wrap = grid.createDiv({ cls: "gd-field" });
      wrap.createEl("label", { text: label });
      const sel = wrap.createEl("select");
      for (const opt of options) {
        const o = sel.createEl("option", { value: opt.value, text: opt.label });
        if (opt.value === value) o.selected = true;
      }
      sel.addEventListener("change", () => {
        onChange(sel.value);
        updatePreview();
      });
    };

    let fileInp = null;
    addInput(this.t("title"), this.data.title, (v) => {
      this.data.title = v;
      this.fileName = sanitizeFileName(v);
      if (fileInp) fileInp.value = this.fileName;
    }, true);

    fileInp = addInput(this.t("fileName"), this.fileName, (v) => {
      this.fileName = sanitizeFileName(v);
    }, true);

    addSelect(this.t("status"), this.data.status, STATUSES.map((s) => ({ value: s, label: this.t(s) })), (v) => {
      this.data.status = v;
    });

    const platOpts = Array.from(new Set([...DEFAULT_PLATFORMS, this.data.platform].filter(Boolean)));
    addSelect(this.t("platform"), this.data.platform, platOpts.map((p) => ({ value: p, label: p })), (v) => {
      this.data.platform = v;
    });

    addInput(this.t("rating"), this.data.rating, (v) => { this.data.rating = Number(v) || 0; }, false, "number");
    addInput(this.t("playtime"), this.data.playtime, (v) => { this.data.playtime = Number(v) || 0; }, false, "number");
    addInput(this.t("year"), this.data.year, (v) => { this.data.year = v; });
    addInput(this.t("edition"), this.data.edition, (v) => { this.data.edition = v; });
    addInput(this.t("developer"), this.data.developer, (v) => { this.data.developer = v; });
    addInput(this.t("genre"), this.data.genre, (v) => { this.data.genre = v; });
    addInput(this.t("storeUrl"), this.data.storeUrl, (v) => { this.data.storeUrl = v; }, true);
    addInput(this.t("twitchUrl"), this.data.twitchUrl, (v) => { this.data.twitchUrl = v; }, true);
    addInput(this.t("coverUrl"), this.data.coverUrl, (v) => { this.data.coverUrl = v; }, true);

    const uploadWrap = grid.createDiv({ cls: "gd-field gd-modal-full" });
    const uploadBtn = uploadWrap.createEl("button", { text: this.t("uploadCover") });
    const fileInput = uploadWrap.createEl("input", { type: "file", attr: { accept: "image/*" } });
    fileInput.style.display = "none";
    uploadBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      this.localCoverBuffer = await f.arrayBuffer();
      uploadBtn.setText(`${this.t("uploadCover")} (${f.name})`);
      updatePreview();
    });

    const details = contentEl.createEl("details");
    details.createEl("summary", { text: this.t("previewYaml") });
    const pre = details.createEl("pre", { cls: "gd-preview-pre" });

    const updatePreview = () => {
      const coverPreview = (this.localCoverBuffer || this.data.coverUrl)
        ? `${normalizePath(this.plugin.settings.coversFolder)}/${sanitizeFileName(this.fileName)}.jpg`
        : "";
      pre.setText(this.buildNoteContent(coverPreview));
    };
    updatePreview();

    const openRow = contentEl.createDiv({ cls: "gd-field" });
    const openLabel = openRow.createEl("label");
    const chk = openLabel.createEl("input", { type: "checkbox" });
    chk.checked = this.openNow;
    chk.addEventListener("change", () => { this.openNow = chk.checked; });
    openLabel.appendText(" " + this.t("openImmediately"));

    const actions = contentEl.createDiv({ cls: "gd-modal-actions" });
    const cancelBtn = actions.createEl("button", { text: this.t("cancel") });
    cancelBtn.addEventListener("click", () => this.close());

    const createBtn = actions.createEl("button", { cls: "mod-cta", text: this.t("createNote") });
    createBtn.addEventListener("click", async () => {
      createBtn.disabled = true;
      await this.createGameNote();
    });
  }

  async createGameNote() {
    const folder = normalizePath(this.plugin.settings.gamesFolder || "Games");
    await ensureFolder(this.app, folder);
    const baseName = sanitizeFileName(this.fileName || this.data.title || "Untitled Game");
    const notePath = normalizePath(`${folder}/${baseName}.md`);

    if (this.app.vault.getAbstractFileByPath(notePath)) {
      new Notice(this.t("existsNotice"));
      return;
    }

    let coverPath = "";
    try {
      if (this.localCoverBuffer) {
        coverPath = await saveCompressedCover(this.app, this.plugin.settings.coversFolder, baseName, this.localCoverBuffer);
      } else if (this.data.coverUrl || this.data.fallbackCoverUrl) {
        coverPath = await tryDownloadCover(this.app, this.plugin.settings.coversFolder, baseName, [this.data.coverUrl, this.data.fallbackCoverUrl]);
      }
    } catch (e) {
      console.warn("GameDeck cover download failed:", e);
    }

    const content = this.buildNoteContent(coverPath);
    const created = await this.app.vault.create(notePath, content);
    new Notice(`${this.t("createdNotice")} ${created.basename}`);
    this.close();
    if (this.openNow) {
      await this.app.workspace.getLeaf(false).openFile(created);
    }
    if (this.onCreated) this.onCreated(created);
  }
}

/* ==================== MAIN VIEW ==================== */
class GameDeckView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.activeTab = "library";
    this.searchQuery = "";
    this.statusFilter = "all";
    this.platformFilter = "all";
    this.sortBy = "title";
    this.viewMode = "grid";
    this.selectedPath = null;
    this.controlsCollapsed = false;
    this.activeStore = "steam";
    this.storeQuery = "";
    this.storeResults = [];
    this.isSearching = false;
    this.isBatchFetching = false;
    this.cancelBatch = false;
    this._renderTimer = null;
  }

  getViewType() { return VIEW_TYPE_GAMEDECK; }
  getDisplayText() { return "GameDeck"; }
  getIcon() { return "gamepad-2"; }

  t(key) {
    const lang = this.plugin.settings.language || "en";
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  async onOpen() {
    this.registerEvent(this.app.metadataCache.on("changed", () => {
      if (this.activeTab !== "library" || this.isBatchFetching) return;
      if (this.contentEl && this.contentEl.contains(document.activeElement)) {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
      }
      if (this._renderTimer) window.clearTimeout(this._renderTimer);
      this._renderTimer = window.setTimeout(() => {
        this._renderTimer = null;
        if (this.containerEl && this.containerEl.isConnected && this.activeTab === "library") {
          this.render();
        }
      }, 300);
    }));
    this.render();
  }

  loadGames() {
    const files = getFolderMarkdownFiles(this.app, this.plugin.settings.gamesFolder);
    const games = [];
    for (const file of files) {
      const cache = this.app.metadataCache.getFileCache(file);
      const fm = (cache && cache.frontmatter) || {};
      const title = fm.title || fm.titel || file.basename;
      const status = normalizeStatus(fm.status);
      const rating = parseSafeNumber(fm.rating ?? fm.betyg);
      const playtime = parseSafeNumber(fm.playtime ?? fm.speltid);
      const platform = String(fm.platform || fm.plattform || "PC").trim() || "PC";
      const cover = String(fm.cover || fm.omslag || "").trim();
      const year = fm.year || fm["\u00e5r"] || "";
      const developer = String(fm.developer || fm.utvecklare || "");
      const genre = String(fm.genre || fm.typ_av_spel || "");
      const completion = String(fm.completion || "");
      const edition = String(fm.edition || "");
      const storeUrl = extractUrl(fm.store_url || fm.lank || fm.url || fm.steam_url);
      const twitchUrl = extractUrl(fm.twitch_url || fm.twitch);
      const wikiUrl = extractUrl(fm.wiki_url || fm.wiki);
      const steamAppId = extractSteamAppId(fm, storeUrl);
      const completedDate = String(fm.completed_date || "");
      games.push({
        file,
        path: file.path,
        title: String(title),
        status,
        rating,
        playtime,
        platform,
        cover,
        year,
        developer,
        genre,
        completion,
        edition,
        storeUrl,
        twitchUrl,
        wikiUrl,
        steamAppId,
        completedDate,
        mtime: file.stat ? file.stat.mtime : 0
      });
    }
    return games;
  }

  resolveCoverSrc(game) {
    const cover = game.cover;
    if (cover) {
      if (/^https?:\/\//i.test(cover)) return cover;
      const cleaned = cover.replace(/^!?\s*\[\[/, "").replace(/\]\]$/, "").split("|")[0].trim();
      const direct = this.app.vault.getAbstractFileByPath(normalizePath(cleaned));
      if (isImageFile(direct)) return this.app.vault.getResourcePath(direct);
      const resolved = this.app.metadataCache.getFirstLinkpathDest(cleaned, game.path);
      if (isImageFile(resolved)) return this.app.vault.getResourcePath(resolved);
    }
    const cFolder = normalizePath(this.plugin.settings.coversFolder || "");
    if (cFolder) {
      const cleanName = sanitizeFileName(game.file.basename);
      for (const ext of ["jpg", "jpeg", "png", "webp"]) {
        const cand = this.app.vault.getAbstractFileByPath(normalizePath(`${cFolder}/${cleanName}.${ext}`));
        if (isImageFile(cand)) return this.app.vault.getResourcePath(cand);
      }
    }
    return "";
  }

  async batchFetchMissingCovers(games) {
    if (!this.plugin.settings.onlineSearch) {
      new Notice(this.t("onlineDisabled"));
      return;
    }
    const missing = games.filter((g) => !this.resolveCoverSrc(g));
    if (missing.length === 0) {
      new Notice(this.t("noMissingCovers"));
      return;
    }

    this.isBatchFetching = true;
    this.cancelBatch = false;
    this.render();

    let fetched = 0;
    const progressNotice = new Notice(`${this.t("fetchingCovers")} 0/${missing.length}`, 0);

    try {
      for (let i = 0; i < missing.length; i++) {
        if (this.cancelBatch) break;
        const g = missing[i];
        progressNotice.setMessage(`${this.t("fetchingCovers")} ${i + 1}/${missing.length} (${g.title})`);

        let appId = g.steamAppId;
        const candidates = [];

        if (appId) {
          candidates.push(
            `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
            `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`
          );
        } else {
          try {
            const hits = await searchStore("steam", g.title);
            if (hits.length > 0) {
              appId = hits[0].steamAppId;
              candidates.push(hits[0].coverUrl, hits[0].fallbackCoverUrl);
            }
          } catch (e) {
            // Skip search failure
          }
        }

        const saved = await tryDownloadCover(this.app, this.plugin.settings.coversFolder, g.file.basename, candidates);
        if (saved) {
          await this.app.fileManager.processFrontMatter(g.file, (fm) => {
            fm.cover = saved;
            if (appId && !fm.steam_appid) fm.steam_appid = Number(appId) || appId;
          });
          fetched++;
        }
        await new Promise((r) => window.setTimeout(r, 150));
      }
    } finally {
      progressNotice.hide();
      this.isBatchFetching = false;
      this.cancelBatch = false;
      new Notice(`${this.t("coversBatchDone")} ${fetched}/${missing.length}`);
      this.render();
    }
  }

  async syncSteamPlaytime(games) {
    const key = String(this.plugin.settings.steamApiKey || "").trim();
    const steamId = String(this.plugin.settings.steamId64 || "").trim();
    if (!key || !steamId) return;

    const notice = new Notice(this.t("syncingSteam"), 0);
    try {
      const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(key)}&steamid=${encodeURIComponent(steamId)}&include_played_free_games=1&format=json`;
      const resp = await requestUrl({ url });
      const json = resp.json || JSON.parse(resp.text);
      const owned = (json && json.response && json.response.games) ? json.response.games : [];
      if (!owned.length) {
        notice.hide();
        new Notice(this.t("steamSyncEmpty"));
        return;
      }

      const byAppId = new Map();
      for (const og of owned) {
        byAppId.set(String(og.appid), Number(og.playtime_forever) || 0);
      }

      let updated = 0;
      for (const g of games) {
        if (!g.steamAppId || !byAppId.has(String(g.steamAppId))) continue;
        const mins = byAppId.get(String(g.steamAppId));
        const hours = Math.round((mins / 60) * 10) / 10;
        if (hours !== g.playtime) {
          await this.app.fileManager.processFrontMatter(g.file, (fm) => {
            const field = ("speltid" in fm && !("playtime" in fm)) ? "speltid" : "playtime";
            fm[field] = hours;
          });
          updated++;
        }
      }
      notice.hide();
      new Notice(`${this.t("steamSyncDone")} ${updated} games.`);
      this.render();
    } catch (e) {
      notice.hide();
      console.error("GameDeck Steam playtime sync error:", e);
      new Notice(this.t("steamSyncError"));
    }
  }

  render() {
    const root = this.containerEl.children[1];
    root.empty();
    root.addClass("gd-root");
    root.toggleClass("is-controls-hidden", this.controlsCollapsed);
    root.toggleClass("is-detail-open", Boolean(this.selectedPath));

    const games = this.loadGames();
    const currentYear = String(new Date().getFullYear());
    const completedThisYear = games.filter((g) => g.status === "completed" && (!g.completedDate || g.completedDate.startsWith(currentYear))).length;
    const totalHours = Math.round(games.reduce((acc, g) => acc + g.playtime, 0) * 10) / 10;
    const goal = Math.max(1, Number(this.plugin.settings.yearlyGoal) || 12);
    const pct = Math.min(100, Math.round((completedThisYear / goal) * 100));

    // Topbar
    const top = root.createDiv({ cls: "gd-topbar" });
    const tabs = top.createDiv({ cls: "gd-tabs" });

    const libTab = tabs.createEl("button", {
      cls: this.activeTab === "library" ? "gd-tab is-active" : "gd-tab",
      text: `${this.t("myGames")} (${games.length})`
    });
    libTab.addEventListener("click", () => { this.activeTab = "library"; this.render(); });

    const findTab = tabs.createEl("button", {
      cls: this.activeTab === "find" ? "gd-tab is-active" : "gd-tab",
      text: this.t("findGame")
    });
    findTab.addEventListener("click", () => { this.activeTab = "find"; this.render(); });

    if (this.activeTab === "library") {
      const menuBtn = tabs.createEl("button", {
        cls: "gd-tab gd-menu-toggle",
        text: this.controlsCollapsed ? `${this.t("showMenu")} \u25bc` : `${this.t("hideMenu")} \u25b2`
      });
      menuBtn.addEventListener("click", () => {
        this.controlsCollapsed = !this.controlsCollapsed;
        this.render();
      });
    }

    const goalBar = top.createDiv({ cls: "gd-goalbar" });
    goalBar.createSpan({ text: `${completedThisYear}/${goal} ${this.t("goalText")} ${currentYear}` });
    const track = goalBar.createDiv({ cls: "gd-goal-track" });
    const fill = track.createDiv({ cls: "gd-goal-fill" });
    fill.style.width = `${pct}%`;
    goalBar.createSpan({ text: `${totalHours} ${this.t("loggedHours")}` });

    if (this.activeTab === "find") {
      this.renderFindTab(root);
      return;
    }

    const platformSet = new Set(DEFAULT_PLATFORMS);
    for (const g of games) {
      if (g.platform) platformSet.add(g.platform);
    }
    const allPlatforms = Array.from(platformSet);

    // Controls
    const controls = root.createDiv({ cls: "gd-controls" });
    const searchInp = controls.createEl("input", {
      cls: "gd-search",
      type: "search",
      placeholder: this.t("searchLibrary"),
      value: this.searchQuery
    });
    searchInp.addEventListener("input", () => {
      this.searchQuery = searchInp.value;
      this.renderLibraryBody(bodyEl, games, allPlatforms);
    });

    const platSel = controls.createEl("select");
    platSel.createEl("option", { value: "all", text: this.t("allPlatforms") });
    for (const p of allPlatforms) {
      const opt = platSel.createEl("option", { value: p, text: p });
      if (this.platformFilter.toLowerCase() === p.toLowerCase()) opt.selected = true;
    }
    platSel.addEventListener("change", () => {
      this.platformFilter = platSel.value;
      this.renderLibraryBody(bodyEl, games, allPlatforms);
    });

    const sortSel = controls.createEl("select");
    const sortOpts = [
      ["title", this.t("sortTitle")],
      ["rating", this.t("sortRating")],
      ["playtime", this.t("sortPlaytime")],
      ["recent", this.t("sortRecent")]
    ];
    for (const [val, lbl] of sortOpts) {
      const opt = sortSel.createEl("option", { value: val, text: lbl });
      if (this.sortBy === val) opt.selected = true;
    }
    sortSel.addEventListener("change", () => {
      this.sortBy = sortSel.value;
      this.renderLibraryBody(bodyEl, games, allPlatforms);
    });

    const viewBtn = controls.createEl("button", {
      text: this.viewMode === "grid" ? this.t("listView") : this.t("gridView")
    });
    viewBtn.addEventListener("click", () => {
      this.viewMode = this.viewMode === "grid" ? "list" : "grid";
      this.render();
    });

    if (this.plugin.settings.onlineSearch) {
      const missingCount = games.filter((g) => !this.resolveCoverSrc(g)).length;
      if (this.isBatchFetching) {
        const stopBtn = controls.createEl("button", { text: this.t("stopFetch") });
        stopBtn.addEventListener("click", () => { this.cancelBatch = true; });
      } else if (missingCount > 0) {
        const fetchAllBtn = controls.createEl("button", {
          text: `${this.t("fetchMissing")} (${missingCount})`
        });
        fetchAllBtn.addEventListener("click", () => this.batchFetchMissingCovers(games));
      }
      if (this.plugin.settings.steamApiKey && this.plugin.settings.steamId64) {
        const syncBtn = controls.createEl("button", { text: this.t("syncSteamBtn") });
        syncBtn.addEventListener("click", () => this.syncSteamPlaytime(games));
      }
    }

    // Status pills
    const pills = root.createDiv({ cls: "gd-pills" });
    for (const st of ["all", ...STATUSES]) {
      const cnt = st === "all" ? games.length : games.filter((g) => g.status === st).length;
      const p = pills.createEl("button", {
        cls: this.statusFilter === st ? "gd-pill is-active" : "gd-pill",
        text: `${this.t(st)} (${cnt})`
      });
      p.addEventListener("click", () => {
        this.statusFilter = st;
        this.render();
      });
    }

    const bodyEl = root.createDiv({ cls: "gd-body" });
    this.renderLibraryBody(bodyEl, games, allPlatforms);
  }

  renderLibraryBody(bodyEl, games, allPlatforms) {
    bodyEl.empty();
    const rootEl = bodyEl.closest(".gd-root");
    if (rootEl) rootEl.toggleClass("is-detail-open", Boolean(this.selectedPath));
    const q = this.searchQuery.trim().toLowerCase();
    let filtered = games.filter((g) => {
      if (this.statusFilter !== "all" && g.status !== this.statusFilter) return false;
      if (this.platformFilter !== "all" && g.platform.toLowerCase() !== this.platformFilter.toLowerCase()) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.genre.toLowerCase().includes(q) && !g.developer.toLowerCase().includes(q) && !g.platform.toLowerCase().includes(q)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (this.sortBy === "rating") return b.rating - a.rating || a.title.localeCompare(b.title);
      if (this.sortBy === "playtime") return b.playtime - a.playtime || a.title.localeCompare(b.title);
      if (this.sortBy === "recent") return b.mtime - a.mtime;
      return a.title.localeCompare(b.title);
    });

    const main = bodyEl.createDiv({ cls: "gd-main" });
    if (filtered.length === 0) {
      main.createDiv({ cls: "gd-empty", text: this.t("emptyLibrary") });
    } else if (this.viewMode === "grid") {
      const grid = main.createDiv({ cls: "gd-grid" });
      for (const g of filtered) {
        const card = grid.createDiv({ cls: this.selectedPath === g.path ? "gd-card is-selected" : "gd-card" });
        card.addEventListener("click", () => {
          this.selectedPath = this.selectedPath === g.path ? null : g.path;
          this.renderLibraryBody(bodyEl, games, allPlatforms);
        });
        const covWrap = card.createDiv({ cls: "gd-cover-wrap" });
        const src = this.resolveCoverSrc(g);
        if (src) {
          const imgEl = covWrap.createEl("img", { cls: "gd-cover-img", attr: { src, alt: g.title, loading: "lazy" } });
          imgEl.addEventListener("error", () => {
            imgEl.remove();
            covWrap.createDiv({ cls: "gd-cover-placeholder", text: g.title });
          });
        } else {
          covWrap.createDiv({ cls: "gd-cover-placeholder", text: g.title });
        }
        const bRow = covWrap.createDiv({ cls: "gd-badge-row" });
        bRow.createSpan({ cls: "gd-badge", text: g.platform });
        if (g.rating > 0) bRow.createSpan({ cls: "gd-badge", text: `${g.rating}/5` });

        const info = card.createDiv({ cls: "gd-card-info" });
        info.createDiv({ cls: "gd-card-title", text: g.title, attr: { title: g.title } });
        const meta = info.createDiv({ cls: "gd-card-meta" });
        meta.createSpan({ text: `${this.t(g.status)}${g.playtime > 0 ? ` \u00b7 ${g.playtime}h` : ""}` });
        if (g.storeUrl) {
          const sLabel = detectStoreLabel(g.storeUrl, g.platform, this.t("storeLink"));
          const a = meta.createEl("a", { cls: "gd-card-link", text: `${sLabel} \u2197`, attr: { href: g.storeUrl, target: "_blank", rel: "noopener" } });
          a.addEventListener("click", (ev) => ev.stopPropagation());
        }
      }
    } else {
      const list = main.createDiv({ cls: "gd-list" });
      for (const g of filtered) {
        const row = list.createDiv({ cls: this.selectedPath === g.path ? "gd-list-row is-selected" : "gd-list-row" });
        row.addEventListener("click", () => {
          this.selectedPath = this.selectedPath === g.path ? null : g.path;
          this.renderLibraryBody(bodyEl, games, allPlatforms);
        });
        row.createSpan({ text: g.title });
        row.createSpan({ text: g.platform });
        row.createSpan({ text: this.t(g.status) });
        row.createSpan({ text: `${g.playtime}h | ${g.rating}/5` });
        if (g.storeUrl) {
          const sLabel = detectStoreLabel(g.storeUrl, g.platform, this.t("storeLink"));
          const a = row.createEl("a", { cls: "gd-card-link", text: `${sLabel} \u2197`, attr: { href: g.storeUrl, target: "_blank", rel: "noopener" } });
          a.addEventListener("click", (ev) => ev.stopPropagation());
        } else {
          row.createSpan({ text: "" });
        }
      }
    }

    const selected = games.find((g) => g.path === this.selectedPath);
    if (selected) {
      this.renderDetailPanel(bodyEl, selected, games, allPlatforms);
    }
  }

  renderDetailPanel(bodyEl, game, games, allPlatforms) {
    const panel = bodyEl.createDiv({ cls: "gd-detail" });
    const head = panel.createDiv({ cls: "gd-detail-head" });
    const titleWrap = head.createDiv();
    titleWrap.createEl("h4", { cls: "gd-detail-title", text: game.title });
    const subParts = [game.year, game.developer, game.genre].filter(Boolean);
    if (subParts.length) {
      titleWrap.createDiv({ cls: "gd-detail-sub", text: subParts.join(" \u00b7 ") });
    }
    const closeBtn = head.createEl("button", { cls: "gd-close-btn", text: "\u2715" });
    closeBtn.addEventListener("click", () => {
      this.selectedPath = null;
      this.renderLibraryBody(bodyEl, games, allPlatforms);
    });

    const src = this.resolveCoverSrc(game);
    if (src) {
      const covEl = panel.createEl("img", { cls: "gd-detail-cover", attr: { src, alt: game.title } });
      covEl.addEventListener("error", () => covEl.remove());
    }

    // Action buttons
    const actRow = panel.createDiv({ cls: "gd-action-row" });
    const openBtn = actRow.createEl("button", { text: this.t("openNote") });
    openBtn.addEventListener("click", () => {
      this.app.workspace.getLeaf(false).openFile(game.file);
    });

    if (this.plugin.settings.onlineSearch) {
      const steamBtn = actRow.createEl("button", { text: this.t("fetchSteam") });
      steamBtn.addEventListener("click", () => {
        new SteamFetchModal(this.app, this.plugin, game, () => this.render()).open();
      });
    }

    const upBtn = actRow.createEl("button", { text: this.t("uploadCover") });
    const upInp = panel.createEl("input", { type: "file", attr: { accept: "image/*" } });
    upInp.style.display = "none";
    upBtn.addEventListener("click", () => upInp.click());
    upInp.addEventListener("change", async () => {
      const f = upInp.files && upInp.files[0];
      if (!f) return;
      const buf = await f.arrayBuffer();
      const saved = await saveCompressedCover(this.app, this.plugin.settings.coversFolder, game.file.basename, buf);
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        fm.cover = saved;
      });
      new Notice(this.t("coverUpdated"));
      this.render();
    });

    // Nerd links row (configurable in settings)
    const stg = this.plugin.settings;
    if (stg.showQuickLinks) {
      const chips = [];
      if (stg.showLinkStore && game.storeUrl) {
        const sLabel = detectStoreLabel(game.storeUrl, game.platform, this.t("storeLink"));
        chips.push({ text: `${sLabel} \u2197`, href: game.storeUrl });
      }
      if (stg.showLinkTwitch) {
        const twitchTarget = game.twitchUrl || `https://www.twitch.tv/search?term=${encodeURIComponent(game.title)}`;
        chips.push({ text: "Twitch \u2197", href: twitchTarget });
      }
      if (game.steamAppId) {
        if (stg.showLinkSteamDB) {
          chips.push({ text: "SteamDB \u2197", href: `https://steamdb.info/app/${game.steamAppId}/` });
        }
        if (stg.showLinkProtonDB) {
          chips.push({ text: "ProtonDB \u2197", href: `https://www.protondb.com/app/${game.steamAppId}` });
        }
      }
      if (stg.showLinkHLTB) {
        chips.push({ text: "HLTB \u2197", href: `https://howlongtobeat.com/?q=${encodeURIComponent(game.title)}` });
      }
      if (stg.showLinkWiki) {
        const wikiTarget = game.wikiUrl || `https://www.google.com/search?q=${encodeURIComponent(game.title + " wiki")}`;
        chips.push({ text: "Wiki \u2197", href: wikiTarget });
      }
      if (chips.length > 0) {
        const linksRow = panel.createDiv({ cls: "gd-nerd-links" });
        for (const ch of chips) {
          linksRow.createEl("a", {
            cls: "gd-nerd-chip",
            text: ch.text,
            attr: { href: ch.href, target: "_blank", rel: "noopener" }
          });
        }
      }
    }

    const fGrid = panel.createDiv({ cls: "gd-field-grid" });

    // Status
    const stWrap = fGrid.createDiv({ cls: "gd-field" });
    stWrap.createEl("label", { text: this.t("status") });
    const stSel = stWrap.createEl("select");
    for (const s of STATUSES) {
      const o = stSel.createEl("option", { value: s, text: this.t(s) });
      if (s === game.status) o.selected = true;
    }
    stSel.addEventListener("change", async () => {
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        fm.status = stSel.value;
        if (stSel.value === "completed" && !fm.completed_date) {
          fm.completed_date = getTodayISO();
        }
      });
    });

    // Platform
    const plWrap = fGrid.createDiv({ cls: "gd-field" });
    plWrap.createEl("label", { text: this.t("platform") });
    const plSel = plWrap.createEl("select");
    for (const p of allPlatforms) {
      const o = plSel.createEl("option", { value: p, text: p });
      if (p.toLowerCase() === game.platform.toLowerCase()) o.selected = true;
    }
    plSel.addEventListener("change", async () => {
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        if ("plattform" in fm && !("platform" in fm)) fm.plattform = plSel.value;
        else fm.platform = plSel.value;
      });
    });

    // Rating
    const rtWrap = fGrid.createDiv({ cls: "gd-field" });
    rtWrap.createEl("label", { text: this.t("rating") });
    const rtInp = rtWrap.createEl("input", { type: "number", value: String(game.rating), attr: { min: "0", max: "5", step: "0.5" } });
    rtInp.addEventListener("change", async () => {
      const val = Math.max(0, Math.min(5, Number(rtInp.value) || 0));
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        if ("betyg" in fm && !("rating" in fm)) fm.betyg = val;
        else fm.rating = val;
      });
    });

    // Playtime
    const ptWrap = fGrid.createDiv({ cls: "gd-field" });
    ptWrap.createEl("label", { text: this.t("playtime") });
    const ptInp = ptWrap.createEl("input", { type: "number", value: String(game.playtime), attr: { min: "0", step: "0.5" } });
    ptInp.addEventListener("change", async () => {
      const val = Math.max(0, Number(ptInp.value) || 0);
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        if ("speltid" in fm && !("playtime" in fm)) fm.speltid = val;
        else fm.playtime = val;
      });
    });

    // Completion
    const cpWrap = fGrid.createDiv({ cls: "gd-field" });
    cpWrap.createEl("label", { text: this.t("completion") });
    const cpSel = cpWrap.createEl("select");
    const compLabels = {
      "": this.t("compNone"),
      "main": this.t("compMain"),
      "main_extra": this.t("compExtra"),
      "100": this.t("comp100")
    };
    for (const c of COMPLETIONS) {
      const o = cpSel.createEl("option", { value: c, text: compLabels[c] });
      if (c === game.completion) o.selected = true;
    }
    cpSel.addEventListener("change", async () => {
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        if (cpSel.value) fm.completion = cpSel.value;
        else delete fm.completion;
      });
    });

    // Edition
    const edWrap = fGrid.createDiv({ cls: "gd-field" });
    edWrap.createEl("label", { text: this.t("edition") });
    const edInp = edWrap.createEl("input", { type: "text", value: game.edition, placeholder: "GOTY, Special..." });
    edInp.addEventListener("change", async () => {
      await this.app.fileManager.processFrontMatter(game.file, (fm) => {
        const v = edInp.value.trim();
        if (v) fm.edition = v;
        else delete fm.edition;
      });
    });

    // Store URL
    if (stg.showStoreUrlField) {
      const suWrap = fGrid.createDiv({ cls: "gd-field gd-field-full" });
      suWrap.createEl("label", { text: this.t("storeUrl") });
      const suInp = suWrap.createEl("input", { type: "url", value: game.storeUrl, placeholder: "https://store.steampowered.com/app/..." });
      suInp.addEventListener("change", async () => {
        const v = suInp.value.trim();
        await this.app.fileManager.processFrontMatter(game.file, (fm) => {
          const key = ("lank" in fm && !("store_url" in fm)) ? "lank" : "store_url";
          if (v) fm[key] = v;
          else delete fm[key];
          const m = v.match(/store\.steampowered\.com\/app\/(\d+)/i);
          if (m) fm.steam_appid = Number(m[1]);
        });
        this.render();
      });
    }

    // Twitch URL
    if (stg.showQuickLinks && stg.showLinkTwitch) {
      const twWrap = fGrid.createDiv({ cls: "gd-field gd-field-full" });
      twWrap.createEl("label", { text: this.t("twitchUrl") });
      const twInp = twWrap.createEl("input", { type: "url", value: game.twitchUrl, placeholder: "https://www.twitch.tv/directory/category/..." });
      twInp.addEventListener("change", async () => {
        const v = twInp.value.trim();
        await this.app.fileManager.processFrontMatter(game.file, (fm) => {
          if (v) fm.twitch_url = v;
          else delete fm.twitch_url;
        });
        this.render();
      });
    }

    // Wiki URL
    if (stg.showQuickLinks && stg.showLinkWiki) {
      const wkWrap = fGrid.createDiv({ cls: "gd-field gd-field-full" });
      wkWrap.createEl("label", { text: this.t("wikiUrl") });
      const wkInp = wkWrap.createEl("input", { type: "url", value: game.wikiUrl, placeholder: "https://stardewvalleywiki.com/..." });
      wkInp.addEventListener("change", async () => {
        const v = wkInp.value.trim();
        await this.app.fileManager.processFrontMatter(game.file, (fm) => {
          if (v) fm.wiki_url = v;
          else delete fm.wiki_url;
        });
        this.render();
      });
    }

    let goalsListEl = null;

    // Quick Goals checklist box
    if (stg.showQuickGoals) {
      const goalsBox = panel.createDiv({ cls: "gd-goals-box" });
      goalsBox.createEl("strong", { text: this.t("quickGoals") });
      const addGoalRow = goalsBox.createDiv({ cls: "gd-log-row" });
      const goalInp = addGoalRow.createEl("input", { type: "text", placeholder: this.t("addGoalPlaceholder") });
      const goalAddBtn = addGoalRow.createEl("button", { cls: "mod-cta", text: this.t("addGoalBtn") });
      goalsListEl = goalsBox.createDiv({ cls: "gd-goals-list" });
      this.loadAndRenderGoals(game, goalsListEl);

      const submitGoal = async () => {
        const text = goalInp.value.trim();
        if (!text) return;
        goalInp.value = "";
        await this.addQuickGoal(game, text);
        await this.loadAndRenderGoals(game, goalsListEl);
      };
      goalAddBtn.addEventListener("click", submitGoal);
      goalInp.addEventListener("keydown", (e) => { if (e.key === "Enter") submitGoal(); });
    }

    // Companion collapsed callout buttons
    if (stg.showCompanionTemplates) {
      const compBox = panel.createDiv({ cls: "gd-companion-box" });
      compBox.createEl("strong", { text: this.t("companionTitle") });
      const compRow = compBox.createDiv({ cls: "gd-companion-row" });
      const compDefs = [
        ["goals", this.t("tplGoals")],
        ["gifts", this.t("tplGifts")],
        ["next", this.t("tplNext")],
        ["builds", this.t("tplBuilds")]
      ];
      for (const [tplId, lbl] of compDefs) {
        const cb = compRow.createEl("button", { cls: "gd-comp-btn", text: `+ ${lbl}` });
        cb.addEventListener("click", async () => {
          await this.insertCompanionTemplate(game, tplId);
          if (goalsListEl) await this.loadAndRenderGoals(game, goalsListEl);
          new Notice(this.t("tplInserted"));
        });
      }
    }

    // Log session box
    const logBox = panel.createDiv({ cls: "gd-log-box" });
    logBox.createEl("strong", { text: this.t("logSession") });
    const logRow = logBox.createDiv({ cls: "gd-log-row" });
    const hrsInp = logRow.createEl("input", { cls: "gd-log-hours", type: "number", value: "1", attr: { min: "0.1", step: "0.25", placeholder: this.t("hoursShort") } });
    const noteInp = logRow.createEl("input", { type: "text", placeholder: this.t("sessionNote") });
    const logBtn = logBox.createEl("button", { cls: "mod-cta", text: this.t("logBtn") });

    logBtn.addEventListener("click", async () => {
      const addHours = Math.max(0, Number(hrsInp.value) || 0);
      const comment = noteInp.value.trim();
      await this.logPlaySession(game, addHours, comment);
      noteInp.value = "";
      new Notice(this.t("sessionLogged"));
    });
  }

  async loadAndRenderGoals(game, containerEl) {
    containerEl.empty();
    let content = "";
    try {
      content = await this.app.vault.read(game.file);
    } catch (e) {
      return;
    }
    const lines = content.split(/\r?\n/);
    const tasks = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*(?:>\s*)*[-*]\s+\[)([ xX])(\]\s+)(.+)$/);
      if (m) {
        tasks.push({ lineIndex: i, done: m[2].toLowerCase() === "x", text: m[4].trim() });
      }
    }
    if (tasks.length === 0) {
      containerEl.createDiv({ cls: "gd-goals-empty", text: this.t("noGoalsYet") });
      return;
    }
    for (const task of tasks.slice(0, 12)) {
      const row = containerEl.createDiv({ cls: task.done ? "gd-goal-item is-done" : "gd-goal-item" });
      const chk = row.createEl("input", { type: "checkbox" });
      chk.checked = task.done;
      row.createSpan({ text: task.text });
      chk.addEventListener("change", async () => {
        const fresh = await this.app.vault.read(game.file);
        const fLines = fresh.split(/\r?\n/);
        if (task.lineIndex < fLines.length) {
          const line = fLines[task.lineIndex];
          fLines[task.lineIndex] = chk.checked
            ? line.replace(/\[ \]/, "[x]")
            : line.replace(/\[[xX]\]/, "[ ]");
          await this.app.vault.modify(game.file, fLines.join("\n"));
          row.toggleClass("is-done", chk.checked);
        }
      });
    }
  }

  async addQuickGoal(game, text) {
    let content = await this.app.vault.read(game.file);
    const isSv = this.plugin.settings.language === "sv";
    const calloutHeader = isSv ? "> [!todo]- Byggm\u00e5l & Resurser" : "> [!todo]- Goals & Resources";
    const match = content.match(/^>\s*\[!todo\]-?[^\n]*$/mi);
    if (match && match.index !== undefined) {
      const idx = match.index + match[0].length;
      content = content.slice(0, idx) + `\n> - [ ] ${text}` + content.slice(idx);
    } else {
      content = `${content.trimEnd()}\n\n${calloutHeader}\n> - [ ] ${text}\n`;
    }
    await this.app.vault.modify(game.file, content);
  }

  async insertCompanionTemplate(game, tplId) {
    const isSv = this.plugin.settings.language === "sv";
    let block = "";
    if (tplId === "goals") {
      block = isSv
        ? "> [!todo]- Byggm\u00e5l & Resurser\n> - [ ] **M\u00e5l 1** \u2014 Resurs / antal\n> - [ ] **M\u00e5l 2** \u2014 Resurs / antal"
        : "> [!todo]- Goals & Resources\n> - [ ] **Goal 1** \u2014 Resource / amount\n> - [ ] **Goal 2** \u2014 Resource / amount";
    } else if (tplId === "gifts") {
      block = isSv
        ? "> [!tip]- Karakt\u00e4rer & G\u00e5vor\n> | Karakt\u00e4r | \u00c4lskar | F\u00f6delsedag / Anteckning |\n> | :--- | :--- | :--- |\n> | **Namn** | Favoritg\u00e5vor | Datum |"
        : "> [!tip]- Characters & Gifts\n> | Character | Loves | Birthday / Note |\n> | :--- | :--- | :--- |\n> | **Name** | Favorite items | Date |";
    } else if (tplId === "next") {
      block = isSv
        ? "> [!note]- N\u00e4sta session\n> - [ ] Forts\u00e4tt med..."
        : "> [!note]- Next Session\n> - [ ] Continue with...";
    } else if (tplId === "builds") {
      block = isSv
        ? "> [!example]- Builds & Utrustning\n> - **Build:** \n> - **Vapen / Gear:** \n> - **Skills / Perks:** "
        : "> [!example]- Builds & Loadouts\n> - **Build:** \n> - **Weapons / Gear:** \n> - **Skills / Perks:** ";
    }
    if (!block) return;
    let content = await this.app.vault.read(game.file);
    content = `${content.trimEnd()}\n\n${block}\n`;
    await this.app.vault.modify(game.file, content);
  }

  async logPlaySession(game, addHours, comment) {
    const today = getTodayISO();
    await this.app.fileManager.processFrontMatter(game.file, (fm) => {
      const key = ("speltid" in fm && !("playtime" in fm)) ? "speltid" : "playtime";
      const current = parseSafeNumber(fm[key]);
      fm[key] = Math.round((current + addHours) * 100) / 100;
    });

    const entry = `- **${today}** (${addHours}h)${comment ? `: ${comment}` : ""}`;
    let content = await this.app.vault.read(game.file);
    if (/^##\s+.*(Play Log|Logg)/mi.test(content)) {
      content = content.replace(/(^##\s+.*(?:Play Log|Logg)[^\n]*\n)/mi, `$1${entry}\n`);
    } else {
      content = `${content.trimEnd()}\n\n## Play Log\n${entry}\n`;
    }
    await this.app.vault.modify(game.file, content);

    if (this.plugin.settings.mirrorDailyNote) {
      await this.mirrorToDailyNote(game.title, addHours, comment, today);
    }
  }

  async mirrorToDailyNote(gameTitle, addHours, comment, today) {
    const folder = normalizePath(this.plugin.settings.dailyNotesFolder || "Daily Notes");
    const files = getFolderMarkdownFiles(this.app, folder);
    let target = files.find((f) => f.basename === today);
    if (!target) {
      await ensureFolder(this.app, folder);
      target = await this.app.vault.create(normalizePath(`${folder}/${today}.md`), `# ${today}\n`);
    }
    const heading = this.plugin.settings.dailyNoteHeading || "## Gaming";
    const line = `- Played [[${gameTitle}]] (${addHours}h)${comment ? ` - ${comment}` : ""}`;
    let text = await this.app.vault.read(target);
    if (text.includes(heading)) {
      text = text.replace(heading, `${heading}\n${line}`);
    } else {
      text = `${text.trimEnd()}\n\n${heading}\n${line}\n`;
    }
    await this.app.vault.modify(target, text);
  }

  renderFindTab(root) {
    const currentStore = STORES.find((s) => s.id === this.activeStore) || STORES[0];

    // Store selector pills
    const storeBar = root.createDiv({ cls: "gd-store-bar" });
    for (const st of STORES) {
      const btn = storeBar.createEl("button", {
        cls: this.activeStore === st.id ? "gd-pill is-active" : "gd-pill",
        text: st.label
      });
      btn.addEventListener("click", () => {
        this.activeStore = st.id;
        this.storeResults = [];
        this.render();
      });
    }

    const bar = root.createDiv({ cls: "gd-find-bar" });
    const inp = bar.createEl("input", {
      cls: "gd-find-input",
      type: "search",
      placeholder: `${this.t("searchBtn")} ${currentStore.label}...`,
      value: this.storeQuery
    });

    const searchBtn = bar.createEl("button", { cls: "mod-cta", text: `${this.t("searchBtn")} ${currentStore.label}` });
    const manualBtn = bar.createEl("button", { text: this.t("addManually") });

    manualBtn.addEventListener("click", () => {
      new GamePreviewModal(this.app, this.plugin, {
        title: inp.value.trim(),
        platform: currentStore.platform
      }, () => {
        this.activeTab = "library";
        this.render();
      }).open();
    });

    const runSearch = async () => {
      if (!this.plugin.settings.onlineSearch) {
        new Notice(this.t("onlineDisabled"));
        return;
      }
      const q = inp.value.trim();
      if (!q) return;
      this.storeQuery = q;
      this.isSearching = true;
      this.render();
      try {
        this.storeResults = await searchStore(this.activeStore, q);
      } catch (e) {
        console.error("GameDeck store search failed:", e);
        this.storeResults = [];
      } finally {
        this.isSearching = false;
        this.render();
      }
    };

    searchBtn.addEventListener("click", runSearch);
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") runSearch(); });

    // Quick direct web-store link
    if (this.storeQuery) {
      const hint = root.createDiv({ cls: "gd-find-hint" });
      hint.createEl("a", {
        cls: "gd-nerd-chip",
        text: `${this.t("openWebStore")} (${currentStore.label}) \u2197`,
        attr: { href: currentStore.webUrl(this.storeQuery), target: "_blank", rel: "noopener" }
      });
    }

    const main = root.createDiv({ cls: "gd-main" });
    if (!this.plugin.settings.onlineSearch) {
      main.createDiv({ cls: "gd-empty", text: this.t("onlineDisabled") });
      return;
    }
    if (this.isSearching) {
      main.createDiv({ cls: "gd-empty", text: "..." });
      return;
    }
    if (this.storeResults.length === 0) {
      if (this.storeQuery) main.createDiv({ cls: "gd-empty", text: this.t("noResults") });
      return;
    }

    const resGrid = main.createDiv({ cls: "gd-results" });
    for (const item of this.storeResults) {
      const card = resGrid.createDiv({ cls: "gd-result-card" });
      const topPart = card.createDiv();
      if (item.thumbUrl) {
        const img = topPart.createEl("img", { cls: "gd-result-img", attr: { src: item.thumbUrl, alt: item.title } });
        img.addEventListener("error", () => img.remove());
      }
      topPart.createEl("strong", { text: item.title });
      const subBits = [item.platform, item.year, item.developer].filter(Boolean);
      if (subBits.length) {
        topPart.createDiv({ cls: "gd-result-meta", text: subBits.join(" \u00b7 ") });
      }

      const act = card.createDiv({ cls: "gd-result-actions" });
      const btn = act.createEl("button", { cls: "mod-cta", text: this.t("previewAdd") });
      if (item.storeUrl) {
        act.createEl("a", {
          cls: "gd-nerd-chip",
          text: `${item.storeLabel} \u2197`,
          attr: { href: item.storeUrl, target: "_blank", rel: "noopener" }
        });
      }

      btn.addEventListener("click", async () => {
        let dev = item.developer || "";
        let genre = item.genre || "";
        let year = item.year || "";
        if (this.activeStore === "steam" && item.steamAppId) {
          try {
            const det = await requestUrl({ url: `https://store.steampowered.com/api/appdetails?appids=${item.steamAppId}` });
            const dj = det.json || JSON.parse(det.text);
            const info = dj && dj[String(item.steamAppId)] && dj[String(item.steamAppId)].data;
            if (info) {
              dev = (info.developers || []).join(", ");
              genre = (info.genres || []).map((g) => g.description).slice(0, 3).join(", ");
              const yrMatch = String(info.release_date && info.release_date.date || "").match(/\d{4}/);
              if (yrMatch) year = yrMatch[0];
            }
          } catch (e) {
            console.warn("Steam details fetch skipped:", e);
          }
        }
        new GamePreviewModal(this.app, this.plugin, {
          title: item.title,
          platform: item.platform,
          developer: dev,
          genre,
          year,
          storeUrl: item.storeUrl,
          coverUrl: item.coverUrl,
          fallbackCoverUrl: item.fallbackCoverUrl,
          steamAppId: item.steamAppId
        }, () => {
          this.activeTab = "library";
          this.render();
        }).open();
      });
    }
  }
}

class GameDeckSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  t(key) {
    const lang = this.plugin.settings.language || "en";
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName(this.t("settingsTitle")).setHeading();

    new Setting(containerEl)
      .setName(this.t("langLabel"))
      .addDropdown((dd) => dd
        .addOption("en", "English")
        .addOption("sv", "Svenska")
        .setValue(this.plugin.settings.language)
        .onChange(async (v) => {
          this.plugin.settings.language = v;
          await this.plugin.saveSettings();
          this.display();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(this.t("gamesFolderLabel"))
      .addText((txt) => txt
        .setPlaceholder("Games")
        .setValue(this.plugin.settings.gamesFolder)
        .onChange(async (v) => {
          this.plugin.settings.gamesFolder = v.trim() || "Games";
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(this.t("coversFolderLabel"))
      .addText((txt) => txt
        .setPlaceholder("Attachments/GameCovers")
        .setValue(this.plugin.settings.coversFolder)
        .onChange(async (v) => {
          this.plugin.settings.coversFolder = v.trim() || "Attachments/GameCovers";
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(this.t("onlineSearchLabel"))
      .addToggle((tg) => tg
        .setValue(this.plugin.settings.onlineSearch)
        .onChange(async (v) => {
          this.plugin.settings.onlineSearch = v;
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(this.t("openImmLabel"))
      .addToggle((tg) => tg
        .setValue(this.plugin.settings.openNoteImmediately)
        .onChange(async (v) => {
          this.plugin.settings.openNoteImmediately = v;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(this.t("goalLabel"))
      .addText((txt) => txt
        .setValue(String(this.plugin.settings.yearlyGoal))
        .onChange(async (v) => {
          this.plugin.settings.yearlyGoal = Math.max(1, Number(v) || 12);
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        }));

    new Setting(containerEl)
      .setName(this.t("schemaLabel"))
      .addDropdown((dd) => dd
        .addOption("en", "English (type, rating, playtime, store_url)")
        .addOption("sv", "Svenska (typ, betyg, speltid, lank)")
        .setValue(this.plugin.settings.yamlSchema)
        .onChange(async (v) => {
          this.plugin.settings.yamlSchema = v;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(this.t("mirrorLabel"))
      .addToggle((tg) => tg
        .setValue(this.plugin.settings.mirrorDailyNote)
        .onChange(async (v) => {
          this.plugin.settings.mirrorDailyNote = v;
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(this.t("dailyFolderLabel"))
      .addText((txt) => txt
        .setPlaceholder("Daily Notes")
        .setValue(this.plugin.settings.dailyNotesFolder)
        .onChange(async (v) => {
          this.plugin.settings.dailyNotesFolder = v.trim() || "Daily Notes";
          await this.plugin.saveSettings();
        }));

    new Setting(containerEl)
      .setName(this.t("dailyHeadingLabel"))
      .addText((txt) => txt
        .setPlaceholder("## Gaming")
        .setValue(this.plugin.settings.dailyNoteHeading)
        .onChange(async (v) => {
          this.plugin.settings.dailyNoteHeading = v.trim() || "## Gaming";
          await this.plugin.saveSettings();
        }));

    const addVisToggle = (labelKey, prop, rerenderSettings = false) => {
      new Setting(containerEl)
        .setName(this.t(labelKey))
        .addToggle((tg) => tg
          .setValue(Boolean(this.plugin.settings[prop]))
          .onChange(async (v) => {
            this.plugin.settings[prop] = v;
            await this.plugin.saveSettings();
            if (rerenderSettings) this.display();
            this.plugin.refreshViews();
          }));
    };

    new Setting(containerEl).setName(this.t("panelVisHeading")).setHeading();
    addVisToggle("showStoreUrlLabel", "showStoreUrlField");
    addVisToggle("showQuickGoalsLabel", "showQuickGoals");
    addVisToggle("showCompanionLabel", "showCompanionTemplates");

    new Setting(containerEl).setName(this.t("quickLinksHeading")).setHeading();
    addVisToggle("showQuickLinksLabel", "showQuickLinks", true);
    if (this.plugin.settings.showQuickLinks) {
      addVisToggle("showLinkStoreLabel", "showLinkStore");
      addVisToggle("showLinkTwitchLabel", "showLinkTwitch");
      addVisToggle("showLinkSteamDBLabel", "showLinkSteamDB");
      addVisToggle("showLinkProtonDBLabel", "showLinkProtonDB");
      addVisToggle("showLinkHLTBLabel", "showLinkHLTB");
      addVisToggle("showLinkWikiLabel", "showLinkWiki");
    }

    new Setting(containerEl).setName(this.t("steamSyncHeading")).setHeading();
    new Setting(containerEl)
      .setName(this.t("steamApiKeyLabel"))
      .setDesc(this.t("steamApiKeyDesc"))
      .addText((txt) => {
        txt.inputEl.type = "password";
        txt.setPlaceholder("XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX")
          .setValue(this.plugin.settings.steamApiKey || "")
          .onChange(async (v) => {
            this.plugin.settings.steamApiKey = v.trim();
            await this.plugin.saveSettings();
            this.plugin.refreshViews();
          });
      });

    new Setting(containerEl)
      .setName(this.t("steamId64Label"))
      .setDesc(this.t("steamId64Desc"))
      .addText((txt) => txt
        .setPlaceholder("76561198000000000")
        .setValue(this.plugin.settings.steamId64 || "")
        .onChange(async (v) => {
          this.plugin.settings.steamId64 = v.trim();
          await this.plugin.saveSettings();
          this.plugin.refreshViews();
        }));
  }
}

module.exports = class GameDeckPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this.registerView(VIEW_TYPE_GAMEDECK, (leaf) => new GameDeckView(leaf, this));
    this.addRibbonIcon("gamepad-2", "Open GameDeck", () => this.activateView());
    this.addCommand({ id: "open-view", name: "Open GameDeck", callback: () => this.activateView() });
    this.addSettingTab(new GameDeckSettingTab(this.app, this));
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GAMEDECK)) {
      if (leaf.view instanceof GameDeckView) leaf.view.render();
    }
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_GAMEDECK)[0];
    if (!leaf) {
      leaf = workspace.getLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE_GAMEDECK, active: true });
    }
    workspace.revealLeaf(leaf);
  }
};
