import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('subtraction: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('subtracts small integers', async () => {
        await assertOperation('5-2', [
            { label: '5', bin: '00000101' },
            { sign: '-', label: '2', bin: '00000010' },
            { sign: '=', label: '3', bin: '00000011' }
        ]);
    });

    it('resulting negative value', async () => {
        await assertOperation('2-5', [
            { label: '2', bin: '00000010' },
            { sign: '-', label: '5', bin: '00000101' },
            { sign: '=', label: '-3', bin: '11111101' }
        ]);
    });

    it('hex and decimal mix', async () => {
        await assertOperation('0xa-3', [
            { label: '0xa', bin: '00001010' },
            { sign: '-', label: '3', bin: '00000011' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('binary literals', async () => {
        await assertOperation('0b11-0b01', [
            { label: '3', bin: '00000011' },
            { sign: '-', label: '1', bin: '00000001' },
            { sign: '=', label: '2', bin: '00000010' }
        ]);
    });

    it('chains multiple subtractions', async () => {
        await assertOperation('10-3-2', [
            { label: '10', bin: '00001010' },
            { sign: '-', label: '3', bin: '00000011' },
            { sign: '=', label: '7', bin: '00000111' },
            { sign: '-', label: '2', bin: '00000010' },
            { sign: '=', label: '5', bin: '00000101' }
        ]);
    });

    // https://github.com/BorysLevytskyi/BitwiseCmd/issues/107
    it('subtracts zero', async () => {
        await assertOperation('30-0', [
            { label: '30', bin: '00011110' },
            { sign: '-', label: '0', bin: '00000000' },
            { sign: '=', label: '30', bin: '00011110' }
        ]);
    });
});

describe('subtraction: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('subtracts small integers with 32-bit width', async () => {
        await assertOperation('5-2', [
            { label: '5', bin: '00000000000000000000000000000101' },
            { sign: '-', label: '2', bin: '00000000000000000000000000000010' },
            { sign: '=', label: '3', bin: '00000000000000000000000000000011' }
        ]);
    });

    it('negative result with 32-bit width', async () => {
        await assertOperation('2-5', [
            { label: '2', bin: '00000000000000000000000000000010' },
            { sign: '-', label: '5', bin: '00000000000000000000000000000101' },
            { sign: '=', label: '-3', bin: '11111111111111111111111111111101' }
        ]);
    });

    // https://github.com/BorysLevytskyi/BitwiseCmd/issues/107
    it('subtracts zero with 32-bit width', async () => {
        await assertOperation('30-0', [
            { label: '30', bin: '00000000000000000000000000011110' },
            { sign: '-', label: '0', bin: '00000000000000000000000000000000' },
            { sign: '=', label: '30', bin: '00000000000000000000000000011110' }
        ]);
    });
});

