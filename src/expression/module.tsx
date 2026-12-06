import type AppState from '../shell/AppState';
import type { CommandDefinition } from '../shell/commands';
import { registerCommands } from '../shell/commands';
import type { AppModule } from '../shell/interfaces';
import ExpressionResult from './components/ExpressionResult';
import { parser } from './expression';
import { parseExpression } from './parseExpression';

export function expressionCommands(appState: AppState): CommandDefinition[] {
    return [{
        match: input => parser.canParse(input),
        run: c => {
            // Parse now, so an invalid expression is reported as an error.
            parseExpression(c.input, appState.operatorOrder);
            return <ExpressionResult input={c.input} appState={appState} />;
        }
    }];
}

const expressionAppModule: AppModule = {
    setup(appState, cmd) {
        registerCommands(cmd, appState, expressionCommands(appState));
    }
};

export default expressionAppModule;
