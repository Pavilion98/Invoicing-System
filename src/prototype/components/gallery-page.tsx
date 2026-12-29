"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GalleryChrome } from "@/prototype/components/gallery-chrome";
import { setScenario } from "@/prototype/adapter/store";
import type { GalleryEntry } from "@/prototype/manifest";
import { RenderScreen } from "@/prototype/screens/render-screen";
import type { ScenarioName } from "@/prototype/types";

export function GalleryPage({ entry }: { entry: GalleryEntry }) {
  const searchParams = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") ?? entry.fourXxCodes?.[0] ?? "400");
  const [emptyVariant, setEmptyVariant] = useState<"never" | "filtered">(
    searchParams.get("empty") === "filtered" ? "filtered" : "never",
  );
  const [rtl, setRtl] = useState(false);
  const [scenario, setScenarioState] = useState<ScenarioName>("happy");

  const view = useMemo(
    () => ({ entry, code, emptyVariant, scenario, rtl }),
    [entry, code, emptyVariant, scenario, rtl],
  );

  return (
    <div dir={rtl ? "rtl" : "ltr"}>
      <GalleryChrome
        entry={entry}
        code={code}
        emptyVariant={emptyVariant}
        rtl={rtl}
        scenario={scenario}
        onCode={setCode}
        onEmptyVariant={setEmptyVariant}
        onRtl={setRtl}
        onScenario={(value) => {
          const next = value as ScenarioName;
          setScenario(next);
          setScenarioState(next);
        }}
      />
      <RenderScreen {...view} />
    </div>
  );
}
