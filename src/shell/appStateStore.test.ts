import appStateStore from './appStateStore';

describe('appStateStore.getPersistedData', () => {
    afterEach(() => localStorage.clear());

    it('returns defaults when nothing is stored', () => {
        const data = appStateStore.getPersistedData();

        expect(data.uiTheme).toBe('dark');
        expect(data.centeredLayout).toBe(true);
        expect(data.showBitRuler).toBe(false);
        expect(data.decimalOnRight).toBe(false);
    });

    it('fills fields missing from data saved by older versions', () => {
        localStorage.setItem('AppState', JSON.stringify({ uiTheme: 'light', emphasizeBytes: true }));

        const data = appStateStore.getPersistedData();

        expect(data.uiTheme).toBe('light');
        expect(data.emphasizeBytes).toBe(true);
        expect(data.annotateTypes).toBe(false);
        expect(data.cookieDisclaimerHidden).toBe(false);
        expect(data.centeredLayout).toBe(true);
        expect(data.showBitRuler).toBe(false);
        expect(data.decimalOnRight).toBe(false);
    });

    it('returns defaults when stored JSON is invalid', () => {
        localStorage.setItem('AppState', '{not json');
        vi.spyOn(console, 'error').mockImplementation(() => {});

        expect(appStateStore.getPersistedData().uiTheme).toBe('dark');
    });

    it('does not let callers change the defaults', () => {
        appStateStore.getPersistedData().uiTheme = 'midnight';

        expect(appStateStore.getPersistedData().uiTheme).toBe('dark');
    });
});
