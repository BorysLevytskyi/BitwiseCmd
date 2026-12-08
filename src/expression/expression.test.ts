import { parser, ListOfNumbers, BitwiseOperation, Operand, BinaryNode, UnaryNode } from "./expression";
import { random } from "../core/utils";
import { INT32_MAX_VALUE } from "../core/const";

function pick<T>(items: T[]): T {
    const item = items[random(0, items.length - 1)];
    if (item === undefined)
        throw new Error("Can't pick from an empty array");
    return item;
}

describe("expression parser", () => {

    it("parses list of number expression", () => {
        const result = parser.parse("1 2 3");
        expect(result).toBeInstanceOf(ListOfNumbers);
    });

    it("doesn't list of numbers in case of bad numbers", () => {
        expect(parser.parse("1 2 z")).toBeNull();
        expect(parser.parse("")).toBeNull();
    });

    it("pares different operations expressions", () => {
        expect(parser.parse("~1")).toBeInstanceOf(BitwiseOperation);
        expect(parser.parse("1^2")).toBeInstanceOf(BitwiseOperation);
        expect(parser.parse("1|2")).toBeInstanceOf(BitwiseOperation);
        expect(parser.parse("1*2")).toBeInstanceOf(BitwiseOperation);
        expect(parser.parse("1-2")).toBeInstanceOf(BitwiseOperation);
        expect(parser.parse("1/2")).toBeInstanceOf(BitwiseOperation);
    });

    it("parses big binary bitwise expression", () => {
        const input = "0b00010010001101000101011001111000 0b10101010101010101010101000000000";
        const actual = parser.parse(input);
        expect(actual).toBeInstanceOf(ListOfNumbers);

        const expr = actual as ListOfNumbers;
        expect(expr.children[0]?.value.toString()).toBe('305419896');
        expect(expr.children[1]?.value.toString()).toBe('2863311360');
    })

    it.each([["23 + 34", "+"], ["23 * 34", "*"], ["23 / 34", "/"], ["23 % 34", "%"], ["23 - 34", "-"]])("parses %s", (input, operator) => {
        const expr = parser.parse(input) as BitwiseOperation;

        const root = expr.root as BinaryNode;
        expect(root).toBeInstanceOf(BinaryNode);
        expect(root.operator).toBe(operator);
        expect(root.left).toBeInstanceOf(Operand);
        expect(root.right).toBeInstanceOf(Operand);
        expect(expr.operands.map(o => o.value.toString())).toEqual(['23', '34']);
    });

    it("parses numbers with digit separators in a list of numbers", () => {
        const expr = parser.parse("1_000 0x_ff 0b1_0") as ListOfNumbers;

        expect(expr).toBeInstanceOf(ListOfNumbers);
        expect(expr.children.map(c => c.value.toString())).toEqual(['1000', '255', '2']);
        expect(expr.children.map(c => c.base)).toEqual(['dec', 'hex', 'bin']);
    });

    it.each([
        ["1_000|0b1_0000", "1016", "1_000|0b1_0000"],
        ["-1_000+2_000", "1000", "(-1_000)+2_000"],
        ["0xff_ff&1_2_3", "123", "0xff_ff&1_2_3"],
        ["1_000 * 1_000", "1000000", "1_000*1_000"],
        ["~1_0", "-11", "~1_0"],
        ["1_6>>0b_10", "4", "16>>2"],
        ["1__0+0x_1", "11", "10+1"],
    ])("evaluates %s with digit separators", (input, expected, js) => {
        const expr = parser.parse(input) as BitwiseOperation;

        expect(expr).toBeInstanceOf(BitwiseOperation);
        expect(expr.evaluate().value.toString()).toBe(expected);
        expect(expr.evaluate().value.toString()).toBe(String(eval(js)));
    });

    it.each(["_1", "1_", "1_000|_1", "1_000_l", "0x_", "1_|2", "1|2_"])("reports misplaced digit separator in %s", (input) => {
        expect(() => parser.parse(input)).toThrowError("is not a number");
    });

    it("applies operators left-to-right", () => {
        const expr = parser.parse("1|2&3^4") as BitwiseOperation;

        expect(expr.toString()).toBe("((1|2)&3)^4");
        expect(expr.evaluate().value.toString()).toBe("7");
    });

    it("parses ~ as an operator applied to the number after it", () => {
        const expr = parser.parse("~1|~2") as BitwiseOperation;

        const root = expr.root as BinaryNode;
        expect(root.left).toBeInstanceOf(UnaryNode);
        expect(root.right).toBeInstanceOf(UnaryNode);
        expect(expr.toString()).toBe("~1|~2");
        expect(expr.operands.map(o => o.value.toString())).toEqual(['1', '2']);
    });

    it("rejects an operator without a left operand", () => {
        expect(() => parser.parse("|1")).toThrow("Operator | is missing its left operand");
    });

    it("rejects operands without an operator between them", () => {
        expect(() => parser.parse("1~2")).toThrow("Operator is missing before ~2");
    });

    it("bug2", () => {
        const x = '0b0000000000000000001000010001011110000010100000001';
        const result = parser.parse(`${x} & (${x} >> 7)`) as BitwiseOperation;

        expect(result).toBeInstanceOf(BitwiseOperation);
        expect(result.evaluate().value.toString()).toBe((BigInt(x) & (BigInt(x) >> 7n)).toString());
    })
});

