import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** false during SSR and hydration, true afterwards — for client-only UI. */
export function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
