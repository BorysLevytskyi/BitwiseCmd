import Page from './page.js';
import resultTableReader from '../utils/resultTableReader.js';

function dump(text, arg1) {
    console.log('-------> ' + text, arg1);
}

class MainPageObject extends Page {

    get commandInput () { return $('#in'); }

    async open (startupArgs) {
        const params = ['-notrack'].concat(startupArgs || []);
        return await super.open('/#' + encodeURI(params.join('||')));
    }

    async debug() {
        var res = await browser.call(() => $('#in'));
        dump('result', res);
    }

    async getTitle() {
        return await driver.getTitle();
    }

    async getErrors() {
        return await $$('.result .error');
    }

    async getResults() {
        var results = await $$('.result')
        return Array.from(results).map(el => new ExpressionResultObject(el));
    }

    async sendCommand(command) {
        await $('#in').click();
        await browser.keys(command + "\uE007");
    }

    async executeExpression(expression) {
        await this.sendCommand('clear');
        await this.sendCommand(expression);
    }

    async getLastExpressionResult() {
        const results = await this.getResults();
        
        if(results.length == 0)
            throw new Error('No results found');

        return results[0];
    }

    async flipBit(bitNumber, rowNumber) {
        
        const rows = await $$('tr.row-with-bits');
        console.log(rows.length + " expression rows found");
    
        var rn = rowNumber ? rowNumber : 1;
    
        const bits = rows[rn - 1].$$('.flipable');
        await bits[bitNumber - 1].click();
    }

    async click(selector) {
        
        const item = await $(selector);
        await item.click();
    }
}

class ExpressionResultObject {
    constructor(resultElement) {
        this.resultElement = resultElement;
    }

    async extractData() {
        return await resultTableReader.read(this.resultElement);
    }

    async shouldBe(expectedResult) {
        
        const actualResult = await this.extractData();

        expectedResult = expectedResult.map(r => normalizeFromArray(r));
        
        console.log('EXPETED');
        console.log(JSON.stringify(expectedResult, null, 4));
        
        console.log('ACTUAL');
        console.log(JSON.stringify(actualResult, null, 4));

        
        expect(actualResult.length).toEqual(expectedResult.length);

        for(var i=0;i<expectedResult.length; i++) {
            let actual = actualResult[i];
            let expected = expectedResult[i];

            var j = jasmine.objectContaining(expected);
            console.log('comparing actual:\n' + JSON.stringify(actual));
            console.log('with expected:\n' + JSON.stringify(expected));

            expect(actual).toEqual(expect.objectContaining(expected));
        }
    };
};

class IpAddressListResult {
    constructor(resultElement) {
        this.resultTableReader
    }
}

function normalizeFromArray(arg) {

    if(!Array.isArray(arg)){
        return arg;
    }

    var parts = arg.length == 1 && typeof arg[0] == "string" 
        ? arg[0].split('\t')
        : arg;

    var start = parts.length == 4 ? 1 : 0;
    
    var obj = {
        sign: parts.length == 4 ? parts[0] : '',
        label: parts[start++],
        bin: parts[start++],
        other: parts[start++]
    };

    // console.log('convert: ' + JSON.stringify(arg) + " to " + JSON.stringify(obj));

    return obj;
}



const MainPage = new MainPageObject();
export {MainPage};
