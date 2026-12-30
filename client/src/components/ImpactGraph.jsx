import { useEffect, useState } from "react";
import { ReactFlow, Controls, MarkerType, useNodesState } from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";
import { notesOf, statusOf } from "./StatusLabel.jsx";

const W = 220;
const H = 92;
const STATUS = { confirmed: "Confirmed", answered: "Answered", unclear: "Unclear", missing: "Missing", proposed: "To be confirmed", deliverable: "Deliverable" };

function layout(nodes, edges) {
  const g = new dagre.graphlib.Graph().setGraph({ rankdir: "LR", nodesep: 20, ranksep: 70 });
  g.setDefaultEdgeLabel(() => ({}));
  nodes.forEach((n) => g.setNode(n.id, { width: W, height: H }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);
  return Object.fromEntries(nodes.map((n) => [n.id, { x: g.node(n.id).x - W / 2, y: g.node(n.id).y - H / 2 }]));
}

export default function ImpactGraph({ nodes, edges, selectedId, affected, upstream, activeBlocks, onSelect }) {
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState([]);
  const [flow, setFlow] = useState(null);

  // Labels are 14 px, so a zoom of 0.9 or more keeps them above 12 px.
  const neighbours = edges.filter((e) => e.source === selectedId || e.target === selectedId).flatMap((e) => [e.source, e.target]);
  const compact = window.matchMedia("(max-width: 767px)").matches;
  const focus = {
    nodes: [...new Set([selectedId, ...neighbours])].filter(Boolean).map((id) => ({ id })),
    minZoom: selectedId ? (compact ? 0.55 : 0.9) : 0.2,
    maxZoom: 1.1,
  };

  useEffect(() => {
    const pos = layout(nodes, edges);
    // The label on a red line can end up behind another box, so the blocked part says it too.
    const blocked = new Set(edges.filter((e) => activeBlocks.has(e.id)).map((e) => e.target));
    setFlowNodes((old) => nodes.map((n) => {
      const lit = n.id === selectedId || affected.includes(n.id) || upstream.has(n.id);
      return {
        id: n.id,
        position: old.find((o) => o.id === n.id)?.position ?? pos[n.id], // keep dragged positions
        data: { label: `${blocked.has(n.id) ? "⊘ Blocked: " : ""}${n.title} (${[STATUS[statusOf(n)], notesOf(n)].filter(Boolean).join(". ")})` },
        sourcePosition: "right",
        targetPosition: "left",
        style: {
          width: W, padding: 10, fontSize: 14, color: "var(--color-ink)", background: blocked.has(n.id) ? "var(--color-blocked)" : "var(--color-paper)", borderRadius: "var(--radius-control)",
          opacity: selectedId && !lit ? 0.35 : 1,
          border: n.id === selectedId ? "3px solid var(--color-ink)" : upstream.has(n.id) ? "2px solid var(--color-edge)" : "1px solid var(--color-edge)",
        },
      };
    }));
    // affected and upstream are rebuilt on every render, but only change with these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges, activeBlocks, selectedId, setFlowNodes]);

  useEffect(() => {
    flow?.fitView(focus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow, selectedId]);

  const flowEdges = edges.map((e) => {
    const blocked = activeBlocks.has(e.id);
    const colour = blocked ? "var(--color-gap)" : "var(--color-edge)";
    return {
      id: e.id, source: e.source, target: e.target,
      label: blocked ? "⊘ Blocks" : e.relationship === "conflicts_with" ? "Conflicts" : undefined,
      labelStyle: { fontSize: 14, fontWeight: 600, fill: blocked ? "var(--color-gap-ink)" : "var(--color-ink)" },
      markerEnd: { type: MarkerType.ArrowClosed, color: colour },
      style: { stroke: colour, strokeWidth: blocked ? 2 : 1, strokeDasharray: e.origin === "rule" ? undefined : "6 4" },
    };
  });

  // The library reports clicks on a node, but not Enter or Space on a focused one.
  function handleKey(event) {
    const id = event.target.closest(".react-flow__node")?.dataset.id;
    if (id && (event.key === "Enter" || event.key === " ")) onSelect(id);
  }

  return (
    <div className="sheet h-[420px] overflow-hidden md:h-[560px]" onKeyDown={handleKey}>
      <ReactFlow nodes={flowNodes} edges={flowEdges} onNodesChange={onNodesChange} onNodeClick={(_, n) => onSelect(n.id)} onInit={setFlow}
        fitView fitViewOptions={focus} minZoom={0.2} selectNodesOnDrag={false} edgesFocusable={false} deleteKeyCode={null}
        style={{ colorScheme: "light" }} /* the app has no dark mode; without this the graph follows the computer's */>
        <Controls showInteractive={false} fitViewOptions={{ minZoom: 0.2 }} />
      </ReactFlow>
    </div>
  );
}
