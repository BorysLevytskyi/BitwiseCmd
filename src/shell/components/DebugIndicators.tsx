import type AppState from "../AppState";
import useAppState from "../useAppState";
import './DebugIndicators.css';

function DebugIndicators(props:  {appState: AppState}) {

    const list = [];
    const state = props.appState;
    const debugMode = useAppState(state, s => s.debugMode);

    if(state.env !== 'prod') {
        list.push(state.env);
    }

    if(debugMode) {
        list.push("debug");
    }

    if(localStorage.getItem('TrackAnalytics') === 'false') {
        list.push("notrack");
    }

    if(list.length === 0)
        return null;

    return <div className="debug-indicators">
            {list.map(i => <span title={i} key={i}>[{i.substring(0,1)}]&nbsp;</span>)}
        </div>
}

export default DebugIndicators;