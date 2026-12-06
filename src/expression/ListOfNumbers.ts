import type Operand from "./Operand";
import type { Expression } from "./expression-interfaces";

export default class ListOfNumbers implements Expression {
    readonly children: readonly Operand[];
    readonly expressionString: string;

    constructor(expressionString: string, numbers: readonly Operand[]) {
        this.expressionString = expressionString;
        this.children = numbers;
    }

    withOperand(operandIndex: number, operand: Operand): ListOfNumbers {
        return new ListOfNumbers(this.expressionString, this.children.map((c, i) => i === operandIndex ? operand : c));
    }

    toString() {
        return this.children.map(n => n.value.toString()).join(' ');
    }
}
