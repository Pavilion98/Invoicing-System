import type { GalleryEntry } from "@/prototype/manifest";
import type { ScenarioName } from "@/prototype/types";

export type ScreenViewProps = {
  entry: GalleryEntry;
  code: string;
  emptyVariant: "never" | "filtered";
  scenario: ScenarioName;
  rtl: boolean;
};
