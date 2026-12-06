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

describe('rows of nested expressions', () => {
    it('computes a nested right operand before the operator that uses it', () => {
        // 1 | (2 & 3)
        const expr = tree(new BinaryNode(n(1), '|', new BinaryNode(n(2), '&', n(3))));

        expect(rows(expr)).toEqual(['1 #0', '2 #1', '&3 #2', '=2', '|2', '=3']);
    });

    it('applies ~ to a nested expression after computing it', () => {
        // ~(1|2)
        const expr = tree(new UnaryNode('~', new BinaryNode(n(1), '|', n(2))));

        expect(rows(expr)).toEqual(['1 #0', '|2 #1', '=3', '~-4']);
    });

    it('computes a nested shift amount first', () => {
        // 1 << (1+1)
        const expr = tree(new BinaryNode(n(1), '<<', new BinaryNode(n(1), '+', n(1))));

        expect(rows(expr)).toEqual(['1 #0', '1 #1', '+1 #2', '=2', '<<(1+1)4']);
    });

    it('edits operands of nested expressions by their index', () => {
        const expr = tree(new BinaryNode(n(1), '|', new BinaryNode(n(2), '&', n(3))));

        expect(rows(expr.withOperand(2, n(6)))).toEqual(['1 #0', '2 #1', '&6 #2', '=2', '|2', '=3']);
        expect(rows(expr.withOperand(1, n(7)))).toEqual(['1 #0', '7 #1', '&3 #2', '=3', '|3', '=3']);
    });
});
