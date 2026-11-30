import React, { useMemo, useState } from 'react';
import formatter from '../../core/formatter';
import type { FlipBitEventArg as BitClickedEventArg } from '../../core/components/BinaryString';
import BinaryStringView from '../../core/components/BinaryString';
import BitwiseResultViewModel from './BitwiseResultViewModel';
import type { Expression, ExpressionElement } from '../expression-interfaces';
import type { Operator, Operand} from '../expression';
import { ListOfNumbers } from '../expression';
import calc from '../../core/calc';
import type { Integer } from '../../core/Integer';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRotateLeft as iconUndo } from '@fortawesome/free-solid-svg-icons';
import { faCircleQuestion as iconTip } from '@fortawesome/free-regular-svg-icons';
import loglevel from 'loglevel';
import IconWithToolTip from '../../shell/components/IconWithTooltip';

type BitwiseResultViewProps = {
    expression: Expression;
    emphasizeBytes: boolean;
    annotateTypes: boolean,
    dimExtraBits: boolean
}

export default function BitwiseResultView({ expression, emphasizeBytes, annotateTypes, dimExtraBits }: BitwiseResultViewProps) {

    // Edits (bit flips, sign changes, undo) replace an operand and produce a new expression.
    // The `expression` prop is never changed, so undo can return to it.
    const [current, setCurrent] = useState(expression);
    const originalItems = useMemo(() => tryCreateModel(expression, emphasizeBytes, annotateTypes)?.items ?? [], [expression, emphasizeBytes, annotateTypes]);

    // Once a result has been shown with N bits, keep showing at least N bits
    // so flipping a bit off doesn't make the row shrink.
    const [maxSeenNumberOfBits, setMaxSeenNumberOfBits] = useState(0);

    let model: BitwiseResultViewModel;

    try {
        model = BitwiseResultViewModel.createModel(current, emphasizeBytes, annotateTypes);
    }
    catch (err) {
        const text = err instanceof Error ? err.message : String(err);
        return <div className='error'>Error: {text}</div>
    }

    if (model.maxNumberOfBits > maxSeenNumberOfBits)
        setMaxSeenNumberOfBits(model.maxNumberOfBits);

    const allowSignChange = current instanceof ListOfNumbers;
    const maxAnnotatedSize = annotateTypes ? Math.max(...model.items.map(i => i.maxBitSize)) : 0;
    const finalMaxBits = Math.max(model.maxNumberOfBits, maxSeenNumberOfBits, maxAnnotatedSize);

    function changeOperand(childIndex: number, operand: Operand) {
        loglevel.debug("changeOperand()", childIndex);
        setCurrent(c => c.withOperand(childIndex, operand));
    }

    let css = "expression";

    if (dimExtraBits)
        css += " dim-extra-bits";

    return <table className={css}>
            <tbody>
                {model.items.map((itm, i) => {
                    const { childIndex } = itm;
                    return <ExpressionElementTableRow
                        key={i}
                        sign={itm.sign}
                        css={itm.css}
                        allowFlipBits={itm.allowFlipBits}
                        allowSignChange={allowSignChange}
                        expressionItem={itm.expressionElement}
                        originalItem={originalItems[i]?.expressionElement}
                        emphasizeBytes={emphasizeBytes}
                        maxNumberOfBits={finalMaxBits}
                        annotateTypes={annotateTypes}
                        onChange={childIndex === undefined ? undefined : operand => changeOperand(childIndex, operand)} />;
                })}
            </tbody>
        </table>;
}

type ExpressionElementRowProps = {
    sign: string,
    css: string,
    maxNumberOfBits: number,
    emphasizeBytes: boolean,
    allowFlipBits: boolean,
    allowSignChange: boolean,
    expressionItem: ExpressionElement,
    /** How this row looked before any edits; undo returns to it. */
    originalItem: ExpressionElement | undefined,
    /** Replaces the operand this row shows. Not set for rows that can't be edited (results). */
    onChange: ((operand: Operand) => void) | undefined,
    annotateTypes: boolean
};

