import log from 'loglevel';
import hash from '../core/hash';
import AppState from './AppState';
import type { Env } from './interfaces';
import appStateStore from './appStateStore';

export type StartupAppData = {
    appState: AppState,
    startupCommands: string[]
}

const STARTUP_COMMAND_KEY = 'StartupCommand';
const DEFAULT_COMMANDS = ['help', '192.168.0.1/8', '12|-2&107', '4 0b1000000 0x1f0'];

function bootstrapAppData() : StartupAppData {
    const env: Env = window.location.host === "bitwisecmd.com" ? 'prod' : 'stage';

    setupLogger(env);

    const appState = createAppState(env);
    const startupCommands = getStartupCommands(appState);

    return {
        appState,
        startupCommands
    }
}


function createAppState(env: Env) {
    const stateData = appStateStore.getPersistedData();
    const appState = new AppState(stateData, env);
    appStateStore.watch(appState);
    log.debug("appState initialized", appState);
    return appState;
}

function getStartupCommands(appState : AppState) : string[] {
    const hashArgs = hash.getArgs(window.location.hash);

    let startupCommands = loadStoredCommands();

    if(startupCommands.length === 0)
        startupCommands = DEFAULT_COMMANDS;

    if(appState.wasOldVersion) {
        startupCommands = ["whatsnew"];
    }

    if(hashArgs.length > 0) {

        if(hashArgs.indexOf('empty') === -1)
            startupCommands = hashArgs;
    }

    log.debug('Startup commands loaded', startupCommands);

    return startupCommands;
}

function loadStoredCommands() : string[] {
    const json = localStorage.getItem(STARTUP_COMMAND_KEY);
    return json !== null && json !== undefined ? [json] : [];
}

function setupLogger(env: Env) {
    if(env !== 'prod'){
        log.setLevel("debug");
        log.debug(`Log level is set to debug. Env: ${env}`)
    } else {
        log.setLevel("warn");
    }
}

export {STARTUP_COMMAND_KEY};
export default bootstrapAppData;