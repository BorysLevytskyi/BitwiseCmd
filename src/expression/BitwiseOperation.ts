import type Operand from "./Operand";
import type { Expression } from "./expression-interfaces";
import type { ExpressionNode } from "./ExpressionNode";
import { operandsOf, replaceOperand } from "./ExpressionNode";

/** An expression with operators, held as a tree. */
export default class BitwiseOperation implements Expression {

    readonly expressionString: string;
    readonly root: ExpressionNode;

    constructor(expressionString: string, root: ExpressionNode) {
        this.expressionString = expressionString;
        this.root = root;
    }

    /** The numbers the user typed, in the order they are written. */
    get operands(): Operand[] {
        return operandsOf(this.root);
    }

    evaluate(): Operand {
        return this.root.evaluate();
    }

    withOperand(operandIndex: number, operand: Operand): BitwiseOperation {
        return new BitwiseOperation(this.expressionString, replaceOperand(this.root, operandIndex, operand));
    }

    toString(): string {
        return this.root.toString();
    }
}
