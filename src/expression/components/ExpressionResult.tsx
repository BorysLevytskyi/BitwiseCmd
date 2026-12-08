import { useMemo } from 'react';
import type AppState from '../../shell/AppState';
import useAppState from '../../shell/useAppState';
import { parseExpression } from '../parseExpression';
import BitwiseResultView from './BitwiseResultView';
import OperatorOrderInfo from './OperatorOrderInfo';

type ExpressionResultProps = {
    input: string;
    appState: AppState;
};

/**
 * Re-renders an expression result when the settings it depends on change.
 * The expression is parsed again when the operator order changes, which also drops any bit edits.
 */
function ExpressionResult({ input, appState }: ExpressionResultProps) {
    const emphasizeBytes = useAppState(appState, s => s.emphasizeBytes);
    const annotateTypes = useAppState(appState, s => s.annotateTypes);
    const dimExtraBits = useAppState(appState, s => s.dimExtraBits);
    const operatorOrder = useAppState(appState, s => s.operatorOrder);
    const showBitRuler = useAppState(appState, s => s.showBitRuler);
    const decimalOnRight = useAppState(appState, s => s.decimalOnRight);

    const expression = useMemo(() => parseExpression(input, operatorOrder), [input, operatorOrder]);

    return <>
        <OperatorOrderInfo input={input} expression={expression} operatorOrder={operatorOrder} />
        <BitwiseResultView key={operatorOrder} expression={expression} emphasizeBytes={emphasizeBytes} annotateTypes={annotateTypes} dimExtraBits={dimExtraBits} showBitRuler={showBitRuler} decimalOnRight={decimalOnRight} />
    </>;
}

export default ExpressionResult;
