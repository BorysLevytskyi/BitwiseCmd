import calc from '../../core/calc';
import formatter from '../../core/formatter';
import type { Integer } from '../../core/Integer';
import type { Operand } from '../expression';
import { ListOfNumbers } from '../expression';
import type { Expression } from '../expression-interfaces';
import BitwiseResultViewModel from './BitwiseResultViewModel';
import { getRowNumbers } from './rowNumbers';

/** The settings that change how a result is shown. */
export type DisplayOptions = {
    /** Pads binary strings to a whole number of bytes. */
    emphasizeBytes: boolean;
    /** Pads every row to the largest data type and shows each operand's type. */
    annotateTypes: boolean;
    /** Shows the position of each bit above the binary digits. */
    showBitRuler: boolean;
    /** Shows a typed base-10 number as hex on the left and its base-10 value on the right. */
    decimalOnRight: boolean;
};

/** What the user changed in a result, kept by the view between edits. */
export type ViewState = {
    /** The groups whose steps are hidden. */
    closedGroups: ReadonlySet<string>;
    /** The widest the rows have been shown (`ResultTable.seenBitWidth`), so flipping a bit off doesn't make them shrink. */
    widestSeen: number;
};

/** A bracket line for a group that contains a row. It starts on the group's first step and ends on its last. */
export type Rail = { start: boolean, end: boolean };

/** A row, ready to show. */
export type ResultRow = {
    /** The index of the row among all rows, hidden ones included. Stays the same when operands are edited. */
    key: number;
    sign: string;
    css: string;
    /** The number left of the bits: the operand as typed, or a group's expression. */
    label: string;
    /** The number right of the bits, in another base. */
    other: string;
    /** The bits, padded to the width of the table. */
    bin: string;
    /** The index in `bin` of the sign bit, or -1. */
    signBitIndex: number;
    /** How many of the last bits in `bin` belong to the number; the rest are padding. */
    valueBitSize: number;
    /** Whether a click on a bit flips it (see `flipBit`). */
    allowFlipBits: boolean;
    /** The bracket lines left of the row, or null when the expression has no groups. */
    rails: Rail[] | null;
    /** Set on a group row. */
    group?: { id: string, open: boolean };
    /** Whether the row shows a number the user typed, which `flipBit`, `toggleSign` and `undo` can change. */
    editable: boolean;
    /** Whether the number was edited, so `undo` can return it to the one typed. */
    canUndo: boolean;
    /** The data type of the number. */
    type: { bitSize: number, signed: boolean, converted: boolean };
    /** Whether the number is negative, so its bits are in two's complement. */
    negative: boolean;
    /** The number the row edits and its index in the expression. Read by the edit functions. */
    readonly edit?: { operandIndex: number, operand: Operand, original?: Operand };
};

export type ResultTable = {
    /** The rows to show: those not inside a closed group. */
    rows: ResultRow[];
    /** The number of bit positions above the rows, or 0 when the bit ruler is off. */
    rulerLength: number;
    /** The deepest nesting of groups. 0 when the expression has no groups. */
    maxDepth: number;
    /** The ids of all groups, open or closed. */
    groupIds: string[];
    /** Whether any group shows its steps. */
    anyGroupOpen: boolean;
    /** Whether the sign of a number can be changed (see `toggleSign`). */
    allowSignChange: boolean;
    /** The width to keep as `ViewState.widestSeen`. */
    seenBitWidth: number;
};

/**
 * Lays out the result of `current`: the rows that compute it, each with its bits padded to one width, its labels and bracket lines.
 * `original` is the expression as typed, before any edits; rows that differ from it can be undone.
 * Throws when `current` can't be computed, e.g. on division by zero.
 */
