import Link from "next/link";
import { GALLERY_MANIFEST } from "@/prototype/manifest";

export default function PrototypeGalleryIndexPage() {
  const groups = new Map<string, typeof GALLERY_MANIFEST>();
  for (const entry of GALLERY_MANIFEST) {
    const list = groups.get(entry.screenName) ?? [];
    list.push(entry);
    groups.set(entry.screenName, list);
  }

  return (
    <main className="prototype-main">
      <h1>Block 10 state gallery</h1>
      <p>
        {GALLERY_MANIFEST.length} fixture-only destinations. V1.1 screens 26–32 remain deferred.
        n/a states are excluded.
      </p>
      <p>
        <Link href="/prototype/app">Open interactive prototype</Link>
      </p>
      {[...groups.entries()].map(([screenName, entries]) => (
        <section className="prototype-card" key={screenName}>
          <h2>{screenName}</h2>
          <ul>
            {entries.map((entry) => (
              <li key={entry.href}>
                <Link href={entry.href}>{entry.stateName}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="prototype-card">
        <h2>Deferred V1.1 screens</h2>
        <p>26 Financial dashboard, 27 Invoice event history, 28 Client reminder controls, 29 Reminder templates, 30 Retainer list, 31 Create retainer, 32 Retainer detail. These are not V1 gallery routes.</p>
      </section>
    </main>
  );
}
