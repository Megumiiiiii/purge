import React, { useEffect, useMemo, useRef, useState } from "react";
import type { StorageCategorySlice } from "../types/purge";

interface DotMatrixBarProps {
  slices: StorageCategorySlice[];
  totalBytes: number;
  highlightedId?: string | null;
  onHoverSlice?: (id: string | null) => void;
}

const ROWS = 10;
const CELL_SIZE = 6;
const CELL_GAP = 1.5;

// Deterministic subtle luminance shimmer per cell so the matrix looks tactile like Sweep
function cellJitter(col: number, row: number): number {
  const hash = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
  const frac = hash - Math.floor(hash);
  return 0.72 + frac * 0.28;
}

export const DotMatrixBar: React.FC<DotMatrixBarProps> = ({
  slices,
  totalBytes,
  highlightedId,
  onHoverSlice,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cols, setCols] = useState(88);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const nextCols = Math.max(
          32,
          Math.floor((w + CELL_GAP) / (CELL_SIZE + CELL_GAP)),
        );
        setCols(nextCols);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fill column-by-column (top to bottom, left to right)
  const columns = useMemo(() => {
    const totalCells = ROWS * cols;
    const safeTotal = Math.max(totalBytes, 1);
    const flat: Array<{ id: string | null; color: string }> = [];

    for (const slice of slices) {
      if (slice.bytes <= 0) continue;
      const count = Math.max(
        ROWS,
        Math.round((slice.bytes / safeTotal) * totalCells),
      );
      for (let i = 0; i < count && flat.length < totalCells; i++) {
        flat.push({ id: slice.id, color: slice.color });
      }
    }

    while (flat.length < totalCells) {
      flat.push({ id: null, color: "var(--dot-empty)" });
    }

    const result: Array<Array<{ id: string | null; color: string }>> = [];
    for (let c = 0; c < cols; c++) {
      const col: Array<{ id: string | null; color: string }> = [];
      for (let r = 0; r < ROWS; r++) {
        col.push(flat[c * ROWS + r]);
      }
      result.push(col);
    }
    return result;
  }, [slices, totalBytes, cols]);

  return (
    <div
      className="w-full rounded-xl border border-border-muted bg-canvas-inset px-2 py-2.5 overflow-visible"
      onMouseLeave={() => onHoverSlice?.(null)}
      aria-label="Disk storage breakdown visualization"
    >
      <div
        ref={containerRef}
        className="w-full flex justify-between"
        style={{ gap: `${CELL_GAP}px` }}
      >
        {columns.map((col, colIdx) => {
          // Stagger left-to-right glowing sweep wave across columns
          const colDelayMs = Math.round((colIdx / Math.max(cols, 1)) * 2400);
          return (
            <div
              key={colIdx}
              className="flex flex-col shrink-0"
              style={{ gap: `${CELL_GAP}px` }}
            >
              {col.map((cell, rowIdx) => {
                const isDimmed =
                  highlightedId !== null &&
                  highlightedId !== undefined &&
                  cell.id !== highlightedId;
                const baseOpacity = cell.id
                  ? cellJitter(colIdx, rowIdx)
                  : 0.45 + (cellJitter(colIdx, rowIdx) - 0.72) * 0.6;
                const isColored = cell.id !== null && cell.id !== "system";
                return (
                  <div
                    key={rowIdx}
                    onMouseEnter={() => onHoverSlice?.(cell.id)}
                    className={`rounded-[1.5px] transition-opacity duration-150 ${
                      cell.id ? "matrix-dot-glow" : ""
                    }`}
                    style={{
                      width: `${CELL_SIZE}px`,
                      height: `${CELL_SIZE}px`,
                      backgroundColor: cell.color,
                      color: isColored ? cell.color : "transparent",
                      opacity: isDimmed ? 0.18 : baseOpacity,
                      animationDelay: cell.id
                        ? `${colDelayMs + rowIdx * 24}ms`
                        : undefined,
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface MiniDriveMatrixProps {
  usedRatio: number;
}

export const MiniDriveMatrix: React.FC<MiniDriveMatrixProps> = ({ usedRatio }) => {
  const rows = 3;
  const cols = 22;
  const total = rows * cols;
  const filledCount = Math.min(total, Math.max(1, Math.round(usedRatio * total)));

  const color = usedRatio > 0.88 ? "var(--danger-fg)" : "#f0883e";

  return (
    <div
      className="grid gap-[2px]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cols }).map((_, c) => {
        const colDelayMs = Math.round((c / cols) * 2200);
        return (
          <div key={c} className="flex flex-col gap-[2px]">
            {Array.from({ length: rows }).map((__, r) => {
              const idx = c * rows + r;
              const active = idx < filledCount;
              return (
                <span
                  key={r}
                  className={`aspect-square w-full rounded-[1.5px] ${
                    active ? "matrix-dot-glow" : ""
                  }`}
                  style={{
                    backgroundColor: active ? color : "var(--dot-empty)",
                    color: active ? color : "transparent",
                    opacity: active ? cellJitter(c, r) : 0.72,
                    animationDelay: active ? `${colDelayMs + r * 35}ms` : undefined,
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
