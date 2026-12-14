import React, { useMemo, useState } from "react";
import {
  Folder,
  File,
  ArrowLeft,
  FolderOpen,
  ShieldAlert,
  RefreshCw,
} from "lucide-react";
import type { StorageNode } from "../types/purge";
import { formatBytes } from "../lib/format";

interface StorageMapViewProps {
  node: StorageNode | null;
  loading: boolean;
  historyStack: string[];
  onDrillDown: (path: string) => void;
  onGoBack: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  onAddNeverTouch: (path: string) => void;
}

const BUBBLE_PALETTE = [
  "#388bfd",
  "#3fb950",
  "#a371f7",
  "#f0883e",
  "#39c5cf",
  "#db61a2",
  "#e3b341",
  "#58a6ff",
];

const ROW_METER_DOTS = 32;

interface PackedBubble {
  node: StorageNode;
  x: number;
  y: number;
  r: number;
  color: string;
  pct: number;
}

function packBubbles(items: StorageNode[], totalBytes: number): {
  bubbles: PackedBubble[];
  viewBox: string;
} {
  if (items.length === 0) {
    return { bubbles: [], viewBox: "0 0 600 320" };
  }

  const maxBytes = Math.max(...items.map((i) => i.sizeBytes), 1);
  const padding = 7;

  const sized = items.map((item, idx) => {
    const ratio = Math.sqrt(item.sizeBytes / maxBytes);
    const r = Math.round(28 + ratio * 48);
    return {
      node: item,
      r,
      color: BUBBLE_PALETTE[idx % BUBBLE_PALETTE.length],
      pct: Math.round((item.sizeBytes / Math.max(totalBytes, 1)) * 100),
    };
  });

  const placed: PackedBubble[] = [];

  for (let i = 0; i < sized.length; i++) {
    const curr = sized[i];
    if (i === 0) {
      placed.push({ ...curr, x: 0, y: 0 });
      continue;
    }

    let bestX = 0;
    let bestY = 0;
    let bestScore = Infinity;
    const goldenAngle = 2.399963229728653;

    for (let step = 0; step < 900; step++) {
      const dist = 4 + step * 1.45;
      const angle = step * goldenAngle;
      const cx = Math.cos(angle) * dist * 1.38;
      const cy = Math.sin(angle) * dist * 0.78;

      let overlaps = false;
      for (const p of placed) {
        const dx = cx - p.x;
        const dy = cy - p.y;
        const minDist = curr.r + p.r + padding;
        if (dx * dx + dy * dy < minDist * minDist) {
          overlaps = true;
          break;
        }
      }

      if (!overlaps) {
        const score = (cx * cx) / 2.2 + cy * cy;
        if (score < bestScore) {
          bestScore = score;
          bestX = cx;
          bestY = cy;
        }
        if (step > 180) break;
      }
    }

    placed.push({ ...curr, x: bestX, y: bestY });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const b of placed) {
    minX = Math.min(minX, b.x - b.r);
    maxX = Math.max(maxX, b.x + b.r);
    minY = Math.min(minY, b.y - b.r);
    maxY = Math.max(maxY, b.y + b.r);
  }

  const margin = 16;
  const vbX = minX - margin;
  const vbY = minY - margin;
  const vbW = Math.max(maxX - minX + margin * 2, 240);
  const vbH = Math.max(maxY - minY + margin * 2, 180);

  return {
    bubbles: placed,
    viewBox: `${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`,
  };
}

function truncateLabel(name: string, radius: number): string {
  const maxChars = Math.max(5, Math.floor(radius / 5.2));
  return name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;
}