export function buildResultTable(current: Expression, original: Expression, options: DisplayOptions, state: ViewState): ResultTable {
    const model = BitwiseResultViewModel.createModel(current);
    const originalItems = tryCreateModel(original)?.items ?? [];

    const padded = options.emphasizeBytes ? toWholeBytes(model.maxNumberOfBits) : model.maxNumberOfBits;
    const seenBitWidth = Math.max(padded, state.widestSeen);
    const largestType = options.annotateTypes ? Math.max(...model.items.map(r => r.maxBitSize)) : 0;
    const bitWidth = Math.max(seenBitWidth, largestType);

    const bins = model.items.map(r => formatter.numberToString(r.value.value, 'bin', bitWidth));

    // The ruler spans the longest binary string. Rows are padded to bitWidth, but a value can need more bits than that.
    const rulerLength = options.showBitRuler ? Math.max(...bins.map(b => b.length)) : 0;

    const maxDepth = model.maxDepth;
    const groupIds = model.items.flatMap(r => r.groupId === undefined ? [] : [r.groupId]);
    const allowSignChange = current instanceof ListOfNumbers;

    const visible = model.items
        .map((row, key) => ({ row, key }))
        .filter(({ row }) => row.insideGroups.every(g => !state.closedGroups.has(g)));

    const rows = visible.map(({ row, key }, v): ResultRow => {
        const bin = bins[key] ?? '';
        const { value } = row.value;
        const numbers = getRowNumbers(row, options.decimalOnRight);
        const typed = originalItems[key]?.operand;

        return {
            key,
            sign: row.sign,
            css: row.css,
            label: numbers.label,
            other: numbers.other,
            bin,
            signBitIndex: value.signed && bin.length >= value.maxBitSize ? bin.length - value.maxBitSize : -1,
            valueBitSize: calc.numberOfBitsDisplayed(value),
            allowFlipBits: row.allowFlipBits,
            rails: maxDepth > 0 ? getRails(row.depth, visible[v - 1]?.row.depth ?? 0, visible[v + 1]?.row.depth ?? 0) : null,
            ...(row.groupId === undefined ? {} : { group: { id: row.groupId, open: !state.closedGroups.has(row.groupId) } }),
            editable: row.operandIndex !== undefined,
            canUndo: row.operandIndex !== undefined && typed !== undefined && !typed.value.isTheSame(row.operand.value),
            type: { bitSize: row.operand.value.maxBitSize, signed: row.operand.value.signed, converted: row.operand.label.length > 0 },
            negative: row.operand.value.value < 0,
            ...(row.operandIndex === undefined ? {} : { edit: { operandIndex: row.operandIndex, operand: row.operand, ...(typed === undefined ? {} : { original: typed }) } })
        };
    });

    return {
        rows,
        rulerLength,
        maxDepth,
        groupIds,
        anyGroupOpen: groupIds.some(g => !state.closedGroups.has(g)),
        allowSignChange,
        seenBitWidth
    };
}

/**
 * Flips bit `bitIndex` of `row.bin` (counted from the left) and returns the expression with the row's number changed.
 * A click on a padding bit left of the number's type makes the type larger to hold it.
 */
export function flipBit(expression: Expression, row: ResultRow, bitIndex: number): Expression {
    const { operand } = editOf(row);
    const binLength = row.bin.length;
    const bitSize = operand.value.maxBitSize;

    if (binLength - bitIndex <= bitSize)
        return withValue(expression, row, calc.flipBit(operand.value, bitSize - binLength + bitIndex));

    return withValue(expression, row, calc.addSpace(operand.value, binLength - bitIndex - bitSize));
}

/** Returns the expression with the row's number read as signed if it was unsigned and the other way round, keeping its bits. */
export function toggleSign(expression: Expression, row: ResultRow): Expression {
    const { value } = editOf(row).operand;
    return withValue(expression, row, value.signed ? value.toUnsigned() : value.toSigned());
}

/** Returns the expression with the row's number as it was typed. */
export function undo(expression: Expression, row: ResultRow): Expression {
    const { operandIndex, original } = editOf(row);
    if (original === undefined)
        throw new Error('The row has no number to return to');

    return expression.withOperand(operandIndex, original);
}

function withValue(expression: Expression, row: ResultRow, value: Integer): Expression {
    const { operandIndex, operand } = editOf(row);
    return expression.withOperand(operandIndex, operand.withValue(value));
}

function editOf(row: ResultRow) {
    if (row.edit === undefined)
        throw new Error(`Row ${row.key} shows a computed number, which can't be edited`);

    return row.edit;
}

/** Rounds `bits` up to a whole number of bytes. */
function toWholeBytes(bits: number): number {
    return bits % 8 === 0 ? bits : bits - (bits % 8) + 8;
}

function getRails(depth: number, prevDepth: number, nextDepth: number): Rail[] {
    const rails: Rail[] = [];
    for (let level = 1; level <= depth; level++)
        rails.push({ start: prevDepth < level, end: nextDepth < level });
    return rails;
}

function tryCreateModel(expression: Expression): BitwiseResultViewModel | null {
    try {
        return BitwiseResultViewModel.createModel(expression);
    }
    catch {
        return null;
    }
}
