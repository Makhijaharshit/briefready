export const isResolved = (item) => item.status === "confirmed" || Boolean(item.answer);

// mode "direct" = one hop downstream, "full" = everything downstream.
export function getImpact(edges, startId, mode = "full") {
  const seen = new Set([startId]);
  const edgeIds = new Set();
  let frontier = [startId];
  while (frontier.length) {
    const next = [];
    for (const id of frontier) {
      for (const e of edges) {
        if (e.source !== id || e.relationship === "conflicts_with") continue;
        edgeIds.add(e.id);
        if (!seen.has(e.target)) { seen.add(e.target); next.push(e.target); }
      }
    }
    if (mode === "direct") break;
    frontier = next;
  }
  seen.delete(startId);
  return { nodeIds: [...seen], edgeIds: [...edgeIds] };
}

// Unresolved decisions that currently block this node.
export function getOpenBlockers({ items, edges }, nodeId) {
  return edges
    .filter((e) => e.target === nodeId && e.relationship === "blocks")
    .map((e) => items.find((i) => i.id === e.source))
    .filter((i) => i && !isResolved(i));
}
