import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconAluminum = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M4 8.5c0-1.9 3.6-3.5 8-3.5s8 1.6 8 3.5v7c0 1.9-3.6 3.5-8 3.5s-8-1.6-8-3.5z" fill="currentColor" fillOpacity=".22" />
    <path d="M4 8.5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5" />
  </svg>
);

export const IconGlass = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M4 8.5c0-1.9 3.6-3.5 8-3.5s8 1.6 8 3.5v7c0 1.9-3.6 3.5-8 3.5s-8-1.6-8-3.5z" />
    <path d="M4 8.5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5" strokeOpacity=".5" />
    <path d="M8 13.5l2.5 2.5M11.5 13l3 3" strokeOpacity=".8" />
  </svg>
);

export const IconXray = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M4 8.5c0-1.9 3.6-3.5 8-3.5s8 1.6 8 3.5v7c0 1.9-3.6 3.5-8 3.5s-8-1.6-8-3.5z" strokeDasharray="2.2 2.4" />
    <path d="M8.5 9.5v6M12 10v6.5M15.5 9.5v6" />
  </svg>
);

export const IconGlasses = ({ active, ...p }: IconProps & { active?: boolean }) => (
  <svg {...base} width={22} height={18} viewBox="0 0 28 24" {...p}>
    <rect x="2" y="8" width="9.5" height="8" rx="2" fill="#ff4a3d" fillOpacity={active ? 0.95 : 0.55} stroke="none" />
    <rect x="16.5" y="8" width="9.5" height="8" rx="2" fill="#2fd6e6" fillOpacity={active ? 0.95 : 0.55} stroke="none" />
    <rect x="2" y="8" width="9.5" height="8" rx="2" />
    <rect x="16.5" y="8" width="9.5" height="8" rx="2" />
    <path d="M11.5 11c1.4-1.2 3.6-1.2 5 0M2 10L.8 7.5M26 10l1.2-2.5" />
  </svg>
);

export const IconRotate = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20 4v4.5h-4.5" />
  </svg>
);

export const IconTag = (p: IconProps) => (
  <svg {...base} {...p}>
    <circle cx="7" cy="12" r="3.2" />
    <path d="M10.2 12H21M14 8h5M14 16h4" />
  </svg>
);

export const IconHome = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
  </svg>
);

export const IconMenu = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M4 7h16M4 12h10M4 17h16" />
  </svg>
);

export const IconClose = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const IconChevron = ({ dir = "right", ...p }: IconProps & { dir?: "left" | "right" }) => (
  <svg {...base} {...p}>
    <path d={dir === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
  </svg>
);

/** Brand mark: a fuselage frame ring with floor line and datum point. */
export const Mark = (p: IconProps) => (
  <svg width={26} height={26} viewBox="0 0 32 32" fill="none" aria-hidden {...p}>
    <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.8" />
    <path d="M5.6 20.5h20.8" stroke="var(--color-marker)" strokeWidth="1.8" />
    <path d="M16 1v5M16 26v5M1 16h3M28 16h3" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.2" />
    <circle cx="16" cy="16" r="2.1" fill="var(--color-signal)" />
  </svg>
);

/** Aircraft locator: where ATA 53-40 and ATA 57-10 sit on the airframe. */
export function Locator() {
  const body =
    "M9 47C13 38 30 33 52 33H204c18 0 36 3 48 7v3c-15 7-31 12-52 13H48C28 56 13 53 9 47Z";
  return (
    <svg
      viewBox="0 0 262 104"
      className="h-auto w-full"
      role="img"
      aria-label="Aircraft side view with the center mid fuselage (53-40) and the center wing box (57-10) highlighted in red"
    >
      <defs>
        <clipPath id="loc-body">
          <path d={body} />
        </clipPath>
      </defs>
      <g stroke="rgb(233 239 246 / 0.72)" strokeWidth="1" fill="none" strokeLinejoin="round">
        <path d="M205 33l31-27h12l-11 29z" />
        <path d="M222 41l28-4 3 3-27 5z" />
        <path d={body} fill="rgb(15 25 39 / 0.9)" />
        <g clipPath="url(#loc-body)">
          <rect x="103" y="30" width="56" height="17" fill="var(--color-signal)" stroke="none" />
          <rect x="100" y="47" width="62" height="13" fill="#c33b31" stroke="none" />
        </g>
        <path d={body} />
        <path d="M103 33.5v22M159 33.5v22" strokeOpacity=".9" />
        <path d="M36 42h62M164 42h34" strokeDasharray="1.6 3.6" strokeLinecap="round" />
        <path d="M108 42h46" stroke="rgb(10 17 28 / 0.75)" strokeDasharray="1.6 3.6" strokeLinecap="round" />
        <path d="M19 43l8-4h7l-2 4z" />
        <path d="M106 52h48l-22 30h-10z" fill="rgb(15 25 39 / 0.9)" />
        <rect x="90" y="58" width="31" height="12" rx="6" fill="rgb(15 25 39 / 0.95)" />
        <path d="M96 58v12" />
      </g>
      <path d="M131 28V14h20" stroke="var(--color-signal)" strokeWidth="1" fill="none" />
      <text x="154" y="17.5" fill="var(--color-paper)" fontFamily="var(--font-mono)" fontSize="9" letterSpacing="1">
        53-40
      </text>
      <path d="M131 60v14h18" stroke="#e0685e" strokeWidth="1" fill="none" />
      <text x="152" y="77.5" fill="var(--color-paper)" fontFamily="var(--font-mono)" fontSize="9" letterSpacing="1">
        57-10
      </text>
    </svg>
  );
}
