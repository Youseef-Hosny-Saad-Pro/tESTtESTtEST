import type { CSSProperties, ReactNode } from "react";
import type { ViewMode } from "../three/FuselageScene";
import { IconAluminum, IconGlass, IconGlasses, IconHome, IconRotate, IconTag, IconXray } from "./graphics";

interface Props {
  mode: ViewMode;
  onMode: (m: ViewMode) => void;
  anaglyph: boolean;
  onAnaglyph: (on: boolean) => void;
  explode: number;
  onExplode: (v: number) => void;
  autoRotate: boolean;
  onAutoRotate: (on: boolean) => void;
  labels: boolean;
  onLabels: (on: boolean) => void;
  onReset: () => void;
}

const MODES: { id: ViewMode; label: string; icon: ReactNode }[] = [
  { id: "aluminum", label: "Aluminum", icon: <IconAluminum /> },
  { id: "glass", label: "Glass", icon: <IconGlass /> },
  { id: "xray", label: "X-Ray", icon: <IconXray /> },
];

function IconToggle({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={
        "grid size-11 shrink-0 place-items-center rounded-[2px] border transition-colors " +
        (pressed
          ? "border-marker/60 bg-marker/15 text-paper"
          : "border-rule/15 text-mist hover:border-rule/35 hover:text-paper")
      }
    >
      {children}
    </button>
  );
}

export function Dock(p: Props) {
  const pct = Math.round(p.explode * 100);
  return (
    <div className="panel ticks pointer-events-auto relative mx-auto flex w-full max-w-[880px] flex-col gap-2 p-2 lg:flex-row lg:items-center lg:gap-2.5">
      <div className="flex min-w-0 items-center gap-2 lg:gap-2.5">
      {/* view mode */}
      <div role="radiogroup" aria-label="Render view" className="flex min-w-0 flex-1 rounded-[2px] border border-rule/15 p-0.5 lg:flex-none">
        {MODES.map((m) => {
          const on = p.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => p.onMode(m.id)}
              className={
                "flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[1px] px-1.5 font-mono text-[11px] tracking-[0.08em] uppercase transition-colors sm:px-3 " +
                (on ? "bg-paper text-ink-950" : "text-mist hover:text-paper")
              }
            >
              <span className="hidden sm:block">{m.icon}</span>
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* anaglyph */}
      <button
        type="button"
        onClick={() => p.onAnaglyph(!p.anaglyph)}
        aria-pressed={p.anaglyph}
        aria-label="3D glasses view (red/cyan anaglyph)"
        title="3D glasses view (red/cyan anaglyph)"
        className={
          "flex h-11 shrink-0 items-center gap-2 rounded-[2px] border px-3 font-mono text-[11px] tracking-[0.08em] uppercase transition-colors " +
          (p.anaglyph
            ? "border-transparent bg-[linear-gradient(100deg,rgb(255_74_61/0.28),rgb(47_214_230/0.28))] text-paper shadow-[inset_0_0_0_1px_rgb(233_239_246/0.55)]"
            : "border-rule/15 text-mist hover:border-rule/35 hover:text-paper")
        }
      >
        <IconGlasses active={p.anaglyph} />
        <span>
          3D<span className="hidden sm:inline"> Glasses</span>
        </span>
      </button>

      </div>

      <span className="hidden h-7 w-px shrink-0 bg-rule/15 lg:block" />

      <div className="flex min-w-0 flex-1 items-center gap-2 lg:gap-2.5">
      {/* explode */}
      <label className="flex min-w-0 flex-1 items-center gap-3 px-1">
        <span className="eyebrow shrink-0">Explode</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          onChange={(e) => p.onExplode(Number(e.target.value) / 100)}
          className="slider"
          style={{ "--fill": `${pct}%` } as CSSProperties}
          aria-valuetext={`${pct} percent exploded`}
        />
        <span className="w-8 shrink-0 text-right font-mono text-[11px] text-paper/85 tabular-nums">{pct}</span>
      </label>

      <div className="flex shrink-0 gap-1.5">
        <IconToggle label="Auto-rotate" pressed={p.autoRotate} onClick={() => p.onAutoRotate(!p.autoRotate)}>
          <IconRotate />
        </IconToggle>
        <IconToggle label="Callouts" pressed={p.labels} onClick={() => p.onLabels(!p.labels)}>
          <IconTag />
        </IconToggle>
        <IconToggle label="Reset view" onClick={p.onReset}>
          <IconHome />
        </IconToggle>
      </div>
      </div>
    </div>
  );
}
