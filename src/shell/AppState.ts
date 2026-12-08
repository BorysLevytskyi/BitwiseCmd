import type React from 'react';
import log from 'loglevel';
import type { Env } from './interfaces';
import type { OperatorOrder } from '../expression/operatorOrder';
import { DEFAULT_OPERATOR_ORDER, isOperatorOrder } from '../expression/operatorOrder';

export const APP_VERSION = 12;

export const UI_THEMES = ['dark', 'light', 'midnight', 'graphite', 'oceanic', 'spectrum', 'pastel', 'bladerunner'] as const;
export type UiTheme = typeof UI_THEMES[number];
const DEFAULT_THEME: UiTheme = 'dark';

export type PersistedAppData = {
    emphasizeBytes: boolean;
    uiTheme: string;
    version: number | null;
    debugMode: boolean | null;
    pageVisitsCount: number;
    donationClicked: boolean;
    annotateTypes: boolean;
    dimExtraBits: boolean;
    cookieDisclaimerHidden: boolean,
    centeredLayout?: boolean,
    operatorOrder?: string,
    showBitRuler?: boolean,
    decimalOnRight?: boolean
}

export type CommandResultView = {
    key: number,
    input: string,
    view: ViewFactory
};

export type AppStateAttribute = keyof AppState;
export type AppStateChangeHandler = (state: AppState, attribute : AppStateAttribute) => void;
export type Unsubscribe = () => void;

type ViewFactory = () => React.JSX.Element;

export default class AppState {

    version: number = APP_VERSION;
    emphasizeBytes: boolean;
    debugMode: boolean = false;
    uiTheme: UiTheme;
    changeHandlers: AppStateChangeHandler[] = [];
    commandResults: CommandResultView[] = [];
    persistedVersion: number;
    wasOldVersion: boolean;
    env: Env;
    pageVisitsCount: number;
    donationClicked: boolean;
    showSettings: boolean = false;
    annotateTypes: boolean = false;
    dimExtraBits: boolean = false;
    cookieDisclaimerHidden: boolean = false;
    centeredLayout: boolean = true;
    /** The order in which the operators of an expression are applied. */
    operatorOrder: OperatorOrder = DEFAULT_OPERATOR_ORDER;
    /** Whether bit positions are shown above the binary digits of each result. */
    showBitRuler: boolean = false;
    /** Whether a typed base-10 number is shown as hex on the left and as base 10 on the right of its bits. */
    decimalOnRight: boolean = false;
    /** Incremented on every change. Used as the snapshot for `useSyncExternalStore`. */
    revision: number = 0;

    constructor(persistData: PersistedAppData, env: Env) {

        this.env = env;

        this.uiTheme = normalizeTheme(persistData.uiTheme);
        this.emphasizeBytes = persistData.emphasizeBytes;
        this.persistedVersion = persistData.version || 0.1;
        this.wasOldVersion = persistData.version !== null && persistData.version !== undefined && this.version > this.persistedVersion;
        this.debugMode = persistData.debugMode === true;
        this.pageVisitsCount = persistData.pageVisitsCount || 0;
        this.donationClicked = persistData.donationClicked;
        this.annotateTypes = persistData.annotateTypes;
        this.dimExtraBits = persistData.dimExtraBits;
        this.cookieDisclaimerHidden = persistData.cookieDisclaimerHidden;
        this.centeredLayout = persistData.centeredLayout ?? true;
        this.operatorOrder = isOperatorOrder(persistData.operatorOrder) ? persistData.operatorOrder : DEFAULT_OPERATOR_ORDER;
        this.showBitRuler = persistData.showBitRuler ?? false;
        this.decimalOnRight = persistData.decimalOnRight ?? false;
    }

    addCommandResult(input: string, view: ViewFactory) {
        const key = generateKey();
        this.commandResults = [{ key, input, view }, ...this.commandResults];
        log.debug(`command result added: ${input}`);
        this.triggerChanged('commandResults');
    }

    clearCommandResults() {
        this.commandResults = [];
        this.triggerChanged('commandResults');
    }

