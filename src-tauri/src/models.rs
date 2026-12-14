use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DriveInfo {
    pub id: String,
    pub name: String,
    pub mount_point: String,
    pub file_system: String,
    pub total_bytes: u64,
    pub used_bytes: u64,
    pub free_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageCategorySlice {
    pub id: String,
    pub label: String,
    pub bytes: u64,
    pub color: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageOverview {
    pub drive: DriveInfo,
    pub slices: Vec<StorageCategorySlice>,
    pub scanned_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum SafetyTier {
    Safe,
    Review,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanableItem {
    pub id: String,
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub is_dir: bool,
    pub modified_at: Option<String>,
    pub detail: String,
    pub selected_by_default: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanupCategory {
    pub id: String,
    pub title: String,
    pub description: String,
    pub icon: String,
    pub tier: SafetyTier,
    pub group: String, // "system" | "dev" | "ai"
    pub total_bytes: u64,
    pub items: Vec<CleanableItem>,
    pub skipped_running: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub overview: StorageOverview,
    pub categories: Vec<CleanupCategory>,
    pub scanned_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LargeFileEntry {
    pub id: String,
    pub name: String,
    pub path: String,
    pub parent_dir: String,
    pub extension: String,
    pub size_bytes: u64,
    pub modified_at: Option<String>,
    pub accessed_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateFileCopy {
    pub id: String,
    pub name: String,
    pub path: String,
    pub parent_dir: String,
    pub modified_at: Option<String>,
    pub is_oldest: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateGroup {
    pub hash: String,
    pub size_bytes: u64,
    pub reclaimable_bytes: u64,
    pub copies: Vec<DuplicateFileCopy>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageNode {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub is_dir: bool,
    pub item_count: u64,
    pub children: Vec<StorageNode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemovedItemRecord {
    pub id: String,
    pub name: String,
    pub original_path: String,
    pub size_bytes: u64,
    pub category: String,
    pub removed_at: String,
    pub restored: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemovalSession {
    pub id: String,
    pub created_at: String,
    pub total_bytes: u64,
    pub items: Vec<RemovedItemRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrashMoveRequest {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrashMoveResult {
    pub moved_count: usize,
    pub freed_bytes: u64,
    pub failed: Vec<String>,
    pub session: Option<RemovalSession>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PurgeSettings {
    pub never_touch: Vec<String>,
    pub large_file_min_mb: u64,
    pub dev_stale_days: u64,
    pub duplicate_min_mb: u64,
    pub skip_running_apps: bool,
}

impl Default for PurgeSettings {
    fn default() -> Self {
        Self {
            never_touch: vec![],
            large_file_min_mb: 100,
            dev_stale_days: 30,
            duplicate_min_mb: 1,
            skip_running_apps: true,
        }
    }
}
