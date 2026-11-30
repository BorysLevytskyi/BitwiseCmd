import type { CommandOptions } from '../shell/cmd';
import type { CommandDefinition } from '../shell/commands';
import { registerCommands } from '../shell/commands';
import type { AppModule } from '../shell/interfaces';
import ErrorResultView from '../shell/components/ErrorResultView';
import IpAddressView from './components/IpAddressView';
import ipAddressParser, {ParsingError} from './ip-parser';
import { IpAddress, IpAddressWithSubnetMask, SubnetCommand, VpcCommand } from "./models";
import SubnetView from './components/SubnetView';
import { createSubnetMaskIp } from './subnet-utils';
import {sendAnalyticsEvent} from '../shell/analytics';
import VpcView from './components/VpcView';

/** IP addresses, `subnet` and `vpc`. */
export const networkingCommands: CommandDefinition[] = [{
    match: input => ipAddressParser.parse(input) !== null,
    run: c => {
        const result = ipAddressParser.parse(c.input);

        if(result === null)
            throw new Error(`Can't parse IP address: ${c.input}`);

        if(result instanceof ParsingError)
            return <ErrorResultView errorMessage={result.errorMessage} />;

        if(result instanceof SubnetCommand) {
            trackCommand('SubnetCommand', c.options);
            return <SubnetView subnet={result} />;
        }

        if(result instanceof VpcCommand) {
            trackCommand('VpcCommand', c.options);
            return <VpcView vpc={result} />;
        }

        const ipAddresses : IpAddress[] = [];

        result.forEach(r => {
            if(r instanceof IpAddressWithSubnetMask)
            {
                ipAddresses.push(r.ipAddress);
                ipAddresses.push(createSubnetMaskIp(r));
            }
            else if(r instanceof IpAddress) {
                ipAddresses.push(r);
            }
        });

        trackCommand("IpAddressesInput", c.options);

        return <IpAddressView ipAddresses={ipAddresses} />;
    }
}];

function trackCommand(action: string, ops: CommandOptions) {
    if(!ops.doNotTrack) {
        sendAnalyticsEvent({
            eventCategory: "NetworkingCommand",
            eventAction: action
        });
    }
}

const networkingAppModule: AppModule = {
    setup(appState, cmd) {
        registerCommands(cmd, appState, networkingCommands);
    }
};

export default networkingAppModule;
