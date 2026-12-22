import { PARTS, SECTION, type PartInfo } from "../data/parts";
import { IconChevron, IconClose } from "./graphics";

interface Props {
  part: PartInfo | null;
  compact?: boolean;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}

const HELP: [string, string][] = [
  ["Drag", "Rotate the structure"],
  ["Scroll · pinch", "Zoom in and out"],
  ["Right-drag · two fingers", "Pan"],
  ["Click a part or callout", "Open its entry"],
];

const VIEWS: [string, string][] = [
  ["Aluminum", "Bare-metal render with soft studio light."],
  ["Glass", "Skin and wing box covers turn to glass."],
  ["X-Ray", "Everything ghosted; the selected part stays solid."],
  ["3D Glasses", "Red/cyan stereo for anaglyph glasses."],
];

export function InfoPanel({ part, compact = false, onClose, onStep }: Props) {
  if (!part) {
    return (
      <div className="p-4">
        <p className="eyebrow">Overview</p>
        <h2 className="mt-2 font-display text-[24px] leading-none font-semibold tracking-wide uppercase">
          Where shell, wing and gear bay meet
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed text-paper/85">{SECTION.intro}</p>

        <h3 className="eyebrow mt-5 border-t border-rule/15 pt-4">Explore</h3>
        <dl className="mt-2.5 space-y-2">
          {HELP.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 text-[13px]">
              <dt className="font-mono text-[11px] text-marker">{k}</dt>
              <dd className="text-right text-paper/80">{v}</dd>
            </div>
          ))}
        </dl>

        <h3 className="eyebrow mt-5 border-t border-rule/15 pt-4">Views</h3>
        <dl className="mt-2.5 space-y-2.5">
          {VIEWS.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[92px_1fr] gap-3 text-[13px] leading-snug">
              <dt className="font-display text-[15px] font-semibold tracking-wide text-paper uppercase">{k}</dt>
              <dd className="text-paper/75">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  return (
    <article key={part.id} className="rise" aria-live="polite">
      <header className={"flex items-start gap-3 " + (compact ? "px-3.5 pt-3" : "px-4 pt-4")}>
        <div className="min-w-0 flex-1">
          <p className="eyebrow flex items-center gap-2">
            <span className="text-marker">{part.no}</span>
            <span className="text-rule/40">/</span>
            ATA {part.chapter}
            <span className="text-rule/40">/</span>
            {part.group}
            <span className="text-rule/40">/</span>
            {part.qty.match(/^\d+×/)?.[0] ?? "—"}
          </p>
          <h2
            className={
              "mt-2 font-display leading-[1.02] font-semibold tracking-wide text-balance uppercase " +
              (compact ? "text-[21px]" : "text-[26px]")
            }
          >
            {part.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close entry"
          className="-mt-1 -mr-1.5 grid size-11 shrink-0 place-items-center rounded-[2px] text-mist transition-colors hover:bg-rule/10 hover:text-paper"
        >
          <IconClose />
        </button>
      </header>

      <div className={compact ? "px-3.5 pb-3" : "px-4 pb-4"}>
        <p className={"mt-2 leading-snug text-paper " + (compact ? "text-[14px]" : "text-[15.5px]")}>{part.summary}</p>

        {part.body.map((para) => (
          <p key={para.slice(0, 24)} className="mt-3 text-[13.5px] leading-relaxed text-paper/80">
            {para}
          </p>
        ))}

        <dl className="mt-4 border-t border-rule/15">
          {part.facts.map((f) => (
            <div key={f.k} className="flex items-baseline justify-between gap-4 border-b border-rule/10 py-2">
              <dt className="eyebrow shrink-0">{f.k}</dt>
              <dd className="text-right text-[13px] leading-snug text-paper/90">{f.v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onStep(-1)}
            className="flex h-11 items-center gap-1.5 rounded-[2px] pr-3 pl-1.5 font-mono text-[11px] tracking-widest text-mist uppercase transition-colors hover:bg-rule/10 hover:text-paper"
          >
            <IconChevron dir="left" width={15} height={15} />
            Prev
          </button>
          <span className="font-mono text-[11px] text-mist">{part.no} / {PARTS.length}</span>
          <button
            type="button"
            onClick={() => onStep(1)}
            className="flex h-11 items-center gap-1.5 rounded-[2px] pr-1.5 pl-3 font-mono text-[11px] tracking-widest text-mist uppercase transition-colors hover:bg-rule/10 hover:text-paper"
          >
            Next
            <IconChevron width={15} height={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
