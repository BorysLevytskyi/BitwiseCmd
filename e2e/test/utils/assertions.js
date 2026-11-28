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
    expect(actualResults.length).toBe(expectedResults.length);

    for (let i = 0; i < actualResults.length; i++) {
        await actualResults[i].shouldBe(expectedResults[i]);
    }
}

export { expectNoErrors, assertOperation, assertExpressionResult, assertMultipleExpressionResults}
