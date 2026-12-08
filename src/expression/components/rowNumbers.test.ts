import { getRowNumbers } from './rowNumbers';
import BitwiseResultViewModel from './BitwiseResultViewModel';
import { parseExpression } from '../parseExpression';

/** The label and other value of every row of `input`, as "label|other". */
function rows(input: string, decimalOnRight: boolean): string[] {
    const model = BitwiseResultViewModel.createModel(parseExpression(input, 'left-to-right'), false, false);
    return model.items.map(r => {
        const { label, other } = getRowNumbers(r, decimalOnRight);
        return `${label}|${other}`;
    });
}

const hex = (n: number) => (n < 0 ? '-0x' : '0x') + Math.abs(n).toString(16);

describe('getRowNumbers', () => {
    it('shows a typed base-10 number as the label and its hex on the right when off', () => {
        expect(rows('5|12', false)).toEqual(['5|0x5', '12|0xc', '13|0xd']);
        expect(rows('5|12', false)).toEqual([5, 12, 5 | 12].map(n => `${n}|${hex(n)}`));
    });

    it('shows a typed base-10 number as hex and its base-10 value on the right when on', () => {
        expect(rows('5|12', true)).toEqual(['0x5|5', '0xc|12', '0xd|13']);
        expect(rows('5|12', true)).toEqual([5, 12, 5 | 12].map(n => `${hex(n)}|${n}`));
    });

    it.each([
        ['0', ['0x0|0']],
        ['255', ['0xff|255']],
        ['2147483647', ['0x7fffffff|2147483647']],
        ['-1', ['-0x1|-1']],
        ['-2147483648', ['-0x80000000|-2147483648']],
    ])('formats the boundary value %s', (input, expected) => {
        expect(rows(input, true)).toEqual(expected);
        const n = Number(eval(input));
        expect(rows(input, true)).toEqual([`${hex(n)}|${String(n)}`]);
    });

    it('formats 64-bit numbers', () => {
        expect(rows('4294967296', true)).toEqual(['0x100000000|4294967296']);
        expect(rows('4294967296', true)).toEqual([`0x${(2n ** 32n).toString(16)}|${2n ** 32n}`]);
    });

    it('leaves a typed hex number as it is', () => {
        expect(rows('0x2a', true)).toEqual(['0x2a|42']);
        expect(rows('0x2a', false)).toEqual(['0x2a|42']);
        expect(rows('0x2a', true)).toEqual([`0x2a|${String(eval('0x2a'))}`]);
    });

    it('leaves a typed binary number as it is', () => {
        expect(rows('0b101', true)).toEqual(['5|0x5']);
        expect(rows('0b101', true)).toEqual(rows('0b101', false));
    });

    it('applies to each row by the base it was typed in', () => {
        // Each operand row follows the base it was typed in; here the result is in base 10 either way.
        expect(rows('5|0xc', true)).toEqual(['0x5|5', '0xc|12', '0xd|13']);
        expect(rows('0xc|5', true)).toEqual(['0xc|12', '0x5|5', '0xd|13']);
        expect(String(eval('5|0xc'))).toBe('13');
    });

    it('labels an operator row in hex and keeps its value in base 10', () => {
        // "|~2": the label is the operand with its operator, the other value is ~2.
        expect(rows('5|~2', false)).toEqual(['5|0x5', '~2|-3', '-3|-0x3']);
        expect(rows('5|~2', true)).toEqual(['0x5|5', '~0x2|-3', '-0x3|-3']);
        expect(String(eval('5|~2'))).toBe('-3');
        expect(String(eval('~2'))).toBe('-3');
    });

    it('keeps the label of a group, which is not a number', () => {
        expect(rows('12&(5|3)', true)).toEqual(['0xc|12', '(5|3)|0x7', '0x5|5', '0x3|3', '0x4|4']);
        expect(String(eval('12&(5|3)'))).toBe('4');
    });
});
