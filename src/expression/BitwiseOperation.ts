import type Operand from "./Operand";
import type { Expression, ExpressionElement } from "./expression-interfaces";

export default class BitwiseOperation implements Expression {

    readonly expressionString: string;
    readonly children: readonly ExpressionElement[];

    constructor(expressionString: string, children: readonly ExpressionElement[]) {
        this.expressionString = expressionString;
        this.children = children;
    }

    withOperand(childIndex: number, operand: Operand): BitwiseOperation {
        return new BitwiseOperation(this.expressionString, this.children.map((c, i) => i === childIndex ? c.withUnderlyingOperand(operand) : c));
    }
}
