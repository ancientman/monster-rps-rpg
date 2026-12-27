/**
 * Client-side Google Drive AppDataFolder Sync + Offline JSON Backup/Restore.
 * Uses Google Identity Services (OAuth 2.0 browser token flow, zero client secret)
 * with restricted scope `https://www.googleapis.com/auth/drive.appdata`.
 */

const CLIENT_ID_KEY = "monster_dhamasha_gdrive_client_id";
const SYNC_META_KEY = "monster_dhamasha_gdrive_meta";
export const AUTO_BACKUP_KEY = "monster_dhamasha_auto_backup_v1";
const CLOUD_FILE_NAME = "monster_dhamasha_save.json";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const SESSION_EXPIRED_MSG = "Session expired — local save kept. Tap Connect to re-sync.";

// Pre-configured Google Cloud OAuth 2.0 Web Client ID for Monster Dhamasha.
export const DEFAULT_GDRIVE_CLIENT_ID = "669053413919-6883tqg5f7n0kf4i0h8srodtja0covpr.apps.googleusercontent.com";

let accessToken = null;
let tokenExpiresAt = 0;
let cachedFileId = null;
let gisLoadPromise = null;
let debounceTimer = null;
let periodicBackupTimer = null;

const status = {
  connected: false,
  syncing: false,
  lastSyncedAt: null,
  lastMessage: "",
  error: "",
};

try {
  const meta = JSON.parse(localStorage.getItem(SYNC_META_KEY) || "null");
  if (meta?.lastSyncedAt) status.lastSyncedAt = meta.lastSyncedAt;
} catch {}

export function getDriveClientId() {
  return (localStorage.getItem(CLIENT_ID_KEY) || DEFAULT_GDRIVE_CLIENT_ID || "").trim();
}

export function setDriveClientId(id = "") {
  const clean = String(id || "").trim();
  if (clean) localStorage.setItem(CLIENT_ID_KEY, clean);
  else localStorage.removeItem(CLIENT_ID_KEY);
  return clean;
}

export function getDriveSyncStatus() {
  if (status.connected && (!accessToken || Date.now() >= tokenExpiresAt - 15000)) {
    clearExpiredSession();
  }
  const validToken = Boolean(accessToken && Date.now() < tokenExpiresAt - 15000);
  const online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
  return {
    ...status,
    online,
    connected: status.connected && validToken,
    clientId: getDriveClientId(),
    origin: typeof location !== "undefined" ? location.origin : "",
  };
}

function clearExpiredSession() {
  clearTimeout(debounceTimer);
  accessToken = null;
  tokenExpiresAt = 0;
  cachedFileId = null;
  status.connected = false;
  status.error = "";
  status.lastMessage = SESSION_EXPIRED_MSG;
}

function makeHttpError(label, resStatus) {
  const err = new Error(`${label} (HTTP ${resStatus}).`);
  err.httpStatus = resStatus;
  return err;
}

function isTokenExpiredError(err) {
  const code = Number(err?.httpStatus || err?.status || 0);
  if (code === 401 || code === 403) return true;
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("401") || msg.includes("403") || msg.includes("expired") || msg.includes("invalid_token") || msg.includes("unauthorized");
}

function saveMeta() {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify({ lastSyncedAt: status.lastSyncedAt }));
  } catch {}
}

function loadGisScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;
  gisLoadPromise = new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = GIS_SRC;
    sc.async = true;
    sc.defer = true;
    sc.onload = () => resolve();
    sc.onerror = () => { gisLoadPromise = null; reject(new Error("Could not load Google Sign-In script (check network).")); };
    document.head.appendChild(sc);
  });
  return gisLoadPromise;
}

