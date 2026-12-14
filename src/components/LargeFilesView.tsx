import React, { useMemo, useState } from "react";
import { FileBox, RefreshCw, Search, ArrowDown, ArrowUp } from "lucide-react";
import type { LargeFileEntry } from "../types/purge";
import { formatBytes, formatBytesSplit, formatRelativeDate } from "../lib/format";
import { FileArtworkBanner, getFileTypeTheme } from "./FileArtwork";

interface LargeFilesViewProps {
  files: LargeFileEntry[];
  loading: boolean;
  minMb: number;
  selectedIds: Set<string>;
  onToggleFile: (id: string) => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  onAddNeverTouch: (path: string) => void;
}

const FILTER_GROUPS: Record<string, string[]> = {
  all: [],
  video: ["mp4", "mkv", "mov", "avi", "webm", "wmv"],
  archive: ["zip", "rar", "7z", "tar", "gz", "tgz"],
  image: ["iso", "vhdx", "vmdk", "img", "dmg"],
  installer: ["exe", "msi", "msix"],
};

const METER_DOTS = 28;

export const LargeFilesView: React.FC<LargeFilesViewProps> = ({
  files,
  loading,
  minMb,
  selectedIds,
  onToggleFile,
  onRescan,
  onReveal,
  onAddNeverTouch,
}) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"size" | "date">("size");
  const [descending, setDescending] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const exts = FILTER_GROUPS[filter] ?? [];
    const list = files.filter((f) => {
      if (exts.length > 0 && !exts.includes(f.extension)) return false;
      if (
        q &&
        !f.name.toLowerCase().includes(q) &&
        !f.path.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const dir = descending ? 1 : -1;
      if (sortBy === "size") return (b.sizeBytes - a.sizeBytes) * dir;
      const ta = a.modifiedAt ? new Date(a.modifiedAt).getTime() : 0;
      const tb = b.modifiedAt ? new Date(b.modifiedAt).getTime() : 0;
      return (tb - ta) * dir;
    });
  }, [files, query, filter, sortBy, descending]);

  const totalBytes = filtered.reduce((acc, f) => acc + f.sizeBytes, 0);
  const maxBytes = Math.max(...filtered.map((f) => f.sizeBytes), 1);
  const totalSplit = formatBytesSplit(totalBytes);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-28">
      {/* Header matching Sweep Large.png */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-fg-default">
          Large Files
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-fg-default tabular-nums">
              {totalSplit.value}
            </span>
            <span className="text-xs font-bold text-fg-muted">
              {totalSplit.unit}
            </span>
            <span className="text-xs text-fg-muted ml-1">
              across {filtered.length} {filtered.length === 1 ? "file" : "files"} (≥{" "}
              {minMb} MB)
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "size" | "date")}
              aria-label="Sort large files"
              className="glass-panel rounded-full border border-border-default bg-canvas-subtle px-3 py-1.5 text-xs font-medium text-fg-default focus:border-accent-fg focus:outline-none cursor-pointer"
            >
              <option value="size">Size</option>
              <option value="date">Date</option>
            </select>

            <button
              type="button"
              onClick={() => setDescending((d) => !d)}
              title={descending ? "Descending" : "Ascending"}
              className="glass-panel rounded-full border border-border-default bg-canvas-subtle p-1.5 text-fg-muted hover:text-fg-default transition-colors"
            >
              {descending ? (
                <ArrowDown className="h-3.5 w-3.5" />
              ) : (
                <ArrowUp className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onRescan}
              disabled={loading}
              className="glass-panel inline-flex items-center gap-1.5 rounded-full border border-border-default bg-canvas-elevated px-3.5 py-1.5 text-xs font-medium text-fg-default hover:border-accent-fg/60 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Scanning..." : "Rescan"}
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-fg-subtle" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name or path..."
            className="glass-panel w-full rounded-full border border-border-default bg-canvas-subtle pl-8 pr-3 py-1.5 text-xs text-fg-default placeholder:text-fg-subtle focus:border-accent-fg focus:outline-none"
          />
        </div>

        <div className="glass-panel flex items-center gap-1 rounded-full border border-border-default bg-canvas-subtle p-1">
          {(["all", "video", "archive", "image", "installer"] as const).map(
            (key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                  filter === key
                    ? "bg-canvas-elevated text-fg-default shadow-sm"
                    : "text-fg-muted hover:text-fg-default"
                }`}
              >
                {key === "image" ? "Disk/VM" : key}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Sweep-style 3-column card grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle flex flex-col items-center justify-center py-16 text-center">
          <FileBox className="h-8 w-8 text-fg-subtle mb-2" />
          <div className="text-sm font-medium text-fg-default">
            No large files found
          </div>
          <p className="text-xs text-fg-muted mt-1">
            Try lowering the minimum size threshold in Settings or clearing the search filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((file) => {
            const checked = selectedIds.has(file.id);
            const theme = getFileTypeTheme(file.extension);
            const filledDots = Math.max(
              2,
              Math.round((file.sizeBytes / maxBytes) * METER_DOTS),
            );

            return (
              <div
                key={file.id}
                onClick={() => onToggleFile(file.id)}
                className={`glass-panel group cursor-pointer flex flex-col rounded-2xl border p-3.5 transition-all ${
                  checked
                    ? "border-accent-fg bg-canvas-elevated shadow-lg"
                    : "border-border-default bg-canvas-subtle hover:border-fg-subtle/60"
                }`}
              >
                <FileArtworkBanner
                  extension={file.extension}
                  onReveal={() => onReveal(file.path)}
                  onAddNeverTouch={() => onAddNeverTouch(file.path)}
                />

                <div className="mt-3 flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => onToggleFile(file.id)}
                    aria-label={`Select ${file.name}`}
                    className="h-4 w-4 rounded border-border-default cursor-pointer shrink-0"
                  />
                  <span className="text-xs font-semibold text-fg-default truncate">
                    {file.name}
                  </span>
                </div>

                <div className="mt-1 text-[11px] font-mono text-fg-muted truncate">
                  {file.parentDir}
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2 text-xs">
                  <span
                    className="font-bold tabular-nums"
                    style={{ color: theme.accent }}
                  >
                    {formatBytes(file.sizeBytes)}
                  </span>
                  <span className="text-[11px] text-fg-subtle truncate">
                    Opened {formatRelativeDate(file.accessedAt ?? file.modifiedAt)}
                  </span>
                </div>

                {/* Proportional dot-meter bar at bottom of card */}
                <div
                  className="mt-2.5 grid gap-[2px]"
                  style={{
                    gridTemplateColumns: `repeat(${METER_DOTS}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: METER_DOTS }).map((_, i) => (
                    <span
                      key={i}
                      className="h-[5px] rounded-[1.5px]"
                      style={{
                        backgroundColor:
                          i < filledDots ? theme.accent : "var(--dot-empty)",
                        opacity: i < filledDots ? 0.92 : 0.45,
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
