import { sendAnalyticsEvent } from './analytics';
import type AppState from './AppState';
import { UI_THEMES } from './AppState';
import type { CmdShell } from './cmd';
import type { CommandDefinition } from './commands';
import { registerCommands } from './commands';
import type { AppModule } from './interfaces';
import AboutResultView from './components/AboutResultView';
import DonateResultView from './components/DonateResultView';
import ErrorResultView from './components/ErrorResultView';
import HelpResultView from './components/HelpResultView';
import TextResultView from './components/TextResultView';
import WhatsnewResultView from './components/WhatsNewResultView';
import {STARTUP_COMMAND_KEY} from './startup';
import { INT32_MAX_VALUE, INT64_MAX_VALUE } from '../core/const';

export function shellCommands(appState: AppState, cmd: CmdShell): CommandDefinition[] {
    const commands: CommandDefinition[] = [
        { match: "help", run: () => <HelpResultView /> },
        { match: "clear", run: () => appState.clearCommandResults() },
        { match: "em", run: () => appState.toggleEmphasizeBytes() },
        ...UI_THEMES.map((theme): CommandDefinition => ({ match: theme, run: () => appState.setUiTheme(theme) })),
        { match: "iron", run: () => appState.setUiTheme('graphite') }, // legacy alias
        { match: "settings", run: () => appState.toggleShowSettings() },
        {
            match: "bladerunner-easter",
            run: () => {
                document.querySelector('.app-root')?.scrollTo(0, 0);
                cmd.execute("bladerunner");
                return <TextResultView text="You've discovered the hidden Blade Runner theme. Next time, to activate this theme, use the command 'bladerunner'." />;
            }
        },
        { match: "about", run: () => <AboutResultView /> },
        { match: "whatsnew", run: () => <WhatsnewResultView /> },
        { match: "guid", run: () => <TextResultView text={crypto.randomUUID()} /> },
        { match: "-notrack", run: () => {} },
        {
            match: "-debug",
            run: () => {
                appState.toggleDebugMode();
                return <TextResultView text={`Debug Mode: ${appState.debugMode}`} />;
            }
        },
        { match: '-annotate:on', run: () => appState.toggleAnnotateTypes(true) },
        { match: '-annotate:off', run: () => appState.toggleAnnotateTypes(false) },
        { match: '-em:off', run: () => appState.toggleEmphasizeBytes(false) },
        { match: '-em:on', run: () => appState.toggleEmphasizeBytes(true) },
        { match: '-ruler:on', run: () => appState.toggleBitRuler(true) },
        { match: '-ruler:off', run: () => appState.toggleBitRuler(false) },
        { match: '-decright:on', run: () => appState.toggleDecimalOnRight(true) },
        { match: '-decright:off', run: () => appState.toggleDecimalOnRight(false) },
        { match: '-precedence:on', run: () => appState.setOperatorOrder('c') },
        { match: '-precedence:off', run: () => appState.setOperatorOrder('left-to-right') },
        { match: "-max", run: () => <TextResultView text={`Int32 ${INT32_MAX_VALUE}\nInt64 ${INT64_MAX_VALUE}`} /> },
        {
            match: "donate",
            run: () => {
                const eventAction = appState.onDonationClicked() ? "DonateButtonClicked" : "DonateButtonClickedAgain";
                sendAnalyticsEvent({ eventCategory: "Donation", eventAction });
                return <DonateResultView />;
            }
        },
        { match: "track", run: () => sendAnalyticsEvent({ eventCategory: 'General', eventAction: 'AnalyticsTest' }) },
    ];

    // Sets the startup command; for development only.
    if (appState.env !== 'prod')
        commands.push(defaultCommand);

    return commands;
}

const defaultCommand: CommandDefinition = {
    match: s => s.startsWith('default'),
    run: c => {
        const command = c.input.substring('default'.length).trim();
        let text: string;

        if (command.length === 0) {
            text = "Default comand: " + localStorage.getItem(STARTUP_COMMAND_KEY);
        }
        else if (command === 'clear') {
            localStorage.removeItem(STARTUP_COMMAND_KEY);
            text = "Default startup command cleared";
        }
        else {
            localStorage.setItem(STARTUP_COMMAND_KEY, command);
            text = `Default startup command saved: ${command}`;
        }

        return <TextResultView text={text} />;
    }
};

const shellModule: AppModule = {
    setup(appState, cmd) {
        cmd.debugMode = appState.debugMode;
        appState.onChange(() => cmd.debugMode = appState.debugMode);

        registerCommands(cmd, appState, shellCommands(appState, cmd));

        cmd.onError((input: string, err: Error) => appState.addCommandResult(input, () => <ErrorResultView errorMessage={err.toString()} />));

        appState.onChange((state, attribute) => {
            if (attribute === 'uiTheme')
                sendAnalyticsEvent({ eventCategory: "UI", eventAction: `set_theme_${state.uiTheme}` });
        });
    }
};

export default shellModule;
