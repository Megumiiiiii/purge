import React, { useState } from "react";
import {
  Copy,
  RefreshCw,
  CheckCircle2,
  Trash2,
  ChevronUp,
  ChevronDown,
  CheckSquare,
} from "lucide-react";
import type { DuplicateGroup } from "../types/purge";
import { formatBytes, formatBytesSplit, formatRelativeDate } from "../lib/format";
import { FileArtworkBanner } from "./FileArtwork";

interface DuplicatesViewProps {
  groups: DuplicateGroup[];
  loading: boolean;
  selectedIds: Set<string>;
  onToggleCopy: (group: DuplicateGroup, copyId: string) => void;
  onSelectAllKeepOldest: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1) : "";
}

export const DuplicatesView: React.FC<DuplicatesViewProps> = ({
  groups,
  loading,
  selectedIds,
  onToggleCopy,
  onSelectAllKeepOldest,
  onRescan,
  onReveal,
}) => {
  const [collapsedHashes, setCollapsedHashes] = useState<Set<string>>(new Set());

  const toggleCollapse = (hash: string) => {
    setCollapsedHashes((prev) => {
      const next = new Set(prev);
      if (next.has(hash)) next.delete(hash);
      else next.add(hash);
      return next;
    });
  };

  const totalReclaimable = groups.reduce((acc, g) => acc + g.reclaimableBytes, 0);
  const reclaimSplit = formatBytesSplit(totalReclaimable);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-28">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-fg-default">
          Duplicates
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-fg-default tabular-nums">
              {reclaimSplit.value}
            </span>
            <span className="text-xs font-bold text-fg-muted">
              {reclaimSplit.unit}
            </span>
            <span className="text-xs text-fg-muted ml-1">
              in extra copies · {groups.length}{" "}
              {groups.length === 1 ? "group" : "groups"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {groups.length > 0 && (
              <button
                type="button"
                onClick={onSelectAllKeepOldest}
                className="glass-panel inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border-default bg-canvas-subtle px-3.5 py-1.5 text-xs font-medium text-fg-default hover:border-accent-fg/60 transition-colors"
              >
                <CheckSquare className="h-3.5 w-3.5 text-accent-fg shrink-0" />
                Select extras (keep oldest)
              </button>
            )}
            <button
              type="button"
              onClick={onRescan}
              disabled={loading}
              className="glass-panel inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border-default bg-canvas-elevated px-3.5 py-1.5 text-xs font-medium text-fg-default hover:border-accent-fg/60 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Hashing..." : "Rescan"}
            </button>
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle flex flex-col items-center justify-center py-16 text-center">
          <Copy className="h-8 w-8 text-fg-subtle mb-2" />
          <div className="text-sm font-medium text-fg-default">
            No duplicates found
          </div>
          <p className="text-xs text-fg-muted mt-1">
            All scanned files have unique SHA-256 content hashes.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const isCollapsed = collapsedHashes.has(group.hash);
            const selectedInGroup = group.copies.filter((c) =>
              selectedIds.has(c.id),
            ).length;
            const keptCount = group.copies.length - selectedInGroup;
            const ext = getExtension(group.copies[0]?.name ?? "");

            return (
              <section
                key={group.hash}
                className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle overflow-hidden"
              >
                {/* Group header */}
                <button
                  type="button"
                  onClick={() => toggleCollapse(group.hash)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-canvas-elevated/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Stacked document icon */}
                    <svg
                      width="30"
                      height="32"
                      viewBox="0 0 30 32"
                      fill="none"
                      className="shrink-0 drop-shadow-sm"
                      aria-hidden="true"
                    >
                      <rect
                        x="7"
                        y="3"
                        width="19"
                        height="24"
                        rx="3.5"
                        fill="#d0d7de"
                        transform="rotate(6 16 15)"
                      />
                      <path
                        d="M6 4H18L24 10V26C24 27.6569 22.6569 29 21 29H6C4.34315 29 3 27.6569 3 26V7C3 5.34315 4.34315 4 6 4Z"
                        fill="#f6f8fa"
                      />
                      <path d="M18 4L24 10H19.5C18.6716 10 18 9.32843 18 8.5V4Z" fill="#c5ced7" />
                    </svg>

                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-fg-default truncate">
                        {group.copies[0]?.name}
                      </div>
                      <div className="text-xs text-fg-muted mt-0.5 tabular-nums">
                        {group.copies.length} copies · {formatBytes(group.sizeBytes)} each
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 shrink-0">
                    <span className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md border border-success-fg/25 bg-success-subtle px-2 py-1 font-mono text-[10px] font-bold leading-none tracking-wider text-success-fg uppercase">
                      {keptCount} KEPT
                    </span>
                    <span className="text-sm font-semibold text-fg-default tabular-nums">
                      {formatBytes(group.sizeBytes)}
                    </span>
                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4 text-fg-subtle" />
                    ) : (
                      <ChevronUp className="h-4 w-4 text-fg-subtle" />
                    )}
                  </div>
                </button>

                {/* Side-by-side copy cards */}
                {!isCollapsed && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 px-5 pb-5 pt-1">
                    {group.copies.map((copy) => {
                      const queuedForTrash = selectedIds.has(copy.id);
                      const isLastKept =
                        !queuedForTrash && selectedInGroup >= group.copies.length - 1;

                      return (
                        <div
                          key={copy.id}
                          className={`flex flex-col rounded-2xl border p-3 transition-colors ${
                            queuedForTrash
                              ? "border-danger-fg/45 bg-canvas-elevated/80"
                              : "border-border-muted bg-canvas-inset/60 hover:border-border-default"
                          }`}
                        >
                          <FileArtworkBanner
                            extension={ext}
                            compact
                            onReveal={() => onReveal(copy.path)}
                          />

                          <div className="mt-3 min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs font-semibold text-fg-default truncate">
                              {copy.name}
                            </div>
                            <div className="text-[11px] font-mono text-fg-muted truncate">
                              {copy.parentDir}
                            </div>
                            <div className="text-[11px] text-fg-subtle pt-0.5">
                              Modified {formatRelativeDate(copy.modifiedAt)}
                              {copy.isOldest ? " · Oldest" : ""}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isLastKept}
                            onClick={() => onToggleCopy(group, copy.id)}
                            title={
                              isLastKept
                                ? "At least one copy must be kept"
                                : queuedForTrash
                                  ? "Switch back to Keep"
                                  : "Queue this copy to move to Recycle Bin"
                            }
                            className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors disabled:opacity-75 disabled:cursor-not-allowed ${
                              queuedForTrash
                                ? "bg-danger-subtle text-danger-fg hover:bg-danger-subtle/80 border border-danger-fg/30"
                                : "bg-success-subtle text-success-fg hover:bg-success-subtle/80 border border-success-fg/25"
                            }`}
                          >
                            {queuedForTrash ? (
                              <>
                                <Trash2 className="h-3.5 w-3.5" />
                                Move to Trash
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Keep
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
