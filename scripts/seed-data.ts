/* InkWell seed catalogue. Prices are in rupees here and converted to paise by seed.ts. */

export type ArtSpec = { kind: string; colors: string[]; label?: string; count?: number };

export type SeedProduct = {
  slug: string;
  name: string;
  brand: string;
  category: "writing" | "paper" | "art" | "school";
  price: number;
  stock: number;
  description: string;
  tags: string[];
  daysAgo: number;
  art: ArtSpec;
};

export const PRODUCTS: SeedProduct[] = [
  /* ------------------------------ WRITING ------------------------------ */
  {
    slug: "pilot-v7-hi-tecpoint-blue",
    name: "V7 Hi-Tecpoint Liquid Ink Pen, Blue",
    brand: "Pilot",
    category: "writing",
    price: 70,
    stock: 240,
    description:
      "Free-ink system with a 0.7 mm needle tip that lays down a crisp, saturated line right to the last drop. The see-through barrel shows exactly how much ink is left — a favourite for exam answer sheets.",
    tags: ["kind:rollerball", "pen", "exam", "notes", "school"],
    daysAgo: 80,
    art: { kind: "rollerball", colors: ["#1f3fb8", "#dfe5ef"], label: "PILOT V7" },
  },
  {
    slug: "pilot-kakuno-fountain-pen-fine",
    name: "Kakuno Fountain Pen, Fine Nib",
    brand: "Pilot",
    category: "writing",
    price: 750,
    stock: 6,
    description:
      "A beginner's fountain pen with a smiling steel nib, hexagonal grip-guiding barrel and a cap that won't roll off the desk. Takes Pilot cartridges or a converter — ideal for improving handwriting.",
    tags: ["kind:fountain-pen", "fountain-pen", "lettering", "journaling", "handwriting"],
    daysAgo: 64,
    art: { kind: "fountain-pen", colors: ["#3b4a6b", "#9fd4c8"], label: "KAKUNO" },
  },
  {
    slug: "uniball-signo-um120-black",
    name: "Signo UM-120 Gel Pen, 0.7 mm Black",
    brand: "Uni-ball",
    category: "writing",
    price: 90,
    stock: 180,
    description:
      "Pigment gel ink that is water-resistant and fade-proof, with a smooth 0.7 mm ball. Bold, dark lines that read clearly on photocopies and scanned assignments.",
    tags: ["kind:gel-pen", "pen", "exam", "notes", "journaling"],
    daysAgo: 52,
    art: { kind: "gel-pen", colors: ["#16181d", "#c9ccd3"], label: "SIGNO" },
  },
  {
    slug: "cello-butterflow-ball-pen-pack-10",
    name: "Butterflow Ball Pen, Pack of 10 (Blue)",
    brand: "Cello",
    category: "writing",
    price: 100,
    stock: 320,
    description:
      "Ten low-viscosity ball pens with a soft rubber grip and 0.7 mm tip. Glides quickly for long answers without smudging — the classroom staple at a pocket-friendly price.",
    tags: ["kind:ball-pen", "pen", "exam", "school", "notes", "value"],
    daysAgo: 88,
    art: { kind: "pen-pack", colors: ["#2c5fd6", "#f4f4f2", "#2c5fd6"], count: 6, label: "BUTTERFLOW" },
  },
  {
    slug: "faber-castell-grip-x5-pack-5",
    name: "Grip X5 Ball Pen, Pack of 5",
    brand: "Faber-Castell",
    category: "writing",
    price: 50,
    stock: 260,
    description:
      "Triangular barrels with Faber-Castell's grip dots keep fingers relaxed through long writing sessions. Assorted blue, black and red refills.",
    tags: ["kind:ball-pen-assorted", "pen", "school", "notes", "value"],
    daysAgo: 70,
    art: { kind: "pen-pack", colors: ["#1d3fa8", "#17171a", "#c8362b", "#1d3fa8", "#17171a"], count: 5, label: "GRIP X5" },
  },
  {
    slug: "apsara-platinum-extra-dark-pencils-10",
    name: "Platinum Extra Dark Pencils, Pack of 10",
    brand: "Apsara",
    category: "writing",
    price: 60,
    stock: 400,
    description:
      "Extra-dark, break-resistant graphite in a smooth-sharpening cedar casing. Includes a free eraser and sharpener — the pencil most Indian classrooms grow up with.",
    tags: ["kind:pencil", "pencil", "primary", "school", "exam", "geometry", "value"],
    daysAgo: 90,
    art: { kind: "pencil-pack", colors: ["#1b1b1f", "#c9a227", "#1b1b1f"], count: 7, label: "APSARA" },
  },
  {
    slug: "staedtler-noris-hb-pencils-12",
    name: "Noris HB Pencils, Box of 12",
    brand: "Staedtler",
    category: "writing",
    price: 150,
    stock: 210,
    description:
      "The iconic yellow-and-black striped pencil with break-resistant HB lead and a dipped end cap. Sharpens cleanly and writes evenly on any notebook paper.",
    tags: ["kind:pencil-hb", "pencil", "school", "sketching", "geometry"],
    daysAgo: 77,
    art: { kind: "pencil-pack", colors: ["#f2c230", "#151515", "#f2c230"], count: 7, label: "NORIS" },
  },
  {
    slug: "faber-castell-textliner-highlighters-5",
    name: "Textliner Highlighters, Set of 5",
    brand: "Faber-Castell",
    category: "writing",
    price: 200,
    stock: 150,
    description:
      "Bright, quick-drying fluorescent ink with a chisel tip for 1 mm and 5 mm lines. Won't smudge printed text — perfect for marking key formulas and dates while revising.",
    tags: ["kind:highlighter", "highlighter", "exam", "notes", "revision"],
    daysAgo: 45,
    art: { kind: "highlighters", colors: ["#f5e43a", "#7ed957", "#ff8fc7", "#ffb347", "#6cc7f2"], label: "TEXTLINER" },
  },
  {
    slug: "staedtler-triplus-fineliner-10",
    name: "Triplus Fineliner 0.3 mm, 10 Colours",
    brand: "Staedtler",
    category: "writing",
    price: 650,
    stock: 90,
    description:
      "Ergonomic triangular fineliners with a metal-clad 0.3 mm tip and dry-safe ink that can be left uncapped for days. Comes in a stand-up desk box — a bullet-journal favourite.",
    tags: ["kind:fineliner", "fineliner", "journaling", "lettering", "notes"],
    daysAgo: 30,
    art: {
      kind: "fineliners",
      colors: ["#1f1f24", "#2d4fd1", "#d23a3a", "#2f9e57", "#f08a24", "#8e44ad", "#14a3b8", "#e85d9e", "#7a4b2a", "#e6c229"],
      label: "TRIPLUS",
    },
  },
  {
    slug: "tombow-mono-graph-mechanical-pencil",
    name: "MONO Graph Mechanical Pencil 0.5 mm",
    brand: "Tombow",
    category: "writing",
    price: 495,
    stock: 40,
    description:
      "Shake to advance the lead, twist out the built-in MONO eraser, and lock the sliding sleeve for pocket carry. A precise, balanced pencil for technical drawing and notes.",
    tags: ["kind:mechanical-pencil", "pencil", "sketching", "geometry", "notes"],
    daysAgo: 21,
    art: { kind: "mech-pencil", colors: ["#1a2a5e", "#ffffff", "#2a6bd1"], label: "MONO graph" },
  },
  {
    slug: "camlin-fountain-pen-ink-royal-blue",
    name: "Fountain Pen Ink, Royal Blue 60 ml",
    brand: "Camlin",
    category: "writing",
    price: 55,
    stock: 120,
    description:
      "Smooth-flowing, quick-drying royal blue ink in a stable glass bottle with a wide neck for easy filling. Gentle on nibs and washable from school uniforms.",
    tags: ["kind:ink", "ink", "fountain-pen", "handwriting"],
    daysAgo: 60,
    art: { kind: "ink-bottle", colors: ["#2340b0", "#e9e2cf"], label: "Camlin" },
  },
  {
    slug: "pilot-frixion-erasable-gel-pen-3",
    name: "FriXion Erasable Gel Pen, Pack of 3",
    brand: "Pilot",
    category: "writing",
    price: 360,
    stock: 70,
    description:
      "Thermo-sensitive gel ink that rubs away cleanly with the built-in eraser — no correction fluid, no torn pages. Blue, black and red in a 0.7 mm tip.",
    tags: ["kind:erasable-pen", "pen", "notes", "journaling", "exam"],
    daysAgo: 12,
    art: { kind: "pen-pack", colors: ["#2340b0", "#17171a", "#c8362b"], count: 3, label: "FRIXION" },
  },

  /* ------------------------------- PAPER ------------------------------- */
  {
    slug: "classmate-notebook-single-line-172",
    name: "Notebook, Single Line, 172 Pages",
    brand: "Classmate",
    category: "paper",
    price: 62,
    stock: 600,
    description:
      "Bright 58 GSM paper with crisp single-line ruling and a sturdy laminated cover. Soft-bound, 24 × 18 cm — the everyday notebook for every subject.",
    tags: ["kind:notebook-ruled", "notebook", "school", "primary", "notes", "exam"],
    daysAgo: 90,
    art: { kind: "notebook-stack", colors: ["#2f6fdb", "#f0b429", "#2fb37a"], label: "classmate" },
  },
  {
    slug: "classmate-pulse-spiral-a4-300",
    name: "Pulse Spiral Notebook, A4, 300 Pages",
    brand: "Classmate",
    category: "paper",
    price: 210,
    stock: 140,
    description:
      "Five-subject spiral notebook with colour-coded dividers, a poly cover and perforated pages that tear out cleanly. 70 GSM paper takes gel ink without bleeding.",
    tags: ["kind:notebook-spiral", "notebook", "notes", "college"],
    daysAgo: 40,
    art: { kind: "spiral", colors: ["#e4572e", "#1b1f3b"], label: "PULSE" },
  },
  {
    slug: "kokuyo-campus-notebook-b5-dotted",
    name: "Campus Notebook B5, Dot-Ruled Lines",
    brand: "Kokuyo",
    category: "paper",
    price: 220,
    stock: 85,
    description:
      "Japan's best-selling notebook: silky 80-page B5 paper with dotted guide marks on every ruled line, so tables and diagrams line up neatly.",
    tags: ["kind:notebook-dotted", "notebook", "notes", "journaling", "college"],
    daysAgo: 33,
    art: { kind: "notebook", colors: ["#3a7bd5", "#ffffff"], label: "Campus" },
  },
  {
    slug: "brustro-artists-sketchbook-a4-160gsm",
    name: "Artists' Sketchbook A4, 160 GSM",
    brand: "Brustro",
    category: "paper",
    price: 375,
    stock: 110,
    description:
      "Acid-free 160 GSM cartridge paper with a light tooth for graphite, charcoal and ink. Wire-bound to lie flat, 50 sheets, with a rigid back board for drawing on the go.",
    tags: ["kind:sketchbook", "sketchbook", "sketching", "charcoal", "college"],
    daysAgo: 55,
    art: { kind: "sketchbook", colors: ["#1d1d22", "#e6dcc4"], label: "BRUSTRO" },
  },
  {
    slug: "brustro-watercolour-pad-a5-300gsm",
    name: "Watercolour Pad A5, 300 GSM Cold Press",
    brand: "Brustro",
    category: "paper",
    price: 450,
    stock: 75,
    description:
      "Twelve sheets of 25% cotton, 300 GSM cold-pressed paper that handles washes and lifting without buckling. Glued on one side for easy removal.",
    tags: ["kind:watercolour-paper", "painting-paper", "watercolour", "beginner"],
    daysAgo: 48,
    art: { kind: "watercolour-pad", colors: ["#2b4c7e", "#f5efe0"], label: "BRUSTRO" },
  },
  {
    slug: "jk-copier-a4-75gsm-500",
    name: "Copier Paper A4, 75 GSM, 500 Sheets",
    brand: "JK Paper",
    category: "paper",
    price: 299,
    stock: 160,
    description:
      "Bright-white multipurpose paper that feeds smoothly through home printers and photocopiers. One ream — enough for a term's worth of projects and practice sheets.",
    tags: ["kind:copier", "printing", "school", "projects", "office"],
    daysAgo: 66,
    art: { kind: "ream", colors: ["#0c6a3a", "#ffffff"], label: "JK COPIER" },
  },
  {
    slug: "navneet-youva-long-book-200",
    name: "Youva Long Book, 200 Pages",
    brand: "Navneet",
    category: "paper",
    price: 55,
    stock: 300,
    description:
      "Tall-format 'long book' with single-line ruling and margin, 33 × 20 cm — the format many state boards ask for in classwork and homework.",
    tags: ["kind:long-book", "notebook", "school", "notes"],
    daysAgo: 84,
    art: { kind: "long-book", colors: ["#7b3fa0", "#f5b700"], label: "YOUVA" },
  },
  {
    slug: "kokuyo-sticky-notes-neon-5-pads",
    name: "Sticky Notes 3 × 3 in, Neon (5 Pads)",
    brand: "Kokuyo",
    category: "paper",
    price: 180,
    stock: 130,
    description:
      "Five neon pads of 80 notes each with a residue-free adhesive that re-sticks without curling. Flag textbook pages, plan the week or build a revision wall.",
    tags: ["kind:sticky-notes", "notes", "revision", "office", "journaling"],
    daysAgo: 25,
    art: { kind: "sticky-notes", colors: ["#ffe94d", "#ff7eb6", "#7dffb0", "#ffb84d", "#7fd7ff"] },
  },
  {
    slug: "classmate-graph-book-a4",
    name: "Graph Book A4, 1 mm Grid, Pack of 2",
    brand: "Classmate",
    category: "paper",
    price: 90,
    stock: 190,
    description:
      "Precise 1 mm / 5 mm / 10 mm graph ruling on bright paper for maths, physics practicals and statistics assignments.",
    tags: ["kind:graph-book", "notebook", "geometry", "school", "maths"],
    daysAgo: 58,
    art: { kind: "graph-book", colors: ["#0f8b8d", "#ffffff"], label: "classmate" },
  },
  {
    slug: "camlin-drawing-book-a3-40-sheets",
    name: "Drawing Book A3, 40 Sheets",
    brand: "Camlin",
    category: "paper",
    price: 150,
    stock: 140,
    description:
      "Smooth, heavy cartridge sheets that take pencil, crayon, oil pastel and poster colour. Large A3 size for school art projects.",
    tags: ["kind:drawing-book", "sketchbook", "school", "colouring", "primary"],
    daysAgo: 72,
    art: { kind: "drawing-book", colors: ["#d7263d", "#ffd23f"], label: "Camlin" },
  },
  {
    slug: "faber-castell-coloured-craft-paper-a4",
    name: "Coloured Craft Paper A4, 100 Sheets",
    brand: "Faber-Castell",
    category: "paper",
    price: 160,
    stock: 95,
    description:
      "Ten vivid shades of 80 GSM paper for origami, collage, charts and greeting cards. Colour runs right through the sheet, so folds stay clean.",
    tags: ["kind:craft-paper", "craft", "projects", "primary", "school"],
    daysAgo: 36,
    art: { kind: "craft-paper", colors: ["#e63946", "#f4a261", "#e9c46a", "#2a9d8f", "#457b9d", "#8338ec"] },
  },
  {
    slug: "classmate-pulse-hardbound-journal-a5",
    name: "Pulse Hardbound Journal A5, Ruled",
    brand: "Classmate",
    category: "paper",
    price: 299,
    stock: 60,
    description:
      "Linen-textured hard cover with an elastic closure, ribbon marker and back pocket. 192 pages of 80 GSM ruled paper for planning, diaries and gifting.",
    tags: ["kind:journal", "journaling", "notes", "gift", "college"],
    daysAgo: 9,
    art: { kind: "journal", colors: ["#264653", "#e76f51"], label: "PULSE" },
  },

  /* -------------------------------- ART -------------------------------- */
  {
    slug: "camlin-artist-watercolour-cakes-18",
    name: "Artist Watercolour Cakes, 18 Shades",
    brand: "Camlin",
    category: "art",
    price: 420,
    stock: 95,
    description:
      "Richly pigmented half-pan cakes in a tin whose lid doubles as a mixing palette. Includes a brush — the classic first watercolour set for Indian art classes.",
    tags: ["kind:watercolour-set", "watercolour", "painting", "beginner", "school"],
    daysAgo: 62,
    art: {
      kind: "watercolour-pans",
      colors: ["#f9d423", "#f7931e", "#e63946", "#b5179e", "#7209b7", "#3a0ca3", "#4361ee", "#4cc9f0", "#2a9d8f", "#2b9348", "#80b918", "#8d5524", "#bc6c25", "#5e503f", "#1d1d1d", "#ffffff", "#ff8fab", "#ffb703"],
      label: "Camlin",
    },
  },
  {
    slug: "brustro-artists-watercolour-tubes-12",
    name: "Artists' Watercolour Tubes, 12 × 12 ml",
    brand: "Brustro",
    category: "art",
    price: 650,
    stock: 55,
    description:
      "Finely milled, high-pigment watercolours with excellent transparency and lightfastness. Twelve essential shades for landscapes, botanicals and urban sketching.",
    tags: ["kind:watercolour-tubes", "watercolour", "painting", "college"],
    daysAgo: 28,
    art: {
      kind: "paint-tubes",
      colors: ["#f9c80e", "#f86624", "#ea3546", "#662e9b", "#43bccd", "#1b4965", "#2a9d8f", "#55a630", "#9c6644", "#6f1d1b", "#1d1d1d", "#fefae0"],
      label: "BRUSTRO",
    },
  },
  {
    slug: "camlin-acrylic-colours-12",
    name: "Acrylic Colours, 12 Shades × 15 ml",
    brand: "Camlin",
    category: "art",
    price: 380,
    stock: 80,
    description:
      "Creamy, fast-drying acrylics that stay flexible on canvas, paper, wood and fabric. Water-resistant once dry — great for school projects and craft.",
    tags: ["kind:acrylic-set", "acrylic", "painting", "canvas", "craft"],
    daysAgo: 50,
    art: {
      kind: "paint-tubes",
      colors: ["#ffbe0b", "#fb5607", "#ff006e", "#8338ec", "#3a86ff", "#06d6a0", "#118ab2", "#073b4c", "#8d5524", "#ffffff", "#000000", "#e9c46a"],
      label: "Camlin ACRYLIC",
    },
  },
  {
    slug: "camlin-oil-pastels-50",
    name: "Oil Pastels, 50 Shades",
    brand: "Camlin",
    category: "art",
    price: 180,
    stock: 150,
    description:
      "Smooth, buttery pastels that blend with a fingertip and layer into rich, glossy colour. Fifty shades in a moulded tray so each stick returns to its place.",
    tags: ["kind:oil-pastels", "oil-pastel", "colouring", "school", "primary"],
    daysAgo: 74,
    art: { kind: "oil-pastels", colors: ["#e63946", "#f4a261", "#ffd166", "#06d6a0", "#118ab2", "#8338ec", "#ff70a6", "#70d6ff", "#2b2d42", "#a7c957", "#bc4749", "#fefae0"], label: "Camlin" },
  },
  {
    slug: "faber-castell-classic-colour-pencils-24",
    name: "Classic Colour Pencils, 24 Shades",
    brand: "Faber-Castell",
    category: "art",
    price: 260,
    stock: 170,
    description:
      "Bright, break-resistant leads that sharpen to a fine point for detail and lay down even colour for shading. Hexagonal barrels in a flip-top box.",
    tags: ["kind:colour-pencils", "colour-pencils", "colouring", "school", "primary"],
    daysAgo: 82,
    art: {
      kind: "colour-pencils",
      colors: ["#ffe066", "#ffb703", "#fb8500", "#e63946", "#d00000", "#ff70a6", "#9d4edd", "#5a189a", "#3a86ff", "#0077b6", "#00b4d8", "#2a9d8f", "#38b000", "#006400", "#8d5524", "#5e3023", "#000000", "#adb5bd"],
      label: "Faber-Castell",
    },
  },
  {
    slug: "staedtler-mars-lumograph-sketching-12",
    name: "Mars Lumograph Sketching Pencils, Set of 12",
    brand: "Staedtler",
    category: "art",
    price: 1150,
    stock: 45,
    description:
      "Professional graphite from 6B to 4H in a hinged metal tin. Smooth, consistent leads that erase cleanly — the standard for architecture and fine-art sketching.",
    tags: ["kind:sketching-pencils", "sketching", "pencil", "college", "drawing"],
    daysAgo: 40,
    art: { kind: "sketch-tin", colors: ["#1f4fa3", "#0d1b3e", "#c9ced6"], label: "Mars Lumograph" },
  },
  {
    slug: "tombow-dual-brush-pens-pastel-10",
    name: "Dual Brush Pens, 10 Pastel Colours",
    brand: "Tombow",
    category: "art",
    price: 2150,
    stock: 0,
    description:
      "A flexible nylon brush tip on one end and a fine bullet tip on the other. Water-based, blendable ink for hand lettering, illustration and journaling.",
    tags: ["kind:brush-pens", "lettering", "journaling", "illustration"],
    daysAgo: 15,
    art: { kind: "brush-pens", colors: ["#f7c6d0", "#fcd5ce", "#ffe5b4", "#d8f3dc", "#b7e4c7", "#bde0fe", "#a2d2ff", "#cdb4db", "#e0c3fc", "#f1c0e8"], label: "ABT" },
  },
  {
    slug: "brustro-round-brush-set-7",
    name: "Round Brush Set, Synthetic (Pack of 7)",
    brand: "Brustro",
    category: "art",
    price: 299,
    stock: 120,
    description:
      "Soft golden-taklon round brushes from size 0 to 12 that hold a sharp point and plenty of water. Suited to watercolour, gouache and fluid acrylics.",
    tags: ["kind:brushes", "brush", "watercolour", "acrylic", "painting", "beginner"],
    daysAgo: 47,
    art: { kind: "brushes", colors: ["#7f1d1d", "#c9a227", "#e7c8a0"], count: 5 },
  },
  {
    slug: "camlin-poster-colours-10",
    name: "Poster Colours, 10 × 15 ml",
    brand: "Camlin",
    category: "art",
    price: 150,
    stock: 160,
    description:
      "Opaque, matte colours with smooth coverage for charts, posters and school art. Re-wettable and easy to mix — ten bright shades in screw-top jars.",
    tags: ["kind:poster-colours", "painting", "school", "projects", "primary"],
    daysAgo: 78,
    art: { kind: "poster-jars", colors: ["#ffbe0b", "#fb5607", "#e63946", "#ff006e", "#8338ec", "#3a86ff", "#06d6a0", "#2b9348", "#5e3023", "#111111"], label: "Camlin" },
  },
  {
    slug: "brustro-canvas-board-8x10-3",
    name: "Canvas Board 8 × 10 in (Pack of 3)",
    brand: "Brustro",
    category: "art",
    price: 330,
    stock: 70,
    description:
      "Triple-primed cotton canvas mounted on rigid board. Lightweight, warp-resistant and ready for acrylic or oil — no stretching required.",
    tags: ["kind:canvas", "canvas", "acrylic", "painting"],
    daysAgo: 38,
    art: { kind: "canvas", colors: ["#f8f4ea", "#c9b28c"] },
  },
  {
    slug: "brustro-willow-charcoal-12",
    name: "Willow Charcoal Sticks (Pack of 12)",
    brand: "Brustro",
    category: "art",
    price: 199,
    stock: 65,
    description:
      "Naturally fired willow sticks in assorted thicknesses for gestural drawing and deep tonal values. Blends with a finger and lifts with a kneadable eraser.",
    tags: ["kind:charcoal", "charcoal", "sketching", "drawing", "college"],
    daysAgo: 26,
    art: { kind: "charcoal", colors: ["#1b1b1b", "#3a3a3a"], count: 6 },
  },
  {
    slug: "faber-castell-kneadable-art-eraser",
    name: "Kneadable Art Eraser",
    brand: "Faber-Castell",
    category: "art",
    price: 120,
    stock: 140,
    description:
      "A soft, putty-like eraser you can shape to a point to lift highlights from graphite and charcoal without leaving crumbs or damaging paper.",
    tags: ["kind:kneadable-eraser", "eraser", "sketching", "charcoal", "drawing"],
    daysAgo: 19,
    art: { kind: "kneadable", colors: ["#8d99ae", "#2b2d42"], label: "Faber-Castell" },
  },

  /* ------------------------------- SCHOOL ------------------------------ */
  {
    slug: "camlin-scholar-geometry-box",
    name: "Scholar Mathematical Drawing Instruments",
    brand: "Camlin",
    category: "school",
    price: 160,
    stock: 220,
    description:
      "The geometry box: precision compass with pencil holder, divider, 15 cm scale, protractor, two set squares, eraser and sharpener in a slim metal tin.",
    tags: ["kind:geometry-box", "geometry", "maths", "school", "exam"],
    daysAgo: 89,
    art: { kind: "geometry-box", colors: ["#1e5aa8", "#f2c14e"], label: "Scholar" },
  },
  {
    slug: "apsara-non-dust-erasers-20",
    name: "Non-Dust Erasers, Pack of 20",
    brand: "Apsara",
    category: "school",
    price: 100,
    stock: 300,
    description:
      "Soft white erasers that gather shavings into a single strand instead of dust, so notebooks stay clean. Gentle on paper, firm enough for sharp corners.",
    tags: ["kind:eraser", "eraser", "primary", "school", "exam"],
    daysAgo: 86,
    art: { kind: "erasers", colors: ["#ffffff", "#1b1b1f", "#c9a227"], label: "APSARA" },
  },
  {
    slug: "faber-castell-twin-hole-sharpener-5",
    name: "Twin-Hole Sharpener with Container (Pack of 5)",
    brand: "Faber-Castell",
    category: "school",
    price: 75,
    stock: 240,
    description:
      "Two blade sizes for regular and jumbo pencils, with a clip-shut container that keeps shavings out of the school bag.",
    tags: ["kind:sharpener", "sharpener", "primary", "school"],
    daysAgo: 68,
    art: { kind: "sharpener", colors: ["#2a9d8f", "#e9c46a"] },
  },
  {
    slug: "staedtler-30cm-shatterproof-scale",
    name: "30 cm Shatterproof Scale",
    brand: "Staedtler",
    category: "school",
    price: 45,
    stock: 260,
    description:
      "Flexible, unbreakable ruler with crisp millimetre and inch markings and a bevelled edge for smudge-free ink lines.",
    tags: ["kind:ruler", "ruler", "geometry", "school", "exam"],
    daysAgo: 75,
    art: { kind: "ruler", colors: ["#dfe7f2", "#16325c"], label: "STAEDTLER" },
  },
  {
    slug: "camlin-glue-stick-15g-3",
    name: "Glue Stick 15 g (Pack of 3)",
    brand: "Camlin",
    category: "school",
    price: 90,
    stock: 210,
    description:
      "Washable, non-toxic glue that goes on clear and holds paper, card and photos firmly. The twist-up stick and airtight cap keep it from drying out.",
    tags: ["kind:glue", "craft", "projects", "primary", "school"],
    daysAgo: 64,
    art: { kind: "glue-stick", colors: ["#e63946", "#f1faee"], count: 3, label: "Camlin" },
  },
  {
    slug: "kokuyo-safety-scissors-kids",
    name: "Kids' Safety Scissors, 5 inch",
    brand: "Kokuyo",
    category: "school",
    price: 120,
    stock: 130,
    description:
      "Rounded tips and a blade guard make these safe for young hands, while stainless blades still cut paper, card and ribbon cleanly.",
    tags: ["kind:scissors", "craft", "primary", "school", "projects"],
    daysAgo: 55,
    art: { kind: "scissors", colors: ["#3a86ff", "#c0c7d1"] },
  },
  {
    slug: "casio-fx-82ms-scientific-calculator",
    name: "fx-82MS Scientific Calculator",
    brand: "Casio",
    category: "school",
    price: 645,
    stock: 80,
    description:
      "240 functions with a two-line display, fractions, statistics and trigonometry. The board-exam-approved calculator for Classes 9 to 12.",
    tags: ["kind:calculator", "calculator", "exam", "maths", "college"],
    daysAgo: 43,
    art: { kind: "calculator", colors: ["#2b2f36", "#9aa5b1"], label: "CASIO fx-82MS" },
  },
  {
    slug: "kangaro-no10-stapler-with-pins",
    name: "No.10 Mini Stapler with 1000 Pins",
    brand: "Kangaro",
    category: "school",
    price: 120,
    stock: 150,
    description:
      "Compact all-metal stapler that pins up to 15 sheets, with a built-in pin remover and a box of 1000 No.10 staples.",
    tags: ["kind:stapler", "office", "projects", "school"],
    daysAgo: 57,
    art: { kind: "stapler", colors: ["#e63946", "#2b2d42"] },
  },
  {
    slug: "classmate-exam-pad-with-clip",
    name: "Exam Pad with Strong Clip",
    brand: "Classmate",
    category: "school",
    price: 160,
    stock: 120,
    description:
      "Rigid, smooth writing board with a heavy-duty clip and printed 15 cm scale on the edge. Gives a firm surface for long exam answers.",
    tags: ["kind:exam-pad", "exam", "school"],
    daysAgo: 31,
    art: { kind: "exam-pad", colors: ["#1d3557", "#a8dadc"], label: "classmate" },
  },
  {
    slug: "doms-zipper-pencil-pouch",
    name: "Zipper Pencil Pouch, Canvas",
    brand: "Doms",
    category: "school",
    price: 149,
    stock: 100,
    description:
      "Durable canvas pouch with a smooth zipper and a wipe-clean lining. Fits a full set of pens, pencils, scale and eraser.",
    tags: ["kind:pouch", "school", "primary", "storage"],
    daysAgo: 22,
    art: { kind: "pencil-pouch", colors: ["#2a9d8f", "#f4a261"], label: "DOMS" },
  },
  {
    slug: "camlin-wax-crayons-24",
    name: "Wax Crayons, 24 Shades",
    brand: "Camlin",
    category: "school",
    price: 70,
    stock: 280,
    description:
      "Bright, smooth crayons that don't flake, wrapped in paper sleeves for tidy little hands. Non-toxic and ideal for early colouring and drawing books.",
    tags: ["kind:crayons", "crayons", "colouring", "primary", "school"],
    daysAgo: 85,
    art: { kind: "crayons", colors: ["#e63946", "#f77f00", "#fcbf49", "#06d6a0", "#118ab2", "#3a0ca3", "#ff70a6", "#8d5524", "#2b9348", "#000000"], label: "Camlin" },
  },
  {
    slug: "kokuyo-correction-tape-5mm",
    name: "Correction Tape 5 mm × 6 m",
    brand: "Kokuyo",
    category: "school",
    price: 99,
    stock: 110,
    description:
      "Dry, instant correction you can write over straight away. The slim, side-sweep applicator gives clean, straight coverage on notebook lines.",
    tags: ["kind:correction", "exam", "notes", "school"],
    daysAgo: 18,
    art: { kind: "correction-tape", colors: ["#6c63ff", "#ffffff"] },
  },
];

