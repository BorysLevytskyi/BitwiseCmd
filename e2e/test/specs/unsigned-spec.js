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
});
