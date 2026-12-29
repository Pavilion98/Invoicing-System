import fs from "node:fs";

const t = fs.readFileSync("docs/frontend-planning-step-2.md", "utf8");
const lines = t.split(/\r?\n/);
const slugState = {
  "Loading (initial)": "loading-initial",
  "Loading (refetch)": "loading-refetch",
  "Empty (never had data)": "empty-never",
  "Empty (filtered to zero)": "empty-filtered",
  "Error (network)": "error-network",
  "Error (4xx), one per code": "error-4xx",
  "Error (5xx)": "error-5xx",
  Partial: "partial",
  Success: "success",
  "Permission variant": "permission",
  "Stale / conflict": "stale",
  "Unsaved changes": "unsaved",
  "Destructive confirm": "destructive",
  Slow: "slow",
  Offline: "offline",
  Loading: "loading",
  Empty: "empty",
  Error: "error",
};
const screenSlugs = {
  1: "01-app-entry",
  2: "02-sign-in",
  3: "03-sign-up",
  4: "04-forgot-password",
  5: "05-reset-password",
  6: "06-sign-out",
  7: "07-clients",
  8: "08-create-client",
  9: "09-client-detail",
  10: "10-client-invoices",
  11: "11-invoices",
  12: "12-create-invoice",
  13: "13-invoice-detail",
  14: "14-edit-draft",
  15: "15-line-item",
  16: "16-send",
  17: "17-resend",
  18: "18-void",
  19: "19-payments",
  20: "20-reverse",
  21: "21-activity",
  22: "22-pdf",
  23: "23-settings",
  24: "24-alerts",
  25: "25-alert-detail",
  33: "33-not-found",
  34: "34-unauthorized",
  35: "35-global-error",
};

let section = null;
let screenNum = null;
let screenName = null;
const entries = [];

for (const line of lines) {
  if (line.startsWith("### A.1")) section = "primary";
  else if (line.startsWith("### A.2")) section = "secondary";
  else if (line.startsWith("### A.3")) section = "static";
  else if (line.startsWith("### A.4")) section = "done";
  const sm = line.match(/^#### Screen: (\d+)\. (.+)$/);
  if (sm) {
    screenNum = Number(sm[1]);
    screenName = `${sm[1]}. ${sm[2]}`;
  }
  if (
    (section === "primary" || section === "secondary") &&
    line.startsWith("| ") &&
    !line.startsWith("| State") &&
    !line.startsWith("| ---")
  ) {
    const cells = line
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cells.length >= 2) {
      const stateName = cells[0];
      const decision = cells[1];
      if (/^n\/a/i.test(decision)) continue;
      if (screenNum >= 26 && screenNum <= 32) continue;
      const stateSlug = slugState[stateName];
      if (!stateSlug) throw new Error(`unknown state ${stateName}`);
      const screenSlug = screenSlugs[screenNum];
      entries.push({
        screenNumber: screenNum,
        screenName,
        screenSlug,
        stateName,
        stateSlug,
        decision,
        category: section,
        href: `/prototype/gallery/${screenSlug}/${stateSlug}`,
      });
    }
  }
  if (
    section === "static" &&
    line.startsWith("| ") &&
    !line.startsWith("| Screen") &&
    !line.startsWith("| ---")
  ) {
    const cells = line
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cells.length >= 2 && /^[0-9]/.test(cells[0])) {
      const m = cells[0].match(/^(\d+)\. (.+)$/);
      const num = Number(m[1]);
      entries.push({
        screenNumber: num,
        screenName: cells[0],
        screenSlug: screenSlugs[num],
        stateName: "Success",
        stateSlug: "success",
        decision: cells[1],
        category: "static",
        href: `/prototype/gallery/${screenSlugs[num]}/success`,
      });
    }
  }
}

if (entries.length !== 136) {
  throw new Error(`count ${entries.length}`);
}

const fourXx = {
  1: ["400", "401"],
  2: ["400", "401", "422", "429"],
  7: ["400", "401"],
  12: ["400", "401", "404", "409", "422"],
  13: ["400", "401", "404", "409", "422"],
  15: ["400", "401", "404", "409", "422"],
  16: ["400", "401", "404", "409", "422"],
};
const dualEmpty = new Set([11, 24]);
const out = [];
out.push('export type GalleryCategory = "primary" | "secondary" | "static";');
out.push("");
out.push("export type GalleryEntry = {");
out.push("  screenNumber: number;");
out.push("  screenName: string;");
out.push("  screenSlug: string;");
out.push("  stateName: string;");
out.push("  stateSlug: string;");
out.push("  decision: string;");
out.push("  category: GalleryCategory;");
out.push("  href: string;");
out.push("  fourXxCodes?: string[];");
out.push("  dualEmpty?: boolean;");
out.push("};");
out.push("");
out.push("export const GALLERY_MANIFEST: GalleryEntry[] = [");
for (const e of entries) {
  out.push("  {");
  out.push(`    screenNumber: ${e.screenNumber},`);
  out.push(`    screenName: ${JSON.stringify(e.screenName)},`);
  out.push(`    screenSlug: ${JSON.stringify(e.screenSlug)},`);
  out.push(`    stateName: ${JSON.stringify(e.stateName)},`);
  out.push(`    stateSlug: ${JSON.stringify(e.stateSlug)},`);
  out.push(`    decision: ${JSON.stringify(e.decision)},`);
  out.push(`    category: ${JSON.stringify(e.category)},`);
  out.push(`    href: ${JSON.stringify(e.href)},`);
  if (e.stateSlug === "error-4xx" && fourXx[e.screenNumber]) {
    out.push(`    fourXxCodes: ${JSON.stringify(fourXx[e.screenNumber])},`);
  }
  if (e.stateSlug === "empty" && dualEmpty.has(e.screenNumber)) {
    out.push("    dualEmpty: true,");
  }
  out.push("  },");
}
out.push("];");
out.push("");
out.push("export const GALLERY_ROUTE_COUNT = GALLERY_MANIFEST.length;");
out.push("");
out.push("export function galleryKey(screenSlug: string, stateSlug: string): string {");
out.push('  return `${screenSlug}/${stateSlug}`;');
out.push("}");
out.push("");
out.push(
  "const INDEX = new Map(GALLERY_MANIFEST.map((entry) => [galleryKey(entry.screenSlug, entry.stateSlug), entry]));",
);
out.push("");
out.push(
  "export function getGalleryEntry(screenSlug: string, stateSlug: string): GalleryEntry | undefined {",
);
out.push("  return INDEX.get(galleryKey(screenSlug, stateSlug));");
out.push("}");
out.push("");
out.push("export function listGalleryHrefs(): string[] {");
out.push("  return GALLERY_MANIFEST.map((entry) => entry.href);");
out.push("}");
out.push("");

fs.mkdirSync("src/prototype", { recursive: true });
fs.writeFileSync("src/prototype/manifest.ts", out.join("\n"));
console.log(`wrote ${entries.length}`);
