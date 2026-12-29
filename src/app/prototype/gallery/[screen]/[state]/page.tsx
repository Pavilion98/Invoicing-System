import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GalleryPage } from "@/prototype/components/gallery-page";
import { GALLERY_MANIFEST, getGalleryEntry } from "@/prototype/manifest";

export function generateStaticParams() {
  return GALLERY_MANIFEST.map((entry) => ({
    screen: entry.screenSlug,
    state: entry.stateSlug,
  }));
}

export default async function PrototypeGalleryStatePage({
  params,
}: {
  params: Promise<{ screen: string; state: string }>;
}) {
  const { screen, state } = await params;
  const entry = getGalleryEntry(screen, state);
  if (!entry) notFound();

  return (
    <Suspense fallback={<p>Loading gallery state…</p>}>
      <GalleryPage entry={entry} />
    </Suspense>
  );
}
