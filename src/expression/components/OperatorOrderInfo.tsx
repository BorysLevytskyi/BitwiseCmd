import { useMemo } from 'react';
import { faC } from '@fortawesome/free-solid-svg-icons';
import IconWithToolTip from '../../shell/components/IconWithTooltip';
import ResultAction from '../../shell/components/ResultActions';
import type { Expression } from '../expression-interfaces';
import type { OperatorOrder } from '../expression';
import { BitwiseOperation, parser } from '../expression';
import { formatExpression } from '../ExpressionNode';
import { OPERATOR_ORDER_NAMES } from '../operatorOrder';

type OperatorOrderInfoProps = {
    input: string;
    expression: Expression;
    operatorOrder: OperatorOrder;
};

/**
 * An icon among the result's actions telling how the operators were grouped: "C" for C precedence, a crossed-out "C" for left to right.
 * Shown only when the operator order makes a difference to the expression.
 */
function OperatorOrderInfo({ input, expression, operatorOrder }: OperatorOrderInfoProps) {
    const grouping = useMemo(() => describeGrouping(input, expression), [input, expression]);

    if (grouping === null)
        return null;

    return <ResultAction>
        <IconWithToolTip icon={faC} crossedOut={operatorOrder !== 'c'} size="xs" className="hashLink operator-order-info" testName="operator-order-info">
            <div className='accent1 tooltip-header'>Applied {OPERATOR_ORDER_NAMES[operatorOrder]}</div>
            <p>The operators were grouped as <code className="grouping">{grouping}</code>.</p>
            <p>{operatorOrder === 'c'
                ? <>To apply them strictly left to right, turn off <b>C Operator Precedence</b> in <b>Settings</b>.</>
                : <>To apply them by C precedence, turn on <b>C Operator Precedence</b> in <b>Settings</b>.</>}</p>
        </IconWithToolTip>
    </ResultAction>;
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

export default OperatorOrderInfo;
