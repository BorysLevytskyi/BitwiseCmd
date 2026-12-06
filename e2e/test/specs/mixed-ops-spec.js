import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation, assertExpressionResult as assertExpressionResultRows } from '../utils/assertions.js';

describe('mixed operations: left-to-right evaluation', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('ignores precedence: 2+3*4 => 5 then 20', async () => {
        await assertOperation('2+3*4', [
            { label: '2', bin: '00000010' },
            { sign: '+', label: '3', bin: '00000011' },
            { sign: '=', label: '5', bin: '00000101' },
            { sign: '*', label: '4', bin: '00000100' },
            { sign: '=', label: '20', bin: '00010100' }
        ]);
    });

    it('mixes arithmetic and bitwise: 1+2|4 => 3 then 7', async () => {
        await assertOperation('1+2|4', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '3', bin: '00000011' },
            { sign: '|', label: '4', bin: '00000100' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('unary then arithmetic: ~1+2 => -2 then 0', async () => {
        await assertOperation('~1+2', [
            { sign: '~', label: '1', bin: '00000001' },
            { sign: '=', label: '-2', bin: '11111110' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '0', bin: '00000000' }
        ]);
    });

    it('division then bitwise AND: 20/2&7 => 10 then 2', async () => {
        await assertOperation('20/2&7', [
            { label: '20', bin: '00010100' },
            { sign: '/', label: '2', bin: '00000010' },
            { sign: '=', label: '10', bin: '00001010' },
            { sign: '&', label: '7', bin: '00000111' },
            { sign: '=', label: '2', bin: '00000010' }
        ]);
    });

    it('XOR then subtraction: 8^3-1 => 11 then 10', async () => {
        await assertOperation('8^3-1', [
            { label: '8', bin: '00001000' },
            { sign: '^', label: '3', bin: '00000011' },
            { sign: '=', label: '11', bin: '00001011' },
            { sign: '-', label: '1', bin: '00000001' },
            { sign: '=', label: '10', bin: '00001010' }
        ]);
    });

    it('shift and mix: 1+2<<1|1 => 3 then 6 then 7', async () => {
        await assertOperation('1+2<<1|1', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '3', bin: '00000011' },
            { sign: '<<1', label: '6', bin: '00000110' },
            { sign: '|', label: '1', bin: '00000001' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('computes a part in brackets first: 1+(2*3) => 6 then 7', async () => {
        await assertOperation('1+(2*3)', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '(2*3)', bin: '00000110' },
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('hides the steps of a part in brackets when its row is clicked', async () => {
        await assertOperation('1+(2*3)', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '(2*3)', bin: '00000110' },
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);

        await MainPage.click('button.group-toggle');

        await assertExpressionResultRows([
            { label: '1', bin: '00000001' },
            { sign: '+', label: '(2*3)', bin: '00000110' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('reports a bracket that is not closed', async () => {
        await MainPage.executeExpression('1+(2*3');
        const errors = await MainPage.getErrors();
        await expect(errors.length).toBeGreaterThan(0);
    });
});
