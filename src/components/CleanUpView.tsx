import React, { useState } from "react";
import {
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Layers,
  Globe,
  Package,
  Cpu,
  FolderCode,
  Sparkles,
  Download,
  Zap,
  Wrench,
  Terminal,
  Boxes,
  FolderOpen,
  ShieldAlert,
  AppWindow,
  Code2,
  FileText,
  Image as ImageIcon,
  Film,
  Music,
  HardDrive,
  Box,
} from "lucide-react";
import type { CleanupCategory, ScanResult } from "../types/purge";
import { formatBytes, formatBytesSplit, formatTimeShort } from "../lib/format";
import { DotMatrixBar } from "./DotMatrixBar";

interface CleanUpViewProps {
  scanResult: ScanResult | null;
  scanning: boolean;
  selectedItemIds: Set<string>;
  onToggleItem: (itemId: string) => void;
  onToggleCategory: (category: CleanupCategory) => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  onAddNeverTouch: (path: string) => void;
}

function getCategoryIcon(icon: string) {
  const cls = "h-4 w-4";
  switch (icon) {
    case "layers":
      return <Layers className={cls} />;
    case "globe":
      return <Globe className={cls} />;
    case "package":
      return <Package className={cls} />;
    case "cpu":
      return <Cpu className={cls} />;
    case "folder-code":
      return <FolderCode className={cls} />;
    case "sparkles":
      return <Sparkles className={cls} />;
    case "download":
      return <Download className={cls} />;
    case "zap":
      return <Zap className={cls} />;
    case "wrench":
      return <Wrench className={cls} />;
    case "terminal":
      return <Terminal className={cls} />;
    default:
      return <Boxes className={cls} />;
  }
}

function getSliceIcon(id: string) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (id) {
    case "apps":
      return <AppWindow className={cls} />;
    case "developer":
      return <Code2 className={cls} />;
    case "documents":
      return <FileText className={cls} />;
    case "photos":
      return <ImageIcon className={cls} />;
    case "videos":
      return <Film className={cls} />;
    case "music":
      return <Music className={cls} />;
    case "caches":
      return <Box className={cls} />;
    default:
      return <HardDrive className={cls} />;
  }
}

