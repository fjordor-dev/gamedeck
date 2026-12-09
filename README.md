# GameDeck

A local-first game library and play journal for Obsidian. Search games across Steam, PlayStation, Nintendo, Xbox, Epic Games, and GOG, log play sessions, track completion goals, and keep ordinary Markdown notes.

## Features

- **Visual Game Library:** Browse your collection in a 2:3 cover grid or compact list view with filtering by status, platform, and search, plus an annual completion goal and total playtime tracker.
- **Multi-Store Search (No API Key Required):** Search Steam, PlayStation, Nintendo, Xbox, Epic Games, and GOG directly from the **Find Game** tab, or add titles manually for 100% offline use.
- **Preview Before Create:** Customize title, filename, platform, status, rating, playtime, store link, and YAML frontmatter before creating the note.
- **Lightweight Local Covers (Max 50 KB):** Automatically downloads and compresses cover art to <= 50 KB JPEG using built-in HTML5 Canvas compression, with one-click **Fetch missing covers** and manual cover upload.
- **Play Session Logging & Daily Notes:** Log hours and session notes directly in the detail pane, automatically updating playtime and optionally mirroring entries to your Daily Note.
- **Optional Companion Tools & Quick Links:** Configurable quick links (Store, Twitch, SteamDB, ProtonDB, HowLongToBeat, Wiki), inline Quick Goals checklist, and collapsed Obsidian callout templates for deep game notes.
- **Optional Steam Playtime Sync:** Connect your SteamID64 and free Steam Web API key in Settings to sync playtime across your Steam library in one click.
- **Desktop & Mobile Ready:** Collapsible menu toggle, full-screen mobile detail view, and English / Swedish interface switcher.

## Screenshots

### Library
![GameDeck Library](assets/library.png)

### Detail Panel
![GameDeck Detail Panel](assets/detail.png)

### Find Game (Multi-Store Search)
![GameDeck Find Game](assets/find-game.png)

### Preview & Create Game Note
![GameDeck Preview](assets/preview.png)

## Network & Privacy

GameDeck works 100% offline when **Online search** is disabled in Settings. No telemetry or analytics are collected. Optional network requests are only made when you actively search, fetch covers, or sync Steam playtime:

| Service | Purpose | API Key |
| :--- | :--- | :--- |
| Steam Store API | Game search, metadata & cover art | None |
| Nintendo / Xbox / GOG / CheapShark / Wikipedia | Multi-store game search | None |
| Steam Web API (`GetOwnedGames`) | Optional playtime sync | User-provided (optional) |

## Installation

### From Obsidian Community Plugins
1. Open **Settings → Community plugins** in Obsidian.
2. Click **Browse** and search for **GameDeck**.
3. Click **Install**, then **Enable**.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/fjordor-dev/gamedeck/releases).
2. Copy them into `<your-vault>/.obsidian/plugins/gamedeck/`.
3. Reload Obsidian and enable **GameDeck** under **Settings → Community plugins**.

---

## Part of the Deck Suite

A collection of local-first visual library and workflow plugins for Obsidian — vibe-coded with AI assistance.

- **[ReadDeck](https://github.com/fjordor-dev/readdeck)** — Visual book library & built-in EPUB reader
- **[WatchDeck](https://github.com/fjordor-dev/watchdeck)** — Visual movie & TV series library
- **[SpinDeck](https://github.com/fjordor-dev/spindeck)** — Visual music library & listening log
- **[RecipeDeck](https://github.com/fjordor-dev/recipedeck)** — Visual recipe library & kitchen companion
- **[PlantDeck](https://github.com/fjordor-dev/plantdeck)** — Visual indoor plant library & care tracker
- **[GameDeck](https://github.com/fjordor-dev/gamedeck)** — Visual video game library & play log
- **[CollectDeck](https://github.com/fjordor-dev/collectdeck)** — Local-first collection catalog & custom database
- **[HealthDeck](https://github.com/fjordor-dev/healthdeck)** — Local-first personal health journal & medical log
- **[ConfigDeck](https://github.com/fjordor-dev/configdeck)** — Plugin notes, profiles, secret scrubber, diffs & portable vault snapshots
