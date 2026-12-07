'use strict';

/* Version, Dateiname, Größe und SHA-256 werden live gelesen.
   Die Seite enthält keine anklickbaren externen Links. */

const RELEASE_API_URL = 'https://api.github.com/repos/LeoGoettlinger/Secure-Client/releases/latest';
const ALLOWLIST_URL = 'https://raw.githubusercontent.com/LeoGoettlinger/SC-ModPack/main/secure-client/allowlist.json';
const MOD_ID = 'secureclientadditions';

const $ = (id) => document.getElementById(id);

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('HTTP ' + response.status);
  }
  return response.json();
}

function pickJarAsset(release) {
  const assets = release && Array.isArray(release.assets) ? release.assets : [];
  return assets.find((asset) => asset && typeof asset.name === 'string' && asset.name.toLowerCase().endsWith('.jar')) || assets[0] || null;
}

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

function setVerificationStatus(text, state) {
  const element = $('allowlist-status');
  element.className = 'verification-status' + (state ? ' status-' + state : '');
  element.textContent = text;
}

async function loadRelease() {
  const release = await fetchJson(RELEASE_API_URL);
  const asset = pickJarAsset(release);
  if (!asset) {
    throw new Error('Kein Release-Asset gefunden.');
  }

  return {
    tag: typeof release.tag_name === 'string' ? release.tag_name : '',
    name: typeof asset.name === 'string' ? asset.name : '',
    size: asset.size,
    hex: digestHex(asset),
  };
}

async function loadAllowlistHex() {
  const data = await fetchJson(ALLOWLIST_URL);
  const mods = data && Array.isArray(data.mods) ? data.mods : [];
  const entry =
    mods.find((mod) => mod && typeof mod.id === 'string' && mod.id.toLowerCase() === MOD_ID) ||
    mods.find((mod) => mod && typeof mod.name === 'string' && mod.name.toLowerCase() === 'secure client additions') ||
    null;

  if (entry && typeof entry.sha256 === 'string' && /^[0-9a-fA-F]{64}$/.test(entry.sha256)) {
    return entry.sha256.toLowerCase();
  }
  return null;
}

function renderRelease(release) {
  const filename = release.name || 'unbekannt';
  $('fact-version').textContent = release.tag || 'unbekannt';
  $('fact-filename').textContent = filename;
  $('fact-size').textContent = formatSize(release.size);
  $('cmd-filename').textContent = filename;

  if (release.hex) {
    $('fact-hash').textContent = release.hex;
    $('btn-copy-hash').disabled = false;
  } else {
    $('fact-hash').textContent = 'Die Release-API liefert keinen SHA-256-Digest.';
    $('btn-copy-hash').disabled = true;
  }
}

function renderReleaseError() {
  $('fact-version').textContent = 'nicht verfügbar';
  $('fact-filename').textContent = 'nicht verfügbar';
  $('fact-size').textContent = 'nicht verfügbar';
  $('fact-hash').textContent = 'nicht verfügbar';
  $('cmd-filename').textContent = 'nicht verfügbar';
  $('btn-copy-hash').disabled = true;
  $('data-status').textContent = 'Daten gerade nicht erreichbar. Es werden keine alten Release-Werte angezeigt.';
  setVerificationStatus('Ohne aktuelle Release-Daten ist kein Abgleich möglich.');
}

async function compareWithAllowlist(releaseHex) {
  if (!releaseHex) {
    setVerificationStatus('Die Release-API liefert keinen Digest; ein Abgleich ist nicht möglich.');
    return;
  }

  let allowlistHex;
  try {
    allowlistHex = await loadAllowlistHex();
  } catch (error) {
    setVerificationStatus('Allowlist gerade nicht erreichbar — der Abgleich ist nicht möglich.');
    return;
  }

  if (!allowlistHex) {
    setVerificationStatus('Die Allowlist nennt für die Mod keinen SHA-256.');
    return;
  }

  if (allowlistHex === releaseHex) {
    setVerificationStatus('✓ SHA-256 stimmt mit der Allowlist überein.', 'ok');
  } else {
    setVerificationStatus('✕ SHA-256 stimmt nicht mit der Allowlist überein.', 'bad');
  }
}

async function copyHash() {
  const hash = $('fact-hash').textContent;
  const button = $('btn-copy-hash');
  if (!/^[0-9a-f]{64}$/.test(hash)) {
    return;
  }

  try {
    await navigator.clipboard.writeText(hash);
  } catch (error) {
    const field = document.createElement('textarea');
    field.value = hash;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    document.execCommand('copy');
    field.remove();
  }

  const originalLabel = button.textContent.trim();
  button.textContent = 'SHA-256 kopiert';
  window.setTimeout(() => {
    button.innerHTML = '<span class="copy-icon" aria-hidden="true"></span>SHA-256 kopieren';
  }, 1800);
}

async function init() {
  $('btn-copy-hash').addEventListener('click', copyHash);

  let release;
  try {
    release = await loadRelease();
  } catch (error) {
    renderReleaseError();
    return;
  }

  renderRelease(release);
  $('data-status').textContent = 'Release-Daten live geladen.';
  await compareWithAllowlist(release.hex);
}

init();
