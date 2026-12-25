import type { Formula, Goal, System } from "../domain/proof.ts";

export class ParseError extends Error {
  readonly start: number;
  readonly end: number;
  constructor(message: string, start: number, end: number) {
    super(message);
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
  function fail(message: string): never {
    const start = token?.index ?? source.length;
    throw new ParseError(message, start, start + (token?.[0].length ?? 0));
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
      if (!take(")")) fail("閉じ括弧が必要です");
      return inner;
    }
    const name = token?.[0];
    if (!name || !/^[\p{L}_]/u.test(name)) fail("論理式が必要です");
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
  if (!take("⇒", "|-")) fail("⇒ が必要です");
  if (system === "LJ") {
    const conclusion = expression();
    if (token) fail("LJ の右辺には一式だけ指定してください");
    return { system, sequent: { left, right: [conclusion] } };
  }
  const right = token ? context() : [];
  if (token) fail("終式の末尾に余分な文字があります");
  return { system, sequent: { left, right } };
}
