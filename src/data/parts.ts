export type PartId =
  | "skin"
  | "frames"
  | "stringers"
  | "door"
  | "floor"
  | "cwb"
  | "cwbribs"
  | "cwbupper"
  | "cwblower"
  | "rib3"
  | "cruciform"
  | "triform"
  | "splice"
  | "buttstrap"
  | "outerwing"
  | "frameattach"
  | "ecs"
  | "pfloor"
  | "keel"
  | "flongeron"
  | "xlongeron"
  | "swing"
  | "fairing";

/** ATA chapter a part belongs to, used by the index filter and the focus mode. */
export type Chapter = "53" | "57";

export type Vec3 = [number, number, number];

export interface PartInfo {
  id: PartId;
  no: string;
  name: string;
  /** short label used on 3D hotspots */
  label: string;
  qty: string;
  group: "Shell" | "Center wing box" | "Wing root joint" | "Fittings & systems" | "Gear bay";
  chapter: Chapter;
  summary: string;
  body: string[];
  facts: { k: string; v: string }[];
  /** hotspot position on the model (metres, model space) */
  anchor: Vec3;
  /** offset at full explode; z is mirrored for left/right pairs */
  explode: Vec3;
  /** camera direction (from part towards camera) and distance when focused */
  view: { dir: Vec3; dist: number };
  /** hidden behind the skin — selecting it in aluminum view turns the skin to glass */
  interior: boolean;
  /** tint + roughness of this part's aluminium finish */
  finish: { color: number; roughness: number };
}

export const SECTION = {
  chapters: "ATA 53 · Fuselage — ATA 57 · Wing",
  code: "53-40 · 57-10",
  title: "Center Mid Fuselage & Center Wing Box",
  figure: "Fig. 20",
  variant: "A220-100 shown",
  intro:
    "Two assemblies meet here. The center mid fuselage (ATA 53-40, frames FR 39 to FR 51) is the shell that carries cabin pressure. Sitting inside its lower half is the center wing box (ATA 57-10): the torsion box that joins the left and right wings and passes under the cabin floor. Because the box and the landing gear bay replace the lower skin, the loads that would normally flow through it are rerouted through spars, ribs, longerons and a keel beam.",
};

