import { Operand, parser } from './expression';
import type BitwiseOperation from './BitwiseOperation';

it('replaces an operand without changing the original expression', () => {
    const expr = parser.parse('1|~2') as BitwiseOperation;

    const edited = expr.withOperand(1, new Operand(1));

    expect(edited.toString()).toBe('1|~1');
    expect(expr.toString()).toBe('1|~2');
});