describe("brackets", () => {

    it.each([
        ["12&(5|3)", "12&(5|3)", "4"],
        ["(12&10)|(5^(3&6))", "(12&10)|(5^(3&6))", "15"],
        ["1|(2&3)", "1|(2&3)", "3"],
        ["(1|2)&3", "(1|2)&3", "3"],
        ["((((7))))", "7", "7"],
        ["~(1|2)", "~(1|2)", "-4"],
        ["~~(5)", "~~5", "5"],
        ["1<<(1+2)", "1<<(1+2)", "8"],
        ["10-(-3)", "10--3", "13"],
        ["2*(3+4)-(10/(1+1))", "(2*(3+4))-(10/(1+1))", "9"],
        [" ( 12 & 10 ) | 1 ", "(12&10)|1", "9"],
    ])("parses %s", (input, grouped, value) => {
        const expr = parser.parse(input) as BitwiseOperation;

        expect(expr).toBeInstanceOf(BitwiseOperation);
        expect(expr.toString()).toBe(grouped);
        expect(expr.evaluate().value.toString()).toBe(value);
    });

    it("keeps operands in the order they are written", () => {
        const expr = parser.parse("(12&10)|(5^(3&6))") as BitwiseOperation;
        expect(expr.operands.map(o => o.value.toString())).toEqual(['12', '10', '5', '3', '6']);
    });

    it("matches the JavaScript engine", () => {
        const inputs = ["(5|3)&6", "5|(3&6)", "~(12^7)&255", "(1<<4)|(1<<2)", "100-(3*(4+1))", "(0xff^0x0f)>>2", "((1|2)^(4|8))&(15-1)"];

        for (const input of inputs)
            expect((parser.parse(input) as BitwiseOperation).evaluate().value.toString()).toBe(String(eval(input)));
    });

    it.each([
        ["(1|2", "Opening bracket at position 1 is not closed"],
        ["1|(2&(3)", "Opening bracket at position 3 is not closed"],
        ["1|2)", "Closing bracket at position 4 has no opening bracket"],
        ["()", "Operand is missing before ) at position 2"],
        ["1|()", "Operand is missing before ) at position 4"],
        ["1|", "Operand is missing at the end of 1|"],
        ["(1)(2)", "Operator is missing before (2)"],
        ["2(3)", "Operator is missing before (3)"],
        ["(|1)", "Operator | is missing its left operand"],
    ])("rejects %s", (input, message) => {
        expect(() => parser.parse(input)).toThrow(message);
    });
});

