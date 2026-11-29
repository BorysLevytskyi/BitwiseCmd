import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import './SettingsPane.css';
import { faToggleOff, faToggleOn } from '@fortawesome/free-solid-svg-icons';
import type AppState from '../AppState';
import useAppState from '../useAppState';

type SettingsPaneProps = {
    appState : AppState
}

function SettingsPane(props : SettingsPaneProps) {

    const {appState} = props;
    const emphasizeBytes = useAppState(appState, s => s.emphasizeBytes);
    const dimExtraBits = useAppState(appState, s => s.dimExtraBits);
    const annotateTypes = useAppState(appState, s => s.annotateTypes);
    const centeredLayout = useAppState(appState, s => s.centeredLayout);

    return <div id="settings" className='settings-container'>
        <div className="inner solid-border">
            <h3>Settings</h3>
            <div className='setting'>
                <button type="button" onClick={() => appState.toggleEmphasizeBytes()}>
                    <FontAwesomeIcon size='xl' icon={emphasizeBytes ? faToggleOn : faToggleOff} /> Emphasize Bytes
                </button>
                <p className='description'>
                    {emphasizeBytes 
                        ? "Binary strings are padded with extra bits to have a length that is multiple of 8." 
                        : "Binary strings are not padded with extra bits."} 
                </p>
            </div>
            <div className='setting'>
                <button type="button" onClick={() => appState.toggleDimExtraBits()}>
                    <FontAwesomeIcon size='xl' icon={dimExtraBits ? faToggleOn : faToggleOff} /> Dim Padding Bits
                </button>
                <p className='description'>
                    {dimExtraBits 
                        ? "Extra bits, used for padding to align numbers of different sizes, are dimmed." 
                        : "Extra bits used for padding are not dimmed."} 
                </p>
            </div>
            <div className='setting'>
                <button type="button" onClick={() => appState.toggleAnnotateTypes()}>
                    <FontAwesomeIcon size='xl' icon={annotateTypes ? faToggleOn : faToggleOff} /> Annotate Data Types
                </button>
                <p className='description'>
                    {annotateTypes 
                        ? "Integers are displayed as they are stored in memory. Bit size is shown." 
                        : "Information about the size of integers is hidden."} 
                </p>
            </div>
            <div className='setting'>
                <button type="button" onClick={() => appState.toggleCenteredLayout()}>
                    <FontAwesomeIcon size='xl' icon={centeredLayout ? faToggleOn : faToggleOff} /> Centered Layout
                </button>
                <p className='description'>
                    {centeredLayout 
                        ? "Content is centered with wide side margins on large screens."
                        : "Content stretches to full width as before."}
                </p>
            </div>
        </div>
    </div>
}

export default SettingsPane;
