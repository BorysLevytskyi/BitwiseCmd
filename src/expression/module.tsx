import type AppState from '../shell/AppState';
import type { CmdShell, CommandInput } from '../shell/cmd';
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

const expressionAppModule = {
    setup: function(appState: AppState, cmd: CmdShell) {

          // Bitwise Expressions
          cmd.command({
            canHandle: (input:string) => parser.canParse(input),
            handle: function(c: CommandInput) {
                const expr = parser.parse(c.input);
                appState.addCommandResult(c.input, () => <ExpressionResult expression={expr!} appState={appState} />);
            }
        });
    }
}

export default expressionAppModule;
