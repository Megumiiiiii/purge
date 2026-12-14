import { invoke } from "@tauri-apps/api/core";
import type {
  DriveInfo,
  DuplicateGroup,
  LargeFileEntry,
  PurgeSettings,
  RemovalSession,
  ScanResult,
  StorageNode,
  TrashMoveRequest,
  TrashMoveResult,
} from "../types/purge";
import {
  createMockScanResult,
  DEFAULT_SETTINGS,
  MOCK_DRIVES,
  MOCK_DUPLICATES,
  MOCK_HISTORY,
  MOCK_LARGE_FILES,
  MOCK_STORAGE_MAP,
} from "./mockData";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

// In-memory state for browser preview mode
let mockSettings: PurgeSettings = { ...DEFAULT_SETTINGS };
let mockHistory: RemovalSession[] = [...MOCK_HISTORY];

export async function getDrives(): Promise<DriveInfo[]> {
  if (!isTauriRuntime()) return MOCK_DRIVES;
  return invoke<DriveInfo[]>("get_drives");
}

export async function scanCleanup(driveMount?: string): Promise<ScanResult> {
  if (!isTauriRuntime()) {
    await new Promise((r) => setTimeout(r, 320));
    return createMockScanResult(driveMount);
  }
  return invoke<ScanResult>("scan_cleanup", { driveMount: driveMount ?? null });
}

export async function scanLargeFiles(rootPath?: string): Promise<LargeFileEntry[]> {
  if (!isTauriRuntime()) {
    await new Promise((r) => setTimeout(r, 260));
    const minBytes = mockSettings.largeFileMinMb * 1_000_000;
    return MOCK_LARGE_FILES.filter((f) => f.sizeBytes >= minBytes);
  }
  return invoke<LargeFileEntry[]>("scan_large_files", { rootPath: rootPath ?? null });
}

export async function scanDuplicates(rootPath?: string): Promise<DuplicateGroup[]> {
  if (!isTauriRuntime()) {
    await new Promise((r) => setTimeout(r, 300));
    return MOCK_DUPLICATES;
  }
  return invoke<DuplicateGroup[]>("scan_duplicates", { rootPath: rootPath ?? null });
}

export async function getStorageMap(rootPath?: string): Promise<StorageNode> {
  if (!isTauriRuntime()) {
    await new Promise((r) => setTimeout(r, 180));
    if (!rootPath || rootPath === MOCK_STORAGE_MAP.path) return MOCK_STORAGE_MAP;
    const child = MOCK_STORAGE_MAP.children.find((c) => c.path === rootPath);
    if (child) {
      return {
        ...child,
        children: [
          {
            name: "Subfolder A",
            path: `${child.path}\\Subfolder A`,
            sizeBytes: Math.round(child.sizeBytes * 0.56),
            isDir: true,
            itemCount: 18,
            children: [],
          },
          {
            name: "Subfolder B",
            path: `${child.path}\\Subfolder B`,
            sizeBytes: Math.round(child.sizeBytes * 0.28),
            isDir: true,
            itemCount: 9,
            children: [],
          },
          {
            name: "archive.tar.gz",
            path: `${child.path}\\archive.tar.gz`,
            sizeBytes: Math.round(child.sizeBytes * 0.16),
            isDir: false,
            itemCount: 1,
            children: [],
          },
        ],
      };
    }
    return MOCK_STORAGE_MAP;
  }
  return invoke<StorageNode>("get_storage_map", { rootPath: rootPath ?? null });
}

export async function moveItemsToTrash(items: TrashMoveRequest[]): Promise<TrashMoveResult> {
  if (!isTauriRuntime()) {
    await new Promise((r) => setTimeout(r, 250));
    const now = new Date().toISOString();
    const freedBytes = items.reduce((acc, i) => acc + i.sizeBytes, 0);
    const session: RemovalSession = {
      id: `session-${Date.now()}`,
      createdAt: now,
      totalBytes: freedBytes,
      items: items.map((i, idx) => ({
        id: `${Date.now()}-${idx}`,
        name: i.name,
        originalPath: i.path,
        sizeBytes: i.sizeBytes,
        category: i.category,
        removedAt: now,
        restored: false,
      })),
    };
    mockHistory = [session, ...mockHistory];
    return {
      movedCount: items.length,
      freedBytes,
      failed: [],
      session,
    };
  }
  return invoke<TrashMoveResult>("move_items_to_trash", { items });
}

export async function getRemovalHistory(): Promise<RemovalSession[]> {
  if (!isTauriRuntime()) return mockHistory;
  return invoke<RemovalSession[]>("get_removal_history");
}

export async function restoreRemovedItem(itemId: string, originalPath: string): Promise<void> {
  if (!isTauriRuntime()) {
    mockHistory = mockHistory.map((s) => ({
      ...s,
      items: s.items.map((i) => (i.id === itemId ? { ...i, restored: true } : i)),
    }));
    return;
  }
  return invoke<void>("restore_removed_item", { itemId, originalPath });
}

export async function clearRemovalHistory(): Promise<void> {
  if (!isTauriRuntime()) {
    mockHistory = [];
    return;
  }
  return invoke<void>("clear_removal_history");
}

export async function getSettings(): Promise<PurgeSettings> {
  if (!isTauriRuntime()) return mockSettings;
  return invoke<PurgeSettings>("get_settings");
}

export async function updateSettings(settings: PurgeSettings): Promise<PurgeSettings> {
  if (!isTauriRuntime()) {
    mockSettings = settings;
    return settings;
  }
  return invoke<PurgeSettings>("update_settings", { settings });
}

export async function revealInExplorer(path: string): Promise<void> {
  if (!isTauriRuntime()) {
    console.info("[Preview] Reveal in Explorer:", path);
    return;
  }
  return invoke<void>("reveal_in_explorer", { path });
}
