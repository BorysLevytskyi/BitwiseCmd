import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- checks results after bit flips and undo, which cannot be retyped with assertOperation
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';

describe('interaction with results', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-em:on');
    });

    afterEach(async () => await MainPage.executeExpression('clear'));

    it('should flip bits in list of numbers', async () => {

        // Given: 0x2a 00101010 42
        // Expected: 0x6a 01101010 106

        await MainPage.executeExpression('0x2a');
        await assertExpressionResult([{ label: "0x2a", bin: '00101010', other: '42' }]);
        await flipBit(2);
        await assertExpressionResult([{ label: "0x6a", bin: '01101010', other: '106' }]);
        await flipBit(6);
        await assertExpressionResult([{ label: "0x6e", bin: '01101110', other: '110' }]);
    });

    it('should flip bits in bitwise expression', async () => {

        // Given: 0x2a 00101010 42
        // Expected: 0x6a 01101010 106

        await MainPage.executeExpression('1|2');
        await flipBit(1);
        await assertExpressionResult([
            ["129", "10000001", "0x81"],
            ["|", "2", "00000010", "0x2"],
            ["=", "131", "10000011", "0x83"]
        ]);
        await flipBit(3, 2);
        await assertExpressionResult([
            ["129", "10000001", "0x81"],
            ["|", "34", "00100010", "0x22"],
            ["=", "163", "10100011", "0xa3"]
        ]);
    });

    it('should flip bits in IP address expression ', async () => {

        // Given: 127.0.0.1
        // Expected: 95.0.0.1

        await MainPage.executeExpression('127.0.0.1');
        await assertExpressionResult([
            { label: '127.0.0.1', bin: '01111111.00000000.00000000.00000001' },
        ]);
        await flipBit(3);
        await assertExpressionResult([
            { label: '95.0.0.1', bin: '01011111.00000000.00000000.00000001' },
        ]);
    });

    it('undo in expression', async () => {
        await MainPage.executeExpression("129|2&123");
        
        await assertExpressionResult([
            ["	129	10000001	0x81"],
            ["|	2	00000010	0x2"],
            ["=	131	10000011	0x83"],
            ["&	123	01111011	0x7b"],
            ["=	3	00000011	0x3"]
        ]);

        await MainPage.flipBit(1, 4);

        await assertExpressionResult([
            ["	129	10000001	0x81"],
            ["|	2	00000010	0x2"],
            ["=	131	10000011	0x83"],
            ["&	251	11111011	0xfb"],
            ["=	131	10000011	0x83"]
        ]);

        await MainPage.click('button.undo');

        await assertExpressionResult([
            ["	129	10000001	0x81"],
            ["|	2	00000010	0x2"],
            ["=	131	10000011	0x83"],
            ["&	123	01111011	0x7b"],
            ["=	3	00000011	0x3"]
        ]);
    });
});


async function flipBit(bitNumber, rowNumber) {
    await MainPage.flipBit(bitNumber, rowNumber);
}

