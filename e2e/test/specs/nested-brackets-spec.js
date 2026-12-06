import { MainPage } from '../pageobjects/main.page.js';
import { assertOperation } from '../utils/assertions.js';

// Brackets nested three deep, mixing bitwise and arithmetic operators, in both operator orders.
// A part in brackets on the right of an operator is shown as a group: one row with its value, then
// the steps that compute it, without the group's own "=" row. A part in brackets on the left is
// computed first and its steps are shown in line.
//
// 13 & (12|(3^5))    = 13 & 14         = 12
// (1<<(2+1)) - 2     = 8 - 2           = 6
// Left to right:     (12 + 6) * 2      = 36
// C precedence:      12 + (6 * 2)      = 24

const EXPRESSION = '(13 & (12 | (3 ^ 5))) + ((1 << (2 + 1)) - 2) * 2';

describe('nested brackets: left to right', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
        await MainPage.executeExpression('-precedence:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it(`computes ${EXPRESSION} => 36`, async () => {
        await assertOperation(EXPRESSION, [
            { label: '13', bin: '00001101' },
            { sign: '&', label: '(12|(3^5))', bin: '00001110' },
            { label: '12', bin: '00001100' },
            { sign: '|', label: '(3^5)', bin: '00000110' },
            { label: '3', bin: '00000011' },
            { sign: '^', label: '5', bin: '00000101' },
            { sign: '=', label: '12', bin: '00001100' },
            { sign: '+', label: '((1<<(2+1))-2)', bin: '00000110' },
            { label: '1', bin: '00000001' },
            { sign: '<<', label: '(2+1)', bin: '00000011' },
            { label: '2', bin: '00000010' },
            { sign: '+', label: '1', bin: '00000001' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '-', label: '2', bin: '00000010' },
            { sign: '=', label: '18', bin: '00010010' },
            { sign: '*', label: '2', bin: '00000010' },
            { sign: '=', label: '36', bin: '00100100' }
        ]);
    });
});

describe('nested brackets: C precedence', () => {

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

    it(`computes ${EXPRESSION} => 24`, async () => {
        // "* 2" binds tighter than "+", so the right side becomes one group: ((1<<(2+1))-2)*2.
        await assertOperation(EXPRESSION, [
            { label: '13', bin: '00001101' },
            { sign: '&', label: '(12|(3^5))', bin: '00001110' },
            { label: '12', bin: '00001100' },
            { sign: '|', label: '(3^5)', bin: '00000110' },
            { label: '3', bin: '00000011' },
            { sign: '^', label: '5', bin: '00000101' },
            { sign: '=', label: '12', bin: '00001100' },
            { sign: '+', label: '(((1<<(2+1))-2)*2)', bin: '00001100' },
            { label: '1', bin: '00000001' },
            { sign: '<<', label: '(2+1)', bin: '00000011' },
            { label: '2', bin: '00000010' },
            { sign: '+', label: '1', bin: '00000001' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '-', label: '2', bin: '00000010' },
            { sign: '=', label: '6', bin: '00000110' },
            { sign: '*', label: '2', bin: '00000010' },
            { sign: '=', label: '24', bin: '00011000' }
        ]);
    });
});
