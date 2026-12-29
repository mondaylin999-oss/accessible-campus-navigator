const NEEDS = new Set(["wheelchair", "low-vision", "temporary-injury", "standard"]);

function reportsForEdge(reports, edgeId) {
  return reports.filter((report) => report.status !== "resolved" && report.edgeId === edgeId);
}

function edgeCost(edge, need, reports) {
  const issues = reportsForEdge(reports, edge.id);
  const brokenLift = issues.some((report) => report.kind === "broken-lift");
  const blockedRamp = issues.some((report) => report.kind === "blocked-ramp");
  const blockedPath = issues.some((report) => report.kind === "blocked-path");
  const warnings = [];

  if (blockedPath) {
    return { passable: false, cost: Infinity, warnings: ["Path reported blocked."] };
  }

  if (edge.lift && brokenLift) {
    warnings.push("Lift on this link is reported out of service.");
    if (need === "wheelchair") {
      return { passable: false, cost: Infinity, warnings };
    }
  }

  if (need === "wheelchair" && edge.stairs) {
    return { passable: false, cost: Infinity, warnings: ["Stairs are not usable with a wheelchair."] };
  }

  let cost = edge.metres;

  if (need === "wheelchair") {
    if (edge.surface === "gravel") cost += 80;
    if (edge.slope === "steep") cost += 70;
    if (edge.slope === "moderate") cost += 25;
    if (!edge.ramp && !edge.lift && edge.slope !== "flat") cost += 20;
    if (blockedRamp) {
      cost += 90;
      warnings.push("Ramp is reported partly blocked. Allow extra width and time.");
    }
    if (edge.lift && !brokenLift) cost -= 5;
  } else if (need === "low-vision") {
    if (!edge.lit) {
      cost += 55;
      warnings.push("This stretch is poorly lit.");
    }
    if (!edge.tactile) {
      cost += 30;
      warnings.push("No tactile paving on this stretch.");
    }
    if (edge.stairs) {
      cost += 20;
      warnings.push("Stairs ahead. Use the handrail.");
    }
    if (edge.surface === "gravel") {
      cost += 25;
      warnings.push("Gravel surface.");
    }
    if (blockedRamp) warnings.push("Ramp reported partly blocked.");
  } else if (need === "temporary-injury") {
    if (edge.stairs) {
      cost += 120;
      warnings.push("Stairs on this shortcut. A step-free option may be longer.");
    }
    if (edge.slope === "steep") cost += 40;
    if (blockedRamp) {
      cost += 35;
      warnings.push("Ramp reported partly blocked.");
    }
  } else {
    if (edge.stairs) cost += 5;
    if (blockedRamp) warnings.push("Ramp reported partly blocked.");
  }

  if (edge.lift && brokenLift && need !== "wheelchair") {
    cost += 40;
  }

  return { passable: true, cost, warnings };
}

function neighbors(campus, nodeId) {
  const links = [];
  for (const edge of campus.edges) {
    if (edge.from === nodeId) links.push({ edge, to: edge.to });
    else if (edge.to === nodeId) links.push({ edge, to: edge.from });
  }
  return links;
}

export function findRoute(campus, reports, { from, to, need }) {
  if (!NEEDS.has(need)) {
    throw new Error("need must be wheelchair, low-vision, temporary-injury, or standard");
  }
  const nodes = new Map(campus.nodes.map((node) => [node.id, node]));
  if (!nodes.has(from) || !nodes.has(to)) {
    throw new Error("unknown start or destination");
  }
  if (from === to) {
    return {
      ok: true,
      need,
      from,
      to,
      metres: 0,
      nodes: [nodes.get(from)],
      steps: [{ text: `You are already at ${nodes.get(from).name}.`, warnings: [] }],
      warnings: [],
      pathEdgeIds: [],
    };
  }

  const dist = new Map(campus.nodes.map((node) => [node.id, Infinity]));
  const prev = new Map();
  const used = new Set();
  dist.set(from, 0);

  while (used.size < campus.nodes.length) {
    let current = null;
    let best = Infinity;
    for (const node of campus.nodes) {
      if (!used.has(node.id) && dist.get(node.id) < best) {
        best = dist.get(node.id);
        current = node.id;
      }
    }
    if (current == null || current === to) break;
    used.add(current);

    for (const link of neighbors(campus, current)) {
      const scored = edgeCost(link.edge, need, reports);
      if (!scored.passable) continue;
      const next = dist.get(current) + scored.cost;
      if (next < dist.get(link.to)) {
        dist.set(link.to, next);
        prev.set(link.to, { from: current, edge: link.edge, warnings: scored.warnings });
      }
    }
  }

  if (!prev.has(to) && from !== to) {
    return {
      ok: false,
      need,
      from,
      to,
      error: "No route matches this access need with the current reports.",
      nodes: [],
      steps: [],
      warnings: ["Try a different need, or mark a blocking report resolved after it is fixed."],
      pathEdgeIds: [],
    };
  }

  const chain = [];
  let cursor = to;
  while (cursor !== from) {
    const step = prev.get(cursor);
    chain.push({ to: cursor, ...step });
    cursor = step.from;
  }
  chain.reverse();

  const pathNodes = [nodes.get(from), ...chain.map((step) => nodes.get(step.to))];
  const steps = chain.map((step, index) => {
    const start = nodes.get(step.from);
    const end = nodes.get(step.to);
    const bits = [
      `From ${start.name} to ${end.name}: ${step.edge.label} (${step.edge.metres} m).`,
    ];
    if (step.edge.ramp) bits.push("Ramp available.");
    if (step.edge.lift) bits.push("Lift on this link.");
    if (step.edge.stairs) bits.push("Includes stairs.");
    if (step.edge.tactile) bits.push("Tactile paving.");
    return {
      text: bits.join(" "),
      edgeId: step.edge.id,
      from: step.from,
      to: step.to,
      metres: step.edge.metres,
      warnings: step.warnings,
    };
  });

  const metres = chain.reduce((sum, step) => sum + step.edge.metres, 0);
  const warnings = [...new Set(chain.flatMap((step) => step.warnings))];
  if (need === "wheelchair") {
    warnings.unshift("Route avoids stairs and out-of-service lifts.");
  }
  if (need === "low-vision") {
    warnings.unshift("Route prefers lit paths and tactile paving.");
  }

  return {
    ok: true,
    need,
    from,
    to,
    metres,
    weightedCost: Math.round(dist.get(to)),
    nodes: pathNodes,
    steps,
    warnings,
    pathEdgeIds: chain.map((step) => step.edge.id),
  };
}

export { NEEDS };
