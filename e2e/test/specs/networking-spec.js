import { MainPage } from '../pageobjects/main.page.js';
import { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults } from '../utils/assertions.js';

/*
- https://webdriver.io/docs/api/element/$.html
- https://webdriver.io/docs/api/expect-webdriverio.html

TODO
 - tests in firefox and edge
*/

describe('networking operations', () => {

    beforeAll(async () => await MainPage.open())

    afterEach(async () => {
        await MainPage.executeExpression('clear');
        console.log('### CLEARED ###');
    });

    it('should execute list of ip addresses expression', async () => {

        await assertOperation('127.0.0.1 192.168.0.0/8',
            [
                { label: '127.0.0.1', bin: '01111111.00000000.00000000.00000001' },
                { label: '192.168.0.0', bin: '11000000.10101000.00000000.00000000' },
                { label: '255.0.0.0', bin: '11111111.00000000.00000000.00000000' }
            ])
    });

    it('should execute subnet expression', async () => {

        await assertOperation('subnet 192.168.24.1/14',
            [
                { label: 'Address', decimal: "192.168.24.1", bin: '11000000.10101000.00011000.00000001' },
                { label: 'Network', decimal: "192.168.0.0", bin: '11000000.10101000.00000000.00000000' },
                { label: 'Net Mask', decimal: "255.252.0.0", bin: '11111111.11111100.00000000.00000000' },
                { label: 'Broadcast', decimal: "192.171.255.255", bin: '11000000.10101011.11111111.11111111' },
                { label: 'Network Size', decimal: "262142" },
                { label: 'Mask Size', decimal: "-14+" },
            ]);
    });

    it('should execute single ip address expression', async () => {

        await assertOperation('127.0.0.1',
            [
                { label: '127.0.0.1', bin: '01111111.00000000.00000000.00000001' },
            ])
    });

});