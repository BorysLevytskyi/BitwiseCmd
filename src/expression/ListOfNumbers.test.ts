import Operand from "./Operand";
import ListOfNumbers from "./ListOfNumbers";

it('replaces an operand without changing the original list', () => {
    const expr = new ListOfNumbers("1 2", [new Operand(1), new Operand(2)]);

    const edited = expr.withOperand(1, new Operand(5));

    expect(edited.toString()).toBe('1 5');
    expect(expr.toString()).toBe('1 2');
});
