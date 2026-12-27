/**
 * script.js
 * -----------------------------------------------------------------------------
 * Plain JavaScript application logic for Lime Kiln Record.
 * Handles Supabase REST persistence (with automatic localStorage fallback),
 * record CRUD, non-unique truck numbers, independent column filtering/sorting,
 * dropdown options management, modal dialogs, and PDF print preparation.
 * -----------------------------------------------------------------------------
 */

import { STRINGS } from "./strings.js";

// =============================================================================
// Supabase Configuration
// =============================================================================

const SUPABASE_URL = "https://dpieotagixxxxsdwwxud.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hkLzRA2IBEpTKNNACgU9Zw_lx5i7MPp";

const TABLES = {
  records: "lime_kiln_records",
  options: "kiln_dropdown_options",
};

const LOCAL_STORAGE_KEYS = {
  records: "lime_kiln_records_v1",
  options: "lime_kiln_options_v1",
};

// =============================================================================
// Application State
// =============================================================================

const PAGE_SIZE = 50;
const OPTION_CATEGORIES = ["truck", "forest", "kiln", "wood_retreive"];
const VALID_OPTION_CATEGORIES = new Set(OPTION_CATEGORIES);
const REQUEST_TIMEOUT_MS = 15000;
const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_FIELD_LENGTHS = {
  truck: 80,
  forest: 100,
  kiln: 80,
  wood_retreive: 80,
  remarks: 240,
};
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const state = {
  records: [],
  options: {
    truck: [],
    forest: [],
    kiln: [],
    wood_retreive: [],
  },
  filterOptionsCache: {
    truck: [],
    forest: [],
    kiln: [],
    wood_retreive: [],
  },
  filters: {
    date: "",
    dateStart: "",
    dateEnd: "",
    truck: [],
    forest: [],
    kiln: [],
    wood_retreive: [],
    remarks: "",
  },
  activePopoverKey: null,
  sort: {
    column: "record_date",
    direction: "desc",
  },
  currentPage: 1,
  isPrinting: false,
  storageMode: "supabase", // "supabase" | "local"
  isLoading: true,
  pendingConfirmAction: null,
};

// =============================================================================
// DOM References
// =============================================================================

const dom = {
  syncStatusText: document.getElementById("sync-status-text"),
  syncWarningBanner: document.getElementById("sync-warning-banner"),
  retrySyncBtn: document.getElementById("retry-sync-btn"),

  // Add Record Form
  addRecordForm: document.getElementById("add-record-form"),
  addDate: document.getElementById("add-date"),
  addTruck: document.getElementById("add-truck"),
  addForest: document.getElementById("add-forest"),
  addKiln: document.getElementById("add-kiln"),
  addWoodRetreive: document.getElementById("add-wood-retreive"),
  addRemarks: document.getElementById("add-remarks"),
  addSubmitBtn: document.getElementById("add-record-submit"),

  // Table & Filters
  recordsTbody: document.getElementById("records-tbody"),
  recordsCountSummary: document.getElementById("records-count-summary"),
  tableScrollWrap: document.querySelector(".table-scroll-wrap"),
  tablePagination: document.getElementById("table-pagination"),
  paginationInfo: document.getElementById("pagination-info"),
  paginationControls: document.getElementById("pagination-controls"),
  activeFiltersBar: document.getElementById("active-filters-bar"),
  activeFiltersItems: document.getElementById("active-filters-items"),
  clearFiltersBtn: document.getElementById("clear-filters-btn"),
  inlineClearFiltersBtn: document.getElementById("inline-clear-filters-btn"),
  filterDate: document.getElementById("filter-date"),
  filterDateStart: document.getElementById("filter-date-start"),
  filterDateEnd: document.getElementById("filter-date-end"),
  filterTruckTrigger: document.getElementById("filter-truck-trigger"),
  filterForestTrigger: document.getElementById("filter-forest-trigger"),
  filterKilnTrigger: document.getElementById("filter-kiln-trigger"),
  filterWoodRetreiveTrigger: document.getElementById("filter-wood-retreive-trigger"),
  filterRemarks: document.getElementById("filter-remarks"),
  columnFilterPopover: document.getElementById("column-filter-popover"),
  filterPopoverList: document.getElementById("filter-popover-list"),
  filterPopoverClear: document.getElementById("filter-popover-clear"),
  filterPopoverDone: document.getElementById("filter-popover-done"),

  // Header Reload & Print Controls
  headerReloadBtn: document.getElementById("header-reload-btn"),
  reloadOverlay: document.getElementById("reload-overlay"),
  reloadPercentText: document.getElementById("reload-percent-text"),
  reloadProgressbar: document.getElementById("reload-progressbar"),
  reloadProgressFill: document.getElementById("reload-progress-fill"),
  reloadStepText: document.getElementById("reload-step-text"),
  tablePrintBtn: document.getElementById("table-print-btn"),
  printGeneratedDate: document.getElementById("print-generated-date"),
  printRecordCount: document.getElementById("print-record-count"),
  printActiveFilters: document.getElementById("print-active-filters"),

  // Dropdown Options Management (Collapsible)
  toggleOptionsBtn: document.getElementById("toggle-options-btn"),
  toggleOptionsLabel: document.getElementById("toggle-options-label"),
  manageOptionsBody: document.getElementById("manage-options-body"),
  inputOptionTruck: document.getElementById("input-option-truck"),
  inputOptionForest: document.getElementById("input-option-forest"),
  inputOptionKiln: document.getElementById("input-option-kiln"),
  inputOptionWoodRetreive: document.getElementById("input-option-wood-retreive"),
  listOptionTruck: document.getElementById("list-option-truck"),
  listOptionForest: document.getElementById("list-option-forest"),
  listOptionKiln: document.getElementById("list-option-kiln"),
  listOptionWoodRetreive: document.getElementById("list-option-wood-retreive"),
  countTruck: document.getElementById("count-truck"),
  countForest: document.getElementById("count-forest"),
  countKiln: document.getElementById("count-kiln"),
  countWoodRetreive: document.getElementById("count-wood-retreive"),

  // Backup & Restore (Collapsible)
  toggleBackupBtn: document.getElementById("toggle-backup-btn"),
  toggleBackupLabel: document.getElementById("toggle-backup-label"),
  backupRestoreBody: document.getElementById("backup-restore-body"),
  downloadBackupBtn: document.getElementById("download-backup-btn"),
  restoreBackupBtn: document.getElementById("restore-backup-btn"),
  restoreBackupLabel: document.getElementById("restore-backup-label"),
  restoreFileInput: document.getElementById("restore-file-input"),

  // Edit Modal
  editModal: document.getElementById("edit-modal"),
  editForm: document.getElementById("edit-record-form"),
  editId: document.getElementById("edit-record-id"),
  editDate: document.getElementById("edit-date"),
  editTruck: document.getElementById("edit-truck"),
  editForest: document.getElementById("edit-forest"),
  editKiln: document.getElementById("edit-kiln"),
  editWoodRetreive: document.getElementById("edit-wood-retreive"),
  editRemarks: document.getElementById("edit-remarks"),
  editModalClose: document.getElementById("edit-modal-close"),
  editModalCancel: document.getElementById("edit-modal-cancel"),

  // Confirm Modal
  confirmModal: document.getElementById("confirm-modal"),
  confirmMessage: document.getElementById("confirm-modal-message"),
  confirmModalClose: document.getElementById("confirm-modal-close"),
  confirmModalCancel: document.getElementById("confirm-modal-cancel"),
  confirmModalProceed: document.getElementById("confirm-modal-proceed"),

  // Toast Container
  toastContainer: document.getElementById("toast-container"),
};

// Cached static maps & performance helpers
const filterTriggers = {
  truck: dom.filterTruckTrigger,
  forest: dom.filterForestTrigger,
  kiln: dom.filterKilnTrigger,
  wood_retreive: dom.filterWoodRetreiveTrigger,
};
const sortButtons = Array.from(document.querySelectorAll(".sort-btn"));
const naturalCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const displayDateCache = new Map();
let popoverRafId = 0;
let remarksDebounceId = 0;
let isReloading = false;
let reloadVisualPercent = 0;
let reloadTargetPercent = 0;
let reloadAnimRafId = 0;

// Validation & Sanitization Helpers
function isValidCategory(category) {
  return typeof category === "string" && VALID_OPTION_CATEGORIES.has(category);
}

