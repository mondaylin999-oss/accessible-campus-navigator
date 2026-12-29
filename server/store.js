import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, "..", "data");
export const CAMPUS_PATH = path.join(DATA_DIR, "campus.json");
export const REPORTS_PATH = path.join(DATA_DIR, "runtime-reports.json");

export function readCampus() {
  return JSON.parse(fs.readFileSync(CAMPUS_PATH, "utf8"));
}

export function loadReports() {
  if (!fs.existsSync(REPORTS_PATH)) {
    const seed = readCampus().seedReports ?? [];
    saveReports(seed);
    return seed;
  }
  return JSON.parse(fs.readFileSync(REPORTS_PATH, "utf8"));
}

export function saveReports(reports) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${REPORTS_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(reports, null, 2));
  fs.renameSync(tmp, REPORTS_PATH);
}

export function resetReports() {
  const seed = JSON.parse(JSON.stringify(readCampus().seedReports ?? []));
  saveReports(seed);
  return seed;
}

export function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
