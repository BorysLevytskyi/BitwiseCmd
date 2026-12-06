import calc from '../core/calc';
import formatter from '../core/formatter';
import Operand from './Operand';

/**
 * A node of an expression tree. Numbers the user typed are the leaves (`Operand`).
 * Nodes are immutable: an edit builds a new tree.
 */
export type ExpressionNode = Operand | UnaryNode | BinaryNode;

/** The result of a binary operation, with both operands as they were used (after type conversion). */
export type OperationResult = {
    result: Operand;
    left: Operand;
    right: Operand;
};

/** An operator applied to one operand, e.g. `~2`. */
export class UnaryNode {
    readonly operator: string;
    readonly operand: ExpressionNode;

    constructor(operator: string, operand: ExpressionNode) {
        if (operator !== '~')
            throw new Error(`${operator} is not a unary operator`);

        this.operator = operator;
        this.operand = operand;
    }

    evaluate(): Operand {
        return applyNotOperator(this.operand.evaluate());
    }

    toString(): string {
        return this.operator + formatChild(this.operand);
    }
}

/** An operator applied to two operands, e.g. `1|2`. */
export class BinaryNode {
    readonly left: ExpressionNode;
    readonly operator: string;
    readonly right: ExpressionNode;
    readonly isShift: boolean;

    constructor(left: ExpressionNode, operator: string, right: ExpressionNode) {
        this.left = left;
        this.operator = operator;
        this.right = right;
        this.isShift = isShiftOperator(operator);
    }

    evaluate(): Operand {
        return this.apply().result;
    }

    /** Evaluates both sides and applies the operator, returning the operands as they were used. */
    apply(): OperationResult {
        return applyOperator(this.left.evaluate(), this.operator, this.right.evaluate());
    }

    toString(): string {
        return formatChild(this.left) + this.operator + formatChild(this.right);
    }
}

/** The number of operands (leaves) in `node`. */
export function countOperands(node: ExpressionNode): number {
    if (node instanceof Operand)
        return 1;

    if (node instanceof UnaryNode)
        return countOperands(node.operand);

    return countOperands(node.left) + countOperands(node.right);
}

/** The operands (leaves) of `node`, in the order they are written. */
export function operandsOf(node: ExpressionNode): Operand[] {
    if (node instanceof Operand)
        return [node];

    if (node instanceof UnaryNode)
        return operandsOf(node.operand);

    return [...operandsOf(node.left), ...operandsOf(node.right)];
}

/** Returns a copy of `node` with operand number `index` (in the order operands are written) replaced. */
export function replaceOperand(node: ExpressionNode, index: number, operand: Operand): ExpressionNode {

    if (index < 0 || index >= countOperands(node))
        throw new Error(`Operand ${index} does not exist`);

    return replace(node, index);

    function replace(n: ExpressionNode, i: number): ExpressionNode {
        if (n instanceof Operand)
            return operand;

        if (n instanceof UnaryNode)
            return new UnaryNode(n.operator, replace(n.operand, i));

        const leftCount = countOperands(n.left);

        return i < leftCount
            ? new BinaryNode(replace(n.left, i), n.operator, n.right)
            : new BinaryNode(n.left, n.operator, replace(n.right, i - leftCount));
    }
}

/** Formats `node` with its numbers in the base they were typed in, and every operation inside another one in brackets, e.g. `(1|0x2)&3`. */
export function formatExpression(node: ExpressionNode): string {
    if (node instanceof Operand)
        return formatter.numberToString(node.value, node.base);

    if (node instanceof UnaryNode)
        return node.operator + formatNested(node.operand);

    return formatNested(node.left) + node.operator + formatNested(node.right);

    function formatNested(n: ExpressionNode): string {
        return n instanceof BinaryNode ? `(${formatExpression(n)})` : formatExpression(n);
    }
}

export function isShiftOperator(operator: string): boolean {
    return /<|>/.test(operator);
}

export function applyNotOperator(operand: Operand): Operand {
    return new Operand(calc.not(operand.value), operand.base);
}

export function applyOperator(op1: Operand, operator: string, op2: Operand): OperationResult {

    if (!isShiftOperator(operator)) {
        if (op1.value.maxBitSize === op2.value.maxBitSize && op1.value.signed !== op2.value.signed)
            throw new Error("Operator `" + operator + "` cannot be applied to signed and unsigned operands of the same " + op2.value.maxBitSize + " -bit size");

        [op1, op2] = equalizeSize(op1, op2);
    }

    const result = calc.operation(op1.value, operator, op2.value);
    return { result: new Operand(result, op2.base), left: op1, right: op2 };
}

/** Converts the smaller operand to the type of the larger one. Operands of the same size are returned as they are. */
function equalizeSize(op1: Operand, op2: Operand): [Operand, Operand] {

    const n1 = op1.value;
    const n2 = op2.value;

    if (n1.maxBitSize === n2.maxBitSize)
        return [op1, op2];

    if (n1.maxBitSize > n2.maxBitSize)
        return [op1, op2.withValue(n2.convertTo(n1)).withLabel("converted")];

    return [op1.withValue(n1.convertTo(n2)).withLabel("converted"), op2];
}

function formatChild(node: ExpressionNode): string {
    return node instanceof BinaryNode ? `(${node.toString()})` : node.toString();
}
