import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

// https://github.com/BorysLevytskyi/BitwiseCmd/issues/72
// An operation on two unsigned numbers gives an unsigned result,
// so a result with the highest bit set is a large positive number, not a negative one.

describe('unsigned operands: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('ors two unsigned 16-bit numbers', async () => {
        await assertOperation('0xd500us|0x0027us', [
            { label: '0xd500', bin: '1101010100000000', other: '54528' },
            { sign: '|', label: '0x27', bin: '0000000000100111', other: '39' },
            { sign: '=', label: '0xd527', bin: '1101010100100111', other: '54567' }
        ]);
    });

    it('adds two unsigned bytes', async () => {
        await assertOperation('200ub+50ub', [
            { label: '200', bin: '11001000', other: '0xc8' },
            { sign: '+', label: '50', bin: '00110010', other: '0x32' },
            { sign: '=', label: '250', bin: '11111010', other: '0xfa' }
        ]);
    });

    it('ands two unsigned 32-bit numbers', async () => {
        await assertOperation('4294967295u&4294967294u', [
            { label: '4294967295', bin: '11111111111111111111111111111111', other: '0xffffffff' },
            { sign: '&', label: '4294967294', bin: '11111111111111111111111111111110', other: '0xfffffffe' },
            { sign: '=', label: '4294967294', bin: '11111111111111111111111111111110', other: '0xfffffffe' }
        ]);
    });

    // Division reads unsigned operands as unsigned: their highest bit is not a sign.
    it('divides an unsigned byte with the highest bit set', async () => {
        await assertOperation('200ub/10ub', [
            { label: '200', bin: '11001000', other: '0xc8' },
            { sign: '/', label: '10', bin: '00001010', other: '0xa' },
            { sign: '=', label: '20', bin: '00010100', other: '0x14' }
        ]);
    });

    it('divides by an unsigned byte with the highest bit set', async () => {
        await assertOperation('100ub/200ub', [
            { label: '100', bin: '01100100', other: '0x64' },
            { sign: '/', label: '200', bin: '11001000', other: '0xc8' },
            { sign: '=', label: '0', bin: '00000000', other: '0x0' }
        ]);
    });

    it('divides unsigned bytes that both have the highest bit set', async () => {
        await assertOperation('255ub/128ub', [
            { label: '255', bin: '11111111', other: '0xff' },
            { sign: '/', label: '128', bin: '10000000', other: '0x80' },
            { sign: '=', label: '1', bin: '00000001', other: '0x1' }
        ]);
    });
});

describe('unsigned operands: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('xors two unsigned bytes', async () => {
        await assertOperation('0xf0ub^0x0fub', [
            { label: '0xf0', bin: '11110000', other: '240' },
            { sign: '^', label: '0xf', bin: '00001111', other: '15' },
            { sign: '=', label: '0xff', bin: '11111111', other: '255' }
        ]);
    });

    it('divides unsigned 32-bit numbers', async () => {
        await assertOperation('4294967295u/10u', [
            { label: '4294967295', bin: '11111111111111111111111111111111', other: '0xffffffff' },
            { sign: '/', label: '10', bin: '00000000000000000000000000001010', other: '0xa' },
            { sign: '=', label: '429496729', bin: '00011001100110011001100110011001', other: '0x19999999' }
        ]);
    });

    it('divides unsigned 64-bit numbers', async () => {
        await assertOperation('18446744073709551615ul/10ul', [
            { label: '18446744073709551615', bin: '1'.repeat(64), other: '0xffffffffffffffff' },
            { sign: '/', label: '10', bin: '0'.repeat(60) + '1010', other: '0xa' },
            { sign: '=', label: '1844674407370955161', bin: '0001' + '1001'.repeat(15), other: '0x1999999999999999' }
        ]);
    });
});
