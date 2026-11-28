import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('multiplication: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('multiplies small integers', async () => {
        await assertOperation('2*3', [
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '6', bin: '00000110' }
        ]);
    });

    it('multiplies binary literals', async () => {
        await assertOperation('0b10*0b11', [
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '6', bin: '00000110' }
        ]);
    });

    it('negative times positive', async () => {
        await assertOperation('-2*3', [
            { label: '-2', bin: '11111110' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '-6', bin: '11111010' }
        ]);
    });

    it('zero property', async () => {
        await assertOperation('0*123', [
            { label: '0', bin: '00000000' },
            { sign: '*', label: '123', bin: '01111011' },
            { sign: '=', label: '0', bin: '00000000' }
        ]);
    });

    it('chains multiple multiplications', async () => {
        await assertOperation('2*3*4', [
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '6', bin: '00000110' },
            { sign: '*', label: '4', bin: '00000100' },
            { sign: '=', label: '24', bin: '00011000' }
        ]);
    });
});

describe('multiplication: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('multiplies small integers with 32-bit width', async () => {
        await assertOperation('2*3', [
            { label: '2', bin: '00000000000000000000000000000010' },
            { sign: '*', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '6', bin: '00000000000000000000000000000110' }
        ]);
    });

    it('negative times positive with 32-bit width', async () => {
        await assertOperation('-2*3', [
            { label: '-2', bin: '11111111111111111111111111111110' },
            { sign: '*', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '-6', bin: '11111111111111111111111111111010' }
        ]);
    });
});

