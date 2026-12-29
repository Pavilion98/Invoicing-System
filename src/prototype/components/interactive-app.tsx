"use client";

import { usePathname } from "next/navigation";
import { GALLERY_MANIFEST } from "@/prototype/manifest";
import { RenderScreen } from "@/prototype/screens/render-screen";

const SUCCESS_BY_PATH: Record<string, { screen: string; state: string }> = {
  "/prototype/app": { screen: "01-app-entry", state: "success" },
  "/prototype/app/sign-in": { screen: "02-sign-in", state: "success" },
  "/prototype/app/clients": { screen: "07-clients", state: "success" },
  "/prototype/app/clients/new": { screen: "08-create-client", state: "success" },
  "/prototype/app/invoices": { screen: "11-invoices", state: "success" },
  "/prototype/app/invoices/new": { screen: "12-create-invoice", state: "success" },
  "/prototype/app/settings/studio": { screen: "23-settings", state: "success" },
  "/prototype/app/operational-alerts": { screen: "24-alerts", state: "success" },
};

export function InteractiveApp() {
  const path = usePathname();
  const target = SUCCESS_BY_PATH[path] ?? SUCCESS_BY_PATH["/prototype/app"];
  const entry = GALLERY_MANIFEST.find(
    (item) => item.screenSlug === target.screen && item.stateSlug === target.state,
  );
  if (!entry) return <p>Interactive prototype entry is missing.</p>;
  return (
    <RenderScreen
      entry={entry}
      code="400"
      emptyVariant="never"
      scenario="happy"
      rtl={false}
    />
  );
}
