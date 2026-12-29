import { useEffect } from "react";
import { ReactFlow, Controls, MarkerType, useNodesState } from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import "@xyflow/react/dist/style.css";

const W = 190;
const H = 64;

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

  useEffect(() => {
    const pos = layout(nodes, edges);
    setFlowNodes((old) => nodes.map((n) => {
      const lit = n.id === selectedId || affected.has(n.id) || upstream.has(n.id);
      return {
        id: n.id,
        position: old.find((o) => o.id === n.id)?.position ?? pos[n.id], // keep dragged positions
        data: { label: `${n.title} (${n.label})` },
        sourcePosition: "right",
        targetPosition: "left",
        style: {
          width: W, color: "#0f172a", background: "#fff", borderRadius: 6,
          opacity: selectedId && !lit ? 0.35 : 1,
          border: n.id === selectedId ? "3px solid #0f766e" : upstream.has(n.id) ? "2px solid #5eada5" : "1px solid #94a3b8",
        },
      };
    }));
  }, [nodes, edges, selectedId, affected, upstream, setFlowNodes]);

  const flowEdges = edges.map((e) => {
    const blocked = activeBlocks.has(e.id);
    return {
      id: e.id, source: e.source, target: e.target,
      label: blocked ? "⊘ Blocks" : e.relationship === "conflicts_with" ? "Conflicts" : undefined,
      labelStyle: blocked ? { fill: "#991b1b", fontWeight: 600 } : undefined,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { stroke: blocked ? "#c62828" : "#777", strokeDasharray: e.origin === "rule" ? undefined : "6 4" },
    };
  });

  return (
    <div className="panel h-[480px] overflow-hidden">
      <ReactFlow nodes={flowNodes} edges={flowEdges} onNodesChange={onNodesChange} fitView
        onNodeClick={(_, n) => onSelect(n.id)} onPaneClick={() => onSelect(null)}
        style={{ colorScheme: "light" }} /* the app has no dark mode; without this the graph follows the computer's */>
        <Controls />
      </ReactFlow>
    </div>
  );
}
