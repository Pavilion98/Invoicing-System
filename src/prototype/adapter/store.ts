import { createScenarioStore } from "@/prototype/fixtures/scenarios";
import type { FixtureStore, ScenarioName } from "@/prototype/types";

export type SimulatedSession = "signed-in" | "signed-out" | "expired";

type AdapterState = {
  scenario: ScenarioName;
  session: SimulatedSession;
  store: FixtureStore;
  offline: boolean;
};

let state: AdapterState = {
  scenario: "happy",
  session: "signed-in",
  store: createScenarioStore("happy"),
  offline: false,
};

export function resetAdapter(scenario: ScenarioName = "happy"): void {
  state = {
    scenario,
    session: "signed-in",
    store: createScenarioStore(scenario),
    offline: false,
  };
}

export function getAdapterState(): AdapterState {
  return state;
}

export function setScenario(scenario: ScenarioName): void {
  state.scenario = scenario;
  state.store = createScenarioStore(scenario);
}

export function setSimulatedSession(session: SimulatedSession): void {
  state.session = session;
  if (session === "signed-in") {
    state.store.session = {
      owner: state.store.owner,
      sessionExpiresAt: "2026-12-15T09:30:00.000Z",
    };
  } else {
    state.store.session = null;
  }
}

export function setOffline(offline: boolean): void {
  state.offline = offline;
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function paginate<T>(items: T[], page: number, pageSize: number): {
  data: T[];
  pagination: { page: number; pageSize: number; total: number };
} {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(100, Math.max(1, pageSize));
  const start = (safePage - 1) * safeSize;
  return {
    data: items.slice(start, start + safeSize),
    pagination: { page: safePage, pageSize: safeSize, total: items.length },
  };
}
