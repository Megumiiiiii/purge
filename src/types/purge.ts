export type ThemeMode = "system" | "light" | "dark";

export type NavTab =
  | "cleanup"
  | "large-files"
  | "duplicates"
  | "storage-map"
  | "recently-removed"
  | "settings";

export interface DriveInfo {
  id: string;
  name: string;
  mountPoint: string;
  fileSystem: string;
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
}

export interface StorageCategorySlice {
  id: string;
  label: string;
  bytes: number;
  color: string;
}

export interface StorageOverview {
  drive: DriveInfo;
  slices: StorageCategorySlice[];
  scannedAt: string;
}

export type SafetyTier = "safe" | "review";

export interface CleanableItem {
  id: string;
  name: string;
  path: string;
  sizeBytes: number;
  isDir: boolean;
  modifiedAt: string | null;
  detail: string;
  selectedByDefault: boolean;
}

export interface CleanupCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: SafetyTier;
  group: "system" | "dev" | "ai" | string;
  totalBytes: number;
  items: CleanableItem[];
  skippedRunning: string[];
}

export interface ScanResult {
  overview: StorageOverview;
  categories: CleanupCategory[];
  scannedAt: string;
}

export interface LargeFileEntry {
  id: string;
  name: string;
  path: string;
  parentDir: string;
  extension: string;
  sizeBytes: number;
  modifiedAt: string | null;
  accessedAt: string | null;
}

export interface DuplicateFileCopy {
  id: string;
  name: string;
  path: string;
  parentDir: string;
  modifiedAt: string | null;
  isOldest: boolean;
}

export interface DuplicateGroup {
  hash: string;
  sizeBytes: number;
  reclaimableBytes: number;
  copies: DuplicateFileCopy[];
}

export interface StorageNode {
  name: string;
  path: string;
  sizeBytes: number;
  isDir: boolean;
  itemCount: number;
  children: StorageNode[];
}

export interface RemovedItemRecord {
  id: string;
  name: string;
  originalPath: string;
  sizeBytes: number;
  category: string;
  removedAt: string;
  restored: boolean;
}

export interface RemovalSession {
  id: string;
  createdAt: string;
  totalBytes: number;
  items: RemovedItemRecord[];
}

export interface TrashMoveRequest {
  path: string;
  name: string;
  sizeBytes: number;
  category: string;
}

export interface TrashMoveResult {
  movedCount: number;
  freedBytes: number;
  failed: string[];
  session: RemovalSession | null;
}

export interface PurgeSettings {
  neverTouch: string[];
  largeFileMinMb: number;
  devStaleDays: number;
  duplicateMinMb: number;
  skipRunningApps: boolean;
}
