import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('division: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('divides evenly', async () => {
        await assertOperation('6/3', [
            { label: '6', bin: '00000110' },
            { sign: '/', label: '3', bin: '00000011' },
            { sign: '=', label: '2', bin: '00000010' }
        ]);
    });

    it('binary literals', async () => {
        await assertOperation('0b1000/0b10', [
            { label: '8', bin: '00001000' },
            { sign: '/', label: '2', bin: '00000010' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);
    });

    it('negative divided by positive', async () => {
        await assertOperation('-6/3', [
            { label: '-6', bin: '11111010' },
            { sign: '/', label: '3', bin: '00000011' },
            { sign: '=', label: '-2', bin: '11111110' }
        ]);
    });

    it('zero divided by positive', async () => {
        await assertOperation('0/5', [
            { label: '0', bin: '00000000' },
            { sign: '/', label: '5', bin: '00000101' },
            { sign: '=', label: '0', bin: '00000000' }
        ]);
    });

    it('chains multiple divisions', async () => {
        await assertOperation('24/3/2', [
            { label: '24', bin: '00011000' },
            { sign: '/', label: '3', bin: '00000011' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '/', label: '2', bin: '00000010' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);
    });
});

describe('division: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('divides evenly with 32-bit width', async () => {
        await assertOperation('6/3', [
            { label: '6', bin: '00000000000000000000000000000110' },
            { sign: '/', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '2', bin: '00000000000000000000000000000010' }
        ]);
    });

    it('negative divided by positive with 32-bit width', async () => {
        await assertOperation('-6/3', [
            { label: '-6', bin: '11111111111111111111111111111010' },
            { sign: '/', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '-2', bin: '11111111111111111111111111111110' }
        ]);
    });
});

