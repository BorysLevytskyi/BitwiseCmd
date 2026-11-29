import { useSyncExternalStore } from 'react';
import type AppState from './AppState';

/**
 * Reads a value from `AppState` and re-renders the component when that value changes.
 *
 * The selector must return a primitive or a reference that only changes when the data does
 * (e.g. `s => s.commandResults`, which `AppState` replaces rather than mutates). Returning a
 * new object or array on every call would re-render on every change.
 */
export default function useAppState<T>(appState: AppState, selector: (state: AppState) => T): T {
    return useSyncExternalStore(appState.subscribe, () => selector(appState));
}
