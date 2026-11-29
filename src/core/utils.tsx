import type { Integer, JsNumber} from "./Integer";
import { isInteger } from "./Integer";

function chunkifyString(input: string, chunkSize: number) : string[] {
    
    const result : string[] = [];
    for(let i=0;i<input.length;i+=chunkSize) {
        result.push(input.slice(i, i + chunkSize));
    }

    return result;
}

function asIntN(num: JsNumber | Integer) : number {
    if(isInteger(num))
        return asIntN(num.value);

    return typeof num === "bigint" ? parseInt(num.toString()): num;
}

/** Random integer between `from` and `to`, inclusive. */
function random(from: number, to: number) {
    return from + Math.floor(Math.random() * (to - from + 1));
}

function randomBool() {
    return random(1, 10000) % 2 === 0;
}

function logLines(...params: unknown[]) {
    console.log(params.join('\n'));
}

export {chunkifyString, asIntN, random, randomBool, logLines};