import { Integer } from "../core/Integer";
import Operand from "./Operand";
import { BinaryNode, UnaryNode, applyOperator, countOperands, operandsOf, replaceOperand } from './ExpressionNode';

it('applies ~', () => {
    const result = new UnaryNode('~', new Operand(10, 'dec')).evaluate();

    expect(result.value.num()).toBe(-11);
    expect(result.base).toBe('dec');
});

it('applies a binary operator', () => {
    const result = new BinaryNode(new Operand(3), '|', new Operand(4)).evaluate();

    expect(result.value.num()).toBe(7);
    expect(result.base).toBe('dec');
});

it('evaluates nested nodes on both sides', () => {
    // (1|2) & ~(4^8) = 3 & -13 = 3
    const node = new BinaryNode(
        new BinaryNode(new Operand(1), '|', new Operand(2)),
        '&',
        new UnaryNode('~', new BinaryNode(new Operand(4), '^', new Operand(8))));

    expect(node.evaluate().value.num()).toBe(3);
    expect(node.toString()).toBe('(1|2)&~(4^8)');
});

it('converts operands to a common type without changing them', () => {
    const byte = new Operand(new Integer(4, 8), 'dec');
    const int = new Operand(3, 'dec');

    const { result, left, right } = applyOperator(byte, '|', int);

    expect(result.value.num()).toBe(7);
    expect(left.value.maxBitSize).toBe(32);
    expect(left.label).toBe('converted');
    expect(right).toBe(int);
    expect(byte.value.maxBitSize).toBe(8);
    expect(byte.label).toBe('');
});

it('rejects ~ as a binary operator and other operators as unary', () => {
    expect(() => new UnaryNode('|', new Operand(1))).toThrow();
});

describe('operands', () => {
    // 1 | (~2 & 3)
    const node = new BinaryNode(new Operand(1), '|', new BinaryNode(new UnaryNode('~', new Operand(2)), '&', new Operand(3)));

    it('lists operands in the order they are written', () => {
        expect(countOperands(node)).toBe(3);
        expect(operandsOf(node).map(o => o.toString())).toEqual(['1', '2', '3']);
    });

    it('replaces an operand by its index without changing the original', () => {
        const edited = replaceOperand(node, 1, new Operand(5));

        expect(edited.toString()).toBe('1|(~5&3)');
        expect(node.toString()).toBe('1|(~2&3)');
        expect(replaceOperand(node, 2, new Operand(6)).toString()).toBe('1|(~2&6)');
    });

    it('rejects an index out of range', () => {
        expect(() => replaceOperand(node, 3, new Operand(5))).toThrow('Operand 3 does not exist');
    });
});
