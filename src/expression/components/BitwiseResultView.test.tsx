import { fireEvent, render } from '@testing-library/react';
import BitwiseResultView from './BitwiseResultView';
import type { ListOfNumbers } from '../expression';
import { parser } from '../expression';
import type { Expression } from '../expression-interfaces';
import { ResultActionsContext } from '../../shell/components/ResultActions';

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

describe('BitwiseResultView groups', () => {
    const toggle = (container: HTMLElement, label: string) => {
        const button = Array.from(container.querySelectorAll<HTMLButtonElement>('button.group-toggle')).find(b => b.textContent === label);
        if (button === undefined)
            throw new Error(`No group ${label}`);
        return button;
    };

    it('shows a group with its steps under it', () => {
        const { container } = renderExpression('12&(5|3)', false);

        expect(labels(container)).toEqual(['12', '&(5|3)', '5', '|3', '=4']);
        expect(toggle(container, '(5|3)').getAttribute('aria-expanded')).toBe('true');
        expect(container.querySelectorAll('td.group-rails')).toHaveLength(5);
    });

    it('hides the steps of a closed group, including the groups inside it', () => {
        const { container } = renderExpression('(12&10)|(5^(3&6))', false);

        fireEvent.click(toggle(container, '(5^(3&6))'));
        expect(labels(container)).toEqual(['12', '&10', '=8', '|(5^(3&6))', '=15']);

        fireEvent.click(toggle(container, '(5^(3&6))'));
        fireEvent.click(toggle(container, '(3&6)'));
        expect(labels(container)).toEqual(['12', '&10', '=8', '|(5^(3&6))', '5', '^(3&6)', '=15']);
    });

    it('updates a group when a number in it is edited', () => {
        const { container } = renderExpression('8|(1&3)', false);

        // Row 2 is "1" inside the group; its last bit turns 1 into 0.
        const bits = bitsOfRow(container, 2);
        fireEvent.click(bits[bits.length - 1]!);

        expect(labels(container)).toEqual(['8', '|(0&3)', '0', '&3', '=8']);
    });

    it('collapses and expands all groups from the result header', () => {
        const header = document.createElement('div');
        document.body.appendChild(header);

        const { container } = render(<ResultActionsContext.Provider value={header}>
            <BitwiseResultView expression={parser.parse('(12&10)|(5^(3&6))') as Expression} emphasizeBytes={false} annotateTypes={false} dimExtraBits={false} />
        </ResultActionsContext.Provider>);

        const action = () => header.querySelector<HTMLButtonElement>('[data-control="toggle-groups"]')!;

        expect(action().getAttribute('aria-label')).toBe('Collapse all');
        fireEvent.click(action());
        expect(labels(container)).toEqual(['12', '&10', '=8', '|(5^(3&6))', '=15']);

        expect(action().getAttribute('aria-label')).toBe('Expand all');
        fireEvent.click(action());
        expect(labels(container)).toEqual(['12', '&10', '=8', '|(5^(3&6))', '5', '^(3&6)', '3', '&6', '=15']);

        header.remove();
    });

    it('adds no header action without groups', () => {
        const header = document.createElement('div');
        render(<ResultActionsContext.Provider value={header}>
            <BitwiseResultView expression={parser.parse('1|2') as Expression} emphasizeBytes={false} annotateTypes={false} dimExtraBits={false} />
        </ResultActionsContext.Provider>);

        expect(header.childElementCount).toBe(0);
    });

    it('has no bracket column without groups', () => {
        const { container } = renderExpression('1|2&3', false);

        expect(container.querySelector('td.group-rails')).toBeNull();
    });
});

function bitsOfRow(container: HTMLElement, row: number): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>('tr.row-with-bits')[row]?.querySelectorAll('td.bin span.one, td.bin span.zero') ?? []);
}

function labels(container: HTMLElement): string[] {
    return Array.from(container.querySelectorAll('tr.row-with-bits')).map(tr =>
        (tr.querySelector('td.sign')?.textContent ?? '') + (tr.querySelector('td.label')?.textContent ?? ''));
}

describe('BitwiseResultView bit ruler', () => {
    function renderWithRuler(input: string, showBitRuler: boolean, emphasizeBytes = false) {
        return render(<BitwiseResultView
            expression={parser.parse(input) as Expression}
            emphasizeBytes={emphasizeBytes}
            annotateTypes={false}
            dimExtraBits={false}
            showBitRuler={showBitRuler} />);
    }

    const positions = (container: HTMLElement) =>
        Array.from(container.querySelectorAll('tr.bit-ruler .bit-number')).map(n => n.textContent);

    it('shows the position of each bit above the bits, counted from 0 on the right', () => {
        // 5 | 12 = 13: every row is 4 bits long ("0101", "1100", "1101").
        const { container } = renderWithRuler('5|12', true);

        expect(positions(container)).toEqual(['3', '2', '1', '0']);
        expect(bitsOfRow(container, 0)).toHaveLength(4);
    });

    it('spans the longest binary string of the result', () => {
        // 200 ^ 85 = 157: 200 needs 8 bits, so every row is 8 bits long.
        const { container } = renderWithRuler('200^85', true);

        expect(positions(container)).toEqual(['7', '6', '5', '4', '3', '2', '1', '0']);
        expect(container.querySelectorAll('tr.bit-ruler')).toHaveLength(1);
    });

    it('is not shown when turned off', () => {
        const { container } = renderWithRuler('5|12', false);

        expect(container.querySelector('tr.bit-ruler')).toBeNull();
    });

    it('is skipped by readers of the result and is not a row with bits', () => {
        const { container } = renderWithRuler('5|12', true);

        const ruler = container.querySelector('tr.bit-ruler')!;
        expect(ruler.getAttribute('data-test-name')).toBe('ignore');
        expect(ruler.classList.contains('row-with-bits')).toBe(false);
        expect(labels(container)).toEqual(['5', '|12', '=13']);
    });

    it('has a cell for every column of the rows below it', () => {
        const { container } = renderWithRuler('12&(5|3)', true);

        const columns = (tr: Element) => Array.from(tr.children).reduce((n, td) => n + ((td as HTMLTableCellElement).colSpan || 1), 0);

        expect(columns(container.querySelector('tr.bit-ruler')!)).toBe(columns(container.querySelector('tr.row-with-bits')!));
        expect(container.querySelector('tr.bit-ruler td.group-rails')).not.toBeNull();
    });

    it('groups positions like the bits: a gap before every four bits, and bytes when they are emphasized', () => {
        const nibbleStarts = (container: HTMLElement, selector: string) =>
            Array.from(container.querySelectorAll(selector)).map(e => e.classList.contains('nibble-start'));

        const plain = renderWithRuler('200^85', true).container;
        expect(nibbleStarts(plain, 'tr.bit-ruler .bit-index')).toEqual([false, false, false, false, true, false, false, false]);
        expect(nibbleStarts(plain, 'tr.row-with-bits td.bin span.one, tr.row-with-bits td.bin span.zero').slice(0, 8))
            .toEqual([false, false, false, false, true, false, false, false]);

        // 0x1ff needs 9 bits; with emphasized bytes it is padded to 16 and the bytes are set apart, so only the middle of each byte gets a gap.
        const bytes = renderWithRuler('0x1ff', true, true).container;
        expect(bytes.querySelectorAll('tr.bit-ruler .byte')).toHaveLength(2);
        expect(nibbleStarts(bytes, 'tr.bit-ruler .bit-index').map((s, i) => s ? i : -1).filter(i => i >= 0)).toEqual([4, 12]);
    });
});
