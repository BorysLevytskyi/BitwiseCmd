import { Operand, parser } from './expression';
import type BitwiseOperation from './BitwiseOperation';

it('replaces the operand of a child without changing the original expression', () => {
    const expr = parser.parse('1|~2') as BitwiseOperation;

    const edited = expr.withOperand(1, new Operand(1));

    expect(edited.children.map(c => c.toString())).toEqual(['1', '|~1']);
    expect(expr.children.map(c => c.toString())).toEqual(['1', '|~2']);
});
