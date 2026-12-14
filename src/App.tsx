import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  CleanupCategory,
  DriveInfo,
  DuplicateGroup,
  LargeFileEntry,
  NavTab,
  PurgeSettings,
  RemovalSession,
  ScanResult,
  StorageNode,
  ThemeMode,
  TrashMoveRequest,
} from "./types/purge";
import * as api from "./lib/api";
import { DEFAULT_SETTINGS } from "./lib/mockData";
import { formatBytes } from "./lib/format";
import { Sidebar } from "./components/Sidebar";
import { CleanUpView } from "./components/CleanUpView";
import { LargeFilesView } from "./components/LargeFilesView";
import { DuplicatesView } from "./components/DuplicatesView";
import { StorageMapView } from "./components/StorageMapView";
import { RecentlyRemovedView } from "./components/RecentlyRemovedView";
import { SettingsView } from "./components/SettingsView";
import { HoldToTrashBar } from "./components/HoldToTrashBar";

function readStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem("color-scheme");
    if (val === "light" || val === "dark") return val;
  } catch {
    // ignore storage errors
  }
  return "system";
}

function applyThemeToMeta(mode: ThemeMode) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = mode === "system" ? "light dark" : mode;
  }
  try {
    if (mode === "system") {
      localStorage.removeItem("color-scheme");
    } else {
      localStorage.setItem("color-scheme", mode);
    }
  } catch {
    // ignore storage errors
  }
}

