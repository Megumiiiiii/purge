import React, { useState } from "react";
import { Sun, Moon, Monitor, Shield, Plus, X, Check } from "lucide-react";
import type { PurgeSettings, ThemeMode } from "../types/purge";

interface SettingsViewProps {
  theme: ThemeMode;
  systemScheme: "light" | "dark";
  onChangeTheme: (mode: ThemeMode) => void;
  glassTint: number; // 0 (Clear) .. 100 (Tinted)
  onChangeGlassTint: (val: number) => void;
  settings: PurgeSettings;
  onSaveSettings: (next: PurgeSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  systemScheme,
  onChangeTheme,
  glassTint,
  onChangeGlassTint,
  settings,
  onSaveSettings,
}) => {
  const [newPath, setNewPath] = useState("");

  const addProtectedPath = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPath.trim();
    if (!cleaned) return;
    if (settings.neverTouch.includes(cleaned)) {
      setNewPath("");
      return;
    }
    onSaveSettings({
      ...settings,
      neverTouch: [...settings.neverTouch, cleaned],
    });
    setNewPath("");
  };

  const removeProtectedPath = (target: string) => {
    onSaveSettings({
      ...settings,
      neverTouch: settings.neverTouch.filter((p) => p !== target),
    });
  };

  const themeOptions: Array<{
    id: ThemeMode;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    previewBg: string;
    previewCard: string;
    previewBorder: string;
  }> = [
    {
      id: "light",
      label: "GitHub Light",
      subtitle: "Crisp white canvas with subtle slate surfaces",
      icon: <Sun className="h-4 w-4" />,
      previewBg: "#ffffff",
      previewCard: "#f6f8fa",
      previewBorder: "#d1d9e0",
    },
    {
      id: "dark",
      label: "GitHub Dark",
      subtitle: "Deep #0d1117 canvas with #161b22 cards",
      icon: <Moon className="h-4 w-4" />,
      previewBg: "#0d1117",
      previewCard: "#161b22",
      previewBorder: "#30363d",
    },
    {
      id: "system",
      label: `System (${systemScheme})`,
      subtitle: "Follows your Windows light/dark preference",
      icon: <Monitor className="h-4 w-4" />,
      previewBg: systemScheme === "dark" ? "#0d1117" : "#ffffff",
      previewCard: systemScheme === "dark" ? "#161b22" : "#f6f8fa",
      previewBorder: systemScheme === "dark" ? "#30363d" : "#d1d9e0",
    },
  ];

  const glassLabel =
    glassTint <= 25 ? "Clear" : glassTint >= 75 ? "Tinted" : "Balanced";

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-fg-default">
          Settings
        </h1>
        <p className="text-xs text-fg-muted mt-1">
          Configure appearance, Liquid Glass translucency, safe-by-default guardrails, and protected folders.
        </p>
      </div>

      {/* Appearance */}
      <section className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle p-5 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-fg-default">Appearance</h2>
          <p className="text-xs text-fg-muted mt-0.5">
            Choose between GitHub Light, GitHub Dark, or match Windows automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`flex flex-col rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-accent-fg bg-accent-subtle/40"
                    : "border-border-default bg-canvas-elevated hover:border-fg-subtle"
                }`}
              >
                <div
                  className="mb-3 h-14 w-full rounded-lg border p-2 flex gap-1.5"
                  style={{
                    backgroundColor: opt.previewBg,
                    borderColor: opt.previewBorder,
                  }}
                >
                  <div
                    className="w-1/4 rounded"
                    style={{ backgroundColor: opt.previewCard }}
                  />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div
                      className="h-3 w-1/2 rounded"
                      style={{ backgroundColor: opt.previewCard }}
                    />
                    <div
                      className="flex-1 rounded border"
                      style={{
                        backgroundColor: opt.previewCard,
                        borderColor: opt.previewBorder,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-fg-default min-w-0">
                    <span className="shrink-0">{opt.icon}</span>
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-accent-fg shrink-0" />}
                </div>
                <span className="text-[11px] text-fg-muted mt-1 leading-snug">
                  {opt.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* iOS Liquid Glass Clear <-> Tinted Slider */}
        <div className="pt-4 border-t border-border-muted space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fg-default">
              Liquid Glass
            </span>
            <span className="text-[11px] font-medium text-fg-muted tabular-nums">
              {glassLabel} · {glassTint}%
            </span>
          </div>

          <div className="glass-panel flex items-center gap-4 rounded-full border border-border-default bg-canvas-elevated px-4 py-3">
            {/* Left icon: Clear (transparent outline overlap) */}
            <button
              type="button"
              onClick={() => onChangeGlassTint(0)}
              title="Clear glass"
              className="text-fg-muted hover:text-fg-default transition-colors shrink-0"
            >
              <svg width="22" height="18" viewBox="0 0 22 18" fill="none" aria-hidden="true">
                <rect x="1.5" y="1.5" width="12" height="9.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
                <rect x="7" y="6.5" width="13.5" height="10" rx="5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>

            <div className="relative flex-1 flex flex-col justify-center">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={glassTint}
                onChange={(e) => onChangeGlassTint(Number(e.target.value))}
                aria-label="Liquid Glass opacity from Clear to Tinted"
                className="liquid-slider w-full relative z-10"
              />
              {/* Subtle detent dots under the track like iOS 26 */}
              <div className="pointer-events-none flex justify-between px-4 mt-1.5">
                <span className="h-1 w-1 rounded-full bg-fg-subtle/40" />
                <span className="h-1 w-1 rounded-full bg-fg-subtle/50" />
                <span className="h-1 w-1 rounded-full bg-fg-subtle/40" />
              </div>
            </div>

            {/* Right icon: Tinted (solid filled overlap) */}
            <button
              type="button"
              onClick={() => onChangeGlassTint(100)}
              title="Tinted glass"
              className="text-fg-muted hover:text-fg-default transition-colors shrink-0"
            >
              <svg width="22" height="18" viewBox="0 0 22 18" fill="none" aria-hidden="true">
                <rect x="1.5" y="1.5" width="12" height="9.5" rx="2.5" fill="currentColor" fillOpacity="0.45" />
                <rect x="7" y="6.5" width="13.5" height="10" rx="5" fill="currentColor" />
              </svg>
            </button>
          </div>

          <p className="text-xs text-fg-muted px-1 leading-relaxed">
            Clear is more transparent and tinted increases opacity, adding contrast to content and controls.
          </p>
        </div>
      </section>

      {/* Scanning & Safety Guardrails */}
      <section className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-success-fg" />
          <h2 className="text-sm font-semibold text-fg-default">
            Safe-by-Default Guardrails
          </h2>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-fg-default">
              Skip caches of running apps
            </div>
            <div className="text-[11px] text-fg-muted">
              Avoid touching Chrome, Edge, Discord, VS Code, or Spotify caches while they are open.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.skipRunningApps}
            onChange={(e) =>
              onSaveSettings({ ...settings, skipRunningApps: e.target.checked })
            }
            className="h-4 w-4 rounded cursor-pointer"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border-muted">
          <div>
            <label className="block text-xs font-medium text-fg-default mb-1">
              Stale dev projects (days)
            </label>
            <input
              type="number"
              min={0}
              max={365}
              value={settings.devStaleDays}
              onChange={(e) =>
                onSaveSettings({
                  ...settings,
                  devStaleDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-lg border border-border-default bg-canvas-inset px-3 py-1.5 text-xs text-fg-default tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-default mb-1">
              Large file minimum (MB)
            </label>
            <input
              type="number"
              min={10}
              max={10000}
              value={settings.largeFileMinMb}
              onChange={(e) =>
                onSaveSettings({
                  ...settings,
                  largeFileMinMb: Math.max(10, Number(e.target.value) || 100),
                })
              }
              className="w-full rounded-lg border border-border-default bg-canvas-inset px-3 py-1.5 text-xs text-fg-default tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-default mb-1">
              Duplicate minimum (MB)
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={settings.duplicateMinMb}
              onChange={(e) =>
                onSaveSettings({
                  ...settings,
                  duplicateMinMb: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full rounded-lg border border-border-default bg-canvas-inset px-3 py-1.5 text-xs text-fg-default tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* Never Touch List */}
      <section className="glass-panel rounded-2xl border border-border-default bg-canvas-subtle p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-fg-default">Never Touch List</h2>
          <p className="text-xs text-fg-muted mt-0.5">
            Paths listed here are strictly excluded from all scans and blocked from Recycle Bin removal. Core Windows OS folders and <code>.ssh</code> / <code>.gnupg</code> are always protected.
          </p>
        </div>

        <form onSubmit={addProtectedPath} className="flex gap-2">
          <input
            type="text"
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="e.g. C:\Users\you\Documents\Work"
            className="flex-1 rounded-lg border border-border-default bg-canvas-inset px-3 py-1.5 text-xs font-mono text-fg-default placeholder:text-fg-subtle focus:border-accent-fg focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-accent-emphasis px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5" />
            Protect
          </button>
        </form>

        {settings.neverTouch.length === 0 ? (
          <div className="text-xs text-fg-subtle italic">
            No custom exclusions added yet.
          </div>
        ) : (
          <div className="space-y-1.5">
            {settings.neverTouch.map((path) => (
              <div
                key={path}
                className="flex items-center justify-between gap-2 rounded-lg border border-border-muted bg-canvas-elevated px-3 py-2"
              >
                <span className="text-xs font-mono text-fg-default truncate">{path}</span>
                <button
                  type="button"
                  onClick={() => removeProtectedPath(path)}
                  className="rounded p-1 text-fg-muted hover:text-danger-fg"
                  title="Remove exclusion"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