function isValidISODate(value) {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function clampString(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function sanitizeRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const record_date = typeof raw.record_date === "string" ? raw.record_date.trim() : "";
  const truck_number = clampString(raw.truck_number, MAX_FIELD_LENGTHS.truck);
  const wood_forest = clampString(raw.wood_forest, MAX_FIELD_LENGTHS.forest);
  const kiln_number = clampString(raw.kiln_number, MAX_FIELD_LENGTHS.kiln);
  if (!isValidISODate(record_date) || !truck_number || !wood_forest || !kiln_number) {
    return null;
  }
  return {
    id: raw.id,
    record_date,
    truck_number,
    wood_forest,
    kiln_number,
    wood_retreive: clampString(raw.wood_retreive, MAX_FIELD_LENGTHS.wood_retreive),
    remarks: clampString(raw.remarks, MAX_FIELD_LENGTHS.remarks),
    created_at: typeof raw.created_at === "string" ? raw.created_at : "",
  };
}

function createEmptyOptionsMap() {
  return { truck: [], forest: [], kiln: [], wood_retreive: [] };
}

function compareRecordsDesc(a, b) {
  const dateA = a.record_date || "";
  const dateB = b.record_date || "";
  if (dateA !== dateB) return dateB < dateA ? -1 : 1;
  const timeA = a.created_at || "";
  const timeB = b.created_at || "";
  if (timeA === timeB) return 0;
  return timeB < timeA ? -1 : 1;
}

// =============================================================================
// Initialization & String Hydration
// =============================================================================

function applyStrings() {
  document.title = STRINGS.appTitle;

  document.querySelectorAll("[data-str]").forEach((el) => {
    const key = el.getAttribute("data-str");
    if (key && typeof STRINGS[key] === "string") {
      el.textContent = STRINGS[key];
    }
  });

  if (dom.addRemarks) dom.addRemarks.placeholder = STRINGS.placeholderRemarks;
  if (dom.editRemarks) dom.editRemarks.placeholder = STRINGS.placeholderRemarks;
  if (dom.filterRemarks) dom.filterRemarks.placeholder = STRINGS.filterRemarksPlaceholder;

  if (dom.inputOptionTruck) dom.inputOptionTruck.placeholder = STRINGS.optionPlaceholderTruck;
  if (dom.inputOptionForest) dom.inputOptionForest.placeholder = STRINGS.optionPlaceholderForest;
  if (dom.inputOptionKiln) dom.inputOptionKiln.placeholder = STRINGS.optionPlaceholderKiln;
  if (dom.inputOptionWoodRetreive) {
    dom.inputOptionWoodRetreive.placeholder = STRINGS.optionPlaceholderWoodRetreive;
  }
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) to DD-MMM-YYYY (e.g., 20-Jan-2026).
 * Uses direct string parsing to prevent local timezone day shifts.
 */
function formatDisplayDate(isoDate) {
  if (!isoDate || typeof isoDate !== "string") return "";
  const cached = displayDateCache.get(isoDate);
  if (cached !== undefined) return cached;

  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;

  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = match[3];
  const monthName = STRINGS.monthNamesShort[monthIdx] || match[2];
  const formatted = `${day}-${monthName}-${year}`;
  displayDateCache.set(isoDate, formatted);
  return formatted;
}

function getNextSequentialId(items) {
  let maxId = 0;
  for (const item of items) {
    const num = Number(item?.id);
    if (Number.isInteger(num) && num > maxId) {
      maxId = num;
    }
  }
  return maxId + 1;
}

// =============================================================================
// Supabase REST Client & LocalStorage Fallback
// =============================================================================

async function supabaseRequest(path, options = {}) {
  const headers = {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`Supabase HTTP ${response.status}: ${errText}`);
    }

    if (response.status === 204) {
      return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timeoutId);
  }
}

function parseStoredOptions(rawOptions) {
  const result = createEmptyOptionsMap();
  if (!rawOptions || typeof rawOptions !== "object") return result;

  OPTION_CATEGORIES.forEach((category) => {
    const list = rawOptions[category];
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const value = clampString(item.value, MAX_FIELD_LENGTHS[category]);
      if (value) {
        result[category].push({ id: item.id, category, value });
      }
    });
  });
  return result;
}

function loadFromLocalStorage() {
  try {
    const rawRecords = localStorage.getItem(LOCAL_STORAGE_KEYS.records);
    const rawOptions = localStorage.getItem(LOCAL_STORAGE_KEYS.options);

    const parsedRecords = rawRecords ? JSON.parse(rawRecords) : [];
    const parsedOptions = rawOptions ? JSON.parse(rawOptions) : null;

    state.records = Array.isArray(parsedRecords)
      ? parsedRecords.map(sanitizeRecord).filter(Boolean)
      : [];
    state.options = parseStoredOptions(parsedOptions);
  } catch {
    state.records = [];
    state.options = createEmptyOptionsMap();
  }
}

function saveToLocalStorage() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEYS.records, JSON.stringify(state.records));
    localStorage.setItem(LOCAL_STORAGE_KEYS.options, JSON.stringify(state.options));
  } catch {
    // Ignore storage quota issues
  }
}

function setStorageMode(mode) {
  state.storageMode = mode;

  if (mode === "connecting") {
    if (dom.syncWarningBanner) dom.syncWarningBanner.hidden = true;
    if (dom.syncStatusText) {
      dom.syncStatusText.textContent = STRINGS.syncConnectingStatus;
      dom.syncStatusText.classList.remove("is-connected", "is-local");
      dom.syncStatusText.classList.add("is-connecting");
    }
  } else if (mode === "supabase") {
    if (dom.syncWarningBanner) dom.syncWarningBanner.hidden = true;
    if (dom.syncStatusText) {
      dom.syncStatusText.textContent = STRINGS.syncConnectedStatus;
      dom.syncStatusText.classList.remove("is-connecting", "is-local");
      dom.syncStatusText.classList.add("is-connected");
    }
  } else {
    if (dom.syncWarningBanner) dom.syncWarningBanner.hidden = false;
    if (dom.syncStatusText) {
      dom.syncStatusText.textContent = STRINGS.syncLocalStatus;
      dom.syncStatusText.classList.remove("is-connecting", "is-connected");
      dom.syncStatusText.classList.add("is-local");
    }
  }
}

async function loadInitialData(onProgress = null) {
  state.isLoading = true;
  setStorageMode("connecting");
  renderTable();

  if (onProgress) onProgress(15, STRINGS.reloadStepConnect);

  try {
    const recordsPromise = supabaseRequest(
      `${TABLES.records}?select=*&order=record_date.desc,created_at.desc`
    ).then((data) => {
      if (onProgress) onProgress(58, STRINGS.reloadStepRecords);
      return data;
    });

    const optionsPromise = supabaseRequest(`${TABLES.options}?select=*&order=created_at.asc`).then(
      (data) => {
        if (onProgress) onProgress(85, STRINGS.reloadStepOptions);
        return data;
      }
    );

    const [recordsData, optionsData] = await Promise.all([recordsPromise, optionsPromise]);

    state.records = Array.isArray(recordsData)
      ? recordsData.map(sanitizeRecord).filter(Boolean)
      : [];
    state.options = createEmptyOptionsMap();

    if (Array.isArray(optionsData)) {
      optionsData.forEach((item) => {
        if (item && isValidCategory(item.category)) {
          const value = clampString(item.value, MAX_FIELD_LENGTHS[item.category]);
          if (value) {
            state.options[item.category].push({
              id: item.id,
              category: item.category,
              value,
            });
          }
        }
      });
    }

    setStorageMode("supabase");
    // Mirror latest snapshot to localStorage for resilience
    saveToLocalStorage();
    return "supabase";
  } catch (err) {
    console.warn("Falling back to LocalStorage:", err);
    setStorageMode("local");
    loadFromLocalStorage();
    return "local";
  } finally {
    state.isLoading = false;
    renderAll();
  }
}

// =============================================================================
// Data Mutations (Records & Dropdown Options)
// =============================================================================

async function createRecord(payload) {
  if (state.storageMode === "supabase") {
    try {
      const inserted = await supabaseRequest(TABLES.records, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: payload,
      });
      const created = Array.isArray(inserted) ? inserted[0] : inserted;
      if (created) {
        state.records.unshift(created);
        saveToLocalStorage();
        return created;
      }
    } catch (err) {
      console.error("Supabase createRecord failed:", err);
      showToast(STRINGS.syncErrorSave, "error");
      throw err;
    }
  }

  const localRecord = {
    id: getNextSequentialId(state.records),
    ...payload,
    created_at: new Date().toISOString(),
  };
  state.records.unshift(localRecord);
  saveToLocalStorage();
  return localRecord;
}

async function updateRecord(id, payload) {
  if (state.storageMode === "supabase") {
    try {
      const updated = await supabaseRequest(`${TABLES.records}?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: payload,
      });
      const row = Array.isArray(updated) ? updated[0] : updated;
      const idx = state.records.findIndex((r) => String(r.id) === String(id));
      if (idx !== -1 && row) {
        state.records[idx] = row;
      }
      saveToLocalStorage();
      return row;
    } catch (err) {
      console.error("Supabase updateRecord failed:", err);
      showToast(STRINGS.syncErrorSave, "error");
      throw err;
    }
  }

  const idx = state.records.findIndex((r) => String(r.id) === String(id));
  if (idx !== -1) {
    state.records[idx] = { ...state.records[idx], ...payload };
    saveToLocalStorage();
    return state.records[idx];
  }
  return null;
}

async function deleteRecord(id) {
  if (state.storageMode === "supabase") {
    try {
      await supabaseRequest(`${TABLES.records}?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error("Supabase deleteRecord failed:", err);
      showToast(STRINGS.syncErrorSave, "error");
      throw err;
    }
  }

  state.records = state.records.filter((r) => String(r.id) !== String(id));
  saveToLocalStorage();
}

async function createOption(category, value) {
  if (!isValidCategory(category)) {
    throw new Error("Invalid option category");
  }

  if (state.storageMode === "supabase") {
    try {
      const inserted = await supabaseRequest(TABLES.options, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: { category, value },
      });
      const created = Array.isArray(inserted) ? inserted[0] : inserted;
      if (created) {
        state.options[category].push(created);
        saveToLocalStorage();
        return created;
      }
    } catch (err) {
      console.error("Supabase createOption failed:", err);
      showToast(STRINGS.syncErrorSave, "error");
      throw err;
    }
  }

  const allOptions = OPTION_CATEGORIES.flatMap((cat) => state.options[cat]);
  const localOpt = {
    id: getNextSequentialId(allOptions),
    category,
    value,
  };
  state.options[category].push(localOpt);
  saveToLocalStorage();
  return localOpt;
}

