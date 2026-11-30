import type { Operand } from "./expression";

/** A parsed expression. Immutable: an edit returns a new expression. */
export interface Expression
{
    readonly expressionString: string;
    /** Returns a copy of this expression with the operand of child `childIndex` replaced. */
    withOperand(childIndex: number, operand: Operand): Expression;
}

export interface ExpressionElement
{
    readonly isOperator: boolean;
    getUnderlyingOperand(): Operand;
    /** Returns a copy of this element with its underlying operand replaced. */
    withUnderlyingOperand(operand: Operand): ExpressionElement;
    evaluate(operand? : Operand): Operand;
    toString(): string;
}
