import { render } from '@testing-library/react';
import BitwiseResultView from './BitwiseResultView';
import { parser } from '../expression';
import type { Expression } from '../expression-interfaces';

function renderExpression(input: string, annotateTypes: boolean) {
    const expression = parser.parse(input) as Expression;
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
});
