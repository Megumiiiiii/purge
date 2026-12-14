import React from "react";
import { History, RotateCcw, CheckCircle2, Trash2 } from "lucide-react";
import type { RemovalSession } from "../types/purge";
import { formatBytes, formatTimeShort } from "../lib/format";

interface RecentlyRemovedViewProps {
  sessions: RemovalSession[];
  onRestoreItem: (itemId: string, originalPath: string) => void;
  onClearHistory: () => void;
}

export const RecentlyRemovedView: React.FC<RecentlyRemovedViewProps> = ({
  sessions,
  onRestoreItem,
  onClearHistory,
}) => {
  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg-default">
            Recently Removed
          </h1>
          <p className="text-xs text-fg-muted mt-1">
            Everything Purge cleans goes to the Windows Recycle Bin first. Put back anything you changed your mind about.
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-canvas-subtle px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-danger-fg hover:border-danger-fg/50 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear log
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-border-default bg-canvas-subtle flex flex-col items-center justify-center py-16 text-center">
          <History className="h-8 w-8 text-fg-subtle mb-2" />
          <div className="text-sm font-medium text-fg-default">No cleanup history yet</div>
          <p className="text-xs text-fg-muted mt-1 max-w-sm">
            Items moved to the Recycle Bin from Clean Up, Large Files, or Duplicates will appear here with one-click restore.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <div
              key={session.id}
              className="rounded-xl border border-border-default bg-canvas-subtle overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-border-muted bg-canvas-inset/50 px-4 py-2.5 text-xs">
                <span className="font-semibold text-fg-default">
                  {new Date(session.createdAt).toLocaleDateString()} at{" "}
                  {formatTimeShort(session.createdAt)}
                </span>
                <span className="text-fg-muted tabular-nums">
                  {session.items.length} {session.items.length === 1 ? "item" : "items"} ·{" "}
                  {formatBytes(session.totalBytes)}
                </span>
              </div>

              <div className="divide-y divide-border-muted">
                {session.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-fg-default truncate">
                          {item.name}
                        </span>
                        <span className="inline-flex items-center whitespace-nowrap shrink-0 rounded-md bg-canvas-inset border border-border-muted px-2 py-0.5 text-[10px] font-medium leading-none text-fg-muted">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-fg-subtle truncate mt-0.5">
                        {item.originalPath}
                      </div>
                    </div>

                    <span className="text-xs font-medium text-fg-muted tabular-nums shrink-0">
                      {formatBytes(item.sizeBytes)}
                    </span>

                    {item.restored ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-success-subtle px-2.5 py-1 text-xs font-medium text-success-fg shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Restored
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRestoreItem(item.id, item.originalPath)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-canvas-elevated px-2.5 py-1 text-xs font-medium text-fg-default hover:border-accent-fg transition-colors shrink-0"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Put Back
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
