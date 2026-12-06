import Operand from './Operand';
import ListOfNumbers from './ListOfNumbers';
import BitwiseOperation from './BitwiseOperation';
import type { ExpressionNode } from './ExpressionNode';
import { BinaryNode, UnaryNode } from './ExpressionNode';
import type { Expression } from './expression-interfaces';
import { numberParser } from './numberParser';

export { default as Operand } from './Operand';
export { BinaryNode, UnaryNode } from './ExpressionNode';
export type { ExpressionNode } from './ExpressionNode';
export { default as ListOfNumbers } from './ListOfNumbers';
export { default as BitwiseOperation } from './BitwiseOperation';

interface IExpressionParserFactory {
    canCreate: (input: string) => boolean;
    create: (input: string) => Expression;
};

class ExpressionParser {
    factories: IExpressionParserFactory[];
    
    constructor() {
        this.factories = [];
    };

    canParse (input: string) : boolean {
        const trimmed = input.replace(/^\s+|\s+$/, '');
        return this.factories.some(f => f.canCreate(trimmed));
    };

    parse (input: string) : Expression | null {
        const trimmed = input.replace(/^\s+|\s+$/, '');
        const factory = this.factories.find(f => f.canCreate(trimmed));
        return factory ? factory.create(trimmed) : null;
    };

    addFactory (factory: IExpressionParserFactory) {
      this.factories.push(factory);
    }
}

class ListOfNumbersExpressionFactory implements IExpressionParserFactory
{
    canCreate (input: string): boolean {
        if(input.length === 0) return false;

        return input.split(' ')
            .filter(p => p.length > 0)
            .map(p => numberParser.caseParse(p))
            .filter(n => !n)
            .length === 0;
    };

    create (input : string) : Expression {
        
        const numbers = input.split(' ')
            .filter(p => p.length > 0)
            .map(m => parseScalarValue(m));

        return new ListOfNumbers(input, numbers);
    }
}

class BitwiseOperationExpressionFactory implements IExpressionParserFactory {
    fullRegex: RegExp;

    constructor() {
        this.fullRegex = /^[-,~,<,>,&,^|,*,/,-,b,x,l,s,u,a-f,0-9,+()\s]+$/i;
    }

    canCreate (input: string) : boolean {
        this.fullRegex.lastIndex = 0;
        return this.fullRegex.test(this.normalizeString(input));
    };

    create (input: string) : Expression {
        const normalizedString = this.normalizeString(input);
        return new BitwiseOperation(normalizedString, new OperationParser(normalizedString).parse());
    };

    normalizeString (input : string): string {
        return input.replace(/\s+/g,'');
    };
}

const OPERATOR = /<<|>>>|>>|\||&|\^|\+|\*|\/|-/y;
const NUMBER = /-?[bxlsua-f0-9]+/iy;

/**
 * Parses an operation such as `1|(2&~3)`. Operators are applied left-to-right,
 * so each operator takes everything before it as its left operand. Brackets group a part of the expression to compute first.
 *
 *     operation := term (operator term)*
 *     term      := "~" term | "(" operation ")" | number
 */
class OperationParser {
    private readonly text: string;
    private pos = 0;

    constructor(text: string) {
        this.text = text;
    }

    parse() : ExpressionNode {
        const root = this.parseOperation();

        if (this.pos < this.text.length) {
            if (this.peek() === ')')
                throw new Error(`Closing bracket at position ${this.pos + 1} has no opening bracket`);

            throw new Error(`Operator is missing before ${this.text.substring(this.pos)}`);
        }

        return root;
    }

    private parseOperation() : ExpressionNode {
        let root = this.parseTerm();

        while (this.pos < this.text.length && this.peek() !== ')') {
            const operator = this.match(OPERATOR);
            if (operator === null)
                throw new Error(`Operator is missing before ${this.textOfNextTerm()}`);

            root = new BinaryNode(root, operator, this.parseTerm());
        }

        return root;
    }

    private parseTerm() : ExpressionNode {
        const c = this.peek();

        if (c === '~') {
            this.pos++;
            return new UnaryNode('~', this.parseTerm());
        }

        if (c === '(') {
            const open = this.pos;
            this.pos++;
            const inner = this.parseOperation();

            if (this.peek() !== ')')
                throw new Error(`Opening bracket at position ${open + 1} is not closed`);

            this.pos++;
            return inner;
        }

        const num = this.match(NUMBER);
        if (num !== null)
            return parseScalarValue(num);

        if (c === undefined)
            throw new Error(this.text.length === 0 ? "Expression is empty" : `Operand is missing at the end of ${this.text}`);

        if (c === ')')
            throw new Error(`Operand is missing before ) at position ${this.pos + 1}`);

        const operator = this.match(OPERATOR);
        if (operator !== null)
            throw new Error(`Operator ${operator} is missing its left operand`);

        throw new Error(`Can't parse operand at ${this.text.substring(this.pos)}`);
    }

    /** The text of the term that starts at the current position, for error messages. */
    private textOfNextTerm() : string {
        const start = this.pos;
        try {
            this.parseTerm();
            return this.text.substring(start, this.pos);
        }
        catch {
            return this.text.substring(start);
        }
    }

    private peek() : string | undefined {
        return this.text[this.pos];
    }

    /** Consumes and returns the text `regex` matches at the current position, or returns null. */
    private match(regex: RegExp) : string | null {
        regex.lastIndex = this.pos;
        const m = regex.exec(this.text);
        if (m === null)
            return null;

        this.pos += m[0].length;
        return m[0];
    }
}

function parseScalarValue(input : string) : Operand {
    const n = numberParser.parse(input);
    const sv = new Operand(n.value, n.base);
    if(sv.value.maxBitSize !== n.value.maxBitSize) throw new Error("Gotcha!");
    return sv;
}

const parser = new ExpressionParser();
parser.addFactory(new ListOfNumbersExpressionFactory());
parser.addFactory(new BitwiseOperationExpressionFactory());

export {parser};
