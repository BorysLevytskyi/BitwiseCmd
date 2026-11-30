import type React from 'react';
import type AppState from './AppState';
import type { CmdShell, CommandInput } from './cmd';

/**
 * A command the user can type.
 *
 * `run` either changes state and returns nothing, or returns the element to show as the command's
 * result. Commands don't add results to `AppState` themselves, so a test can call `run` and check
 * what it returns.
 */
export type CommandDefinition = {
    /** An exact (lower-case) command name, or a predicate for commands that take arguments. */
    match: string | ((input: string) => boolean);
    run: (input: CommandInput) => React.JSX.Element | void;
};

export function matches(command: CommandDefinition, input: string): boolean {
    return typeof command.match === 'string' ? command.match === input : command.match(input);
}

/** Finds the first command that handles `input`, in the same order `CmdShell` tries them. */
export function findCommand(commands: CommandDefinition[], input: string): CommandDefinition | undefined {
    return commands.find(c => matches(c, input));
}

/** Registers commands with the shell. A returned element is added to `appState` as the command's result. */
export function registerCommands(cmd: CmdShell, appState: AppState, commands: CommandDefinition[]) {
    for (const command of commands) {
        cmd.command({
            canHandle: input => matches(command, input),
            handle: c => {
                const view = command.run(c);
                if (view)
                    appState.addCommandResult(c.input, () => view);
            }
        });
    }
}
