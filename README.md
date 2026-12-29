# Accessible Campus Navigator

**Practice build and idea plan — not a submission.**

ASIA Hackathon (Asia Hackathon 2027) rules say projects must be developed during the official hackathon period. Previously developed or pre-built projects are prohibited. This zip is only a practice build to adapt on event day after the problem statements are released. Do not submit this project, this source, or this zip as an ASIA Hackathon entry.

See `NOTICE` at the root of this folder (and of the zip).

## Idea

Students and visitors with mobility, vision, or temporary injury needs struggle to find step-free routes, ramps, lifts, and accessible toilets. This practice app shows a fictional campus map, finds a route for a chosen access need, reads step-by-step directions, and lets anyone report a broken lift or blocked ramp.

Because problem statements are released only on event day, treat this as a base that can be re-themed, for example to a city guide, a hospital wayfinder, or a disaster-shelter finder.

## Requirements

- Node.js 18 or newer
- npm

No paid services and no API keys.

## Exact run instructions

From this folder (`accessible-campus-navigator/`):

```bash
npm install
npm start
```

Then open [http://127.0.0.1:4311](http://127.0.0.1:4311).

`npm start` builds the React client and serves it with the API on port 4311.

Optional development mode (API on 4311, Vite UI on 5174):

```bash
npm install
npm run dev
```

Then open [http://127.0.0.1:5174](http://127.0.0.1:5174).

## Demo workflow

1. Read the practice-build notice at the top of the page.
2. Leave start as **Main Gate**, destination as **Lecture Theatre**, and need as **Wheelchair or step-free**.
3. Click **Show accessible route**. The seeded Science lift outage should keep the wheelchair route off that lift link.
4. Switch the need to **Shortest standard route** and compare.
5. Turn on **Large text**, **High contrast**, or **List view**.
6. Submit a report for a blocked path, then route again.
7. **Reset demo reports** restores the seed reports.

## Seeded demo data

- Campus graph: `data/campus.json`
- Seed reports: Science Block lift out of service; clinic ramp partly blocked
- Runtime reports are written to `data/runtime-reports.json` after first start

## Event-day adaptation notes

On 3 January 2027, pick one released problem statement and rebuild during the official window. Useful pieces to rewrite rather than submit as-is: the graph, the need profiles, the map labels, and the report types. Disclose any AI-assisted work if you use it then.

## Limitations

- The map is a schematic SVG, not a surveyed campus plan.
- Routing uses Dijkstra with access weights on a small fictional graph.
- Reports stay in a local JSON file. There is no login.

## GitHub Pages demo

The docs/ folder is a static copy of this app for GitHub Pages. It runs entirely in the browser. There is no Node or Python server on Pages.

The original server behavior is included in docs/static-api.js, with the seeded demo data. Requests the app would send to /api are handled in the page. Changes that the original app saved on the server are stored in this browser's localStorage, so they stay after a reload on the same browser and are not shared with anyone else. Asset paths are relative, so the demo works from https://mondaylin999-oss.github.io/accessible-campus-navigator/docs/.

To publish it, set GitHub Pages to deploy from the main branch and the /docs folder. To try it locally, serve this repository folder with any static file server and open /docs/. Opening docs/index.html directly from disk may not load the scripts.

The source app at the repository root is unchanged and still runs with its own local server, as described above.

Practice build and idea plan only, not a submission. ASIA Hackathon rules prohibit pre-built projects. The same label is kept in the Pages demo.
