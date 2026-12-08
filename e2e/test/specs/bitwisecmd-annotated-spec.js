import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- checks results after bit flips, which cannot be retyped with assertOperation
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';

describe('when anottated types are enabled |', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:on');
    })

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('conversion of diffrent types', async () => {
        await assertOperation('-2147483649l^4294967295u',
            [
                ["-2147483649", "1111111111111111111111111111111101111111111111111111111111111111", "-0x80000001"],
                ["^", "4294967295", "0000000000000000000000000000000011111111111111111111111111111111", "0xffffffff"],
                ["=", "-2147483648", "1111111111111111111111111111111110000000000000000000000000000000","-0x80000000"]
            ]);
    });

    it('should support nested not operations', async () => {
        await assertOperation(
            '~3|~213&~12^~223',
            [
                ['~', '3', '00000000000000000000000000000011', '0x3'],
                ['=', '-4', '11111111111111111111111111111100', '-0x4'],
                ['|', '~213', '11111111111111111111111100101010', '-214'],
                ['=', '-2', '11111111111111111111111111111110', '-0x2'],
                ['&', '~12', '11111111111111111111111111110011', '-13'],
                ['=', '-14', '11111111111111111111111111110010', '-0xe'],
                ['^', '~223', '11111111111111111111111100100000', '-224'],
                ['=', '210', '00000000000000000000000011010010', '0xd2']
            ]
        )
    });

    
    it('list of large numbers', async () => {
        await assertOperation('-9147483649l -3147483648l',
            [
                ["-9147483649", "1111111111111111111111111111110111011110110001000111100111111111", "-0x2213b8601"],
                ["-3147483648", "1111111111111111111111111111111101000100011001010011011000000000", "-0xbb9aca00"],
            ]);
    });

    it('should do multiple operand expression', async () => {

        await assertOperation(
            '1|2|4<<0x1|~2',
            [
                ['1', '00000000000000000000000000000001', '0x1'],
                ['|', '2', '00000000000000000000000000000010', '0x2'],
                ['=', '3', '00000000000000000000000000000011', '0x3'],
                ['|', '4', '00000000000000000000000000000100', '0x4'],
                ['=', '7', '00000000000000000000000000000111', '0x7'],
                ['<<0x1', '0xe', '00000000000000000000000000001110', '14'],
                ['|', '~2', '11111111111111111111111111111101', '-3'],
                ['=', '-1', '11111111111111111111111111111111', '-0x1']
            ]);
    });


    it('promotes 32-bit to 64-bit', async () => {
        await MainPage.executeExpression('-1 -1L');
        await assertExpressionResult([
                ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1'],
                ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);
        await MainPage.flipBit(33);
        await assertExpressionResult([
            ["2147483647", '0000000000000000000000000000000001111111111111111111111111111111', '0x7fffffff'],
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);

        await MainPage.flipBit(33);
        await assertExpressionResult([
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1'],
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);

        await MainPage.flipBit(32);
        await assertExpressionResult([
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1'],
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);
        
        await MainPage.flipBit(32);
        await MainPage.flipBit(33);
        
        await assertExpressionResult([
            ["-6442450945", '1111111111111111111111111111111001111111111111111111111111111111', '-0x180000001'],
            ["-1",         '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);

        await MainPage.flipBit(1);
        await assertExpressionResult([
            ["9223372030412324863", '0111111111111111111111111111111001111111111111111111111111111111', '0x7ffffffe7fffffff'],
            ["-1",         '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);

        await MainPage.click('button.undo');

        await assertExpressionResult([
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1'],
            ["-1", '1111111111111111111111111111111111111111111111111111111111111111', '-0x1']
        ]);
        
    });

    
    it('should flip signature bit for negative number', async () => {

        await MainPage.executeExpression('-1');
        await MainPage.flipBit(1);

        await assertExpressionResult([
            ['2147483647', '01111111111111111111111111111111', '0x7fffffff' ],
        ]);
    });

    it('should flip signature bit for int max value', async () => {
        await MainPage.executeExpression('2147483647');
        await MainPage.flipBit(1);

        await assertExpressionResult([
            ['-1', '11111111111111111111111111111111', '-0x1' ],
        ]);
    });

    it('should pad all rows to the largest type when sizes are mixed', async () => {
        // 8, 16, 32 and 64-bit numbers. Compared as strings '8' > '64', which used to pad every row to 8 bits.
        await assertOperation('1b 1s 1 1l',
            [
                ['1', '0000000000000000000000000000000000000000000000000000000000000001', '0x1'],
                ['1', '0000000000000000000000000000000000000000000000000000000000000001', '0x1'],
                ['1', '0000000000000000000000000000000000000000000000000000000000000001', '0x1'],
                ['1', '0000000000000000000000000000000000000000000000000000000000000001', '0x1'],
            ]);
    });

});
