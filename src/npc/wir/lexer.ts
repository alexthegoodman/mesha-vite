/**
 * Line-oriented lexer for WIR 0.2 source files (.npc / .wir).
 * Strips `#` comments, joins continuation lines (indented lines starting with
 * `+`, `-`, or U+2212) onto the previous statement, and tokenizes.
 */

import { WirError } from "./error";

export type Tok =
    | { kind: "ident"; value: string }
    | { kind: "num"; value: number }
    | { kind: "lparen" }
    | { kind: "rparen" }
    | { kind: "lbrace" }
    | { kind: "rbrace" }
    | { kind: "lbracket" }
    | { kind: "rbracket" }
    | { kind: "slash" }
    | { kind: "dot" }
    | { kind: "dotdot" }
    | { kind: "comma" }
    | { kind: "colon" }
    | { kind: "arrow" }
    | { kind: "eq" }
    | { kind: "eqeq" }
    | { kind: "plus" }
    | { kind: "minus" }
    | { kind: "star" };

export interface Token {
    tok: Tok;
    line: number;
    col: number;
}

export interface Statement {
    line: number;
    text: string;
    tokens: Token[];
}

export function describeTok(tok: Tok): string {
    switch (tok.kind) {
        case "ident":
            return `\`${tok.value}\``;
        case "num":
            return `number ${tok.value}`;
        case "lparen":
            return "`(`";
        case "rparen":
            return "`)`";
        case "lbrace":
            return "`{`";
        case "rbrace":
            return "`}`";
        case "lbracket":
            return "`[`";
        case "rbracket":
            return "`]`";
        case "slash":
            return "`/`";
        case "dot":
            return "`.`";
        case "dotdot":
            return "`..`";
        case "comma":
            return "`,`";
        case "colon":
            return "`:`";
        case "arrow":
            return "`->`";
        case "eq":
            return "`=`";
        case "eqeq":
            return "`==`";
        case "plus":
            return "`+`";
        case "minus":
            return "`-`";
        case "star":
            return "`*`";
    }
}

export function splitStatements(src: string): Statement[] {
    const out: Statement[] = [];
    const lines = src.split(/\r?\n/);

    for (let idx = 0; idx < lines.length; idx++) {
        const raw = lines[idx];
        const lineNo = idx + 1;
        const hashIdx = raw.indexOf("#");
        const code = (hashIdx >= 0 ? raw.slice(0, hashIdx) : raw).trimEnd();
        const trimmed = code.trimStart();
        if (trimmed.length === 0) continue;

        const indented = code.length !== trimmed.length;
        const first = trimmed[0];
        const continues = indented && (first === "+" || first === "-" || first === "\u2212");
        const col0 = code.length - trimmed.length;

        if (continues && out.length > 0) {
            const stmt = out[out.length - 1];
            const joinedText = `${stmt.text} ${trimmed}`;
            const toks = tokenize(trimmed, lineNo, col0, joinedText, stmt.line);
            stmt.text = joinedText;
            stmt.tokens.push(...toks);
        } else {
            const tokens = tokenize(trimmed, lineNo, col0, trimmed, lineNo);
            out.push({ line: lineNo, text: trimmed, tokens });
        }
    }

    return out;
}

function isAsciiAlpha(ch: string): boolean {
    const c = ch.charCodeAt(0);
    return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
}

function isAsciiDigit(ch: string | undefined): boolean {
    if (!ch) return false;
    const c = ch.charCodeAt(0);
    return c >= 48 && c <= 57;
}

function isIdentContinue(ch: string): boolean {
    return isAsciiAlpha(ch) || isAsciiDigit(ch) || ch === "_";
}

function tokenize(s: string, line: number, col0: number, stmtText: string, stmtLine: number): Token[] {
    const toks: Token[] = [];
    let i = 0;

    while (i < s.length) {
        const c = s[i];
        const col = col0 + i + 1;

        if (c === " " || c === "\t" || c === "\r" || c === "\f" || c === "\v") {
            i++;
            continue;
        }

        if (isAsciiAlpha(c) || c === "_") {
            const start = i;
            while (i < s.length && isIdentContinue(s[i])) i++;
            toks.push({ tok: { kind: "ident", value: s.slice(start, i) }, line, col });
            continue;
        }

        if (isAsciiDigit(c) || (c === "." && isAsciiDigit(s[i + 1]))) {
            const num = lexNumber(s, i);
            if (!num) {
                throw WirError.at(stmtLine, stmtText, `malformed number at column ${col}`);
            }
            i = num.next;
            // `p/q` rational literal.
            if (s[i] === "/" && (isAsciiDigit(s[i + 1]) || s[i + 1] === ".")) {
                const den = lexNumber(s, i + 1);
                if (!den) {
                    throw WirError.at(stmtLine, stmtText, `malformed fraction at column ${col}`);
                }
                if (den.value === 0) {
                    throw WirError.at(stmtLine, stmtText, `division by zero at column ${col}`);
                }
                i = den.next;
                toks.push({ tok: { kind: "num", value: num.value / den.value }, line, col });
            } else {
                toks.push({ tok: { kind: "num", value: num.value }, line, col });
            }
            continue;
        }

        const two = s.slice(i, i + 2);
        let tok: Tok;
        let width = 1;
        if (two === "->") {
            tok = { kind: "arrow" };
            width = 2;
        } else if (two === "==") {
            tok = { kind: "eqeq" };
            width = 2;
        } else if (two === "..") {
            tok = { kind: "dotdot" };
            width = 2;
        } else {
            switch (c) {
                case ".":
                    tok = { kind: "dot" };
                    break;
                case "[":
                    tok = { kind: "lbracket" };
                    break;
                case "]":
                    tok = { kind: "rbracket" };
                    break;
                case "/":
                    tok = { kind: "slash" };
                    break;
                case "(":
                    tok = { kind: "lparen" };
                    break;
                case ")":
                    tok = { kind: "rparen" };
                    break;
                case "{":
                    tok = { kind: "lbrace" };
                    break;
                case "}":
                    tok = { kind: "rbrace" };
                    break;
                case ",":
                    tok = { kind: "comma" };
                    break;
                case ":":
                    tok = { kind: "colon" };
                    break;
                case "=":
                    tok = { kind: "eq" };
                    break;
                case "+":
                    tok = { kind: "plus" };
                    break;
                case "-":
                case "\u2212":
                    tok = { kind: "minus" };
                    break;
                case "*":
                    tok = { kind: "star" };
                    break;
                default:
                    throw WirError.at(stmtLine, stmtText, `unexpected character '${c}' at line ${line}, column ${col}`);
            }
        }

        toks.push({ tok, line, col });
        i += width;
    }

    return toks;
}

function lexNumber(s: string, start: number): { value: number; next: number } | null {
    let i = start;
    while (i < s.length && isAsciiDigit(s[i])) i++;
    if (i < s.length && s[i] === ".") {
        i++;
        while (i < s.length && isAsciiDigit(s[i])) i++;
    }
    if (i < s.length && (s[i] === "e" || s[i] === "E")) {
        let j = i + 1;
        if (j < s.length && (s[j] === "+" || s[j] === "-")) j++;
        if (j < s.length && isAsciiDigit(s[j])) {
            while (j < s.length && isAsciiDigit(s[j])) j++;
            i = j;
        }
    }
    const text = s.slice(start, i);
    if (text.length === 0 || text === ".") return null;
    const value = Number(text);
    if (Number.isNaN(value)) return null;
    return { value, next: i };
}
