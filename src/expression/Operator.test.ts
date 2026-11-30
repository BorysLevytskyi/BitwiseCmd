import { Integer } from "../core/Integer";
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

it('converts operands to a common type without changing them', () => {
    const byte = new Operand(new Integer(4, 8), 'dec');
    const int = new Operand(3, 'dec');
    const expr = new Operator(int, "|");

    const { result, left, right } = expr.apply(byte);

    expect(result.value.num()).toBe(7);
    expect(left.value.maxBitSize).toBe(32);
    expect(left.label).toBe('converted');
    expect(right).toBe(int);
    expect(byte.value.maxBitSize).toBe(8);
    expect(byte.label).toBe('');
});

it('replaces its underlying operand without changing the original', () => {
    const expr = new Operator(new Operator(new Operand(2), '~'), '|');

    const edited = expr.withUnderlyingOperand(new Operand(4));

    expect(edited.toString()).toBe('|~4');
    expect(expr.toString()).toBe('|~2');
});
