import Page from './page.js';
import resultTableReader from '../utils/resultTableReader.js';

class MainPageObject extends Page {

    get commandInput () { return $('#in'); }

    async open (startupArgs) {
        const params = ['-notrack'].concat(startupArgs || []);
        return await super.open('/#' + encodeURI(params.join('||')));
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

    /** Opens or closes the group (a part of an expression in brackets) with the given label, e.g. "(5|3)". */
    async toggleGroup(label) {
        await $(`button.group-toggle=${label}`).click();
    }

    /** Collapses or expands all groups of the latest result, with the button in its header (shown on hover). */
    async toggleAllGroups() {
        await $('.result').moveTo();
        await $('.result [data-control="toggle-groups"]').click();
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

        expect(actualResult.length).toEqual(expectedResult.length);

        for (let i = 0; i < expectedResult.length; i++) {
            expect(actualResult[i]).toEqual(expect.objectContaining(expectedResult[i]));
        }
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