    removeResult(index: number) {
        if (index < 0 || index >= this.commandResults.length)
            return;

        this.commandResults = this.commandResults.filter((_, i) => i !== index);
        this.triggerChanged('commandResults');
    }

    toggleEmphasizeBytes(value?: boolean) {
        this.emphasizeBytes = value ?? !this.emphasizeBytes;
        this.triggerChanged('emphasizeBytes');
    }

    onChange(handler: AppStateChangeHandler): Unsubscribe {
        this.changeHandlers.push(handler);
        return () => {
            this.changeHandlers = this.changeHandlers.filter(h => h !== handler);
        };
    }

    /** `subscribe` for `useSyncExternalStore`. An arrow function, so it can be passed around unbound. */
    subscribe = (listener: () => void): Unsubscribe => this.onChange(() => listener());

    /** `getSnapshot` for `useSyncExternalStore`. */
    getSnapshot = (): number => this.revision;

    triggerChanged(attribute: AppStateAttribute) {
        this.revision++;
        this.changeHandlers.forEach(h => h(this, attribute));
    }

    setUiTheme(theme: UiTheme) {
        
        const normalized = normalizeTheme(theme);

        if(this.uiTheme === normalized) 
            return;

        this.uiTheme = normalized;
        this.triggerChanged('uiTheme');
    }

    toggleDebugMode() {
        this.debugMode = !this.debugMode;
        this.triggerChanged('debugMode');
    }

    toggleShowSettings() {
        this.showSettings = !this.showSettings;
        this.triggerChanged('showSettings');
    }

    toggleAnnotateTypes(value?: boolean) {
        this.annotateTypes = value ?? !this.annotateTypes;
        this.triggerChanged('annotateTypes');
    }

    toggleDimExtraBits() {
        this.dimExtraBits = !this.dimExtraBits;
        this.triggerChanged('dimExtraBits');
    }

    toggleCenteredLayout(value?: boolean) {
        this.centeredLayout = value ?? !this.centeredLayout;
        this.triggerChanged('centeredLayout');
    }

    toggleBitRuler(value?: boolean) {
        this.showBitRuler = value ?? !this.showBitRuler;
        this.triggerChanged('showBitRuler');
    }

    toggleDecimalOnRight(value?: boolean) {
        this.decimalOnRight = value ?? !this.decimalOnRight;
        this.triggerChanged('decimalOnRight');
    }

    setOperatorOrder(order: OperatorOrder) {
        if (this.operatorOrder === order)
            return;

        this.operatorOrder = order;
        this.triggerChanged('operatorOrder');
    }

    registerVisit() {
        this.pageVisitsCount++;
        this.triggerChanged('pageVisitsCount');
    }

    onDonationClicked(): boolean {
        if (this.donationClicked) return false;

        this.donationClicked = true;
        this.triggerChanged('donationClicked');
        return true;
    }

    setCookieDisclaimerHidden(value: boolean) {
        this.cookieDisclaimerHidden = value;
        this.triggerChanged('cookieDisclaimerHidden');
    }

    getPersistData(): PersistedAppData {
        return {
            emphasizeBytes: this.emphasizeBytes,
            uiTheme: this.uiTheme,
            version: this.version,
            debugMode: this.debugMode,
            pageVisitsCount: this.pageVisitsCount,
            donationClicked: this.donationClicked,
            annotateTypes: this.annotateTypes,
            dimExtraBits: this.dimExtraBits,
            cookieDisclaimerHidden: this.cookieDisclaimerHidden,
            centeredLayout: this.centeredLayout,
            operatorOrder: this.operatorOrder,
            showBitRuler: this.showBitRuler,
            decimalOnRight: this.decimalOnRight
        }
    }
};

let lastKey = 0;

/** Unique key for a command result, for React lists. */
function generateKey(): number {
    return ++lastKey;
}

/** Maps a stored theme name to a known theme: the legacy 'iron' is now 'graphite', and unknown names fall back to the default. */
function normalizeTheme(theme: string): UiTheme {
    if (theme === 'iron') return 'graphite';
    return (UI_THEMES as readonly string[]).includes(theme) ? theme as UiTheme : DEFAULT_THEME;
}
