import {emBin} from "../core/formatter";
import { getAddressSpaceSize } from "./subnet-utils";

export type OctetNumber = 1 | 2 | 3 | 4;
export type NetworkClass = 'a' | 'b' | 'c' | 'd' | 'e';

export class IpAddressWithSubnetMask {
    maskBits: number;
    ipAddress: IpAddress;

    constructor(ipAddress: IpAddress, maskBits: number) {
        this.ipAddress = ipAddress;
        this.maskBits = maskBits;
    }

    getAdressSpaceSize(): number {
        return getAddressSpaceSize(this.maskBits);
    }

    toString() {
        return `${this.ipAddress.toString()}/${this.maskBits}`;
    }
}

/** An IPv4 address. Immutable: `withOctet()` returns a new address. */
export class IpAddress {

    readonly firstByte: number;
    readonly secondByte: number;
    readonly thirdByte: number;
    readonly fourthByte: number;

    constructor(firstByte: number, secondByte: number, thirdByte: number, fourthByte: number) {
        this.firstByte = firstByte;
        this.secondByte = secondByte;
        this.thirdByte = thirdByte;
        this.fourthByte = fourthByte;
    }

    toString(): string {
        return `${this.firstByte}.${this.secondByte}.${this.thirdByte}.${this.fourthByte}`;
    }

    toBinaryString(skipDots?: boolean) {
        
        if(!skipDots)
            return `${emBin(this.firstByte)}.${emBin(this.secondByte)}.${emBin(this.thirdByte)}.${emBin(this.fourthByte)}`;
        else 
            return `${emBin(this.firstByte)}${emBin(this.secondByte)}${emBin(this.thirdByte)}${emBin(this.fourthByte)}`;
    }

    withOctet(octet: OctetNumber, value: number): IpAddress {
        return new IpAddress(
            octet === 1 ? value : this.firstByte,
            octet === 2 ? value : this.secondByte,
            octet === 3 ? value : this.thirdByte,
            octet === 4 ? value : this.fourthByte);
    }
}

export class SubnetCommand {
    cidr: IpAddressWithSubnetMask; // TODO: rename to cidr
    constructor(cidr: IpAddressWithSubnetMask) {
        this.cidr = cidr;
    }
    
    toString() {
        return this.cidr.toString();
    }
}

export class VpcCommand {
    cidr: IpAddressWithSubnetMask;
    subnetBits: number;
    constructor(cidr: IpAddressWithSubnetMask) {
        this.cidr = cidr;
        this.subnetBits = 3;
    }

    toString() {
        return this.cidr.toString();
    }
}
