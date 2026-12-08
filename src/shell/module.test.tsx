import { render, screen } from '@testing-library/react';
import type { PersistedAppData } from './AppState';
import AppState from './AppState';
import { CmdShell } from './cmd';
import type { CommandInput } from './cmd';
import { findCommand } from './commands';
import { shellCommands } from './module';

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

function setup(env: 'prod' | 'stage' = 'stage') {
    const appState = new AppState(persisted, env);
    const commands = shellCommands(appState, new CmdShell());

    const run = (input: string) => {
        const command = findCommand(commands, input);
        if (command === undefined)
            throw new Error(`No command for '${input}'`);

        const c: CommandInput = { input, options: { doNotTrack: true } };
        return command.run(c);
    };

    return { appState, commands, run };
}

describe('shell commands', () => {
    it('switches themes, including the legacy iron alias', () => {
        const { appState, run } = setup();

        expect(run('light')).toBeUndefined();
        expect(appState.uiTheme).toBe('light');

        run('iron');
        expect(appState.uiTheme).toBe('graphite');

        for (const theme of ['oceanic', 'spectrum', 'pastel']) {
            run(theme);
            expect(appState.uiTheme).toBe(theme);
        }
    });

    it('toggles settings', () => {
        const { appState, run } = setup();

        run('-annotate:on');
        run('-em:on');
        expect(appState.annotateTypes).toBe(true);
        expect(appState.emphasizeBytes).toBe(true);

        run('-annotate:off');
        expect(appState.annotateTypes).toBe(false);
    });

    it('-ruler:on and -ruler:off show and hide the bit ruler', () => {
        const { appState, run } = setup();
        expect(appState.showBitRuler).toBe(false);

        expect(run('-ruler:on')).toBeUndefined();
        expect(appState.showBitRuler).toBe(true);

        run('-ruler:off');
        expect(appState.showBitRuler).toBe(false);
    });

    it('-decright:on and -decright:off turn decimal on the right on and off', () => {
        const { appState, run } = setup();
        expect(appState.decimalOnRight).toBe(false);

        expect(run('-decright:on')).toBeUndefined();
        expect(appState.decimalOnRight).toBe(true);

        run('-decright:off');
        expect(appState.decimalOnRight).toBe(false);
    });

    it('-precedence:on and -precedence:off choose the operator order', () => {
        const { appState, run } = setup();
        expect(appState.operatorOrder).toBe('left-to-right');

        expect(run('-precedence:on')).toBeUndefined();
        expect(appState.operatorOrder).toBe('c');

        run('-precedence:off');
        expect(appState.operatorOrder).toBe('left-to-right');
    });

    it('-debug toggles debug mode and reports it', () => {
        const { appState, run } = setup();

        render(run('-debug') ?? <></>);

        expect(appState.debugMode).toBe(true);
        expect(screen.getByText('Debug Mode: true')).toBeTruthy();
    });

    it('guid shows a new v4 GUID', () => {
        const { run } = setup();

        const { container } = render(run('guid') ?? <></>);

        expect(container.textContent).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    it('registers the default command only outside production', () => {
        expect(findCommand(setup('stage').commands, 'default 1|2')).toBeDefined();
        expect(findCommand(setup('prod').commands, 'default 1|2')).toBeUndefined();
    });

    it('default saves and clears the startup command', () => {
        const { run } = setup();

        run('default 1|2');
        expect(localStorage.getItem('StartupCommand')).toBe('1|2');

        run('default clear');
        expect(localStorage.getItem('StartupCommand')).toBeNull();
    });
});
