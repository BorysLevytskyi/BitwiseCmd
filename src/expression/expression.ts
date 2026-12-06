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
    regex: RegExp;

    constructor() {
        this.fullRegex = /^[-,~,<,>,&,^|,*,/,-,b,x,l,s,u,a-f,0-9,+\s]+$/i;
        this.regex = /(<<|>>|>>>|\||&|\^|\+|\*|\/|(?<!^)-)?(~?-?(?:[b,x,l,s,u,,a-f,0-9]+))/gi;
    }

    canCreate (input: string) : boolean {
        this.fullRegex.lastIndex = 0;
        return this.fullRegex.test(this.normalizeString(input));
    };

    create (input: string) : Expression {
        let m : RegExpExecArray | null;
        const normalizedString = this.normalizeString(input);

        this.regex.lastIndex = 0;

        // Operators are applied left-to-right, so each operator takes everything before it as its left operand.
        let root : ExpressionNode | null = null;

        while ((m = this.regex.exec(normalizedString)) !== null) {
            const [match, operator, num] = m;

            if (num === undefined)
                throw new Error(`Can't parse operand in "${match}"`);

            const operand = num.startsWith('~')
                ? new UnaryNode('~', parseScalarValue(num.substring(1)))
                : parseScalarValue(num);

            if (root === null) {
                if (operator !== undefined)
                    throw new Error(`Operator ${operator} is missing its left operand`);

                root = operand;
            }
            else {
                if (operator === undefined)
                    throw new Error(`Operator is missing before ${num}`);

                root = new BinaryNode(root, operator, operand);
            }
        }

        if (root === null)
            throw new Error(`Can't parse expression: ${input}`);

        return new BitwiseOperation(normalizedString, root);
    };

    normalizeString (input : string): string {
        return input.replace(/\s+/g,'');
    };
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