/* --------------------------------------------------------------------------------------- */

export type SeedClassList = {
  slug: string;
  name: string;
  gradeLabel: string;
  description: string;
  items: { slug: string; quantity: number }[];
  art: { kinds: string[]; tint: string };
};

export const CLASS_LISTS: SeedClassList[] = [
  {
    slug: "class-5-kit",
    name: "Class 5 Kit",
    gradeLabel: "Class 5",
    description:
      "Everything a Class 5 student needs for the new session: a year's worth of notebooks, dark pencils, colours and the small things that always go missing.",
    items: [
      { slug: "classmate-notebook-single-line-172", quantity: 6 },
      { slug: "apsara-platinum-extra-dark-pencils-10", quantity: 1 },
      { slug: "apsara-non-dust-erasers-20", quantity: 1 },
      { slug: "faber-castell-twin-hole-sharpener-5", quantity: 1 },
      { slug: "staedtler-30cm-shatterproof-scale", quantity: 1 },
      { slug: "camlin-wax-crayons-24", quantity: 1 },
      { slug: "camlin-glue-stick-15g-3", quantity: 1 },
      { slug: "kokuyo-safety-scissors-kids", quantity: 1 },
      { slug: "doms-zipper-pencil-pouch", quantity: 1 },
    ],
    art: { kinds: ["notebook-stack", "pencil-pack", "crayons", "ruler", "scissors"], tint: "#2f6b57" },
  },
  {
    slug: "class-8-art-geometry-kit",
    name: "Class 8 Art & Geometry Kit",
    gradeLabel: "Class 8",
    description:
      "Built around the middle-school syllabus: a full geometry set and graph book for maths, plus pastels, poster colours and a big drawing book for art periods.",
    items: [
      { slug: "camlin-scholar-geometry-box", quantity: 1 },
      { slug: "classmate-graph-book-a4", quantity: 1 },
      { slug: "staedtler-noris-hb-pencils-12", quantity: 1 },
      { slug: "faber-castell-classic-colour-pencils-24", quantity: 1 },
      { slug: "camlin-oil-pastels-50", quantity: 1 },
      { slug: "camlin-poster-colours-10", quantity: 1 },
      { slug: "camlin-drawing-book-a3-40-sheets", quantity: 1 },
      { slug: "brustro-round-brush-set-7", quantity: 1 },
      { slug: "apsara-non-dust-erasers-20", quantity: 1 },
    ],
    art: { kinds: ["geometry-box", "colour-pencils", "oil-pastels", "poster-jars"], tint: "#b6532f" },
  },
  {
    slug: "class-10-board-exam-kit",
    name: "Class 10 Board Exam Kit",
    gradeLabel: "Class 10",
    description:
      "Exam-hall ready: an approved scientific calculator, geometry box, reliable pens in quantity, highlighters for revision and a firm exam pad.",
    items: [
      { slug: "casio-fx-82ms-scientific-calculator", quantity: 1 },
      { slug: "camlin-scholar-geometry-box", quantity: 1 },
      { slug: "cello-butterflow-ball-pen-pack-10", quantity: 1 },
      { slug: "uniball-signo-um120-black", quantity: 2 },
      { slug: "faber-castell-textliner-highlighters-5", quantity: 1 },
      { slug: "classmate-exam-pad-with-clip", quantity: 1 },
      { slug: "staedtler-30cm-shatterproof-scale", quantity: 1 },
      { slug: "kokuyo-correction-tape-5mm", quantity: 1 },
      { slug: "apsara-platinum-extra-dark-pencils-10", quantity: 1 },
    ],
    art: { kinds: ["calculator", "geometry-box", "highlighters", "pen-pack"], tint: "#1f3fb8" },
  },
  {
    slug: "college-sketching-starter-kit",
    name: "College Sketching Starter Kit",
    gradeLabel: "College",
    description:
      "For first-year design and architecture students: professional graphite grades, willow charcoal, a lie-flat sketchbook and the tools to refine every line.",
    items: [
      { slug: "brustro-artists-sketchbook-a4-160gsm", quantity: 1 },
      { slug: "staedtler-mars-lumograph-sketching-12", quantity: 1 },
      { slug: "brustro-willow-charcoal-12", quantity: 1 },
      { slug: "faber-castell-kneadable-art-eraser", quantity: 1 },
      { slug: "tombow-mono-graph-mechanical-pencil", quantity: 1 },
      { slug: "staedtler-triplus-fineliner-10", quantity: 1 },
    ],
    art: { kinds: ["sketchbook", "sketch-tin", "charcoal", "mech-pencil"], tint: "#2b2f45" },
  },
];

