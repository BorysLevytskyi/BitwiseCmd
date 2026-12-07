import { parser, BitwiseOperation } from "./expression";
import type { OperatorOrder } from "./operatorOrder";

function parse(input: string, operatorOrder?: OperatorOrder): BitwiseOperation {
    const expr = parser.parse(input, operatorOrder === undefined ? {} : { operatorOrder });
    if (!(expr instanceof BitwiseOperation))
        throw new Error(`${input} is not an operation`);
    return expr;
}

describe("operator order", () => {

    it("applies operators left to right by default", () => {
        const expr = parse("1|2&3");
        expect(expr.toString()).toBe("(1|2)&3");
        expect(expr.evaluate().value.toString()).toBe("3");
    });

    it.each([
        // [input, left to right, C precedence, C value]
        ["1|2&3", "(1|2)&3", "1|(2&3)", "3"],
        ["1|2&3^4", "((1|2)&3)^4", "1|((2&3)^4)", "7"],
        ["1+2*3", "(1+2)*3", "1+(2*3)", "7"],
        ["1<<2+3", "(1<<2)+3", "1<<(2+3)", "32"],
        ["8&12|1<<4", "((8&12)|1)<<4", "(8&12)|(1<<4)", "24"],
        ["2*3-8/2", "((2*3)-8)/2", "(2*3)-(8/2)", "2"],
        ["1+7%4", "(1+7)%4", "1+(7%4)", "4"],
        ["17%5|8", "(17%5)|8", "(17%5)|8", "10"],
        ["1<<9%4", "(1<<9)%4", "1<<(9%4)", "2"],
        ["~1&~2|4", "(~1&~2)|4", "(~1&~2)|4", "-4"],
    ])("groups %s", (input, leftToRight, c, cValue) => {
        expect(parse(input, 'left-to-right').toString()).toBe(leftToRight);

        const expr = parse(input, 'c');
        expect(expr.toString()).toBe(c);
        expect(expr.evaluate().value.toString()).toBe(cValue);
        expect(expr.evaluate().value.toString()).toBe(String(eval(input)));
    });

    it("applies operators of the same precedence left to right", () => {
        expect(parse("16-4-2", 'c').toString()).toBe("(16-4)-2");
        expect(parse("64/4*2", 'c').toString()).toBe("(64/4)*2");
        expect(parse("100%7*3", 'c').toString()).toBe("(100%7)*3");
        expect(parse("100*7%3", 'c').toString()).toBe("(100*7)%3");
        expect(parse("1<<4>>2>>>1", 'c').toString()).toBe("((1<<4)>>2)>>>1");
    });

    it("matches the JavaScript engine with C precedence", () => {
        // JavaScript uses the same precedence as C for these operators.
        const inputs = ["5|3&6^1", "1+2*3<<1", "100-3*4&0xff", "7^3|8&12", "1<<3+1|2", "255&15<<2^9", "1+7%4", "100%7*3", "-17%5+1", "1<<9%4|1", "0xff%13^7"];

        for (const input of inputs)
            expect(parse(input, 'c').evaluate().value.toString()).toBe(String(eval(input)));
    });

    it("keeps the numbers in the order they are written", () => {
        const expr = parse("1|2&3^4", 'c');
        expect(expr.operands.map(o => o.value.toString())).toEqual(['1', '2', '3', '4']);
    });

    it.each([
        // [input, left to right, C precedence, C value]
        ["(1|2)&3", "(1|2)&3", "(1|2)&3", "3"],
        ["2*(3+4)*5", "(2*(3+4))*5", "(2*(3+4))*5", "70"],
        ["1|(2|4&8)^3", "(1|((2|4)&8))^3", "1|((2|(4&8))^3)", "1"],
        ["(1+2*3)<<1", "((1+2)*3)<<1", "(1+(2*3))<<1", "14"],
    ])("applies the order inside brackets too: %s", (input, leftToRight, c, cValue) => {
        expect(parse(input, 'left-to-right').toString()).toBe(leftToRight);

        const expr = parse(input, 'c');
        expect(expr.toString()).toBe(c);
        expect(expr.evaluate().value.toString()).toBe(cValue);
    });

    it.each([
        // [input, left to right, C precedence, C value]
        ["-1>>>28<<4", "(-1>>>28)<<4", "(-1>>>28)<<4", "240"],
        ["1|-1>>>28", "(1|-1)>>>28", "1|(-1>>>28)", "15"],
        ["~(1|2)&3", "~(1|2)&3", "~(1|2)&3", "0"],
        ["4|~(1|2)&3", "(4|~(1|2))&3", "4|(~(1|2)&3)", "4"],
        ["5*-2+1", "(5*-2)+1", "(5*-2)+1", "-9"],
        ["1+5*-2", "(1+5)*-2", "1+(5*-2)", "-9"],
        ["1--2*3", "(1--2)*3", "1-(-2*3)", "7"],
    ])("handles %s: >>>, ~ before brackets and negative numbers", (input, leftToRight, c, cValue) => {
        expect(parse(input, 'left-to-right').toString()).toBe(leftToRight);

        const expr = parse(input, 'c');
        expect(expr.toString()).toBe(c);
        expect(expr.evaluate().value.toString()).toBe(cValue);
    });

    it("matches the JavaScript engine with brackets and C precedence", () => {
        const inputs = ["(5|3)&6^1", "1+2*(3<<1)", "(100-3)*4&0xff", "7^(3|8)&12", "~(1<<3)+1|2", "(1+7)%4", "100%(7*3)", "~(17%5)", "(0xff%13)^7"];

        for (const input of inputs)
            expect(parse(input, 'c').evaluate().value.toString()).toBe(String(eval(input)));
    });
});
