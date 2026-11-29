import { fireEvent, render, screen } from '@testing-library/react';
import InputBox from './InputBox';

function renderInput() {
    const onCommandEntered = vi.fn<(input: string) => void>();
    render(<InputBox onCommandEntered={onCommandEntered} />);
    return { input: screen.getByRole<HTMLInputElement>('textbox'), onCommandEntered };
}

function enter(input: HTMLInputElement, value: string) {
    fireEvent.change(input, { target: { value } });
    fireEvent.keyUp(input, { key: 'Enter' });
}

describe('InputBox', () => {
    it('is focused on mount', () => {
        const { input } = renderInput();
        expect(document.activeElement).toBe(input);
    });

    it('submits on Enter and clears the input', () => {
        const { input, onCommandEntered } = renderInput();

        enter(input, '1|2');

        expect(onCommandEntered).toHaveBeenCalledWith('1|2');
        expect(input.value).toBe('');
    });

    it('ignores blank input', () => {
        const { input, onCommandEntered } = renderInput();

        enter(input, '   ');

        expect(onCommandEntered).not.toHaveBeenCalled();
    });

    it('walks history with ArrowUp and ArrowDown', () => {
        const { input } = renderInput();
        enter(input, 'first');
        enter(input, 'second');

        fireEvent.keyDown(input, { key: 'ArrowUp' });
        expect(input.value).toBe('second');

        fireEvent.keyDown(input, { key: 'ArrowUp' });
        expect(input.value).toBe('first');

        fireEvent.keyDown(input, { key: 'ArrowUp' });
        expect(input.value).toBe('first');

        fireEvent.keyDown(input, { key: 'ArrowDown' });
        expect(input.value).toBe('second');
    });
});
