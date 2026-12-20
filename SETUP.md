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
| GitHub: REST API | The editors read config files from the public repo and need no token. If GitHub's read limit is reached, a PAT bar opens and the token typed there is used for reading (kept in the browser, never in the repo; the Forget token button removes it). Writing to the repo from the editors is switched off |
| Cloudflare R2, at `games.3c-public-library.org` | Game images, audio and video. Bucket name: not checked |
| jsDelivr | Serves the `supabase-js` library to the sign-in and admin pages |
| Google Fonts | No page loads it any more. The `@import` for Orbitron and Inter is still on line 3 of the root `style.css`, which no page links after this push (see the open points). The game, sign-in and admin fonts are self-hosted |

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
- Guarded pages: `admin-hub.html`, `games/aurion/admin/index.html`, `games/maverick-surfboard/admin/index.html`, `games/setting-the-stage/index.html`. The last one is the page to copy for a new game: its `../../../` paths are correct once copied to `games/<new-game>/admin/`, so at its own place it stays hidden. Each loads the `supabase-js` script and `auth-guard.js` first in `<head>` and hides itself until the check passes.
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
| Any editor opened with no token | Series list and the first theme load from the public repo; no PAT bar |
| GitHub says the read limit is used up | A long glass PAT bar opens; Enter keeps the token and repeats the read, Esc or a click outside closes it and the page says why it stopped; a token GitHub refuses is not kept |
| Edit, press Save working copy, switch theme and back | The edit is still there, the theme is marked as a working copy |
| Switch theme or series with unsaved edits | The editor asks first |
| Add scene (Aurion) | Lands just before the Send-off page and carries the landing page's button (text left empty) |
| Add scene (Maverick) | Carries the background and duck image of the scene before it; situation and choices empty |
| New theme | Aurion keeps the four fixed pages and the default credits; Maverick keeps the main settings with no scenes |
| Export JSON | File named after the theme, scene ids 1 to N in file order |
| New series folder `games/aurion/<name>/config` in the repo | Appears in the Game folder list with no code change |

Sign-in tested live by Chef on 20.12.2026. The editor checks above (all three editor pages, the PAT bar, and a copy of the template page) were run on 20.12.2026 against a stand-in for GitHub's API; the real GitHub API and Chef's live test of the editors: **not yet done**.

## 9. Open points

- Saving straight to the repo from the editors is switched off (the sign-in gives the page no write access, and the old token did not allow it). Themes are kept as a working copy in the browser and exported as a file. Replacing this with a proper login is a later stage.
- Each editor opens the theme named by `defaultTheme` in its `admin.js` if it exists, otherwise the first theme in the list (`goals.01` for Aurion, because there is no theme called `aurion`). Export always names the file after the theme selected at that moment.
- The editors read the public repo with no token. GitHub allows about 60 such reads an hour per connection; if that is reached the PAT bar opens. The token key is `gameAdminPAT`, the same for every editor (the Maverick editor used to have its own key; a token saved under that old key is no longer read).
- The root `style.css` is linked by no page after this push. It still holds the Google Fonts `@import` for Orbitron and Inter, and can be removed on Chef's word. Maverick's game and editor form keep their own config shape (no fixed pages, no buttons); Chef plans to bring Maverick's system in line with Aurion's later.
- `games/setting-the-stage/` now carries Aurion's current form (its old form was an older, simpler copy), so a new game starts with the same fields as Aurion. Mechanic fields for the six mini-games in `games/` are included.
- Maverick's CSS names Montserrat but nothing loads it, so it shows in Arial.
- The six mini-games in `games/` are not linked from any page; they are kept as starting points for new mechanics. The file `games/aurion/_template/,gitkeep` has a comma in its name. `docs/COMPONENT_MAP.md` has not been written.

## 10. Change log

| Date | Change | By |
|---|---|---|
| 20.12.2026 | One shared admin app. New `admin/admin-core.js` and `admin/admin-core.css` carry everything the editors have in common: reads the public repo with no token, a PAT bar that opens only when GitHub asks for a token, series and game lists found from the repo, working copies and the unsaved-edits warning, Export with scene ids renumbered, the repo or Cloudflare hint under each image box, and the landing page look. Aurion, Maverick and `games/setting-the-stage/` keep only their own form code and a short start block. Aurion: new scenes land before the Send-off page and carry the landing page's button; goals.01's `send-off page` recognised as a fixed page. Maverick: Save working copy, Save a copy as and Export like Aurion (the old Save to GitHub buttons are gone); a new scene copies the background and duck image of the scene before it. Removed the three per-game `admin.css` files and the empty placeholders `admin/.gitkeep`, `config/.gitkeep`, `static/.gitkeep` | Champ, on Chef's word |
| 20.12.2026 | Clean-up: removed `main.js`, `admin/editor.html`, `admin/editor.css`, `admin/editor.js`, `supabase.js` and the three root placeholders `lib/.gitkeep`, `public/.gitkeep`, `assets/.gitkeep`; `loader.js` no longer falls back to a `card-flip` config and shows "No game chosen" when `?configName=` is missing; README wording for the mini-games | Champ, on Chef's word |
| 20.12.2026 | Removed the original card-flip skeleton and the old welcome page: `landing.html`, `config/card-flip.json`, `games/card-flip.js` (`static/7.png` removed by Chef) | Champ, on Chef's word |
| 20.12.2026 | Patrick Hand self-hosted: the Google Fonts load removed from `aurion-goal02.js` to `aurion-goal05.js` (three lines each; the font now comes from `fonts.css`) | Champ, on Chef's word |
| 20.12.2026 | Stage one: owner sign-in (`login.html`, `auth-guard.js`) and guard on the admin hub and three admin pages; new front door `index.html` (the old flip-card page is replaced); self-hosted fonts (`fonts.css`, `fonts/`) and the font link swapped in the three Aurion `game.html` pages; admin hub restyled; README.md rewritten to the template; SETUP.md added | Champ, on Chef's word |
