import { useReducer } from 'react';
import formatter from '../../core/formatter'
import BinaryStringView from '../../core/components/BinaryString';
import type { IpAddress, OctetNumber } from '../models';

type IpAddressViewProps = {
    ipAddresses: IpAddress[]
};

export function IpAddressView({ ipAddresses }: IpAddressViewProps) {
    // IpAddress is mutated in place by setOctet(), so re-render explicitly after a bit flip.
    const [, rerender] = useReducer((x: number) => x + 1, 0);

    function onFlippedBit(binaryString: string, number: OctetNumber, ip: IpAddress) {
        ip.setOctet(number, parseInt(binaryString, 2));
        rerender();
    }

    function bin(value: number, octetNumber: OctetNumber, ip: IpAddress) {
        return <BinaryStringView
            binaryString={fmt(value)}
            key={octetNumber}
            emphasizeBytes={false}
            allowFlipBits={true}
            className={`octet-${octetNumber}`}
            onBitClicked={e => onFlippedBit(e.newBinaryString, octetNumber, ip)} />;
    }

    return <table className="expression">
        <tbody>
            {ipAddresses.map((ip, i) => <tr key={i} className='row-with-bits'>
                    <td className="label"><strong>{ip.toString()}</strong></td>
                    <td className="bin">
                        {bin(ip.firstByte, 1, ip)}<span className="soft">.</span>
                        {bin(ip.secondByte, 2, ip)}<span className="soft">.</span>
                        {bin(ip.thirdByte, 3, ip)}<span className="soft">.</span>
                        {bin(ip.fourthByte, 4, ip)}
                    </td>
                </tr>)}
        </tbody>
    </table>;
}

function fmt(num: number) : string {
    return formatter.padLeft(formatter.numberToString(num, 'bin'), 8, '0');
}

export default IpAddressView;
