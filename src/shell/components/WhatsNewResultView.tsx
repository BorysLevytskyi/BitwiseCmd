import type React from 'react';
import CommandLink from '../../core/components/CommandLink';
import './WhatsNewResultView.css';

type ChangelogEntry = {
    date: string,
    /** Highlights the latest entry. */
    isNew?: boolean,
    content: React.ReactNode
};

// Newest first.
const changelog: ChangelogEntry[] = [
    {
        date: 'Dec 8th, 2026',
        isNew: true,
        content: <ul>
            <li>Numbers can now be typed with <code>_</code> between digits to make them easier to read, as in C#: <code><CommandLink text="1_000_000" /></code> is <code>1000000</code>.
                It works in hex and binary too: <code><CommandLink text="0xff_ff" /></code>, <code><CommandLink text="0b1111_0000" /></code>.</li>
        </ul>
    },
    {
        date: 'Dec 7th, 2026',
        content: <ul>
            <li>New <strong>Bit Ruler</strong>: the position of each bit is shown above the binary digits of a result. Turn it on in <CommandLink text="settings" />.</li>
            <li>New <strong>Decimal on the Right</strong> setting: a base-10 number is labeled in hex, and its base-10 value is shown right of the bits. Turn it on in <CommandLink text="settings" />.</li>
            <li>Expressions now support brackets: <code><CommandLink text="12 & (5 | 3)" /></code>, <code><CommandLink text="(12 & 10) | (5 ^ (3 & 6))" /></code>.
                A part in brackets is shown as one row with its value. Click it to show or hide the steps that compute it.</li>
            <li>Operators can now be applied by C precedence: turn on <strong>C Operator Precedence</strong> in <CommandLink text="settings" />. By default they are still applied left to right.
                For example, <code><CommandLink text="1 | 2 & 3" /></code> is <code>(1|2)&amp;3</code> left to right, and <code>1|(2&amp;3)</code> with C precedence.</li>
            <li>New remainder operator <code>%</code>: <code><CommandLink text="17 % 5" /></code>. As in C and JavaScript, the result has the sign of the dividend: <code><CommandLink text="-7 % 3" /></code> is <code>-1</code>.</li>
            <li>Three new colorful themes, with numbers, operators, hex values and groups each in their own color:
                the dark <CommandLink text="oceanic" /> and <CommandLink text="spectrum" />, and the light <CommandLink text="pastel" />.</li>
            <li>Fixed bugs:
                subtracting zero no longer fails with an error: <code><CommandLink text="30 - 0" /></code> (<a href="https://github.com/BorysLevytskyi/BitwiseCmd/issues/107">#107</a>);
                an operation on two unsigned numbers now gives an unsigned result instead of a negative one: <code><CommandLink text="0xd500us | 0x27us" /></code> (<a href="https://github.com/BorysLevytskyi/BitwiseCmd/issues/72">#72</a>);
                a shift by a negative count no longer fails with an error and, as in JavaScript, uses only the low bits of the count: <code><CommandLink text="1 << -1" /></code> (<a href="https://github.com/BorysLevytskyi/BitwiseCmd/issues/108">#108</a>);
                dividing unsigned numbers now reads their highest bit as part of the number, not as a sign: <code><CommandLink text="4294967295u / 10u" /></code> is <code>429496729</code>, not <code>0</code>.</li>
        </ul>
    },
    {
        date: 'Nov 28th, 2025',
        content: <ul>
            <li>Introduced a new <CommandLink text="graphite" /> theme inspired by industrial gradients.</li>
        </ul>
    },
    {
        date: 'Nov 8th, 2025',
        content: <ul>
            <li>Expressions now support arithmetic operators alongside bitwise ones: <code>+</code>, <code>-</code>, <code>*</code>, and <code>/</code>.</li>
            <li>Try examples: <code><CommandLink text="15 + 3" /></code>, <code><CommandLink text="10 - 4" /></code>, <code><CommandLink text="3 * -5" /></code>, <code><CommandLink text="7 / 2 + 3" /></code>.</li>
        </ul>
    },
    {
        date: 'Nov 6th, 2025',
        content: <ul>
            <li>Introduced a Centered Layout option that centers content on wide monitors; you can revert to the stretched layout in <CommandLink text="settings" />.</li>
        </ul>
    },
    {
        date: 'May 10th, 2023',
        content: <>
            <p>
                Behold! After a long time of inactivity, BitwiseCmd is getting an update. Here is what changed:
            </p>
            <ul>
                <li>The browser's JavaScript engine is no longer used for executing bitwise operations.
                    BitwiseCmd now has its own shiny, custom-built bitwise calculator that supports bitwise operations on integers of different sizes (8, 16, 32, and 64 bits), in both signed and unsigned variants. <CommandLink text='Check it out!' command='-1b 255ub -1 4294967295u -1l 18446744073709551615u' />&nbsp;
                    This calculator follows the behavior of bitwise operations as implemented in C, including edge cases.
                    For example, shifting an integer by a number of bits equal to its width is undefined behavior in C (see this <a href="https://codeyarns.com/tech/2004-12-20-c-shift-operator-mayhem.html#gsc.tab=0">link</a>).
                </li>
                <li>A slightly improved UI</li>
            </ul>
            <p>I'm sure there will be some bugs following such a big update. I will do my best to fix them as they are found.</p>
            <p>Many thanks to everyone who submitted issues on GitHub. Your feedback is greatly appreciated.</p>
        </>
    },
    {
        date: 'May 5th, 2023',
        content: <p>
            Fixed a <a href="https://github.com/BorysLevytskyi/BitwiseCmd/issues/13">bug</a> with the binary representation of 64-bit numbers.
        </p>
    },
    {
        date: 'Jul 24th, 2021',
        content: <ul>
            <li>Added support for the <code>vpc</code> command to see how the VPC network address bits are divided between the VPC, subnets, and hosts. Try it out: <CommandLink text="vpc 192.168.24.1/24" /></li>
            <li>Added the ability to remove individual results</li>
        </ul>
    },
    {
        date: 'Jun 16th, 2021',
        content: <p>
            Added support for the <code>subnet</code> command to display subnet information (network address, broadcast address, etc.). Try it out: <CommandLink text="subnet 192.168.24.1/14" />
        </p>
    },
    {
        date: 'Jun 14th, 2021',
        content: <>
            <p>
                Added support for IP addresses and subnet mask notation. Try them out:
            </p>
            <ul>
                <li>A single IP address <CommandLink text="127.0.0.1" /></li>
                <li>Multiple IP addresses and subnet mask notations <CommandLink text="127.0.0.1 192.168.0.0/24" /></li>
            </ul>
        </>
    },
    {
        date: 'Jun 6th, 2017',
        content: <p>
            Added the <code><CommandLink text="guid" /></code> command. Use it to generate v4 GUIDs.
        </p>
    },
    {
        date: 'May 27th, 2017',
        content: <p>
            Added support of binary number notation (e.g. <code><CommandLink text="0b10101" /></code>).
        </p>
    },
    {
        date: 'May 20th, 2017',
        content: <p>
            A new <CommandLink text="Midnight" /> theme was added.
        </p>
    },
    {
        date: 'May 16th, 2017',
        content: <p>
            Complete rewrite using React. Please let me know if you have problems with this release by <a href="https://github.com/BorysLevytskyi/BitwiseCmd/issues">creating an issue</a> in Github Repo.
        </p>
    },
];

function WhatsNewResultView() {
    return <div className="changelog">
        <h3>Changelog</h3>
        {changelog.map(entry =>
            <div key={entry.date} className={entry.isNew ? 'item item-new' : 'item'}>
                <span className="soft date">{entry.date}</span>
                {entry.content}
            </div>)}
    </div>;
}

export default WhatsNewResultView;
