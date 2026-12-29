"use client";

import Link from "next/link";
import { GALLERY_MANIFEST, type GalleryEntry } from "@/prototype/manifest";
import { CodeSwitcher } from "@/prototype/components/ui";

export function GalleryChrome({
  entry,
  code,
  emptyVariant,
  rtl,
  scenario,
  onCode,
  onEmptyVariant,
  onRtl,
  onScenario,
}: {
  entry: GalleryEntry;
  code?: string;
  emptyVariant?: "never" | "filtered";
  rtl: boolean;
  scenario: string;
  onCode?: (code: string) => void;
  onEmptyVariant?: (value: "never" | "filtered") => void;
  onRtl: (value: boolean) => void;
  onScenario: (value: string) => void;
}) {
  const index = GALLERY_MANIFEST.findIndex((item) => item.href === entry.href);
  const prev = index > 0 ? GALLERY_MANIFEST[index - 1] : null;
  const next = index < GALLERY_MANIFEST.length - 1 ? GALLERY_MANIFEST[index + 1] : null;

  return (
    <div className="prototype-card">
      <p>
        <Link href="/prototype">Gallery index</Link> · {index + 1} / {GALLERY_MANIFEST.length}
      </p>
      <h1>
        {entry.screenName} — {entry.stateName}
      </h1>
      <p>{entry.decision}</p>
      {entry.fourXxCodes && onCode ? (
        <CodeSwitcher codes={entry.fourXxCodes} value={code ?? entry.fourXxCodes[0]} onChange={onCode} />
      ) : null}
      {entry.dualEmpty && onEmptyVariant ? (
        <div className="prototype-actions">
          <button className="prototype-btn secondary" type="button" onClick={() => onEmptyVariant("never")}>
            Never had data
          </button>
          <button className="prototype-btn secondary" type="button" onClick={() => onEmptyVariant("filtered")}>
            Filtered to zero
          </button>
          <span>Showing: {emptyVariant ?? "never"}</span>
        </div>
      ) : null}
      <div className="prototype-actions">
        <label>
          Fixture scenario{" "}
          <select value={scenario} onChange={(event) => onScenario(event.target.value)}>
            <option value="happy">happy</option>
            <option value="empty">empty</option>
            <option value="single">single</option>
            <option value="large-500">large-500</option>
            <option value="arabic">arabic</option>
            <option value="long-strings">long-strings</option>
            <option value="nulls">nulls</option>
            <option value="orphans">orphans</option>
            <option value="numeric-minmax">numeric-minmax</option>
            <option value="dates-extremes">dates-extremes</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={rtl} onChange={(event) => onRtl(event.target.checked)} /> Arabic / RTL
        </label>
      </div>
      <div className="prototype-actions">
        {prev ? <Link href={prev.href}>Previous state</Link> : null}
        {next ? <Link href={next.href}>Next state</Link> : null}
        <Link href="/prototype/app">Open interactive prototype</Link>
      </div>
    </div>
  );
}
