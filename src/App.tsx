import { FormEvent, useEffect, useMemo, useState } from "react";
import { findRoute, getCampus, postReport, resetCampus, resolveReport } from "./api";
import type { AccessNeed, CampusPayload, RouteResult } from "./types";

const NEEDS: Array<{ id: AccessNeed; label: string }> = [
  { id: "wheelchair", label: "Wheelchair or step-free" },
  { id: "low-vision", label: "Low vision" },
  { id: "temporary-injury", label: "Temporary injury" },
  { id: "standard", label: "Shortest standard route" },
];

const MAP_LABELS: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {
  "main-gate": { dx: 2.6, dy: 1.1, anchor: "start" },
  admin: { dx: 2.6, dy: 1.2, anchor: "start" },
  library: { dx: -2.5, dy: 3.9, anchor: "end" },
  science: { dx: 2.6, dy: -1.5, anchor: "start" },
  union: { dx: 2.6, dy: -1.5, anchor: "start" },
  hostel: { dx: 2.6, dy: 1.1, anchor: "start" },
  sports: { dx: -2.6, dy: 3.8, anchor: "end" },
  clinic: { dx: 2.6, dy: 3.9, anchor: "start" },
  cafeteria: { dx: 2.6, dy: 3.8, anchor: "start" },
  lecture: { dx: -2.6, dy: -1.8, anchor: "end" },
  "ramp-plaza": { dx: -2.5, dy: 3.8, anchor: "end" },
  "garden-path": { dx: 2.6, dy: 1.1, anchor: "start" },
};

