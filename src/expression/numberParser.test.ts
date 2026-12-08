import { asIntN } from '../core/utils';
import {numberParser} from './numberParser';
import { UINT16_MAX_VALUE, UINT32_MAX_VALUE, UINT64_MAX_VALUE, UINT8_MAX_VALUE } from '../core/const';

describe("parser", () => {

    it('parses decimal number', () => {
        const result = numberParser.parse('10');
        expect(result).not.toBeNull();

        const number = result;
        expect(number.value.maxBitSize).toBe(32);
        expect(asIntN(number.value.num())).toBe(10);
        expect(number.base).toBe('dec');
        expect(number.input).toBe('10');
    });

    it('parses negative numbers', () => {
        expect(numberParser.parse('-1')?.value.num()).toBe(-1);
        expect(numberParser.parse('-0b10')?.value.num()).toBe(-2);
        expect(numberParser.parse('-0x10')?.value.num()).toBe(-16);
    });

    it('parses 64-bit numbers by size', () => {
        const dec = numberParser.parse('3433374389036042');
        expect(dec?.value.toString()).toBe('3433374389036042');
        expect(dec?.value.maxBitSize).toBe(64);
    });

    it('parses 64-bit numbers with L notation', () => {
        const dec = numberParser.parse('10L');
        expect(dec).not.toBeNull();

        expect(dec?.value.value).toBe(BigInt(10));
        expect(typeof dec?.value.value).toBe("bigint");
        expect(dec?.base).toBe('dec');
        expect(dec?.input).toBe('10L');
        expect(dec?.value.maxBitSize).toBe(64);
    });

    it('switches to bigint if value exceeds max safe int', () => {
        const unsafeInt = BigInt(Number.MAX_SAFE_INTEGER)+BigInt(1);
        
        const dec = numberParser.parse(unsafeInt.toString());
        expect(dec?.value.value).toEqual(unsafeInt);
        expect(dec?.base).toBe('dec');

        const bin = numberParser.parse("0b" + unsafeInt.toString(2));
        expect(bin?.value.value).toEqual(unsafeInt);
        expect(bin?.base).toEqual('bin');

        const hex = numberParser.parse("0x" + unsafeInt.toString(16));
        expect(hex?.value.value).toEqual(unsafeInt);
        expect(hex?.base).toEqual('hex');
    });

    it('switches to bigint if value exceeds max safe negative int', () => {
        const unsafeInt = BigInt(Number.MIN_SAFE_INTEGER)-BigInt(1);
        
        const dec = numberParser.parse(unsafeInt.toString());
        expect(dec?.value.value.toString()).toEqual(unsafeInt.toString());
        expect(dec?.base).toBe('dec');

        const bin = numberParser.parse("-0b" + unsafeInt.toString(2).replace('-', ''));
        expect(bin?.value.value.toString()).toEqual(unsafeInt.toString());
        expect(bin?.base).toEqual('bin');

        const hex = numberParser.parse("-0x" + unsafeInt.toString(16).replace('-',''));
        expect(hex?.value.value.toString()).toEqual(unsafeInt.toString());
        expect(hex?.base).toEqual('hex');
    });

    it('parses hex number', () => {
        const result = numberParser.parse('0xab');
        expect(result).not.toBeNull();

        const number = result;
        expect(number.value.maxBitSize).toBe(32);
        expect(number.value.num()).toBe(171);
        expect(number.base).toBe('hex');
        expect(number.input).toBe('0xab');
    });

    it('parses bin number', () => {
        const result = numberParser.parse('0b0110');
        expect(result).not.toBeNull();

        const number = result;
        expect(number.value.num()).toBe(6);
        expect(number.base).toBe('bin');
        expect(number.input).toBe('0b0110');
    });

    it('returns null on bad inputs', () => {
        expect(numberParser.caseParse('abc')).toBe(false);
        expect(numberParser.caseParse('')).toBe(false);
        expect(numberParser.caseParse('-1u')).toBe(true);
        expect(() => numberParser.parse('abc')).toThrowError("abc is not a number");
        expect(() => (numberParser.parse(''))).toThrowError('input is null or empty');
    });

    it('parses big int', () => {
        const v =  numberParser.parse('1l')?.value
        expect(v?.num()).toBe(1);
    });

    it('fits unsigned int32 max value into 32-bit data type', () => {
        const n1 = numberParser.parse("4294967295u");
        const n2 = numberParser.parse("4294967296u");

        expect(n1?.value.maxBitSize).toBe(32);
        expect(n2?.value.maxBitSize).toBe(64);
        expect(n1?.value.signed).toBe(false);
        expect(n2?.value.signed).toBe(false);
    })

    it('parses single', () => {
        const v =  numberParser.parse('1s')?.value
        expect(v?.maxBitSize).toBe(16);
        expect(v?.num()).toBe(1);
        expect(v?.signed).toBe(true);

        //var v2 =  numberParser.parse('1i8')?.value
        //expect(v2).toEqual(v);
    });

    it('parses unsigned single', () => {
        const v =  numberParser.parse('1us')?.value
        expect(v?.maxBitSize).toBe(16);
        expect(v?.num()).toBe(1);
        expect(v?.signed).toBe(false);
    });

    it('parses unsigned int32', () => {
        const v =  numberParser.parse('1u')?.value
        expect(v?.maxBitSize).toBe(32);
        expect(v?.num()).toBe(1);
        expect(v?.signed).toBe(false);
    });

    it('parses unsigned byte', () => {
        const v =  numberParser.parse('1ub')?.value
        expect(v?.maxBitSize).toBe(8);
        expect(v?.num()).toBe(1);
        expect(v?.signed).toBe(false);
    });

    it('parses unsigned long', () => {
        const v =  numberParser.parse('1ul')?.value
        expect(v?.maxBitSize).toBe(64);
        expect(v?.num()).toBe(1);
        expect(v?.signed).toBe(false);
    });

    it('parses byte', () => {
        const v =  numberParser.parse('1b')?.value
        expect(v?.maxBitSize).toBe(8);
        expect(v?.num()).toBe(1);

        //var v2 =  numberParser.parse('1i16')?.value
        //expect(v2?.num()).toEqual(v?.num());
    });

    it('allows negative unsigned for the sake of cimplicity', () => {
        
        const ubyte = numberParser.parse("-1ub").value;
        expect(ubyte.num()).toBe(UINT8_MAX_VALUE);
        expect(ubyte.maxBitSize).toBe(8);

        const ushort = numberParser.parse("-1us").value;
        expect(ushort.num()).toBe(UINT16_MAX_VALUE);
        expect(ushort.maxBitSize).toBe(16);

        const uint = numberParser.parse("-1u").value;
        expect(uint.num()).toBe(UINT32_MAX_VALUE);
        expect(uint.maxBitSize).toBe(32);

        const ulong = numberParser.parse("-1ul").value;
        expect(ulong.value).toBe(UINT64_MAX_VALUE);
        expect(ulong.maxBitSize).toBe(64);
    });

    describe('digit separator', () => {

        // Inputs that JavaScript also accepts as numeric literals.
        it.each([
            ['1_000', '1000', 'dec'],
            ['1_000_000', '1000000', 'dec'],
            ['1_2_3', '123', 'dec'],
            ['0xff_ff', '65535', 'hex'],
            ['0xdead_beef', '3735928559', 'hex'],
            ['0b1111_0000', '240', 'bin'],
            ['0b1_0_1', '5', 'bin'],
        ])('parses %s as %s', (input, expected, base) => {
            const n = numberParser.parse(input);
            expect(n.value.toString()).toBe(expected);
            expect(n.value.toString()).toBe(String(eval(input)));
            expect(n.base).toBe(base);
            expect(n.input).toBe(input);
        });

        // C# accepts these, JavaScript does not, so there is no engine check.
        it.each([
            ['1__000', '1000'],
            ['1___0', '10'],
            ['0x_ff', '255'],
            ['0x__f_f', '255'],
            ['0b_1111', '15'],
            ['0b__1_1', '3'],
        ])('parses %s as %s', (input, expected) => {
            expect(numberParser.parse(input).value.toString()).toBe(expected);
        });

        it('works with negative numbers', () => {
            expect(numberParser.parse('-1_000').value.toString()).toBe('-1000');
            expect(numberParser.parse('-1_000').value.toString()).toBe(String(eval('-1_000')));
            expect(numberParser.parse('-0x_f_f').value.toString()).toBe('-255');
            expect(numberParser.parse('-0b1_0').value.toString()).toBe('-2');
        });

        it('works with type suffixes', () => {
            const long = numberParser.parse('1_000l').value;
            expect(long.toString()).toBe('1000');
            expect(long.maxBitSize).toBe(64);

            const ubyte = numberParser.parse('2_5_5ub').value;
            expect(ubyte.toString()).toBe('255');
            expect(ubyte.maxBitSize).toBe(8);
            expect(ubyte.signed).toBe(false);

            const negativeUbyte = numberParser.parse('-1_0ub').value;
            expect(negativeUbyte.toString()).toBe('246');
            expect(negativeUbyte.maxBitSize).toBe(8);

            const short = numberParser.parse('0x7f_ffs').value;
            expect(short.toString()).toBe('32767');
            expect(short.maxBitSize).toBe(16);
        });

        it('picks the bit size from the value without separators', () => {
            const int32Max = numberParser.parse('2_147_483_647').value;
            expect(int32Max.toString()).toBe('2147483647');
            expect(int32Max.maxBitSize).toBe(32);

            const aboveInt32 = numberParser.parse('2_147_483_648').value;
            expect(aboveInt32.toString()).toBe('2147483648');
            expect(aboveInt32.maxBitSize).toBe(64);

            const uint32Max = numberParser.parse('4_294_967_295u').value;
            expect(uint32Max.toString()).toBe('4294967295');
            expect(uint32Max.maxBitSize).toBe(32);

            const int64Max = numberParser.parse('9_223_372_036_854_775_807').value;
            expect(int64Max.toString()).toBe('9223372036854775807');
            expect(int64Max.toString()).toBe(String(eval('9_223_372_036_854_775_807n')));
            expect(int64Max.maxBitSize).toBe(64);
        });

        it.each([
            '_', '_1', '1_', '1000_', '_1000', '1_000_', '-_1', '_-1',
            '0_x1', '0x_', '0x1_', '0b_', '0b1_', '0b_2', '0x_g',
            '1_l', '1_000_l', '1_u', '1u_', '1_ul', '0xff_ub',
        ])('rejects %s', (input) => {
            expect(numberParser.caseParse(input)).toBe(false);
            expect(() => numberParser.parse(input)).toThrowError(input + ' is not a number');
        });
    });
});
