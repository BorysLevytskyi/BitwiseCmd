import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('decimal on the right', () => {

    beforeAll(async () => {
        await MainPage.open(['-annotate:off', '-em:on']);
    });

    afterAll(async () => await MainPage.executeExpression('-decright:off'));

    it('is off by default: a typed base-10 number is the label and its hex is on the right', async () => {
        await assertOperation('5 | 12', [
            ["5", "00000101", "0x5"],
            ["|", "12", "00001100", "0xc"],
            ["=", "13", "00001101", "0xd"]
        ]);
    });

    it('shows hex as the label and base-10 on the right when base-10 is typed', async () => {
        await MainPage.executeExpression('-decright:on');

        await assertOperation('5 | 12', [
            ["0x5", "00000101", "5"],
            ["|", "0xc", "00001100", "12"],
            ["=", "0xd", "00001101", "13"]
        ]);
    });

    it('leaves a typed hex number as it is', async () => {
        await MainPage.executeExpression('-decright:on');

        await assertOperation('0x2a', [["0x2a", "00101010", "42"]]);
    });

    it('is turned on and off in settings', async () => {
        await MainPage.executeExpression('-decright:off');

        await $('.settings-button button').click();
        const toggle = await $('#settings [data-setting="decimal-on-right"]');
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await $('.settings-button button').click();

        await assertOperation('7', [["0x7", "00000111", "7"]]);

        await $('.settings-button button').click();
        const reopened = await $('#settings [data-setting="decimal-on-right"]');
        await reopened.click();
        await expect(reopened).toHaveAttribute('aria-pressed', 'false');
        await $('.settings-button button').click();

        await assertOperation('7', [["7", "00000111", "0x7"]]);
    });
});
