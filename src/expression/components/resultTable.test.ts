import { buildResultTable, flipBit, toggleSign, undo } from './resultTable';
import type { DisplayOptions, ResultRow, ResultTable, ViewState } from './resultTable';
import { parseExpression } from '../parseExpression';
import type { Expression } from '../expression-interfaces';

const OFF: DisplayOptions = { emphasizeBytes: false, annotateTypes: false, showBitRuler: false, decimalOnRight: false };
const FRESH: ViewState = { closedGroups: new Set(), widestSeen: 0 };

function table(input: string, options: Partial<DisplayOptions> = {}, state: Partial<ViewState> = {}): ResultTable {
    const expr = parseExpression(input, 'left-to-right');
    return buildResultTable(expr, expr, { ...OFF, ...options }, { ...FRESH, ...state });
}

/** Each row as "sign+label|other". */
const labels = (t: ResultTable) => t.rows.map(r => `${r.sign}${r.label}|${r.other}`);
/** Each row as "sign+label". */
const signLabels = (t: ResultTable) => t.rows.map(r => r.sign + r.label);
const bins = (t: ResultTable) => t.rows.map(r => r.bin);
const row = (t: ResultTable, i: number): ResultRow => {
    const r = t.rows[i];
    if (r === undefined) throw new Error(`No row ${i}`);
    return r;
};
const hex = (n: number) => (n < 0 ? '-0x' : '0x') + Math.abs(n).toString(16);

describe('bit width', () => {
    it('pads every row to the widest number', () => {
        // 200 needs 8 bits.
        expect(bins(table('200^85'))).toEqual(['11001000', '01010101', '10011101']);
        expect(parseInt('10011101', 2)).toBe(200 ^ 85);
    });

    it('rounds up to whole bytes when bytes are emphasized', () => {
        expect(bins(table('0x1ff', { emphasizeBytes: true }))).toEqual(['0000000111111111']);
        expect(bins(table('5', { emphasizeBytes: true }))).toEqual(['00000101']);
        expect(bins(table('255', { emphasizeBytes: true }))).toEqual(['11111111']);
    });

    it('pads every row to the largest data type when types are annotated', () => {
        // 1b is an 8-bit number, 1s is a 16-bit number.
        expect(table('1b 1s', { annotateTypes: true }).rows.map(r => r.bin.length)).toEqual([16, 16]);
    });

    it('uses the numerically largest data type, not the lexicographically largest', () => {
        // As strings, "8" > "64" > "32" > "16"; numerically 64 is the largest.
        expect(table('1b 1s 1 1l', { annotateTypes: true }).rows.map(r => r.bin.length)).toEqual([64, 64, 64, 64]);
    });

    it('keeps the widest width seen, so flipping a bit off does not shrink the rows', () => {
        const t = table('1', {}, { widestSeen: 4 });

        expect(bins(t)).toEqual(['0001']);
        expect(t.seenBitWidth).toBe(4);
        expect(table('200').seenBitWidth).toBe(8);
    });

    it('marks the padding and the sign bit', () => {
        // -1 is a 32-bit signed number. Shown with its type, all 32 bits belong to it and the first is the sign bit.
        const neg = row(table('-1', { annotateTypes: true }), 0);
        expect(neg.bin).toBe('1'.repeat(32));
        expect(neg.signBitIndex).toBe(0);
        expect(neg.negative).toBe(true);

        // 1 shown 8 bits wide: the last bit is the number, the rest are padding.
        const one = row(table('1 200'), 0);
        expect(one.bin).toBe('00000001');
        expect(one.valueBitSize).toBe(1);
        expect(one.signBitIndex).toBe(-1);
    });
});

describe('bit ruler', () => {
    it('spans the longest binary string', () => {
        expect(table('5|12', { showBitRuler: true }).rulerLength).toBe(4);
        expect(table('200^85', { showBitRuler: true }).rulerLength).toBe(8);
        expect(table('0x1ff', { showBitRuler: true, emphasizeBytes: true }).rulerLength).toBe(16);
    });

    it('has no length when off', () => {
        expect(table('5|12').rulerLength).toBe(0);
    });
});

