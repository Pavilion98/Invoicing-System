import { Suspense } from "react";
import { InteractiveApp } from "@/prototype/components/interactive-app";

export default function PrototypeInteractiveAppPage() {
  return (
    <Suspense fallback={<p>Loading prototype…</p>}>
      <InteractiveApp />
    </Suspense>
  );
}
