import { act, render, screen } from '@testing-library/react';
import type { PersistedAppData } from './AppState';
import AppState from './AppState';
import useAppState from './useAppState';

const persisted: PersistedAppData = {
    emphasizeBytes: false,
    uiTheme: 'dark',
    version: null,
    debugMode: false,
    pageVisitsCount: 0,
    donationClicked: false,
    annotateTypes: false,
    dimExtraBits: false,
    cookieDisclaimerHidden: false,
};

const view = () => <span />;

describe('AppState', () => {
    it('subscribe() notifies listeners until they unsubscribe', () => {
        const state = new AppState(persisted, 'test');
        const listener = vi.fn<() => void>();

        const unsubscribe = state.subscribe(listener);
        state.toggleDebugMode();
        unsubscribe();
        state.toggleDebugMode();

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('getSnapshot() changes on every change', () => {
        const state = new AppState(persisted, 'test');
        const before = state.getSnapshot();

        state.toggleEmphasizeBytes();

        expect(state.getSnapshot()).not.toBe(before);
    });

    it('replaces commandResults instead of mutating it', () => {
        const state = new AppState(persisted, 'test');
        const empty = state.commandResults;

        state.addCommandResult('1', view);
        const one = state.commandResults;
        state.addCommandResult('2', view);
        const two = state.commandResults;
        state.removeResult(0);

        expect(empty).toHaveLength(0);
        expect(one.map(r => r.input)).toEqual(['1']);
        expect(two.map(r => r.input)).toEqual(['2', '1']);
        expect(state.commandResults.map(r => r.input)).toEqual(['1']);
    });
});

describe('useAppState', () => {
    function Theme({ appState }: { appState: AppState }) {
        return <span data-testid="theme">{useAppState(appState, s => s.uiTheme)}</span>;
    }

    function Results({ appState }: { appState: AppState }) {
        return <span data-testid="count">{useAppState(appState, s => s.commandResults).length}</span>;
    }

    it('re-renders when the selected value changes', () => {
        const state = new AppState(persisted, 'test');
        render(<><Theme appState={state} /><Results appState={state} /></>);

        act(() => state.setUiTheme('light'));
        act(() => state.addCommandResult('1', view));

        expect(screen.getByTestId('theme').textContent).toBe('light');
        expect(screen.getByTestId('count').textContent).toBe('1');
    });

    it('stops listening after unmount', () => {
        const state = new AppState(persisted, 'test');
        const { unmount } = render(<Theme appState={state} />);

        unmount();

        expect(state.changeHandlers).toHaveLength(0);
    });
});
