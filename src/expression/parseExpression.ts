import type { Expression } from './expression-interfaces';
import type { OperatorOrder } from './expression';
import { parser } from './expression';

/** Parses `input` with the given operator order, throwing when it is not an expression. */
export function parseExpression(input: string, operatorOrder: OperatorOrder): Expression {
    const expression = parser.parse(input, { operatorOrder });
    if (expression === null)
        throw new Error(`Can't parse expression: ${input}`);

    return expression;
}
