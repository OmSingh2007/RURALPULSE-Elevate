import { useSyncExternalStore } from "react";
import { getVersion, state, subscribe } from "./store";
import type { WorldState } from "./types";

export function useWorld(): WorldState {
  useSyncExternalStore(subscribe, getVersion, () => 0);
  return state;
}
