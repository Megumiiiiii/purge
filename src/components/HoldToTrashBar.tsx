import React, { useEffect, useRef, useState } from "react";
import { Trash2, Loader2, X, Check } from "lucide-react";
import { formatBytes } from "../lib/format";

interface HoldToTrashBarProps {
  selectedCount: number;
  selectedBytes: number;
  busy?: boolean;
  onConfirm: () => void;
  onClearSelection: () => void;
}

const HOLD_DURATION_MS = 1350;

export const HoldToTrashBar: React.FC<HoldToTrashBarProps> = ({
  selectedCount,
  selectedBytes,
  busy = false,
  onConfirm,
  onClearSelection,
}) => {
  const [phase, setPhase] = useState<"idle" | "pressing" | "completed">("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const completedAtRef = useRef<number>(0);
  const firedRef = useRef<boolean>(false);

  const drawMatrix = (progress: number, settledProgress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const isLight =
      getComputedStyle(document.documentElement).colorScheme === "light";

    // Port of Sweep's HoldFace dot-matrix sparkling red wave shader
    const count = Math.max(10, Math.round(width / 18.55));
    const stride = (width + 2) / count;
    const step = (stride - 2) / 5;
    const rows = Math.max(5, Math.round(height / step));
    const dy = height / rows;
    const head = progress * count;

    for (let i = 0; i < count; i++) {
      const distance = head - i;
      const wave = Math.max(0, 1 - Math.abs(distance - 1.5) / 1.35);
      const settled =
        settledProgress > 0
          ? Math.min(1, Math.max(0, (settledProgress - i * 0.017) * 6))
          : 0;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 5; col++) {
          const hash = (i * 1777 + row * 197 + col * 89 + row * col * 23) % 101;
          const noise = hash / 101;
          const x = i * stride + col * step;
          const y = row * dy;
          const lit = distance > noise;
          const gap = Math.max(0.18, 0.36 - 0.18 * settled);
          const w = Math.max(1, step - gap * 2);
          const h = Math.max(1, dy - gap * 2);

          if (lit) {
            const variation = (noise - 0.5) * (1 - settled) * 1.35;
            const flash = wave * (1 - settled);
            const r = Math.min(255, Math.round((0.92 + variation * 0.32 + flash * 0.12) * 255));
            const g = Math.min(
              255,
              Math.max(0, Math.round((0.35 + variation * 0.32 + flash * 0.31 + settled * 0.07) * 255)),
            );
            const b = Math.min(
              255,
              Math.max(0, Math.round((0.38 + variation * 0.31 + flash * 0.26 + settled * 0.06) * 255)),
            );
            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          } else {
            const base = isLight ? 0.065 + 0.045 * noise : 0.055 + 0.04 * noise;
            ctx.fillStyle = isLight
              ? `rgba(31, 35, 40, ${base.toFixed(3)})`
              : `rgba(255, 255, 255, ${base.toFixed(3)})`;
          }

          ctx.fillRect(x + gap, y + gap, w, h);
        }
      }
    }
    ctx.restore();
  };

  // Draw initial idle dot-matrix texture
  useEffect(() => {
    if (selectedCount > 0 && phase === "idle") {
      drawMatrix(0, 0);
    }
  });

  const stopHold = () => {
    if (phase === "completed") return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPhase("idle");
    setElapsedMs(0);
    firedRef.current = false;
    drawMatrix(0, 0);
  };

  const startHold = () => {
    if (busy || selectedCount === 0 || phase === "completed") return;
    setPhase("pressing");
    firedRef.current = false;
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setElapsedMs(elapsed);
      drawMatrix(pct, 0);

      if (pct >= 1) {
        if (!firedRef.current) {
          firedRef.current = true;
          setPhase("completed");
          completedAtRef.current = now;
          const settleTick = (t: number) => {
            const sElapsed = (t - completedAtRef.current) / 1000;
            drawMatrix(1, sElapsed);
            if (sElapsed < 0.45) {
              rafRef.current = requestAnimationFrame(settleTick);
            } else {
              setPhase("idle");
              setElapsedMs(0);
              onConfirm();
            }
          };
          rafRef.current = requestAnimationFrame(settleTick);
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (selectedCount === 0) return null;

  const remainingSec = Math.max(
    0.1,
    Math.ceil(Math.max(0, HOLD_DURATION_MS - elapsedMs) / 100) / 10,
  ).toFixed(1);

  const label = busy
    ? "Moving…"
    : phase === "completed"
      ? "Moved to Trash"
      : phase === "pressing"
        ? `Moving in ${remainingSec} s`
        : "Hold to move to Trash";

  const isActiveColor = phase === "pressing" || phase === "completed";

  return (
    <div className="fixed bottom-5 left-[260px] right-0 z-30 flex justify-center px-6 pointer-events-none">
      <div className="glass-panel pointer-events-auto flex flex-wrap sm:flex-nowrap items-center gap-3.5 rounded-full border border-border-default bg-canvas-elevated px-4 py-2.5 shadow-2xl max-w-2xl w-full">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-subtle text-danger-fg">
          <Trash2 className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold leading-tight text-fg-default tabular-nums whitespace-nowrap">
              {formatBytes(selectedBytes)}
            </span>
            <span className="text-xs text-fg-muted truncate">
              · {selectedCount} {selectedCount === 1 ? "item" : "items"} selected
            </span>
          </div>
          <div className="text-[11px] text-fg-subtle truncate">
            Moves safely to Windows Recycle Bin
          </div>
        </div>

        <button
          type="button"
          onClick={onClearSelection}
          disabled={busy || phase === "completed"}
          title="Clear selection"
          className="rounded-full p-2 text-fg-muted hover:bg-canvas-subtle hover:text-fg-default transition-colors disabled:opacity-40 shrink-0"
        >
          <X className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={busy}
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !e.repeat) {
              e.preventDefault();
              startHold();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              stopHold();
            }
          }}
          title="Hold to confirm. Release early to cancel."
          className={`relative overflow-hidden select-none whitespace-nowrap shrink-0 rounded-full border border-border-default bg-canvas-inset h-[42px] px-6 text-sm font-semibold transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg disabled:opacity-50 min-w-[235px] ${
            phase === "pressing" ? "scale-[0.975] border-danger-fg/60" : "hover:border-fg-subtle/50"
          }`}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full pointer-events-none"
          />
          <span
            className={`relative z-10 flex items-center justify-center gap-2 tabular-nums ${
              isActiveColor ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" : "text-fg-default"
            }`}
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : phase === "completed" ? (
              <Check className="h-4 w-4" />
            ) : null}
            {label}
          </span>
        </button>
      </div>
    </div>
  );
};
