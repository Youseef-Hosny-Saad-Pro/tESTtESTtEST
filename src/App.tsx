import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Dock } from "./components/Dock";
import { IconClose, IconMenu, Mark } from "./components/graphics";
import { InfoPanel } from "./components/InfoPanel";
import { PartIndex } from "./components/PartIndex";
import { FRAME_TAGS, PART_BY_ID, PARTS, SECTION, type Chapter, type PartId } from "./data/parts";
import { RIBS } from "./three/geometry";
import { FuselageScene, type ViewMode } from "./three/FuselageScene";

const REDUCED = "(prefers-reduced-motion: reduce)";

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

export default function App() {
  const isWide = useMediaQuery("(min-width: 1280px)");

  const hostRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FuselageScene | null>(null);
  const labelEls = useRef(new Map<string, HTMLElement>());

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<ViewMode>("aluminum");
  const [anaglyph, setAnaglyph] = useState(false);
  const [explode, setExplode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(() => !window.matchMedia(REDUCED).matches);
  const [labels, setLabels] = useState(true);
  const [chapter, setChapter] = useState<Chapter | "all">("all");
  const [selected, setSelected] = useState<PartId | null>(null);
  const [hovered, setHovered] = useState<PartId | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [touched, setTouched] = useState(false);

  const select = useCallback((id: PartId | null, focus: boolean) => {
    setSelected(id);
    sceneRef.current?.select(id, focus);
  }, []);

  // Mount the Three.js scene once.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let scene: FuselageScene;
    try {
      scene = new FuselageScene(
        host,
        {
          onSelect: (id) => select(id, false),
          onHover: setHovered,
          onReady: () => setReady(true),
        },
        { reducedMotion: window.matchMedia(REDUCED).matches },
      );
    } catch (err) {
      console.error("AeroAtlas: could not start WebGL", err);
      setFailed(true);
      return;
    }
    sceneRef.current = scene;
    scene.setLabelElements(labelEls.current);
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [select]);

  useEffect(() => sceneRef.current?.setMode(mode), [mode]);
  useEffect(() => sceneRef.current?.setChapter(chapter), [chapter]);
  useEffect(() => sceneRef.current?.setAnaglyph(anaglyph), [anaglyph]);
  useEffect(() => sceneRef.current?.setExplode(explode), [explode]);
  useEffect(() => sceneRef.current?.setAutoRotate(autoRotate), [autoRotate]);
  useEffect(() => sceneRef.current?.setFocusBias(isWide ? 0 : 0.36), [isWide]);
  useEffect(() => sceneRef.current?.setSidePadding(isWide ? 664 : 0), [isWide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drawer) setDrawer(false);
      else if (selected) select(null, false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer, selected, select]);

  const step = (dir: 1 | -1) => {
    const i = PARTS.findIndex((p) => p.id === selected);
    const next = PARTS[(i + dir + PARTS.length) % PARTS.length];
    select(next.id, true);
  };

  const setLabelRef = (id: string) => (el: HTMLElement | null) => {
    if (el) labelEls.current.set(id, el);
    else labelEls.current.delete(id);
  };

  const onViewportMove = (e: ReactPointerEvent) => {
    const tip = tipRef.current;
    if (!tip || e.pointerType !== "mouse") return;
    tip.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 18}px, 0)`;
  };

  const part = selected ? PART_BY_ID[selected] : null;
  const hoveredPart = hovered && hovered !== selected ? PART_BY_ID[hovered] : null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-ink-900 text-paper">
      {/* ---------- 3D viewport ---------- */}
      <div className="absolute inset-0" onPointerMove={onViewportMove} onPointerDown={() => setTouched(true)}>
        <div ref={hostRef} className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_52%,rgb(6_10_17/0.6))]" />

        <div className={"pointer-events-none absolute inset-0 overflow-hidden " + (labels && ready ? "" : "hidden")}>
          {FRAME_TAGS.map((n) => (
            <div key={n} ref={setLabelRef(`tag:fr${n}`)} className="frtag" aria-hidden>
              <span>
                <b>FR {n}</b>
              </span>
            </div>
          ))}
          {RIBS.map((r) => (
            <div key={r.name} ref={setLabelRef(`tag:rib ${r.name.replace("RIB ", "")}`)} className="frtag" aria-hidden>
              <span>
                <b>{r.name}</b>
              </span>
            </div>
          ))}
          {PARTS.map((p) => (
            <div
              key={p.id}
              ref={setLabelRef(p.id)}
              className="hotspot"
              data-active={selected === p.id}
              data-hot={hovered === p.id}
            >
              <button
                type="button"
                className="hotspot-btn"
                aria-label={`${p.no} ${p.name}`}
                aria-pressed={selected === p.id}
                onClick={() => select(p.id, true)}
              >
                <span className="hotspot-dot">{p.no}</span>
                <span className="hotspot-name">{p.label}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ---------- Header ---------- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-3 bg-gradient-to-b from-ink-950/90 to-transparent px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <Mark className="text-paper" />
          <span className="font-display text-[23px] leading-none font-semibold tracking-[0.14em] uppercase">
            Aero<span className="text-marker">Atlas</span>
          </span>
        </div>
        <span className="hidden h-4 w-px bg-rule/25 sm:block" />
        <p className="eyebrow hidden sm:block">Aircraft Engineering Encyclopedia</p>
        <div className="pointer-events-auto ml-auto flex items-center gap-3">
          <p className="eyebrow hidden md:block">
            A220 <span className="text-rule/40">/</span> {SECTION.code} <span className="text-rule/40">/</span>{" "}
            {SECTION.figure}
          </p>
          <p className="eyebrow hidden xl:block">
            <span className="text-rule/40">·</span> {chapter === "all" ? "both chapters" : `ATA ${chapter}`}
          </p>
          <button
            type="button"
            onClick={() => setDrawer(true)}
            aria-expanded={drawer}
            aria-controls="part-index"
            className="panel flex h-11 items-center gap-2 px-3 font-mono text-[11px] tracking-[0.1em] text-paper uppercase transition-colors hover:border-rule/40 xl:hidden"
          >
            <IconMenu />
            Index
          </button>
        </div>
      </header>

      {/* section title for small screens (the wide layout shows it in the index panel) */}
      <div
        className={
          "pointer-events-none absolute top-[60px] left-3 z-10 transition-opacity duration-300 sm:left-4 xl:hidden " +
          (part ? "opacity-0" : "opacity-100")
        }
        aria-hidden={!!part}
      >
        <p className="eyebrow">
          {SECTION.code} · {SECTION.figure}
        </p>
        <p className="mt-1.5 font-display text-[22px] leading-none font-semibold tracking-wide uppercase">
          {SECTION.title}
        </p>
      </div>

      {anaglyph && (
        <p
          role="status"
          className="panel rise absolute top-[112px] left-1/2 z-20 w-max max-w-[calc(100vw-24px)] -translate-x-1/2 px-3 py-2 text-center font-mono text-[11px] leading-snug text-paper/90 xl:top-[68px]"
        >
          <span className="text-signal">Red</span> / <span className="text-cyan-lens">cyan</span> stereo on — wear
          anaglyph glasses, red lens over the left eye
        </p>
      )}

      {/* ---------- Component index: drawer on small screens, panel on wide ---------- */}
      {drawer && !isWide && (
        <button
          type="button"
          aria-label="Close index"
          onClick={() => setDrawer(false)}
          className="fixed inset-0 z-30 cursor-default bg-ink-950/65"
        />
      )}
      <aside
        id="part-index"
        aria-label="Section contents"
        inert={!isWide && !drawer}
        className={
          "panel ticks fixed inset-y-0 left-0 z-40 flex w-[min(88vw,340px)] flex-col transition-transform duration-300 ease-out xl:absolute xl:top-[68px] xl:bottom-[92px] xl:left-4 xl:z-20 xl:w-[300px] xl:translate-x-0 " +
          (drawer ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-rule/15 pr-1.5 pl-4 xl:hidden">
          <span className="eyebrow">Component index</span>
          <button
            type="button"
            onClick={() => setDrawer(false)}
            aria-label="Close index"
            className="grid size-11 place-items-center rounded-[2px] text-mist transition-colors hover:bg-rule/10 hover:text-paper"
          >
            <IconClose />
          </button>
        </div>
        <PartIndex
          selected={selected}
          hovered={hovered}
          chapter={chapter}
          onChapter={setChapter}
          onSelect={(id) => {
            select(id, true);
            setDrawer(false);
          }}
        />
      </aside>

      {/* ---------- Encyclopedia entry ---------- */}
      {isWide ? (
        <aside aria-label="Entry" className="panel ticks absolute top-[68px] right-4 z-20 w-[340px]">
          <div className="thin-scroll max-h-[calc(100dvh-160px)] overflow-y-auto">
            <InfoPanel part={part} onClose={() => select(null, false)} onStep={step} />
          </div>
        </aside>
      ) : (
        part && (
          <aside
            aria-label="Entry"
            className="panel ticks absolute inset-x-3 bottom-[calc(136px+env(safe-area-inset-bottom))] z-20 md:right-auto md:left-4 md:w-[400px] lg:bottom-[calc(84px+env(safe-area-inset-bottom))]"
          >
            <div className="thin-scroll max-h-[34dvh] overflow-y-auto md:max-h-[44dvh]">
              <InfoPanel part={part} compact onClose={() => select(null, false)} onStep={step} />
            </div>
          </aside>
        )
      )}

      {/* first-use hint on small screens */}
      {!isWide && ready && !touched && !part && (
        <p className="rise pointer-events-none absolute bottom-[calc(140px+env(safe-area-inset-bottom))] left-1/2 z-10 w-max max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-full border border-rule/20 bg-ink-950/75 px-3.5 py-2 text-center font-mono text-[11px] text-paper/85 lg:bottom-[calc(88px+env(safe-area-inset-bottom))]">
          Drag to rotate · pinch to zoom · tap a part
        </p>
      )}

      {/* ---------- Controls ---------- */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-4">
        <Dock
          mode={mode}
          onMode={setMode}
          anaglyph={anaglyph}
          onAnaglyph={setAnaglyph}
          explode={explode}
          onExplode={setExplode}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          labels={labels}
          onLabels={setLabels}
          onReset={() => {
            setExplode(0);
            select(null, false);
            sceneRef.current?.resetView();
          }}
        />
      </div>

      {/* hover tooltip (mouse only) */}
      <div ref={tipRef} className={"pointer-events-none fixed top-0 left-0 z-30 " + (hoveredPart ? "" : "hidden")}>
        {hoveredPart && (
          <div className="panel flex items-baseline gap-2 px-2.5 py-1.5">
            <span className="font-mono text-[10.5px] text-marker">{hoveredPart.no}</span>
            <span className="text-[13px] text-paper">{hoveredPart.name}</span>
          </div>
        )}
      </div>

      {/* ---------- Loading / fallback ---------- */}
      {!failed && (
        <div
          aria-hidden={ready}
          className={
            "pointer-events-none absolute inset-0 z-50 grid place-items-center bg-ink-900 transition-opacity duration-700 " +
            (ready ? "opacity-0" : "opacity-100")
          }
        >
          <div className="flex flex-col items-center gap-4">
            <Mark width={40} height={40} className="text-paper" />
            <p className="eyebrow">Assembling structure</p>
            <div className="loader-bar" />
          </div>
        </div>
      )}
      {failed && (
        <div role="alert" className="absolute inset-0 z-10 grid place-items-center px-6">
          <div className="panel ticks relative max-w-md p-5">
            <p className="eyebrow text-signal">3D view unavailable</p>
            <h2 className="mt-2 font-display text-[24px] leading-none font-semibold tracking-wide uppercase">
              WebGL could not start
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-paper/85">
              This browser or device did not provide a WebGL context, so the model cannot be drawn. The encyclopedia
              entries are still available from the component index. Enabling hardware acceleration or trying another
              browser usually fixes this.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
