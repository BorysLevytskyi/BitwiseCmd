import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('remainder: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('computes the remainder', async () => {
        await assertOperation('7%3', [
            { label: '7', bin: '00000111' },
            { sign: '%', label: '3', bin: '00000011' },
            { sign: '=', label: '1', bin: '00000001' }
        ]);
    });

    it('is zero when divisible', async () => {
        await assertOperation('6%3', [
            { label: '6', bin: '00000110' },
            { sign: '%', label: '3', bin: '00000011' },
            { sign: '=', label: '0', bin: '00000000' }
        ]);
    });

    it('hex and binary literals', async () => {
        await assertOperation('0xff%0b1000', [
            { label: '0xff', bin: '11111111' },
            { sign: '%', label: '8', bin: '00001000' },
            { sign: '=', label: '0x7', bin: '00000111' }
        ]);
    });

    it('takes the sign of the dividend when it is negative', async () => {
        await assertOperation('-7%3', [
            { label: '-7', bin: '11111001' },
            { sign: '%', label: '3', bin: '00000011' },
            { sign: '=', label: '-1', bin: '11111111' }
        ]);
    });

    it('takes the sign of the dividend when the divisor is negative', async () => {
        await assertOperation('7%-3', [
            { label: '7', bin: '00000111' },
            { sign: '%', label: '-3', bin: '11111101' },
            { sign: '=', label: '1', bin: '00000001' }
        ]);
    });

    it('chains left to right with other operators', async () => {
        await assertOperation('17%5|8', [
            { label: '17', bin: '00010001' },
            { sign: '%', label: '5', bin: '00000101' },
            { sign: '=', label: '2', bin: '00000010' },
            { sign: '|', label: '8', bin: '00001000' },
            { sign: '=', label: '10', bin: '00001010' }
        ]);
    });

    it('reports an error for remainder by zero', async () => {
        await MainPage.executeExpression('5%0');

        const errors = await MainPage.getErrors();
        await expect(errors.length).toBe(1);
        await expect(await errors[0].getText()).toContain('Division by zero');
    });
});

describe('remainder: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('computes the remainder with 32-bit width', async () => {
        await assertOperation('7%3', [
            { label: '7', bin: '00000000000000000000000000000111' },
            { sign: '%', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '1', bin: '00000000000000000000000000000001' }
        ]);
    });

    it('negative dividend with 32-bit width', async () => {
        await assertOperation('-7%3', [
            { label: '-7', bin: '11111111111111111111111111111001' },
            { sign: '%', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '-1', bin: '11111111111111111111111111111111' }
        ]);
    });
});

describe('remainder: C precedence', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
        await MainPage.executeExpression('-precedence:on');
    });

    afterAll(async () => {
        // The choice is saved, so leave the default for other specs.
        await MainPage.executeExpression('-precedence:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it('binds as tightly as multiplication', async () => {
        await assertOperation('1+7%4', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '(7%4)', bin: '00000011' },
            { label: '7', bin: '00000111' },
            { sign: '%', label: '4', bin: '00000100' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);
    });
});
