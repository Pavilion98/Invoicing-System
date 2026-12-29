import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GALLERY_MANIFEST, GALLERY_ROUTE_COUNT, getGalleryEntry } from "@/prototype/manifest";

describe("gallery manifest", () => {
  it("contains exactly 136 destinations", () => {
    expect(GALLERY_ROUTE_COUNT).toBe(136);
    expect(GALLERY_MANIFEST).toHaveLength(136);
    expect(new Set(GALLERY_MANIFEST.map((entry) => entry.href)).size).toBe(136);
  });

  it("counts 71 primary, 62 secondary, and 3 static routes", () => {
    expect(GALLERY_MANIFEST.filter((entry) => entry.category === "primary")).toHaveLength(71);
    expect(GALLERY_MANIFEST.filter((entry) => entry.category === "secondary")).toHaveLength(62);
    expect(GALLERY_MANIFEST.filter((entry) => entry.category === "static")).toHaveLength(3);
  });

  it("excludes n/a and V1.1 screens", () => {
    expect(GALLERY_MANIFEST.some((entry) => entry.screenNumber >= 26 && entry.screenNumber <= 32)).toBe(false);
    expect(getGalleryEntry("01-app-entry", "permission")).toBeUndefined();
    expect(getGalleryEntry("26-dashboard", "success")).toBeUndefined();
    expect(getGalleryEntry("01-app-entry", "not-a-state")).toBeUndefined();
  });

  it("matches Step 2 applicable decisions", () => {
    const step2 = readFileSync("docs/frontend-planning-step-2.md", "utf8");
    for (const entry of GALLERY_MANIFEST) {
      expect(step2).toContain(entry.decision);
    }
  });
});
