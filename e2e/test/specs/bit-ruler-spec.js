import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- existing test written before this rule; move it to assertOperation when touched
import { assertExpressionResult } from '../utils/assertions.js';

/** Bit positions in the ruler of the latest result, left to right. */
async function rulerPositions() {
    const numbers = await $('.result').$$('tr.bit-ruler .bit-number');
    return Promise.all(Array.from(numbers).map((n) => n.getText()));
}

describe('bit ruler', () => {

    beforeAll(async () => {
        await MainPage.open(['-annotate:off', '-em:off']);
    });

    afterAll(async () => await MainPage.executeExpression('-ruler:off'));

    it('shows the position of each bit above the result, and the result is read without it', async () => {
        await MainPage.executeExpression('-ruler:on');
        await MainPage.executeExpression('5 | 12');

        expect(await rulerPositions()).toEqual(['3', '2', '1', '0']);
        await assertExpressionResult([
            ["5", "0101", "0x5"],
            ["|", "12", "1100", "0xc"],
            ["=", "13", "1101", "0xd"]
        ]);
    });

    it('is turned off and on in settings', async () => {
        await MainPage.executeExpression('-ruler:on');
        await MainPage.executeExpression('200 ^ 85');
        expect(await rulerPositions()).toEqual(['7', '6', '5', '4', '3', '2', '1', '0']);

        await $('.settings-button button').click();
        const toggle = await $('#settings [data-setting="bit-ruler"]');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await expect($('.result tr.bit-ruler')).not.toBeExisting();

        await toggle.click();
        await expect($('.result tr.bit-ruler')).toBeExisting();

        await $('.settings-button button').click();
    });
});
