import { fireEvent, render } from '@testing-library/react';
import BitwiseResultView from './BitwiseResultView';
import type { ListOfNumbers } from '../expression';
import { parser } from '../expression';
import type { Expression } from '../expression-interfaces';

function renderExpression(input: string, annotateTypes: boolean) {
    const expression = parser.parse(input) as Expression;
    return renderParsed(expression, annotateTypes);
}

function renderParsed(expression: Expression, annotateTypes: boolean) {
    return render(<BitwiseResultView
        expression={expression}
        emphasizeBytes={false}
        annotateTypes={annotateTypes}
        dimExtraBits={false} />);
}

function displayedBitCounts(container: HTMLElement): number[] {
    return Array.from(container.querySelectorAll('tr.row-with-bits td.bin'))
        .map(td => td.querySelectorAll('span.one, span.zero').length);
}

describe('BitwiseResultView', () => {
    it('pads all rows to the largest data type size when types are annotated', () => {
        // 1b is an 8-bit number, 1s is a 16-bit number
        const { container } = renderExpression('1b 1s', true);

        expect(displayedBitCounts(container)).toEqual([16, 16]);
    });

    it('uses the numerically largest size, not the lexicographically largest', () => {
        // As strings, "8" > "64" > "32" > "16"; numerically 64 is the largest
        const { container } = renderExpression('1b 1s 1 1l', true);

        expect(displayedBitCounts(container)).toEqual([64, 64, 64, 64]);
    });

    it('flips a bit and undoes it without changing the parsed expression', () => {
        const expression = parser.parse('1 2') as ListOfNumbers;
        const { container } = renderParsed(expression, false);

        // "1" is shown as "01"; flip its first bit to get 3.
        fireEvent.click(bitsOfRow(container, 0)[0]!);

        expect(labels(container)).toEqual(['3', '2']);
        expect(expression.toString()).toBe('1 2');

        fireEvent.click(container.querySelector('button.undo')!);

        expect(labels(container)).toEqual(['1', '2']);
        expect(container.querySelector('button.undo')).toBeNull();
    });

    it('recalculates the result after an operand is edited', () => {
        const { container } = renderExpression('1|2', false);

        // Rows: "1", "|2", "=3". Flip the first displayed bit of "1" ("01" -> "11").
        fireEvent.click(bitsOfRow(container, 0)[0]!);

        expect(labels(container)).toEqual(['3', '|2', '=3']);
    });

    it('changes the sign of a number', () => {
        const { container } = renderExpression('-1', true);

        fireEvent.click(container.querySelector('button.link-button')!);

        expect(labels(container)).toEqual(['4294967295']);
    });

    it('shows operands converted to the type of the other operand', () => {
        const { container } = renderExpression('1b|2s', true);

        const info = Array.from(container.querySelectorAll('td.info')).map(td => td.textContent);

        expect(info[0]).toMatch(/16-bit\s+\(converted\)/);
        expect(info[1]).not.toContain('converted');
    });
});

function bitsOfRow(container: HTMLElement, row: number): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>('tr.row-with-bits')[row]?.querySelectorAll('td.bin span.one, td.bin span.zero') ?? []);
}

function labels(container: HTMLElement): string[] {
    return Array.from(container.querySelectorAll('tr.row-with-bits')).map(tr =>
        (tr.querySelector('td.sign')?.textContent ?? '') + (tr.querySelector('td.label')?.textContent ?? ''));
}
