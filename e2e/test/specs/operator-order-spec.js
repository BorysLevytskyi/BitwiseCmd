import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('operator order setting', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterAll(async () => {
        // The choice is saved, so leave the default for other specs.
        await MainPage.executeExpression('-precedence:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it('applies operators left to right by default', async () => {
        await assertOperation('2+3*4', [
            { label: '2', bin: '00000010' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '5', bin: '00000101' },
            { sign: '*', label: '4', bin: '00000100' },
            { sign: '=', label: '20', bin: '00010100' }
        ]);

        await assertOperatorOrderInfo('Applied left to right', '(2+3)*4');
    });

    it('applies operators by C precedence when turned on in settings', async () => {
        await MainPage.executeExpression('settings');
        const toggle = await $('[data-setting="c-precedence"]');
        await expect(await toggle.getAttribute('aria-pressed')).toBe('false');
        await toggle.click();
        await expect(await toggle.getAttribute('aria-pressed')).toBe('true');
        await MainPage.executeExpression('settings');

        await assertOperation('2+3*4', [
            { label: '2', bin: '00000010' },
            { sign: '+', label: '(3*4)', bin: '00001100' },
            { label: '3', bin: '00000011' },
            { sign: '*', label: '4', bin: '00000100' },
            { sign: '=', label: '14', bin: '00001110' }
        ]);

        await assertOperatorOrderInfo('Applied C precedence', '2+(3*4)');
    });

    it('computes brackets first with C precedence', async () => {
        await assertOperation('(2+3)*4', [
            { label: '2', bin: '00000010' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '5', bin: '00000101' },
            { sign: '*', label: '4', bin: '00000100' },
            { sign: '=', label: '20', bin: '00010100' }
        ]);
    });
});

/** Checks the tooltip of the icon in the result's header that tells how the operators were grouped. */
async function assertOperatorOrderInfo(header, grouping) {
    const info = await $('.result [data-test-name="operator-order-info"]');
    await expect(await info.$('.tooltip-header').getProperty('textContent')).toBe(header);
    await expect(await info.$('.grouping').getProperty('textContent')).toBe(grouping);
}
