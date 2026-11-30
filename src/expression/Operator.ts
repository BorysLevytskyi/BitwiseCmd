import calc from '../core/calc';
import Operand from './Operand';
import type { ExpressionElement } from './expression-interfaces';

/** The result of a binary operation, with both operands as they were used (after type conversion). */
export type OperationResult = {
    result: Operand;
    left: Operand;
    right: Operand;
};

export default class Operator implements ExpressionElement {
    readonly operand: ExpressionElement;
    readonly operator: string;
    readonly isOperator = true;
    readonly isShiftExpression: boolean;
    readonly isNotExpression: boolean;

    constructor(operand : ExpressionElement, operator : string) {

        this.operand = operand;
        this.operator = operator;
        this.isShiftExpression = this.operator.indexOf('<') >= 0 || this.operator.indexOf('>')>= 0;
        this.isNotExpression = this.operator === '~';
    }

    evaluate(operand?: Operand) : Operand {

        if(this.operator === "~")
            return applyNotOperator(this.operand.getUnderlyingOperand());

        return this.apply(operand).result;
    }

    /** Applies a binary operator to `operand` (the left side) and this operator's operand (the right side). */
    apply(operand?: Operand) : OperationResult {

        if (operand instanceof Operator)
            throw new Error('operand must be scalar value');

        if (operand === undefined || operand === null)
            throw new Error("operand is required");

        return applyOperator(operand, this.operator, this.operand.evaluate());
    }

    getUnderlyingOperand() : Operand {
        return this.operand.getUnderlyingOperand();
    }

    withUnderlyingOperand(operand : Operand) : Operator {
        return new Operator(this.operand.withUnderlyingOperand(operand), this.operator);
    }

    toString(): string {
        return this.operator + this.operand.toString();
    }
}

function applyNotOperator(operand: Operand) : Operand {
    return new Operand(calc.not(operand.value), operand.base);
}

function applyOperator(op1 : Operand, operator: string, op2 : Operand) : OperationResult {

    const isShift = /<|>/.test(operator);

    if(!isShift)
    {
        if(op1.value.maxBitSize === op2.value.maxBitSize && op1.value.signed !== op2.value.signed)
            throw new Error("Operator `" + operator + "` cannot be applied to signed and unsigned operands of the same " + op2.value.maxBitSize + " -bit size");

        [op1, op2] = equalizeSize(op1, op2);
    }

    const result = calc.operation(op1.value, operator, op2.value);
    return { result: new Operand(result, op2.base), left: op1, right: op2 };
}

/** Converts the smaller operand to the type of the larger one. Operands of the same size are returned as they are. */
function equalizeSize(op1: Operand, op2: Operand) : [Operand, Operand] {

    const n1 = op1.value;
    const n2 = op2.value;

    if(n1.maxBitSize === n2.maxBitSize)
        return [op1, op2];

    if(n1.maxBitSize > n2.maxBitSize)
        return [op1, op2.withValue(n2.convertTo(n1)).withLabel("converted")];

    return [op1.withValue(n1.convertTo(n2)).withLabel("converted"), op2];
}
