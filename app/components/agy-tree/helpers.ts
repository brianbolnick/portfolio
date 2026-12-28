import type { ArtifactHotspot, FamilyDataset, Person, ResolvedArtifact } from "./types";

export interface BranchPalette {
  key: string;
  shortLabel: string;
  subtitle: string;
  fill: string;
  fillSoft: string;
  fillHover: string;
  accent: string;
  ink: string;
}

export const BRANCH_PALETTES: Record<string, BranchPalette> = {
  bolnick: {
    key: "bolnick",
    shortLabel: "Bolnick & Gross",
    subtitle: "Lithuania, Hungary & Brooklyn",
    fill: "#DDD2C0",
    fillSoft: "#E8E0D2",
    fillHover: "#CFC0A8",
    accent: "#8A6D46",
    ink: "#2B241B",
  },
  stone: {
    key: "stone",
    shortLabel: "Stone & Herman",
    subtitle: "Poland & Brooklyn",
    fill: "#CFE0CA",
    fillSoft: "#DFEBD9",
    fillHover: "#BCD3B5",
    accent: "#4B6F48",
    ink: "#1E2B1D",
  },
  pfriender: {
    key: "pfriender",
    shortLabel: "Pfriender & Holler",
    subtitle: "Swabia, Baden, Switzerland & Queens",
    fill: "#CAD8E2",
    fillSoft: "#DCE6ED",
    fillHover: "#B5C8D6",
    accent: "#46657A",
    ink: "#1B262E",
  },
  "larosa-pileri": {
    key: "larosa-pileri",
    shortLabel: "La Rosa & Pileri",
    subtitle: "Sicily, Ravenna & Queens",
    fill: "#E3CBC7",
    fillSoft: "#EFE0DD",
    fillHover: "#D6B5B0",
    accent: "#87534C",
    ink: "#2E1E1C",
  },
};

export function getBranchPalette(personOrBranch: Person | string): BranchPalette {
  if (typeof personOrBranch === "string") {
    return BRANCH_PALETTES[personOrBranch] ?? BRANCH_PALETTES.bolnick;
  }
  // Gen 2: Lawrence (ahn 2) -> warm taupe blend, Joanne (ahn 3) -> soft blue-slate blend
  if (personOrBranch.ahnentafel === 2) {
    return BRANCH_PALETTES.bolnick;
  }
  if (personOrBranch.ahnentafel === 3) {
    return BRANCH_PALETTES.pfriender;
  }
  return BRANCH_PALETTES[personOrBranch.branch] ?? BRANCH_PALETTES.bolnick;
}

export function extractYear(s?: string | null): number | null {
  if (!s) return null;
  const m = s.match(/\b(1[5-9]\d{2}|20\d{2})\b/);
  return m ? parseInt(m[1], 10) : null;
}

export function formatLifeSpan(p: Person): string {
  if (p.living) return "";
  const bRaw = p.birth?.date || "";
  const dRaw = p.death?.date || "";
  const bY = extractYear(bRaw);
  const dY = extractYear(dRaw);
  const approxB = /abt|est|c\.|~/i.test(bRaw);
  const approxD = /abt|est|c\.|bef/i.test(dRaw);
  if (bY && dY) {
    return `${approxB ? `c. ${bY}` : bY} – ${approxD ? `c. ${dY}` : dY}`;
  }
  if (bY) {
    return `Born ${approxB ? `c. ${bY}` : bY}`;
  }
  if (dY) {
    return `Died ${approxD ? `c. ${dY}` : dY}`;
  }
  return "";
}

function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function relationshipToRoot(p: Person): string {
  const gen = p.generation;
  const isM = p.sex === "M";
  const isF = p.sex === "F";
  if (p.id === "A-1" || gen === 1) return "Root";
  if (gen === 2) return isM ? "Father" : isF ? "Mother" : "Parent";
  if (gen === 3) {
    const side = p.ahnentafel && p.ahnentafel < 6 ? "Paternal " : "Maternal ";
    return side + (isM ? "grandfather" : isF ? "grandmother" : "grandparent");
  }
  if (gen === 4) return isM ? "Great-grandfather" : isF ? "Great-grandmother" : "Great-grandparent";
  const greats = gen - 3;
  const noun = isM ? "great-grandfather" : isF ? "great-grandmother" : "great-grandparent";
  return `${ordinal(greats)} ${noun}`;
}