export default function App() {
  const [data, setData] = useState<CampusPayload | null>(null);
  const [from, setFrom] = useState("main-gate");
  const [to, setTo] = useState("lecture");
  const [need, setNeed] = useState<AccessNeed>("wheelchair");
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [listView, setListView] = useState(false);
  const [large, setLarge] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState({
    kind: "broken-lift",
    edgeId: "e-library-science-lift",
    nodeId: "library",
    title: "",
    detail: "",
  });

  useEffect(() => {
    document.documentElement.classList.toggle("large", large);
  }, [large]);
  useEffect(() => {
    document.documentElement.classList.toggle("contrast", contrast);
  }, [contrast]);

  async function load() {
    try {
      setData(await getCampus());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load campus");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const nodeName = useMemo(() => {
    const map = new Map((data?.nodes ?? []).map((node) => [node.id, node.name]));
    return (id: string | null) => (id ? map.get(id) ?? id : "");
  }, [data]);

  async function onRoute(event: FormEvent) {
    event.preventDefault();
    try {
      setRoute(await findRoute({ from, to, need }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Route failed");
    }
  }

  async function onReport(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await postReport(report);
      setData(result.campus);
      setReport({ ...report, title: "", detail: "" });
      setRoute(await findRoute({ from, to, need }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save report");
    }
  }

  if (!data) {
    return (
      <main className="app loading-shell">
        <div className="loading-card" role="status">
          <span className="loading-mark" aria-hidden="true" />
          <p>Loading campus…</p>
        </div>
        {error && <p className="warn">{error}</p>}
      </main>
    );
  }

  const path = new Set(route?.pathEdgeIds ?? []);
  const routeNodes = new Set(route?.ok ? route.nodes.map((node) => node.id) : []);
  const alertNodes = new Set(data.reports.filter((item) => item.status === "open").map((item) => item.nodeId));
  const openReports = data.reports.filter((item) => item.status === "open");

  return (
    <>
      <a className="skip" href="#route-form">Skip to route finder</a>
      <main className="app">
        <div className="notice" role="note">
          <span className="notice-kicker">Practice build</span>
          <p>
            Practice build and idea plan only — not a submission. ASIA Hackathon rules prohibit pre-built projects.
            Adapt this idea on event day after the problem statements are released.
          </p>
        </div>

        <header className="hero">
          <div className="hero-copy">
            <p className="eyebrow">{data.campus.name}</p>
            <h1>Accessible Campus Navigator</h1>
            <p className="lede">{data.campus.summary}</p>
          </div>
          <div className="toggles" role="group" aria-label="Display options">
            <button type="button" aria-pressed={large} onClick={() => setLarge((value) => !value)}>Large text</button>
            <button type="button" aria-pressed={contrast} onClick={() => setContrast((value) => !value)}>High contrast</button>
            <button type="button" aria-pressed={listView} onClick={() => setListView((value) => !value)}>
              {listView ? "Show map" : "List view"}
            </button>
            <button className="ghost" type="button" onClick={async () => { setData(await resetCampus()); setRoute(null); }}>Reset demo reports</button>
          </div>
        </header>

        {error && <p className="warn banner" role="alert">{error}</p>}

        <div className="layout">
          <section className="card map-card" aria-labelledby="map-heading">
            <div className="card-head">
              <h2 id="map-heading">{listView ? "Campus list" : "Campus map"}</h2>
              <p className="chip">{openReports.length} open {openReports.length === 1 ? "report" : "reports"}</p>
            </div>
            {!listView && (
              <svg className="map" viewBox="-4 -2 112 108" role="img" aria-label="Schematic campus map with buildings and paths">
                <rect className="map-ground" x="-4" y="-2" width="112" height="108" rx="3" />
                {data.edges.map((edge) => {
                  const a = data.nodes.find((node) => node.id === edge.from)!;
                  const b = data.nodes.find((node) => node.id === edge.to)!;
                  return (
                    <line
                      key={edge.id}
                      className={`edge ${edge.stairs ? "stairs" : ""} ${path.has(edge.id) ? "path" : ""}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                    />
                  );
                })}
                {data.nodes.map((node) => {
                  const onRoute = routeNodes.has(node.id);
                  const placement = MAP_LABELS[node.id] ?? { dx: 2.6, dy: 1, anchor: "start" as const };
                  return (
                    <g key={node.id}>
                      <circle
                        className={`node ${alertNodes.has(node.id) ? "alert" : ""} ${onRoute ? "on-route" : ""} ${node.id === from ? "start" : ""} ${node.id === to ? "end" : ""}`}
                        cx={node.x}
                        cy={node.y}
                        r={onRoute || node.id === from || node.id === to ? 2.3 : 1.8}
                      />
                      <text
                        className="label"
                        x={node.x + placement.dx}
                        y={node.y + placement.dy}
                        textAnchor={placement.anchor}
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
            {listView && (
              <div className="table-wrap">
                <table className="list-table">
                  <caption>Buildings, access features, and open reports</caption>
                  <thead>
                    <tr><th>Place</th><th>Features</th><th>Open reports</th></tr>
                  </thead>
                  <tbody>
                    {data.nodes.map((node) => (
                      <tr key={node.id}>
                        <td>{node.name}</td>
                        <td>{node.features.join(", ")}</td>
                        <td>
                          {data.reports.filter((item) => item.nodeId === node.id && item.status === "open").map((item) => item.title).join("; ") || "None"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!listView && (
              <ul className="legend">
                <li><span className="swatch path" /> Current route</li>
                <li><span className="swatch stairs" /> Stairs</li>
                <li><span className="swatch alert" /> Open report</li>
              </ul>
            )}
            {!listView && <p className="muted">Dashed lines are stairs. The thicker line is the current route. Rust markers have an open report.</p>}
            {listView && <p className="muted">List view names every place, its access features, and any open report.</p>}
          </section>

          <section className="card route-card">
            <div className="card-head">
              <h2 id="route-heading">Find a route</h2>
            </div>
            <form id="route-form" onSubmit={onRoute}>
              <label>
                Start
                <select value={from} onChange={(event) => setFrom(event.target.value)}>
                  {data.nodes.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
                </select>
              </label>
              <label>
                Destination
                <select value={to} onChange={(event) => setTo(event.target.value)}>
                  {data.nodes.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
                </select>
              </label>
              <label>
                Access need
                <select value={need} onChange={(event) => setNeed(event.target.value as AccessNeed)}>
                  {NEEDS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <button className="primary" type="submit">Show accessible route</button>
            </form>

            <div className="route-result" aria-live="polite">
              {route && !route.ok && <p className="warn">{route.error}</p>}
              {route?.ok && (
                <>
                  <div className="route-summary">
                    <h2>Directions, {route.metres} m</h2>
                    <p className="muted">{nodeName(from)} to {nodeName(to)}</p>
                  </div>
                  {route.warnings.map((warning) => <p className="warn" key={warning}>{warning}</p>)}
                  <ol className="steps">
                    {route.steps.map((step, index) => (
                      <li key={step.edgeId}>
                        <span className="step-index" aria-hidden="true">{index + 1}</span>
                        <div>
                          {step.text}
                          {step.warnings.map((warning) => <div className="warn" key={warning}>{warning}</div>)}
                        </div>
                      </li>
                    ))}
                  </ol>
                </>
              )}
              {!route && <p className="empty-route">Choose a start, destination, and access need, then show the route.</p>}
            </div>
          </section>
        </div>

        <section className="card report-card" aria-labelledby="report-heading">
          <div className="card-head">
            <h2 id="report-heading">Report an access issue</h2>
          </div>
          <form className="report-form" onSubmit={onReport}>
            <label>
              Issue type
              <select value={report.kind} onChange={(event) => setReport({ ...report, kind: event.target.value })}>
                <option value="broken-lift">Broken lift</option>
                <option value="blocked-ramp">Blocked ramp</option>
                <option value="blocked-path">Blocked path</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="span-2">
              Path
              <select
                value={report.edgeId}
                onChange={(event) => {
                  const edge = data.edges.find((item) => item.id === event.target.value);
                  setReport({ ...report, edgeId: event.target.value, nodeId: edge?.to ?? report.nodeId });
                }}
              >
                {data.edges.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.label} ({nodeName(edge.from)} – {nodeName(edge.to)})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input required value={report.title} onChange={(event) => setReport({ ...report, title: event.target.value })} />
            </label>
            <label>
              Detail
              <textarea rows={3} value={report.detail} onChange={(event) => setReport({ ...report, detail: event.target.value })} />
            </label>
            <button className="primary span-2" type="submit">Save report on the map</button>
          </form>

          <div className="card-head reports-head">
            <h2>Open reports</h2>
          </div>
          {openReports.length === 0 && <p className="muted">No open reports. The map is clear.</p>}
          <ul className="report-list">
            {openReports.map((item) => (
              <li key={item.id} className="report-item">
                <p className="report-kind">{item.kind.replace("-", " ")}</p>
                <strong>{item.title}</strong>
                {item.detail ? <p>{item.detail}</p> : null}
                <p className="muted">{nodeName(item.nodeId)}</p>
                <div className="row">
                  <button type="button" onClick={async () => { setData(await resolveReport(item.id)); setRoute(await findRoute({ from, to, need })); }}>
                    Mark resolved
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <footer className="site-footer">
          Practice build and idea plan only — not a submission. ASIA Hackathon rules prohibit pre-built projects.
        </footer>
      </main>
    </>
  );
}
