// 1|2&123
import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- examples of the assertion helpers themselves
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';

describe('assertions', () => {
    
    beforeAll(async () =>  {
        await MainPage.open();
        await MainPage.executeExpression("-em:on")
        await MainPage.executeExpression("1|2&123");
    });

    afterAll(async () => {
        await MainPage.executeExpression('clear');
    });

/*
	1	00000001	0x1		
|	2	00000010	0x2		
=	3	00000011	0x3		
&	123	01111011	0x7b		
=	3	00000011	0x3
*/

it('long form', async () => {
    await assertExpressionResult([
        {sign:'', label:"1", 	bin:"00000001",	other:"0x1"},
        {sign:"|", label:"2", bin:"00000010",	other:"0x2"},
        {sign:"=", label:"3",	bin:"00000011",	other:"0x3"},
        {sign:"&",	label:"123",	bin:"01111011",	other:"0x7b"},
        {sign:"=", label:"3", bin:"00000011",	other:"0x3"}
    ]);
});

    it('shorter form', async () => {
        await assertExpressionResult([
            ["1",	"00000001",	"0x1"],
            ["|", "2", "00000010",	"0x2"],
            ["=", "3",	"00000011",	"0x3"],
            ["&",	"123",	"01111011",	"0x7b"],
            ["=", "3", "00000011",	"0x3"]
        ])
    });

    it('short form', async () => {
        
        await assertExpressionResult([
            ["	1	00000001	0x1"],
            ["|	2	00000010	0x2"],
            ["=	3	00000011	0x3"],
            ["&	123	01111011	0x7b"],
            ["=	3	00000011	0x3"]
        ])
    });
});
