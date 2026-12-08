import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- existing tests written before this rule; move them to assertOperation when touched
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';

/*
- https://webdriver.io/docs/api/element/$.html
- https://webdriver.io/docs/api/expect-webdriverio.html

TODO
 - tests in firefox and edge
*/

describe('non-annotated operations', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('should have correct title', async () => {
        await expect(browser).toHaveTitle('BitwiseCmd');
    });

    it('should have no errors upon loading', async () => {
        await expectNoErrors();
    });

    it('should execute clear command', async () => {
        await MainPage.sendCommand('help');
        await MainPage.sendCommand('clear');
        var results = await MainPage.getResults();
        await expect(results.length).toBe(0);
    });

    it('should execute expressions without errors', async () => {

        await MainPage.executeExpression('clear');
        await MainPage.executeExpression('1');
        await MainPage.executeExpression('1|2');
        await MainPage.executeExpression('1^2');
        await MainPage.executeExpression('1^0b10');
        await MainPage.executeExpression('0x1>>>0xf');
        await MainPage.executeExpression('0x1 0xf');
        await MainPage.executeExpression('0x1 | 0xf');
        await MainPage.executeExpression('0x1 ^ 123');
        await MainPage.executeExpression('1|2&3|5 |5');
        await MainPage.executeExpression('dark');
        await MainPage.executeExpression('light');
        await MainPage.executeExpression('midnight');
        await MainPage.executeExpression('guid');
        await MainPage.executeExpression('127.0.0.1 192.168.0.0/24');
        await MainPage.executeExpression('subnet 192.168.24.1/14');
        await MainPage.executeExpression('vpc 192.168.24.1/24');

        await expectNoErrors();
    });

    it('should execute list of numbers', async () => {

        await assertOperation('3 0xf 0b101',
            [{ label: '3', bin: '00000011', other: '0x3' },
            { label: '0xf', bin: '00001111', other: '15' },
            { label: '5', bin: '00000101', other: '0x5' }]);
    });

    it('should execute list of 64 bit numbers', async () => {

        await assertOperation('68719476735',
            [{ label: '68719476735', bin: '0000111111111111111111111111111111111111', other: '0xfffffffff' }]);
    });

    it('should do a shift operation', async () => {

        await assertOperation('1<<1',
            [{ label: '1', bin: '00000001', other: '0x1' },
            { sign: '<<1', label: '2', bin: '00000010', other: '0x2' }])
    });

    it('should do a ignore sign RIGHT shift operation', async () => {

        await assertOperation('-1>>>1',
            [{ label: '-1', bin: '11111111111111111111111111111111', other: '-0x1' },
            { sign: '>>>1', label: '2147483647', bin: '01111111111111111111111111111111', other: '0x7fffffff' }])
    });

    it('should do NOT operation', async () => {

        await assertOperation('~1',
            [{ sign: '~', label: '1', bin: '00000001', other: '0x1' },
            { sign: '=', label: '-2', bin: '11111110', other: '-0x2' }])
    });

    it('should do multiple operand expression - (without not)', async () => {

        await assertOperation(
            '1|2|4<<0x1|2',
            [
                ['','1', '00000001', '0x1'],
                ['|', '2', '00000010', '0x2'],
                ['=', '3', '00000011', '0x3'],
                ['|', '4', '00000100', '0x4'],
                ['=', '7', '00000111', '0x7'],
                ['<<0x1', '0xe', '00001110', '14'],
                ['|', '2', '00000010', '0x2'],
                ['=', '14', '00001110', '0xe']
            ]);
    });

    it('should do multiple operand expression', async () => {

        await assertOperation(
            '1|2|4<<0x1|~2',
            [
                ['1', '00000001', '0x1'],
                ['|', '2', '00000010', '0x2'],
                ['=', '3', '00000011', '0x3'],
                ['|', '4', '00000100', '0x4'],
                ['=', '7', '00000111', '0x7'],
                ['<<0x1', '0xe', '00001110', '14'],
                ['|', '~2', '11111101', '-3'],
                ['=', '-1', '11111111', '-0x1']
            ]);
    });

    it('should support nested not operations', async () => {
        await assertOperation(
            '~3|~213&~12^~223',
            [
                ['~', '3', '00000011', '0x3'],
                ['=', '-4', '11111100', '-0x4'],
                ['|', '~213', '00101010', '-214'],
                ['=', '-2', '11111110', '-0x2'],
                ['&', '~12', '11110011', '-13'],
                ['=', '-14', '11110010', '-0xe'],
                ['^', '~223', '00100000', '-224'],
                ['=', '210', '11010010', '0xd2']
            ]
        )
    })

    it('list of large numbers', async () => {        
        await assertOperation('-9147483649l -3147483648l',
            [
                ["-9147483649", "1111110111011110110001000111100111111111", "-0x2213b8601"],
                ["-3147483648", "1111111101000100011001010011011000000000", "-0xbb9aca00"],
            ]);
    });

    it('conversion of diffrent types', async () => {
        await assertOperation('-2147483649l^4294967295u',
            [
                ["",    "-2147483649",  "01111111111111111111111111111111", "-0x80000001"],
                ["^",   "4294967295",   "11111111111111111111111111111111", "0xffffffff"],
                ["=",   "-2147483648",  "10000000000000000000000000000000", "-0x80000000"]
            ]);
    });

    it('should do or for binary numbers', async () => {
        await assertOperation('0b10|0b11',
            [["2", "00000010", "0x2"],
            ["|", "3", "00000011", "0x3"],
            ["=", "3", "00000011", "0x3"]]
        );
    })

    it('should do prefer hex result', async () => {
        await assertOperation('1|0x2',
            [{ label: '1', bin: '00000001', other: '0x1' },
            { sign: '|', label: '0x2', bin: '00000010', other: '2' },
            { sign: '=', label: '0x3', bin: '00000011', other: '3' }])
    });

    it('should emphasize bytes', async () => {

        await MainPage.executeExpression('-em:on');
        await MainPage.executeExpression('1');
        await assertExpressionResult([{ label: '1', bin: '00000001', other: '0x1' }]);

        await MainPage.executeExpression('clear');
        
        await expectNoErrors();

        await MainPage.executeExpression('-em:off');

        await MainPage.executeExpression('1 3');
        await assertExpressionResult([{ label: '1', bin: '01', other: '0x1' }, { label: '3', bin: '11', other: '0x3' }]);

        await MainPage.executeExpression('-em:on');
    });

});

describe('has arguments test', () => {

    xit('should execute multiple expressions from hash arguments', async () => {

        await MainPage.open(['17 15', '16&15']);
        await expectNoErrors();

        await assertMultipleExpressionResults([
            // 16&15
            [{ label: '16', bin: '00010000', other: '0x10' },
            { sign: '&', label: '15', bin: '00001111', other: '0xf' },
            { sign: '=', label: '0', bin: '00000000', other: '0x0' }],

            // 17 15
            [{ label: '17', bin: '00010001', other: '0x11' },
            { label: '15', bin: '00001111', other: '0xf' }]
        ]);

    });
});