describe("multiplication", () => {
    it("evaluates simple products", () => {
        const expr = parser.parse("2*3") as BitwiseOperation;
        const res = expr.evaluate();
        expect(res.value.toString()).toBe('6');

        const expr2 = parser.parse("-2*3") as BitwiseOperation;
        const res2 = expr2.evaluate();
        expect(res2.value.toString()).toBe('-6');
    });

    it("wraps on 32-bit overflow", () => {
        const expr = parser.parse("2147483647*2") as BitwiseOperation;
        const res = expr.evaluate();
        expect(res.value.toString()).toBe('-2');
    });

    it("wraps on 64-bit overflow", () => {
        const expr = parser.parse("9223372036854775807l*2l") as BitwiseOperation;
        const res = expr.evaluate();
        expect(res.value.toString()).toBe('-2');
    });
});

describe("division", () => {
    it("evaluates simple quotients with truncation", () => {
        const expr1 = parser.parse("7/2") as BitwiseOperation; // -> 3
        const res1 = expr1.evaluate();
        expect(res1.value.toString()).toBe('3');

        const expr2 = parser.parse("-7/2") as BitwiseOperation; // -> -3
        const res2 = expr2.evaluate();
        expect(res2.value.toString()).toBe('-3');

        const expr3 = parser.parse("1/2") as BitwiseOperation; // -> 0
        const res3 = expr3.evaluate();
        expect(res3.value.toString()).toBe('0');
    });

    it("handles INT_MIN/-1 based on parsed width", () => {
        // Parser promotes -2147483648 to 64-bit (abs value exceeds INT32_MAX),
        // so the result is a positive 64-bit 2147483648.
        const expr = parser.parse("-2147483648/-1") as BitwiseOperation;
        const res = expr.evaluate();
        expect(res.value.toString()).toBe('2147483648');
    });

    it("64-bit division", () => {
        const expr = parser.parse("9223372036854775807l/2l") as BitwiseOperation;
        const res = expr.evaluate();
        expect(res.value.toString()).toBe('4611686018427387903');
    });
});

