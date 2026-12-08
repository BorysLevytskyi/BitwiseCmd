import type { PersistedAppData } from "./AppState";
import type AppState from "./AppState";
import { APP_VERSION } from "./AppState";

const storeKey = 'AppState';

const DEFAULT_DATA : PersistedAppData = {
    uiTheme: 'dark',
    emphasizeBytes: false,
    version: APP_VERSION,
    debugMode: false,
    pageVisitsCount: 0,
    donationClicked: false,
    annotateTypes: false,
    dimExtraBits: false,
    cookieDisclaimerHidden: false,
    centeredLayout: true,
    operatorOrder: 'left-to-right',
    showBitRuler: false,
    decimalOnRight: false
}

const appStateStore = {
    getPersistedData() : PersistedAppData {
        const json = window.localStorage.getItem(storeKey);
        if(!json) {
            return { ...DEFAULT_DATA };
        }

        try {
            // Data saved by older versions can miss newer fields.
            return { ...DEFAULT_DATA, ...(JSON.parse(json) as Partial<PersistedAppData>) };
        }
        catch(ex) {
            console.error('Failed to parse AppState json. Json Value: \n' + json, ex);
            return { ...DEFAULT_DATA };
        }
    },

    watch (appState: AppState) {
        appState.onChange(() => this.persistData(appState));
    },

    persistData(appState: AppState) {
        localStorage.setItem(storeKey, JSON.stringify(appState.getPersistData()));
    }
};

export default appStateStore;
