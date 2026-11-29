import React, { useReducer, useState } from 'react';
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

    // Rows change operands of the expression in place (bit flips, undo, sign change),
    // so the view re-renders explicitly when they report a change.
    const [, rerender] = useReducer((x: number) => x + 1, 0);

    // Once a result has been shown with N bits, keep showing at least N bits
    // so flipping a bit off doesn't make the row shrink.
    const [maxSeenNumberOfBits, setMaxSeenNumberOfBits] = useState(0);

    let model: BitwiseResultViewModel;

    try {
        model = BitwiseResultViewModel.createModel(expression, emphasizeBytes, annotateTypes);
    }
    catch (err) {
        const text = err instanceof Error ? err.message : String(err);
        return <div className='error'>Error: {text}</div>
    }

    if (model.maxNumberOfBits > maxSeenNumberOfBits)
        setMaxSeenNumberOfBits(model.maxNumberOfBits);

    const allowSignChange = expression instanceof ListOfNumbers;
    const maxAnnotatedSize = annotateTypes ? Math.max(...model.items.map(i => i.maxBitSize)) : 0;
    const finalMaxBits = Math.max(model.maxNumberOfBits, maxSeenNumberOfBits, maxAnnotatedSize);

    const onValueChanged = () => {
        loglevel.debug("onValueChanged()");
        rerender();
    };

    let css = "expression";

    if (dimExtraBits)
        css += " dim-extra-bits";

    return <table className={css}>
            <tbody>
                {model.items.map((itm, i) =>
                    <ExpressionElementTableRow
                        key={i}
                        sign={itm.sign}
                        css={itm.css}
                        allowFlipBits={itm.allowFlipBits}
                        allowSignChange={allowSignChange}
                        expressionItem={itm.expressionElement}
                        emphasizeBytes={emphasizeBytes}
                        maxNumberOfBits={finalMaxBits}
                        annotateTypes={annotateTypes}
                        onValueChanged={onValueChanged} />)}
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
    onValueChanged: () => void,
    annotateTypes: boolean
};

function ExpressionElementTableRow(props: ExpressionElementRowProps) {
    const { sign, css, maxNumberOfBits, emphasizeBytes, allowFlipBits, allowSignChange, expressionItem, annotateTypes, onValueChanged } = props;

    // The operand this row edits, and its value before any edits (for undo).
    const [{ scalar, originalValue }] = useState(() => {
        const operand = expressionItem.getUnderlyingOperand();
        return { scalar: operand, originalValue: operand.value };
    });

    function changeValue(newValue: Integer) {
        scalar.setValue(newValue);
        onValueChanged();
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
        const op = expressionItem.getUnderlyingOperand();
        changeValue(op.value.signed ? op.value.toUnsigned() : op.value.toSigned());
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

        if (!originalValue.isTheSame(scalar.value))
            buttons.push(<button key="undo" title='Undo all changes' className='undo' data-control="undo" onClick={() => changeValue(originalValue)}><FontAwesomeIcon icon={iconUndo} /></button>);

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

function getLabelString(op: Operand): string {
    return formatter.numberToString(op.value, op.base === 'bin' ? 'dec' : op.base);
}
