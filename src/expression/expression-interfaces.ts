import type { Operand } from "./expression";

/** A parsed expression. Immutable: an edit returns a new expression. */
export interface Expression
{
    readonly expressionString: string;
    /** Returns a copy of this expression with operand number `operandIndex` (in the order operands are written) replaced. */
    withOperand(operandIndex: number, operand: Operand): Expression;
}