/* --------------------------------------------------------------------------------------- */

export const DEMO_USERS = {
  admin: { email: "admin@inkwell.store", password: "Admin@1234", name: "Vihaan Bhardwaj (Admin)" },
  shopper: { email: "shopper@inkwell.store", password: "Shopper@1234", name: "Aarav Sharma" },
  student: { email: "student@inkwell.store", password: "Student@1234", name: "Riya Kapoor" },
};

export const REVIEWERS = [
  { email: "priya.nair@example.in", name: "Priya Nair" },
  { email: "arjun.mehta@example.in", name: "Arjun Mehta" },
  { email: "ananya.iyer@example.in", name: "Ananya Iyer" },
  { email: "rohan.gupta@example.in", name: "Rohan Gupta" },
  { email: "sneha.kulkarni@example.in", name: "Sneha Kulkarni" },
  { email: "kabir.singh@example.in", name: "Kabir Singh" },
];

type R = { by: number | "shopper"; rating: number; title: string; body: string; daysAgo: number };

/** Reviews keyed by product slug. `by` indexes REVIEWERS, or "shopper" for the demo shopper. */
export const REVIEWS: Record<string, R[]> = {
  // Two reviews each — add a 3rd to trigger the AI summary, a 4th to update it.
  "pilot-v7-hi-tecpoint-blue": [
    { by: 0, rating: 5, title: "My exam pen", body: "Ink flows really smoothly and the line is sharp. I can see how much ink is left through the window, so no surprises mid-paper.", daysAgo: 40 },
    { by: 3, rating: 4, title: "Smooth but bleeds a little", body: "Writes beautifully and dries fast, but on thin notebook paper it shows through to the back. Fine on Classmate pages.", daysAgo: 21 },
  ],
  "classmate-notebook-single-line-172": [
    { by: 1, rating: 5, title: "Reliable every year", body: "Paper is bright and smooth, gel pens don't bleed through and the cover survives the school bag.", daysAgo: 50 },
    { by: 4, rating: 4, title: "Good value", body: "Decent paper thickness for the price. Binding is okay but a couple of pages came loose by the end of term.", daysAgo: 18 },
  ],
  "faber-castell-classic-colour-pencils-24": [
    { by: 2, rating: 5, title: "Bright and don't break", body: "Colours are vibrant and the leads didn't break even when my son dropped the box. Sharpen to a nice point.", daysAgo: 33 },
    { by: 5, rating: 4, title: "Nice shades", body: "Good range of shades and smooth shading. Blending is limited compared to artist pencils but great for school.", daysAgo: 11 },
  ],
  "camlin-scholar-geometry-box": [
    { by: 1, rating: 4, title: "Sturdy compass", body: "Compass holds its radius well and the tin is sturdy. Protractor markings are clear.", daysAgo: 60 },
    { by: 3, rating: 3, title: "Divider is loose", body: "Good set overall, but the divider screw loosened after a month and needed tightening.", daysAgo: 29 },
  ],

  // Three or more — summaries already generated at seed time.
  "pilot-kakuno-fountain-pen-fine": [
    { by: 0, rating: 5, title: "Perfect first fountain pen", body: "Nib is smooth with just a little feedback, and the triangular grip really helps my daughter hold it correctly. Ink flow is consistent.", daysAgo: 55 },
    { by: 2, rating: 5, title: "Handwriting improved", body: "My handwriting got neater within weeks. Smooth writing, light pen, and the cartridge is easy to change.", daysAgo: 37 },
    { by: 4, rating: 4, title: "Lovely but plastic feels light", body: "Writes beautifully. The body is plastic and feels a bit light, but for this price the nib quality is excellent.", daysAgo: 20 },
    { by: 5, rating: 5, title: "Smile on the nib!", body: "Fun design, smooth ink flow and it never skips. Great value for a Japanese nib.", daysAgo: 6 },
  ],
  "uniball-signo-um120-black": [
    { by: 1, rating: 5, title: "Darkest black ink", body: "Bold, very dark lines that scan really well. Ink is smooth and doesn't skip.", daysAgo: 44 },
    { by: 3, rating: 4, title: "Great, dries a bit slow", body: "Love the smooth ink but left-handers may smudge it because it takes a few seconds to dry.", daysAgo: 30 },
    { by: 5, rating: 5, title: "Lasts long", body: "Comfortable grip and each pen lasts much longer than cheap gel pens. Water-resistant too.", daysAgo: 9 },
  ],
  "brustro-artists-sketchbook-a4-160gsm": [
    { by: 2, rating: 5, title: "Lies completely flat", body: "Wire binding lies flat and the paper has a nice tooth for graphite and charcoal. Thick enough for light ink washes.", daysAgo: 48 },
    { by: 0, rating: 4, title: "Good paper, cover could be stiffer", body: "Paper quality is great for the price. The front cover bends a little in a backpack.", daysAgo: 35 },
    { by: 4, rating: 5, title: "My daily sketchbook", body: "Erases cleanly without pilling and handles heavy shading. Thick, creamy paper.", daysAgo: 16 },
    { by: 1, rating: 4, title: "Value for students", body: "Solid sketchbook for college assignments. Fineliners don't bleed through.", daysAgo: 4 },
  ],
  "brustro-watercolour-pad-a5-300gsm": [
    { by: 2, rating: 5, title: "No buckling", body: "Handles wet washes without buckling and lifting colour works well. Excellent for practice.", daysAgo: 42 },
    { by: 5, rating: 4, title: "Good texture", body: "Nice cold-press texture and colours stay vibrant. Wish the pad had more sheets.", daysAgo: 23 },
    { by: 3, rating: 4, title: "Great for beginners", body: "Thick paper, takes layering well. A bit pricey per sheet but worth it compared to drawing book paper.", daysAgo: 8 },
  ],
  "camlin-artist-watercolour-cakes-18": [
    { by: 0, rating: 5, title: "Classic set", body: "Bright colours that re-wet easily. The lid works as a palette so it's great for school.", daysAgo: 58 },
    { by: "shopper", rating: 5, title: "Great for my son's art class", body: "Vibrant colours and easy to use. The tin is sturdy and the included brush is decent for a beginner.", daysAgo: 3 },
    { by: 4, rating: 4, title: "Some colours chalky", body: "Most shades are rich, though white and yellow are a little chalky. Great value overall.", daysAgo: 27 },
    { by: 1, rating: 5, title: "Blends nicely", body: "Colours blend smoothly on wet paper. Good pigment for the price.", daysAgo: 14 },
    { by: 3, rating: 4, title: "Good starter", body: "Ideal starter watercolour set. Brush sheds a bit but the paints themselves are lovely.", daysAgo: 5 },
  ],
  "tombow-dual-brush-pens-pastel-10": [
    { by: 2, rating: 5, title: "Dreamy pastels", body: "Soft pastel colours that blend beautifully with water. The brush tip is flexible and springs back.", daysAgo: 70 },
    { by: 4, rating: 5, title: "Best for lettering", body: "Perfect for brush lettering — thick and thin strokes are easy. Ink is smooth and doesn't bleed on good paper.", daysAgo: 45 },
    { by: 0, rating: 4, title: "Pricey but worth it", body: "Expensive set, but the tips are durable and colours are lovely. Light colours are hard to see on white paper.", daysAgo: 25 },
  ],
  "apsara-platinum-extra-dark-pencils-10": [
    { by: "shopper", rating: 5, title: "Really dark and doesn't break", body: "Writing is dark and clear, and the lead hardly breaks while sharpening. My kids use nothing else.", daysAgo: 12 },
    { by: 1, rating: 5, title: "Childhood favourite", body: "Same smooth, dark writing I remember from school. Sharpens easily and is great value.", daysAgo: 39 },
    { by: 3, rating: 4, title: "Good, eraser is basic", body: "Pencils are excellent and dark. The free eraser in the pack is basic though.", daysAgo: 26 },
    { by: 5, rating: 5, title: "Smooth writing", body: "Very smooth, consistent graphite. Works well for exams and geometry diagrams.", daysAgo: 10 },
  ],
  "casio-fx-82ms-scientific-calculator": [
    { by: 0, rating: 5, title: "Board exam approved", body: "Allowed in the board exams and has every function needed for Class 10 and 12. Buttons are clicky and durable.", daysAgo: 51 },
    { by: 4, rating: 5, title: "Lasts for years", body: "My elder brother's is still working after six years. Clear two-line display.", daysAgo: 32 },
    { by: 2, rating: 4, title: "Solid calculator", body: "Reliable and easy to use. The display is not backlit, so it's hard to read in dim light.", daysAgo: 13 },
  ],
  "kokuyo-campus-notebook-b5-dotted": [
    { by: 1, rating: 5, title: "Paper is silky", body: "Silky smooth paper that fountain pens glide on with no feathering. The dots make neat tables easy.", daysAgo: 29 },
    { by: 5, rating: 5, title: "Best notebook", body: "No bleed-through with gel pens, and the binding is strong. The dotted lines help with diagrams.", daysAgo: 17 },
    { by: 3, rating: 4, title: "Great but thin cover", body: "Paper is excellent. The cover is thin and creases easily in a bag.", daysAgo: 7 },
  ],
  "staedtler-triplus-fineliner-10": [
    { by: 2, rating: 5, title: "Journaling essential", body: "Fine, consistent lines and bright colours. Can leave the cap off for ages without drying out.", daysAgo: 36 },
    { by: 4, rating: 4, title: "Comfortable grip", body: "Triangular grip is very comfortable for long notes. Tip got a little soft after heavy use.", daysAgo: 19 },
    { by: 0, rating: 5, title: "Love the stand-up box", body: "Ink doesn't bleed on good paper and the desk box keeps them organised. Vibrant colours.", daysAgo: 6 },
  ],
  "camlin-oil-pastels-50": [
    { by: 3, rating: 5, title: "Blends so well", body: "Buttery texture that blends easily with fingers. Kids love the vibrant colours.", daysAgo: 41 },
    { by: 5, rating: 4, title: "Good range", body: "Fifty colours is plenty for school projects. Some sticks broke in transit, but still usable.", daysAgo: 24 },
    { by: 1, rating: 4, title: "Great value", body: "Smooth, rich colour for the price. A little messy on hands.", daysAgo: 11 },
  ],
  "camlin-poster-colours-10": [
    { by: 2, rating: 4, title: "Opaque and bright", body: "Good coverage for charts. Jars dry out if not closed properly.", daysAgo: 30 },
  ],
  "brustro-round-brush-set-7": [
    { by: 0, rating: 5, title: "Holds a fine point", body: "Soft brushes that keep a sharp point even after many washes.", daysAgo: 22 },
  ],
};

