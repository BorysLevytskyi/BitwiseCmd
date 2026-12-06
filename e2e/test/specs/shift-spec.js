import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

// https://github.com/BorysLevytskyi/BitwiseCmd/issues/108
// A shift by a negative count uses only the low bits of the count, as JavaScript and x86 do:
// for a 32-bit number 1<<-1 is 1<<31.
// Without annotation, all rows of an expression are as wide as its widest number.

describe('shift by a negative count: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('shifts left: 1<<-1 => -2147483648', async () => {
        await assertOperation('1<<-1', [
            { label: '1', bin: '00000000000000000000000000000001', other: '0x1' },
            { sign: '<<-1', label: '-2147483648', bin: '10000000000000000000000000000000', other: '-0x80000000' }
        ]);
    });

    it('shifts left by a count below -32: 1<<-33 => -2147483648', async () => {
        await assertOperation('1<<-33', [
            { label: '1', bin: '00000000000000000000000000000001', other: '0x1' },
            { sign: '<<-33', label: '-2147483648', bin: '10000000000000000000000000000000', other: '-0x80000000' }
        ]);
    });

    it('shifts right: 8>>-1 => 0', async () => {
        await assertOperation('8>>-1', [
            { label: '8', bin: '00001000', other: '0x8' },
            { sign: '>>-1', label: '0', bin: '00000000', other: '0x0' }
        ]);
    });

    it('shifts right ignoring the sign: -8>>>-1 => 1', async () => {
        await assertOperation('-8>>>-1', [
            { label: '-8', bin: '11111000', other: '-0x8' },
            { sign: '>>>-1', label: '1', bin: '00000001', other: '0x1' }
        ]);
    });

    it('shifts by a negative count computed in brackets: 1<<(1-2) => -2147483648', async () => {
        await assertOperation('1<<(1-2)', [
            { label: '1', bin: '00000000000000000000000000000001' },
            { sign: '<<', label: '(1-2)', bin: '11111111111111111111111111111111' },
            { label: '1', bin: '00000000000000000000000000000001' },
            { sign: '-', label: '2', bin: '00000000000000000000000000000010' },
            { sign: '=', label: '-2147483648', bin: '10000000000000000000000000000000' }
        ]);
    });
});
