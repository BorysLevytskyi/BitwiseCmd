import {log,pretty} from './utils.js';
import {MainPage} from '../pageobjects/main.page.js';
import resultTableReader from './resultTableReader.js';

async function expectNoErrors() {
    var errors = await MainPage.getErrors();
    await expect(errors.length).toEqual(0);
}

async function assertOperation(op, expected) {
    
    await MainPage.executeExpression(op);
    await expectNoErrors();
    await assertExpressionResult(expected);
}

/** Runs `op` and checks only the last row of its result: the final value. For expressions with too many rows to list. */
async function assertOperationResult(op, expectedLastRow) {

    await MainPage.executeExpression(op);
    await expectNoErrors();

    const rows = await $$('.result tr');
    const lastRow = await resultTableReader.readRow(rows[rows.length - 1]);
    await expect(lastRow).toEqual(expectedLastRow);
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

export { expectNoErrors, assertOperation, assertOperationResult, assertExpressionResult, assertMultipleExpressionResults}
