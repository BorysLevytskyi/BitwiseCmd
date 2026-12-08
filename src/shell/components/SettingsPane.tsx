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
    const cPrecedence = useAppState(appState, s => s.operatorOrder === 'c');
    const showBitRuler = useAppState(appState, s => s.showBitRuler);
    const decimalOnRight = useAppState(appState, s => s.decimalOnRight);

    return <div id="settings" className='settings-container'>
        <div className="inner solid-border">
            <h3>Settings</h3>
            <div className='setting'>
                <button type="button" data-setting="c-precedence" aria-pressed={cPrecedence}
                    onClick={() => appState.setOperatorOrder(cPrecedence ? 'left-to-right' : 'c')}>
                    <FontAwesomeIcon size='xl' icon={cPrecedence ? faToggleOn : faToggleOff} /> C Operator Precedence
                </button>
                <span className='new-label'>New</span>
                <p className='description'>
                    {cPrecedence
                        ? <>Operators are applied by C precedence: <code>1|2&amp;3</code> is <code>1|(2&amp;3)</code>.</>
                        : <>Operators are applied strictly left to right: <code>1|2&amp;3</code> is <code>(1|2)&amp;3</code>.</>}
                </p>
            </div>
            <div className='setting'>
                <button type="button" data-setting="bit-ruler" aria-pressed={showBitRuler}
                    onClick={() => appState.toggleBitRuler()}>
                    <FontAwesomeIcon size='xl' icon={showBitRuler ? faToggleOn : faToggleOff} /> Bit Ruler
                </button>
                <span className='new-label'>New</span>
                <p className='description'>
                    {showBitRuler
                        ? "Bit positions are shown above the binary digits of each result."
                        : "Bit positions are hidden."}
                </p>
            </div>
            <div className='setting'>
                <button type="button" data-setting="decimal-on-right" aria-pressed={decimalOnRight}
                    onClick={() => appState.toggleDecimalOnRight()}>
                    <FontAwesomeIcon size='xl' icon={decimalOnRight ? faToggleOn : faToggleOff} /> Decimal on the Right
                </button>
                <span className='new-label'>New</span>
                <p className='description'>
                    {decimalOnRight
                        ? <>Base-10 numbers are labeled in hex, with their base-10 value right of the bits: <code>5</code> is shown as <code>0x5 … 5</code>.</>
                        : <>Base-10 numbers are labeled as typed, with their hex value right of the bits: <code>5</code> is shown as <code>5 … 0x5</code>.</>}
                </p>
            </div>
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
