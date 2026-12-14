import React, { useState } from 'react';
import type { FlipBitEventArg as BitClickedEventArg } from '../../core/components/BinaryString';
import BinaryStringView, { BitRulerView } from '../../core/components/BinaryString';
import type { Expression } from '../expression-interfaces';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRotateLeft as iconUndo, faDownLeftAndUpRightToCenter as iconCollapseAll, faUpRightAndDownLeftFromCenter as iconExpandAll } from '@fortawesome/free-solid-svg-icons';
import { faCircleQuestion as iconTip } from '@fortawesome/free-regular-svg-icons';
import IconWithToolTip from '../../shell/components/IconWithTooltip';
import ResultAction from '../../shell/components/ResultActions';
import type { ResultRow, ResultTable } from './resultTable';
import { buildResultTable, flipBit, toggleSign, undo } from './resultTable';

type BitwiseResultViewProps = {
    expression: Expression;
    emphasizeBytes: boolean;
    annotateTypes: boolean,
    dimExtraBits: boolean,
    /** Shows the position of each bit above the binary digits. */
    showBitRuler?: boolean,
    /** Shows a typed base-10 number as hex on the left and its base-10 value on the right. */
    decimalOnRight?: boolean
}

/** Shows a result table (see `resultTable.ts`) and keeps what the user changed in it: edited operands, closed groups. */
export default function BitwiseResultView({ expression, emphasizeBytes, annotateTypes, dimExtraBits, showBitRuler = false, decimalOnRight = false }: BitwiseResultViewProps) {

    // Edits (bit flips, sign changes, undo) replace an operand and produce a new expression.
    // The `expression` prop is never changed, so undo can return to it.
    const [current, setCurrent] = useState(expression);
    const [widestSeen, setWidestSeen] = useState(0);
    // Groups are open unless the user closed them. Group ids stay the same when operands are edited.
    const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(new Set());

    let table: ResultTable;

    try {
        table = buildResultTable(current, expression, { emphasizeBytes, annotateTypes, showBitRuler, decimalOnRight }, { closedGroups, widestSeen });
    }
    catch (err) {
        const text = err instanceof Error ? err.message : String(err);
        return <div className='error'>Error: {text}</div>
    }

    if (table.seenBitWidth > widestSeen)
        setWidestSeen(table.seenBitWidth);

    function toggleGroup(groupId: string) {
        setClosedGroups(closed => {
            const next = new Set(closed);
            if (!next.delete(groupId))
                next.add(groupId);
            return next;
        });
    }

    const { rows, maxDepth, groupIds, anyGroupOpen } = table;

    return <>
        {groupIds.length === 0 ? null :
            <ResultAction>
                <button type="button" className="hashLink" data-control="toggle-groups"
                    title={anyGroupOpen ? 'Hide the steps of all parts in brackets' : 'Show the steps of all parts in brackets'}
                    aria-label={anyGroupOpen ? 'Collapse all' : 'Expand all'}
                    onClick={() => setClosedGroups(anyGroupOpen ? new Set(groupIds) : new Set())}>
                    <FontAwesomeIcon className="icon" icon={anyGroupOpen ? iconCollapseAll : iconExpandAll} size="xs" />
                </button>
            </ResultAction>}
        <table className={dimExtraBits ? "expression dim-extra-bits" : "expression"} style={maxDepth > 0 ? { '--group-depth': maxDepth } as React.CSSProperties : undefined}>
            {table.rulerLength > 0 ? <thead>
                <tr className="bit-ruler" data-test-name="ignore">
                    {maxDepth > 0 ? <td className="group-rails" /> : null}
                    <td className="sign" />
                    <td className="label" />
                    <td className="bin"><BitRulerView length={table.rulerLength} emphasizeBytes={emphasizeBytes} /></td>
                    <td colSpan={3} />
                </tr>
            </thead> : null}
            <tbody>
                {rows.map(row => <ExpressionElementTableRow
                    key={row.key}
                    row={row}
                    onToggleGroup={row.group === undefined ? undefined : () => toggleGroup(row.group?.id ?? '')}
                    onEdit={row.editable ? edit => setCurrent(c => edit(c, row)) : undefined}
                    allowSignChange={table.allowSignChange}
                    emphasizeBytes={emphasizeBytes}
                    annotateTypes={annotateTypes} />)}
            </tbody>
        </table>
    </>;
}

