import { faTrashAlt, faLink, faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import React, { useState } from 'react';
import type AppState from '../AppState';
import loglevel from 'loglevel';
import { ResultActionsContext } from './ResultActions';


type DisplayResultProps = {
    appState: AppState,
    inputHash: string,
    input: string,
    resultKey: number,
    resultIndex: number,
    onRemove?: (i: number) => void,
    children: React.JSX.Element
}

const DisplayResultView: React.FunctionComponent<DisplayResultProps> = (props) => {

        const appState = props.appState;
        const link = window.location.origin + window.location.pathname + '#' + props.inputHash;
        const [copied, setCopied] = useState(false);
        // Where the view shown in this result puts its own actions.
        const [actions, setActions] = useState<HTMLElement | null>(null);
        const copiedText = copied ? 'copied' : '';

        async function copyLink() {
            try {
                await navigator.clipboard.writeText(link);
                setCopied(true);
                setTimeout(() => setCopied(false), 1000);
                return false;
              } catch (err) {
                loglevel.debug(err);
                return true;
              }
        }

        return <div className="result">
                        <div className="input mono">
                                <span className="cur">&gt;</span>
                                <span className="input-string">{props.input}</span>
                                    <span className="result-actions" ref={setActions} />
                                    <a className="hashLink" title="Copy link for this expression" onClick={async () => {return await copyLink()}} href={link}>
                                        <FontAwesomeIcon className="icon" icon={copied ? faCheck : faLink} size="xs" />
                                    </a>
                                    <span className='soft hashLink'>{copiedText}</span>
                                    <button className="hashLink" title="Remove this result" onClick={() => appState.removeResult(props.resultIndex)}>
                                        <FontAwesomeIcon className="icon" icon={faTrashAlt} size="xs" />
                                    </button>
                            </div>
                        <div className="content">
                            <ResultActionsContext.Provider value={actions}>
                                {props.children}
                            </ResultActionsContext.Provider>
                        </div>
                    </div>;
}

export default DisplayResultView;

