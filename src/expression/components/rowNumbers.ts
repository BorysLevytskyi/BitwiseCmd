import formatter from '../../core/formatter';
import type { Operand } from '../expression';
import type { ExpressionRowModel } from './BitwiseResultViewModel';

/** The numbers a row shows around its bits: the label on the left and the other value on the right. */
export type RowNumbers = { label: string, other: string };

/**
 * Formats the label and the other value of a row.
 * When `decimalOnRight` is set and the operand was typed in base 10, the label is hex and the base-10 value is on the right,
 * so a base-10 number that grows wider as bits are flipped does not push the bits.
 */
export function getRowNumbers(row: Pick<ExpressionRowModel, 'label' | 'prefix' | 'operand' | 'value'>, decimalOnRight: boolean): RowNumbers {
    const { operand, prefix, value } = row;
    const swap = decimalOnRight && row.label === undefined && operand.base === 'dec';

    const label = row.label ?? prefix + (swap ? formatter.numberToString(operand.value, 'hex') : getLabelString(operand));

    // A row like "|~2" shows the value of ~2 in the base it was typed in.
    if (prefix.length > 0)
        return { label, other: formatter.numberToString(value.value, value.base) };

    const otherBase = swap ? 'dec' : formatter.getAlternativeBase(value.base);
    return { label, other: formatter.numberToString(value.value, otherBase) };
}

function getLabelString(op: Operand): string {
    return formatter.numberToString(op.value, op.base === 'bin' ? 'dec' : op.base);
}