type ExpressionElementRowProps = {
    row: ResultRow,
    onToggleGroup: (() => void) | undefined,
    /** Applies an edit to the expression. Not set for rows that can't be edited (results). */
    onEdit: ((edit: (expression: Expression, row: ResultRow) => Expression) => void) | undefined,
    emphasizeBytes: boolean,
    allowSignChange: boolean,
    annotateTypes: boolean
};

function ExpressionElementTableRow({ row, onToggleGroup, onEdit, emphasizeBytes, allowSignChange, annotateTypes }: ExpressionElementRowProps) {
    const { sign, css, allowFlipBits, rails, group, type, bin, signBitIndex, valueBitSize } = row;

    function onBitClicked({ bitIndex }: BitClickedEventArg) {
        onEdit?.((expression, r) => flipBit(expression, r, bitIndex));
    }

    function getControlButtons(): React.ReactNode {

        const buttons = [];

        if (row.negative)
            buttons.push(<IconWithToolTip key="tip" icon={iconTip}>
               <div className='accent1 tooltip-header'>Two's Complement</div>
                    <p>
                        This is a negative number. It's binary representation is <u>inverted</u> using <strong>Two's Complement</strong> operation.
                    </p>
                    {annotateTypes ? null : <p>To see full in-memory binary representation, go to <b>Settings</b> and enable <b>Annotate Data Types</b> toggle. </p>}
            </IconWithToolTip>)

        if (onEdit && row.canUndo)
            buttons.push(<button key="undo" title='Undo all changes' className='undo' data-control="undo" onClick={() => onEdit(undo)}><FontAwesomeIcon icon={iconUndo} /></button>);

        return <React.Fragment>{buttons}</React.Fragment>
    }

    function getInfo() {

        const children = [];
        let title = `BitwiseCmd treats this number as ${type.bitSize}-bit integer`;
        let text = `${type.bitSize}-bit `;

        const signedStr = type.signed ? 'signed' : 'unsigned';
        const signedOther = type.signed ? 'unsigned' : 'signed';
        const signedButtonTitle = `Click to change to ${signedOther} preserving the same bits`;

        if (type.converted) {
            text += " (converted)";
            title += ". This number was converted to facilitate bitwise operation with an operand of a different type.";
        }

        children.push(<span key="size" title={title} style={{ cursor: "help" }}>{text.trim()}</span>);

        if (allowSignChange)
            children.push(<button key="sign" className='accent1 link-button' title={signedButtonTitle} onClick={() => onEdit?.(toggleSign)}>{signedStr}</button>);
        else
            children.push(<span key="sign" className='accent1'>&nbsp;{signedStr}</span>)

        return <React.Fragment>{children}</React.Fragment>
    }

    return <tr className={"row-with-bits " + css}>
        {rails === null ? null :
            <td className="group-rails" data-test-name="ignore">
                {rails.map((r, level) => <span key={level} style={{ left: `${level * 0.6}em` }}
                    className={'rail' + (r.start ? ' rail-start' : '') + (r.end ? ' rail-end' : '')} />)}
            </td>}
        <td className="sign">{sign}</td>
        <td className="label">
            {group === undefined || onToggleGroup === undefined
                ? <span>{row.label}</span>
                : <button type="button" className="group-toggle" aria-expanded={group.open}
                    title={group.open ? 'Hide the steps of this part' : 'Show the steps of this part'}
                    onClick={onToggleGroup}>{row.label}</button>}
        </td>
        <td className="bin">
            <BinaryStringView
                emphasizeBytes={emphasizeBytes}
                binaryString={bin}
                allowFlipBits={allowFlipBits}
                signBitIndex={signBitIndex}
                valueBitSize={valueBitSize}
                onBitClicked={onBitClicked} />
        </td>
        <td className="other">{row.other}</td>
        <td className="info accent1" data-test-name='ignore'>{annotateTypes ? getInfo() : null}</td>
        <td className='undo' data-test-name='ignore'>
            {getControlButtons()}
        </td>
    </tr>;
}
