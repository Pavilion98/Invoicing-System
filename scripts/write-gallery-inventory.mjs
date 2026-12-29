import fs from "node:fs";

const source = fs.readFileSync("src/prototype/manifest.ts", "utf8");
const entries = [...source.matchAll(/screenName: "([^"]+)",[\s\S]*?stateName: "([^"]+)",[\s\S]*?href: "([^"]+)"/g)];
if (entries.length !== 136) {
  throw new Error(`expected 136 inventory rows, found ${entries.length}`);
}

const lines = [
  "# Block 10 gallery inventory",
  "",
  "Status values: `not started`, `implemented`.",
  "",
  "This inventory is the 136-route checklist.",
  "",
  "| # | Screen | State | Gallery URL | Status |",
  "| --- | --- | --- | --- | --- |",
];

entries.forEach((match, index) => {
  lines.push(`| ${index + 1} | ${match[1]} | ${match[2]} | \`${match[3]}\` | implemented |`);
});

lines.push("");
fs.writeFileSync("docs/block-10-gallery-inventory.md", lines.join("\n"));
console.log(`wrote ${entries.length} inventory rows`);
