import type { ExpressionElement } from './expression-interfaces';
import type { NumberBase } from '../core/formatter';
import { INT64_MAX_VALUE, INT64_MIN_VALUE, UINT64_MAX_VALUE } from '../core/const';
import type { Integer, JsNumber} from '../core/Integer';
import { isInteger, asInteger } from '../core/Integer';

/**
 * A scalar numeric value. Immutable: `withValue()` and `withLabel()` return a new operand,
 * so a parsed expression always keeps the numbers the user typed.
 */
export default class Operand implements ExpressionElement {
    readonly value: Integer;
    readonly base: NumberBase;
    readonly isOperator = false;
    /** Set to "converted" when the value was converted to the type of another operand. */
    readonly label: string;

    constructor(value : Integer | JsNumber, base?: NumberBase, label?: string) {

        const integer = isInteger(value) ? value : asInteger(value);

        Operand.validateSupported(integer);

        this.value = integer;
        this.base = base || "dec";
        this.label = label || '';
    }

    withValue(value : Integer) : Operand {
        return new Operand(value, this.base, this.label);
    }

    withLabel(label : string) : Operand {
        return new Operand(this.value, this.base, label);
    }

    evaluate() : Operand {
        return this;
    }

    getUnderlyingOperand() : Operand  {
        return this;
    }

    withUnderlyingOperand(operand : Operand) : Operand {
        return operand;
    }

    toString(): string {
        return this.value.toString();
    }

    static validateSupported(num : Integer) {

        if(num.signed && (num.value < INT64_MIN_VALUE || num.value > INT64_MAX_VALUE)) {
            throw new Error(`Signed 64-bit numbers are supported in range from ${INT64_MIN_VALUE} to ${INT64_MAX_VALUE}. Given number was ${num}`);
        }

        if(!num.signed && (num.value > UINT64_MAX_VALUE)) {
            throw new Error(`Unisgned 64-bit numbers larger than ${UINT64_MAX_VALUE} are not supported. Given number was ${num}`);
        }
    }
}
