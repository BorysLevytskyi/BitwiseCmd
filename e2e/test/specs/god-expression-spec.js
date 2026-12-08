import { MainPage } from '../pageobjects/main.page.js';
// oxlint-disable-next-line no-restricted-imports -- god expressions have hundreds of rows, so only the last row is checked
import { assertOperationResult } from '../utils/assertions.js';

// "God expressions": long, tricky, deeply bracketed expressions (the same as in src/expression/godExpression.test.ts),
// computed in both operator orders. They have hundreds of rows, so only the final row is checked.

const GOD_EXPRESSION = [
    "(((0xff ^ (((~(12 | 34) & (56 ^ ~78)) << (3 & ((1 + 1) | 1)))",
    " - ((((-99 >> 1) ^ 0x7) | (2 << (1 + (1 << 1)))) & ~(((0x55 & 0xf0) | 0x0f) ^ ~-3))))",
    " + ((((1 << 4) - 1) * ((7 ^ (3 & 5)) + 1)) | (((0x1234 >> 4) & 0xff) ^ ((~0 << 8) & 0xfff))))",
    " ^ ((((((100 / 3 | 0) * 3) | 1) & (((((5 | 6) & 7) ^ 8) + 9) - 10)) << ((((2 + 3) * 2) & 15) >> 1))",
    " >> (((1 | 2) ^ (4 | 8)) & 7)))",
    " & ~((((((0x7fff ^ (0x0f0f & 0x3c3c)) | (~(1 << 15) & 0x8001)) + ((-1000000 / 7 | 0) >> 8))",
    " ^ (((((((((1)))))))) << ((((((((((5)))))))))))) >>> ((((0xdead & 0xbeef) ^ 0xcafe) | 0xbabe) & 31)))",
    " | (((~(~(~(~(~(~(~(~(0x5a5a)))))))) ^ (((((-1 >>> 28) << 4) | ((-1 >>> 30) << 2)) + (~-4 & 3)) * 77))",
    " - ((((((((1 << 31) >> 31) & 12345) ^ (0x7fffffff / 13 | 0)) & 0xffff) + (((48879 >> 2) + 0x1f * 3) - ~-77))",
    " ^ ((((((123456 ^ -98765) >> 4) & (((~5 & 9) * (1024 >> 3 >>> 1)) | 0x100))) << 1) >> 1)))))",
    " ^ (((((((((((((((((((((((((((((((42)))))))))))))))))))))))))))))))",
].join('');

// Every part mixes operators whose C precedence differs from the order they are written in.
const PRECEDENCE_TRAP = [
    "((((1 | 2 ^ 3 & 4 << 5 + 6 * 7) ^ ((1 | 2) ^ (3 & 4)) << ((5 + 6) * 7 & 15))",
    " & ~(((0x7f + 0x80 * 2 >> 1 & 0xff | 0x100 ^ 0x200) - ((((-17 >> 2) + -3 * -5) & 0x3f) << 2))",
    " + (((((((0xabc ^ 0xcba) & (0xf00 | 0x0f0)) >> 3) + 7 * 9 - 11) & 0xfff) | 1 << 12) ^ (~0 >>> 20)))",
    " ^ ((((((((((((((((~-8 & 7) + 1) << 2) | 3) ^ 5) & 0x7f) * 3) - 1) >> 1) ^ 0x2a) + (-50 / 3 | 0)) & 255)",
    " | ((((2147483647 ^ 0x55555555) & 0x0fffffff) >> 7) + (((~2147483647 >>> 1) >> 24) | 0x40))))))))",
].join('');

// Brackets nested as deep as they go: a tower of negations around shifts, masks and arithmetic.
const TOWER_OF_BRACKETS = [
    "~(1 + ~(2 ^ ~(3 | ~(4 & ~(5 + ~(6 ^ ~(7 | ~(8 & ~(9 + ~(10 ^ ~(11 | ~(12 & ~(13 + ~(14 ^ ~(15 | ~(16 & ~(",
    "((((((((((((((((0x12345678 >> 1) ^ 0x0f0f0f0f) << 2) | 0x11) & 0x7fffffff) - 0x1000) >>> 3) * 3) + 0x55)",
    " ^ (-123456 >> 7)) & ~0xff) | (~-1 + 0x3c)) >> 2) ^ ((1 << 30) >>> 27)) + (0x7fffffff / 1000 | 0)) & 0xffffff)",
    ")))))))))))))))))",
].join('');

describe('god expressions: left to right', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-precedence:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it('computes the god expression', async () => {
        await assertOperationResult(GOD_EXPRESSION,
            { sign: '=', label: '-74787', bin: '11111111111111101101101111011101', other: '-0x12423' });
    });

    it('computes the precedence trap', async () => {
        await assertOperationResult(PRECEDENCE_TRAP,
            { sign: '=', label: '0x155597', bin: '00000000000101010101010110010111', other: '1398167' });
    });

    it('computes the tower of brackets', async () => {
        await assertOperationResult(TOWER_OF_BRACKETS,
            { sign: '~', label: '0x1', bin: '00000000000000000000000000000001', other: '1' });
    });
});

describe('god expressions: C precedence', () => {

    beforeAll(async () => {
        await MainPage.open();
        await MainPage.executeExpression('-annotate:off');
        await MainPage.executeExpression('-precedence:on');
    });

    afterAll(async () => {
        // The choice is saved, so leave the default for other specs.
        await MainPage.executeExpression('-precedence:off');
    });

    afterEach(async () => {
        await MainPage.executeExpression('clear');
    });

    it('computes the god expression', async () => {
        await assertOperationResult(GOD_EXPRESSION,
            { sign: '=', label: '-50201', bin: '11111111111111110011101111100111', other: '-0xc419' });
    });

    it('computes the precedence trap', async () => {
        await assertOperationResult(PRECEDENCE_TRAP,
            { sign: '=', label: '0x151596', bin: '00000000000101010001010110010110', other: '1381782' });
    });

    it('computes the tower of brackets', async () => {
        await assertOperationResult(TOWER_OF_BRACKETS,
            { sign: '~', label: '0x1', bin: '00000000000000000000000000000001', other: '1' });
    });
});
