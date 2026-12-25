import type { Formula, Goal, System } from "../domain/proof.ts";

export type ParseIssue =
  | "missingParen"
  | "missingFormula"
  | "missingArrow"
  | "singleConclusion"
  | "trailing";
export class ParseError extends Error {
  readonly issue: ParseIssue;
  readonly start: number;
  readonly end: number;
  constructor(issue: ParseIssue, start: number, end: number) {
    super(issue);
    this.issue = issue;
    this.start = start;
    this.end = end;
  }
}

export function parseGoal(source: string, system: System): Goal {
  const tokens = source.matchAll(/\s+|[\p{L}_][\p{L}\p{N}_]*|->|\|-|./gu);
  let token = tokens.next().value;
  function skipSpace() {
    while (token && /^\s/u.test(token[0])) token = tokens.next().value;
  }
  skipSpace();
  function fail(issue: ParseIssue): never {
    const start = token?.index ?? source.length;
    throw new ParseError(issue, start, start + (token?.[0].length ?? 0));
  }
  function take(...choices: string[]): boolean {
    if (!token || !choices.includes(token[0])) return false;
    token = tokens.next().value;
    skipSpace();
    return true;
  }
  function primary(): Formula {
    if (take("¬", "!"))
      return { kind: "imp", left: primary(), right: { kind: "bottom" } };
    if (take("⊥")) return { kind: "bottom" };
    if (take("(")) {
      const inner = expression();
      if (!take(")")) fail("missingParen");
      return inner;
    }
    const name = token?.[0];
    if (!name || !/^[\p{L}_]/u.test(name)) fail("missingFormula");
    take(name);
    return { kind: "atom", name };
  }
  function conjunction(): Formula {
    let left = primary();
    while (take("∧", "&")) left = { kind: "and", left, right: primary() };
    return left;
  }
  function expression(): Formula {
    let left = conjunction();
    while (take("∨", "|")) left = { kind: "or", left, right: conjunction() };
    return take("→", "->") ? { kind: "imp", left, right: expression() } : left;
  }
  function context(): Formula[] {
    const formulas = [expression()];
    while (take(",")) formulas.push(expression());
    return formulas;
  }
  const left = token && token[0] !== "⇒" && token[0] !== "|-" ? context() : [];
  if (!take("⇒", "|-")) fail("missingArrow");
  if (system === "LJ") {
    const conclusion = expression();
    if (token) fail("singleConclusion");
    return { system, sequent: { left, right: [conclusion] } };
  }
  const right = token ? context() : [];
  if (token) fail("trailing");
  return { system, sequent: { left, right } };
}