describe('labels', () => {
    it('shows a typed base-10 number as the label and its hex on the right when decimal on the right is off', () => {
        expect(labels(table('5|12'))).toEqual(['5|0x5', '|12|0xc', '=13|0xd']);
        expect([5, 12, 5 | 12].map(n => `${n}|${hex(n)}`)).toEqual(['5|0x5', '12|0xc', '13|0xd']);
    });

    it('shows a typed base-10 number as hex and its base-10 value on the right when on', () => {
        expect(labels(table('5|12', { decimalOnRight: true }))).toEqual(['0x5|5', '|0xc|12', '=0xd|13']);
        expect(String(eval('5|12'))).toBe('13');
    });

    it.each([
        ['0', '0x0|0'],
        ['255', '0xff|255'],
        ['2147483647', '0x7fffffff|2147483647'],
        ['-1', '-0x1|-1'],
        ['-2147483648', '-0x80000000|-2147483648'],
    ])('formats the boundary value %s with decimal on the right', (input, expected) => {
        expect(labels(table(input, { decimalOnRight: true }))).toEqual([expected]);
        const n = Number(eval(input));
        expect(labels(table(input, { decimalOnRight: true }))).toEqual([`${hex(n)}|${String(n)}`]);
    });

    it('formats 64-bit numbers', () => {
        expect(labels(table('4294967296', { decimalOnRight: true }))).toEqual(['0x100000000|4294967296']);
        expect(labels(table('4294967296', { decimalOnRight: true }))).toEqual([`0x${(2n ** 32n).toString(16)}|${2n ** 32n}`]);
    });

    it('leaves typed hex and binary numbers as they are', () => {
        expect(labels(table('0x2a', { decimalOnRight: true }))).toEqual(['0x2a|42']);
        expect(labels(table('0x2a'))).toEqual(['0x2a|42']);
        expect(String(eval('0x2a'))).toBe('42');
        expect(labels(table('0b101', { decimalOnRight: true }))).toEqual(['5|0x5']);
        expect(labels(table('0b101'))).toEqual(['5|0x5']);
    });

    it('follows the base each operand was typed in', () => {
        expect(labels(table('5|0xc', { decimalOnRight: true }))).toEqual(['0x5|5', '|0xc|12', '=0xd|13']);
        expect(labels(table('0xc|5', { decimalOnRight: true }))).toEqual(['0xc|12', '|0x5|5', '=0xd|13']);
        expect(String(eval('5|0xc'))).toBe('13');
    });

    it('labels an operator row with its operator and shows its value on the right', () => {
        // "|~2": the label is the operand with its operator, the other value is ~2.
        expect(labels(table('5|~2'))).toEqual(['5|0x5', '|~2|-3', '=-3|-0x3']);
        expect(labels(table('5|~2', { decimalOnRight: true }))).toEqual(['0x5|5', '|~0x2|-3', '=-0x3|-3']);
        expect(String(eval('5|~2'))).toBe('-3');
        expect(String(eval('~2'))).toBe('-3');
    });

    it('keeps the label of a group, which is not a number', () => {
        expect(labels(table('12&(5|3)', { decimalOnRight: true }))).toEqual(['0xc|12', '&(5|3)|0x7', '0x5|5', '|0x3|3', '=0x4|4']);
        expect(String(eval('12&(5|3)'))).toBe('4');
    });
});

describe('groups', () => {
    it('lists the groups and draws a bracket line for each row inside one', () => {
        const t = table('12&(5|3)');

        expect(t.groupIds).toEqual(['g1']);
        expect(t.maxDepth).toBe(1);
        expect(t.anyGroupOpen).toBe(true);
        expect(row(t, 1).group).toEqual({ id: 'g1', open: true });
        expect(t.rows.map(r => r.rails)).toEqual([
            [],
            [],
            [{ start: true, end: false }],
            [{ start: false, end: true }],
            [],
        ]);
    });

    it('hides the steps of a closed group, including groups inside it', () => {
        const t = table('(12&10)|(5^(3&6))', {}, { closedGroups: new Set(['g1']) });

        expect(signLabels(t)).toEqual(['12', '&10', '=8', '|(5^(3&6))', '=15']);
        expect(t.rows.map(r => r.key)).toEqual([0, 1, 2, 3, 8]);
        expect(row(t, 3).group).toEqual({ id: 'g1', open: false });
        expect(t.anyGroupOpen).toBe(true);
        expect(String(eval('(12&10)|(5^(3&6))'))).toBe('15');
    });

    it('reports no group open once all are closed', () => {
        expect(table('(12&10)|(5^(3&6))', {}, { closedGroups: new Set(['g1', 'g2']) }).anyGroupOpen).toBe(false);
    });

    it('has no bracket lines without groups', () => {
        const t = table('1|2&3');

        expect(t.maxDepth).toBe(0);
        expect(t.groupIds).toEqual([]);
        expect(t.rows.every(r => r.rails === null)).toBe(true);
    });
});

