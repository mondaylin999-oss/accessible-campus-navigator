import express from "express";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readCampus, loadReports, saveReports, resetReports, newId } from "./store.js";
import { findRoute, NEEDS } from "./routing.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT || 4311);
const DEV = process.argv.includes("--dev");
const REPORT_KINDS = new Set(["broken-lift", "blocked-ramp", "blocked-path", "other"]);

const app = express();
app.use(express.json({ limit: "100kb" }));

function bad(res, message, status = 400) {
  return res.status(status).json({ error: message });
}

function payload() {
  const campus = readCampus();
  return {
    campus: campus.campus,
    nodes: campus.nodes,
    edges: campus.edges,
    reports: loadReports(),
    practiceNotice:
      "Practice build and idea plan only. Not a submission. ASIA Hackathon rules prohibit pre-built projects.",
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "accessible-campus-navigator", practiceBuild: true });
});

app.get("/api/campus", (_req, res) => {
  res.json(payload());
});

app.post("/api/route", (req, res) => {
  try {
    const campus = readCampus();
    const route = findRoute(campus, loadReports(), {
      from: req.body?.from,
      to: req.body?.to,
      need: req.body?.need || "standard",
    });
    res.json(route);
  } catch (error) {
    bad(res, error instanceof Error ? error.message : "route failed");
  }
});

app.post("/api/reports", (req, res) => {
  const campus = readCampus();
  const body = req.body || {};
  if (!REPORT_KINDS.has(body.kind)) return bad(res, "kind must be broken-lift, blocked-ramp, blocked-path, or other");
  if (body.edgeId && !campus.edges.some((edge) => edge.id === body.edgeId)) return bad(res, "unknown edgeId");
  if (body.nodeId && !campus.nodes.some((node) => node.id === body.nodeId)) return bad(res, "unknown nodeId");
  if (!body.edgeId && !body.nodeId) return bad(res, "edgeId or nodeId is required");
  const title = String(body.title || "").trim();
  if (!title) return bad(res, "title is required");

  const reports = loadReports();
  const report = {
    id: newId("report"),
    edgeId: body.edgeId || null,
    nodeId: body.nodeId || null,
    kind: body.kind,
    title: title.slice(0, 80),
    detail: String(body.detail || "").slice(0, 280),
    status: "open",
    createdAt: new Date().toISOString(),
  };
  reports.unshift(report);
  saveReports(reports);
  res.status(201).json({ report, campus: payload() });
});

app.post("/api/reports/:id/resolve", (req, res) => {
  const reports = loadReports();
  const report = reports.find((item) => item.id === req.params.id);
  if (!report) return bad(res, "report not found", 404);
  report.status = "resolved";
  saveReports(reports);
  res.json(payload());
});

app.post("/api/reset", (_req, res) => {
  resetReports();
  res.json(payload());
});

if (DEV) {
  spawn("npx", ["vite", "--host", "127.0.0.1", "--port", "5174"], {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
} else if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(DIST, "index.html"));
  });
}

app.listen(PORT, "0.0.0.0", () => {
  loadReports();
  console.log(`Accessible Campus Navigator (practice build) on http://127.0.0.1:${PORT}`);
});

export { NEEDS };
