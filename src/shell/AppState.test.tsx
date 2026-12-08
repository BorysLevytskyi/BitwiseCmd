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
        const state = new AppState(persisted, 'stage');
        const listener = vi.fn<() => void>();

        const unsubscribe = state.subscribe(listener);
        state.toggleDebugMode();
        unsubscribe();
        state.toggleDebugMode();

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('applies operators left to right unless C precedence was chosen', () => {
        expect(new AppState(persisted, 'stage').operatorOrder).toBe('left-to-right');
        expect(new AppState({ ...persisted, operatorOrder: 'nonsense' }, 'stage').operatorOrder).toBe('left-to-right');

        const state = new AppState({ ...persisted, operatorOrder: 'c' }, 'stage');
        expect(state.operatorOrder).toBe('c');

        state.setOperatorOrder('left-to-right');
        expect(state.getPersistData().operatorOrder).toBe('left-to-right');
    });

    it('hides the bit ruler unless it was turned on', () => {
        expect(new AppState(persisted, 'stage').showBitRuler).toBe(false);
        expect(new AppState({ ...persisted, showBitRuler: true }, 'stage').showBitRuler).toBe(true);

        const state = new AppState(persisted, 'stage');
        state.toggleBitRuler();
        expect(state.getPersistData().showBitRuler).toBe(true);

        state.toggleBitRuler(false);
        expect(state.getPersistData().showBitRuler).toBe(false);
    });

    it('shows base 10 on the left unless decimal on the right was turned on', () => {
        expect(new AppState(persisted, 'stage').decimalOnRight).toBe(false);
        expect(new AppState({ ...persisted, decimalOnRight: true }, 'stage').decimalOnRight).toBe(true);

        const state = new AppState(persisted, 'stage');
        state.toggleDecimalOnRight();
        expect(state.getPersistData().decimalOnRight).toBe(true);

        state.toggleDecimalOnRight(true);
        expect(state.getPersistData().decimalOnRight).toBe(true);

        state.toggleDecimalOnRight(false);
        expect(state.getPersistData().decimalOnRight).toBe(false);
    });

    it('getSnapshot() changes on every change', () => {
        const state = new AppState(persisted, 'stage');
        const before = state.getSnapshot();

        state.toggleEmphasizeBytes();

        expect(state.getSnapshot()).not.toBe(before);
    });

    it('replaces commandResults instead of mutating it', () => {
        const state = new AppState(persisted, 'stage');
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
        const state = new AppState(persisted, 'stage');
        render(<><Theme appState={state} /><Results appState={state} /></>);

        act(() => state.setUiTheme('light'));
        act(() => state.addCommandResult('1', view));

        expect(screen.getByTestId('theme').textContent).toBe('light');
        expect(screen.getByTestId('count').textContent).toBe('1');
    });

    it('stops listening after unmount', () => {
        const state = new AppState(persisted, 'stage');
        const { unmount } = render(<Theme appState={state} />);

        unmount();

        expect(state.changeHandlers).toHaveLength(0);
    });

    it('maps the legacy iron theme to graphite and unknown themes to dark', () => {
        expect(new AppState({ ...persisted, uiTheme: 'iron' }, 'stage').uiTheme).toBe('graphite');
        expect(new AppState({ ...persisted, uiTheme: 'no-such-theme' }, 'stage').uiTheme).toBe('dark');
        expect(new AppState({ ...persisted, uiTheme: 'midnight' }, 'stage').uiTheme).toBe('midnight');
    });

    it('gives every command result a unique key', () => {
        const state = new AppState(persisted, 'stage');
        for (let i = 0; i < 100; i++)
            state.addCommandResult(String(i), view);

        expect(new Set(state.commandResults.map(r => r.key)).size).toBe(100);
    });
});
