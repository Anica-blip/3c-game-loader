// Repo path: admin/admin-core.js
//
// THE ONE ADMIN APP. Every game editor (Aurion, Maverick, and any new game made
// from games/setting-the-stage/) loads this file first, then its own admin.js.
//
// This file owns everything that must behave the same in every editor:
//   - reading the public repo (no token needed), and the token pop-up bar that
//     appears only when GitHub asks for one
//   - finding the series folders and the games (themes) inside them
//   - working copies kept in this browser, the "unsaved edits" warning
//   - Save working copy, Save a copy as, Export JSON (scene ids renumbered 1..N)
//   - the "Repo path / Cloudflare address" hint under every image box
//   - the field builders and the one look (admin-core.css)
//
// A game's own admin.js keeps only what is specific to that game: its form
// (renderForm and the functions under it), its blank scene, and a short
// AdminCore.start({...}) block at the bottom.
//
// The game file may read and change these shared variables: state,
// currentTheme, currentConfigDir, activeSceneIndex. It must define a global
// function renderForm() that redraws the whole form.

const REPO_OWNER = 'Anica-blip';
const REPO_NAME = '3c-game-loader';
const TOKEN_KEY = 'gameAdminPAT';
const DRAFT_PREFIX = 'gameAdminDraft:';
const SERIES_CACHE_PREFIX = 'gameAdminSeries:';
const SERIES_SKIP = new Set(['admin', 'assets', 'config', 'games', 'css', 'fonts', 'js']);

const HEADER_FONTS = [
  { value: 'Luckiest Guy', label: 'Luckiest Guy (Aurion default)' },
  { value: 'Bangers', label: 'Bangers' },
  { value: 'Fredoka', label: 'Fredoka' },
  { value: 'Montserrat', label: 'Montserrat (Maverick)' }
];

const BODY_FONTS = [
  { value: 'Poppins', label: 'Poppins (Aurion default)' },
  { value: 'Nunito', label: 'Nunito' },
  { value: 'Quicksand', label: 'Quicksand' },
  { value: 'Montserrat', label: 'Montserrat (Maverick)' }
];

const BUTTON_TEXT_COLORS = [
  { value: '#ffffff', label: 'White' },
  { value: '#000000', label: 'Black' },
  { value: '#1a0f2e', label: 'Dark Purple' }
];

const POSITION_OPTIONS = [
  { value: 'center', label: 'Center' },
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' }
];

let ADMIN = null;          // the game's settings, given to AdminCore.start()
let GAME_FOLDERS = [];     // the series folders found in the repo
let currentConfigDir = '';
let state = null;
let currentSha = null;
let currentTheme = '';
let activeSceneIndex = 0;

const editorStatus = document.getElementById('editor-status');
const reloadBtn = document.getElementById('reload-btn');
const forgetBtn = document.getElementById('forget-token-btn');
const saveBtn = document.getElementById('save-btn');
const saveAsBtn = document.getElementById('save-as-btn');
const exportBtn = document.getElementById('export-btn');
const saveStatus = document.getElementById('save-status');
const globalRoot = document.getElementById('global-root');
const sceneTabs = document.getElementById('scene-tabs');
const activeLeft = document.getElementById('active-scene-left');
const activeRight = document.getElementById('active-scene-right');
const resultsRoot = document.getElementById('results-root');
const folderSelect = document.getElementById('folder-select');
const themeSelect = document.getElementById('theme-select');
const newThemeBtn = document.getElementById('new-theme-btn');

function b64DecodeUnicode(str) {
  return decodeURIComponent(
    atob(str.replace(/\n/g, '')).split('').map(c =>
      '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
    ).join('')
  );
}

function b64EncodeUnicode(str) {
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g,
      (match, p1) => String.fromCharCode('0x' + p1))
  );
}

function slugify(name) {
  return name.trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const cloneJson = obj => JSON.parse(JSON.stringify(obj));

// ---- GitHub token: optional, asked for only when GitHub needs it ----

function storedToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
}

function showForgetButton() {
  if (forgetBtn) forgetBtn.hidden = !storedToken();
}

function apiHeaders(useToken = true) {
  const headers = { 'Accept': 'application/vnd.github+json' };
  const pat = useToken ? storedToken() : null;
  if (pat) headers['Authorization'] = `Bearer ${pat}`;
  return headers;
}

