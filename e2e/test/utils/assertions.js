import {log,pretty} from './utils.js';
import {MainPage} from '../pageobjects/main.page.js';

async function expectNoErrors() {
    var errors = await MainPage.getErrors();
    await expect(errors.length).toEqual(0);
}

async function assertOperation(op, expected) {
    
    await MainPage.executeExpression(op);
    await expectNoErrors();
    await assertExpressionResult(expected);
}

async function assertExpressionResult(expected) {
    const result = await MainPage.getLastExpressionResult();
    
    await result.shouldBe(expected);    
}

async function assertMultipleExpressionResults(expectedResults) {
    
    const actualResults = await MainPage.getResults();
    expect(actualResults.length).toBe(expectedResults.length, 'Number of actual results is incorrect');
    
    actualResults.forEach((cur, i) => {
        var expected = expectedResults[i];
        cur.shouldBe(expected);
    });
}

export { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults}
