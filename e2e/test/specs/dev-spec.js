// 1|2&123
import { MainPage } from '../pageobjects/main.page.js';
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';
// TODO: Make flip bits 0-based
xdescribe('dev playground', () => {
    
    beforeAll(async () =>  {
        await MainPage.open();
      
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it('list of large numbers', async () => {

        await MainPage.executeExpression('-9147483649l -3147483648l');
        await expectNoErrors();
        await assertExpressionResult([
            ["-9147483649", "0111011110110001000111100111111111", "-0x2213b8601"],
            ["-3147483648", "1101000100011001010011011000000000", "-0xbb9aca00"],
        ]);
    });
});
