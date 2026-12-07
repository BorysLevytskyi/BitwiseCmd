import React from 'react';

export type BinaryStringViewProps = {
    allowFlipBits?: boolean;
    binaryString: string;
    onBitClicked?: (input: FlipBitEventArg) => void;
    emphasizeBytes?: boolean;
    className?: string;
    disableHighlight?: boolean,
    signBitIndex?: number,
    valueBitSize?: number
};

export type FlipBitEventArg = {
    bitIndex: number;
    binaryStringLength: number;
    $event: React.MouseEvent<HTMLSpanElement>;
    newBinaryString: string;
    isExtraBit: boolean
};

export default function BinaryStringView(props: BinaryStringViewProps) {
    const { binaryString, allowFlipBits = false, onBitClicked, emphasizeBytes, className,
        disableHighlight = false, signBitIndex, valueBitSize } = props;

    function onBitClick(index: number, isExtra: boolean, e: React.MouseEvent<HTMLSpanElement>) {
        if (!allowFlipBits || !onBitClicked) {
            return;
        }

        const arr = binaryString.split('');
        arr[index] = arr[index] === '0' ? '1' : '0';

        onBitClicked({
            bitIndex: index,
            binaryStringLength: binaryString.length,
            newBinaryString: arr.join(''),
            $event: e,
            isExtraBit: isExtra
        });
    }

    const css = allowFlipBits ? ' flipable' : '';
    const bitChars = binaryString.split('');
    const firstBitIndex = valueBitSize != null ? bitChars.length - valueBitSize : -1;

    const bits = bitChars.map((c, i) => {

        let bitClass = c === '1' ? `one${css}` : `zero${css}`;
        let tooltip = '';

        const isExtra = i < firstBitIndex;
        if (isExtra)
            bitClass += ' extra-bit';

        if (i === signBitIndex) {
            bitClass += ' accent1';
            tooltip = 'Signature bit. 0 means a positive number and 1 means a negative.'
        }

        if (disableHighlight)
            bitClass = css;

        if (startsNibble(i, bitChars.length, emphasizeBytes))
            bitClass += ' nibble-start';

        return <span className={bitClass} title={tooltip} key={i} onClick={e => onBitClick(i, isExtra, e)}>{c}</span>
    });

    return <span className={className}>{emphasizeBytes ? splitIntoBytes(bits) : bits}</span>;
}

type BitRulerViewProps = {
    /** The number of bits in the binary strings the ruler stands above. */
    length: number;
    emphasizeBytes?: boolean;
};

/** The position of each bit, counted from 0 on the right, laid out like the bits of a binary string of the same length. */
export function BitRulerView({ length, emphasizeBytes }: BitRulerViewProps) {
    const indexes = Array.from({ length }, (_, i) =>
        <span key={i} className={'bit-index' + (startsNibble(i, length, emphasizeBytes) ? ' nibble-start' : '')}>
            <span className="bit-number">{length - 1 - i}</span>
        </span>);

    return <span className="bit-ruler-bits">{emphasizeBytes ? splitIntoBytes(indexes) : indexes}</span>;
}

/** Whether the bit at `index` starts a group of four, counting from the right. Bytes are already set apart when they are emphasized. */
function startsNibble(index: number, length: number, emphasizeBytes: boolean | undefined): boolean {
    const fromRight = length - index;
    return index > 0 && fromRight % 4 === 0 && !(emphasizeBytes && fromRight % 8 === 0);
}

function splitIntoBytes(bits: React.JSX.Element[]) {
    const bytes = [];

    for (let i = 0; i < bits.length; i += 8) {
        bytes.push(<span key={i / 8} className="byte">{bits.slice(i, i + 8)}</span>);
    }

    return bytes;
}
