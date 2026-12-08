import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

// "_" separates digits of a number, as in C#: 1_000_000 is 1000000.
describe('digit separator', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('separates digits of a decimal number', async () => {
        await assertOperation('1_000_000', [
            { label: '1000000', bin: '000011110100001001000000', other: '0xf4240' }
        ]);
    });

    it('separates digits of a hex number', async () => {
        await assertOperation('0xff_ff', [
            { label: '0xffff', bin: '1111111111111111', other: '65535' }
        ]);
    });

    it('separates digits of a binary number', async () => {
        await assertOperation('0b1111_0000', [
            { label: '240', bin: '11110000', other: '0xf0' }
        ]);
    });

    it('allows a separator right after the 0x and 0b prefixes', async () => {
        await assertOperation('0x_ff 0b_1111', [
            { label: '0xff', bin: '11111111', other: '255' },
            { label: '15', bin: '00001111', other: '0xf' }
        ]);
    });

    it('allows several separators in a row', async () => {
        await assertOperation('1__000', [
            { label: '1000', bin: '0000001111101000', other: '0x3e8' }
        ]);
    });

    it('works in a list of numbers', async () => {
        await assertOperation('1_000 0x1_0', [
            { label: '1000', bin: '0000001111101000', other: '0x3e8' },
            { label: '0x10', bin: '0000000000010000', other: '16' }
        ]);
    });

    it('works in an operation', async () => {
        await assertOperation('1_000|0b1_0000', [
            { label: '1000', bin: '0000001111101000' },
            { sign: '|', label: '16', bin: '0000000000010000' },
            { sign: '=', label: '1016', bin: '0000001111111000' }
        ]);
    });

    it('works with negative numbers and type suffixes', async () => {
        await assertOperation('-1_000+2_000l', [
            { label: '-1000', bin: '1111110000011000' },
            { sign: '+', label: '2000', bin: '0000011111010000' },
            { sign: '=', label: '1000', bin: '0000001111101000' }
        ]);
    });

    for (const input of ['_1000', '1000_', '1_000_l', '0x_', '1_000|_1']) {
        it(`reports an error for a misplaced separator in ${input}`, async () => {
            await MainPage.executeExpression(input);

            const errors = await MainPage.getErrors();
            await expect(errors.length).toBe(1);
        });
    }
});
