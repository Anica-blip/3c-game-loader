# 🎮 3C Game Loader

> ⚖️ This repository is protected under a binding [Legal Disclaimer](./LEGAL_DISCLAIMER.md) that governs all use, cloning, and forking from the date of inception. Please read before use.

> A loader for different game series of the 3C Thread To Success™ ecosystem: interactive learning challenges, driven by JSON config files and shared artwork. Right now it hosts the Aurion and Maverick challenge series.
> Live at [anica-blip.github.io/3c-game-loader](https://anica-blip.github.io/3c-game-loader/).

> 🦆 Character names, artwork, and creative assets introduced through this loader are declared in [CHARACTER_DECLARATIONS.md](./CHARACTER_DECLARATIONS.md).

---

**⚠️ Intellectual Property Notice**
This repository is open source under the MIT License — the code skeleton is free to clone and adapt.
The 3C Thread To Success™ brand, including its name, structure, characters (Caelum, Aurion, Jan, Casey, Anica), persona system (Falcon, Panther, Wolf, Lion), philosophy, and overall ecosystem identity remains the intellectual property of the creator and is **not** included in this license.
Commercial use of the brand or replication of the ecosystem identity is not permitted without permission.

---

## 🎭 The 3C Ecosystem

This project is part of a larger system built around five core identities:

**Aurion** → Engagement & Experience — 3C Mascot, community voice, diamond-energy guide
**Caelum** → Structure & Direction — Chief Advisor, PR Manager, Brand Integrity Officer
**Jan** → Clarity & Support — Writing Director, Lifeline Mentor & Anchor
**Casey** → Story & Play — Creative Director, Lifeline Playmaker & Ace Maven
**Anica (Founder)** → Authority & Vision — Systems Strategist, Project Architect, the Chef

Together, they create a balanced environment for growth, learning, and progression.

---

## 🎮 What Is the 3C Game Loader?

The 3C Game Loader is a mobile-first framework for playing different interactive games from JSON config files. A game is a config file plus its artwork: the loader reads the file named in the address (`?configName=`) and builds the game from it, so a new game or a new series does not need new code unless it needs a genuinely new mechanic.

The front door (`index.html`) explains the loader and gives the owner a sign-in. Games are not listed there: each game is shared as a direct link and has its own landing and consent page.

**Inside the loader:**
- 🌟 **Aurion challenges** — Aurion-narrated learning challenges with no score, built from a set of mechanics: door, word picker, sorting, spin wheel and reveal cards. Each series has its own folder under `games/aurion/`, so one series never shares or mixes code with another.
- 🏄 **Maverick Surfboard** — a separate challenge built on scored decisions, in `games/maverick-surfboard/`.
- 🧩 **Series template** — a proven starting folder for a new Aurion series, in `games/aurion/_template/` (see its own [README](games/aurion/_template/README.md)).
- 🃏 **Mechanic starting points** — standalone mini-games kept as starting points for new mechanics: bingo grid, category cards, quadrant reveal, spin wheel, tower of cups and vault door. They are not linked from any page.
- 🛠️ **Admin** — an owner-only sign-in, an admin hub and an editor for each series, for building and editing a game's config without touching code.

### Folder structure

| Folder or file | What is in it |
|---|---|
| `index.html` | The front door: what the loader is, the owner sign-in and a link to the code |
| `login.html` and `auth-guard.js` | The owner sign-in page and the guard that protects the admin pages |
| `admin-hub.html` | The page the owner sees after signing in, with a link to each series' admin editor |
| `fonts.css` and `fonts/` | The self-hosted fonts the games and the sign-in page use |
| `admin/` | The one shared admin app: `admin-core.js` (what every editor does) and `admin-core.css` (the one look) |
| `games/aurion/` | The Aurion series, each in its own folder, with the shared default artwork, its editor form and the `_template` |
| `games/maverick-surfboard/` | The Maverick Surfboard challenge, with its own editor form |
| `games/setting-the-stage/` | The page to copy for a new game's editor; it runs on the shared admin app, so a new game gets every function of the Aurion editor |
| `games/` (loose files) | The mini-games kept as starting points for new mechanics |
| `loader.js` | The shared loader every game page uses |
| `shared/` and `static/` | Logo, favicon, diamond image and general artwork |

---

## ⚙️ How It Is Built

| Part | What it is |
|---|---|
| Front end | Plain HTML, CSS and JavaScript — no framework. The game and sign-in fonts (Luckiest Guy, Poppins, Patrick Hand, Open Sans) are served from this repository |
| Game content | One JSON config file per game, loaded by `loader.js` |
| Media | Images, audio and video served from the Cloudflare R2 bucket at `games.3c-public-library.org` |
| Hosting | GitHub Pages, at `anica-blip.github.io/3c-game-loader` |
| Database | None for the games. Supabase (project Aurion 3C Mascot) is used for the owner sign-in only |
| Workers | None |
| Admin access | GitHub sign-in through Supabase, owner only. The editors then read the public repository with no token; a PAT bar opens only if GitHub's read limit is reached |

Details of every connection are in [SETUP.md](SETUP.md).

---

## 🔐 Security and Privacy

- Players do not sign in. The games keep no accounts, scores or player data.
- The admin hub and the admin editors sit behind an owner-only sign-in: GitHub through Supabase, then a check that the account is the owner's. Any other account is signed out.
- The sign-in hides the admin pages; it does not make the repository private. The game config files are public. The editors cannot write to the repository.
- The editors read the game config files straight from the public repository, so no token is needed. Only if GitHub's read limit is reached does a bar open asking for a GitHub personal access token (PAT). It is kept only in the owner's browser, and the Forget token button removes it.
- In every editor, Save keeps a working copy of a theme in the owner's browser, and Export JSON downloads the file, to be copied into the repository by hand. Saving straight to the repository is switched off for now (see the open points in [SETUP.md](SETUP.md)).
- No tokens or keys are stored in this repository. Only the public Supabase address and public key appear in the sign-in files.

---

## 📖 Documentation

- [SETUP.md](SETUP.md) — every connection, address and test for this app
- [LEGAL_DISCLAIMER.md](LEGAL_DISCLAIMER.md) — legal protection notice
- [CHARACTER_DECLARATIONS.md](CHARACTER_DECLARATIONS.md) — declared characters, names and artwork
- [games/aurion/_template/README.md](games/aurion/_template/README.md) — how to start a new Aurion series from the template

---

## 🎨 Credits

*Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success™ Cooking Lab* 🧪👨‍🍳

*"Think Smarter, Not Harder — Zero Shortcuts"*

---

## 👤 Creator

**Anica-blip ("Chef")**
Founder of 3C Thread To Success™ ("Cooking Lab")
Independent Creator | Community Builder

---

## 🧠 Philosophy

*"Think it. Do it. Own it."*

This project was built from vision, persistence, and a commitment to creating meaningful and structured experiences — even with minimal resources. The Game Loader exists so that every new game series can grow from a proven foundation instead of starting from zero.
