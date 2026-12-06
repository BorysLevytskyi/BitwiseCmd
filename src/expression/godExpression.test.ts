import { parser, BitwiseOperation } from "./expression";

// "God expressions": long, tricky, deeply bracketed expressions that BitwiseCmd must compute
// exactly as the JavaScript engine does.
//
// They use only the operators BitwiseCmd supports (& | ^ ~ << >> >>> + - * /) and brackets.
// JavaScript applies operators by C precedence and works on 32-bit integers for bitwise operators,
// like BitwiseCmd with 32-bit numbers and C precedence. To keep the two comparable, the expressions:
// - are compared as 32-bit integers (`| 0`): JavaScript's `>>>` gives an unsigned number and its
//   arithmetic is not wrapped, while BitwiseCmd keeps the same 32 bits as a signed number;
// - write division as `(a / b | 0)`, so JavaScript truncates toward zero as BitwiseCmd does;
// - keep products small enough for JavaScript to compute them exactly;
// - only use literals within the 32-bit range, and shift counts that are not negative.

const GOD_EXPRESSIONS: Record<string, string> = {

    'the god expression': [
        "(((0xff ^ (((~(12 | 34) & (56 ^ ~78)) << (3 & ((1 + 1) | 1)))",
        " - ((((-99 >> 1) ^ 0x7) | (2 << (1 + (1 << 1)))) & ~(((0x55 & 0xf0) | 0x0f) ^ ~-3))))",
        " + ((((1 << 4) - 1) * ((7 ^ (3 & 5)) + 1)) | (((0x1234 >> 4) & 0xff) ^ ((~0 << 8) & 0xfff))))",
        " ^ ((((((100 / 3 | 0) * 3) | 1) & (((((5 | 6) & 7) ^ 8) + 9) - 10)) << ((((2 + 3) * 2) & 15) >> 1))",
        " >> (((1 | 2) ^ (4 | 8)) & 7)))",
        " & ~((((((0x7fff ^ (0x0f0f & 0x3c3c)) | (~(1 << 15) & 0x8001)) + ((-1000000 / 7 | 0) >> 8))",
        " ^ (((((((((1)))))))) << ((((((((((5)))))))))))) >>> ((((0xdead & 0xbeef) ^ 0xcafe) | 0xbabe) & 31)))",
        " | (((~(~(~(~(~(~(~(~(0x5a5a)))))))) ^ (((((-1 >>> 28) << 4) | ((-1 >>> 30) << 2)) + (~-4 & 3)) * 77))",
        " - ((((((((1 << 31) >> 31) & 12345) ^ (0x7fffffff / 13 | 0)) & 0xffff) + (((48879 >> 2) + 0x1f * 3) - ~-77))",
        " ^ ((((((123456 ^ -98765) >> 4) & (((~5 & 9) * (1024 >> 3 >>> 1)) | 0x100))) << 1) >> 1)))))",
        " ^ (((((((((((((((((((((((((((((((42)))))))))))))))))))))))))))))))",
    ].join(''),

    // Every part mixes operators whose C precedence differs from the order they are written in.
    'the precedence trap': [
        "((((1 | 2 ^ 3 & 4 << 5 + 6 * 7) ^ ((1 | 2) ^ (3 & 4)) << ((5 + 6) * 7 & 15))",
        " & ~(((0x7f + 0x80 * 2 >> 1 & 0xff | 0x100 ^ 0x200) - ((((-17 >> 2) + -3 * -5) & 0x3f) << 2))",
        " + (((((((0xabc ^ 0xcba) & (0xf00 | 0x0f0)) >> 3) + 7 * 9 - 11) & 0xfff) | 1 << 12) ^ (~0 >>> 20)))",
        " ^ ((((((((((((((((~-8 & 7) + 1) << 2) | 3) ^ 5) & 0x7f) * 3) - 1) >> 1) ^ 0x2a) + (-50 / 3 | 0)) & 255)",
        " | ((((2147483647 ^ 0x55555555) & 0x0fffffff) >> 7) + (((~2147483647 >>> 1) >> 24) | 0x40))))))))",
    ].join(''),

    // Brackets nested as deep as they go: a tower of negations around shifts, masks and arithmetic.
    'the tower of brackets': [
        "~(1 + ~(2 ^ ~(3 | ~(4 & ~(5 + ~(6 ^ ~(7 | ~(8 & ~(9 + ~(10 ^ ~(11 | ~(12 & ~(13 + ~(14 ^ ~(15 | ~(16 & ~(",
        "((((((((((((((((0x12345678 >> 1) ^ 0x0f0f0f0f) << 2) | 0x11) & 0x7fffffff) - 0x1000) >>> 3) * 3) + 0x55)",
        " ^ (-123456 >> 7)) & ~0xff) | (~-1 + 0x3c)) >> 2) ^ ((1 << 30) >>> 27)) + (0x7fffffff / 1000 | 0)) & 0xffffff)",
        ")))))))))))))))))",
    ].join(''),
};

/** An expression nested `levels` deep, like a matryoshka: each level puts the one inside it in brackets, between other operands and operators. */
function matryoshka(levels: number): string {
    const operators = ['^', '+', '&', '|', '-', '^', '|'];
    const operands = ['0x5a5a', '-7', '~3', '1234567', '0xff', '-0x7fffffff', '31'];
    let expression = '42';

    for (let i = 1; i <= levels; i++) {
        const operator = operators[i % operators.length] ?? '^';
        const operand = operands[(i * 3) % operands.length] ?? '1';
        expression = i % 5 === 0
            ? `~(${expression} ${operator} ${operand})`
            : i % 3 === 0
                ? `((${expression}) << (${i} & 7)) ${operator} ${operand}`
                : `(${operand} ${operator} (${expression}))`;
    }

    return expression;
}

GOD_EXPRESSIONS['the matryoshka, 200 brackets deep'] = matryoshka(200);

/** What BitwiseCmd computes for `input` with C precedence. */
function bitwiseCmd(input: string): string {
    const expr = parser.parse(input, { operatorOrder: 'c' });
    if (!(expr instanceof BitwiseOperation))
        throw new Error(`${input} is not an operation`);

    const value = expr.evaluate().value;
    expect(value.maxBitSize).toBe(32);
    return value.toString();
}

/** What the JavaScript engine computes for `input`, as a 32-bit integer. */
function javaScript(input: string): string {
    return String(Number(eval(input)) | 0);
}

/** How deep the brackets in `input` are nested. */
function maxNesting(input: string): number {
    let depth = 0;
    let max = 0;

    for (const c of input) {
        if (c === '(') max = Math.max(max, ++depth);
        if (c === ')') depth--;
    }

    return max;
}

describe.each(Object.entries(GOD_EXPRESSIONS))("%s", (_name, input) => {

    it("uses only supported operators, brackets and numbers", () => {
        const withoutNumbers = input.replace(/0x[0-9a-f]+|\d+/gi, '');
        expect(withoutNumbers).toMatch(/^(<<|>>>|>>|[&|^~+\-*/()\s])+$/);
    });

    it("has a lot of nested brackets", () => {
        expect(maxNesting(input)).toBeGreaterThanOrEqual(15);
    });

    it("is computed by BitwiseCmd as by the JavaScript engine", () => {
        expect(bitwiseCmd(input)).toBe(javaScript(input));
    });
});
