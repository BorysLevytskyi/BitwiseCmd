import { act, render } from '@testing-library/react';
import type { PersistedAppData } from '../shell/AppState';
import AppState from '../shell/AppState';
import type { CommandInput } from '../shell/cmd';
import { findCommand } from '../shell/commands';
import { expressionCommands } from './module';
import { ResultActionsContext } from '../shell/components/ResultActions';

/** Renders `ui` as the content of a result, with an element for the result's header actions inside the returned container. */
function renderInResult(ui: React.JSX.Element) {
    const actions = document.createElement('div');
    const rendered = render(<ResultActionsContext.Provider value={actions}>{ui}</ResultActionsContext.Provider>);
    rendered.container.appendChild(actions);
    return rendered;
}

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

    it('re-evaluates a result when the operator order changes', () => {
        const appState = new AppState(persisted, 'stage');
        const command = findCommand(expressionCommands(appState), '5|2&1');
        const c: CommandInput = { input: '5|2&1', options: { doNotTrack: true } };

        const { container } = renderInResult(command?.run(c) ?? <></>);
        const result = () => [...container.querySelectorAll('.expression-result .label')].at(-1)?.textContent;
        const header = () => container.querySelector('[data-test-name="operator-order-info"] .tooltip-header')?.textContent;
        const grouping = () => container.querySelector('[data-test-name="operator-order-info"] .grouping')?.textContent;

        expect(result()).toBe('1');
        expect(header()).toBe('Applied left to right');
        expect(grouping()).toBe('(5|2)&1');

        act(() => appState.setOperatorOrder('c'));

        expect(result()).toBe('5');
        expect(header()).toBe('Applied C precedence');
        expect(grouping()).toBe('5|(2&1)');
    });

    it('shows no operator order icon when the operator order makes no difference', () => {
        const command = findCommand(commands, '1|2|3');
        const c: CommandInput = { input: '1|2|3', options: { doNotTrack: true } };

        const { container } = renderInResult(command?.run(c) ?? <></>);

        expect(container.querySelector('.expression-result')).not.toBeNull();
        expect(container.querySelector('[data-test-name="operator-order-info"]')).toBeNull();
    });

    it('does not handle text that is not an expression', () => {
        expect(findCommand(commands, 'help')).toBeUndefined();
    });
});
