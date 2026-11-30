import type AppState from '../shell/AppState';
import type { CommandDefinition } from '../shell/commands';
import { registerCommands } from '../shell/commands';
import type { AppModule } from '../shell/interfaces';
import useAppState from '../shell/useAppState';
import BitwiseResultView from './components/BitwiseResultView';
import type { Expression } from './expression-interfaces';
import {parser} from './expression';

/** Re-renders an expression result when the display settings it depends on change. */
function ExpressionResult({ expression, appState }: { expression: Expression, appState: AppState }) {
    const emphasizeBytes = useAppState(appState, s => s.emphasizeBytes);
    const annotateTypes = useAppState(appState, s => s.annotateTypes);
    const dimExtraBits = useAppState(appState, s => s.dimExtraBits);

    return <BitwiseResultView expression={expression} emphasizeBytes={emphasizeBytes} annotateTypes={annotateTypes} dimExtraBits={dimExtraBits} />;
}

export function expressionCommands(appState: AppState): CommandDefinition[] {
    return [{
        match: input => parser.canParse(input),
        run: c => {
            const expression = parser.parse(c.input);
            if (expression === null)
                throw new Error(`Can't parse expression: ${c.input}`);

            return <ExpressionResult expression={expression} appState={appState} />;
        }
    }];
}

const expressionAppModule: AppModule = {
    setup(appState, cmd) {
        registerCommands(cmd, appState, expressionCommands(appState));
    }
};

export default expressionAppModule;
