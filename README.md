# Purge for Windows

A fast, **safe-by-default** Windows cleaner, developer junk sweeper, and storage analyzer built with **Tauri v2 (Rust + React/Tailwind)** and styled with **GitHub Light & GitHub Dark** themes.

> [!IMPORTANT]
> **Disclaimer — Personal Project / Personal Use**
> This repository is a **personal project built primarily for personal use**. It is provided **"as is"** under the MIT License without any warranty, SLA, or guarantee of ongoing maintenance or support. Always review items before cleaning and keep backups of important data.

## Highlights

- **Safe-by-Default Guardrails**
  - **Nothing is permanently deleted** — everything moves to the **Windows Recycle Bin** with a **Hold to move to Trash** confirmation button and one-click **Put Back** restore in *Recently Removed*.
  - **Running app protection** — skips browser and app caches while their processes are open.
  - **Hard-coded OS & secret protection** — blocks `C:\Windows`, `Program Files`, user root folders, `.ssh`, `.gnupg`, `.aws`, plus your custom **Never Touch** list.
- **System, Browser & App Caches** — Windows User Temp, Chrome/Edge/Brave/Vivaldi/Opera/Firefox HTTP caches (never touches passwords, cookies, or bookmarks), Discord/Slack/VS Code/Spotify caches, GPU shader caches (NVIDIA/AMD/DirectX), and CrashDumps.
- **Developer & AI/ML Junk (Marker-Gated)**
  - **Package manager caches:** npm, pnpm, Yarn, pip, uv, Cargo, NuGet, Go, Gradle, Bun.
  - **Stale project build folders** (only flagged when the manifest sits right beside it): `node_modules` (`package.json`), `.next`/`.nuxt`/`.svelte-kit`/`.turbo`, Rust `target` (`Cargo.toml`), Python `.venv`/`venv` (`pyvenv.cfg`), `.NET bin/obj` (`*.csproj`), Gradle `build`/`.gradle`, and Unity `Library`.
  - **Local AI/ML caches (Review only, never ticked by default):** Hugging Face Hub, Ollama models, LM Studio models, PyTorch Hub, Whisper cache.
- **Large Files, Exact Duplicates & Storage Map**
  - **Large Files** (`>= 100 MB` configurable) with extension filters and quick Explorer reveal.
  - **Duplicates** using 3-stage verification (size → partial SHA-256 → full SHA-256). Oldest copy is protected and the UI prevents selecting every copy in a group.
  - **Storage Map** interactive treemap + size-ranked folder explorer with drill-down navigation.
- **GitHub Light & GitHub Dark Themes** — follows Windows system theme by default with instant Light/Dark switching.

## Building

### Option 1: Build `.exe` automatically via GitHub Actions (No local Rust needed)

Push this repo to GitHub and open the **Actions** tab → **Build Windows Release** → download `purge-windows-x64` containing both the NSIS installer (`*-setup.exe`) and standalone `purge.exe`.

### Option 2: Preview UI locally (Node.js only)

```bash
npm install
npm run dev
```

Opens the UI in your browser in **Preview Mode** with sample Windows data so you can iterate on layout and themes without installing Rust.

### Option 3: Local Tauri Desktop Build (Requires Rust + MSVC Build Tools)

```bash
npm install
npm run tauri dev     # live desktop app
npm run tauri build   # Windows installer (.exe)
```

## Inspiration

UI and safety philosophy inspired by [Sweep](https://github.com/Lunarion31/Sweep) and [Purge for macOS](https://github.com/jithin-sabu/purge-app).

## License

MIT — see [LICENSE](LICENSE).
