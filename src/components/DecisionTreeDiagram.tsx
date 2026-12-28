import React, { useMemo, useState } from 'react';
import {
  FEATURE_LABELS,
  formatThreshold,
  TreeNode,
} from '../utils/randomForestEngine';

interface DecisionTreeDiagramProps {
  trees: TreeNode[];
  selectedTreeIndex: number;
  onSelectTreeIndex: (idx: number) => void;
  visitedNodeIds: string[];
}

interface PositionedNode {
  node: TreeNode;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
  branchLabel?: string;
}

const NODE_W = 136;
const NODE_H = 62;
const LEVEL_GAP = 94;

function layoutTree(root: TreeNode): { nodes: PositionedNode[]; width: number; height: number } {
  const positioned: PositionedNode[] = [];
  let leafCounter = 0;

  function countLeaves(n: TreeNode): number {
    if (n.isLeaf || (!n.left && !n.right)) return 1;
    return (n.left ? countLeaves(n.left) : 0) + (n.right ? countLeaves(n.right) : 0);
  }

  const totalLeaves = Math.max(1, countLeaves(root));
  const slotWidth = 152;
  const width = Math.max(760, totalLeaves * slotWidth + 40);

  let maxDepth = 0;

  function traverse(
    node: TreeNode,
    parentX?: number,
    parentY?: number,
    branchLabel?: string
  ): number {
    maxDepth = Math.max(maxDepth, node.depth);
    const y = 32 + node.depth * LEVEL_GAP;

    if (node.isLeaf || (!node.left && !node.right)) {
      const x = 20 + leafCounter * slotWidth + slotWidth / 2;
      leafCounter++;
      positioned.push({ node, x, y, parentX, parentY, branchLabel });
      return x;
    }

    const leftX = node.left ? traverse(node.left, undefined, undefined, '≤') : undefined;
    const rightX = node.right ? traverse(node.right, undefined, undefined, '>') : undefined;

    const x =
      leftX !== undefined && rightX !== undefined
        ? (leftX + rightX) / 2
        : leftX ?? rightX ?? width / 2;

    // Back-patch parent coordinates for immediate children
    for (const p of positioned) {
      if (node.left && p.node.id === node.left.id) {
        p.parentX = x;
        p.parentY = y;
      }
      if (node.right && p.node.id === node.right.id) {
        p.parentX = x;
        p.parentY = y;
      }
    }

    positioned.push({ node, x, y, parentX, parentY, branchLabel });
    return x;
  }

  traverse(root);

  const height = 32 + (maxDepth + 1) * LEVEL_GAP + 10;
  return { nodes: positioned, width, height };
}

