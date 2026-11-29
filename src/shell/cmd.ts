import log from 'loglevel';

export type CommandInput = {
    input: string;
    options: CommandOptions
}

export type CommandOptions = {
    doNotTrack: boolean;
}

type HandleFunction = (input: CommandInput) => void;
type InputErrorHandler = (input:string, error: Error) => void;

const DEFAULT_COMMAND_OPTIONS : CommandOptions = {
    doNotTrack: false
};

export interface ICommandHandler {
    canHandle (input:string) : boolean;
    handle: HandleFunction;
}

export class CmdShell {
    debugMode: boolean;
    handlers: ICommandHandler[];
    errorHandler: InputErrorHandler | null; 
    constructor() {
        this.handlers = [];
        this.debugMode = false;
        this.errorHandler = null;
    };

    execute (rawInput: string, ops?: CommandOptions ) {

        log.debug(`Executing command: ${rawInput}`);

        const resolvedOps = ops ?? { ...DEFAULT_COMMAND_OPTIONS };

        const input = rawInput.trim().toLowerCase();
        const handler = this.findHandler(input);

        if(handler !== null) {

            try {
                this.invokeHandler(input, handler, resolvedOps);
            } catch (e) {
                 this.handleError(input, e as Error);
            }
        }
        else {
            log.debug(`Handled is not found for command: ${rawInput}`)
            this.handleError(input, new Error("Unsupported expression: " + input.trim()));
        }
    };

    onError(h: InputErrorHandler) {
        this.errorHandler = h;
    }
   
    /** Registers a handler for an exact command name, or a custom handler. */
    command (name: string, handle: HandleFunction): void;
    command (handler: ICommandHandler): void;
    command (cmd: string | ICommandHandler, handle?: HandleFunction): void {
        if (typeof cmd !== 'string') {
            this.handlers.push(cmd);
            return;
        }

        if (!handle)
            throw new Error(`Command '${cmd}' needs a handle function`);

        this.handlers.push({ canHandle: input => input === cmd, handle });
    };

    findHandler (input: string) : ICommandHandler | null {
        return this.handlers.find(h => h.canHandle(input)) ?? null;
    };

    invokeHandler (input : string, handler : ICommandHandler, options: CommandOptions) {

        const cmdResult = handler.handle({ input: input, options });
        if(cmdResult !== null && cmdResult !== undefined) {
            log.debug(cmdResult);
        }
    };

    handleError (input: string, err: Error) {

        if(this.debugMode)
            console.error(input, err);

        if(this.errorHandler !== null)
            this.errorHandler(input, err);
    }
}

const cmdShell = new CmdShell();

export default cmdShell;