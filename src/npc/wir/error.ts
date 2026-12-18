/**
 * Diagnostics shared by every stage of the WIR 0.2 compiler.
 * Source errors carry the 1-based line of the statement and its text.
 */

export class WirError extends Error {
    public readonly line: number | undefined;
    public readonly statement: string | undefined;

    constructor(message: string, line?: number, statement?: string) {
        super(WirError.format(message, line, statement));
        this.name = "WirError";
        this.line = line;
        this.statement = statement;
    }

    static at(line: number, statement: string, message: string): WirError {
        return new WirError(message, line, statement);
    }

    private static format(message: string, line?: number, statement?: string): string {
        if (line !== undefined && statement !== undefined) {
            return `line ${line}: \`${statement}\`: ${message}`;
        }
        if (line !== undefined) {
            return `line ${line}: ${message}`;
        }
        return message;
    }
}
