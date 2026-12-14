import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          '"Noto Sans"',
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          '"Cascadia Code"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        canvas: {
          default: "var(--bg-canvas)",
          subtle: "var(--bg-subtle)",
          inset: "var(--bg-inset)",
          sidebar: "var(--bg-sidebar)",
          elevated: "var(--bg-elevated)",
        },
        fg: {
          default: "var(--fg-default)",
          muted: "var(--fg-muted)",
          subtle: "var(--fg-subtle)",
        },
        border: {
          default: "var(--border-default)",
          muted: "var(--border-muted)",
        },
        accent: {
          fg: "var(--accent-fg)",
          emphasis: "var(--accent-emphasis)",
          subtle: "var(--accent-subtle)",
        },
        success: {
          fg: "var(--success-fg)",
          subtle: "var(--success-subtle)",
        },
        attention: {
          fg: "var(--attention-fg)",
          subtle: "var(--attention-subtle)",
        },
        danger: {
          fg: "var(--danger-fg)",
          emphasis: "var(--danger-emphasis)",
          subtle: "var(--danger-subtle)",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
