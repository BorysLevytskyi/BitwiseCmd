import { useState } from 'react';
import formatter from '../../core/formatter'
import BinaryStringView from '../../core/components/BinaryString';
import type { IpAddress, OctetNumber } from '../models';

type IpAddressViewProps = {
    ipAddresses: IpAddress[]
};

export function IpAddressView({ ipAddresses }: IpAddressViewProps) {
    // A bit flip replaces the address with a new one; the parsed addresses are never changed.
    const [addresses, setAddresses] = useState(ipAddresses);

    function onFlippedBit(binaryString: string, octetNumber: OctetNumber, index: number) {
        setAddresses(list => list.map((ip, i) => i === index ? ip.withOctet(octetNumber, parseInt(binaryString, 2)) : ip));
    }

    function bin(value: number, octetNumber: OctetNumber, index: number) {
        return <BinaryStringView
            binaryString={fmt(value)}
            key={octetNumber}
            emphasizeBytes={false}
            allowFlipBits={true}
            className={`octet-${octetNumber}`}
            onBitClicked={e => onFlippedBit(e.newBinaryString, octetNumber, index)} />;
    }

    return <table className="expression">
        <tbody>
            {addresses.map((ip, i) => <tr key={i} className='row-with-bits'>
                    <td className="label"><strong>{ip.toString()}</strong></td>
                    <td className="bin">
                        {bin(ip.firstByte, 1, i)}<span className="soft">.</span>
                        {bin(ip.secondByte, 2, i)}<span className="soft">.</span>
                        {bin(ip.thirdByte, 3, i)}<span className="soft">.</span>
                        {bin(ip.fourthByte, 4, i)}
                    </td>
                </tr>)}
        </tbody>
    </table>;
}

function fmt(num: number) : string {
    return formatter.padLeft(formatter.numberToString(num, 'bin'), 8, '0');
}

export default IpAddressView;