export const PARTS: PartInfo[] = [
  {
    id: "skin",
    no: "01",
    name: "Skin Panels & Window Belt",
    label: "Skin & window belt",
    qty: "Upper shell + forward lower lobe",
    group: "Shell",
    chapter: "53",
    summary: "The stressed skin is the pressure boundary and the main shear path of the shell.",
    body: [
      "Thin skin panels carry hoop tension from cabin pressurisation and shear from fuselage bending and torsion. They only work because frames and stringers stabilise them against buckling.",
      "The window belt is locally reinforced: every cutout is ringed by a window frame that routes load around the opening. Aft of the front spar the lower lobe is absent — that space belongs to the wing box and gear bay.",
    ],
    facts: [
      { k: "Role", v: "Pressure boundary · shear" },
      { k: "Typical material", v: "Aluminium-lithium alloy sheet" },
      { k: "In this model", v: "20 windows, 2 exit cutouts" },
    ],
    anchor: [1.87, 1.6, 0.93],
    explode: [0, 1.5, 0],
    view: { dir: [-0.72, 0.42, 0.78], dist: 13 },
    interior: false,
    finish: { color: 0xd6dce2, roughness: 0.34 },
  },
  {
    id: "frames",
    no: "02",
    name: "Frames FR 39 – FR 51",
    label: "Frames",
    qty: "13 stations",
    group: "Shell",
    chapter: "53",
    summary: "Circumferential rings that hold the cross-section and feed loads into the shell.",
    body: [
      "Frames keep the fuselage round under pressure, support the stringers and skin against buckling, and collect floor, wing and gear loads into the shell.",
      "The two forward frames are full rings. From there aft the frames stop at the wing root, and the frame at the overwing exit is interrupted by the door cutout. Where a frame meets the box it is joined by a dedicated attach fitting.",
    ],
    facts: [
      { k: "Stations", v: "FR 39 → FR 51" },
      { k: "Role", v: "Shape · load introduction" },
      { k: "Typical material", v: "Formed / machined aluminium alloy" },
    ],
    anchor: [-1.067, 1.34, 1.125],
    explode: [0, 0.55, 0],
    view: { dir: [-0.9, 0.32, 0.5], dist: 12.5 },
    interior: true,
    finish: { color: 0xb9c1ca, roughness: 0.42 },
  },
  {
    id: "stringers",
    no: "03",
    name: "Stringers",
    label: "Stringers",
    qty: "Full length, both sides",
    group: "Shell",
    chapter: "53",
    summary: "Longitudinal stiffeners that carry axial load and stop the skin from buckling.",
    body: [
      "Stringers run fore–aft on the inside of the skin. They carry tension and compression from fuselage bending and divide the skin into small panels that stay stable under load.",
      "They are left out of the window belt and are cut at the exit opening, where the surround structure takes over their load.",
    ],
    facts: [
      { k: "Role", v: "Axial load · panel stability" },
      { k: "Typical material", v: "Extruded / formed aluminium alloy" },
    ],
    anchor: [1.33, 1.07, 1.47],
    explode: [0, 1.0, 0],
    view: { dir: [-0.72, 0.42, 0.78], dist: 11.5 },
    interior: true,
    finish: { color: 0xc4cbd3, roughness: 0.4 },
  },
  {
    id: "door",
    no: "04",
    name: "Overwing Emergency Exit Door Surround Structure",
    label: "Exit door surround",
    qty: "2× — one per side",
    group: "Shell",
    chapter: "53",
    summary: "Reinforcement that carries shell loads around the overwing exit cutout.",
    body: [
      "A door cutout interrupts a frame, several stringers and the skin. The surround — edge frames, upper and lower sills, intercostals and door stops — picks up those interrupted load paths and carries them around the opening.",
      "The door stops also react cabin pressure acting on the closed exit hatch.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Cutout reinforcement" },
      { k: "Location", v: "Over the wing, centred on FR 44 in this model" },
    ],
    anchor: [-0.533, 0.57, 1.76],
    explode: [0, 0.55, 1.1],
    view: { dir: [-0.35, 0.2, 1], dist: 7 },
    interior: true,
    finish: { color: 0xaeb7c2, roughness: 0.38 },
  },
  {
    id: "floor",
    no: "05",
    name: "Cabin Floor Beams & Seat Tracks",
    label: "Cabin floor grid",
    qty: "13 beams · 4 tracks",
    group: "Shell",
    chapter: "53",
    summary: "The cabin floor grid ties the frames together and carries passenger and seat loads.",
    body: [
      "Transverse floor beams span the cabin at each frame; seat tracks run fore–aft on top of them. Together they carry seat and passenger loads into the frames.",
      "Over the wing box and pressure floor there is no room for deep struts, so in this model short posts carry the grid down onto the structure beneath.",
    ],
    facts: [
      { k: "Role", v: "Payload support · frame tie" },
      { k: "Note", v: "Not called out in Figure 20 — shown for context" },
    ],
    anchor: [-3.17, -0.53, 0.42],
    explode: [0, 0.1, 0],
    view: { dir: [-1, 0.3, 0.42], dist: 11.5 },
    interior: true,
    finish: { color: 0xbfc6ce, roughness: 0.45 },
  },
  {
    id: "cwb",
    no: "06",
    name: "Front & Rear Spar",
    label: "Front & rear spar",
    qty: "2 webs, full span",
    group: "Center wing box",
    chapter: "57",
    summary: "The two chordwise beams that close the front and back of the torsion box.",
    body: [
      "The front and rear spars are the primary chordwise members of the center wing box. Their webs shear the load between the ribs, their caps collect the bending from the covers, and they hand wing bending out to the outer wing at the root.",
      "Both webs are pierced by lightening holes and pass-through cutouts that let ducts, harnesses and fuel system plumbing cross the box without weakening the beam.",
      "The front spar lands on frame FR 40 and the rear spar on FR 48 — the two stations where the figure calls out frame-to-box attach fittings.",
    ],
    facts: [
      { k: "Boundaries", v: "Front spar → rear spar" },
      { k: "Role", v: "Shear web · bending cap" },
      { k: "Frame landings", v: "FR 40 · FR 48" },
    ],
    anchor: [1.5, -1.3, 0.9],
    explode: [-0.45, 0, 0],
    view: { dir: [-0.5, 0.08, 1], dist: 10.5 },
    interior: true,
    finish: { color: 0xa3acb7, roughness: 0.46 },
  },
  {
    id: "cwbribs",
    no: "07",
    name: "CFRP Ribs",
    label: "CFRP ribs",
    qty: "5× — RIB 0, 1L/1R, 2L/2R",
    group: "Center wing box",
    chapter: "57",
    summary: "Composite spanwise ribs that hold the box section shape and stabilise the covers.",
    body: [
      "The ribs tie the upper and lower covers together, keep the spars the right distance apart, and stop the covers from buckling under compression. RIB 0 sits on the aircraft centreline; RIB 1L/1R and RIB 2L/2R step outboard from it.",
      "Being composite, each rib is a moulded web rather than a built-up sheet-metal assembly. The web carries round lightening holes low down and larger pass-through cutouts high up, where the ducts and harnesses cross the box.",
    ],
    facts: [
      { k: "Qty", v: "5× composite ribs" },
      { k: "Numbering", v: "RIB 0 · 1L/1R · 2L/2R" },
      { k: "Cutouts", v: "Pass-through for systems" },
    ],
    anchor: [-0.74, -1.28, 0.02],
    explode: [-0.2, 0.45, 0],
    view: { dir: [-0.55, 0.05, 1], dist: 9.5 },
    interior: true,
    finish: { color: 0x9fa9b4, roughness: 0.5 },
  },
  {
    id: "cwbupper",
    no: "08",
    name: "Center Box Upper Skin",
    label: "Box upper skin",
    qty: "1× panel + stringers",
    group: "Center wing box",
    chapter: "57",
    summary: "The top cover of the torsion box: the panel that closes the box under the cabin floor.",
    body: [
      "The upper skin works with the lower skin to carry wing bending — compression on this cover as the wing bends up. Spanwise stringers on its underside raise its buckling load so the panel can be thin.",
      "Access covers with bolted rings sit in the panel for inspection and for routing the systems that pass through the box.",
    ],
    facts: [
      { k: "Role", v: "Bending cover · torsion closure" },
      { k: "Carries", v: "Compression in upward bending" },
      { k: "Details", v: "Stringers · access covers" },
    ],
    anchor: [-1.0, -0.85, 0.9],
    explode: [0, 0.85, 0],
    view: { dir: [-0.45, 0.5, 1], dist: 9.5 },
    interior: true,
    finish: { color: 0xc8cfd6, roughness: 0.34 },
  },
  {
    id: "cwblower",
    no: "09",
    name: "Lower Skin",
    label: "Box lower skin",
    qty: "1× panel + stringers",
    group: "Center wing box",
    chapter: "57",
    summary: "The bottom cover of the box — the tension face in upward bending.",
    body: [
      "In upward bending the lower cover is pulled in tension. It also closes the box torsionally and forms the upper wall of the space that becomes the wing-to-body fairing and the landing gear bay.",
      "At the root the lower skin is joined to the outer wing lower skin across a butt strap, so the tension path continues outboard without interruption.",
    ],
    facts: [
      { k: "Role", v: "Tension cover · torsion closure" },
      { k: "Splice", v: "Butt strap at the root" },
    ],
    anchor: [-1.0, -1.72, -0.9],
    explode: [0, -0.85, 0],
    view: { dir: [-0.45, -0.5, 1], dist: 9.5 },
    interior: false,
    finish: { color: 0xb6bdc5, roughness: 0.4 },
  },
  {
    id: "rib3",
    no: "10",
    name: "Root Rib — RIB 3L / RIB 3R",
    label: "Root rib (RIB 3)",
    qty: "2× — one per side",
    group: "Wing root joint",
    chapter: "57",
    summary: "The outboard edge rib of the box, where the center box hands load to the outer wing.",
    body: [
      "RIB 3 closes the outboard end of the center wing box on each side. Everything crossing the root joint — spar splices, cruciform and triform fittings, the butt strap — lands on it.",
      "It is a machined rib rather than a composite one: heavily loaded, with large lightening holes and pass-through cutouts sized for the systems that leave the box here.",
    ],
    facts: [
      { k: "Qty", v: "2× — RIB 3L and RIB 3R" },
      { k: "Role", v: "Edge rib · load collection" },
      { k: "Figure callout", v: "Left RIB 3 (right RIB 3 on opposite side)" },
    ],
    anchor: [-1.7, -1.29, 1.74],
    explode: [0, -0.25, 0.55],
    view: { dir: [-0.3, 0.12, 1], dist: 10.5 },
    interior: false,
    finish: { color: 0xcfd5db, roughness: 0.3 },
  },
  {
    id: "cruciform",
    no: "11",
    name: "Upper Cruciform Fitting",
    label: "Cruciform fitting",
    qty: "2×",
    group: "Wing root joint",
    chapter: "57",
    summary: "A cross-shaped joint where wing cover, root rib and fuselage side meet.",
    body: [
      "Named for its cross-shaped section, the cruciform runs chordwise along the wing root at the upper surface. Its legs tie the center box upper cover, the outer wing upper cover, the root rib and the fuselage side skin into one joint.",
      "It is one of the most heavily loaded joints in the airframe: wing bending passes straight through it.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Wing-to-fuselage primary joint" },
      { k: "Typical material", v: "Machined high-strength alloy" },
    ],
    anchor: [0.8, -0.82, 1.72],
    explode: [-0.35, -0.3, 0.75],
    view: { dir: [-0.2, 0.5, 1], dist: 7 },
    interior: false,
    finish: { color: 0xd9dee3, roughness: 0.26 },
  },
  {
    id: "triform",
    no: "12",
    name: "Triform Fitting",
    label: "Triform fitting",
    qty: "2×",
    group: "Wing root joint",
    chapter: "57",
    summary: "A three-legged fitting at the forward end of the root joint.",
    body: [
      "Where the outer wing front spar, the root rib and the skins all meet, a triform fitting ties the three together — one leg along the spar, one along the root rib, one along the cover.",
      "Its job is the same as the cruciform's, at the other end of the joint: keep the load path continuous across a junction where several members end at once.",
      "In this model it is drawn at the forward part of the root joint, beside the forward splice fitting.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Three-member root joint" },
      { k: "Location in model", v: "Forward root joint, at the front spar" },
    ],
    anchor: [-2.3, -1.3, 2.0],
    explode: [-0.35, -0.3, 0.9],
    view: { dir: [-0.9, 0.1, 1], dist: 10 },
    interior: false,
    finish: { color: 0xd2d8de, roughness: 0.28 },
  },
  {
    id: "splice",
    no: "13",
    name: "Forward & Aft Splice Fitting",
    label: "Splice fittings",
    qty: "4× — each spar, each side",
    group: "Wing root joint",
    chapter: "57",
    summary: "Fittings that join the outer wing spar to the matching center box spar.",
    body: [
      "The outer wing is a separate structure from the center box, so at the root each spar is spliced across the joint. The splice fitting is a doubler and strap set that carries spar bending and shear from one member into the other.",
      "Rows of fasteners along the fitting share the load; the note in the figure — left forward splice shown — applies to all four.",
    ],
    facts: [
      { k: "Qty", v: "4× — forward and aft, each side" },
      { k: "Role", v: "Spar-to-spar load transfer" },
      { k: "Note", v: "Left forward splice shown in the figure" },
    ],
    anchor: [1.54, -1.3, 1.85],
    explode: [-0.35, -0.3, 1.0],
    view: { dir: [0.4, 0.1, 1], dist: 11 },
    interior: false,
    finish: { color: 0xd2d8de, roughness: 0.28 },
  },
  {
    id: "buttstrap",
    no: "14",
    name: "Butt Strap",
    label: "Butt strap",
    qty: "2×",
    group: "Wing root joint",
    chapter: "57",
    summary: "A strap that splices the two lower skins across the root joint.",
    body: [
      "The center box lower skin and the outer wing lower skin are separate panels that butt together at the root. A strap laid across the joint on the inside of the skin carries the tension across, so the lower cover behaves as one continuous panel.",
      "Because it works in tension with the lower cover, its fastener pattern and edge distance are critical — a poor splice here shows up as fatigue cracking.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Lower skin tension splice" },
    ],
    anchor: [-1.6, -1.68, 1.72],
    explode: [0, -0.55, 0.75],
    view: { dir: [-0.7, -0.2, 1], dist: 11 },
    interior: false,
    finish: { color: 0xc7cdd4, roughness: 0.3 },
  },
  {
    id: "outerwing",
    no: "15",
    name: "Outer Wing Spar",
    label: "Outer wing spar",
    qty: "Front + rear stub, each side",
    group: "Wing root joint",
    chapter: "57",
    summary: "The outer wing spars, shown as short stubs outboard of the root rib.",
    body: [
      "Only the first metre or so of the outer wing spars is shown, so the root joint has something to splice to. They sweep aft outboard of the root rib, following the wing sweep, and are capped top and bottom like the box spars.",
      "In the figure the outer wing spar appears in the close-up of the root joint next to the splice fitting and the triform.",
    ],
    facts: [
      { k: "Qty", v: "Front + rear, each side" },
      { k: "Role", v: "Outer wing primary bending member" },
      { k: "In this model", v: "1.4–1.5 m stub for context" },
    ],
    anchor: [1.75, -1.3, 2.26],
    explode: [0.35, -0.35, 1.2],
    view: { dir: [0.45, 0.1, 1], dist: 11 },
    interior: false,
    finish: { color: 0xaab3bd, roughness: 0.38 },
  },
  {
    id: "frameattach",
    no: "16",
    name: "Fuselage Frame to Center Wing Box Attachments",
    label: "Frame-to-box attachments",
    qty: "FR 40 & FR 48, each side",
    group: "Fittings & systems",
    chapter: "57",
    summary: "Fittings that tie the fuselage frames to the center wing box covers.",
    body: [
      "The fuselage shell and the wing box are two separate load paths that have to work together. At FR 40 and FR 48 the frame lower flange is bolted to the box through a clevis fitting, so fuselage bending and wing bending share the junction instead of fighting each other.",
      "These are the fittings the figure calls out at FR 40 and FR 48. In this simplified model they are drawn where the box spars meet the shell.",
    ],
    facts: [
      { k: "Stations", v: "FR 40 · FR 48" },
      { k: "Role", v: "Shell-to-box load transfer" },
      { k: "Type", v: "Clevis fitting with lugs" },
    ],
    anchor: [1.54, -0.78, 1.55],
    explode: [0, -0.15, 0.9],
    view: { dir: [0.35, 0.35, 1], dist: 10 },
    interior: true,
    finish: { color: 0xd2d8de, roughness: 0.26 },
  },
  {
    id: "ecs",
    no: "17",
    name: "ECS Support Brackets and Fittings",
    label: "ECS brackets",
    qty: "Brackets and clamps",
    group: "Fittings & systems",
    chapter: "57",
    summary: "Brackets on the box upper cover that carry the environmental control system ducting.",
    body: [
      "Conditioned air ducting crosses the center wing box on its way aft. It cannot be load-bearing, so it is carried on brackets and clamp fittings bolted to the box upper cover.",
      "The brackets are sized for the duct weight and for the inertia loads of a hard landing, not for airframe loads — but they still have to be attached to structure that will not distort, which is why they sit on the covers rather than on the ribs.",
    ],
    facts: [
      { k: "Role", v: "Secondary structure · duct support" },
      { k: "Attached to", v: "Center box upper skin" },
    ],
    anchor: [-1.0, -0.77, 0.62],
    explode: [0, 0.45, 0.35],
    view: { dir: [-0.3, 0.6, 1], dist: 10 },
    interior: true,
    finish: { color: 0xc2c9d1, roughness: 0.36 },
  },
  {
    id: "pfloor",
    no: "18",
    name: "Pressure Floor",
    label: "Pressure floor",
    qty: "1×",
    group: "Gear bay",
    chapter: "53",
    summary: "The stiffened deck that seals the cabin above the unpressurised landing gear bay.",
    body: [
      "Aft of the rear spar the main landing gear bay is open to outside pressure. The pressure floor closes the cabin above it.",
      "A curved shell resists pressure in tension, but a near-flat panel has to resist it in bending — which is why the floor needs the row of support beams underneath.",
    ],
    facts: [
      { k: "Qty", v: "1×" },
      { k: "Role", v: "Pressure boundary over gear bay" },
      { k: "Span", v: "Rear spar → FR 51" },
    ],
    anchor: [2.3, -0.96, 0.4],
    explode: [0.45, -0.4, 0],
    view: { dir: [0.85, 0.5, 0.6], dist: 8.5 },
    interior: true,
    finish: { color: 0xb4bcc6, roughness: 0.42 },
  },
  {
    id: "keel",
    no: "19",
    name: "Keel Beam",
    label: "Keel beam",
    qty: "1×",
    group: "Gear bay",
    chapter: "53",
    summary: "A centreline box beam that replaces the lower skin missing at the gear bay.",
    body: [
      "The gear bay removes the lower fuselage skin exactly where fuselage bending puts it in compression. The keel beam restores that load path along the belly centreline, running aft from the wing box across the bay.",
      "It is a closed box with internal diaphragms — visible in X-ray view.",
    ],
    facts: [
      { k: "Qty", v: "1×" },
      { k: "Role", v: "Fuselage bending across cutout" },
      { k: "Section", v: "Closed box beam" },
    ],
    anchor: [4.1, -1.47, 0],
    explode: [0.9, -1.15, 0],
    view: { dir: [0.7, -0.22, 0.8], dist: 8 },
    interior: false,
    finish: { color: 0x9ea8b3, roughness: 0.4 },
  },
  {
    id: "flongeron",
    no: "20",
    name: "Fuselage Longeron",
    label: "Fuselage longeron",
    qty: "2×",
    group: "Gear bay",
    chapter: "53",
    summary: "Heavy longitudinal members along the sides of the landing gear bay.",
    body: [
      "Where a large cutout removes skin and stringers, longerons concentrate the axial load into a few heavy members. This pair runs along the sides of the gear bay and continues aft to hand load back to the shell.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Axial load along cutout edge" },
    ],
    anchor: [3.9, -1.22, 1.42],
    explode: [0.75, -0.75, 0.55],
    view: { dir: [0.8, -0.08, 0.9], dist: 7 },
    interior: false,
    finish: { color: 0xaab3bd, roughness: 0.36 },
  },
  {
    id: "xlongeron",
    no: "21",
    name: "External Longeron",
    label: "External longeron",
    qty: "2×",
    group: "Gear bay",
    chapter: "53",
    summary: "A longeron on the outside of the skin along the lower edge of the shell.",
    body: [
      "Mounted on the outer face of the skin, the external longeron reinforces the free lower edge of the shell above the gear bay. In service it is hidden beneath the wing-to-body fairing.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Edge reinforcement of the shell" },
    ],
    anchor: [2.4, -0.77, 1.77],
    explode: [0.3, 0.1, 0.9],
    view: { dir: [0.5, 0.12, 1], dist: 6.5 },
    interior: false,
    finish: { color: 0xc2c9d1, roughness: 0.33 },
  },
  {
    id: "swing",
    no: "22",
    name: "Swing Link",
    label: "Swing link",
    qty: "2×",
    group: "Gear bay",
    chapter: "53",
    summary: "A pin-ended link that carries load along its axis only.",
    body: [
      "Because it is pinned at both ends, a swing link can only push or pull along its own length; it pivots freely in every other sense. That lets two structures share load in one direction while flexing and expanding independently.",
    ],
    facts: [
      { k: "Qty", v: "2×" },
      { k: "Role", v: "Single-axis load transfer" },
      { k: "In this model", v: "Hangs from the fuselage longeron" },
    ],
    anchor: [2.95, -1.72, 1.42],
    explode: [0.75, -1.05, 0.9],
    view: { dir: [0.6, -0.08, 1], dist: 5.5 },
    interior: false,
    finish: { color: 0xd9dee3, roughness: 0.22 },
  },
  {
    id: "fairing",
    no: "23",
    name: "Wing-to-Body Fairing Attachment",
    label: "Fairing attachment",
    qty: "8×",
    group: "Fittings & systems",
    chapter: "53",
    summary: "Fittings that hold the aerodynamic belly fairing to primary structure.",
    body: [
      "The wing-to-body fairing is a light, unpressurised shell that smooths the wing–fuselage junction and covers the systems beneath. These fittings carry its air loads into the wing box and longerons.",
      "They are marked blue in the source figure, and here.",
    ],
    facts: [
      { k: "Qty", v: "8× — four per side" },
      { k: "Role", v: "Secondary structure attachment" },
    ],
    anchor: [0.616, -1.55, 1.87],
    explode: [-0.35, -0.75, 0.6],
    view: { dir: [-0.05, -0.05, 1], dist: 7.5 },
    interior: false,
    finish: { color: 0xb0b8c2, roughness: 0.36 },
  },
];

export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartInfo>;

/** Frame station callouts, as in the source figures. */
export const FRAME_TAGS = [39, 40, 48, 51] as const;

export const GROUPS: PartInfo["group"][] = [
  "Shell",
  "Center wing box",
  "Wing root joint",
  "Fittings & systems",
  "Gear bay",
];
