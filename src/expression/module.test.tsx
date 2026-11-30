import { render } from '@testing-library/react';
import type { PersistedAppData } from '../shell/AppState';
import AppState from '../shell/AppState';
import type { CommandInput } from '../shell/cmd';
import { findCommand } from '../shell/commands';
import { expressionCommands } from './module';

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

describe('expression commands', () => {
    const commands = expressionCommands(new AppState(persisted, 'stage'));

    it('shows the result of a bitwise expression', () => {
        const command = findCommand(commands, '5|2');
        const c: CommandInput = { input: '5|2', options: { doNotTrack: true } };

        const { container } = render(command?.run(c) ?? <></>);

        expect(container.querySelector('.expression-result .label')?.textContent).toBe('7');
    });

    it('does not handle text that is not an expression', () => {
        expect(findCommand(commands, 'help')).toBeUndefined();
    });
});