export const CleanUpView: React.FC<CleanUpViewProps> = ({
  scanResult,
  scanning,
  selectedItemIds,
  onToggleItem,
  onToggleCategory,
  onRescan,
  onReveal,
  onAddNeverTouch,
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const toggleExpand = (catId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  if (!scanResult) {
    return (
      <div className="flex h-full items-center justify-center text-fg-muted">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Scanning disk and safe caches...
      </div>
    );
  }

  const { overview, categories } = scanResult;
  const usedSplit = formatBytesSplit(overview.drive.usedBytes);

  const safeCategories = categories.filter((c) => c.tier === "safe");
  const reviewCategories = categories.filter((c) => c.tier === "review");
  const safeTotal = safeCategories.reduce((acc, c) => acc + c.totalBytes, 0);
  const reviewTotal = reviewCategories.reduce((acc, c) => acc + c.totalBytes, 0);

  const renderCategoryList = (list: CleanupCategory[], tier: "safe" | "review") => {
    if (list.length === 0) {
      return (
        <div className="rounded-xl border border-border-default bg-canvas-subtle px-4 py-5 text-sm text-fg-muted">
          {tier === "safe"
            ? "Everything looks spotless — no safe caches found."
            : "No stale developer builds, AI caches, or old installers detected."}
        </div>
      );
    }

    return (
      <div className="glass-panel divide-y divide-border-muted rounded-2xl border border-border-default bg-canvas-subtle overflow-hidden">
        {list.map((cat) => {
          const allSelected =
            cat.items.length > 0 && cat.items.every((i) => selectedItemIds.has(i.id));
          const someSelected =
            !allSelected && cat.items.some((i) => selectedItemIds.has(i.id));
          const isExpanded = expandedIds.has(cat.id);

          return (
            <div key={cat.id}>
              <div className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-canvas-elevated/60 transition-colors">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someSelected;
                  }}
                  onChange={() => onToggleCategory(cat)}
                  aria-label={`Select ${cat.title}`}
                  className="h-4 w-4 rounded border-border-default cursor-pointer shrink-0"
                />

                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-muted ${
                    tier === "safe"
                      ? "bg-accent-subtle text-accent-fg"
                      : "bg-attention-subtle text-attention-fg"
                  }`}
                >
                  {getCategoryIcon(cat.icon)}
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpand(cat.id)}
                  className="flex flex-1 items-center justify-between gap-4 text-left min-w-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-fg-default truncate">
                        {cat.title}
                      </span>
                      <span className="inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-md bg-canvas-inset border border-border-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-fg-muted tabular-nums">
                        {cat.items.length}
                      </span>
                      {cat.skippedRunning.length > 0 && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md border border-attention-fg/25 bg-attention-subtle px-2 py-0.5 text-[10px] font-semibold leading-none text-attention-fg">
                          <span className="h-1.5 w-1.5 rounded-full bg-attention-fg" />
                          {cat.skippedRunning.length} running skipped
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5 truncate">
                      {cat.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-sm font-medium text-fg-default tabular-nums">
                      {formatBytes(cat.totalBytes)}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-fg-subtle" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-fg-subtle" />
                    )}
                  </div>
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-border-muted bg-canvas-inset/60 px-4 py-2 space-y-1">
                  {cat.items.map((item) => {
                    const checked = selectedItemIds.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className="group flex items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-canvas-elevated/70 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleItem(item.id)}
                          aria-label={`Select ${item.name}`}
                          className="h-3.5 w-3.5 rounded border-border-default cursor-pointer shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-fg-default truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] font-mono text-fg-subtle truncate">
                            {item.path}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onReveal(item.path)}
                            title="Reveal in File Explorer"
                            className="rounded-md p-1.5 text-fg-muted hover:bg-canvas-subtle hover:text-fg-default"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAddNeverTouch(item.path)}
                            title="Add to Never Touch list"
                            className="rounded-md p-1.5 text-fg-muted hover:bg-canvas-subtle hover:text-attention-fg"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="text-xs font-medium text-fg-muted tabular-nums shrink-0 min-w-[64px] text-right">
                          {formatBytes(item.sizeBytes)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-28">
      {/* Header */}
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-fg-default">
          Clean Up
        </h1>
        <span className="text-xs text-fg-subtle tabular-nums">
          Last scan {formatTimeShort(scanResult.scannedAt)}
        </span>
      </div>

      {/* Storage Overview Card */}
      <section className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-3xl font-bold tracking-tight text-fg-default tabular-nums">
              {usedSplit.value}
            </span>
            <span className="text-sm font-semibold text-fg-muted">
              {usedSplit.unit}
            </span>
            <span className="text-sm text-fg-muted tabular-nums whitespace-nowrap">
              of {formatBytes(overview.drive.totalBytes)} used
            </span>
          </div>

          <button
            type="button"
            onClick={onRescan}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-canvas-elevated px-3 py-1.5 text-xs font-medium text-fg-default hover:border-accent-fg/60 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Scanning..." : "Rescan"}
          </button>
        </div>

        <DotMatrixBar
          slices={overview.slices}
          totalBytes={overview.drive.totalBytes}
          highlightedId={hoveredSlice}
          onHoverSlice={setHoveredSlice}
        />

        {/* 3-column storage legend */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-2.5 pt-1">
          {overview.slices.map((slice) => {
            const active = hoveredSlice === slice.id;
            return (
              <div
                key={slice.id}
                onMouseEnter={() => setHoveredSlice(slice.id)}
                onMouseLeave={() => setHoveredSlice(null)}
                className={`flex items-center justify-between text-xs rounded-md px-1.5 py-1 transition-colors cursor-default ${
                  active ? "bg-canvas-elevated" : ""
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span style={{ color: slice.color }}>{getSliceIcon(slice.id)}</span>
                  <span className="font-medium text-fg-default truncate">
                    {slice.label}
                  </span>
                </span>
                <span className="text-fg-muted tabular-nums ml-2 shrink-0">
                  {formatBytes(slice.bytes)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safe to remove */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-fg-default">
            <ShieldCheck className="h-4 w-4 text-success-fg" />
            <span>Safe to remove</span>
          </div>
          <span className="text-xs font-medium text-fg-muted tabular-nums">
            {formatBytes(safeTotal)}
          </span>
        </div>
        {renderCategoryList(safeCategories, "safe")}
      </section>

      {/* Review before removing */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-fg-default">
            <AlertCircle className="h-4 w-4 text-attention-fg" />
            <span>Review before removing</span>
          </div>
          <span className="text-xs font-medium text-fg-muted tabular-nums">
            {formatBytes(reviewTotal)}
          </span>
        </div>
        {renderCategoryList(reviewCategories, "review")}
      </section>
    </div>
  );
};
