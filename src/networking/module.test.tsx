import { render } from '@testing-library/react';
import type { CommandInput } from '../shell/cmd';
import { findCommand } from '../shell/commands';
import { networkingCommands } from './module';

function run(input: string) {
    const command = findCommand(networkingCommands, input);
    if (command === undefined)
        throw new Error(`No command for '${input}'`);

    const c: CommandInput = { input, options: { doNotTrack: true } };
    return render(command.run(c) ?? <></>).container;
}

describe('networking commands', () => {
    it('does not handle input that is not an IP address', () => {
        expect(findCommand(networkingCommands, '1|2')).toBeUndefined();
    });

    it('shows an IP address and its subnet mask', () => {
        const rows = run('192.168.0.1/24').querySelectorAll('tr');

        expect(rows).toHaveLength(2);
        expect(rows[0]?.textContent).toContain('192.168.0.1');
        expect(rows[1]?.textContent).toContain('255.255.255.0');
    });

    it('shows an error for an invalid address', () => {
        expect(run('256.0.0.1').textContent).toContain("doesn't represent a valid IP address");
    });

    it('handles subnet and vpc commands', () => {
        expect(run('subnet 192.168.24.1/24').textContent).toContain('192.168.24.255');
        expect(run('vpc 192.168.24.1/24').querySelector('table')).not.toBeNull();
    });
});