async function deleteOption(category, id) {
  if (!isValidCategory(category)) {
    throw new Error("Invalid option category");
  }

  if (state.storageMode === "supabase") {
    try {
      await supabaseRequest(`${TABLES.options}?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error("Supabase deleteOption failed:", err);
      showToast(STRINGS.syncErrorSave, "error");
      throw err;
    }
  }

  state.options[category] = state.options[category].filter((opt) => String(opt.id) !== String(id));
  saveToLocalStorage();
}

// =============================================================================
// Backup & Restore (JSON Export / Duplicate-Skipping Restore)
// =============================================================================

function getCreatedAtStamp(value) {
  if (!value || typeof value !== "string") return "";
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? "" : String(ms);
}

function getRecordBaseSignature(rec) {
  return [
    (rec.record_date || "").trim(),
    (rec.truck_number || "").trim(),
    (rec.wood_forest || "").trim(),
    (rec.kiln_number || "").trim(),
    (rec.wood_retreive || "").trim(),
    (rec.remarks || "").trim(),
  ].join("\u0000");
}

function handleDownloadBackup() {
  const optionsPayload = {};
  OPTION_CATEGORIES.forEach((category) => {
    optionsPayload[category] = state.options[category].map((opt) => ({
      id: opt.id,
      category,
      value: opt.value,
    }));
  });

  const backupPayload = {
    app: "lime-kiln-record",
    version: 1,
    exported_at: new Date().toISOString(),
    records: state.records.map((rec) => ({
      id: rec.id,
      record_date: rec.record_date || "",
      truck_number: rec.truck_number || "",
      wood_forest: rec.wood_forest || "",
      kiln_number: rec.kiln_number || "",
      wood_retreive: rec.wood_retreive || "",
      remarks: rec.remarks || "",
      created_at: rec.created_at || "",
    })),
    options: optionsPayload,
  };

  const jsonString = JSON.stringify(backupPayload, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `lime-kiln-record-backup-${getTodayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(
    STRINGS.msgBackupDownloaded.replace("{records}", String(state.records.length)),
    "success"
  );
}

function extractBackupOptions(rawOptions) {
  const result = [];

  if (Array.isArray(rawOptions)) {
    rawOptions.forEach((item) => {
      const category = typeof item?.category === "string" ? item.category.trim() : "";
      if (!isValidCategory(category)) return;
      const value = clampString(item?.value, MAX_FIELD_LENGTHS[category]);
      if (value) {
        result.push({ category, value });
      }
    });
  } else if (rawOptions && typeof rawOptions === "object") {
    OPTION_CATEGORIES.forEach((category) => {
      const list = rawOptions[category];
      if (!Array.isArray(list)) return;
      list.forEach((item) => {
        const rawVal = typeof item === "string" ? item : item?.value;
        const value = clampString(rawVal, MAX_FIELD_LENGTHS[category]);
        if (value) {
          result.push({ category, value });
        }
      });
    });
  }

  return result;
}

async function restoreFromBackupFile(file) {
  if (!file) return;

  if (file.size > MAX_BACKUP_FILE_BYTES) {
    showToast(STRINGS.msgRestoreFileTooLarge, "error");
    return;
  }

  let parsed;
  try {
    const text = await file.text();
    parsed = JSON.parse(text);
  } catch {
    showToast(STRINGS.msgRestoreInvalidFile, "error");
    return;
  }

  if (!parsed || typeof parsed !== "object") {
    showToast(STRINGS.msgRestoreInvalidFile, "error");
    return;
  }

  const hasRecordsProp = Array.isArray(parsed.records);
  const hasOptionsProp =
    Array.isArray(parsed.options) || (parsed.options && typeof parsed.options === "object");

  if (!hasRecordsProp && !hasOptionsProp) {
    showToast(STRINGS.msgRestoreInvalidFile, "error");
    return;
  }

  const incomingOptions = hasOptionsProp ? extractBackupOptions(parsed.options) : [];
  const incomingRecords = hasRecordsProp ? parsed.records : [];

  // 1. Deduplicate Dropdown Options (case-insensitive per category)
  const existingOptionKeys = {
    truck: new Set(state.options.truck.map((o) => (o.value || "").trim().toLowerCase())),
    forest: new Set(state.options.forest.map((o) => (o.value || "").trim().toLowerCase())),
    kiln: new Set(state.options.kiln.map((o) => (o.value || "").trim().toLowerCase())),
    wood_retreive: new Set(
      state.options.wood_retreive.map((o) => (o.value || "").trim().toLowerCase())
    ),
  };

  const optionsToInsert = [];
  let skippedCount = 0;

  incomingOptions.forEach(({ category, value }) => {
    const norm = value.toLowerCase();
    if (existingOptionKeys[category].has(norm)) {
      skippedCount += 1;
    } else {
      existingOptionKeys[category].add(norm);
      optionsToInsert.push({ category, value });
    }
  });

  // 2. Deduplicate Records against existing DB records
  const existingStrictKeys = new Set();
  const existingBaseKeys = new Set();

  state.records.forEach((rec) => {
    const baseKey = getRecordBaseSignature(rec);
    existingBaseKeys.add(baseKey);
    const stamp = getCreatedAtStamp(rec.created_at);
    if (stamp) {
      existingStrictKeys.add(`${baseKey}\u0000${stamp}`);
    }
  });

  const recordsToInsert = [];

  incomingRecords.forEach((raw) => {
    const cleaned = sanitizeRecord(raw);
    if (!cleaned) return;

    const normalized = {
      record_date: cleaned.record_date,
      truck_number: cleaned.truck_number,
      wood_forest: cleaned.wood_forest,
      kiln_number: cleaned.kiln_number,
      wood_retreive: cleaned.wood_retreive,
      remarks: cleaned.remarks,
    };

    const baseKey = getRecordBaseSignature(normalized);
    const stamp = getCreatedAtStamp(cleaned.created_at);
    const strictKey = stamp ? `${baseKey}\u0000${stamp}` : "";

    const isDuplicate = strictKey
      ? existingStrictKeys.has(strictKey)
      : existingBaseKeys.has(baseKey);

    if (isDuplicate) {
      skippedCount += 1;
      return;
    }

    existingBaseKeys.add(baseKey);
    if (strictKey) {
      existingStrictKeys.add(strictKey);
    }

    recordsToInsert.push(
      stamp ? { ...normalized, created_at: new Date(Number(stamp)).toISOString() } : normalized
    );
  });

  if (optionsToInsert.length === 0 && recordsToInsert.length === 0) {
    if (skippedCount > 0) {
      showToast(
        STRINGS.msgRestoreNothingNew.replace("{skipped}", String(skippedCount)),
        "info"
      );
    } else {
      showToast(STRINGS.msgRestoreInvalidFile, "error");
    }
    return;
  }

  // 3. Persist new options & records in chunks
  const CHUNK_SIZE = 100;
  let addedOptionsCount = 0;
  let addedRecordsCount = 0;

  if (state.storageMode === "supabase") {
    for (let i = 0; i < optionsToInsert.length; i += CHUNK_SIZE) {
      const chunk = optionsToInsert.slice(i, i + CHUNK_SIZE);
      const inserted = await supabaseRequest(TABLES.options, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: chunk,
      });
      if (Array.isArray(inserted)) {
        inserted.forEach((item) => {
          if (item && isValidCategory(item.category)) {
            state.options[item.category].push({
              id: item.id,
              category: item.category,
              value: item.value,
            });
            addedOptionsCount += 1;
          }
        });
      }
    }

    for (let i = 0; i < recordsToInsert.length; i += CHUNK_SIZE) {
      const chunk = recordsToInsert.slice(i, i + CHUNK_SIZE);
      const inserted = await supabaseRequest(TABLES.records, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: chunk,
      });
      if (Array.isArray(inserted)) {
        inserted.forEach((row) => {
          state.records.push(row);
          addedRecordsCount += 1;
        });
      }
    }
  } else {
    const allOpts = OPTION_CATEGORIES.flatMap((cat) => state.options[cat]);
    let nextOptId = getNextSequentialId(allOpts);
    optionsToInsert.forEach(({ category, value }) => {
      state.options[category].push({ id: nextOptId, category, value });
      nextOptId += 1;
      addedOptionsCount += 1;
    });

    let nextRecId = getNextSequentialId(state.records);
    recordsToInsert.forEach((rec) => {
      state.records.push({
        id: nextRecId,
        ...rec,
        created_at: rec.created_at || new Date().toISOString(),
      });
      nextRecId += 1;
      addedRecordsCount += 1;
    });
  }

  state.records.sort(compareRecordsDesc);

  saveToLocalStorage();
  state.currentPage = 1;
  renderAll();

  showToast(
    STRINGS.msgRestoreSuccess
      .replace("{addedRecords}", String(addedRecordsCount))
      .replace("{addedOptions}", String(addedOptionsCount))
      .replace("{skipped}", String(skippedCount)),
    "success"
  );
}

// =============================================================================
// Filtering & Sorting
// =============================================================================

function getFilteredAndSortedRecords() {
  const fDate = state.filters.date;
  const fDateStart = state.filters.dateStart;
  const fDateEnd = state.filters.dateEnd;
  const fTruckSet = state.filters.truck.length > 0 ? new Set(state.filters.truck) : null;
  const fForestSet = state.filters.forest.length > 0 ? new Set(state.filters.forest) : null;
  const fKilnSet = state.filters.kiln.length > 0 ? new Set(state.filters.kiln) : null;
  const fWoodRetreiveSet =
    state.filters.wood_retreive.length > 0 ? new Set(state.filters.wood_retreive) : null;
  const fRemarks = state.filters.remarks.trim().toLowerCase();

  const filtered = state.records.filter((rec) => {
    const recDate = rec.record_date || "";
    if (fDate && recDate !== fDate) return false;
    if (fDateStart && (!recDate || recDate < fDateStart)) return false;
    if (fDateEnd && (!recDate || recDate > fDateEnd)) return false;

    if (fTruckSet && !fTruckSet.has(rec.truck_number || "")) return false;
    if (fForestSet && !fForestSet.has(rec.wood_forest || "")) return false;
    if (fKilnSet && !fKilnSet.has(rec.kiln_number || "")) return false;
    if (fWoodRetreiveSet && !fWoodRetreiveSet.has(rec.wood_retreive || "")) return false;
    if (fRemarks && !(rec.remarks || "").toLowerCase().includes(fRemarks)) return false;

    return true;
  });

  const { column, direction } = state.sort;
  const multiplier = direction === "asc" ? 1 : -1;

  if (column === "record_date") {
    return filtered.sort((a, b) => {
      const valA = a.record_date || "";
      const valB = b.record_date || "";
      if (valA !== valB) {
        return (valA < valB ? -1 : 1) * multiplier;
      }
      const timeA = a.created_at || "";
      const timeB = b.created_at || "";
      if (timeA === timeB) return 0;
      return (timeA < timeB ? -1 : 1) * multiplier;
    });
  }

  return filtered.sort(
    (a, b) =>
      naturalCollator.compare((a[column] || "").toString(), (b[column] || "").toString()) *
      multiplier
  );
}

function hasActiveFilters() {
  return Boolean(
    state.filters.date.trim() ||
    state.filters.dateStart.trim() ||
    state.filters.dateEnd.trim() ||
    state.filters.truck.length > 0 ||
    state.filters.forest.length > 0 ||
    state.filters.kiln.length > 0 ||
    state.filters.wood_retreive.length > 0 ||
    state.filters.remarks.trim()
  );
}

// =============================================================================
// Rendering Functions
// =============================================================================

function renderAll() {
  renderDropdownSelects();
  renderFilterSelects();
  renderOptionManagers();
  renderSortIndicators();
  renderTable();
}

function sortOptionsAscending(items) {
  return [...items].sort((a, b) => naturalCollator.compare(a?.value || "", b?.value || ""));
}

function populateSelectElement(selectEl, items, placeholderText, preserveValue, extraValue = "") {
  if (!selectEl) return;

  const sortedItems = sortOptionsAscending(items);
  const currentValue = preserveValue ? selectEl.value : "";
  const fragment = document.createDocumentFragment();

  const placeholderOpt = document.createElement("option");
  placeholderOpt.value = "";
  placeholderOpt.textContent = placeholderText;
  fragment.appendChild(placeholderOpt);

  const valueSet = new Set();
  sortedItems.forEach((item) => {
    valueSet.add(item.value);
    const opt = document.createElement("option");
    opt.value = item.value;
    opt.textContent = item.value;
    fragment.appendChild(opt);
  });

  if (extraValue && !valueSet.has(extraValue)) {
    const legacyOpt = document.createElement("option");
    legacyOpt.value = extraValue;
    legacyOpt.textContent = extraValue;
    fragment.insertBefore(legacyOpt, placeholderOpt.nextSibling);
  }

  selectEl.textContent = "";
  selectEl.appendChild(fragment);

  if (extraValue) {
    selectEl.value = extraValue;
  } else if (preserveValue && valueSet.has(currentValue)) {
    selectEl.value = currentValue;
  }
}

function renderDropdownSelects() {
  populateSelectElement(dom.addTruck, state.options.truck, STRINGS.placeholderSelectTruck, true);
  populateSelectElement(dom.addForest, state.options.forest, STRINGS.placeholderSelectForest, true);
  populateSelectElement(dom.addKiln, state.options.kiln, STRINGS.placeholderSelectKiln, true);
  populateSelectElement(
    dom.addWoodRetreive,
    state.options.wood_retreive,
    STRINGS.placeholderSelectWoodRetreive,
    true
  );
}

function updateFilterTriggersUI() {
  Object.entries(filterTriggers).forEach(([key, btn]) => {
    if (!btn) return;
    const selected = state.filters[key] || [];
    const textEl = btn.querySelector(".filter-trigger-text");

    if (selected.length === 0) {
      if (textEl) textEl.textContent = STRINGS.filterAllOption;
      btn.classList.remove("is-filtered");
      btn.removeAttribute("title");
    } else if (selected.length === 1) {
      if (textEl) textEl.textContent = selected[0];
      btn.classList.add("is-filtered");
      btn.title = selected[0];
    } else {
      if (textEl) {
        textEl.textContent = STRINGS.filterSelectedCountTemplate.replace(
          "{count}",
          String(selected.length)
        );
      }
      btn.classList.add("is-filtered");
      btn.title = selected.join(", ");
    }
  });

  if (dom.filterDate) {
    dom.filterDate.classList.toggle("is-filtered", Boolean(state.filters.date));
  }
  if (dom.filterDateStart) {
    dom.filterDateStart.classList.toggle("is-filtered", Boolean(state.filters.dateStart));
  }
  if (dom.filterDateEnd) {
    dom.filterDateEnd.classList.toggle("is-filtered", Boolean(state.filters.dateEnd));
  }
  if (dom.filterRemarks) {
    dom.filterRemarks.classList.toggle("is-filtered", state.filters.remarks.trim().length > 0);
  }
}

function renderActiveFiltersBar() {
  if (!dom.activeFiltersBar || !dom.activeFiltersItems) return;

  const activeTags = [];

  if (state.filters.date.trim()) {
    activeTags.push({
      colLabel: STRINGS.colDate,
      valText: formatDisplayDate(state.filters.date.trim()),
      onClear: () => {
        state.filters.date = "";
        if (dom.filterDate) dom.filterDate.value = "";
        state.currentPage = 1;
        renderTable();
      },
    });
  } else if (state.filters.dateStart || state.filters.dateEnd) {
    const startText = state.filters.dateStart
      ? formatDisplayDate(state.filters.dateStart)
      : "—";
    const endText = state.filters.dateEnd
      ? formatDisplayDate(state.filters.dateEnd)
      : "—";
    activeTags.push({
      colLabel: STRINGS.colDate,
      valText: `${startText} ~ ${endText}`,
      onClear: () => {
        state.filters.dateStart = "";
        state.filters.dateEnd = "";
        if (dom.filterDateStart) {
          dom.filterDateStart.value = "";
          dom.filterDateStart.removeAttribute("max");
        }
        if (dom.filterDateEnd) {
          dom.filterDateEnd.value = "";
          dom.filterDateEnd.removeAttribute("min");
        }
        state.currentPage = 1;
        renderTable();
      },
    });
  }

  const multiCols = [
    { key: "truck", colLabel: STRINGS.colTruck },
    { key: "forest", colLabel: STRINGS.colForest },
    { key: "kiln", colLabel: STRINGS.colKiln },
    { key: "wood_retreive", colLabel: STRINGS.colWoodRetreive },
  ];

  multiCols.forEach(({ key, colLabel }) => {
    const selected = state.filters[key] || [];
    if (selected.length > 0) {
      activeTags.push({
        colLabel,
        valText: selected.join(", "),
        onClear: () => {
          state.filters[key] = [];
          if (state.activePopoverKey === key) {
            renderFilterPopoverList();
          }
          state.currentPage = 1;
          renderTable();
        },
      });
    }
  });

  if (state.filters.remarks.trim()) {
    activeTags.push({
      colLabel: STRINGS.colRemarks,
      valText: state.filters.remarks.trim(),
      onClear: () => {
        state.filters.remarks = "";
        if (dom.filterRemarks) dom.filterRemarks.value = "";
        state.currentPage = 1;
        renderTable();
      },
    });
  }

  if (activeTags.length === 0) {
    dom.activeFiltersBar.hidden = true;
    dom.activeFiltersItems.textContent = "";
    return;
  }

  const fragment = document.createDocumentFragment();
  activeTags.forEach(({ colLabel, valText, onClear }) => {
    const tag = document.createElement("span");
    tag.className = "active-filter-tag";

    const colSpan = document.createElement("span");
    colSpan.className = "active-filter-tag-col";
    colSpan.textContent = `${colLabel}:`;

    const valSpan = document.createElement("span");
    valSpan.className = "active-filter-tag-val";
    valSpan.textContent = valText;
    valSpan.title = valText;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "active-filter-remove";
    removeBtn.setAttribute("aria-label", `${STRINGS.btnClearFilters} ${colLabel}`);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", onClear);

    tag.appendChild(colSpan);
    tag.appendChild(valSpan);
    tag.appendChild(removeBtn);
    fragment.appendChild(tag);
  });

  dom.activeFiltersBar.hidden = false;
  dom.activeFiltersItems.textContent = "";
  dom.activeFiltersItems.appendChild(fragment);
}

function schedulePopoverPosition() {
  if (!state.activePopoverKey || popoverRafId) return;
  popoverRafId = requestAnimationFrame(() => {
    popoverRafId = 0;
    positionFilterPopover();
  });
}

function positionFilterPopover() {
  if (!dom.columnFilterPopover || !state.activePopoverKey) return;
  const triggerBtn = filterTriggers[state.activePopoverKey];
  if (!triggerBtn) return;

  const rect = triggerBtn.getBoundingClientRect();
  const popover = dom.columnFilterPopover;
  const margin = 12;
  const popoverWidth = Math.min(280, Math.max(220, rect.width + 48), window.innerWidth - margin * 2);
  popover.style.width = `${popoverWidth}px`;

  let left = rect.left;
  if (left + popoverWidth > window.innerWidth - margin) {
    left = window.innerWidth - margin - popoverWidth;
  }
  if (left < margin) left = margin;

  const popoverHeight = popover.offsetHeight || 300;
  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;

  let top = rect.bottom + 6;
  if (spaceBelow < popoverHeight && spaceAbove > spaceBelow) {
    top = Math.max(margin, rect.top - popoverHeight - 6);
  } else if (top + popoverHeight > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - margin - popoverHeight);
  }

  popover.style.left = `${Math.round(left)}px`;
  popover.style.top = `${Math.round(top)}px`;
}

function renderFilterPopoverList() {
  if (!dom.filterPopoverList || !state.activePopoverKey) return;
  const key = state.activePopoverKey;
  const entries = state.filterOptionsCache[key] || [];
  const selectedSet = new Set(state.filters[key] || []);

  dom.filterPopoverList.textContent = "";

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "filter-popover-empty";
    empty.textContent = STRINGS.optionEmptyList;
    dom.filterPopoverList.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  entries.forEach((entry) => {
    const isChecked = selectedSet.has(entry.value);
    const labelEl = document.createElement("label");
    labelEl.className = `filter-popover-option${isChecked ? " is-selected" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "filter-popover-checkbox";
    checkbox.value = entry.value;
    checkbox.checked = isChecked;

    checkbox.addEventListener("change", () => {
      const current = state.filters[key] || [];
      if (checkbox.checked) {
        if (!current.includes(entry.value)) {
          state.filters[key] = [...current, entry.value];
        }
      } else {
        state.filters[key] = current.filter((v) => v !== entry.value);
      }
      labelEl.classList.toggle("is-selected", checkbox.checked);
      state.currentPage = 1;
      renderTable();
    });

    const textSpan = document.createElement("span");
    textSpan.className = "filter-popover-option-label";
    textSpan.textContent = entry.label;
    textSpan.title = entry.label;

    labelEl.appendChild(checkbox);
    labelEl.appendChild(textSpan);
    fragment.appendChild(labelEl);
  });
  dom.filterPopoverList.appendChild(fragment);
}

function openFilterPopover(key) {
  if (!dom.columnFilterPopover) return;
  if (state.activePopoverKey === key && !dom.columnFilterPopover.hidden) {
    closeFilterPopover();
    return;
  }

  Object.entries(filterTriggers).forEach(([k, btn]) => {
    btn?.setAttribute("aria-expanded", k === key ? "true" : "false");
  });

  state.activePopoverKey = key;

  renderFilterPopoverList();
  dom.columnFilterPopover.hidden = false;
  positionFilterPopover();
}

function closeFilterPopover(restoreFocus = false) {
  if (!dom.columnFilterPopover || dom.columnFilterPopover.hidden) return;
  const prevKey = state.activePopoverKey;
  dom.columnFilterPopover.hidden = true;
  state.activePopoverKey = null;

  Object.values(filterTriggers).forEach((btn) => btn?.setAttribute("aria-expanded", "false"));

  if (restoreFocus && prevKey && filterTriggers[prevKey]) {
    filterTriggers[prevKey].focus();
  }
}

function renderFilterSelects() {
  // Truck, Forest, Kiln, Wood Retrieve filter options (ascending order)
  const buildCategoryEntries = (category, recordKey) => {
    const uniqueValues = new Set();
    state.options[category].forEach((opt) => {
      if (opt.value) uniqueValues.add(opt.value);
    });
    state.records.forEach((rec) => {
      if (rec[recordKey]) uniqueValues.add(rec[recordKey]);
    });
    return Array.from(uniqueValues)
      .sort(naturalCollator.compare)
      .map((val) => ({ value: val, label: val }));
  };

  state.filterOptionsCache.truck = buildCategoryEntries("truck", "truck_number");
  state.filterOptionsCache.forest = buildCategoryEntries("forest", "wood_forest");
  state.filterOptionsCache.kiln = buildCategoryEntries("kiln", "kiln_number");
  state.filterOptionsCache.wood_retreive = buildCategoryEntries("wood_retreive", "wood_retreive");

  // Prune any checked values that no longer exist
  ["truck", "forest", "kiln", "wood_retreive"].forEach((key) => {
    const validSet = new Set(state.filterOptionsCache[key].map((item) => item.value));
    state.filters[key] = (state.filters[key] || []).filter((val) => validSet.has(val));
  });

  updateFilterTriggersUI();
  if (state.activePopoverKey) {
    renderFilterPopoverList();
    positionFilterPopover();
  }
}

function renderOptionManagers() {
  const configs = [
    { category: "truck", listEl: dom.listOptionTruck, countEl: dom.countTruck },
    { category: "forest", listEl: dom.listOptionForest, countEl: dom.countForest },
    { category: "kiln", listEl: dom.listOptionKiln, countEl: dom.countKiln },
    {
      category: "wood_retreive",
      listEl: dom.listOptionWoodRetreive,
      countEl: dom.countWoodRetreive,
    },
  ];

  configs.forEach(({ category, listEl, countEl }) => {
    if (!listEl) return;
    const items = sortOptionsAscending(state.options[category]);

    if (countEl) {
      countEl.textContent = `${items.length} ${STRINGS.optionCountSuffix}`;
    }

    listEl.textContent = "";

    if (items.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "option-empty-item";
      emptyLi.textContent = STRINGS.optionEmptyList;
      listEl.appendChild(emptyLi);
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "option-list-item";

      const span = document.createElement("span");
      span.className = "option-item-value";
      span.textContent = item.value;
      span.title = item.value;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-outline btn-xs";
      delBtn.textContent = STRINGS.btnDeleteOption;
      delBtn.setAttribute("aria-label", `${STRINGS.btnDeleteOption} ${item.value}`);
      delBtn.addEventListener("click", () => {
        openConfirmModal(
          STRINGS.confirmDeleteOptionText.replace("{value}", item.value),
          async () => {
            await deleteOption(category, item.id);
            renderAll();
            showToast(STRINGS.msgOptionDeleted.replace("{value}", item.value), "success");
          }
        );
      });

      li.appendChild(span);
      li.appendChild(delBtn);
      fragment.appendChild(li);
    });
    listEl.appendChild(fragment);
  });
}

function renderSortIndicators() {
  sortButtons.forEach((btn) => {
    const col = btn.getAttribute("data-sort-col");
    if (col === state.sort.column) {
      btn.setAttribute("data-sort-dir", state.sort.direction);
    } else {
      btn.removeAttribute("data-sort-dir");
    }
  });
}

function renderTable() {
  if (!dom.recordsTbody) return;

  const filtersActive = hasActiveFilters();
  if (dom.clearFiltersBtn) dom.clearFiltersBtn.hidden = !filtersActive;
  if (dom.inlineClearFiltersBtn) dom.inlineClearFiltersBtn.hidden = !filtersActive;
  updateFilterTriggersUI();
  renderActiveFiltersBar();

  if (state.isLoading) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "table-state-cell";

    const box = document.createElement("div");
    box.className = "state-box";

    const skeleton = document.createElement("div");
    skeleton.className = "skeleton-bar";

    const desc = document.createElement("p");
    desc.className = "state-desc";
    desc.textContent = STRINGS.loadingRecordsText;

    box.appendChild(skeleton);
    box.appendChild(desc);
    td.appendChild(box);
    tr.appendChild(td);

    dom.recordsTbody.textContent = "";
    dom.recordsTbody.appendChild(tr);
    if (dom.recordsCountSummary) dom.recordsCountSummary.textContent = "";
    if (dom.tablePagination) dom.tablePagination.hidden = true;
    return;
  }

  const visibleRecords = getFilteredAndSortedRecords();

  if (dom.recordsCountSummary) {
    dom.recordsCountSummary.textContent = STRINGS.tableCountTemplate
      .replace("{total}", String(state.records.length))
      .replace("{filtered}", String(visibleRecords.length));
  }

  dom.recordsTbody.textContent = "";

  if (visibleRecords.length === 0) {
    if (dom.tablePagination) dom.tablePagination.hidden = true;
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "table-state-cell";

    const box = document.createElement("div");
    box.className = "state-box";

    const title = document.createElement("p");
    title.className = "state-title";
    title.textContent =
      state.records.length === 0 ? STRINGS.emptyStateTitle : STRINGS.filteredEmptyTitle;

    const desc = document.createElement("p");
    desc.className = "state-desc";
    desc.textContent =
      state.records.length === 0 ? STRINGS.emptyStateDesc : STRINGS.filteredEmptyDesc;

    box.appendChild(title);
    box.appendChild(desc);
    td.appendChild(box);
    tr.appendChild(td);
    dom.recordsTbody.appendChild(tr);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(visibleRecords.length / PAGE_SIZE));
  if (state.currentPage > totalPages) state.currentPage = totalPages;
  if (state.currentPage < 1) state.currentPage = 1;

  const startIndex = state.isPrinting ? 0 : (state.currentPage - 1) * PAGE_SIZE;
  const pageRecords = state.isPrinting
    ? visibleRecords
    : visibleRecords.slice(startIndex, startIndex + PAGE_SIZE);

  renderPagination(visibleRecords.length, totalPages, startIndex, pageRecords.length);

  const fragment = document.createDocumentFragment();

  pageRecords.forEach((record, index) => {
    const tr = document.createElement("tr");

    // 0. Sequential No Column (1, 2, 3, ...)
    const tdNo = document.createElement("td");
    tdNo.className = "tabular-cell col-no";
    tdNo.textContent = String(startIndex + index + 1);

    // 1. Date Column (DD-MMM-YYYY)
    const tdDate = document.createElement("td");
    tdDate.className = "tabular-cell col-date";
    tdDate.textContent = formatDisplayDate(record.record_date);

    // 2. Truck Number Column
    const tdTruck = document.createElement("td");
    tdTruck.className = "col-truck";
    tdTruck.textContent = record.truck_number || "";

    // 3. Wood Forest Column
    const tdForest = document.createElement("td");
    tdForest.className = "col-forest";
    tdForest.textContent = record.wood_forest || "";

    // 4. Kiln Number Column
    const tdKiln = document.createElement("td");
    tdKiln.className = "col-kiln";
    tdKiln.textContent = record.kiln_number || "";

    // 5. Wood Retrieve Column
    const tdWoodRetreive = document.createElement("td");
    tdWoodRetreive.className = "col-wood-retreive";
    tdWoodRetreive.textContent =
      record.wood_retreive && record.wood_retreive.trim() !== ""
        ? record.wood_retreive
        : STRINGS.emptyRemarksFallback;

    // 6. Remarks Column
    const tdRemarks = document.createElement("td");
    tdRemarks.className = "col-remarks remarks-text";
    tdRemarks.textContent =
      record.remarks && record.remarks.trim() !== ""
        ? record.remarks
        : STRINGS.emptyRemarksFallback;

    // 7. Actions Column (Hidden in Print — handled via tbody event delegation)
    const tdActions = document.createElement("td");
    tdActions.className = "col-actions row-actions-cell no-print";

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions-group";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary btn-xs";
    editBtn.dataset.action = "edit";
    editBtn.dataset.recordId = String(record.id);
    editBtn.textContent = STRINGS.btnEdit;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger-outline btn-xs";
    deleteBtn.dataset.action = "delete";
    deleteBtn.dataset.recordId = String(record.id);
    deleteBtn.textContent = STRINGS.btnDelete;

    actionsWrap.appendChild(editBtn);
    actionsWrap.appendChild(deleteBtn);
    tdActions.appendChild(actionsWrap);

    tr.appendChild(tdNo);
    tr.appendChild(tdDate);
    tr.appendChild(tdTruck);
    tr.appendChild(tdForest);
    tr.appendChild(tdKiln);
    tr.appendChild(tdWoodRetreive);
    tr.appendChild(tdRemarks);
    tr.appendChild(tdActions);

    fragment.appendChild(tr);
  });

  dom.recordsTbody.appendChild(fragment);
}

function getPaginationSequence(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push("...");
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

function renderPagination(totalItems, totalPages, startIndex, shownCount) {
  if (!dom.tablePagination || !dom.paginationInfo || !dom.paginationControls) return;

  if (state.isPrinting || totalItems <= PAGE_SIZE) {
    dom.tablePagination.hidden = true;
    dom.paginationControls.textContent = "";
    dom.paginationInfo.textContent = "";
    return;
  }

  dom.tablePagination.hidden = false;
  const startNum = startIndex + 1;
  const endNum = startIndex + shownCount;

  dom.paginationInfo.textContent = STRINGS.paginationSummaryTemplate
    .replace("{page}", String(state.currentPage))
    .replace("{totalPages}", String(totalPages))
    .replace("{start}", String(startNum))
    .replace("{end}", String(endNum))
    .replace("{total}", String(totalItems));

  const fragment = document.createDocumentFragment();

  // Previous Button
  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "btn btn-secondary btn-xs page-btn";
  prevBtn.textContent = STRINGS.btnPrevPage;
  prevBtn.disabled = state.currentPage <= 1;
  prevBtn.dataset.page = String(state.currentPage - 1);
  fragment.appendChild(prevBtn);

  // Page Number Buttons
  getPaginationSequence(state.currentPage, totalPages).forEach((entry) => {
    if (entry === "...") {
      const span = document.createElement("span");
      span.className = "page-ellipsis";
      span.textContent = "…";
      fragment.appendChild(span);
      return;
    }

    const pageBtn = document.createElement("button");
    pageBtn.type = "button";
    pageBtn.className = `btn btn-secondary btn-xs page-btn${entry === state.currentPage ? " is-active" : ""}`;
    pageBtn.textContent = String(entry);
    pageBtn.dataset.page = String(entry);
    if (entry === state.currentPage) {
      pageBtn.setAttribute("aria-current", "page");
    }
    fragment.appendChild(pageBtn);
  });

  // Next Button
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "btn btn-secondary btn-xs page-btn";
  nextBtn.textContent = STRINGS.btnNextPage;
  nextBtn.disabled = state.currentPage >= totalPages;
  nextBtn.dataset.page = String(state.currentPage + 1);
  fragment.appendChild(nextBtn);

  dom.paginationControls.textContent = "";
  dom.paginationControls.appendChild(fragment);
}

// =============================================================================
// Modals (Edit & Delete Confirmation)
// =============================================================================

function openEditModal(record) {
  if (!dom.editModal) return;

  dom.editId.value = record.id;
  dom.editDate.value = record.record_date || getTodayISO();
  dom.editRemarks.value = record.remarks || "";

  populateSelectElement(
    dom.editTruck,
    state.options.truck,
    STRINGS.placeholderSelectTruck,
    false,
    record.truck_number
  );
  populateSelectElement(
    dom.editForest,
    state.options.forest,
    STRINGS.placeholderSelectForest,
    false,
    record.wood_forest
  );
  populateSelectElement(
    dom.editKiln,
    state.options.kiln,
    STRINGS.placeholderSelectKiln,
    false,
    record.kiln_number
  );
  populateSelectElement(
    dom.editWoodRetreive,
    state.options.wood_retreive,
    STRINGS.placeholderSelectWoodRetreive,
    false,
    record.wood_retreive
  );

  dom.editModal.hidden = false;
  dom.editDate.focus();
}

function closeEditModal() {
  if (dom.editModal) {
    dom.editModal.hidden = true;
  }
}

function openConfirmModal(message, onConfirm) {
  if (!dom.confirmModal) return;
  dom.confirmMessage.textContent = message;
  state.pendingConfirmAction = onConfirm;
  dom.confirmModal.hidden = false;
  dom.confirmModalProceed.focus();
}

function closeConfirmModal() {
  if (dom.confirmModal) {
    dom.confirmModal.hidden = true;
  }
  state.pendingConfirmAction = null;
}

// =============================================================================
// Print / PDF Preparation
// =============================================================================

function preparePrintReport() {
  const visibleRecords = getFilteredAndSortedRecords();

  if (dom.printGeneratedDate) {
    dom.printGeneratedDate.textContent = formatDisplayDate(getTodayISO());
  }

  if (dom.printRecordCount) {
    dom.printRecordCount.textContent = String(visibleRecords.length);
  }

  if (dom.printActiveFilters) {
    const activeParts = [];
    if (state.filters.date.trim()) {
      activeParts.push(`${STRINGS.colDate}: ${formatDisplayDate(state.filters.date.trim())}`);
    } else if (state.filters.dateStart || state.filters.dateEnd) {
      const startText = state.filters.dateStart
        ? formatDisplayDate(state.filters.dateStart)
        : "—";
      const endText = state.filters.dateEnd
        ? formatDisplayDate(state.filters.dateEnd)
        : "—";
      activeParts.push(`${STRINGS.colDate}: ${startText} ~ ${endText}`);
    }
    if (state.filters.truck.length > 0) {
      activeParts.push(`${STRINGS.colTruck}: ${state.filters.truck.join(", ")}`);
    }
    if (state.filters.forest.length > 0) {
      activeParts.push(`${STRINGS.colForest}: ${state.filters.forest.join(", ")}`);
    }
    if (state.filters.kiln.length > 0) {
      activeParts.push(`${STRINGS.colKiln}: ${state.filters.kiln.join(", ")}`);
    }
    if (state.filters.wood_retreive.length > 0) {
      activeParts.push(
        `${STRINGS.colWoodRetreive}: ${state.filters.wood_retreive.join(", ")}`
      );
    }
    if (state.filters.remarks.trim()) {
      activeParts.push(`${STRINGS.colRemarks}: ${state.filters.remarks.trim()}`);
    }

    dom.printActiveFilters.textContent =
      activeParts.length > 0 ? activeParts.join(" | ") : STRINGS.printNoFiltersText;
  }
}

function handlePrintPdf() {
  state.isPrinting = true;
  preparePrintReport();
  renderTable();
  window.print();
}

// =============================================================================
// Helpers & Notifications
// =============================================================================

function renderReloadProgress(percent) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (dom.reloadPercentText) dom.reloadPercentText.textContent = `${clamped}%`;
  if (dom.reloadProgressFill) dom.reloadProgressFill.style.width = `${clamped}%`;
  if (dom.reloadProgressbar) dom.reloadProgressbar.setAttribute("aria-valuenow", String(clamped));
}

function setReloadProgressTarget(targetPercent, stepText) {
  reloadTargetPercent = Math.max(reloadTargetPercent, Math.min(100, targetPercent));
  if (stepText && dom.reloadStepText) {
    dom.reloadStepText.textContent = stepText;
  }
  if (!reloadAnimRafId) {
    const step = () => {
      const diff = reloadTargetPercent - reloadVisualPercent;
      if (diff <= 0.6) {
        reloadVisualPercent = reloadTargetPercent;
        renderReloadProgress(reloadVisualPercent);
        reloadAnimRafId = 0;
        return;
      }
      reloadVisualPercent += Math.max(1.2, diff * 0.22);
      renderReloadProgress(reloadVisualPercent);
      reloadAnimRafId = requestAnimationFrame(step);
    };
    reloadAnimRafId = requestAnimationFrame(step);
  }
}

async function handleReloadWithProgress() {
  if (isReloading) return;
  isReloading = true;
  closeFilterPopover();

  if (reloadAnimRafId) {
    cancelAnimationFrame(reloadAnimRafId);
    reloadAnimRafId = 0;
  }
  reloadVisualPercent = 0;
  reloadTargetPercent = 0;
  renderReloadProgress(0);

  if (dom.headerReloadBtn) {
    dom.headerReloadBtn.disabled = true;
    dom.headerReloadBtn.classList.add("is-reloading");
  }
  if (dom.reloadOverlay) {
    dom.reloadOverlay.classList.remove("is-closing");
    dom.reloadOverlay.hidden = false;
  }

  try {
    setReloadProgressTarget(12, STRINGS.reloadStepConnect);

    // Check for updated service worker / assets in parallel
    const swPromise =
      "serviceWorker" in navigator
        ? navigator.serviceWorker
            .getRegistration()
            .then((reg) => reg?.update())
            .catch(() => {})
        : Promise.resolve();

    const [mode] = await Promise.all([
      loadInitialData((pct, label) => setReloadProgressTarget(pct, label)),
      swPromise,
    ]);

    const finalLabel = mode === "supabase" ? STRINGS.reloadStepDone : STRINGS.reloadStepOffline;
    setReloadProgressTarget(100, finalLabel);
    renderReloadProgress(100);
    await new Promise((resolve) => window.setTimeout(resolve, 360));

    if (mode === "supabase") {
      showToast(STRINGS.msgReloadComplete, "success");
    }
  } finally {
    if (reloadAnimRafId) {
      cancelAnimationFrame(reloadAnimRafId);
      reloadAnimRafId = 0;
    }
    if (dom.reloadOverlay) {
      dom.reloadOverlay.classList.add("is-closing");
      window.setTimeout(() => {
        if (dom.reloadOverlay) {
          dom.reloadOverlay.hidden = true;
          dom.reloadOverlay.classList.remove("is-closing");
        }
      }, 220);
    }
    if (dom.headerReloadBtn) {
      dom.headerReloadBtn.disabled = false;
      dom.headerReloadBtn.classList.remove("is-reloading");
    }
    isReloading = false;
  }
}

function showToast(message, type = "info") {
  if (!dom.toastContainer) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "success" ? "toast-success" : type === "error" ? "toast-error" : ""}`;
  toast.textContent = message;

  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3400);
}

// =============================================================================
// Event Listeners
// =============================================================================

function bindEvents() {
  // Add Record Form Submit
  dom.addRecordForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const record_date = dom.addDate.value.trim();
    const truck_number = clampString(dom.addTruck.value, MAX_FIELD_LENGTHS.truck);
    const wood_forest = clampString(dom.addForest.value, MAX_FIELD_LENGTHS.forest);
    const kiln_number = clampString(dom.addKiln.value, MAX_FIELD_LENGTHS.kiln);
    const wood_retreive = clampString(dom.addWoodRetreive.value, MAX_FIELD_LENGTHS.wood_retreive);
    const remarks = clampString(dom.addRemarks.value, MAX_FIELD_LENGTHS.remarks);

    if (!record_date || !truck_number || !wood_forest || !kiln_number) {
      showToast(STRINGS.msgFillRequiredFields, "error");
      return;
    }
    if (!isValidISODate(record_date)) {
      showToast(STRINGS.msgInvalidDate, "error");
      return;
    }

    dom.addSubmitBtn.disabled = true;
    try {
      await createRecord({
        record_date,
        truck_number,
        wood_forest,
        kiln_number,
        wood_retreive,
        remarks,
      });

      dom.addWoodRetreive.value = "";
      dom.addRemarks.value = "";

      renderFilterSelects();
      renderTable();
      showToast(STRINGS.msgRecordAdded, "success");
    } finally {
      dom.addSubmitBtn.disabled = false;
    }
  });

  // Single Date Filter
  dom.filterDate?.addEventListener("change", () => {
    state.filters.date = dom.filterDate.value || "";
    if (state.filters.date) {
      state.filters.dateStart = "";
      state.filters.dateEnd = "";
      if (dom.filterDateStart) {
        dom.filterDateStart.value = "";
        dom.filterDateStart.removeAttribute("max");
      }
      if (dom.filterDateEnd) {
        dom.filterDateEnd.value = "";
        dom.filterDateEnd.removeAttribute("min");
      }
    }
    state.currentPage = 1;
    renderTable();
  });

  // Delegated Row Actions (Edit & Delete) — single listener instead of per-row closures
  dom.recordsTbody?.addEventListener("click", (e) => {
    const btn = e.target instanceof Element ? e.target.closest("button[data-action]") : null;
    if (!btn) return;
    const action = btn.dataset.action;
    const recordId = btn.dataset.recordId;
    if (!recordId) return;

    const record = state.records.find((r) => String(r.id) === recordId);
    if (!record) return;

    if (action === "edit") {
      openEditModal(record);
    } else if (action === "delete") {
      openConfirmModal(STRINGS.confirmDeleteRecordText, async () => {
        await deleteRecord(record.id);
        renderFilterSelects();
        renderTable();
        showToast(STRINGS.msgRecordDeleted, "success");
      });
    }
  });

  // Delegated Pagination Controls
  dom.paginationControls?.addEventListener("click", (e) => {
    const btn = e.target instanceof Element ? e.target.closest("button[data-page]") : null;
    if (!btn || btn.disabled) return;
    const targetPage = Number(btn.dataset.page);
    if (!Number.isInteger(targetPage) || targetPage < 1 || targetPage === state.currentPage) {
      return;
    }
    state.currentPage = targetPage;
    renderTable();
  });

  // Remarks Textbox Search Filter (debounced for smoother typing on large datasets)
  dom.filterRemarks?.addEventListener("input", () => {
    clearTimeout(remarksDebounceId);
    const nextValue = dom.filterRemarks.value || "";
    remarksDebounceId = window.setTimeout(() => {
      state.filters.remarks = nextValue;
      state.currentPage = 1;
      renderTable();
    }, 120);
  });

  // Checkbox Dropdown Filter Triggers (Truck, Forest, Kiln, Wood Retrieve)
  Object.entries(filterTriggers).forEach(([key, triggerBtn]) => {
    triggerBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      openFilterPopover(key);
    });
  });

  dom.filterPopoverClear?.addEventListener("click", () => {
    if (!state.activePopoverKey) return;
    state.filters[state.activePopoverKey] = [];
    renderFilterPopoverList();
    state.currentPage = 1;
    renderTable();
  });

  dom.filterPopoverDone?.addEventListener("click", () => {
    closeFilterPopover(true);
  });

  // Close popover when clicking outside or scrolling table horizontally
  document.addEventListener("click", (e) => {
    if (!dom.columnFilterPopover || dom.columnFilterPopover.hidden) return;
    const target = e.target;
    if (!(target instanceof Node)) return;
    if (dom.columnFilterPopover.contains(target)) return;
    if (target instanceof Element && target.closest(".filter-dropdown-trigger")) return;
    closeFilterPopover();
  });

  dom.tableScrollWrap?.addEventListener("scroll", schedulePopoverPosition, { passive: true });
  window.addEventListener("resize", schedulePopoverPosition, { passive: true });
  window.addEventListener("scroll", schedulePopoverPosition, { passive: true });

  // Date Range Filters (Start Date & End Date)
  const handleDateRangeChange = () => {
    const startVal = dom.filterDateStart?.value || "";
    const endVal = dom.filterDateEnd?.value || "";

    state.filters.dateStart = startVal;
    state.filters.dateEnd = endVal;

    if (dom.filterDateEnd) {
      if (startVal) dom.filterDateEnd.min = startVal;
      else dom.filterDateEnd.removeAttribute("min");
    }
    if (dom.filterDateStart) {
      if (endVal) dom.filterDateStart.max = endVal;
      else dom.filterDateStart.removeAttribute("max");
    }

    if ((startVal || endVal) && dom.filterDate) {
      state.filters.date = "";
      dom.filterDate.value = "";
    }

    state.currentPage = 1;
    renderTable();
  };

  dom.filterDateStart?.addEventListener("change", handleDateRangeChange);
  dom.filterDateEnd?.addEventListener("change", handleDateRangeChange);

  const clearAllFilters = () => {
    clearTimeout(remarksDebounceId);
    state.filters = {
      date: "",
      dateStart: "",
      dateEnd: "",
      truck: [],
      forest: [],
      kiln: [],
      wood_retreive: [],
      remarks: "",
    };
    if (dom.filterDate) dom.filterDate.value = "";
    if (dom.filterRemarks) dom.filterRemarks.value = "";
    if (dom.filterDateStart) {
      dom.filterDateStart.value = "";
      dom.filterDateStart.removeAttribute("max");
    }
    if (dom.filterDateEnd) {
      dom.filterDateEnd.value = "";
      dom.filterDateEnd.removeAttribute("min");
    }
    if (state.activePopoverKey) {
      renderFilterPopoverList();
    }
    state.currentPage = 1;
    renderTable();
  };

  dom.clearFiltersBtn?.addEventListener("click", clearAllFilters);
  dom.inlineClearFiltersBtn?.addEventListener("click", clearAllFilters);

  // Column Sorting
  sortButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const col = btn.getAttribute("data-sort-col");
      if (!col) return;

      if (state.sort.column === col) {
        state.sort.direction = state.sort.direction === "asc" ? "desc" : "asc";
      } else {
        state.sort.column = col;
        state.sort.direction = col === "record_date" ? "desc" : "asc";
      }

      state.currentPage = 1;
      renderSortIndicators();
      renderTable();
    });
  });

  // Dropdown Options Management Forms (Under Table)
  document.querySelectorAll(".option-add-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const category = form.getAttribute("data-category");
      const input = form.querySelector("input");
      const submitBtn = form.querySelector('button[type="submit"]');
      if (!isValidCategory(category) || !input) return;

      const value = clampString(input.value, MAX_FIELD_LENGTHS[category]);
      if (!value) {
        showToast(STRINGS.msgEnterOptionValue, "error");
        input.focus();
        return;
      }

      const exists = state.options[category].some(
        (opt) => opt.value.toLowerCase() === value.toLowerCase()
      );
      if (exists) {
        showToast(STRINGS.msgDuplicateOption.replace("{value}", value), "error");
        input.focus();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      try {
        await createOption(category, value);
        input.value = "";
        renderAll();
        showToast(STRINGS.msgOptionAdded.replace("{value}", value), "success");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  });

  // Edit Record Modal Events
  dom.editForm?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = dom.editId.value;
    const record_date = dom.editDate.value.trim();
    const truck_number = clampString(dom.editTruck.value, MAX_FIELD_LENGTHS.truck);
    const wood_forest = clampString(dom.editForest.value, MAX_FIELD_LENGTHS.forest);
    const kiln_number = clampString(dom.editKiln.value, MAX_FIELD_LENGTHS.kiln);
    const wood_retreive = clampString(dom.editWoodRetreive.value, MAX_FIELD_LENGTHS.wood_retreive);
    const remarks = clampString(dom.editRemarks.value, MAX_FIELD_LENGTHS.remarks);

    if (!id || !record_date || !truck_number || !wood_forest || !kiln_number) {
      showToast(STRINGS.msgFillRequiredFields, "error");
      return;
    }
    if (!isValidISODate(record_date)) {
      showToast(STRINGS.msgInvalidDate, "error");
      return;
    }

    const saveBtn = document.getElementById("edit-record-save");
    if (saveBtn) saveBtn.disabled = true;
    try {
      await updateRecord(id, {
        record_date,
        truck_number,
        wood_forest,
        kiln_number,
        wood_retreive,
        remarks,
      });
      closeEditModal();
      renderFilterSelects();
      renderTable();
      showToast(STRINGS.msgRecordUpdated, "success");
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  dom.editModalClose?.addEventListener("click", closeEditModal);
  dom.editModalCancel?.addEventListener("click", closeEditModal);
  dom.editModal?.addEventListener("click", (e) => {
    if (e.target === dom.editModal) closeEditModal();
  });

  // Confirm Delete Modal Events
  dom.confirmModalProceed?.addEventListener("click", async () => {
    if (typeof state.pendingConfirmAction !== "function") return;
    dom.confirmModalProceed.disabled = true;
    try {
      await state.pendingConfirmAction();
      closeConfirmModal();
    } finally {
      dom.confirmModalProceed.disabled = false;
    }
  });

  dom.confirmModalClose?.addEventListener("click", closeConfirmModal);
  dom.confirmModalCancel?.addEventListener("click", closeConfirmModal);
  dom.confirmModal?.addEventListener("click", (e) => {
    if (e.target === dom.confirmModal) closeConfirmModal();
  });

  // Close Modals / Filter Popover on Escape Key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (dom.columnFilterPopover && !dom.columnFilterPopover.hidden) closeFilterPopover(true);
      if (dom.editModal && !dom.editModal.hidden) closeEditModal();
      if (dom.confirmModal && !dom.confirmModal.hidden) closeConfirmModal();
    }
  });

  // Header Page Reload (with percentage progress animation) & Table Print as PDF Buttons
  dom.headerReloadBtn?.addEventListener("click", handleReloadWithProgress);
  dom.tablePrintBtn?.addEventListener("click", handlePrintPdf);
  window.addEventListener("beforeprint", () => {
    state.isPrinting = true;
    preparePrintReport();
    renderTable();
  });
  window.addEventListener("afterprint", () => {
    state.isPrinting = false;
    renderTable();
  });

  // Collapsible Sections Toggle (Options & Backup/Restore)
  const bindCollapsibleToggle = (btn, body, label) => {
    btn?.addEventListener("click", () => {
      if (!body) return;
      const isHidden = body.hidden;
      body.hidden = !isHidden;
      btn.setAttribute("aria-expanded", isHidden ? "true" : "false");
      if (label) {
        label.textContent = isHidden ? STRINGS.btnCollapseOptions : STRINGS.btnExpandOptions;
      }
    });
  };
  bindCollapsibleToggle(dom.toggleOptionsBtn, dom.manageOptionsBody, dom.toggleOptionsLabel);
  bindCollapsibleToggle(dom.toggleBackupBtn, dom.backupRestoreBody, dom.toggleBackupLabel);

  // Backup Download & File Restore Actions
  dom.downloadBackupBtn?.addEventListener("click", handleDownloadBackup);

  dom.restoreBackupBtn?.addEventListener("click", () => {
    dom.restoreFileInput?.click();
  });

  dom.restoreFileInput?.addEventListener("change", async () => {
    const file = dom.restoreFileInput?.files?.[0];
    if (!file) return;

    if (dom.restoreBackupBtn) dom.restoreBackupBtn.disabled = true;
    if (dom.restoreBackupLabel) dom.restoreBackupLabel.textContent = STRINGS.btnRestoringBackup;

    try {
      await restoreFromBackupFile(file);
    } catch (err) {
      console.error("Restore failed:", err);
      showToast(STRINGS.msgRestoreError, "error");
    } finally {
      if (dom.restoreFileInput) dom.restoreFileInput.value = "";
      if (dom.restoreBackupBtn) dom.restoreBackupBtn.disabled = false;
      if (dom.restoreBackupLabel) dom.restoreBackupLabel.textContent = STRINGS.btnRestoreBackup;
    }
  });

  // Retry Supabase Connection
  dom.retrySyncBtn?.addEventListener("click", () => {
    loadInitialData();
  });
}

// =============================================================================
// Bootstrap
// =============================================================================

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}

function init() {
  applyStrings();
  if (dom.addDate) {
    dom.addDate.value = getTodayISO();
  }
  bindEvents();
  registerServiceWorker();
  loadInitialData();
}

init();
