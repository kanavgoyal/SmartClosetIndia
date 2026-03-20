const COLOR_PALETTES: Array<{ pattern: RegExp; colors: [string, string, string] }> = [
  { pattern: /(white|ivory|cream|stone|beige|sand|taupe)/i, colors: ["#f7f2ea", "#e7ded1", "#7a6c58"] },
  { pattern: /(black|charcoal|graphite|ash)/i, colors: ["#1f2937", "#374151", "#e5e7eb"] },
  { pattern: /(navy|blue|indigo|denim|cobalt)/i, colors: ["#1d4ed8", "#60a5fa", "#eff6ff"] },
  { pattern: /(green|olive|sage|mint|emerald|forest)/i, colors: ["#166534", "#6ee7b7", "#ecfdf5"] },
  { pattern: /(red|burgundy|maroon|wine|ruby|berry)/i, colors: ["#991b1b", "#f87171", "#fef2f2"] },
  { pattern: /(pink|fuchsia|rose|blush|coral|peach)/i, colors: ["#db2777", "#f9a8d4", "#fdf2f8"] },
  { pattern: /(yellow|gold|mustard|lemon|saffron)/i, colors: ["#ca8a04", "#fde047", "#fefce8"] },
  { pattern: /(brown|tan|camel|chestnut|mocha|cocoa)/i, colors: ["#92400e", "#fdba74", "#fff7ed"] },
  { pattern: /(grey|gray|silver|steel|slate)/i, colors: ["#475569", "#cbd5e1", "#f8fafc"] },
];

function formatCategory(category?: string | null) {
  if (!category) {
    return "Wardrobe item";
  }

  return category
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function escapeSvg(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function hashValue(value: string) {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
}

function getPalette(color?: string | null, seed = "") {
  if (color) {
    const matched = COLOR_PALETTES.find((palette) => palette.pattern.test(color));
    if (matched) {
      return matched.colors;
    }
  }

  return COLOR_PALETTES[hashValue(seed) % COLOR_PALETTES.length].colors;
}

export function createWardrobeFallbackImageDataUrl({
  name,
  category,
  color,
}: {
  name: string;
  category?: string | null;
  color?: string | null;
}) {
  const palette = getPalette(color, `${name}-${category ?? ""}`);
  const title = escapeSvg(name);
  const subtitle = escapeSvg(formatCategory(category));
  const accent = escapeSvg(color || "Curated visual");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" role="img" aria-label="${title}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${palette[0]}"/>
          <stop offset="100%" stop-color="${palette[1]}"/>
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.55)"/>
          <stop offset="100%" stop-color="rgba(255,255,255,0.08)"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="1600" rx="72" fill="url(#bg)"/>
      <circle cx="980" cy="220" r="220" fill="rgba(255,255,255,0.18)"/>
      <circle cx="180" cy="1280" r="260" fill="rgba(255,255,255,0.12)"/>
      <rect x="88" y="88" width="1024" height="1424" rx="48" fill="url(#glass)" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>
      <path d="M600 370c52 0 96 31 116 77l35 82c18 42 54 77 98 95l39 16v453c0 42-34 76-76 76H388c-42 0-76-34-76-76V640l39-16c44-18 80-53 98-95l35-82c20-46 64-77 116-77Z" fill="${palette[2]}" fill-opacity="0.92"/>
      <path d="M520 360c0-44 36-80 80-80s80 36 80 80" fill="none" stroke="rgba(255,255,255,0.82)" stroke-width="30" stroke-linecap="round"/>
      <path d="M450 520c46 18 94 27 150 27s104-9 150-27" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="18" stroke-linecap="round"/>
      <text x="120" y="1310" font-family="Arial, sans-serif" font-size="54" font-weight="700" fill="#ffffff">${subtitle}</text>
      <text x="120" y="1380" font-family="Arial, sans-serif" font-size="76" font-weight="800" fill="#ffffff">${title}</text>
      <text x="120" y="1450" font-family="Arial, sans-serif" font-size="34" fill="rgba(255,255,255,0.86)">${accent}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