function ExpressionElementTableRow(props: ExpressionElementRowProps) {
    const { sign, css, maxNumberOfBits, emphasizeBytes, allowFlipBits, allowSignChange, expressionItem, originalItem, annotateTypes, onChange } = props;

    // The operand this row shows and edits, and the same operand before any edits (for undo).
    const scalar = expressionItem.getUnderlyingOperand();
    const original = originalItem?.getUnderlyingOperand();

    function changeValue(newValue: Integer) {
        onChange?.(scalar.withValue(newValue));
    }

    function onBitClicked(args: BitClickedEventArg) {

        const { bitIndex, binaryStringLength } = args;

        const maxBitSize = scalar.value.maxBitSize;

        const rightIndex = binaryStringLength - bitIndex;

        if (rightIndex <= maxBitSize) {
            const pad = scalar.value.maxBitSize - binaryStringLength;
            const newValue = calc.flipBit(scalar.value, pad + bitIndex);
            changeValue(newValue);
            return;
        }

        const space = (binaryStringLength - bitIndex - maxBitSize);
        changeValue(calc.addSpace(scalar.value, space));
        loglevel.debug("Operand size changed");
    }

    function onChangeSign() {
        changeValue(scalar.value.signed ? scalar.value.toUnsigned() : scalar.value.toSigned());
    }

    function getLabel(): string {

        // For expressions like |~2
        // TODO: find a better way...
        if (expressionItem.isOperator) {
            const ex = expressionItem as Operator;
            return ex.operator + getLabelString(ex.getUnderlyingOperand());
        }

        return getLabelString(expressionItem.getUnderlyingOperand());
    }

    function getAlternative() {

        if (expressionItem.isOperator) {
            const res = expressionItem.evaluate();
            return formatter.numberToString(res.value, res.base);
        }

        const v = expressionItem.evaluate();
        const altBase = formatter.getAlternativeBase(v.base);
        return formatter.numberToString(v.value, altBase);
    }

    function getControlButtons(): React.ReactNode {

        const buttons = [];

        if (scalar.value.value < 0)
            buttons.push(<IconWithToolTip key="tip" icon={iconTip}>
               <div className='accent1 tooltip-header'>Two's Complement</div>
                    <p>
                        This is a negative number. It's binary representation is <u>inverted</u> using <strong>Two's Complement</strong> operation.
                    </p>
                    {annotateTypes ? null : <p>To see full in-memory binary representation, go to <b>Settings</b> and enable <b>Annotate Data Types</b> toggle. </p>}
            </IconWithToolTip>)

        if (onChange && original && !original.value.isTheSame(scalar.value))
            buttons.push(<button key="undo" title='Undo all changes' className='undo' data-control="undo" onClick={() => onChange(original)}><FontAwesomeIcon icon={iconUndo} /></button>);

        return <React.Fragment>{buttons}</React.Fragment>
    }

    function getInfo() {

        const op = expressionItem.getUnderlyingOperand();

        const children = [];
        let title = `BitwiseCmd treats this number as ${op.value.maxBitSize}-bit integer`;
        let text = `${op.value.maxBitSize}-bit `;

        const signedStr = op.value.signed ? 'signed' : 'unsigned';
        const signedOther = op.value.signed ? 'unsigned' : 'signed';
        const signedButtonTitle = `Click to change to ${signedOther} preserving the same bits`;

        if (op.label.length > 0) {
            text += " (converted)";
            title += ". This number was converted to facilitate bitwise operation with an operand of a different type.";
        }

        children.push(<span key="size" title={title} style={{ cursor: "help" }}>{text.trim()}</span>);

        if (allowSignChange)
            children.push(<button key="sign" className='accent1 link-button' title={signedButtonTitle} onClick={onChangeSign}>{signedStr}</button>);
        else
            children.push(<span key="sign" className='accent1'>&nbsp;{signedStr}</span>)

        return <React.Fragment>{children}</React.Fragment>
    }

    const result = expressionItem.evaluate();
    const bin = formatter.numberToString(result.value, 'bin', maxNumberOfBits);
    const signBitIndex = result.value.signed && bin.length >= result.value.maxBitSize ? bin.length - result.value.maxBitSize : -1;
    const valueSize = calc.numberOfBitsDisplayed(result.value);

    return <tr className={"row-with-bits " + css}>
        <td className="sign">{sign}</td>
        <td className="label">
            <span>{getLabel()}</span>
        </td>
        <td className="bin">
            <BinaryStringView
                emphasizeBytes={emphasizeBytes}
                binaryString={bin}
                allowFlipBits={allowFlipBits}
                signBitIndex={signBitIndex}
                valueBitSize={valueSize}
                onBitClicked={onBitClicked} />
        </td>
        <td className="other">{getAlternative()}</td>
        <td className="info accent1" data-test-name='ignore'>{annotateTypes ? getInfo() : null}</td>
        <td className='undo' data-test-name='ignore'>
            {getControlButtons()}
        </td>
    </tr>;
}

function tryCreateModel(expression: Expression, emphasizeBytes: boolean, annotateTypes: boolean): BitwiseResultViewModel | null {
    try {
        return BitwiseResultViewModel.createModel(expression, emphasizeBytes, annotateTypes);
    }
    catch {
        return null;
    }
}

function getLabelString(op: Operand): string {
    return formatter.numberToString(op.value, op.base === 'bin' ? 'dec' : op.base);
}
