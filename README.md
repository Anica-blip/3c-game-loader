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

It began as a card-flip framework. That card game became its own app, [3c-card-games](https://github.com/Anica-blip/3c-card-games), and the loader grew into a home for game **series**. At the moment it holds the challenge series for Aurion and Maverick.

**Inside the loader:**
- 🌟 **Aurion challenges** — Aurion-narrated learning challenges with no score, built from a set of mechanics: door, word picker, sorting, spin wheel and reveal cards. Each series has its own folder under `games/aurion/`, so one series never shares or mixes code with another.
- 🏄 **Maverick Surfboard** — a separate challenge built on scored decisions, in `games/maverick-surfboard/`.
- 🧩 **Series template** — a proven starting folder for a new Aurion series, in `games/aurion/_template/` (see its own [README](games/aurion/_template/README.md)).
- 🃏 **Earlier mini-games** — the loader's first modules: card flip, bingo grid, category cards, quadrant reveal, spin wheel, tower of cups and vault door.
- 🛠️ **Admin editors** — an admin hub and an editor for each series, for building and editing a game's config without touching code.

### Folder structure

| Folder | What is in it |
|---|---|
| `games/aurion/` | The Aurion series, each in its own folder, with the shared default artwork, the admin editor and the `_template` |
| `games/maverick-surfboard/` | The Maverick Surfboard challenge, with its own admin editor |
| `games/setting-the-stage/` | A neutral master copy of the admin editor, used to start an editor for a new character |
| `games/` (loose files) | The earlier mini-games |
| `config/` | The original card-flip config |
| `admin/` and `admin-hub.html` | The original editor and the hub that links to the admin editors |
| `shared/` and `static/` | Logo, favicon, diamond image and general artwork |

---

## ⚙️ How It Is Built

| Part | What it is |
|---|---|
| Front end | Plain HTML, CSS and JavaScript — no framework. Fonts: Luckiest Guy and Poppins, from Google Fonts |
| Game content | One JSON config file per game, loaded by `loader.js` |
| Media | Images, audio and video served from the Cloudflare R2 bucket at `games.3c-public-library.org` |
| Hosting | GitHub Pages, at `anica-blip.github.io/3c-game-loader` |
| Database | None. `supabase.js` is an empty placeholder for later |
| Workers | None |
| Admin access | A GitHub personal access token (see below) |

---

## 🔐 Security and Privacy

- Players do not sign in. The games have no accounts and no database.
- The admin editors need a GitHub personal access token to open. The token is pasted once, kept only in the owner's browser, and used to read and update the game's config files in this repository through GitHub. Without the owner's token, nothing in the repository can be changed.
- A game's config can also be exported from the editor as a JSON file.
- No tokens or keys are stored in this repository.

---

## 📖 Documentation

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
