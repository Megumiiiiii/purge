import React from "react";

interface PurgeLogoProps {
  className?: string;
}

/**
 * Custom geometric Purge brand mark (SVG) — sleek layered sweep prism with precision spark.
 */
export const PurgeLogo: React.FC<PurgeLogoProps> = ({ className = "h-8 w-8" }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="purge-bg" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1f6feb" />
          <stop offset="55%" stopColor="#388bfd" />
          <stop offset="100%" stopColor="#39c5cf" />
        </linearGradient>
        <linearGradient id="purge-blade" x1="8" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#dbeafe" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {/* Squircle badge with specular rim */}
      <rect x="1.5" y="1.5" width="33" height="33" rx="9.5" fill="url(#purge-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="9.5"
        stroke="white"
        strokeOpacity="0.28"
        strokeWidth="1"
      />

      {/* Precision diagonal sweep blades (monogram P + clean sweep) */}
      <path
        d="M11 24.5C11 24.5 14.2 15.5 24.5 11.5C21.8 16.4 17.5 20.4 11 24.5Z"
        fill="url(#purge-blade)"
      />
      <path
        d="M10.5 18.8C12.8 14.3 17.2 11.1 22.8 9.6"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <path
        d="M15.4 26C18.8 24.4 22.2 21.6 25.2 17.6"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />

      {/* Clean star spark in top-right */}
      <path
        d="M26.5 8.5L27.2 10.3L29 11L27.2 11.7L26.5 13.5L25.8 11.7L24 11L25.8 10.3L26.5 8.5Z"
        fill="white"
      />
    </svg>
  );
};