describe('edits', () => {
    /** Applies `edit` to row `i` of `input` and returns the labels of the edited expression's rows. */
    function afterEdit(input: string, i: number, edit: (e: Expression, r: ResultRow) => Expression, options: Partial<DisplayOptions> = {}) {
        const original = parseExpression(input, 'left-to-right');
        const t = buildResultTable(original, original, { ...OFF, ...options }, FRESH);
        const edited = edit(original, row(t, i));
        return { original, edited, table: buildResultTable(edited, original, { ...OFF, ...options }, { ...FRESH, widestSeen: t.seenBitWidth }) };
    }

    it('flips a bit and recomputes the result', () => {
        // "1" is shown as "01"; flipping its first bit gives 3.
        const { table: t } = afterEdit('1|2', 0, (e, r) => flipBit(e, r, 0));

        expect(labels(t)).toEqual(['3|0x3', '|2|0x2', '=3|0x3']);
        expect(String(eval('3|2'))).toBe('3');
    });

    it('makes the type larger, keeping the value, when a padding bit beyond the type is clicked', () => {
        // 1b is 8 bits wide, shown 16 bits wide next to 1s. Its first bit is beyond its type: a click makes it 16-bit, so the next click can flip it.
        const { table: t } = afterEdit('1b 1s', 0, (e, r) => flipBit(e, r, 0), { annotateTypes: true });

        expect(row(t, 0).type.bitSize).toBe(16);
        expect(row(t, 0).bin).toBe('0000000000000001');
    });

    it('changes the sign keeping the bits', () => {
        const { table: t } = afterEdit('-1', 0, toggleSign);

        expect(labels(t)).toEqual(['4294967295|0xffffffff']);
        expect(String(-1 >>> 0)).toBe('4294967295');
        expect(row(t, 0).type.signed).toBe(false);
    });

    it('allows changing the sign only in a list of numbers', () => {
        expect(table('1 2').allowSignChange).toBe(true);
        expect(table('1|2').allowSignChange).toBe(false);
    });

    it('can undo an edited number, and returns it as typed', () => {
        const { original, edited, table: t } = afterEdit('1 2', 0, (e, r) => flipBit(e, r, 0));

        expect(t.rows.map(r => r.canUndo)).toEqual([true, false]);
        expect(original.expressionString).toBe('1 2');

        const restored = undo(edited, row(t, 0));
        expect(labels(buildResultTable(restored, original, OFF, FRESH))).toEqual(['1|0x1', '2|0x2']);
        expect(buildResultTable(restored, original, OFF, FRESH).rows.map(r => r.canUndo)).toEqual([false, false]);
    });

    it('edits numbers inside a group by their place in the expression', () => {
        // Row 2 is "1" inside the group; its last bit turns 1 into 0.
        const { table: t } = afterEdit('8|(1&3)', 2, (e, r) => flipBit(e, r, r.bin.length - 1));

        expect(signLabels(t)).toEqual(['8', '|(0&3)', '0', '&3', '=8']);
        expect(String(eval('8|(0&3)'))).toBe('8');
    });

    it('refuses to edit a computed number', () => {
        const t = table('1|2');
        const result = row(t, 2);

        expect(result.editable).toBe(false);
        expect(() => flipBit(parseExpression('1|2', 'left-to-right'), result, 0)).toThrow("can't be edited");
    });
});