export const DecisionTreeDiagram: React.FC<DecisionTreeDiagramProps> = ({
  trees,
  selectedTreeIndex,
  onSelectTreeIndex,
  visitedNodeIds,
}) => {
  const safeIdx = Math.min(trees.length - 1, Math.max(0, selectedTreeIndex));
  const activeTree = trees[safeIdx];
  const [inspectedNode, setInspectedNode] = useState<TreeNode | null>(null);

  const { nodes, width, height } = useMemo(() => {
    if (!activeTree) return { nodes: [], width: 760, height: 240 };
    return layoutTree(activeTree);
  }, [activeTree]);

  const visitedSet = useMemo(() => new Set(visitedNodeIds), [visitedNodeIds]);

  if (!activeTree) return null;

  const focusedNode = inspectedNode ?? activeTree;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Interactive Decision Tree Inspector
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live decision path highlighted in crimson as you adjust video inputs · Click any node to inspect splits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="tree-select" className="text-xs text-slate-500">
            Estimator:
          </label>
          <select
            id="tree-select"
            value={safeIdx}
            onChange={(e) => {
              onSelectTreeIndex(Number(e.target.value));
              setInspectedNode(null);
            }}
            className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-900"
          >
            {trees.map((_, i) => (
              <option key={i} value={i}>
                Tree #{i + 1} {i === 5 ? '(Notebook estimators_[5])' : ''}
              </option>
            ))}
          </select>
          {safeIdx !== 5 && trees.length > 5 && (
            <button
              type="button"
              onClick={() => {
                onSelectTreeIndex(5);
                setInspectedNode(null);
              }}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded whitespace-nowrap shrink-0"
            >
              Reset to Tree #6
            </button>
          )}
        </div>
      </div>

      {/* Scrollable SVG Canvas */}
      <div className="mt-4 overflow-x-auto border border-slate-100 rounded-md bg-slate-50/50">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto block"
          role="img"
          aria-label={`Decision tree ${safeIdx + 1} diagram`}
        >
          {/* Edges */}
          {nodes.map((item) => {
            if (item.parentX === undefined || item.parentY === undefined) return null;
            const onPath = visitedSet.has(item.node.id);
            const x1 = item.parentX;
            const y1 = item.parentY + NODE_H / 2;
            const x2 = item.x;
            const y2 = item.y - NODE_H / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={`edge-${item.node.id}`}>
                <path
                  d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                  fill="none"
                  stroke={onPath ? '#dc2626' : '#cbd5e1'}
                  strokeWidth={onPath ? 2.25 : 1.25}
                />
                {item.branchLabel && (
                  <text
                    x={(x1 + x2) / 2 + (item.branchLabel === '≤' ? -10 : 10)}
                    y={midY - 2}
                    textAnchor="middle"
                    className="text-[10px] font-mono"
                    fill={onPath ? '#b91c1c' : '#64748b'}
                  >
                    {item.branchLabel}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((item) => {
            const { node, x, y } = item;
            const onPath = visitedSet.has(node.id);
            const isSelected = focusedNode.id === node.id;

            const fill = onPath
              ? node.isLeaf
                ? '#fef2f2'
                : '#ffffff'
              : '#ffffff';
            const stroke = isSelected
              ? '#0f172a'
              : onPath
              ? '#dc2626'
              : '#cbd5e1';

            const titleLine =
              !node.isLeaf && node.splitFeature && node.splitThreshold !== undefined
                ? `${FEATURE_LABELS[node.splitFeature]} ≤ ${formatThreshold(
                    node.splitFeature,
                    node.splitThreshold
                  )}`
                : `Leaf · ${node.prediction.toFixed(2)}d`;

            return (
              <g
                key={node.id}
                transform={`translate(${x - NODE_W / 2}, ${y - NODE_H / 2})`}
                onClick={() => setInspectedNode(node)}
                className="cursor-pointer"
              >
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  rx={6}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || onPath ? 1.75 : 1}
                />
                <text
                  x={NODE_W / 2}
                  y={20}
                  textAnchor="middle"
                  className="text-[10.5px] font-semibold"
                  fill={onPath ? '#991b1b' : '#0f172a'}
                >
                  {titleLine.length > 21 ? `${titleLine.slice(0, 20)}…` : titleLine}
                </text>
                <text
                  x={NODE_W / 2}
                  y={37}
                  textAnchor="middle"
                  className="text-[10px] font-mono"
                  fill="#334155"
                >
                  val {node.prediction.toFixed(2)}d · mse {node.mse.toFixed(2)}
                </text>
                <text
                  x={NODE_W / 2}
                  y={52}
                  textAnchor="middle"
                  className="text-[9.5px] font-mono"
                  fill="#64748b"
                >
                  n={node.sampleCount} ({node.samplePct}%)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-xs">
        <div>
          <div className="text-slate-500">Inspected Node</div>
          <div className="font-mono font-semibold text-slate-900 mt-0.5">
            {focusedNode.id} (Depth {focusedNode.depth})
          </div>
        </div>
        <div>
          <div className="text-slate-500">Split Rule</div>
          <div className="font-mono text-slate-900 mt-0.5">
            {!focusedNode.isLeaf &&
            focusedNode.splitFeature &&
            focusedNode.splitThreshold !== undefined
              ? `${FEATURE_LABELS[focusedNode.splitFeature]} ≤ ${formatThreshold(
                  focusedNode.splitFeature,
                  focusedNode.splitThreshold
                )}`
              : 'Terminal Leaf Node'}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Node Prediction &amp; MSE</div>
          <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
            {focusedNode.prediction.toFixed(2)} days · MSE {focusedNode.mse.toFixed(3)}
          </div>
        </div>
        <div>
          <div className="text-slate-500">Training Samples</div>
          <div className="font-mono tabular-nums text-slate-900 mt-0.5">
            {focusedNode.sampleCount.toLocaleString()} ({focusedNode.samplePct}%)
          </div>
        </div>
      </div>
    </div>
  );
};
