import { FormEvent, useEffect, useMemo, useState } from "react";
import { findRoute, getCampus, postReport, resetCampus, resolveReport } from "./api";
import type { AccessNeed, CampusPayload, RouteResult } from "./types";

const NEEDS: Array<{ id: AccessNeed; label: string }> = [
  { id: "wheelchair", label: "Wheelchair or step-free" },
  { id: "low-vision", label: "Low vision" },
  { id: "temporary-injury", label: "Temporary injury" },
  { id: "standard", label: "Shortest standard route" },
];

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
      <main className="app">
        <p>Loading campus…</p>
        {error && <p className="warn">{error}</p>}
      </main>
    );
  }

  const path = new Set(route?.pathEdgeIds ?? []);
  const alertNodes = new Set(data.reports.filter((item) => item.status === "open").map((item) => item.nodeId));

  return (
    <>
      <a className="skip" href="#route-form">Skip to route finder</a>
      <main className="app">
        <div className="notice" role="note">
          Practice build and idea plan only — not a submission. ASIA Hackathon rules prohibit pre-built projects.
          Adapt this idea on event day after the problem statements are released.
        </div>

        <header className="top">
          <div>
            <h1>Accessible Campus Navigator</h1>
            <p className="muted">{data.campus.summary}</p>
          </div>
          <div className="toggles" role="group" aria-label="Display options">
            <button type="button" aria-pressed={large} onClick={() => setLarge((value) => !value)}>Large text</button>
            <button type="button" aria-pressed={contrast} onClick={() => setContrast((value) => !value)}>High contrast</button>
            <button type="button" aria-pressed={listView} onClick={() => setListView((value) => !value)}>
              {listView ? "Show map" : "List view"}
            </button>
            <button type="button" onClick={async () => { setData(await resetCampus()); setRoute(null); }}>Reset demo reports</button>
          </div>
        </header>

        {error && <p className="warn" role="alert">{error}</p>}

        <div className="layout">
          <section className="card" aria-labelledby="map-heading">
            <h2 id="map-heading">{listView ? "Campus list" : "Campus map"}</h2>
            {!listView && (
              <svg className="map" viewBox="-4 -2 112 108" role="img" aria-label="Schematic campus map with buildings and paths">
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
                  const rightSide = node.x >= 68;
                  return (
                    <g key={node.id}>
                      <circle className={`node ${alertNodes.has(node.id) ? "alert" : ""}`} cx={node.x} cy={node.y} r="1.8" />
                      <text
                        className="label"
                        x={rightSide ? node.x - 2.4 : node.x + 2.4}
                        y={node.y + (node.id === "cafeteria" || node.id === "ramp-plaza" ? 3.6 : 1)}
                        textAnchor={rightSide ? "end" : "start"}
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
            {listView && (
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
            )}
            {!listView && <p className="muted">Dashed lines are stairs. The thicker line is the current route. Rust markers have an open report.</p>}
            {listView && <p className="muted">List view names every place, its access features, and any open report.</p>}
          </section>

          <section className="card">
            <h2 id="route-heading">Find a route</h2>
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

            <div aria-live="polite" style={{ marginTop: 16 }}>
              {route && !route.ok && <p className="warn">{route.error}</p>}
              {route?.ok && (
                <>
                  <h2>Directions, {route.metres} m</h2>
                  {route.warnings.map((warning) => <p className="warn" key={warning}>{warning}</p>)}
                  <ol className="steps">
                    {route.steps.map((step) => (
                      <li key={step.edgeId}>
                        {step.text}
                        {step.warnings.map((warning) => <div className="warn" key={warning}>{warning}</div>)}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          </section>
        </div>

        <section className="card" style={{ marginTop: 16 }} aria-labelledby="report-heading">
          <h2 id="report-heading">Report an access issue</h2>
          <form onSubmit={onReport}>
            <label>
              Issue type
              <select value={report.kind} onChange={(event) => setReport({ ...report, kind: event.target.value })}>
                <option value="broken-lift">Broken lift</option>
                <option value="blocked-ramp">Blocked ramp</option>
                <option value="blocked-path">Blocked path</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label>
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
            <button className="primary" type="submit">Save report on the map</button>
          </form>

          <h2 style={{ marginTop: 18 }}>Open reports</h2>
          <ul>
            {data.reports.filter((item) => item.status === "open").map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>{item.detail ? ` — ${item.detail}` : ""} ({nodeName(item.nodeId)})
                <div className="row" style={{ margin: "6px 0 12px" }}>
                  <button type="button" onClick={async () => { setData(await resolveReport(item.id)); setRoute(await findRoute({ from, to, need })); }}>
                    Mark resolved
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
