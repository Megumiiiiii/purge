import React from "react";
import { Eye, ShieldAlert } from "lucide-react";

export interface FileTypeTheme {
  accent: string;
  bgTint: string;
  label: string;
}

export function getFileTypeTheme(ext: string): FileTypeTheme {
  const clean = (ext || "").replace(/^\./, "").toLowerCase();
  if (["zip", "rar", "7z", "tar", "gz", "tgz"].includes(clean)) {
    return { accent: "#f0883e", bgTint: "rgba(240, 136, 62, 0.16)", label: clean.toUpperCase() || "ZIP" };
  }
  if (["mp4", "mov", "mkv", "avi", "webm", "wmv"].includes(clean)) {
    return { accent: "#a371f7", bgTint: "rgba(163, 113, 247, 0.16)", label: clean.toUpperCase() };
  }
  if (["pdf", "epub", "md", "txt"].includes(clean)) {
    return { accent: "#39c5cf", bgTint: "rgba(57, 197, 207, 0.16)", label: clean.toUpperCase() };
  }
  if (["wav", "mp3", "flac", "aiff", "m4a", "ogg"].includes(clean)) {
    return { accent: "#e3b341", bgTint: "rgba(227, 179, 65, 0.16)", label: clean.toUpperCase() };
  }
  if (["psd", "ai", "fig", "png", "jpg", "jpeg", "webp", "blend"].includes(clean)) {
    return { accent: "#db61a2", bgTint: "rgba(219, 97, 162, 0.16)", label: clean.toUpperCase() };
  }
  if (["exe", "msi", "msix", "iso", "dmg", "vhdx", "vmdk"].includes(clean)) {
    return { accent: "#f0883e", bgTint: "rgba(240, 136, 62, 0.14)", label: clean.toUpperCase() };
  }
  return {
    accent: "#388bfd",
    bgTint: "rgba(56, 139, 253, 0.16)",
    label: (clean || "FILE").slice(0, 5).toUpperCase(),
  };
}

interface FileArtworkBannerProps {
  extension: string;
  onReveal: () => void;
  onAddNeverTouch?: () => void;
  compact?: boolean;
}

/**
 * Sweep-style tinted dot-grid file preview banner with crisp folded-corner document SVG & extension pill.
 */
export const FileArtworkBanner: React.FC<FileArtworkBannerProps> = ({
  extension,
  onReveal,
  onAddNeverTouch,
  compact = false,
}) => {
  const theme = getFileTypeTheme(extension);

  return (
    <div
      className={`artwork-dot-grid relative flex w-full items-center justify-center rounded-xl border border-border-muted overflow-hidden ${
        compact ? "h-[104px]" : "h-[118px]"
      }`}
      style={{
        backgroundColor: theme.bgTint,
      }}
    >
      {/* Subtle radial glow behind document */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${theme.accent}28 0%, transparent 72%)`,
        }}
      />

      {/* Action pills top-right */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
        {onAddNeverTouch && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddNeverTouch();
            }}
            title="Add to Never Touch list"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border-default bg-canvas-elevated/85 text-fg-muted backdrop-blur-md hover:text-attention-fg transition-colors"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReveal();
          }}
          title="Reveal in File Explorer"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-border-default bg-canvas-elevated/85 text-fg-default backdrop-blur-md hover:border-accent-fg/60 transition-colors"
        >
          <Eye className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Crisp folded-corner document SVG + bold extension badge */}
      <div className="relative flex items-center justify-center">
        <svg
          width="54"
          height="66"
          viewBox="0 0 54 66"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.3)]"
          aria-hidden="true"
        >
          <path
            d="M8 2H34L50 18V58C50 61.3137 47.3137 64 44 64H8C4.68629 64 2 61.3137 2 58V8C2 4.68629 4.68629 2 8 2Z"
            fill="#f6f8fa"
          />
          <path d="M34 2L50 18H38C35.7909 18 34 16.2091 34 14V2Z" fill="#d0d7de" />
        </svg>

        <span
          className="absolute bottom-1.5 -right-3 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#0d1117] shadow-md"
          style={{ backgroundColor: theme.accent }}
        >
          {theme.label}
        </span>
      </div>
    </div>
  );
};