/** Past orders for demo accounts. */
export const SEED_ORDERS = [
  {
    user: "shopper" as const,
    status: "delivered" as const,
    daysAgo: 24,
    labelName: "Aarav Sharma",
    items: [
      { slug: "classmate-notebook-single-line-172", quantity: 10 },
      { slug: "apsara-platinum-extra-dark-pencils-10", quantity: 2 },
      { slug: "tombow-dual-brush-pens-pastel-10", quantity: 1 },
    ],
    address: { line1: "Flat 402, Lotus Residency, 14th Cross", line2: "Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038", phone: "9876543210" },
  },
  {
    user: "shopper" as const,
    status: "shipped" as const,
    daysAgo: 5,
    labelName: null,
    items: [
      { slug: "camlin-artist-watercolour-cakes-18", quantity: 1 },
      { slug: "brustro-round-brush-set-7", quantity: 1 },
      { slug: "brustro-watercolour-pad-a5-300gsm", quantity: 1 },
    ],
    address: { line1: "Flat 402, Lotus Residency, 14th Cross", line2: "Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038", phone: "9876543210" },
  },
  {
    user: "student" as const,
    status: "placed" as const,
    daysAgo: 1,
    labelName: "Riya K.",
    items: [
      { slug: "casio-fx-82ms-scientific-calculator", quantity: 1 },
      { slug: "camlin-scholar-geometry-box", quantity: 1 },
    ],
    address: { line1: "B-17, Green Park Extension", line2: "", city: "New Delhi", state: "Delhi", pincode: "110016", phone: "9811122233" },
  },
];
