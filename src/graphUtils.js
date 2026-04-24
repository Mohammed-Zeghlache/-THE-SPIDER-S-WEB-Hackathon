// ============================================================
// GRAPH UTILITIES — Phantom Troupe Spider's Web
// ============================================================

// ---- Union-Find (Disjoint Set Union) for Kruskal's ----
class UnionFind {
  constructor(n) {
    this.parent = Array.from({ length: n + 1 }, (_, i) => i);
    this.rank = new Array(n + 1).fill(0);
  }
  find(x) {
    if (this.parent[x] !== x) this.parent[x] = this.find(this.parent[x]);
    return this.parent[x];
  }
  union(x, y) {
    const rx = this.find(x), ry = this.find(y);
    if (rx === ry) return false;
    if (this.rank[rx] < this.rank[ry]) this.parent[rx] = ry;
    else if (this.rank[rx] > this.rank[ry]) this.parent[ry] = rx;
    else { this.parent[ry] = rx; this.rank[rx]++; }
    return true;
  }
  connected(x, y) { return this.find(x) === this.find(y); }
}

// ---- Anomaly Detection ----
// "Cursed edge" = any edge whose weight is NOT strictly positive (≤ 0)
// Also flag statistical outliers (weight significantly above mean + 2σ)
export function detectAnomalies(edges) {
  const anomalies = [];
  const validEdges = edges.filter(e => e.weight > 0);

  // Rule 1: Non-positive weight → definitely cursed
  edges.forEach(e => {
    if (e.weight <= 0) {
      anomalies.push({
        edgeId: e.id,
        from: e.from,
        to: e.to,
        weight: e.weight,
        reason: `Weight ${e.weight} is not strictly positive. Violates system stability constraint.`,
        severity: 'CURSED',
      });
    }
  });

  // Rule 2: Out-of-range [1–20]
  edges.forEach(e => {
    if (e.weight > 20 && e.weight > 0) {
      anomalies.push({
        edgeId: e.id,
        from: e.from,
        to: e.to,
        weight: e.weight,
        reason: `Weight ${e.weight} exceeds maximum allowed value of 20. Likely corrupted data.`,
        severity: 'SUSPICIOUS',
      });
    }
  });

  // Rule 3: Statistical outlier among valid edges
  if (validEdges.length >= 3) {
    const weights = validEdges.map(e => e.weight);
    const mean = weights.reduce((a, b) => a + b, 0) / weights.length;
    const variance = weights.reduce((s, w) => s + (w - mean) ** 2, 0) / weights.length;
    const std = Math.sqrt(variance);
    const threshold = mean + 2 * std;

    validEdges.forEach(e => {
      if (e.weight > threshold && e.weight <= 20) {
        const alreadyFlagged = anomalies.some(a => a.edgeId === e.id);
        if (!alreadyFlagged) {
          anomalies.push({
            edgeId: e.id,
            from: e.from,
            to: e.to,
            weight: e.weight,
            reason: `Statistical outlier: weight ${e.weight} exceeds mean+2σ (threshold: ${threshold.toFixed(2)}). Unusual Nen signature detected.`,
            severity: 'SUSPICIOUS',
          });
        }
      }
    });
  }

  return anomalies;
}

// ---- Kruskal's MST ----
// Excludes edges flagged as CURSED (non-positive weight)
export function computeMST(nodes, edges) {
  const anomalies = detectAnomalies(edges);
  const cursedIds = new Set(
    anomalies.filter(a => a.severity === 'CURSED').map(a => a.edgeId)
  );

  // Only use valid (non-cursed) edges
  const validEdges = edges.filter(e => !cursedIds.has(e.id));

  // Sort by weight ascending — Kruskal's core step
  const sorted = [...validEdges].sort((a, b) => a.weight - b.weight);

  const uf = new UnionFind(nodes);
  const mstEdges = [];
  let totalWeight = 0;

  for (const edge of sorted) {
    if (uf.union(edge.from, edge.to)) {
      mstEdges.push(edge);
      totalWeight += edge.weight;
      if (mstEdges.length === nodes - 1) break;
    }
  }

  return { mstEdges, totalWeight, mstEdgeIds: new Set(mstEdges.map(e => e.id)) };
}

// ---- Graph Operations ----
let edgeIdCounter = 100;

export function addEdge(graph, from, to, weight) {
  const newEdge = { id: `e${++edgeIdCounter}`, from, to, weight };
  return { ...graph, edges: [...graph.edges, newEdge] };
}

export function removeEdge(graph, edgeId) {
  return { ...graph, edges: graph.edges.filter(e => e.id !== edgeId) };
}

export function updateWeight(graph, edgeId, newWeight) {
  return {
    ...graph,
    edges: graph.edges.map(e => e.id === edgeId ? { ...e, weight: newWeight } : e),
  };
}

export function searchNode(edges, nodeId) {
  return edges.filter(e => e.from === nodeId || e.to === nodeId);
}

// ---- Suspicion level for UI coloring ----
export function getSuspicionLevel(edge, anomalies) {
  const found = anomalies.find(a => a.edgeId === edge.id);
  if (!found) return 'clean';
  return found.severity === 'CURSED' ? 'cursed' : 'suspicious';
}