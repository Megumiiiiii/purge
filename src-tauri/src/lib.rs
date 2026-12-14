mod disk;
mod finders;
mod history;
mod models;
mod safety;
mod scanner;

use std::path::PathBuf;
use chrono::Utc;

use models::{
    DriveInfo, DuplicateGroup, LargeFileEntry, PurgeSettings, RemovalSession, RemovedItemRecord,
    ScanResult, StorageNode, TrashMoveRequest, TrashMoveResult,
};

#[tauri::command]
async fn get_drives() -> Result<Vec<DriveInfo>, String> {
    tokio::task::spawn_blocking(disk::list_drives)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_cleanup(drive_mount: Option<String>) -> Result<ScanResult, String> {
    tokio::task::spawn_blocking(move || {
        let settings = history::load_settings();
        scanner::run_full_scan(drive_mount.as_deref(), &settings)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_large_files(root_path: Option<String>) -> Result<Vec<LargeFileEntry>, String> {
    tokio::task::spawn_blocking(move || {
        let settings = history::load_settings();
        let root = root_path
            .map(PathBuf::from)
            .or_else(dirs::home_dir)
            .unwrap_or_else(|| PathBuf::from("C:\\"));
        finders::find_large_files(&root, settings.large_file_min_mb, &settings.never_touch)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_duplicates(root_path: Option<String>) -> Result<Vec<DuplicateGroup>, String> {
    tokio::task::spawn_blocking(move || {
        let settings = history::load_settings();
        let root = root_path
            .map(PathBuf::from)
            .or_else(dirs::home_dir)
            .unwrap_or_else(|| PathBuf::from("C:\\"));
        finders::find_duplicates(&root, settings.duplicate_min_mb, &settings.never_touch)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_storage_map(root_path: Option<String>) -> Result<StorageNode, String> {
    tokio::task::spawn_blocking(move || {
        let root = root_path
            .map(PathBuf::from)
            .or_else(dirs::home_dir)
            .unwrap_or_else(|| PathBuf::from("C:\\"));
        disk::scan_storage_map(&root)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn move_items_to_trash(items: Vec<TrashMoveRequest>) -> Result<TrashMoveResult, String> {
    tokio::task::spawn_blocking(move || {
        let settings = history::load_settings();
        let mut moved_records = Vec::new();
        let mut failed = Vec::new();
        let mut freed_bytes: u64 = 0;
        let now = Utc::now().to_rfc3339();

        for req in items {
            let path = PathBuf::from(&req.path);
            match safety::move_to_recycle_bin(&path, &settings.never_touch) {
                Ok(()) => {
                    freed_bytes = freed_bytes.saturating_add(req.size_bytes);
                    moved_records.push(RemovedItemRecord {
                        id: format!("{}-{}", Utc::now().timestamp_nanos_opt().unwrap_or(0), req.path),
                        name: req.name,
                        original_path: req.path,
                        size_bytes: req.size_bytes,
                        category: req.category,
                        removed_at: now.clone(),
                        restored: false,
                    });
                }
                Err(err) => {
                    failed.push(err);
                }
            }
        }

        let moved_count = moved_records.len();
        let session = if !moved_records.is_empty() {
            let s = RemovalSession {
                id: format!("session-{}", Utc::now().timestamp_millis()),
                created_at: now,
                total_bytes: freed_bytes,
                items: moved_records,
            };
            let _ = history::append_session(s.clone());
            Some(s)
        } else {
            None
        };

        TrashMoveResult {
            moved_count,
            freed_bytes,
            failed,
            session,
        }
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_removal_history() -> Result<Vec<RemovalSession>, String> {
    tokio::task::spawn_blocking(history::load_history)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn restore_removed_item(item_id: String, original_path: String) -> Result<(), String> {
    tokio::task::spawn_blocking(move || {
        safety::restore_from_recycle_bin(&original_path)?;
        history::mark_item_restored(&item_id)?;
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn clear_removal_history() -> Result<(), String> {
    tokio::task::spawn_blocking(|| history::save_history(&[]))
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn get_settings() -> Result<PurgeSettings, String> {
    tokio::task::spawn_blocking(history::load_settings)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn update_settings(settings: PurgeSettings) -> Result<PurgeSettings, String> {
    tokio::task::spawn_blocking(move || {
        history::save_settings(&settings)?;
        Ok(settings)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn reveal_in_explorer(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(format!("/select,{}", path))
            .spawn()
            .map_err(|e| format!("Failed to open Explorer: {}", e))?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = path;
        Ok(())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_drives,
            scan_cleanup,
            scan_large_files,
            scan_duplicates,
            get_storage_map,
            move_items_to_trash,
            get_removal_history,
            restore_removed_item,
            clear_removal_history,
            get_settings,
            update_settings,
            reveal_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Purge");
}
