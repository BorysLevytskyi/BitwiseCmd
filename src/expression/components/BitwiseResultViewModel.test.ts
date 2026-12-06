import BitwiseResultViewModel from './BitwiseResultViewModel';
import { BinaryNode, BitwiseOperation, Operand, UnaryNode, parser } from '../expression';
import type { ExpressionNode } from '../expression';
import type { Expression } from '../expression-interfaces';

/** Each row as "<sign><prefix><operand>" (the number whose bits it shows in brackets, when that's another number), and its operand index if it can be edited. */
function rows(expr: Expression): string[] {
    return BitwiseResultViewModel.createModel(expr, false, false).items.map(r => {
        let text = r.sign + r.prefix + r.operand.value.toString();
        if (r.value !== r.operand)
            text += ` [${r.value.value.toString()}]`;
        return r.operandIndex === undefined ? text : `${text} #${r.operandIndex}`;
    });
}

function tree(root: ExpressionNode): BitwiseOperation {
    return new BitwiseOperation(root.toString(), root);
}

const n = (v: number) => new Operand(v);

describe('rows of parsed expressions', () => {
    it.each([
        ['1|2', ['1 #0', '|2 #1', '=3']],
        ['1|2&3', ['1 #0', '|2 #1', '=3', '&3 #2', '=3']],
        ['1|~2', ['1 #0', '|~2 [-3] #1', '=-3']],
        ['~1|2', ['~1 #0', '=-2', '|2 #1', '=-2']],
        ['1<<2|1', ['1 #0', '<<24', '|1 #2', '=5']],
    ])('%s', (input, expected) => {
        expect(rows(parser.parse(input)!)).toEqual(expected);
    });
});

/** Each row as in `rows()`, indented by its depth, with the label of a group row and its id in braces. */
function groupRows(expr: Expression): string[] {
    return BitwiseResultViewModel.createModel(expr, false, false).items.map(r => {
        const indent = '  '.repeat(r.depth);
        if (r.groupId !== undefined)
            return `${indent}${r.sign}${r.label} = ${r.value.value.toString()} {${r.groupId}}`;

        let text = r.sign + r.prefix + r.operand.value.toString();
        if (r.operandIndex !== undefined)
            text += ` #${r.operandIndex}`;
        return indent + text;
    });
}

describe('rows of expressions grouped by C precedence', () => {
    // Operators that bind tighter than the one before them form a group, as if they were in brackets.
    it.each([
        ['2+3*4', ['2 #0', '+(3*4) = 12 {g1}', '  3 #1', '  *4 #2', '=14']],
        ['1|2&3^4', ['1 #0', '|((2&3)^4) = 6 {g1}', '  2 #1', '  &3 #2', '  =2', '  ^4 #3', '=7']],
        ['8&12|1<<4', ['8 #0', '&12 #1', '=8', '|(1<<4) = 16 {g1}', '  1 #2', '  <<416', '=24']],
        ['1<<2+3|1', ['1 #0', '<<(2+3) = 5 {g1}', '  2 #1', '  +3 #2', '=32', '|1 #3', '=33']],
        // A group the user wrote on the left is shown in line; one made by precedence on the right is a group.
        ['(1+2)*3+4*5', ['1 #0', '+2 #1', '=3', '*3 #2', '=9', '+(4*5) = 20 {g1}', '  4 #3', '  *5 #4', '=29']],
    ])('%s', (input, expected) => {
        expect(groupRows(parser.parse(input, { operatorOrder: 'c' })!)).toEqual(expected);
    });
});

describe('rows of nested expressions', () => {
    it('shows a nested right operand as a group: its value first, then the steps that compute it', () => {
        // 1 | (2 & 3)
        const expr = tree(new BinaryNode(n(1), '|', new BinaryNode(n(2), '&', n(3))));

        expect(groupRows(expr)).toEqual(['1 #0', '|(2&3) = 2 {g1}', '  2 #1', '  &3 #2', '=3']);
    });

    it('applies ~ to a nested expression after computing it', () => {
        // ~(1|2)
        const expr = tree(new UnaryNode('~', new BinaryNode(n(1), '|', n(2))));

        expect(rows(expr)).toEqual(['1 #0', '|2 #1', '=3', '~-4']);
    });

    it('shows a nested shift amount as a group', () => {
        // 1 << (1+1)
        const expr = tree(new BinaryNode(n(1), '<<', new BinaryNode(n(1), '+', n(1))));

        expect(groupRows(expr)).toEqual(['1 #0', '<<(1+1) = 2 {g1}', '  1 #1', '  +1 #2', '=4']);
    });

    it('nests groups', () => {
        expect(groupRows(parser.parse('(12&10)|(5^(3&6))')!)).toEqual([
            '12 #0',
            '&10 #1',
            '=8',
            '|(5^(3&6)) = 7 {g1}',
            '  5 #2',
            '  ^(3&6) = 2 {g2}',
            '    3 #3',
            '    &6 #4',
            '=15'
        ]);
    });

    it('records the groups that contain each row', () => {
        const items = BitwiseResultViewModel.createModel(parser.parse('1|(2^(3&4))')!, false, false).items;

        expect(items.map(r => r.insideGroups.join(','))).toEqual(['', '', 'g1', 'g1', 'g1,g2', 'g1,g2', '']);
    });

    it('keeps the steps of a group that applies ~ to a nested expression', () => {
        expect(groupRows(parser.parse('3&~(1|2)')!)).toEqual(['3 #0', '&~(1|2) = -4 {g1}', '  1 #1', '  |2 #2', '  =3', '  ~-4', '=0']);
    });

    it('edits operands of nested expressions by their index', () => {
        const expr = tree(new BinaryNode(n(1), '|', new BinaryNode(n(2), '&', n(3))));

        expect(groupRows(expr.withOperand(2, n(6)))).toEqual(['1 #0', '|(2&6) = 2 {g1}', '  2 #1', '  &6 #2', '=3']);
        expect(groupRows(expr.withOperand(1, n(7)))).toEqual(['1 #0', '|(7&3) = 3 {g1}', '  7 #1', '  &3 #2', '=3']);
    });
});
