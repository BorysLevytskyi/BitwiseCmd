import { INT32_MAX_VALUE, UINT32_MAX_VALUE } from "../core/const";
import type { NumberBase } from "../core/formatter";
import { Integer } from "../core/Integer";

// "_" separates digits as in C#: between digits (1_000, 1__000) or right after a 0x/0b prefix (0x_ff),
// never at the start or end of the digits (_1, 1_, 1_l).
const numberRegexString = "-?([0-9]+(?:_+[0-9]+)*|0b_*[0-1]+(?:_+[0-1]+)*|0x_*[0-9,a-f]+(?:_+[0-9,a-f]+)*)(l|s|b|ul|us|ub|u)?";
const numberRegexFullString = "^"+numberRegexString+"$"

export interface ParsedNumber {
    value: Integer;
    base: NumberBase;
    input: string;
}

class NumberParser {
    
    numberRegexString: string;

    constructor()
    {
        this.numberRegexString = numberRegexString;
    }

    caseParse(input : string) {
        const regex = new RegExp(numberRegexFullString);
        return regex.test(input);
    }

    parse (input : string) : ParsedNumber {

        if(input.length === 0) throw new Error("input is null or empty");

        const regex = new RegExp(numberRegexFullString, "i");
        
        const m = regex.exec(input);

        const [whole, numberPart, suffix = ''] = m ?? [];

        if(whole === undefined || numberPart === undefined)
            throw new Error(input + " is not a number");

        const value = parseInteger(whole, numberPart, suffix);
        
        return {
            value: value,
            base: getBase(input),
            input: input
        }
    };
}

function parseInteger(input : string, numberPart: string, suffix: string)  : Integer {
    
    const isNegative = input.startsWith('-');
    const num = BigInt(numberPart.replace(/_/g, ''));
    const signed = !suffix.startsWith('u');

    const bitSize = getSizeBySuffix(suffix, num, signed);
    const newValue = isNegative  ? -num : num;

    if(!signed && isNegative)
    {
        const asSigned = new Integer(newValue, bitSize, true);
        const bin = "0b" + asSigned.toString(2);
        return  Integer.unsigned(BigInt(bin), bitSize);
    }

    return new Integer(newValue, bitSize, signed);
}

function getSizeBySuffix(suffix: string, value : bigint, signed: boolean) {
    
    const max32 = signed ? INT32_MAX_VALUE : UINT32_MAX_VALUE;
    
    switch(suffix.replace('u', '').toLowerCase()) {
        case 'l': return 64;
        case 's': return 16;
        case 'b': return 8;
        default: return value > max32  ? 64 : 32;
    }
}

function getBase(input: string): NumberBase {

    if(input.indexOf('0b') > -1) return 'bin';
    if(input.indexOf('0x') > -1) return 'hex';
    return 'dec';
}

const numberParser = new NumberParser();

export {numberParser, numberRegexString};
