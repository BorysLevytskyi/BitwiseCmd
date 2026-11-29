import React, { useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';

export interface IInputBoxProps
{
    onCommandEntered: (input :string) => void;
}

export default function InputBox({ onCommandEntered }: IInputBoxProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const history = useRef<string[]>([]);
    const historyIndex = useRef(-1);

    useEffect(() => inputRef.current?.focus(), []);

    function onKeyUp(e: React.KeyboardEvent<HTMLInputElement>) {
        const input = e.currentTarget;
        if (e.key !== 'Enter' || input.value.trim().length === 0) {
            return;
        }

        const commandInput = input.value;
        history.current.unshift(commandInput);
        historyIndex.current = -1;

        input.value = '';
        onCommandEntered(commandInput);
    }

    function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        const input = e.currentTarget;

        if (e.key === 'ArrowUp') {
            const newIndex = historyIndex.current + 1;
            const entry = history.current[newIndex];

            if (entry !== undefined) {
                input.value = entry;
                historyIndex.current = newIndex;
            }

            e.preventDefault();
            return;
        }

        if (e.key === 'ArrowDown') {
            const newIndex = historyIndex.current - 1;
            const entry = history.current[newIndex];

            if (newIndex >= 0 && entry !== undefined) {
                input.value = entry;
                historyIndex.current = newIndex;
            }

            e.preventDefault();
        }
    }

    return <React.Fragment>
            <span className='input-p'><FontAwesomeIcon icon={faAngleRight} /></span>
            <input id="in" type="text"
                  ref={inputRef}
                  onKeyUp={onKeyUp}
                  onKeyDown={onKeyDown}
                  className="expressionInput mono"
                  placeholder="type an expression like '23|45', '4 6 8', or 'help'"
                  autoComplete="off"/>
        </React.Fragment>;
}
