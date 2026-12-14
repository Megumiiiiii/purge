import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  FileBox,
  Copy,
  LayoutGrid,
  History,
  Settings,
  HardDrive,
  ChevronUp,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import type { DriveInfo, NavTab, ThemeMode } from "../types/purge";
import { formatBytes } from "../lib/format";
import { MiniDriveMatrix } from "./DotMatrixBar";
import { PurgeLogo } from "./PurgeLogo";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  largeFilesCount: number;
  duplicatesCount: number;
  removedCount: number;
  drives: DriveInfo[];
  selectedDrive: DriveInfo | null;
  onSelectDrive: (mountPoint: string) => void;
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  onQuickToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  largeFilesCount,
  duplicatesCount,
  removedCount,
  drives,
  selectedDrive,
  onSelectDrive,
  resolvedTheme,
  onQuickToggleTheme,
}) => {
  const [driveMenuOpen, setDriveMenuOpen] = useState(false);
  const driveMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!driveMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        driveMenuRef.current &&
        !driveMenuRef.current.contains(e.target as Node)
      ) {
        setDriveMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDriveMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [driveMenuOpen]);
  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: "cleanup", label: "Clean Up", icon: <Sparkles className="h-4 w-4" /> },
    {
      id: "large-files",
      label: "Large Files",
      icon: <FileBox className="h-4 w-4" />,
      badge: largeFilesCount > 0 ? largeFilesCount : undefined,
    },
    {
      id: "duplicates",
      label: "Duplicates",
      icon: <Copy className="h-4 w-4" />,
      badge: duplicatesCount > 0 ? duplicatesCount : undefined,
    },
    {
      id: "storage-map",
      label: "Storage Map",
      icon: <LayoutGrid className="h-4 w-4" />,
    },
  ];

  const usedRatio = selectedDrive
    ? selectedDrive.usedBytes / Math.max(selectedDrive.totalBytes, 1)
    : 0.53;

  return (
    <aside className="glass-panel flex h-full w-[260px] shrink-0 flex-col border-r border-border-default bg-canvas-sidebar px-3.5 py-4 select-none">
      {/* Brand header with custom geometric SVG Purge logo */}
      <div className="flex items-center justify-between px-2 pb-5">
        <div className="flex items-center gap-2.5">
          <PurgeLogo className="h-8 w-8 shrink-0 shadow-sm" />
          <div>
            <div className="text-[17px] font-bold tracking-tight text-fg-default leading-none">
              Purge
            </div>
            <div className="text-[10px] font-medium text-fg-subtle mt-0.5">
              Windows Edition
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onQuickToggleTheme}
          title={`Switch to ${resolvedTheme === "dark" ? "GitHub Light" : "GitHub Dark"} theme`}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-canvas-elevated hover:text-fg-default border border-transparent hover:border-border-muted transition-colors"
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Tools section */}
      <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
        Tools
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                active
                  ? "glass-panel bg-canvas-elevated text-fg-default shadow-sm border border-border-default"
                  : "text-fg-muted hover:bg-canvas-elevated/55 hover:text-fg-default border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className={active ? "text-accent-fg" : "text-fg-subtle"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span className="inline-flex items-center justify-center whitespace-nowrap shrink-0 min-w-[20px] rounded-md bg-canvas-inset border border-border-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-fg-muted tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="my-4 border-t border-border-muted" />

      {/* Recently Removed */}
      <button
        type="button"
        onClick={() => onSelectTab("recently-removed")}
        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
          activeTab === "recently-removed"
            ? "glass-panel bg-canvas-elevated text-fg-default shadow-sm border border-border-default"
            : "text-fg-muted hover:bg-canvas-elevated/55 hover:text-fg-default border border-transparent"
        }`}
      >
        <span className="flex items-center gap-2.5">
          <History
            className={`h-4 w-4 ${
              activeTab === "recently-removed" ? "text-accent-fg" : "text-fg-subtle"
            }`}
          />
          <span>Recently Removed</span>
        </span>
        {removedCount > 0 && (
          <span className="inline-flex items-center justify-center whitespace-nowrap shrink-0 min-w-[20px] rounded-md bg-canvas-inset border border-border-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-fg-muted tabular-nums">
            {removedCount}
          </span>
        )}
      </button>

      <div className="flex-1" />

      {/* Drive card + popover menu */}
      {selectedDrive && (
        <div ref={driveMenuRef} className="relative mb-3">
          {driveMenuOpen && (
            <div
              role="menu"
              aria-label="Select drive"
              className="glass-panel absolute bottom-full left-0 right-0 z-40 mb-2 rounded-2xl border border-border-default bg-canvas-elevated p-1.5 shadow-2xl space-y-1"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                Select Disk
              </div>
              {drives.map((d) => {
                const isSelected = d.mountPoint === selectedDrive.mountPoint;
                const pct = Math.min(
                  100,
                  Math.round((d.usedBytes / Math.max(d.totalBytes, 1)) * 100),
                );
                return (
                  <button
                    key={d.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onSelectDrive(d.mountPoint);
                      setDriveMenuOpen(false);
                    }}
                    className={`w-full rounded-xl px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? "bg-accent-subtle text-fg-default"
                        : "hover:bg-canvas-subtle text-fg-default"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold truncate">
                        <HardDrive className="h-3.5 w-3.5 text-fg-muted shrink-0" />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="rounded bg-canvas-inset border border-border-muted px-1 py-0.5 font-mono text-[9px] font-semibold leading-none text-fg-muted">
                          {d.fileSystem}
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-accent-fg" />
                        )}
                      </div>
                    </div>
                    <div className="mt-1.5 h-1 w-full rounded-full bg-canvas-inset overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct > 88 ? "var(--danger-fg)" : "#f0883e",
                        }}
                      />
                    </div>
                    <div className="mt-1 text-[10px] text-fg-muted tabular-nums">
                      {formatBytes(d.freeBytes)} free of {formatBytes(d.totalBytes)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setDriveMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={driveMenuOpen}
            title="Choose disk to scan"
            className={`glass-panel w-full rounded-2xl border bg-canvas-elevated p-3 text-left transition-colors ${
              driveMenuOpen
                ? "border-accent-fg/70"
                : "border-border-default hover:border-accent-fg/50"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-2 text-xs font-semibold text-fg-default truncate">
                <HardDrive className="h-3.5 w-3.5 text-fg-muted shrink-0" />
                <span className="truncate">{selectedDrive.name}</span>
              </span>
              <ChevronUp
                className={`h-3.5 w-3.5 text-fg-subtle shrink-0 transition-transform duration-150 ${
                  driveMenuOpen ? "rotate-180 text-accent-fg" : ""
                }`}
              />
            </div>
            <MiniDriveMatrix usedRatio={usedRatio} />
            <div className="mt-2 text-[11px] text-fg-muted tabular-nums">
              {formatBytes(selectedDrive.freeBytes)} free of{" "}
              {formatBytes(selectedDrive.totalBytes)}
            </div>
          </button>
        </div>
      )}

      {/* Settings */}
      <button
        type="button"
        onClick={() => onSelectTab("settings")}
        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
          activeTab === "settings"
            ? "glass-panel bg-canvas-elevated text-fg-default shadow-sm border border-border-default"
            : "text-fg-muted hover:bg-canvas-elevated/55 hover:text-fg-default border border-transparent"
        }`}
      >
        <Settings
          className={`h-4 w-4 ${
            activeTab === "settings" ? "text-accent-fg" : "text-fg-subtle"
          }`}
        />
        <span>Settings</span>
      </button>
    </aside>
  );
};
