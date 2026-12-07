import type { ExpressionNode } from './ExpressionNode';
import { BinaryNode } from './ExpressionNode';

/**
 * The order in which the operators of an expression are applied.
 * - `left-to-right`: strictly in the order they are written, e.g. `1|2&3` is `(1|2)&3`.
 * - `c`: by C operator precedence, e.g. `1|2&3` is `1|(2&3)`. Operators of the same precedence are applied left to right.
 */
export type OperatorOrder = 'left-to-right' | 'c';

export const DEFAULT_OPERATOR_ORDER: OperatorOrder = 'left-to-right';

/** How each order is named in the UI. */
export const OPERATOR_ORDER_NAMES: Record<OperatorOrder, string> = {
    'left-to-right': 'left to right',
    'c': 'C precedence'
};

export function isOperatorOrder(value: unknown): value is OperatorOrder {
    return value === 'left-to-right' || value === 'c';
}

/** C precedence of binary operators: a higher number binds tighter. `>>>` is placed with the other shifts, as in Java. */
const C_PRECEDENCE: Record<string, number> = {
    '*': 5, '/': 5, '%': 5,
    '+': 4, '-': 4,
    '<<': 3, '>>': 3, '>>>': 3,
    '&': 2,
    '^': 1,
    '|': 0
};

export function precedenceOf(operator: string): number {
    const p = C_PRECEDENCE[operator];
    if (p === undefined)
        throw new Error(`Unknown operator ${operator}`);
    return p;
}

/** An operator and the operand after it. */
export type OperatorStep = {
    operator: string;
    operand: ExpressionNode;
};

/** Builds the tree of `first` followed by `steps`, applying operators in the given order. */
export function buildTree(first: ExpressionNode, steps: OperatorStep[], order: OperatorOrder): ExpressionNode {

    if (order === 'left-to-right')
        return steps.reduce<ExpressionNode>((left, s) => new BinaryNode(left, s.operator, s.operand), first);

    // Operator-precedence parsing: an operator waits on the stack until one that binds less tightly (or as tightly) arrives.
    const operands: ExpressionNode[] = [first];
    const operators: string[] = [];

    const reduce = () => {
        const right = operands.pop();
        const left = operands.pop();
        const operator = operators.pop();

        if (left === undefined || right === undefined || operator === undefined)
            throw new Error('Malformed expression');

        operands.push(new BinaryNode(left, operator, right));
    };

    for (const { operator, operand } of steps) {
        const p = precedenceOf(operator);

        for (let top = operators.at(-1); top !== undefined && precedenceOf(top) >= p; top = operators.at(-1))
            reduce();

        operators.push(operator);
        operands.push(operand);
    }

    while (operators.length > 0)
        reduce();

    const root = operands[0];
    if (root === undefined)
        throw new Error('Malformed expression');

    return root;
}
