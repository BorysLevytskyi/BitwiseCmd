import { INT32_MAX_VALUE } from "../core/const";
import { asInteger } from "../core/Integer";
import Operand from "./Operand";


it('converts numbers to bigint', () => {
    const int32 = new Operand(INT32_MAX_VALUE);
    const int64 = new Operand(BigInt(INT32_MAX_VALUE+1));

    expect(int32.value.maxBitSize).toBe(32);
    expect(int64.value.maxBitSize).toBe(64);
});

it('returns a new operand from withValue() and withLabel()', () => {
    const op = new Operand(1, 'hex');

    const changed = op.withValue(asInteger(2)).withLabel('converted');

    expect(changed.value.num()).toBe(2);
    expect(changed.base).toBe('hex');
    expect(changed.label).toBe('converted');
    expect(op.value.num()).toBe(1);
    expect(op.label).toBe('');
});
