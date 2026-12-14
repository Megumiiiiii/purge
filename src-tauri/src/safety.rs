use std::path::{Path, PathBuf};

/// Hard-coded critical Windows & user-root paths that Purge will NEVER touch or move to Recycle Bin.
pub fn is_protected_path(path: &Path, never_touch: &[String]) -> bool {
    let normalized = normalize_path(path);

    // 1. Reject empty or root paths (e.g., "c:\", "d:\")
    if normalized.len() <= 3 {
        return true;
    }

    // 2. Reject core Windows OS directories
    let os_protected = [
        "c:\\windows",
        "c:\\program files",
        "c:\\program files (x86)",
        "c:\\programdata\\microsoft\\windows defender",
        "c:\\system volume information",
        "c:\\$recycle.bin",
        "c:\\boot",
        "c:\\recovery",
        "c:\\efi",
    ];
    for root in os_protected {
        if normalized == root || normalized.starts_with(&format!("{}\\", root)) {
            // Allow specifically Windows\Temp and SoftwareDistribution\Download ONLY if explicitly targeted
            if normalized.starts_with("c:\\windows\\temp\\") {
                continue;
            }
            return true;
        }
    }

    // 3. Reject direct deletion of user's top-level personal folders (contents may be scanned, never the root itself)
    if let Some(home) = dirs::home_dir() {
        let home_norm = normalize_path(&home);
        if normalized == home_norm {
            return true;
        }
        let protected_user_roots = [
            "desktop",
            "documents",
            "downloads",
            "pictures",
            "videos",
            "music",
            "appdata",
            "appdata\\local",
            "appdata\\roaming",
            ".ssh",
            ".gnupg",
            ".aws",
        ];
        for rel in protected_user_roots {
            let full = format!("{}\\{}", home_norm, rel);
            if normalized == full {
                return true;
            }
            // Also protect anything inside .ssh, .gnupg, .aws
            if (rel == ".ssh" || rel == ".gnupg" || rel == ".aws")
                && normalized.starts_with(&format!("{}\\", full))
            {
                return true;
            }
        }
    }

    // 4. Reject anything in user's Never Touch exclusion list
    for excluded in never_touch {
        let ex_norm = normalize_path(Path::new(excluded));
        if ex_norm.is_empty() {
            continue;
        }
        if normalized == ex_norm || normalized.starts_with(&format!("{}\\", ex_norm)) {
            return true;
        }
    }

    false
}

pub fn normalize_path(path: &Path) -> String {
    let s = path.to_string_lossy().replace('/', "\\").to_lowercase();
    s.trim_end_matches('\\').to_string()
}

/// Safely move a path to the OS Recycle Bin (NEVER permanent delete).
pub fn move_to_recycle_bin(path: &Path, never_touch: &[String]) -> Result<(), String> {
    if !path.exists() {
        return Err(format!("Path does not exist: {}", path.display()));
    }
    if is_protected_path(path, never_touch) {
        return Err(format!(
            "Blocked by Safe-by-Default guardrail: {}",
            path.display()
        ));
    }

    // Never follow symlinks when deleting to avoid nuking link targets
    if let Ok(meta) = std::fs::symlink_metadata(path) {
        if meta.file_type().is_symlink() {
            return Err(format!("Skipped symbolic link for safety: {}", path.display()));
        }
    }

    trash::delete(path).map_err(|e| format!("Could not move {} to Recycle Bin: {}", path.display(), e))
}

/// Attempt to restore a file/folder from the Windows Recycle Bin by original path.
pub fn restore_from_recycle_bin(original_path: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let target = normalize_path(Path::new(original_path));
        let items = trash::os_limited::list()
            .map_err(|e| format!("Failed to read Recycle Bin: {}", e))?;
        let matching: Vec<_> = items
            .into_iter()
            .filter(|item| {
                let full: PathBuf = item.original_parent.join(&item.name);
                normalize_path(&full) == target
            })
            .collect();

        if matching.is_empty() {
            return Err("Item was not found in the Recycle Bin (it may have been emptied or already restored).".to_string());
        }

        // Restore the most recent matching item
        let item_to_restore = matching
            .into_iter()
            .max_by_key(|i| i.time_deleted)
            .ok_or_else(|| "No matching Recycle Bin item found.".to_string())?;

        trash::os_limited::restore_all(vec![item_to_restore])
            .map_err(|e| format!("Failed to restore from Recycle Bin: {}", e))?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = original_path;
        Err("Direct Recycle Bin restore is only supported on Windows.".to_string())
    }
}
