import type { Application } from "../domain/application";
import { normalizeApplication } from "../domain/application";

const STORAGE_KEY = "shukatsu-board-companies-v1";
const STORAGE_VERSION = 2;

type StorageEnvelope = {
  version: number;
  applications: unknown[];
};

export function loadApplications(): Application[] | null {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return null;

  const parsed = JSON.parse(saved) as unknown;
  const rows = Array.isArray(parsed)
    ? parsed
    : isStorageEnvelope(parsed)
      ? parsed.applications
      : [];

  return rows
    .map(normalizeApplication)
    .filter((application): application is Application => application !== null);
}

export function saveApplications(applications: Application[]) {
  const payload: StorageEnvelope = {
    version: STORAGE_VERSION,
    applications,
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function isStorageEnvelope(value: unknown): value is StorageEnvelope {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<StorageEnvelope>;
  return typeof candidate.version === "number" && Array.isArray(candidate.applications);
}
