export const VALID_UNIT = /^(no\.?|m|m2|m²|m3|m³|lm|item|sum|pt|set|kg|t)$/i;
export const ITEM_CODE = /^\d{1,2}\.\d+$/;

const SECTION_NAMES = [
  "Preliminaries & General",
  "Sub-Structure (Foundations)",
  "Superstructure (Envelope, Roofs & Doors)",
  "Internal Finishes (Floors, Walls & Ceilings)",
  "Fittings & Joinery",
  "Services (Electrical, Security, Mech & Plumbing)",
  "External Works",
  "Demolition Works",
];

export function parseNum(val) {
  if (typeof val === "number") return Number.isFinite(val) ? val : NaN;
  const cleaned = String(val ?? "")
    .replace(/R/gi, "")
    .replace(/\s+/g, "")
    .replace(/,(?=\d{3}\b)/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}

function extractEmbeddedZar(desc) {
  const prov = desc.match(/provisional\s+sum\s+of\s+R\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (prov) return Number(prov[1].replace(/,/g, ""));
  const pc = desc.match(/P[CV]\s*(?:of\s*)?R?\s*([\d,\s]+(?:\.\d{1,2})?)/i);
  if (!pc) return null;
  const val = Number(pc[1].replace(/[\s,]/g, ""));
  return Number.isFinite(val) && val > 0 ? val : null;
}

export function sectionFromCode(code) {
  const major = Number(String(code).split(".")[0]);
  if (major === 1) return SECTION_NAMES[1];
  if (major >= 2 && major <= 6) return SECTION_NAMES[2];
  if (major >= 7 && major <= 9) return SECTION_NAMES[3];
  if (major === 10) return SECTION_NAMES[4];
  if (major >= 11 && major <= 16) return SECTION_NAMES[5];
  if (major === 17) return SECTION_NAMES[6];
  if (major === 18) return SECTION_NAMES[7];
  return SECTION_NAMES[0];
}

export function rateForBoqItem(description, unit, quotedRate, prices = {}) {
  if (quotedRate !== null && quotedRate > 0) return quotedRate;

  const d = description.toLowerCase();
  const u = String(unit || "").toLowerCase();
  const embedded = extractEmbeddedZar(description);

  if (/provisional\s+sum/i.test(description) && embedded) return embedded;
  if (/deep\s+clean|high\s+pressure\s+wash|mechanical\s+buffing/.test(d)) {
    return /m2|m²/.test(u) ? 65 : 4500;
  }
  if (/profit\s+and\s+attendance/.test(d)) return 4500;
  if (/unforseen|unforeseen/.test(d)) return 3000;
  if (/make\s+safe/.test(d)) return 6500;
  if (/debris|cart\s+away\s+loose/.test(d)) return 8500;

  if (/aluminium\s+window/.test(d)) {
    const sz = d.match(/(\d[\d\s]*)\s*mm\s*x\s*(\d[\d\s]*)\s*mm/);
    const area = sz
      ? (Number(sz[1].replace(/\s/g, "")) / 1000) *
        (Number(sz[2].replace(/\s/g, "")) / 1000)
      : 1.5;
    return +(area * (prices.windowM2ByType?.aluminium ?? 4530) + 950).toFixed(2);
  }
  if (/frameless\s+glass\s+door/.test(d)) return prices.doorUnitByType?.aluminium ?? 12750;
  if (/double\s+door/.test(d)) return 9800;
  if (/sliding\s+door/.test(d)) return 6400;
  if (/raised\s+panel|flush\s+panel|semi-solid/.test(d)) return 4650;
  if (/new\s+timber\s+door\s+frame/.test(d)) return 2450;
  if (/sand\s+down.*door\s+frame|enamel.*door\s+frame/.test(d)) return 145;
  if (/sand\s+down.*door|enamel.*door/.test(d)) return 950;
  if (/solid\s+timber\s+floors|suspended\s+floor|laminate\s+planks/.test(d)) {
    return (embedded || 1500) + 680;
  }
  if (/sand\s+and\s+seal.*timber\s+floor/.test(d)) return 360;
  if (/lift\s+up\s+existing\s+carpet|new\s+carpet/.test(d)) return (embedded || 550) + 340;
  if (/hack\s+up\s+existing\s+floor\s+til/.test(d)) return (embedded || 550) + 460;
  if (/floorcote|epoxy\s+enamel/.test(d)) return 240;
  if (/remove.*skirting|new\s+90mm.*skirting/.test(d)) return 195;
  if (/skirting/.test(d)) return 75;
  if (/hack\s+off.*wall\s+til|new\s+wall\s+til/.test(d)) return (embedded || 450) + 420;
  if (/hack\s+off.*cement\s+plaster/.test(d)) return 310;
  if (/decorative\s+plaster|art\s+deco/.test(d)) return 420;
  if (/1\s+coat\s+cement\s+plaster,\s*1\s+coat\s+rhinolite/.test(d)) return 385;
  if (/1\s+coat\s+cement\s+plaster/.test(d)) return 195;

  // Check new gypsum ceilings & eaves BEFORE general PVA paint rule
  if (/strip\s+out.*ceiling|new\s+suspended.*gypsum/.test(d)) return 580;
  if (/eaves\s+ceiling/.test(d)) return 460;
  if (/factorylite|135mm/.test(d)) return 135;
  if (/shadowline|cove\s+cornice|coved\s+cornice/.test(d)) return 115;
  if (/torch-on\s+waterproofing/.test(d)) return 490;
  if (/facia|fascia/.test(d)) return 260;
  if (/steel\s+balustrade/.test(d)) return 320;
  if (/dado\s+rail/.test(d)) return 185;
  if (/sugar\s+soap|wash\s+down|pva\s+paint/.test(d)) return 145;

  if (/150\s*litre\s+electric\s+geyser/.test(d)) return 16500;
  if (/extractor\s+fan/.test(d)) return 1850;
  if (/stove\s+isolator/.test(d)) return 2100;
  if (/light\s+point\s+wired/.test(d)) return 1150;
  if (/pin\s+plug|plug\s+point/.test(d)) return (embedded || 400) + 950;
  if (/lever\s+light\s+switch/.test(d)) return (embedded || 300) + 650;
  if (/ceiling\s+fan|chandelier|light\s+fitting|downlight|pendant|fluorescent|sconce|spotlight/.test(d)) {
    return (embedded || 450) + 420;
  }
  if (/issue\s+coc/.test(d)) return prices.electricalCoc ?? 3400;
  return embedded || 0;
}
