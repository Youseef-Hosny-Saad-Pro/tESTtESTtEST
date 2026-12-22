import { GROUPS, PARTS, SECTION, type Chapter, type PartId } from "../data/parts";
import { Locator } from "./graphics";

const FILTERS: { id: Chapter | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "53", label: "53 Fuselage" },
  { id: "57", label: "57 Wing" },
];

const qtyShort = (qty: string) => qty.match(/^\d+×/)?.[0] ?? "";

interface Props {
  selected: PartId | null;
  hovered: PartId | null;
  chapter: Chapter | "all";
  onChapter: (c: Chapter | "all") => void;
  onSelect: (id: PartId) => void;
}

export function PartIndex({ selected, hovered, chapter, onChapter, onSelect }: Props) {
  const shown = chapter === "all" ? PARTS : PARTS.filter((p) => p.chapter === chapter);
  const empty = shown.length === 0;

  return (
    <div className="thin-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="border-b border-rule/15 px-4 pt-4 pb-3">
        <p className="eyebrow">{SECTION.chapters}</p>
        <p className="eyebrow mt-1.5 text-marker">{SECTION.code}</p>
        <h1 className="mt-2 font-display text-[26px] leading-[0.95] font-semibold tracking-wide text-paper uppercase">
          {SECTION.title}
        </h1>
        <p className="mt-2 font-mono text-[11px] text-mist">
          {SECTION.figure} · FR 39–51 · {SECTION.variant}
        </p>
        <div className="mt-3 rounded-[2px] border border-rule/10 bg-ink-950/60 px-2 pt-1 pb-0.5">
          <Locator />
        </div>
      </div>

      <div role="radiogroup" aria-label="Chapter filter" className="flex gap-1 border-b border-rule/15 px-3 py-2.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={chapter === f.id}
            onClick={() => onChapter(f.id)}
            className={
              "h-8 flex-1 rounded-[2px] border px-1 font-mono text-[10.5px] tracking-[0.06em] uppercase transition-colors " +
              (chapter === f.id
                ? "border-marker/60 bg-marker/15 text-paper"
                : "border-rule/15 text-mist hover:border-rule/35 hover:text-paper")
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      <nav aria-label="Component index" className="px-2 py-3">
        {GROUPS.map((group) => {
          const items = shown.filter((p) => p.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group} className="mb-3 last:mb-0">
              <h2 className="eyebrow flex items-center gap-2 px-2 pb-1.5">
                {group}
                <span className="h-px flex-1 bg-rule/15" />
              </h2>
              <ul>
                {items.map((p) => {
                  const active = selected === p.id;
                  const hot = hovered === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(p.id)}
                        aria-current={active ? "true" : undefined}
                        className={
                          "group relative flex min-h-11 w-full items-baseline gap-3 rounded-[2px] px-2 py-2 text-left transition-colors xl:min-h-9 xl:py-1.5 " +
                          (active
                            ? "bg-marker/15 text-paper"
                            : hot
                              ? "bg-rule/10 text-paper"
                              : "text-paper/85 hover:bg-rule/[0.07] hover:text-paper")
                        }
                      >
                        <span
                          className={
                            "absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-full transition-opacity " +
                            (active ? "bg-marker opacity-100" : "opacity-0")
                          }
                        />
                        <span className={"font-mono text-[11px] " + (active ? "text-marker" : "text-mist")}>{p.no}</span>
                        <span className="flex-1 text-[13.5px] leading-snug">{p.name}</span>
                        <span className="font-mono text-[10.5px] text-mist">{qtyShort(p.qty)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {empty && <p className="px-2 py-4 text-[13px] text-mist">No components in this chapter.</p>}
      </nav>

      <p className="mt-auto border-t border-rule/15 px-4 py-3 text-[11.5px] leading-relaxed text-mist">
        Educational reconstruction of the Figure 20 and 57-10 layouts. Geometry is simplified and proportions are
        approximate — not for maintenance use.
      </p>
    </div>
  );
}
