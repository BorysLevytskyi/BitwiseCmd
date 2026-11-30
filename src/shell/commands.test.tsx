import type { PersistedAppData } from './AppState';
import AppState from './AppState';
import { CmdShell } from './cmd';
import type { CommandDefinition } from './commands';
import { findCommand, registerCommands } from './commands';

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

describe('commands', () => {
    const commands: CommandDefinition[] = [
        { match: 'hello', run: () => <span>hi</span> },
        { match: s => s.startsWith('echo '), run: c => <span>{c.input.substring(5)}</span> },
        { match: 'noop', run: () => {} },
    ];

    it('findCommand() matches exact names and predicates', () => {
        expect(findCommand(commands, 'hello')).toBe(commands[0]);
        expect(findCommand(commands, 'echo x')).toBe(commands[1]);
        expect(findCommand(commands, 'hello2')).toBeUndefined();
    });

    it('registerCommands() adds returned views as results, and nothing for state-only commands', () => {
        const appState = new AppState(persisted, 'stage');
        const cmd = new CmdShell();
        registerCommands(cmd, appState, commands);

        cmd.execute('noop');
        expect(appState.commandResults).toHaveLength(0);

        cmd.execute('echo abc');
        expect(appState.commandResults).toHaveLength(1);
        expect(appState.commandResults[0]?.input).toBe('echo abc');
        expect(appState.commandResults[0]?.view().props.children).toBe('abc');
    });
});
