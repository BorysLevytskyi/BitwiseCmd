import type { IconProp, SizeProp } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./IconWithTooltip.css";

export type IconWithToolTipProps = {
    icon: IconProp,
    size?: SizeProp,
    /** Crosses the icon out with a diagonal line, e.g. "not C". */
    crossedOut?: boolean,
    /** Extra classes for the holder, e.g. `hashLink` to show it among the actions of a result. */
    className?: string,
    /** Identifies the icon in tests. */
    testName?: string
}

function IconWithToolTip (props: React.PropsWithChildren<IconWithToolTipProps>)  {
    return <div className={'tooltip-holder' + (props.className ? ' ' + props.className : '')} data-test-name={props.testName}>
        <span className={'tooltip-icon' + (props.crossedOut ? ' crossed-out' : '')}><FontAwesomeIcon icon={props.icon} size={props.size} /></span>

        <div className='tooltip solid-border solid-background'>
            {props.children}
        </div>
    </div>;
}

export default IconWithToolTip;