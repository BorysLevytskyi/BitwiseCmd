import { Operand, ListOfNumbers, BitwiseOperation, UnaryNode } from '../expression';
import type { ExpressionNode } from '../expression';
import { applyOperator, countOperands } from '../ExpressionNode';
import type { Expression } from '../expression-interfaces';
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
    /** The number this row describes: its label, its data type, and the bits a click flips. */
    operand: Operand;
    /** An operator applied to `operand` before it is shown, e.g. "~" in the "|~2" row. Prefixes the label. */
    prefix: string;
    /** The number whose bits this row shows: `operand`, or the result of applying `prefix` to it. */
    value: Operand;
    allowFlipBits: boolean;
    maxBitSize: number;
    /** The index of the operand (in the order operands are written) this row shows. Set only for rows of numbers the user typed, which can be edited. */
    operandIndex?: number;
}

/** A computed value and the row that shows it. */
type Step = {
    value: Operand;
    row: number;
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
        expr.children.forEach((op, i) => model.addOperandRow('', op, i));
        model.maxNumberOfBits = BitwiseResultViewModel.applyEmphasizeBytes(model.maxNumberOfBits, model.emphasizeBytes);
        return model;
    }

    /** Shows how the expression is computed: a row for every operand and every intermediate result, in the order they are computed. */
    static buildBitwiseOperation (expr : BitwiseOperation, config : Config) {
        const m = new BitwiseResultViewModel(config);
        m.addNode(expr.root, 0);
        m.maxNumberOfBits = BitwiseResultViewModel.applyEmphasizeBytes(m.maxNumberOfBits, m.emphasizeBytes);
        return m;
    };

    /**
     * Adds the rows that compute `node`. `firstOperand` is the index of the first operand of `node` in the whole expression.
     * Returns the value of `node` and the row that shows it.
     */
    private addNode(node: ExpressionNode, firstOperand: number) : Step {
        if(node instanceof Operand)
            return { value: node, row: this.addOperandRow('', node, firstOperand) };

        if(node instanceof UnaryNode)
            return this.addUnaryNode(node, firstOperand);

        const left = this.addNode(node.left, firstOperand);
        const rightOperand = firstOperand + countOperands(node.left);

        if(node.isShift) {
            // Rows for a shift amount that has to be computed first.
            if(!isSimple(node.right))
                this.addNode(node.right, rightOperand);

            const { result } = applyOperator(left.value, node.operator, node.right.evaluate());
            return { value: result, row: this.addResultRow(node.operator + formatNode(node.right), result) };
        }

        // An operand, or an operator applied to an operand (e.g. "~2"), shares the row with the operator.
        // Anything else gets its own rows first.
        const right = isSimple(node.right) ? null : this.addNode(node.right, rightOperand);
        const { result, left: leftUsed, right: rightUsed } = applyOperator(left.value, node.operator, right?.value ?? node.right.evaluate());

        // Operands converted to a common type are shown converted.
        if(leftUsed !== left.value)
            this.replaceOperand(left.row, leftUsed);

        if(node.right instanceof Operand)
            this.addOperandRow(node.operator, rightUsed, rightOperand);
        else if(node.right instanceof UnaryNode && node.right.operand instanceof Operand)
            this.addRow({
                sign: node.operator,
                css: '',
                operand: node.right.operand,
                prefix: node.right.operator,
                value: node.right.evaluate(),
                allowFlipBits: this.allowFlipBits,
                maxBitSize: node.right.operand.value.maxBitSize,
                operandIndex: rightOperand
            }, node.right.operand);
        else
            this.addResultRow(node.operator, rightUsed);

        return { value: result, row: this.addResultRow('=', result) };
    }

    private addUnaryNode(node: UnaryNode, firstOperand: number) : Step {
        const result = node.evaluate();

        if(node.operand instanceof Operand) {
            // "~2": the operand with the operator, then the result.
            this.addRow({
                sign: node.operator,
                css: '',
                operand: node.operand,
                prefix: '',
                value: node.operand,
                allowFlipBits: this.allowFlipBits,
                maxBitSize: result.value.maxBitSize,
                operandIndex: firstOperand
            }, result);

            return { value: result, row: this.addResultRow('=', result) };
        }

        this.addNode(node.operand, firstOperand);
        return { value: result, row: this.addResultRow(node.operator, result) };
    }

    /** Adds a row and returns its index. `bitsOf` is the number whose size the row needs room for. */
    private addRow(row: ExpressionRowModel, bitsOf: Operand) : number {
        this.maxNumberOfBits = Math.max(this.calcMaxNumberOfBits(bitsOf), this.maxNumberOfBits);
        return this.items.push(row) - 1;
    }

    /** Shows `operand` in row `index` in place of the number it showed before. */
    private replaceOperand(index: number, operand: Operand) {
        const row = this.items[index];
        if(row === undefined)
            throw new Error(`Row ${index} does not exist`);

        this.items[index] = { ...row, operand, value: operand, prefix: '', maxBitSize: operand.value.maxBitSize };
        this.maxNumberOfBits = Math.max(this.calcMaxNumberOfBits(operand), this.maxNumberOfBits);
    }

    /** Adds a row for a number the user typed, which can be edited. */
    private addOperandRow(sign: string, operand: Operand, operandIndex: number) : number {
        return this.addRow({
            sign,
            css: '',
            operand,
            prefix: '',
            value: operand,
            allowFlipBits: this.allowFlipBits,
            maxBitSize: operand.value.maxBitSize,
            operandIndex
        }, operand);
    };

    /** Adds a row for a computed number, which can't be edited. */
    private addResultRow(sign: string, result : Operand) : number {
        return this.addRow({
            sign,
            css: 'expression-result',
            operand: result,
            prefix: '',
            value: result,
            allowFlipBits: false,
            maxBitSize: result.value.maxBitSize
        }, result);
    };

    calcMaxNumberOfBits (op: Operand) {
       return calc.numberOfBitsDisplayed(op.value);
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

/** Whether `node` is shown in the same row as the operator applied to it: an operand, or "~" applied to an operand. */
function isSimple(node: ExpressionNode) : boolean {
    return node instanceof Operand || (node instanceof UnaryNode && node.operand instanceof Operand);
}

/** Formats `node` the way it would be typed, with its numbers in the base they were typed in. */
function formatNode(node: ExpressionNode) : string {
    if(node instanceof Operand)
        return formatter.numberToString(node.value, node.base);

    if(node instanceof UnaryNode)
        return node.operator + formatNode(node.operand);

    return `(${formatNode(node.left)}${node.operator}${formatNode(node.right)})`;
}
