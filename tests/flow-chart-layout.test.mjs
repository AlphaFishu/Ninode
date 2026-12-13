import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { fixtureFlows } from "./fixtures/flows.mjs";

// Ninode draws every flow with this layout. These checks cover structure only:
// they cannot judge legibility or whether a map matches its source.
test("Ninode layout follows the chart rules for every flow", async () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "ninode-flowchart-"));
  const server = await createServer({
    root,
    configFile: false,
    cacheDir,
    // Pure modules only: skip the dependency scan so closing early stays quiet.
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
  });
  try {
    const { layoutFlow, NODE_W } = await server.ssrLoadModule(
      "/src/studio/flows/chart/layout.ts",
    );
    // Fixtures, plus the flow maps of every installed product pack. A pack keeps
    // them in a pure-data module so they can be loaded without Vue.
    const flows = [...fixtureFlows];
    const products = path.join(root, "src/products");
    for (const id of fs.existsSync(products) ? fs.readdirSync(products) : []) {
      const file = `/src/products/${id}/flows/journeys.ts`;
      if (!fs.existsSync(path.join(root, file))) continue;
      const { journeyDomains = [], overviewJourney } = await server.ssrLoadModule(file);
      if (overviewJourney) flows.push(overviewJourney);
      flows.push(...journeyDomains.flatMap((domain) => domain.scenarios));
    }
    assert.ok(flows.length >= fixtureFlows.length);
    for (const flow of flows) {
      const chart = layoutFlow(flow);
      assert.equal(chart.nodes.length, flow.nodes.length, flow.id);
      assert.equal(chart.edges.length, flow.edges.length, flow.id);
      // Cards never overlap, and stay inside the chart.
      for (const [i, a] of chart.nodes.entries()) {
        assert.ok(a.x >= 0 && a.x + NODE_W <= chart.width, flow.id);
        assert.ok(a.y >= 0 && a.y + a.h <= chart.height, flow.id);
        for (const b of chart.nodes.slice(i + 1))
          assert.ok(
            a.x + NODE_W <= b.x || b.x + NODE_W <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
            `${flow.id}: steps ${a.id} and ${b.id} overlap`,
          );
      }
      // With more than one way out (returns included) every way has its own
      // row. Every line leaves from the middle of its row, or of the header,
      // on the card's right edge, and arrives at the middle of the target's
      // header on its left edge.
      const byId = new Map(chart.nodes.map((node) => [node.id, node]));
      for (const node of chart.nodes) {
        const exits = chart.edges.filter((edge) => edge.from === node.id);
        assert.equal(
          node.rows.length,
          exits.length > 1 ? exits.length : 0,
          `${flow.id}: ${node.id} rows`,
        );
        for (const row of node.rows)
          assert.equal(
            chart.edges.find((item) => item.index === row.index).lines.length,
            0,
            `${flow.id}: branch text belongs in the row`,
          );
      }
      for (const edge of chart.edges) {
        const from = byId.get(edge.from),
          to = byId.get(edge.to);
        const row = from.rows.find((item) => item.index === edge.index);
        const sy = row ? row.y : from.y + from.headH / 2;
        assert.ok(edge.d.startsWith(`M ${from.x + NODE_W} ${sy} `), `${flow.id}: ${edge.from} port`);
        assert.ok(
          edge.full.endsWith(`L ${to.x} ${to.y + to.headH / 2}`),
          `${flow.id}: ${edge.from}->${edge.to} must enter the middle of the header`,
        );
      }
      // Arrows to different steps never run on top of each other (arrows into
      // one step merge), and no line passes through a card.
      const stretches = chart.edges.flatMap((edge) =>
        segments(edge.d).map((segment) => ({ ...segment, edge })),
      );
      const upright = stretches.filter((s) => s.x1 === s.x2 && Math.abs(s.y2 - s.y1) > 4);
      for (const [i, a] of upright.entries())
        for (const b of upright.slice(i + 1)) {
          // Arrows into the same step merge on purpose; others need their own lane.
          if (a.edge === b.edge || a.edge.to === b.edge.to || Math.abs(a.x1 - b.x1) >= 2) continue;
          const overlap =
            Math.min(Math.max(a.y1, a.y2), Math.max(b.y1, b.y2)) -
            Math.max(Math.min(a.y1, a.y2), Math.min(b.y1, b.y2));
          assert.ok(
            overlap <= 4,
            `${flow.id}: arrows ${a.edge.from}->${a.edge.to} and ${b.edge.from}->${b.edge.to} share a lane`,
          );
        }
      // No doubled lines: two stretches never run side by side 1-8px apart.
      for (const [i, a] of stretches.entries())
        for (const b of stretches.slice(i + 1)) {
          if (a.edge === b.edge) continue;
          const flat = a.y1 === a.y2 && b.y1 === b.y2,
            upright = a.x1 === a.x2 && b.x1 === b.x2;
          if (!flat && !upright) continue;
          const gap = flat ? Math.abs(a.y1 - b.y1) : Math.abs(a.x1 - b.x1);
          const [p1, p2, q1, q2] = flat ? [a.x1, a.x2, b.x1, b.x2] : [a.y1, a.y2, b.y1, b.y2];
          const overlap =
            Math.min(Math.max(p1, p2), Math.max(q1, q2)) -
            Math.max(Math.min(p1, p2), Math.min(q1, q2));
          const doubled = gap > 0.5 && gap < 9 && overlap > 8;
          // Lines to different steps may run in parallel lanes 8px apart.
          if (doubled && (flat || a.edge.to === b.edge.to))
            assert.fail(
              `${flow.id}: ${a.edge.from}->${a.edge.to} and ${b.edge.from}->${b.edge.to} run side by side`,
            );
        }
      for (const s of stretches)
        for (const node of chart.nodes) {
          const inside =
            Math.max(s.x1, s.x2) > node.x + 1 &&
            Math.min(s.x1, s.x2) < node.x + NODE_W - 1 &&
            Math.max(s.y1, s.y2) > node.y + 1 &&
            Math.min(s.y1, s.y2) < node.y + node.h - 1;
          assert.ok(!inside, `${flow.id}: ${s.edge.from}->${s.edge.to} passes through ${node.id}`);
        }
      for (const edge of chart.edges) {
        assert.match(edge.d, /^M -?[\d.]+ -?[\d.]+ /, `${flow.id}: arrow path`);
        assert.ok(!edge.d.includes("NaN"), `${flow.id}: arrow path has NaN`);
        // An arrow always reads left to right, or it is a return.
        assert.notEqual(
          chartCol(chart, edge.to),
          chartCol(chart, edge.from),
          `${flow.id}: sideways arrow`,
        );
        assert.equal(edge.back, chartCol(chart, edge.to) < chartCol(chart, edge.from));
      }
      // Shared stretches are drawn once: no duplicate shared path.
      assert.equal(new Set(chart.shared.map((part) => part.d)).size, chart.shared.length, flow.id);
      for (const edge of chart.edges) {
        assert.ok(edge.lines.length <= 2, `${flow.id}: label taller than two lines`);
        assert.ok(edge.full.length >= edge.d.length, `${flow.id}: full route shorter than own part`);
      }
    }
  } finally {
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
});

/** Straight stretches of a rounded orthogonal path (corners taken as points). */
function segments(d) {
  const numbers = (text) => text.trim().split(/\s+/).map(Number);
  const points = [];
  for (const part of d.split(/(?=[MLQ])/)) {
    const values = numbers(part.slice(1));
    if (part[0] === "Q") points[points.length - 1] = [values[0], values[1]];
    else points.push([values[0], values[1]]);
  }
  return points.slice(1).map((point, i) => ({
    x1: points[i][0],
    y1: points[i][1],
    x2: point[0],
    y2: point[1],
  }));
}

function chartCol(chart, id) {
  return chart.nodes.find((node) => node.id === id).col;
}