function requestAccessToken(clientId, prompt = "consent") {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error("Google Identity Services not available."));
      return;
    }
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp?.error || !resp?.access_token) {
          reject(new Error(resp?.error_description || resp?.error || "Google sign-in cancelled."));
          return;
        }
        accessToken = resp.access_token;
        tokenExpiresAt = Date.now() + Math.max(60, Number(resp.expires_in || 3500)) * 1000;
        status.connected = true;
        status.error = "";
        resolve(accessToken);
      },
      error_callback: (err) => reject(new Error(err?.message || "Popup blocked or sign-in failed.")),
    });
    tokenClient.requestAccessToken({ prompt });
  });
}

async function ensureToken(interactive = true) {
  if (accessToken && Date.now() < tokenExpiresAt - 30000) return accessToken;
  const clientId = getDriveClientId();
  if (!clientId) throw new Error("Enter your Google OAuth Web Client ID first.");
  await loadGisScript();
  return requestAccessToken(clientId, interactive ? "" : "none");
}

async function findCloudFile(token) {
  const q = encodeURIComponent(`name='${CLOUD_FILE_NAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)&pageSize=1`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw makeHttpError("Drive lookup failed", res.status);
  const json = await res.json();
  const file = json.files?.[0] || null;
  cachedFileId = file?.id || null;
  return file;
}

async function downloadCloudSave(token, fileId) {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw makeHttpError("Drive download failed", res.status);
  return res.json();
}

async function uploadCloudSave(token, saveData, existingFileId = null) {
  const bodyJson = JSON.stringify(saveData);
  if (existingFileId) {
    const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=media`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: bodyJson,
    });
    if (!res.ok) throw makeHttpError("Drive update failed", res.status);
    return existingFileId;
  }

  const boundary = `md_sync_${Date.now().toString(36)}`;
  const metadata = JSON.stringify({ name: CLOUD_FILE_NAME, parents: ["appDataFolder"], mimeType: "application/json" });
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${bodyJson}\r\n--${boundary}--`;
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  if (!res.ok) throw makeHttpError("Drive create failed", res.status);
  const created = await res.json();
  cachedFileId = created.id || null;
  return cachedFileId;
}

function scoreSaveProgress(data) {
  const ts = Date.parse(data?.profile?.lastSavedAt || "") || 0;
  const score = (data?.completedQuests?.length || 0) * 10 + (data?.roster?.length || 0) * 3 + (data?.profile?.battlesWon || 0);
  return { ts, score };
}

export async function connectAndSyncDrive(localSave, applyRemote) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    status.error = "";
    status.lastMessage = "Offline — local save kept safely on this device.";
    return { ok: false, offline: true, message: status.lastMessage };
  }
  status.syncing = true;
  status.error = "";
  try {
    const token = await ensureToken(true);
    const file = await findCloudFile(token);
    let action = "UPLOADED";
    if (file?.id) {
      const remote = await downloadCloudSave(token, file.id);
      const loc = scoreSaveProgress(localSave);
      const rem = scoreSaveProgress(remote);
      if (rem.ts > loc.ts + 2000 || (Math.abs(rem.ts - loc.ts) <= 2000 && rem.score > loc.score)) {
        applyRemote?.(remote);
        action = "PULLED";
      } else {
        await uploadCloudSave(token, localSave, file.id);
      }
    } else {
      await uploadCloudSave(token, localSave, null);
    }
    status.lastSyncedAt = new Date().toISOString();
    status.lastMessage = action === "PULLED" ? "Loaded newer cloud save from Google Drive!" : "Synced local save to Google Drive!";
    saveMeta();
    return { ok: true, action, message: status.lastMessage };
  } catch (err) {
    if (isTokenExpiredError(err)) {
      clearExpiredSession();
      return { ok: false, expired: true, message: status.lastMessage };
    }
    status.error = err?.message || "Google Drive sync failed — local save kept.";
    return { ok: false, error: status.error };
  } finally {
    status.syncing = false;
  }
}

