import AppState, { APP_VERSION, PersistedAppData } from "./AppState";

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
    centeredLayout: true
}

const appStateStore = {
    getPersistedData() : PersistedAppData {
        const json = window.localStorage.getItem(storeKey);
        if(!json) {
            return DEFAULT_DATA;
        }

        try {
            return JSON.parse(json) as PersistedAppData;
        }
        catch(ex) {
            console.error('Failed to parse AppState json. Json Value: \n' + json, ex);
            return DEFAULT_DATA;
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
