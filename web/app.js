'use strict';

/* Live-Daten für die Seite.
   Version, Dateiname, Größe und SHA-256 stehen NICHT fest im Code.
   Sie werden bei jedem Aufruf aus dem Release und der Allowlist gelesen.
   Ist eine Quelle nicht erreichbar, zeigt die Seite das offen an und
   verlinkt auf die Release-Seite, statt einen alten Wert zu zeigen. */

const RELEASE_API_URL = 'https://api.github.com/repos/LeoGoettlinger/Secure-Client/releases/latest';
const RELEASES_PAGE_URL = 'https://github.com/LeoGoettlinger/Secure-Client/releases/latest';
const ALLOWLIST_URL = 'https://raw.githubusercontent.com/LeoGoettlinger/SC-ModPack/main/secure-client/allowlist.json';
const ALLOWLIST_PAGE_URL = 'https://github.com/LeoGoettlinger/SC-ModPack/blob/main/secure-client/allowlist.json';
const MOD_ID = 'secureclientadditions';
const SERVER_ADDRESS = 'play.samplecraft.net:25565';

const $ = (id) => document.getElementById(id);

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('HTTP ' + res.status);
  }
  return res.json();
}

/* Das JAR-Asset aus dem Release wählen (Fallback: erstes Asset). */
function pickJarAsset(release) {
  const assets = release && Array.isArray(release.assets) ? release.assets : [];
  const jar = assets.find((a) => a && typeof a.name === 'string' && a.name.toLowerCase().endsWith('.jar'));
  return jar || assets[0] || null;
}

/* Digest der Form "sha256:<hex>" in die reine Hex-Zeichenkette wandeln.
   Alles andere (fehlend, anderes Format) ergibt null — nichts wird erfunden. */
function digestHex(asset) {
  const digest = asset && typeof asset.digest === 'string' ? asset.digest : '';
  const match = digest.match(/^sha256:([0-9a-fA-F]{64})$/);
  return match ? match[1].toLowerCase() : null;
}

function formatSize(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    return 'unbekannt';
  }
  const kib = (bytes / 1024).toLocaleString('de-DE', { maximumFractionDigits: 0 });
  const exact = bytes.toLocaleString('de-DE');
  return kib + ' KiB (' + exact + ' Bytes)';
}

/* Statuszeile setzen, optional mit Link dahinter. */
function setStatus(el, text, linkHref, linkText) {
  el.textContent = text;
  if (linkHref) {
    el.appendChild(document.createTextNode(' '));
    const link = document.createElement('a');
    link.href = linkHref;
    link.textContent = linkText;
    el.appendChild(link);
  }
}

async function loadRelease() {
  const release = await fetchJson(RELEASE_API_URL);
  const asset = pickJarAsset(release);
  if (!asset) {
    throw new Error('Kein Asset im Release.');
  }
  return {
    tag: typeof release.tag_name === 'string' ? release.tag_name : '',
    name: typeof asset.name === 'string' ? asset.name : '',
    size: asset.size,
    hex: digestHex(asset),
    url: typeof asset.browser_download_url === 'string' ? asset.browser_download_url : RELEASES_PAGE_URL,
  };
}

/* Den SHA-256 der Mod aus der Allowlist holen (Eintrag per Mod-ID). */
async function loadAllowlistHex() {
  const data = await fetchJson(ALLOWLIST_URL);
  const mods = data && Array.isArray(data.mods) ? data.mods : [];
  const entry =
    mods.find((m) => m && typeof m.id === 'string' && m.id.toLowerCase() === MOD_ID) ||
    mods.find((m) => m && typeof m.name === 'string' && m.name.toLowerCase() === 'secure client additions') ||
    null;
  if (entry && typeof entry.sha256 === 'string' && /^[0-9a-fA-F]{64}$/.test(entry.sha256)) {
    return entry.sha256.toLowerCase();
  }
  return null;
}

function renderRelease(release) {
  $('fact-version').textContent = release.tag || 'unbekannt';
  $('fact-filename').textContent = release.name || 'unbekannt';
  $('fact-size').textContent = formatSize(release.size);
  $('cmd-filename').textContent = release.name || 'datei.jar';

  const link = $('fact-link');
  link.href = release.url;
  link.textContent = 'JAR herunterladen';

  $('btn-download').href = release.url;

  if (release.hex) {
    $('fact-hash').textContent = release.hex;
    $('btn-copy-hash').disabled = false;
  } else {
    $('fact-hash').textContent = 'Die API liefert keinen Digest.';
  }
}

function renderReleaseError() {
  $('fact-version').textContent = 'nicht verfügbar';
  $('fact-filename').textContent = 'nicht verfügbar';
  $('fact-size').textContent = 'nicht verfügbar';
  $('fact-hash').textContent = 'nicht verfügbar';
  setStatus(
    $('data-status'),
    'Daten gerade nicht erreichbar. Die aktuelle Version findest du auf der Release-Seite.',
    RELEASES_PAGE_URL,
    'Release-Seite öffnen'
  );
}

async function compareWithAllowlist(releaseHex) {
  const statusEl = $('allowlist-status');
  if (!releaseHex) {
    setStatus(
      statusEl,
      'Ohne Digest aus der API ist kein Abgleich mit der Allowlist möglich.',
      ALLOWLIST_PAGE_URL,
      'Allowlist ansehen'
    );
    return;
  }

  let allowlistHex;
  try {
    allowlistHex = await loadAllowlistHex();
  } catch (err) {
    setStatus(
      statusEl,
      'Allowlist gerade nicht erreichbar — der Abgleich ist nicht möglich.',
      ALLOWLIST_PAGE_URL,
      'Allowlist ansehen'
    );
    return;
  }

  if (!allowlistHex) {
    setStatus(
      statusEl,
      'Die Allowlist nennt für die Mod keinen SHA-256.',
      ALLOWLIST_PAGE_URL,
      'Allowlist ansehen'
    );
    return;
  }

  if (allowlistHex === releaseHex) {
    statusEl.className = 'allowlist-status status-ok';
    setStatus(statusEl, '✓ Stimmt mit der Allowlist überein.', ALLOWLIST_PAGE_URL, 'Allowlist ansehen');
  } else {
    statusEl.className = 'allowlist-status status-bad';
    setStatus(statusEl, '✗ Stimmt nicht mit der Allowlist überein.', ALLOWLIST_PAGE_URL, 'Allowlist ansehen');
  }
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  const original = button.textContent;
  button.textContent = 'Kopiert';
  setTimeout(() => {
    button.textContent = original;
  }, 2000);
}

function bindButtons() {
  $('btn-copy-hash').addEventListener('click', () => {
    const hex = $('fact-hash').textContent;
    if (/^[0-9a-f]{64}$/.test(hex)) {
      copyText(hex, $('btn-copy-hash'));
    }
  });

  $('btn-copy-server').addEventListener('click', () => {
    copyText(SERVER_ADDRESS, $('btn-copy-server'));
  });

  $('btn-server').addEventListener('click', () => {
    copyText(SERVER_ADDRESS, $('btn-server'));
    $('server-note').textContent =
      'Serveradresse kopiert: ' + SERVER_ADDRESS + ' — die Mod verbindet über „Server Spielen“ direkt mit diesem Server.';
  });
}

async function init() {
  bindButtons();
  let release;
  try {
    release = await loadRelease();
  } catch (err) {
    renderReleaseError();
    return;
  }
  renderRelease(release);
  $('data-status').textContent = 'Release-Daten geladen.';
  compareWithAllowlist(release.hex);
}

init();
