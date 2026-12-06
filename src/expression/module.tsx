import { useMemo } from 'react';
import { faC } from '@fortawesome/free-solid-svg-icons';
import type AppState from '../shell/AppState';
import type { CommandDefinition } from '../shell/commands';
import { registerCommands } from '../shell/commands';
import type { AppModule } from '../shell/interfaces';
import useAppState from '../shell/useAppState';
import IconWithToolTip from '../shell/components/IconWithTooltip';
import ResultAction from '../shell/components/ResultActions';
import BitwiseResultView from './components/BitwiseResultView';
import type { Expression } from './expression-interfaces';
import type { OperatorOrder } from './expression';
import { BitwiseOperation, parser } from './expression';
import { formatExpression } from './ExpressionNode';
import { OPERATOR_ORDER_NAMES } from './operatorOrder';

function parseExpression(input: string, operatorOrder: OperatorOrder): Expression {
    const expression = parser.parse(input, { operatorOrder });
    if (expression === null)
        throw new Error(`Can't parse expression: ${input}`);

    return expression;
}

/**
 * Re-renders an expression result when the settings it depends on change.
 * The expression is parsed again when the operator order changes, which also drops any bit edits.
 */
function ExpressionResult({ input, appState }: { input: string, appState: AppState }) {
    const emphasizeBytes = useAppState(appState, s => s.emphasizeBytes);
    const annotateTypes = useAppState(appState, s => s.annotateTypes);
    const dimExtraBits = useAppState(appState, s => s.dimExtraBits);
    const operatorOrder = useAppState(appState, s => s.operatorOrder);

    const expression = useMemo(() => parseExpression(input, operatorOrder), [input, operatorOrder]);
    const grouping = useMemo(() => describeGrouping(input, expression), [input, expression]);

    return <>
        {grouping === null ? null :
            <ResultAction>
                <IconWithToolTip icon={faC} crossedOut={operatorOrder !== 'c'} size="xs" className="hashLink operator-order-info" testName="operator-order-info">
                    <div className='accent1 tooltip-header'>Applied {OPERATOR_ORDER_NAMES[operatorOrder]}</div>
                    <p>The operators were grouped as <code className="grouping">{grouping}</code>.</p>
                    <p>{operatorOrder === 'c'
                        ? <>To apply them strictly left to right, turn off <b>C Operator Precedence</b> in <b>Settings</b>.</>
                        : <>To apply them by C precedence, turn on <b>C Operator Precedence</b> in <b>Settings</b>.</>}</p>
                </IconWithToolTip>
            </ResultAction>}
        <BitwiseResultView key={operatorOrder} expression={expression} emphasizeBytes={emphasizeBytes} annotateTypes={annotateTypes} dimExtraBits={dimExtraBits} />
    </>;
}

/** The expression with brackets showing how its operators were grouped, or null when the operator order makes no difference to it. */
function describeGrouping(input: string, expression: Expression): string | null {
    if (!(expression instanceof BitwiseOperation))
        return null;

    const leftToRight = parser.parse(input, { operatorOrder: 'left-to-right' });
    const c = parser.parse(input, { operatorOrder: 'c' });

    if (!(leftToRight instanceof BitwiseOperation) || !(c instanceof BitwiseOperation))
        return null;

    if (formatExpression(leftToRight.root) === formatExpression(c.root))
        return null;

    return formatExpression(expression.root);
}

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