export function initialsOf(name: string): string {
  const parts = name
    .replace(/[()"']/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function primaryPortraitOf(p: Person): string | null {
  if (p.living || !p.media) return null;
  const hit = p.media.find((m) => m.type === "portrait" || m.type === "military");
  return hit ? hit.file : null;
}

/** Build ordered chain from A-1 up to target personId */
export function buildLineagePath(targetId: string, data: FamilyDataset): Person[] {
  const target = data.people[targetId];
  if (!target) return [];
  if (target.id === "A-1") return [target];

  const byAhn = new Map<number, Person>();
  for (const p of Object.values(data.people)) {
    if (p.ahnentafel) byAhn.set(p.ahnentafel, p);
  }

  if (target.ahnentafel && target.ahnentafel > 1) {
    const chain: Person[] = [];
    let cur: number | undefined = target.ahnentafel;
    while (cur && cur >= 1) {
      const p = byAhn.get(cur);
      if (p) chain.push(p);
      if (cur === 1) break;
      cur = Math.floor(cur / 2);
    }
    return chain; // [target ... A-1]
  }
  return [target];
}

const HOTSPOTS_BY_BASENAME: Record<string, ArtifactHotspot[]> = {
  "A18-jacob-gross-1941-death-cert.jpg": [
    { label: "Trade: Cloak operator (retired 1931)", x: 35, y: 52, zoom: 3.1 },
    { label: "Parents: Sam Gross & Marie Grossinger", x: 35, y: 71, zoom: 3.3 },
    { label: "Informant signature: Lena Gross, wife", x: 32, y: 83, zoom: 3.4 },
    { label: "55 years in New York City (1886)", x: 38, y: 33, zoom: 3.2 },
    { label: "Burial: Washington Cemetery, May 15, 1941", x: 35, y: 92, zoom: 3.1 },
  ],
  "A6204-jacobus-effinger-dotternhausen-1684-burial.jpg": [
    { label: "Anno 1684 burial heading in Dotternhausen", x: 24, y: 69, zoom: 3.1 },
    { label: "Jacobus Effinger, octogenarius (born c. 1604)", x: 24, y: 80, zoom: 3.5 },
    { label: "'inter multas calamitates' (Thirty Years' War)", x: 25, y: 84, zoom: 3.5 },
  ],
  "A96-wilhelm-pfriender-aixheim-famreg-II-90.jpg": [
    { label: "Wilhelm Pfriender (1821) & Maria Gülden (1824)", x: 30, y: 31, zoom: 3.0 },
    { label: "Child #6: Stephanus Pfriender, 18 Dec 1854", x: 64, y: 39, zoom: 3.4 },
    { label: "Four grandparents named at foot of ledger", x: 30, y: 58, zoom: 3.1 },
  ],
  "A120-A121-gioacchino-larosa-marianna-tamburello-1828-campobello.jpg": [
    { label: "Donna Marianna Tamburello & Maestro Gioachino La Rosa", x: 63, y: 47, zoom: 3.2 },
    { label: "Master mason (muratore) on Strada Maestra", x: 63, y: 54, zoom: 3.2 },
  ],
  "A120-gioacchino-larosa-1855-campobello-death.jpg": [
    { label: "Maestro Gioachino La Rosa, age 62, fabbriciere", x: 71, y: 55, zoom: 3.1 },
    { label: "Born in Castelvetrano, Via Maestra resident", x: 71, y: 60, zoom: 3.2 },
    { label: "Parents: Mastro Gaspare La Rosa & Epifania Certa", x: 71, y: 66, zoom: 3.3 },
  ],
  "A121-marianna-tamborello-1837-campobello-death.jpg": [
    { label: "Donna Marianna Tamborello, age 46 (9 Nov 1837)", x: 28, y: 50, zoom: 3.1 },
    { label: "Parents: Don Antonino Tamborello & Donna Vita Stallone", x: 28, y: 60, zoom: 3.2 },
    { label: "1855 Civil Tribunal marginal name rectification", x: 48, y: 55, zoom: 3.4 },
    { label: "Signature of brother-in-law Salvadore La Rosa", x: 22, y: 90, zoom: 3.3 },
  ],
  "A6-A12-A24-1950-ny-queens-pfriender.jpg": [
    { label: "Three Pfriender generations at 66-48 79th Pl.", x: 33, y: 59, zoom: 3.2 },
    { label: "Commercial artist in advertising (line 26)", x: 75, y: 59, zoom: 3.3 },
  ],
  "A5-A10-A11-1950-ny-brooklyn-stone.jpg": [
    { label: "380 Avenue P, 3rd floor, Midwood, Brooklyn", x: 28, y: 42, zoom: 3.0 },
    { label: "Joseph Stone: Taxicab driver, 60 hours/week", x: 72, y: 42, zoom: 3.2 },
  ],
  "A7-1950-ny-queens-pileri-larosa.jpg": [
    { label: "64-71 82nd Street: La Rosa & Pileri household", x: 32, y: 66, zoom: 3.1 },
    { label: "Peter La Rosa: Musician, musical comedy", x: 74, y: 65, zoom: 3.2 },
  ],
  "A28-giuseppe-pileri-headstone.jpg": [
    { label: "Gaetanina Pileri (29 Mar 1909 – 19 Apr 1927)", x: 49, y: 33, zoom: 2.7 },
    { label: "Giuseppe (1880–1971) & Giuseppina (1885–1982)", x: 49, y: 49, zoom: 2.7 },
    { label: "Section 58, Plot 44, Grave 4", x: 58, y: 86, zoom: 3.2 },
  ],
  "A48-stephen-pfriender-1930-obit.jpg": [
    { label: "Names sons Henry, William, and Joseph Pfriender", x: 46, y: 49, zoom: 2.6 },
    { label: "7124 Juniper Valley Rd., Middle Village", x: 46, y: 58, zoom: 2.8 },
  ],
  "A9-florence-bolnick-1996-obit.jpg": [
    { label: "Florence Bolnick, 91, died Jan 22, 1996", x: 42, y: 47, zoom: 2.6 },
  ],
  "A3128-paulus-bertsche-weigheim-1662-baptism.jpg": [
    { label: "24 Jan 1662: Paulus, son of Joannes Bertsche & Maria Burkhardt", x: 50, y: 50, zoom: 2.8 },
  ],
  "A3102-gallus-effinger-dotternhausen-1669-marriage.jpg": [
    { label: "1669 Dotternhausen marriage of Gallus Effinger", x: 50, y: 50, zoom: 2.8 },
  ],
};

export function collectResolvedArtifacts(data: FamilyDataset): ResolvedArtifact[] {
  const out: ResolvedArtifact[] = [];
  const seen = new Set<string>();
  const sortedPeople = Object.values(data.people).sort((a, b) => (a.ahnentafel ?? 99999) - (b.ahnentafel ?? 99999));

  for (const p of sortedPeople) {
    if (p.living) continue;
    for (const m of p.media || []) {
      if (seen.has(m.file)) continue;
      seen.add(m.file);
      const src = m.source_id ? data.sources[m.source_id] : undefined;
      const base = m.file.split("/").pop() || m.file;
      const yr =
        extractYear(m.caption) ??
        extractYear(src?.title) ??
        extractYear(p.death?.date) ??
        extractYear(p.birth?.date);
      const typePretty =
        m.type === "vital_death"
          ? "Death Certificate"
          : m.type === "parish" || m.file.includes("/parish/")
          ? "Parish Register"
          : m.type === "census" || m.file.includes("/census/")
          ? "Federal Census"
          : m.type === "newspaper"
          ? "Newspaper Obituary"
          : m.type === "headstone"
          ? "Cemetery Monument"
          : m.type === "military"
          ? "Military Photograph"
          : "Family Portrait";

      out.push({
        id: base.replace(/\.[^.]+$/, ""),
        file: m.file,
        title: m.caption.split(" — ")[0].replace(/\s*\([^)]*\)\s*$/, "").trim() || m.caption,
        subtitle: src?.repository || p.name,
        dateLabel: yr ? `${typePretty}, ${yr}` : typePretty,
        year: yr,
        type: typePretty,
        person: p,
        source: src,
        narrative: m.caption,
        transcription: m.transcription || src?.verbatim,
        translation: m.translation,
        hotspots: HOTSPOTS_BY_BASENAME[base] || [],
      });
    }
  }

  return out.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
}