export const StorageMapView: React.FC<StorageMapViewProps> = ({
  node,
  loading,
  historyStack,
  onDrillDown,
  onGoBack,
  onRescan,
  onReveal,
  onAddNeverTouch,
}) => {
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);

  const total = Math.max(node?.sizeBytes ?? 0, 1);
  const topBlocks = useMemo(() => (node ? node.children.slice(0, 12) : []), [node]);
  const { bubbles, viewBox } = useMemo(
    () => packBubbles(topBlocks, total),
    [topBlocks, total],
  );

  const hoveredBubble = useMemo(
    () => bubbles.find((b) => b.node.path === hoveredPath) ?? null,
    [bubbles, hoveredPath],
  );

  if (!node) {
    return (
      <div className="flex h-full items-center justify-center text-fg-muted">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Mapping storage folders...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {historyStack.length > 0 && (
              <button
                type="button"
                onClick={onGoBack}
                className="glass-panel rounded-full border border-border-default bg-canvas-subtle p-1.5 text-fg-muted hover:text-fg-default"
                title="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h1 className="text-2xl font-bold tracking-tight text-fg-default truncate">
              Storage Map
            </h1>
          </div>
          <p className="text-xs font-mono text-fg-subtle mt-1 truncate">
            {node.path} · {formatBytes(node.sizeBytes)}
          </p>
        </div>

        <button
          type="button"
          onClick={onRescan}
          disabled={loading}
          className="glass-panel inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border border-border-default bg-canvas-elevated px-3.5 py-1.5 text-xs font-medium text-fg-default hover:border-accent-fg/60 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Interactive Liquid Glass Bubble Map */}
      <div className="glass-panel artwork-dot-grid relative rounded-2xl border border-border-default bg-canvas-subtle p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-2 px-1 text-[11px] text-fg-muted min-h-[18px]">
          {hoveredBubble ? (
            <span className="flex items-center gap-2 truncate">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: hoveredBubble.color }}
              />
              <strong className="text-fg-default truncate">
                {hoveredBubble.node.name}
              </strong>
              <span className="tabular-nums">
                {formatBytes(hoveredBubble.node.sizeBytes)} ({hoveredBubble.pct}%)
              </span>
              {hoveredBubble.node.isDir && (
                <span className="text-fg-subtle">· Click to open</span>
              )}
            </span>
          ) : (
            <span>Bubble size reflects disk footprint · Click any folder to inspect</span>
          )}
        </div>

        <svg
          viewBox={viewBox}
          className="w-full h-[290px] sm:h-[330px] select-none"
          role="img"
          aria-label="Storage bubble map"
        >
          <defs>
            {bubbles.map((b, idx) => (
              <radialGradient
                key={b.node.path}
                id={`bubble-grad-${idx}`}
                cx="32%"
                cy="28%"
                r="72%"
              >
                <stop offset="0%" stopColor={b.color} stopOpacity="0.44" />
                <stop offset="65%" stopColor={b.color} stopOpacity="0.2" />
                <stop offset="100%" stopColor={b.color} stopOpacity="0.1" />
              </radialGradient>
            ))}
          </defs>

          {bubbles.map((b, idx) => {
            const isHovered = hoveredPath === b.node.path;
            const isDimmed = hoveredPath !== null && !isHovered;
            const clickable = b.node.isDir;

            return (
              <g
                key={b.node.path}
                transform={`translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)})`}
                onMouseEnter={() => setHoveredPath(b.node.path)}
                onMouseLeave={() => setHoveredPath(null)}
                onClick={() => clickable && onDrillDown(b.node.path)}
                style={{
                  cursor: clickable ? "pointer" : "default",
                  opacity: isDimmed ? 0.32 : 1,
                  transition: "opacity 160ms ease",
                }}
              >
                <circle
                  r={isHovered ? b.r + 3 : b.r}
                  fill={`url(#bubble-grad-${idx})`}
                  stroke={b.color}
                  strokeWidth={isHovered ? 2.2 : 1.35}
                  strokeOpacity={isHovered ? 0.98 : 0.65}
                  style={{ transition: "r 160ms ease, stroke-width 160ms ease" }}
                />

                {/* Specular glass arc */}
                <path
                  d={`M ${(-b.r * 0.55).toFixed(1)} ${(-b.r * 0.52).toFixed(1)} A ${(b.r * 0.78).toFixed(1)} ${(b.r * 0.78).toFixed(1)} 0 0 1 ${(b.r * 0.35).toFixed(1)} ${(-b.r * 0.68).toFixed(1)}`}
                  fill="none"
                  stroke="white"
                  strokeOpacity="0.22"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  style={{ pointerEvents: "none" }}
                />

                <text
                  textAnchor="middle"
                  dy={b.r >= 42 ? "-0.35em" : "-0.15em"}
                  fill="var(--fg-default)"
                  fontSize={b.r >= 58 ? 13 : b.r >= 42 ? 11.5 : 9.5}
                  fontWeight={600}
                  style={{ pointerEvents: "none" }}
                >
                  {truncateLabel(b.node.name, b.r)}
                </text>

                <text
                  textAnchor="middle"
                  dy={b.r >= 42 ? "1.0em" : "1.1em"}
                  fill="var(--fg-muted)"
                  fontSize={b.r >= 58 ? 11 : b.r >= 42 ? 10 : 8.5}
                  fontWeight={500}
                  style={{ pointerEvents: "none", fontVariantNumeric: "tabular-nums" }}
                >
                  {formatBytes(b.node.sizeBytes, 1)}
                </text>

                {b.r >= 54 && (
                  <text
                    textAnchor="middle"
                    dy="2.35em"
                    fill={b.color}
                    fontSize={9.5}
                    fontWeight={600}
                    style={{ pointerEvents: "none" }}
                  >
                    {b.pct}%
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Size-ranked list with dot-meter bars */}
      <div className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle divide-y divide-border-muted overflow-hidden">
        {node.children.map((child, idx) => {
          const filledDots = Math.max(
            1,
            Math.round((child.sizeBytes / total) * ROW_METER_DOTS),
          );
          const color = BUBBLE_PALETTE[idx % BUBBLE_PALETTE.length];
          const isHighlighted = hoveredPath === child.path;
          return (
            <div
              key={child.path}
              onMouseEnter={() => setHoveredPath(child.path)}
              onMouseLeave={() => setHoveredPath(null)}
              className={`group flex items-center gap-3.5 px-4 py-3 transition-colors ${
                isHighlighted ? "bg-canvas-elevated" : "hover:bg-canvas-elevated/60"
              }`}
            >
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-muted bg-canvas-inset"
                style={{ color }}
              >
                {child.isDir ? (
                  <Folder className="h-4 w-4" />
                ) : (
                  <File className="h-4 w-4" />
                )}
              </div>

              <button
                type="button"
                onClick={() => child.isDir && onDrillDown(child.path)}
                disabled={!child.isDir}
                className="min-w-0 flex-1 text-left disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-fg-default truncate">
                    {child.name}
                  </span>
                  <span
                    className="text-xs font-bold tabular-nums shrink-0"
                    style={{ color }}
                  >
                    {formatBytes(child.sizeBytes)}
                  </span>
                </div>
                <div
                  className="mt-2 grid gap-[2px]"
                  style={{
                    gridTemplateColumns: `repeat(${ROW_METER_DOTS}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: ROW_METER_DOTS }).map((_, i) => (
                    <span
                      key={i}
                      className="h-[5px] rounded-[1.5px]"
                      style={{
                        backgroundColor: i < filledDots ? color : "var(--dot-empty)",
                        opacity: i < filledDots ? 0.92 : 0.4,
                      }}
                    />
                  ))}
                </div>
              </button>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => onReveal(child.path)}
                  title="Reveal in File Explorer"
                  className="rounded-md p-1.5 text-fg-muted hover:bg-canvas-inset hover:text-fg-default"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onAddNeverTouch(child.path)}
                  title="Add to Never Touch list"
                  className="rounded-md p-1.5 text-fg-muted hover:bg-canvas-inset hover:text-attention-fg"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
