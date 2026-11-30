import type { Operator } from '../expression';
import { Operand, ListOfNumbers, BitwiseOperation } from '../expression';
import type { ExpressionElement, Expression } from '../expression-interfaces';
import calc from '../../core/calc';
import formatter from '../../core/formatter';

type Config = {
    emphasizeBytes: boolean;
    allowFlipBits: boolean;
    annotateDataTypes: boolean;
}

export type ExpressionRowModel = {
    sign: string;
    css: string;
    expressionElement: ExpressionElement;
    allowFlipBits: boolean;
    label: string;
    maxBitSize: number;
    /** The index of the expression child this row shows. Set only for rows of numbers the user typed, which can be edited. */
    childIndex?: number;
}

export default class BitwiseResultViewModel {

    emphasizeBytes: boolean;
    items: ExpressionRowModel[];
    maxNumberOfBits: number;
    allowFlipBits: boolean;
    annotateDataTypes: boolean;

    constructor({ emphasizeBytes, allowFlipBits, annotateDataTypes } : Config) {
        this.emphasizeBytes = emphasizeBytes;
        this.annotateDataTypes = annotateDataTypes;
        this.items = [];
        this.maxNumberOfBits = 0;
        this.allowFlipBits = allowFlipBits;
    }

    static buildListOfNumbers(expr : ListOfNumbers, config : Config) {
        const model = new BitwiseResultViewModel(config);
        expr.children.forEach((op, i) => model.addScalarRow(op, i));
        model.maxNumberOfBits = BitwiseResultViewModel.applyEmphasizeBytes(model.maxNumberOfBits, model.emphasizeBytes);
        return model;
    }

    static buildBitwiseOperation (expr : BitwiseOperation, config : Config) {

        const m = new BitwiseResultViewModel(config);

        // The left operand of the next operator, and the row that shows it.
        let prev : Operand | null = null;
        let prevRow = -1;

        expr.children.forEach((ex, i) => {
            if(ex instanceof Operand) {
                prevRow = m.addScalarRow(ex, i);
                prev = ex;
                return;
            }

            const eo = ex as Operator;

            // If it is a single NOT expression
            if(eo.isNotExpression) {
                m.addOperatorRow(eo, eo.operand, i);
                const notResult = eo.evaluate();
                prevRow = m.addExpressionResultRow(notResult);
                prev = notResult;
            }
            else if(eo.isShiftExpression){
                prev = eo.evaluate(prev ?? undefined);
                prevRow = m.addShiftExpressionResultRow(eo, prev);
            } else {
                const { result, left, right } = eo.apply(prev ?? undefined);

                // Operands converted to a common type are shown converted.
                if(left !== prev)
                    m.replaceOperand(prevRow, left);

                m.addOperatorRow(eo, eo.operand instanceof Operand ? right : eo.operand, i);
                prevRow = m.addExpressionResultRow(result);
                prev = result;
            }
        });

        m.maxNumberOfBits = BitwiseResultViewModel.applyEmphasizeBytes(m.maxNumberOfBits, m.emphasizeBytes);
        return m;
    };

    /** Adds a row and returns its index. */
    private addRow(row: ExpressionRowModel, bitsOf: Operand) : number {
        this.maxNumberOfBits = Math.max(this.calcMaxNumberOfBits(bitsOf), this.maxNumberOfBits);
        return this.items.push(row) - 1;
    }

    /** Shows `operand` in row `index` in place of the operand it showed before. */
    private replaceOperand(index: number, operand: Operand) {
        const row = this.items[index];
        if(row === undefined)
            throw new Error(`Row ${index} does not exist`);

        this.items[index] = { ...row, expressionElement: operand, maxBitSize: operand.value.maxBitSize };
        this.maxNumberOfBits = Math.max(this.calcMaxNumberOfBits(operand), this.maxNumberOfBits);
    }

    addScalarRow(expr: Operand, childIndex: number) : number {
        return this.addRow({
            sign:'',
            css: '',
            expressionElement: expr,
            allowFlipBits: this.allowFlipBits,
            label: '',
            maxBitSize: expr.value.maxBitSize,
            childIndex
        }, expr);
    };

    /** Adds a row for the operand of `expr`, shown as `operand` (which can be a converted copy of it). */
    addOperatorRow(expr: Operator, operand: ExpressionElement, childIndex: number) : number {

        const resultNumber = expr.isNotExpression ? expr.evaluate() : operand.getUnderlyingOperand();

        return this.addRow({
            sign: expr.operator,
            css: '',
            label: this.getLabel(resultNumber),
            expressionElement: operand,
            allowFlipBits: this.allowFlipBits,
            maxBitSize: resultNumber.value.maxBitSize,
            childIndex
        }, resultNumber);
    };

    addShiftExpressionResultRow(expr : Operator, resultExpr : Operand) : number {
        const child = expr.operand.getUnderlyingOperand();
        return this.addRow({
            sign: expr.operator + formatter.numberToString(child.value, child.base),
            css: 'expression-result',
            expressionElement: resultExpr,
            allowFlipBits: false,
            label: '',
            maxBitSize: resultExpr.value.maxBitSize
        }, resultExpr);
    };

    addExpressionResultRow(expr : Operand) : number {
        return this.addRow({
            sign:'=',
            css: 'expression-result',
            expressionElement: expr,
            allowFlipBits: false,
            label: '',
            maxBitSize: expr.value.maxBitSize
        }, expr);
    };

    calcMaxNumberOfBits (op: Operand) {
       return calc.numberOfBitsDisplayed(op.value);
    }

    getLabel (op: Operand) : string {

        return formatter.numberToString(op.value, op.base === 'bin' ? 'dec' : op.base)
    }

    static applyEmphasizeBytes (bits : number, emphasizeBytes : boolean) : number {

        if(emphasizeBytes && bits % 8 !== 0) {
             if(bits < 8) {
                 return 8;
             }

             const n = bits - (bits % 8);
             return n + 8;
        }

        return bits;
    };

    static createModel(expr : Expression, emphasizeBytes: boolean, annotateDataTypes: boolean) : BitwiseResultViewModel {

        if(expr instanceof ListOfNumbers) {
            return BitwiseResultViewModel.buildListOfNumbers(expr, {
                emphasizeBytes: emphasizeBytes,
                allowFlipBits: true,
                annotateDataTypes: annotateDataTypes
            });
        }

        if(expr instanceof BitwiseOperation) {
            return BitwiseResultViewModel.buildBitwiseOperation(expr, {
                emphasizeBytes: emphasizeBytes,
                allowFlipBits: true,
                annotateDataTypes: annotateDataTypes
            });
        }

        throw new Error("Cannot build BitwiseExpressionViewModel out of expression " + expr.expressionString);
    }
}