function readStoredGlassTint(): number {
  try {
    const raw = localStorage.getItem("purge-glass-tint");
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0 && n <= 100) return n;
    }
  } catch {
    // ignore
  }
  return 35;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("cleanup");

  // Theme state following Modern Web Guidance (color-scheme meta + matchMedia change listener)
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const [glassTint, setGlassTint] = useState<number>(readStoredGlassTint);
  const [systemScheme, setSystemScheme] = useState<"light" | "dark">(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light",
  );

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--glass-tint",
      (glassTint / 100).toFixed(2),
    );
    try {
      localStorage.setItem("purge-glass-tint", String(glassTint));
    } catch {
      // ignore
    }
  }, [glassTint]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) =>
      setSystemScheme(e.matches ? "dark" : "light");
    mql.addEventListener("change", onChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        setTheme(readStoredTheme());
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      mql.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const resolvedTheme: "light" | "dark" =
    theme === "system" ? systemScheme : theme;

  const handleSetTheme = useCallback((mode: ThemeMode) => {
    setTheme(mode);
    applyThemeToMeta(mode);
  }, []);

  const handleQuickToggleTheme = useCallback(() => {
    const target: "light" | "dark" = resolvedTheme === "dark" ? "light" : "dark";
    if (target === systemScheme) {
      handleSetTheme("system");
    } else {
      handleSetTheme(target);
    }
  }, [resolvedTheme, systemScheme, handleSetTheme]);

  // Core app state
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [driveIndex, setDriveIndex] = useState(0);
  const [settings, setSettings] = useState<PurgeSettings>(DEFAULT_SETTINGS);

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanningCleanup, setScanningCleanup] = useState(false);

  const [largeFiles, setLargeFiles] = useState<LargeFileEntry[]>([]);
  const [scanningLarge, setScanningLarge] = useState(false);

  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [scanningDuplicates, setScanningDuplicates] = useState(false);

  const [storageNode, setStorageNode] = useState<StorageNode | null>(null);
  const [storageStack, setStorageStack] = useState<string[]>([]);
  const [loadingMap, setLoadingMap] = useState(false);

  const [history, setHistory] = useState<RemovalSession[]>([]);

  // Per-view selections
  const [cleanupSelection, setCleanupSelection] = useState<Set<string>>(new Set());
  const [largeSelection, setLargeSelection] = useState<Set<string>>(new Set());
  const [dupSelection, setDupSelection] = useState<Set<string>>(new Set());

  const [movingToTrash, setMovingToTrash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  }, []);

  const selectedDrive = drives[driveIndex] ?? scanResult?.overview.drive ?? null;

  const runCleanupScan = useCallback(async (mount?: string) => {
    setScanningCleanup(true);
    try {
      const res = await api.scanCleanup(mount);
      setScanResult(res);
      // Safe-by-default: ONLY pre-select items marked selectedByDefault (tier === "safe")
      const initial = new Set<string>();
      for (const cat of res.categories) {
        if (cat.tier === "safe") {
          for (const item of cat.items) {
            if (item.selectedByDefault) initial.add(item.id);
          }
        }
      }
      setCleanupSelection(initial);
    } finally {
      setScanningCleanup(false);
    }
  }, []);

  const resolveDriveRoot = useCallback((mountPoint?: string): string | undefined => {
    if (!mountPoint) return undefined;
    // On C:\ default to user home directory (safe & fast); on D:\, E:\, etc. scan the full drive root
    return mountPoint.toLowerCase().startsWith("c:") ? undefined : mountPoint;
  }, []);

  const runLargeFilesScan = useCallback(
    async (mountPoint?: string) => {
      setScanningLarge(true);
      try {
        const res = await api.scanLargeFiles(resolveDriveRoot(mountPoint));
        setLargeFiles(res);
        setLargeSelection(new Set());
      } finally {
        setScanningLarge(false);
      }
    },
    [resolveDriveRoot],
  );

  const runDuplicatesScan = useCallback(
    async (mountPoint?: string) => {
      setScanningDuplicates(true);
      try {
        const res = await api.scanDuplicates(resolveDriveRoot(mountPoint));
        setDuplicates(res);
        setDupSelection(new Set());
      } finally {
        setScanningDuplicates(false);
      }
    },
    [resolveDriveRoot],
  );

  const loadStorageMap = useCallback(async (path?: string) => {
    setLoadingMap(true);
    try {
      const node = await api.getStorageMap(path);
      setStorageNode(node);
    } finally {
      setLoadingMap(false);
    }
  }, []);

  // Initial boot load
  useEffect(() => {
    (async () => {
      const [dList, s, hist] = await Promise.all([
        api.getDrives(),
        api.getSettings(),
        api.getRemovalHistory(),
      ]);
      setDrives(dList);
      setSettings(s);
      setHistory(hist);
      await Promise.all([
        runCleanupScan(dList[0]?.mountPoint),
        runLargeFilesScan(),
        runDuplicatesScan(),
        loadStorageMap(),
      ]);
    })();
  }, [runCleanupScan, runLargeFilesScan, runDuplicatesScan, loadStorageMap]);

  const handleSelectDrive = (mountPoint: string) => {
    const idx = drives.findIndex((d) => d.mountPoint === mountPoint);
    if (idx < 0 || idx === driveIndex) return;
    setDriveIndex(idx);
    setStorageStack([]);
    const root = resolveDriveRoot(mountPoint);
    runCleanupScan(mountPoint);
    runLargeFilesScan(mountPoint);
    runDuplicatesScan(mountPoint);
    loadStorageMap(root);
  };

  // Selection toggles
  const toggleCleanupItem = (id: string) => {
    setCleanupSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleCleanupCategory = (cat: CleanupCategory) => {
    setCleanupSelection((prev) => {
      const next = new Set(prev);
      const allSelected = cat.items.every((i) => next.has(i.id));
      for (const item of cat.items) {
        if (allSelected) next.delete(item.id);
        else next.add(item.id);
      }
      return next;
    });
  };

  const toggleLargeFile = (id: string) => {
    setLargeSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleDuplicateCopy = (group: DuplicateGroup, copyId: string) => {
    setDupSelection((prev) => {
      const next = new Set(prev);
      if (next.has(copyId)) {
        next.delete(copyId);
      } else {
        // Safe-by-default invariant: never allow selecting every copy in a group
        const selectedInGroup = group.copies.filter((c) => next.has(c.id)).length;
        if (selectedInGroup >= group.copies.length - 1) return prev;
        next.add(copyId);
      }
      return next;
    });
  };

  const selectAllDuplicatesKeepOldest = () => {
    const next = new Set<string>();
    for (const g of duplicates) {
      for (const c of g.copies) {
        if (!c.isOldest) next.add(c.id);
      }
    }
    setDupSelection(next);
  };

  // Compute active HoldToTrashBar payload based on current tab
  const activeSelectionPayload = useMemo((): TrashMoveRequest[] => {
    if (activeTab === "cleanup" && scanResult) {
      const reqs: TrashMoveRequest[] = [];
      for (const cat of scanResult.categories) {
        for (const item of cat.items) {
          if (cleanupSelection.has(item.id)) {
            reqs.push({
              path: item.path,
              name: item.name,
              sizeBytes: item.sizeBytes,
              category: cat.title,
            });
          }
        }
      }
      return reqs;
    }
    if (activeTab === "large-files") {
      return largeFiles
        .filter((f) => largeSelection.has(f.id))
        .map((f) => ({
          path: f.path,
          name: f.name,
          sizeBytes: f.sizeBytes,
          category: "Large Files",
        }));
    }
    if (activeTab === "duplicates") {
      const reqs: TrashMoveRequest[] = [];
      for (const g of duplicates) {
        for (const c of g.copies) {
          if (dupSelection.has(c.id)) {
            reqs.push({
              path: c.path,
              name: c.name,
              sizeBytes: g.sizeBytes,
              category: "Duplicates",
            });
          }
        }
      }
      return reqs;
    }
    return [];
  }, [
    activeTab,
    scanResult,
    cleanupSelection,
    largeFiles,
    largeSelection,
    duplicates,
    dupSelection,
  ]);

  const activeSelectedBytes = useMemo(
    () => activeSelectionPayload.reduce((acc, i) => acc + i.sizeBytes, 0),
    [activeSelectionPayload],
  );

  const handleClearActiveSelection = () => {
    if (activeTab === "cleanup") setCleanupSelection(new Set());
    if (activeTab === "large-files") setLargeSelection(new Set());
    if (activeTab === "duplicates") setDupSelection(new Set());
  };

  const handleConfirmTrash = async () => {
    if (activeSelectionPayload.length === 0) return;
    setMovingToTrash(true);
    try {
      const res = await api.moveItemsToTrash(activeSelectionPayload);
      const removedPaths = new Set(activeSelectionPayload.map((r) => r.path));

      // Optimistically remove cleaned items from current view
      if (activeTab === "cleanup" && scanResult) {
        setScanResult({
          ...scanResult,
          categories: scanResult.categories
            .map((c) => {
              const remaining = c.items.filter((i) => !removedPaths.has(i.path));
              return {
                ...c,
                items: remaining,
                totalBytes: remaining.reduce((a, b) => a + b.sizeBytes, 0),
              };
            })
            .filter((c) => c.items.length > 0 || c.skippedRunning.length > 0),
        });
        setCleanupSelection(new Set());
      } else if (activeTab === "large-files") {
        setLargeFiles((prev) => prev.filter((f) => !removedPaths.has(f.path)));
        setLargeSelection(new Set());
      } else if (activeTab === "duplicates") {
        setDuplicates((prev) =>
          prev
            .map((g) => ({
              ...g,
              copies: g.copies.filter((c) => !removedPaths.has(c.path)),
            }))
            .filter((g) => g.copies.length >= 2),
        );
        setDupSelection(new Set());
      }

      if (res.session) {
        setHistory((prev) => [res.session!, ...prev]);
      }

      if (res.failed.length > 0) {
        showToast(
          `Moved ${res.movedCount} items (${formatBytes(res.freedBytes)}) to Recycle Bin. ${res.failed.length} skipped.`,
        );
      } else {
        showToast(
          `Moved ${res.movedCount} items (${formatBytes(res.freedBytes)}) to Recycle Bin.`,
        );
      }
    } catch (err) {
      showToast(`Error: ${String(err)}`);
    } finally {
      setMovingToTrash(false);
    }
  };

  const handleSaveSettings = async (next: PurgeSettings) => {
    const saved = await api.updateSettings(next);
    setSettings(saved);
    showToast("Settings saved.");
  };

  const handleAddNeverTouch = async (path: string) => {
    if (settings.neverTouch.includes(path)) {
      showToast("Already in Never Touch list.");
      return;
    }
    const next = { ...settings, neverTouch: [...settings.neverTouch, path] };
    await handleSaveSettings(next);
    showToast(`Protected: ${path}`);
  };

  const handleRestoreItem = async (itemId: string, originalPath: string) => {
    try {
      await api.restoreRemovedItem(itemId, originalPath);
      setHistory((prev) =>
        prev.map((s) => ({
          ...s,
          items: s.items.map((i) => (i.id === itemId ? { ...i, restored: true } : i)),
        })),
      );
      showToast("Restored item from Recycle Bin.");
    } catch (err) {
      showToast(`Restore failed: ${String(err)}`);
    }
  };

  const handleClearHistory = async () => {
    await api.clearRemovalHistory();
    setHistory([]);
    showToast("Cleared removal log.");
  };

  const handleDrillDown = (path: string) => {
    if (storageNode) {
      setStorageStack((prev) => [...prev, storageNode.path]);
    }
    loadStorageMap(path);
  };

  const handleGoBackMap = () => {
    const prevPath = storageStack[storageStack.length - 1];
    setStorageStack((prev) => prev.slice(0, -1));
    loadStorageMap(prevPath);
  };

  const removedCount = history.reduce((acc, s) => acc + s.items.length, 0);

  return (
    <div className="purge-shell flex h-screen w-screen overflow-hidden text-fg-default">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        largeFilesCount={largeFiles.length}
        duplicatesCount={duplicates.length}
        removedCount={removedCount}
        drives={drives}
        selectedDrive={selectedDrive}
        onSelectDrive={handleSelectDrive}
        theme={theme}
        resolvedTheme={resolvedTheme}
        onQuickToggleTheme={handleQuickToggleTheme}
      />

      <main className="relative flex-1 overflow-y-auto px-8 py-6">
        {!api.isTauriRuntime() && (
          <div className="mx-auto max-w-4xl mb-4 flex items-center justify-between rounded-lg border border-border-default bg-canvas-subtle px-3.5 py-2 text-[11px] text-fg-muted">
            <span>
              <strong className="text-fg-default">Browser Preview Mode</strong> — showing realistic Windows sample data. Build the Tauri <code>.exe</code> via GitHub Actions to scan your real disks.
            </span>
          </div>
        )}

        {activeTab === "cleanup" && (
          <CleanUpView
            scanResult={scanResult}
            scanning={scanningCleanup}
            selectedItemIds={cleanupSelection}
            onToggleItem={toggleCleanupItem}
            onToggleCategory={toggleCleanupCategory}
            onRescan={() => runCleanupScan(selectedDrive?.mountPoint)}
            onReveal={api.revealInExplorer}
            onAddNeverTouch={handleAddNeverTouch}
          />
        )}

        {activeTab === "large-files" && (
          <LargeFilesView
            files={largeFiles}
            loading={scanningLarge}
            minMb={settings.largeFileMinMb}
            selectedIds={largeSelection}
            onToggleFile={toggleLargeFile}
            onRescan={() => runLargeFilesScan(selectedDrive?.mountPoint)}
            onReveal={api.revealInExplorer}
            onAddNeverTouch={handleAddNeverTouch}
          />
        )}

        {activeTab === "duplicates" && (
          <DuplicatesView
            groups={duplicates}
            loading={scanningDuplicates}
            selectedIds={dupSelection}
            onToggleCopy={toggleDuplicateCopy}
            onSelectAllKeepOldest={selectAllDuplicatesKeepOldest}
            onRescan={() => runDuplicatesScan(selectedDrive?.mountPoint)}
            onReveal={api.revealInExplorer}
          />
        )}

        {activeTab === "storage-map" && (
          <StorageMapView
            node={storageNode}
            loading={loadingMap}
            historyStack={storageStack}
            onDrillDown={handleDrillDown}
            onGoBack={handleGoBackMap}
            onRescan={() => loadStorageMap(storageNode?.path)}
            onReveal={api.revealInExplorer}
            onAddNeverTouch={handleAddNeverTouch}
          />
        )}

        {activeTab === "recently-removed" && (
          <RecentlyRemovedView
            sessions={history}
            onRestoreItem={handleRestoreItem}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeTab === "settings" && (
          <SettingsView
            theme={theme}
            systemScheme={systemScheme}
            onChangeTheme={handleSetTheme}
            glassTint={glassTint}
            onChangeGlassTint={setGlassTint}
            settings={settings}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>

      <HoldToTrashBar
        selectedCount={activeSelectionPayload.length}
        selectedBytes={activeSelectedBytes}
        busy={movingToTrash}
        onConfirm={handleConfirmTrash}
        onClearSelection={handleClearActiveSelection}
      />

      {toast && (
        <div
          role="status"
          className="fixed top-5 right-6 z-40 rounded-xl border border-border-default bg-canvas-elevated px-4 py-2.5 text-xs font-medium text-fg-default shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
