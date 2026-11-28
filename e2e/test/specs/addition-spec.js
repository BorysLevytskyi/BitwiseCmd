import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

describe('addition: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('adds small integers', async () => {
        await assertOperation('1+2', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '3', bin: '00000011' }
        ]);
    });

    it('adds hex and decimal', async () => {
        await assertOperation('0x2+3', [
            { label: '0x2', bin: '00000010' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '5', bin: '00000101' }
        ]);
    });

    it('adds binary literals', async () => {
        await assertOperation('0b10+0b11', [
            { label: '2', bin: '00000010' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '5', bin: '00000101' }
        ]);
    });

    it('handles negative plus positive to zero', async () => {
        await assertOperation('-1+1', [
            { label: '-1', bin: '11111111' },
            { sign: '+', label: '1', bin: '00000001' },
            { sign: '=', label: '0', bin: '00000000' }
        ]);
    });

    it('chains multiple additions', async () => {
        await assertOperation('1+2+3', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '3', bin: '00000011' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '6', bin: '00000110' }
        ]);
    });
});

describe('addition: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('adds small integers with 32-bit width', async () => {
        await assertOperation('1+2', [
            { label: '1', bin: '00000000000000000000000000000001' },
            { sign: '+', label: '2', bin: '00000000000000000000000000000010' },
            { sign: '=', label: '3', bin: '00000000000000000000000000000011' }
        ]);
    });

    it('adds binary literals with 32-bit width', async () => {
        await assertOperation('0b10+0b11', [
            { label: '2', bin: '00000000000000000000000000000010' },
            { sign: '+', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '5', bin: '00000000000000000000000000000101' }
        ]);
    });
});

