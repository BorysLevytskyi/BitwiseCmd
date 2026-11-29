import Operand from "./Operand";
import Operator from './Operator';

it('can apply ~ operand', () => {
    const op = new Operand(10, 'dec');
    const expr = new Operator(op, "~");
    
    const result = expr.evaluate();
    expect(result.value.num()).toBe(-11);
    expect(result.base).toBe('dec');
});

it('can apply & operand', () => {
    const op1 = new Operand(3, 'dec');
    const op2 = new Operand(4, 'dec');
    const expr = new Operator(op1, "|");
    const result = expr.evaluate(op2);
    expect(result.value.num()).toBe(7);
    expect(result.base).toBe('dec');
});