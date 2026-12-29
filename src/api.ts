import type { AccessNeed, CampusPayload, RouteResult } from "./types";

async function parse<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data as T;
}

export function getCampus() {
  return fetch("/api/campus").then((response) => parse<CampusPayload>(response));
}

export function findRoute(body: { from: string; to: string; need: AccessNeed }) {
  return fetch("/api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((response) => parse<RouteResult>(response));
}

export function postReport(body: {
  kind: string;
  edgeId: string;
  nodeId: string;
  title: string;
  detail: string;
}) {
  return fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then((response) => parse<{ campus: CampusPayload }>(response));
}

export function resolveReport(id: string) {
  return fetch(`/api/reports/${id}/resolve`, { method: "POST" }).then((response) => parse<CampusPayload>(response));
}

export function resetCampus() {
  return fetch("/api/reset", { method: "POST" }).then((response) => parse<CampusPayload>(response));
}
