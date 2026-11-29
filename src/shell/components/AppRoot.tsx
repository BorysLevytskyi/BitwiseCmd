import { useEffect } from 'react';
import InputBox from './InputBox';
import DisplayResultView from './DisplayResultView';
import type AppState from '../AppState';
import cmd from '../cmd';
import DebugIndicators from './DebugIndicators';
import hash from '../../core/hash';
import TopLinks from './TopLinks';
import SettingsPane from './SettingsPane';
import CommandLink from '../../core/components/CommandLink';
import { faGear, faPersonRunning } from '@fortawesome/free-solid-svg-icons';
import CookieDisclaimerFooter from './CookieDisclaimerFooter';
import bladerunner from '../Bladerunner';
import useAppState from '../useAppState';


type AppRootProps = {
    appState: AppState,
};

export default function AppRoot({ appState }: AppRootProps) {

    const uiTheme = useAppState(appState, s => s.uiTheme);
    const centeredLayout = useAppState(appState, s => s.centeredLayout);
    const showSettings = useAppState(appState, s => s.showSettings);
    const commandResults = useAppState(appState, s => s.commandResults);

    useEffect(() => bladerunner.start(appState), [appState]);

    const settingsCss = "settings-button" + (showSettings ? '' : ' soft');
    const layoutClass = centeredLayout ? 'layout-centered' : 'layout-stretched';

    return <div className={`app-root ${uiTheme} new-ui ${layoutClass}`}>
                <div className="header-pane">
                    <DebugIndicators appState={appState} />
                    <div className="header">
                        <h1 onClick={() => bladerunner.toggleLights()}>
                            Bitwise<span className="header-cmd">Cmd</span>
                        </h1>
                    <TopLinks />
                    </div>

                    <div className="expressionInput-container">
                        <InputBox onCommandEntered={(input) => cmd.execute(input)} />

                        <span className={settingsCss}>
                            <CommandLink text="" command='settings' icon={faGear} />
                        </span>

                    </div>
                </div>
                <div className="content-pane">
                    {showSettings ? <SettingsPane appState={appState} /> : null}
                        <div id="output">
                        {commandResults.map((r, i) =>
                            <DisplayResultView resultIndex={i} resultKey={r.key} key={r.key} input={r.input} inputHash={hash.encodeHash(r.input)} appState={appState}>
                                {r.view()}
                            </DisplayResultView>)}
                        </div>
                </div>
                <CookieDisclaimerFooter appState={appState} />
                <div className="bladerunner-easter-egg">
                    <CommandLink text="" command='bladerunner-easter' icon={faPersonRunning} />
                </div>
            </div>;
}