// The pop-up: a small glass pill in the middle of the screen, just "PAT" and a short
// field. Enter checks the token with GitHub: "Accepted" and the bar closes, or
// "Wrong token" and the bar stays open for another try. Esc (or a click outside) closes.
let tokenAsk = null;
// Set when the bar was closed with Esc or a click outside (no token given), so the
// other reads that are still queued do not open it again straight away. Cleared by
// the next click or key press on the page.
let tokenDeclined = false;
function clearTokenDeclined() { tokenDeclined = false; }
document.addEventListener('pointerdown', clearTokenDeclined, true);
document.addEventListener('keydown', clearTokenDeclined, true);

// verify(token) checks the typed token against GitHub and returns { ok, note }.
// The bar stays open until the token is accepted, or Esc / a click outside closes it.
function askForToken(verify) {
  if (tokenAsk) return tokenAsk;
  tokenAsk = new Promise(resolve => {
    const layer = document.createElement('div');
    layer.className = 'pat-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'GitHub token');

    const bar = document.createElement('div');
    bar.className = 'pat-bar';
    const label = document.createElement('span');
    label.className = 'pat-label';
    label.textContent = 'PAT';
    const input = document.createElement('input');
    input.className = 'pat-field';
    input.type = 'password';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'GitHub personal access token');
    bar.append(label, input);

    const msg = document.createElement('div');
    msg.className = 'pat-msg';
    msg.setAttribute('role', 'status');
    layer.append(bar, msg);
    const say = (text, kind) => { msg.textContent = text; msg.className = 'pat-msg' + (kind ? ' ' + kind : ''); };

    const opener = document.activeElement;
    let busy = false;
    let finished = false;
    const finish = value => {
      if (finished) return;
      finished = true;
      document.removeEventListener('keydown', onKey, true);
      layer.remove();
      tokenAsk = null;
      tokenDeclined = !value;
      if (opener && opener.focus) { try { opener.focus(); } catch (e) { /* ignore */ } }
      resolve(value);
    };
    const onKey = async e => {
      if (finished) return;
      if (e.key === 'Escape') { e.preventDefault(); finish(null); return; }
      if (e.key !== 'Enter' || e.target !== input) return;
      e.preventDefault();
      const value = input.value.trim();
      if (!value || busy) return;
      busy = true;
      input.disabled = true;
      say('Checking\u2026', '');
      let result;
      try { result = await verify(value); } catch (err) { result = { ok: false, note: 'Could not reach GitHub. Try again.' }; }
      busy = false;
      if (finished) return;
      if (result.ok) {
        try { localStorage.setItem(TOKEN_KEY, value); } catch (err) { /* used for this visit only */ }
        showForgetButton();
        say('Accepted \u2713', 'ok');
        setTimeout(() => finish(value), 700);
      } else {
        input.disabled = false;
        input.value = '';
        say(result.note || 'Wrong token. Try again.', 'bad');
        input.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    layer.addEventListener('mousedown', e => { if (e.target === layer) finish(null); });

    document.body.appendChild(layer);
    input.focus();
  });
  return tokenAsk;
}

// ---- GitHub API ----

function rateLimited(res) {
  return (res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0';
}

function ghFetch(url, useToken) {
  return fetch(url, { headers: apiHeaders(useToken), cache: 'no-store' });
}

// Reading the public repo needs no token. A saved token that GitHub refuses (401)
// is ignored and the read is repeated without it. Only when GitHub says the read
// limit is used up does the PAT bar open, and the read is then repeated with the
// token that was typed.
async function ghGet(url) {
  let res = await ghFetch(url, true);
  if (res.status === 401 && storedToken()) res = await ghFetch(url, false);
  if (rateLimited(res) && !tokenDeclined) {
    if (editorStatus) editorStatus.textContent = 'GitHub needs a token to carry on. Type it in the PAT bar and press Enter (Esc closes the bar).';
    let checked = null;
    const token = await askForToken(async typed => {
      const r = await fetch(url, { headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${typed}` }, cache: 'no-store' });
      if (r.status === 401) return { ok: false, note: 'Wrong token. Try again.' };
      checked = r;
      return { ok: true };
    });
    if (token && checked) res = checked;
  }
  return res;
}

function readError(res, what) {
  if (rateLimited(res)) {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    const when = reset ? new Date(reset * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'later';
    return new Error(`GitHub's read limit for this connection is used up (it resets about ${when}). Try again then, or press the action again and type a token in the PAT bar.`);
  }
  if (res.status === 401) {
    return new Error('GitHub did not accept that token, so it was not kept. Press "Reload from repo" to try again with a fresh one.');
  }
  return new Error(`GitHub error ${res.status}: could not ${what}`);
}

function rootSeries() {
  const s = ADMIN.series;
  return { key: 'root', label: s.rootLabel || s.root, configDir: `${s.root}/config` };
}

function seriesLabel(name) {
  const s = ADMIN.series;
  if (s.labels && s.labels[name]) return s.labels[name];
  const nice = name.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return `${s.labelPrefix || s.rootLabel || s.root} \u2014 ${nice} series`;
}

// Looks at <series root>/ in the repo: the folder's own config/ is the first
// series, and every sub-folder that has its own config/ is another one. A new
// series folder appears here with no change to any code.
async function discoverSeries() {
  const root = ADMIN.series.root;
  const cacheKey = SERIES_CACHE_PREFIX + root;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) { /* storage not available: just look again */ }
  const base = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${root}`;
  const res = await ghGet(base);
  if (!res.ok) throw readError(res, `list the series folders in ${root}`);
  const items = await res.json();
  const found = [];
  if (items.some(i => i.type === 'dir' && i.name === 'config')) found.push(rootSeries());
  const dirs = items.filter(i => i.type === 'dir' && !i.name.startsWith('_') && !SERIES_SKIP.has(i.name));
  for (const d of dirs) {
    const r = await ghGet(`${base}/${d.name}/config`);
    if (r.ok) found.push({ key: d.name, label: seriesLabel(d.name), configDir: `${root}/${d.name}/config` });
  }
  if (!found.length) throw new Error(`No config folder found in ${root}.`);
  try { sessionStorage.setItem(cacheKey, JSON.stringify(found)); } catch (e) { /* ignore */ }
  return found;
}

async function listThemes() {
  const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${currentConfigDir}`;
  const res = await ghGet(url);
  if (!res.ok) {
    throw readError(res, 'list themes');
  }
  const data = await res.json();
  return data
    .filter(item => item.type === 'file' && item.name.endsWith('.json'))
    .map(item => item.name.replace(/\.json$/, ''));
}

async function fetchThemeConfig(themeName) {
  const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${currentConfigDir}/${themeName}.json`;
  const res = await ghGet(url);
  if (!res.ok) {
    throw readError(res, `read "${themeName}"`);
  }
  const data = await res.json();
  currentSha = data.sha;
  return JSON.parse(b64DecodeUnicode(data.content));
}

// Not used by any button for now: saving straight to the repo is switched off
// (the sign-in does not give the page write access). Kept for the later stage.
async function writeThemeConfig(themeName, isNewFile) {
  const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${currentConfigDir}/${themeName}.json`;
  const body = {
    message: isNewFile
      ? `Create new theme "${themeName}" via admin panel`
      : `Update theme "${themeName}" via admin panel`,
    content: b64EncodeUnicode(JSON.stringify(state, null, 2)),
    branch: 'main'
  };
  if (!isNewFile) {
    body.sha = currentSha;
  }
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...apiHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GitHub error ${res.status}: ${errText}`);
  }
  const data = await res.json();
  currentSha = data.content.sha;
}

// ---- small field builders ----

function fieldWrap(labelText, inputEl) {
  const wrap = document.createElement('div');
  const label = document.createElement('label');
  label.className = 'admin-label';
  label.textContent = labelText;
  wrap.appendChild(label);
  wrap.appendChild(inputEl);
  return wrap;
}

// Says which kind of address was typed, using the same rule the game uses
// (resolveAssetUrl in aurion.js): http(s) = web / Cloudflare, anything with a
// slash = repo path as given, a bare file name = this series' assets folder.
function describeAsset(value) {
  const v = (value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return 'Cloudflare / web address \u2014 used exactly as written';
  if (v.includes('/')) return 'Repo path \u2014 used exactly as written, from this game\u2019s page';
  const seriesDir = currentConfigDir.replace(/\/config$/, '');
  if (ADMIN && ADMIN.bareNameHint) return ADMIN.bareNameHint(v, seriesDir);
  return `Repo file \u2014 looked for in ${seriesDir}/assets/${v}`;
}

// opts.assetHint: true shows the repo / Cloudflare hint under any box, false hides it.
// Without it, the hint shows under boxes labelled "repo or Cloudflare".
function textField(labelText, value, onChange, opts) {
  const input = document.createElement('input');
  input.className = 'admin-input';
  input.type = 'text';
  input.value = value || '';
  input.addEventListener('input', () => onChange(input.value));
  const wrap = fieldWrap(labelText, input);
  const wantsHint = opts && opts.assetHint !== undefined ? opts.assetHint : /repo or cloudflare/i.test(labelText);
  if (wantsHint) {
    const hint = document.createElement('div');
    hint.className = 'admin-hint';
    const update = () => { hint.textContent = describeAsset(input.value); };
    input.addEventListener('input', update);
    update();
    wrap.appendChild(hint);
  }
  return wrap;
}

function numberField(labelText, value, onChange) {
  const input = document.createElement('input');
  input.className = 'admin-input';
  input.type = 'number';
  input.value = value ?? 0;
  input.addEventListener('input', () => onChange(Number(input.value)));
  return fieldWrap(labelText, input);
}

function textareaField(labelText, value, onChange, large, placeholder) {
  const textarea = document.createElement('textarea');
  textarea.className = large ? 'admin-textarea admin-textarea-large' : 'admin-textarea';
  if (placeholder) textarea.placeholder = placeholder;
  textarea.value = value || '';
  textarea.addEventListener('input', () => onChange(textarea.value));
  return fieldWrap(labelText, textarea);
}

function selectField(labelText, value, options, onChange) {
  const select = document.createElement('select');
  select.className = 'admin-select';
  options.forEach(opt => {
    const optionEl = document.createElement('option');
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    if (opt.value === value) optionEl.selected = true;
    select.appendChild(optionEl);
  });
  select.addEventListener('change', () => onChange(select.value));
  return fieldWrap(labelText, select);
}

function sliderField(labelText, value, min, max, onChange) {
  const wrap = document.createElement('div');
  const label = document.createElement('label');
  label.className = 'admin-label';
  label.textContent = labelText;
  wrap.appendChild(label);

  const row = document.createElement('div');
  row.className = 'admin-slider-row';

  const input = document.createElement('input');
  input.type = 'range';
  input.min = min;
  input.max = max;
  input.value = value ?? min;

  const valueLabel = document.createElement('span');
  valueLabel.className = 'admin-slider-value';
  valueLabel.textContent = input.value;

  input.addEventListener('input', () => {
    valueLabel.textContent = input.value;
    onChange(Number(input.value));
  });

  row.append(input, valueLabel);
  wrap.appendChild(row);
  return wrap;
}

function colorField(labelText, value, onChange) {
  const input = document.createElement('input');
  input.type = 'color';
  input.className = 'admin-input';
  input.style.height = '38px';
  input.style.padding = '4px';
  input.value = value || '#f0b429';
  input.addEventListener('input', () => onChange(input.value));
  return fieldWrap(labelText, input);
}

function checkboxField(labelText, checked, onChange) {
  const wrap = document.createElement('label');
  wrap.className = 'admin-checkbox-row';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = !!checked;
  input.addEventListener('change', () => onChange(input.checked));
  const span = document.createElement('span');
  span.textContent = labelText;
  wrap.append(input, span);
  return wrap;
}

function sectionTitle(text) {
  const el = document.createElement('div');
  el.className = 'admin-section-title';
  el.textContent = text;
  return el;
}

function makeDrawer(titleText) {
  const drawer = document.createElement('div');
  drawer.className = 'admin-drawer';

  const header = document.createElement('div');
  header.className = 'admin-drawer-header';
  const title = document.createElement('span');
  title.textContent = titleText;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'admin-drawer-close';
  closeBtn.textContent = '\u00d7';
  closeBtn.setAttribute('aria-label', 'Close');
  closeBtn.addEventListener('click', () => drawer.classList.remove('open'));
  header.append(title, closeBtn);
  drawer.appendChild(header);

  // Mounted on body directly — anything with backdrop-filter (like
  // .admin-card) creates a new positioning boundary that breaks
  // position:fixed for anything nested inside it.
  document.body.appendChild(drawer);
  return drawer;
}

function styledTextGroup(prefix, obj, fontOptions, defaults, sectionLabel, useTextarea) {
  const wrap = document.createElement('div');
  wrap.className = 'admin-styled-group';

  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = sectionLabel;
  wrap.appendChild(label);

  const row = document.createElement('div');
  row.className = 'admin-item-row';

  const contentEl = useTextarea ? document.createElement('textarea') : document.createElement('input');
  if (!useTextarea) contentEl.type = 'text';
  contentEl.className = useTextarea ? 'admin-textarea' : 'admin-input';
  contentEl.style.flex = '1';
  contentEl.value = obj[prefix + 'Text'] || '';
  contentEl.addEventListener('input', () => { obj[prefix + 'Text'] = contentEl.value; });

  const styleBtn = document.createElement('button');
  styleBtn.type = 'button';
  styleBtn.className = 'admin-btn admin-style-btn';
  styleBtn.textContent = 'Style';

  const drawer = makeDrawer(sectionLabel + ' style');
  drawer.appendChild(selectField('Font', obj[prefix + 'Font'] || defaults.font, fontOptions, v => { obj[prefix + 'Font'] = v; }));
  drawer.appendChild(colorField('Color', obj[prefix + 'Color'] || defaults.color, v => { obj[prefix + 'Color'] = v; }));
  drawer.appendChild(sliderField('Size (px)', obj[prefix + 'Size'] ?? defaults.size, defaults.minSize, defaults.maxSize, v => { obj[prefix + 'Size'] = v; }));
  drawer.appendChild(checkboxField('Bold', obj[prefix + 'Bold'] ?? defaults.bold, v => { obj[prefix + 'Bold'] = v; }));

  styleBtn.addEventListener('click', () => drawer.classList.add('open'));

  row.append(contentEl, styleBtn);
  wrap.append(row);
  return wrap;
}

function styledButtonGroup(obj, sectionLabel, onTouch) {
  // onTouch attaches a not-yet-saved placeholder button to the scene on the first real edit.
  const set = (k, v) => { if (onTouch) onTouch(); obj[k] = v; };
  const wrap = document.createElement('div');
  wrap.className = 'admin-styled-group';

  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = sectionLabel;
  wrap.appendChild(label);

  wrap.appendChild(textField('Button image URL, optional (repo or Cloudflare)', obj.image, v => { set('image', v); }));

  const row = document.createElement('div');
  row.className = 'admin-item-row';

  const textInput = document.createElement('input');
  textInput.type = 'text';
  textInput.className = 'admin-input';
  textInput.style.flex = '1';
  textInput.placeholder = 'Button text';
  textInput.value = obj.text || '';
  textInput.addEventListener('input', () => { set('text', textInput.value); });

  const styleBtn = document.createElement('button');
  styleBtn.type = 'button';
  styleBtn.className = 'admin-btn admin-style-btn';
  styleBtn.textContent = 'Style';

  const drawer = makeDrawer(sectionLabel + ' style');
  drawer.appendChild(selectField('Font', obj.font || 'Poppins', BODY_FONTS, v => { set('font', v); }));
  drawer.appendChild(selectField('Text color', obj.color || '#ffffff', BUTTON_TEXT_COLORS, v => { set('color', v); }));
  drawer.appendChild(sliderField('Size (px)', obj.size ?? 16, 12, 28, v => { set('size', v); }));
  // Fine-tune only — most buttons never need this touched. The button
  // graphic is a 3D pill (top highlight, flat face, bottom shadow rim),
  // and the code already nudges every button's text down by default to
  // sit on that flat face. Occasionally one label (especially a 2-line
  // wrapped one) still needs its own small correction — positive moves
  // the text down, negative moves it up. Read by aurion.js as
  // btn.textNudge; leave at 0 unless a specific button looks off.
  drawer.appendChild(sliderField('Text vertical nudge (px, fine-tune only)', obj.textNudge ?? 0, -15, 15, v => { set('textNudge', v); }));

  styleBtn.addEventListener('click', () => drawer.classList.add('open'));

  row.append(textInput, styleBtn);
  wrap.append(row);
  return wrap;
}

function drawerTextField(buttonLabel, drawerTitleText, value, onChange) {
  const wrap = document.createElement('div');

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'admin-btn';
  openBtn.textContent = buttonLabel;

  const drawer = makeDrawer(drawerTitleText);
  const textarea = document.createElement('textarea');
  textarea.className = 'admin-textarea admin-textarea-large';
  textarea.value = value || '';
  textarea.addEventListener('input', () => onChange(textarea.value));
  drawer.appendChild(textarea);

  openBtn.addEventListener('click', () => drawer.classList.add('open'));

  wrap.append(openBtn);
  return wrap;
}

function overlayImageField(obj, ensure, labelText) {
  const wrap = document.createElement('div');
  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = labelText;
  wrap.appendChild(label);
  wrap.appendChild(textField('Image URL (repo or Cloudflare)', obj.url, v => { ensure().url = v; }));
  wrap.appendChild(selectField('Position', obj.position || 'center', POSITION_OPTIONS, v => { ensure().position = v; }));
  return wrap;
}

function renderButtonsList(decision) {
  const wrap = document.createElement('div');
  const label = document.createElement('span');
  label.className = 'admin-small-label';
  label.textContent = 'Buttons — always centered, whether there\u2019s one, two, or three';
  wrap.appendChild(label);

  // A scene with no buttons shows one empty row, but nothing is written into
  // the scene until something is actually typed into it.
  const hasButtons = !!(decision.buttons && decision.buttons.length);
  const buttonList = hasButtons ? decision.buttons : [{}];
  const attachButtons = () => {
    if (!decision.buttons || !decision.buttons.length) decision.buttons = [buttonList[0]];
    return decision.buttons;
  };

  buttonList.forEach((btn, i) => {
    const card = document.createElement('div');
    card.className = 'admin-item-card';

    if (buttonList.length > 1) {
      const header = document.createElement('div');
      header.className = 'admin-row-header';
      const heading = document.createElement('span');
      heading.className = 'admin-small-label';
      heading.textContent = `Button ${i + 1}`;
      const removeBtn = document.createElement('button');
      removeBtn.className = 'admin-btn admin-btn-remove';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => {
        decision.buttons.splice(i, 1);
        renderForm();
      });
      header.append(heading, removeBtn);
      card.appendChild(header);
    }

    card.appendChild(styledButtonGroup(btn, `Button ${i + 1}`, hasButtons ? null : attachButtons));
    wrap.appendChild(card);
  });

  if (buttonList.length < 3) {
    const addBtn = document.createElement('button');
    addBtn.className = 'admin-btn';
    addBtn.textContent = 'Add another button';
    addBtn.addEventListener('click', () => {
      attachButtons().push({});
      renderForm();
    });
    wrap.appendChild(addBtn);
  }

  return wrap;
}

// ---- working copies, kept in this browser ----
// Save keeps a copy of the theme in this browser, so switching theme or
// reloading does not lose edits. Export JSON downloads the file.

let cleanSnapshot = '';
let repoThemeNames = new Set();

function draftKey(dir, theme) { return DRAFT_PREFIX + dir + '/' + theme; }
function readDraft(dir, theme) {
  try {
    const raw = localStorage.getItem(draftKey(dir, theme));
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function writeDraft(dir, theme, obj) {
  try {
    localStorage.setItem(draftKey(dir, theme), JSON.stringify({ savedAt: Date.now(), state: obj }));
    return true;
  } catch (e) { return false; }
}
function clearDraft(dir, theme) {
  try { localStorage.removeItem(draftKey(dir, theme)); } catch (e) { /* ignore */ }
}
function listDraftNames(dir) {
  const prefix = DRAFT_PREFIX + dir + '/';
  const names = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) names.push(k.slice(prefix.length));
    }
  } catch (e) { /* ignore */ }
  return names;
}
function clockTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// The game plays scenes in file order and never reads "id", but the file should
// still read 1, 2, 3 ... in the order the scenes sit.
function normaliseIds() {
  (state.decisions || []).forEach((d, i) => { d.id = i + 1; });
}
function markClean() { cleanSnapshot = JSON.stringify(state); }
function isDirty() { return !!state && JSON.stringify(state) !== cleanSnapshot; }
function okToLeave() {
  if (!isDirty()) return true;
  return window.confirm(`You have edits to "${currentTheme}" that are not saved.\n\nOK = leave them behind.\nCancel = stay here, then press "Save working copy".`);
}
window.addEventListener('beforeunload', e => {
  if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
});

function pickStartTheme(themes) {
  return themes.includes(ADMIN.defaultTheme) ? ADMIN.defaultTheme : themes[0];
}

function renderThemeSelect(selectName) {
  const drafts = listDraftNames(currentConfigDir);
  const all = Array.from(new Set([...repoThemeNames, ...drafts])).sort();
  themeSelect.innerHTML = '';
  all.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    const hasDraft = drafts.includes(name);
    opt.textContent = name + (hasDraft ? (repoThemeNames.has(name) ? '  \u270E working copy' : '  \u270E new, not in the repo') : '');
    themeSelect.appendChild(opt);
  });
  if (selectName && all.includes(selectName)) themeSelect.value = selectName;
  return all;
}

async function refreshThemeList(selectName) {
  let repoThemes = [];
  let problem = null;
  try {
    repoThemes = await listThemes();
  } catch (err) {
    problem = err;
  }
  repoThemeNames = new Set(repoThemes);
  const all = renderThemeSelect(selectName);
  if (problem && !all.length) throw problem;
  if (problem) saveStatus.textContent = problem.message;
  return all;
}

async function loadTheme(themeName, forceRepo) {
  editorStatus.textContent = `Loading "${themeName}"...`;
  try {
    const draft = forceRepo ? null : readDraft(currentConfigDir, themeName);
    if (draft && draft.state) {
      state = draft.state;
      currentSha = null;
      editorStatus.textContent = `Editing "${themeName}" \u2014 your working copy, saved at ${clockTime(draft.savedAt)}`;
    } else {
      state = await fetchThemeConfig(themeName);
      editorStatus.textContent = `Editing "${themeName}" (repo version)`;
    }
    currentTheme = themeName;
    activeSceneIndex = 0;
    themeSelect.value = themeName;
    markClean();
    renderForm();
  } catch (err) {
    editorStatus.textContent = err.message;
    if (currentTheme) themeSelect.value = currentTheme;
  }
}

function populateFolderSelect() {
  folderSelect.innerHTML = '';
  GAME_FOLDERS.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.key;
    opt.textContent = f.label;
    folderSelect.appendChild(opt);
  });
  const current = GAME_FOLDERS.find(f => f.configDir === currentConfigDir) || GAME_FOLDERS[0];
  folderSelect.value = current.key;
}

// What "New theme" starts from when the game gives no rule of its own: every
// main setting of the theme being edited, and no scenes.
function defaultNewTheme(copy, startedFrom) {
  copy.decisions = [];
  return { state: copy, note: `kept the main settings of "${startedFrom}", no scenes yet` };
}

function wireControls() {
  folderSelect.addEventListener('change', async () => {
    const chosen = GAME_FOLDERS.find(f => f.key === folderSelect.value);
    if (!chosen) return;
    if (!okToLeave()) {
      const cur = GAME_FOLDERS.find(f => f.configDir === currentConfigDir);
      if (cur) folderSelect.value = cur.key;
      return;
    }
    currentConfigDir = chosen.configDir;
    editorStatus.textContent = `Switched to "${chosen.label}" \u2014 loading...`;
    try {
      const themes = await refreshThemeList();
      const startTheme = pickStartTheme(themes);
      if (startTheme) {
        await loadTheme(startTheme);
      } else {
        editorStatus.textContent = `"${chosen.label}" has no themes yet \u2014 use "New theme" to start one.`;
      }
    } catch (err) {
      editorStatus.textContent = err.message;
    }
  });

  themeSelect.addEventListener('change', () => {
    if (!okToLeave()) {
      themeSelect.value = currentTheme;
      return;
    }
    loadTheme(themeSelect.value);
  });

  newThemeBtn.addEventListener('click', () => {
    if (!okToLeave()) return;
    if (!state) {
      saveStatus.textContent = 'Open a theme first, then use New theme.';
      return;
    }
    const raw = window.prompt('Name for the new theme (letters, numbers, dashes only):');
    if (!raw) return;
    const slug = slugify(raw);
    if (!slug) {
      saveStatus.textContent = 'That name did not produce a usable file name, try again.';
      return;
    }
    const startedFrom = currentTheme;
    let made;
    try {
      made = (ADMIN.newTheme || defaultNewTheme)(cloneJson(state), startedFrom);
    } catch (err) {
      saveStatus.textContent = err.message;
      return;
    }
    state = made.state;
    currentSha = null;
    cleanSnapshot = ''; // a new theme counts as unsaved until Save is pressed
    currentTheme = slug;
    activeSceneIndex = 0;
    themeSelect.value = '';
    editorStatus.textContent = `New theme "${slug}" (not saved yet) \u2014 started from "${startedFrom}": ${made.note}`;
    renderForm();
    saveStatus.textContent = 'This is a new theme. Press "Save working copy" to keep it in this browser, then "Export JSON" to download the file.';
  });

  if (forgetBtn) {
    forgetBtn.addEventListener('click', () => {
      try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ }
      showForgetButton();
      saveStatus.textContent = 'Token removed from this browser.';
    });
  }

  reloadBtn.addEventListener('click', async () => {
    // Nothing is open yet (the first read failed, for example): start the opening
    // sequence again, which asks for the token if GitHub needs one.
    if (!state) {
      saveStatus.textContent = '';
      await init();
      return;
    }
    if (!repoThemeNames.has(currentTheme)) {
      saveStatus.textContent = `"${currentTheme}" only exists as a working copy, so there is no repo version to reload.`;
      return;
    }
    const hasDraft = !!readDraft(currentConfigDir, currentTheme);
    if ((isDirty() || hasDraft) &&
        !window.confirm(`Reload the repo version of "${currentTheme}"?\n\nYour working copy and unsaved edits for it will be thrown away.`)) {
      return;
    }
    clearDraft(currentConfigDir, currentTheme);
    await refreshThemeList(currentTheme);
    await loadTheme(currentTheme, true);
  });

  saveBtn.addEventListener('click', () => {
    if (!state) return;
    normaliseIds();
    if (writeDraft(currentConfigDir, currentTheme, state)) {
      markClean();
      renderThemeSelect(currentTheme);
      editorStatus.textContent = `Editing "${currentTheme}" \u2014 your working copy, saved at ${clockTime(Date.now())}`;
      saveStatus.textContent = `Saved a working copy of "${currentTheme}" in this browser. Press "Export JSON" to download the file for your computer.`;
    } else {
      saveStatus.textContent = 'This browser would not keep the working copy. Press "Export JSON" now to download the file.';
    }
  });

  saveAsBtn.addEventListener('click', () => {
    if (!state) return;
    const raw = window.prompt('Save a copy as, name:', currentTheme);
    if (!raw) return;
    const slug = slugify(raw);
    if (!slug) {
      saveStatus.textContent = 'That name did not produce a usable file name, try again.';
      return;
    }
    normaliseIds();
    if (writeDraft(currentConfigDir, slug, state)) {
      currentTheme = slug;
      currentSha = null;
      markClean();
      renderThemeSelect(slug);
      editorStatus.textContent = `Editing "${slug}" \u2014 your working copy, saved at ${clockTime(Date.now())}`;
      saveStatus.textContent = `Saved "${slug}" as a working copy in this browser. Press "Export JSON" to download it.`;
    } else {
      saveStatus.textContent = 'This browser would not keep the working copy.';
    }
  });

  exportBtn.addEventListener('click', () => {
    if (!state) return;
    // The downloaded file always carries the name of the theme being edited, so it
    // can be dropped straight into the config folder over the file it came from.
    normaliseIds();
    const baseName = currentTheme || (state.title ? slugify(state.title) : 'theme');
    const filename = `${baseName}.json`;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    // Exporting also keeps the working copy, so nothing is lost after a download.
    if (writeDraft(currentConfigDir, baseName, state)) {
      markClean();
      renderThemeSelect(baseName);
    }
    saveStatus.textContent = `Downloaded ${filename}. Add it to ${currentConfigDir}/ in the repo, or send it to Champ.`;
  });
}

// On opening: read the series list and the first theme straight from the public repo
async function init() {
  showForgetButton();
  try {
    GAME_FOLDERS = await discoverSeries();
  } catch (err) {
    GAME_FOLDERS = [rootSeries()];
    saveStatus.textContent = `${err.message} Using the built-in series list.`;
  }
  currentConfigDir = GAME_FOLDERS[0].configDir;
  populateFolderSelect();
  try {
    const themes = await refreshThemeList();
    const startTheme = pickStartTheme(themes);
    if (startTheme) await loadTheme(startTheme);
    else editorStatus.textContent = 'No themes yet \u2014 use "New theme" to start one.';
  } catch (err) {
    editorStatus.textContent = err.message;
  }
}

// The game's own admin.js calls this once, after its form code is defined:
//   AdminCore.start({
//     series: { root: 'games/<game>', rootLabel: '...', labelPrefix: '...', labels: { <folder>: '...' } },
//     defaultTheme: '<theme opened first when it exists>',
//     newTheme(copyOfState, startedFrom) { ...; return { state, note }; },   // optional
//     bareNameHint(value, seriesDir) { return '...'; }                        // optional
//   });
window.AdminCore = {
  start(settings) {
    ADMIN = settings;
    currentTheme = ADMIN.defaultTheme || '';
    wireControls();
    return init();
  }
};
