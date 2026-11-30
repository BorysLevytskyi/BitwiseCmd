import { fireEvent, render } from '@testing-library/react';
import { IpAddress } from '../models';
import IpAddressView from './IpAddressView';

describe('IpAddressView', () => {
    it('flips a bit without changing the parsed address', () => {
        const ip = new IpAddress(192, 168, 0, 1);
        const { container } = render(<IpAddressView ipAddresses={[ip]} />);

        // The last bit of the fourth octet: 00000001 -> 00000000
        const bits = container.querySelectorAll('.octet-4 span');
        fireEvent.click(bits[bits.length - 1]!);

        expect(container.querySelector('td.label')?.textContent).toBe('192.168.0.0');
        expect(ip.toString()).toBe('192.168.0.1');
    });
});

it('returns a new address from withOctet()', () => {
    const ip = new IpAddress(10, 0, 0, 1);

    expect(ip.withOctet(2, 20).toString()).toBe('10.20.0.1');
    expect(ip.toString()).toBe('10.0.0.1');
});
