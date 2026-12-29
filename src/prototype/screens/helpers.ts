import { createScenarioStore } from "@/prototype/fixtures/scenarios";
import { IDS } from "@/prototype/fixtures/ids";
import type { ScenarioName } from "@/prototype/types";

export function storeFor(scenario: ScenarioName) {
  return createScenarioStore(scenario);
}

export function fourXxMessage(code: string, screen: string): string {
  switch (code) {
    case "400":
      return `${screen}: the request or path is malformed. Correct the input and retry.`;
    case "401":
      return `${screen}: the owner session is missing or expired. Sign in again; private data is not shown.`;
    case "404":
      return `${screen}: the requested record is unavailable.`;
    case "409":
      return `${screen}: the action conflicts with the current persisted state.`;
    case "410":
      return `${screen}: the PDF token expired or was already redeemed.`;
    case "413":
      return `${screen}: the logo file is larger than 2 MB.`;
    case "415":
      return `${screen}: the logo must be PNG or JPEG.`;
    case "422":
      return `${screen}: field or business validation failed.`;
    case "429":
      return `${screen}: too many attempts. Wait for Retry-After before submitting again.`;
    default:
      return `${screen}: request failed with ${code}.`;
  }
}

export { IDS };
