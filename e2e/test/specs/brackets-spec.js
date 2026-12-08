import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- checks results after groups are opened and closed, which cannot be retyped with assertOperation
import { assertOperation, assertExpressionResult } from '../utils/assertions.js';

// A part in brackets on the right of an operator is shown as a group: one row with its value,
// then the steps that compute it. The group's own "=" row is left out, since the group row shows that value.

describe('brackets: non-annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('computes a part in brackets first: 12&(5|3) => 7 then 4', async () => {
        await assertOperation('12&(5|3)', [
            { label: '12', bin: '00001100' },
            { sign: '&', label: '(5|3)', bin: '00000111' },
            { label: '5', bin: '00000101' },
            { sign: '|', label: '3', bin: '00000011' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);
    });

    it('computes arithmetic in brackets first: 1+(2*3) => 6 then 7', async () => {
        await assertOperation('1+(2*3)', [
            { label: '1', bin: '00000001' },
            { sign: '+', label: '(2*3)', bin: '00000110' },
            { label: '2', bin: '00000010' },
            { sign: '*', label: '3', bin: '00000011' },
            { sign: '=', label: '7', bin: '00000111' }
        ]);
    });

    it('nests groups: (12&10)|(5^(3&6)) => 15', async () => {
        await assertOperation('(12 & 10) | (5 ^ (3 & 6))', [
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '(5^(3&6))', bin: '00000111' },
            { label: '5', bin: '00000101' },
            { sign: '^', label: '(3&6)', bin: '00000010' },
            { label: '3', bin: '00000011' },
            { sign: '&', label: '6', bin: '00000110' },
            { sign: '=', label: '15', bin: '00001111' }
        ]);
    });

    it('shows brackets that do not change the order without a group: (12&10)|1', async () => {
        await assertOperation('(12&10)|1', [
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '1', bin: '00000001' },
            { sign: '=', label: '9', bin: '00001001' }
        ]);
    });

    it('computes a shift amount in brackets first: 1<<(1+2) => 3 then 8', async () => {
        await assertOperation('1<<(1+2)', [
            { label: '1', bin: '00000001' },
            { sign: '<<', label: '(1+2)', bin: '00000011' },
            { label: '1', bin: '00000001' },
            { sign: '+', label: '2', bin: '00000010' },
            { sign: '=', label: '8', bin: '00001000' }
        ]);
    });

    it('accepts a negative number in brackets: 10-(-3) => 13', async () => {
        await assertOperation('10-(-3)', [
            { label: '10', bin: '00001010' },
            { sign: '-', label: '-3', bin: '11111101' },
            { sign: '=', label: '13', bin: '00001101' }
        ]);
    });

    it('hides and shows the steps of a group when its row is clicked', async () => {
        await MainPage.executeExpression('12&(5|3)');

        await MainPage.toggleGroup('(5|3)');
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '(5|3)', bin: '00000111' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);

        await MainPage.toggleGroup('(5|3)');
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '(5|3)', bin: '00000111' },
            { label: '5', bin: '00000101' },
            { sign: '|', label: '3', bin: '00000011' },
            { sign: '=', label: '4', bin: '00000100' }
        ]);
    });

    it('hides groups inside a closed group', async () => {
        await MainPage.executeExpression('(12&10)|(5^(3&6))');

        await MainPage.toggleGroup('(3&6)');
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '(5^(3&6))', bin: '00000111' },
            { label: '5', bin: '00000101' },
            { sign: '^', label: '(3&6)', bin: '00000010' },
            { sign: '=', label: '15', bin: '00001111' }
        ]);

        await MainPage.toggleGroup('(5^(3&6))');
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '(5^(3&6))', bin: '00000111' },
            { sign: '=', label: '15', bin: '00001111' }
        ]);
    });

    it('collapses and expands all groups from the result header', async () => {
        await MainPage.executeExpression('(12&10)|(5^(3&6))');

        await MainPage.toggleAllGroups();
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '(5^(3&6))', bin: '00000111' },
            { sign: '=', label: '15', bin: '00001111' }
        ]);

        await MainPage.toggleAllGroups();
        await assertExpressionResult([
            { label: '12', bin: '00001100' },
            { sign: '&', label: '10', bin: '00001010' },
            { sign: '=', label: '8', bin: '00001000' },
            { sign: '|', label: '(5^(3&6))', bin: '00000111' },
            { label: '5', bin: '00000101' },
            { sign: '^', label: '(3&6)', bin: '00000010' },
            { label: '3', bin: '00000011' },
            { sign: '&', label: '6', bin: '00000110' },
            { sign: '=', label: '15', bin: '00001111' }
        ]);
    });

    it('recalculates a group when a bit in it is flipped', async () => {
        await MainPage.executeExpression('8|(1&3)');

        // Row 3 is "1" inside the group; flipping its last bit makes it 0.
        await MainPage.flipBit(8, 3);

        await assertExpressionResult([
            { label: '8', bin: '00001000' },
            { sign: '|', label: '(0&3)', bin: '00000000' },
            { label: '0', bin: '00000000' },
            { sign: '&', label: '3', bin: '00000011' },
            { sign: '=', label: '8', bin: '00001000' }
        ]);
    });

    for (const [input, message] of [
        ['1+(2*3', 'Opening bracket at position 3 is not closed'],
        ['1+2)', 'Closing bracket at position 4 has no opening bracket'],
        ['1|()', 'Operand is missing before ) at position 4'],
        ['2(3)', 'Operator is missing before (3)'],
    ]) {
        it(`reports an error for ${input}`, async () => {
            await MainPage.executeExpression(input);

            const errors = await MainPage.getErrors();
            await expect(errors.length).toBe(1);
            await expect(await errors[0].getText()).toContain(message);
        });
    }
});

describe('brackets: annotated', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
        await MainPage.executeExpression('-em:on');
    });

    afterAll(async () => {
        await MainPage.executeExpression('-annotate:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('computes a part in brackets first with 32-bit numbers', async () => {
        await assertOperation('12&(5|3)', [
            { label: '12', bin: '00000000000000000000000000001100' },
            { sign: '&', label: '(5|3)', bin: '00000000000000000000000000000111' },
            { label: '5', bin: '00000000000000000000000000000101' },
            { sign: '|', label: '3', bin: '00000000000000000000000000000011' },
            { sign: '=', label: '4', bin: '00000000000000000000000000000100' }
        ]);
    });

    it('converts a group to the type of the other operand: 1l|(2&3)', async () => {
        await assertOperation('1l|(2&3)', [
            { label: '1', bin: '0000000000000000000000000000000000000000000000000000000000000001' },
            { sign: '|', label: '(2&3)', bin: '0000000000000000000000000000000000000000000000000000000000000010' },
            { label: '2', bin: '0000000000000000000000000000000000000000000000000000000000000010' },
            { sign: '&', label: '3', bin: '0000000000000000000000000000000000000000000000000000000000000011' },
            { sign: '=', label: '3', bin: '0000000000000000000000000000000000000000000000000000000000000011' }
        ]);
    });
});