export async function pushSaveToDrive(localSave, { silent = false } = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (!silent) { status.error = ""; status.lastMessage = "Offline — local save kept safely on this device."; }
    return { ok: false, offline: true };
  }
  if (!accessToken || Date.now() >= tokenExpiresAt - 15000) {
    if (status.connected) clearExpiredSession();
    if (silent) return { ok: false, expired: true, reason: "SESSION_EXPIRED" };
  }
  status.syncing = true;
  status.error = "";
  try {
    const token = await ensureToken(!silent);
    const fileId = cachedFileId || (await findCloudFile(token))?.id || null;
    await uploadCloudSave(token, localSave, fileId);
    status.lastSyncedAt = new Date().toISOString();
    status.lastMessage = "Uploaded save to Google Drive!";
    saveMeta();
    return { ok: true, message: status.lastMessage };
  } catch (err) {
    if (isTokenExpiredError(err)) {
      clearExpiredSession();
      return { ok: false, expired: true, message: status.lastMessage };
    }
    if (!silent) status.error = err?.message || "Upload failed — local save kept.";
    return { ok: false, error: err?.message };
  } finally {
    status.syncing = false;
  }
}

export async function pullSaveFromDrive(applyRemote) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    status.error = "";
    status.lastMessage = "Offline — local save kept safely on this device.";
    return { ok: false, offline: true };
  }
  status.syncing = true;
  status.error = "";
  try {
    const token = await ensureToken(true);
    const file = await findCloudFile(token);
    if (!file?.id) {
      status.lastMessage = "No cloud save found in Drive yet.";
      return { ok: false, error: status.lastMessage };
    }
    const remote = await downloadCloudSave(token, file.id);
    applyRemote?.(remote);
    status.lastSyncedAt = new Date().toISOString();
    status.lastMessage = "Restored save from Google Drive!";
    saveMeta();
    return { ok: true, message: status.lastMessage };
  } catch (err) {
    if (isTokenExpiredError(err)) {
      clearExpiredSession();
      return { ok: false, expired: true, message: status.lastMessage };
    }
    status.error = err?.message || "Cloud pull failed — local save kept.";
    return { ok: false, error: status.error };
  } finally {
    status.syncing = false;
  }
}

export function scheduleDebouncedDriveUpload(localSave, delayMs = 10000) {
  if (status.connected && (!accessToken || Date.now() >= tokenExpiresAt - 20000)) {
    clearExpiredSession();
    return;
  }
  if (!status.connected || !accessToken) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    pushSaveToDrive(localSave, { silent: true }).catch(() => {});
  }, delayMs);
}

export function startPeriodicAutoBackup(getSaveData, writeSnapshotFn, intervalMs = 5 * 60 * 1000) {
  if (periodicBackupTimer || typeof setInterval !== "function") return false;
  periodicBackupTimer = setInterval(() => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    const data = typeof getSaveData === "function" ? getSaveData() : null;
    if (data && typeof writeSnapshotFn === "function") writeSnapshotFn(data, "periodic");
  }, intervalMs);
  return true;
}

export function disconnectDrive() {
  clearTimeout(debounceTimer);
  if (accessToken && window.google?.accounts?.oauth2?.revoke) {
    try { window.google.accounts.oauth2.revoke(accessToken, () => {}); } catch {}
  }
  accessToken = null;
  tokenExpiresAt = 0;
  cachedFileId = null;
  status.connected = false;
  status.lastMessage = "Disconnected from Google Drive (local save kept).";
  status.error = "";
}

export function exportSaveJsonFile(saveData) {
  const lv = saveData?.profile?.level || 1;
  const blob = new Blob([JSON.stringify(saveData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `monster-dhamasha-save-lv${lv}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedSaveJson(rawText) {
  try {
    const data = JSON.parse(String(rawText || ""));
    if (!data || typeof data !== "object" || !Array.isArray(data.roster) || !Array.isArray(data.squadPresets)) {
      return { ok: false, error: "Invalid Monster Dhamasha save file." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not parse JSON save file." };
  }
}