describe("comparison with nodejs engine", () => {
    
    it('set 32-bit', () => {
        
        const inputs = [
            "1485578196>>14",
            "921979543<<31",
            "1123|324",
            "213&9531",
            "120^442161",
            "1<<7",
            "2>>>8",
            "2<<7"
        ];

        inputs.forEach(i => testBinary(i, i));
    });

    it('random: two inbary strings 64-bit', () => {
        
        const signs = ["|", "&", "^", "<<", ">>", ">>>", "*", "/", "-"]

        for(let i =0; i<1000; i++){

            const sign = pick(signs);
            const isShift = sign.length > 1;
            const op1 = random(-INT32_MAX_VALUE, INT32_MAX_VALUE);
            const op2 = isShift ? random(0, 31) : random(-INT32_MAX_VALUE, INT32_MAX_VALUE);
            
            const input = op1.toString() + sign + op2.toString();
            
            if (sign === "*") {
                // Use BigInt to avoid precision issues and wrap to 32-bit two's complement
                const modulo = (BigInt(1) << BigInt(32));
                const expectedNum = ((BigInt(op1) * BigInt(op2)) % modulo + modulo) % modulo;
                const expectedSigned = expectedNum >= (BigInt(1) << BigInt(31)) ? expectedNum - modulo : expectedNum;
                const expr = parser.parse(input) as BitwiseOperation;
                const res = expr.evaluate().value.toString();
                expect(res).toBe(expectedSigned.toString());
            } else if (sign === "/") {
                const denom = op2 === 0 ? 1 : op2;
                const q = BigInt(op1) / BigInt(denom); // trunc toward zero
                const modulo = (BigInt(1) << BigInt(32));
                const expectedNum = ((q % modulo) + modulo) % modulo;
                const expectedSigned = expectedNum >= (BigInt(1) << BigInt(31)) ? expectedNum - modulo : expectedNum;
                const expr = parser.parse(op1.toString() + '/' + denom.toString()) as BitwiseOperation;
                const res = expr.evaluate().value.toString();
                expect(res).toBe(expectedSigned.toString());
            } else if (sign === "-") {
                const diff = BigInt(op1) - BigInt(op2);
                const modulo = (BigInt(1) << BigInt(32));
                const expectedNum = ((diff % modulo) + modulo) % modulo;
                const expectedSigned = expectedNum >= (BigInt(1) << BigInt(31)) ? expectedNum - modulo : expectedNum;
                const expr = parser.parse(input) as BitwiseOperation;
                const res = expr.evaluate().value.toString();
                expect(res).toBe(expectedSigned.toString());
            } else if (sign === ">>>") {
                // JS converts the result of >>> to unsigned. BitwiseCmd keeps it a signed 32-bit
                // integer with the same bits (like Java), which only differs for "negative >>> 0".
                testBinary(`(${input}) | 0`, input);
            } else {
                testBinary(input, input);
            }
        }
    });

    it('random: 64 and 32-bit', () => {

        for(let i =0; i<1000; i++){
           
            const num = random(-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
            const actualInput = "~" + num.toString();
            // Numbers outside the 32-bit range are 64-bit in BitwiseCmd, so compare with BigInt.
            const isInt32 = num >= -INT32_MAX_VALUE - 1 && num <= INT32_MAX_VALUE;
            const expectedInput = isInt32 ? actualInput : `~BigInt("${num}")`;
            const expected = eval(expectedInput).toString();
        
            let actual = "";

            try
            {
                const expr = parser.parse(actualInput) as BitwiseOperation;
                const res = expr.evaluate();
                actual = res.value.toString();

                if(actual !== expected) {
                    const uop = expr.operands[0]!;
                    console.log(`Expected:${expectedInput}\nActual:${actualInput}\n${uop.value} ${uop.value.maxBitSize}\n${res.value} ${typeof res.value} ${res.value.maxBitSize}`)
                }
            }
            catch(err) 
            {

                console.log(`Error:\nExpected:${expectedInput}\nActual:${actualInput}\n${typeof actualInput}`);

                throw err;
            }
        
            expect(actual).toBe(expected);   
        }
    });

    it('random: two inbary strings 64-bit', () => {
        
        const signs = ["|", "&", "^"]

        for(let i =0; i<1000; i++){
            const sign = pick(signs);
            const isShift = sign.length > 1;
            const op1 = random(-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
            const op2 = isShift ? random(0, 63) : Number.MAX_SAFE_INTEGER;
            
            const actualInput = `${op1}l${sign}${op2}l`;
            const expectedInput = `BigInt("${op1}")${sign}BigInt("${op2}")`; 

            testBinary(expectedInput, actualInput);
        }
    });
    
    function testBinary(expectedInput:string, actualInput: string) {
        
        const expected = eval(expectedInput).toString();
        
        let actual = "";
        
        try
        {
            const expr = parser.parse(actualInput) as BitwiseOperation;

            actual = expr.evaluate().value.toString();
            const equals = actual === expected;

            if(!equals)
            {
                console.log(`Expected:${expectedInput}\nActual:${actualInput}\noperand sizes:${expr.operands.map(o => o.value.maxBitSize).join(',')}`);
            }
        }
        catch(err) 
        {
            console.log(`Error:\nExpected:${expectedInput}\nActual:${actualInput}\n${typeof actualInput}`);
            throw err;
        }
        
        expect(actual).toBe(expected);
    }
});

// https://github.com/BorysLevytskyi/BitwiseCmd/issues/107
describe("subtracting zero", () => {

    const evaluate = (input: string) => (parser.parse(input) as BitwiseOperation).evaluate().value.toString();

    it.each([
        ["30-0", "30"],
        ["0-0", "0"],
        ["-5-0", "-5"],
        ["30l-0l", "30"],
        ["5ub-0ub", "5"], // 255ub-0ub gives -1 because of #72 (unsigned operands give a signed result)
        ["(5 - 0) | 1", "5"],
    ])("%s => %s", (input, expected) => {
        expect(evaluate(input)).toBe(expected);
    });
});

// https://github.com/BorysLevytskyi/BitwiseCmd/issues/108
describe("shift by a negative count", () => {

    const evaluate = (input: string) => (parser.parse(input) as BitwiseOperation).evaluate().value.toString();

    // A negative count uses only its low bits, as in JavaScript.
    it.each([
        ["1<<-1", 1 << -1],
        ["1<<-33", 1 << -33],
        ["8>>-1", 8 >> -1],
        ["-8>>-1", -8 >> -1],
        ["1<<(1-2)", 1 << (1 - 2)],
        ["0x12345678<<-4", 0x12345678 << -4],
        ["-8>>>-1", -8 >>> -1],
    ])("%s => %s", (input, expected) => {
        expect(evaluate(input)).toBe(String(expected));
    });
});

describe("remainder", () => {

    const evaluate = (input: string) => (parser.parse(input) as BitwiseOperation).evaluate().value;

    // [input, left-to-right grouping in JavaScript, remainder]
    it.each([
        ["7%3", "7%3", "1"],
        ["6%3", "6%3", "0"],
        ["-7%3", "-7%3", "-1"],
        ["7%-3", "7%-3", "1"],
        ["-7%-3", "-7%-3", "-1"],
        ["0xff%0b1000", "0xff%0b1000", "7"],
        ["2147483647%10", "2147483647%10", "7"],
        ["-2147483648%10", "-2147483648%10", "-8"],
        ["17%5|8", "(17%5)|8", "10"],
        ["1+7%4", "(1+7)%4", "0"],
        ["100%7*3", "(100%7)*3", "6"],
        ["~7%3", "~7%3", "-2"],
        ["1+(7%4)", "1+(7%4)", "4"],
    ])("%s", (input, js, expected) => {
        const actual = evaluate(input).toString();

        expect(actual).toBe(expected);
        expect(actual).toBe(String(eval(js)));
    });

    it("uses 64 bits for 64-bit operands", () => {
        const actual = evaluate("-9223372036854775808l%10l");

        expect(actual.toString()).toBe("-8");
        expect(actual.toString()).toBe(String(BigInt.asIntN(64, BigInt("-9223372036854775808") % BigInt(10))));
        expect(actual.maxBitSize).toBe(64);
    });

    it("reads unsigned operands as unsigned", () => {
        const actual = evaluate("4294967295u%10u");

        expect(actual.toString()).toBe("5");
        expect(actual.toString()).toBe(String((4294967295 >>> 0) % 10));
        expect(actual.signed).toBe(false);
    });

    it("throws for remainder by zero", () => {
        expect(() => evaluate("5%0")).toThrow("Division by zero");
    });
});

describe("unsigned division", () => {

    const evaluate = (input: string) => (parser.parse(input) as BitwiseOperation).evaluate().value;

    // The highest bit of an unsigned operand is part of the number, not a sign.
    // [input, dividend, divisor, quotient]
    it.each([
        ["200ub/10ub", 200, 10, "20"],
        ["100ub/200ub", 100, 200, "0"],
        ["255ub/128ub", 255, 128, "1"],
        ["255ub/1ub", 255, 1, "255"],
        ["0xffffus/0x100us", 0xffff, 0x100, "255"],
        ["65535us/65535us", 65535, 65535, "1"],
        ["4294967295u/10u", 4294967295, 10, "429496729"],
        ["4294967295u/2147483648u", 4294967295, 2147483648, "1"],
        ["2147483648u/3u", 2147483648, 3, "715827882"],
    ])("%s", (input, a, b, expected) => {
        const actual = evaluate(input);

        expect(actual.toString()).toBe(expected);
        expect(actual.toString()).toBe(String(Math.trunc(a / b)));
        expect(actual.signed).toBe(false);
    });

    it("divides unsigned 64-bit operands", () => {
        const actual = evaluate("18446744073709551615ul/10ul");

        expect(actual.toString()).toBe("1844674407370955161");
        expect(actual.value).toBe(BigInt.asUintN(64, BigInt("18446744073709551615")) / BigInt(10));
        expect(actual.maxBitSize).toBe(64);
        expect(actual.signed).toBe(false);
    });

    it("still divides signed operands as signed", () => {
        const actual = evaluate("-200/10");

        expect(actual.toString()).toBe("-20");
        expect(actual.toString()).toBe(String(Math.trunc(-200 / 10)));
    });

    it("throws for unsigned division by zero", () => {
        expect(() => evaluate("200ub/0ub")).toThrow("Division by zero");
    });
});

// Known bugs: when a bug is found, add a test here that expects the right result, as `it.fails`.
// `it.fails` passes while the test fails; once the bug is fixed, turn its test into a normal `it`.
