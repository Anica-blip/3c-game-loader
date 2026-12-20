# SETUP — 3C Game Loader

Every outside connection of this app in one place. Names only: no key, token or password is written here. Last updated 20.12.2026.

## 1. What it is

`3c-game-loader` is the loader for the 3C interactive challenge games (the Aurion and Maverick series). A game is a JSON config file plus its artwork, read by `loader.js` from the address (`?configName=`). Players do not sign in. The admin pages are for the owner only.

## 2. Addresses

| What | Address |
|---|---|
| Live site | `https://anica-blip.github.io/3c-game-loader/` |
| Front door | `https://anica-blip.github.io/3c-game-loader/` (`index.html`) |
| Owner sign-in | `https://anica-blip.github.io/3c-game-loader/login.html` |
| Admin hub | `https://anica-blip.github.io/3c-game-loader/admin-hub.html` |
| Aurion admin | `.../games/aurion/admin/index.html` |
| Maverick admin | `.../games/maverick-surfboard/admin/index.html` |
| Aurion game pages | `.../games/aurion/game.html?configName=<name>` (Goals) and `.../games/aurion/core/game.html?configName=<name>` (Core Values) |
| Maverick start page | `.../games/maverick-surfboard/landing.html` |
| Media | `games.3c-public-library.org` |
| Worker addresses | None |

## 3. External services

| Service | What for |
|---|---|
| Supabase, project **Aurion 3C Mascot** (reference `cgxjqsbrditbteqhdyus`) | The owner sign-in only. No scores or game data are stored |
| GitHub: Pages | Hosts the site from this repository |
| GitHub: OAuth app **Anica-blip Tools Auth** | The "GitHub Access Connection" button, through Supabase |
| GitHub: REST API | The admin editors read and write config files with the owner's personal access token (kept in the browser, never in the repo) |
| Cloudflare R2, at `games.3c-public-library.org` | Game images, audio and video. Bucket name: not checked |
| jsDelivr | Serves the `supabase-js` library to the sign-in and admin pages |
| Google Fonts | Still used only for Orbitron and Inter, loaded by the `@import` on line 3 of the root `style.css`. After this push only the three admin editor pages use that file. The game and sign-in fonts are self-hosted |

## 4. Supabase

- Tables this app touches: none.
- Function used: `is_owner()` in the `public` schema. It returns true or false and has a fixed search path. Checked to exist on 20.12.2026; its body was not read.
- Keys in this repo: only the project address and the public anon key, in `login.html` and `auth-guard.js`.

## 5. Workers

None.

## 6. Login

- Supabase project: Aurion 3C Mascot, provider GitHub.
- Session name (`storageKey`): `sb-game-loader-login`.
- Redirect URL added in Supabase (20.12.2026): `https://anica-blip.github.io/3c-game-loader/**`.
- Owner check: `auth-guard.js` calls `is_owner()` after sign-in; any other account is signed out of this app. If the session or the check cannot be read, the page stays hidden.
- After sign-in the owner goes back to the page they came from, or to `admin-hub.html`. Only addresses on this site are accepted (`next` check).
- Guarded pages: `admin-hub.html`, `games/aurion/admin/index.html`, `games/maverick-surfboard/admin/index.html`, `games/setting-the-stage/index.html`. Each loads the `supabase-js` script and `auth-guard.js` first in `<head>` and hides itself until the check passes.
- Sign out: the Sign out button on each guarded page.

## 7. Deploy

1. Commit the changed files to `main`. GitHub Pages publishes the site. (Pages source setting: not checked.)
2. Check that the commit lists every file and the right folder path, because an upload to the wrong folder or a skipped file has happened before.
3. Live check after a deploy: open the login page and see the sign-in card; open `admin-hub.html` while signed out and be sent to the login page.
4. When `style.css` of an Aurion game page changes, bump the `?v=` on its `<link>` by hand. `loader.js` already refreshes the config and the game script.

## 8. Tests

The Worker checks of the Standard do not apply: there is no Worker. The sign-in checks are:

| Check | Expected |
|---|---|
| Open an admin page while signed out | Sent to the login page |
| Sign in with a GitHub account that is not the owner's | Signed out, message "not the owner" |
| Sign in as the owner | Lands on the admin hub, or the page asked for |
| Sign out | Back at the login page with a "signed out" message |
| Guard file or `supabase-js` fails to load | The admin page stays hidden |
| Player pages (`game.html`, `landing.html`, `consent.html`) | Open without any sign-in |

Tested on 20.12.2026 with a stand-in for Supabase. The real sign-in and sign-out, and Chef's live test: **not yet done** (waiting for the push).

## 9. Open points

- Editor Save does not work for Chef. Cause not confirmed; the editor connects with a read-only call, so a token without write access to the repository contents would connect and then fail on Save. The exact error text from the Save status line is needed.
- The editors open the first theme in the list (`goals.01`) because the default name `aurion` does not exist. Why an export carries that first game is not yet known.
- The editors still ask for the GitHub token after the owner sign-in. Replacing it is a later stage.
- Admin editors still use the old styling. Their Orbitron and Inter come from Google Fonts through the `@import` in the root `style.css`; it is left in place on purpose, so the editors keep their look until they are restyled. When they are, move them to the self-hosted fonts and remove that `@import` (and the three `style.css` links in the editors, if nothing else needs the file).
- Maverick's CSS names Montserrat but nothing loads it, so it shows in Arial.
- The six mini-games in `games/` are not linked from any page; they are kept as starting points for new mechanics. The folders `admin/`, `config/` and `static/` at the root hold only a `.gitkeep`. The file `games/aurion/_template/,gitkeep` has a comma in its name. `docs/COMPONENT_MAP.md` has not been written.

## 10. Change log

| Date | Change | By |
|---|---|---|
| 20.12.2026 | Clean-up: removed `main.js`, `admin/editor.html`, `admin/editor.css`, `admin/editor.js`, `supabase.js` and the three root placeholders `lib/.gitkeep`, `public/.gitkeep`, `assets/.gitkeep`; `loader.js` no longer falls back to a `card-flip` config and shows "No game chosen" when `?configName=` is missing; README wording for the mini-games | Champ, on Chef's word |
| 20.12.2026 | Removed the original card-flip skeleton and the old welcome page: `landing.html`, `config/card-flip.json`, `games/card-flip.js` (`static/7.png` removed by Chef) | Champ, on Chef's word |
| 20.12.2026 | Patrick Hand self-hosted: the Google Fonts load removed from `aurion-goal02.js` to `aurion-goal05.js` (three lines each; the font now comes from `fonts.css`) | Champ, on Chef's word |
| 20.12.2026 | Stage one: owner sign-in (`login.html`, `auth-guard.js`) and guard on the admin hub and three admin pages; new front door `index.html` (the old flip-card page is replaced); self-hosted fonts (`fonts.css`, `fonts/`) and the font link swapped in the three Aurion `game.html` pages; admin hub restyled; README.md rewritten to the template; SETUP.md added | Champ, on Chef's word |
