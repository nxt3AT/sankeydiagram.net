import {lineRegex} from '@/lib/consts';
import {CSS3_NAMES_TO_HEX} from '@/lib/colors';
import type {ParsedFlow} from '@/lib/sankey-types';

// ---------------------------------------------------------------------------
// Safe math expression evaluator (no eval!)
// ---------------------------------------------------------------------------

/**
 * Evaluate a simple math expression string containing numbers, +, -, *, /,
 * and nested parentheses. Returns NaN for invalid expressions.
 */
function evaluateMathExpression(expr: string): number {
  const tokens = tokenize(expr);
  const result = parseExpression(tokens, {pos: 0});
  return result;
}

type Token = {type: 'number'; value: number} | {type: 'op'; value: string};

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t') {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({type: 'op', value: ch});
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      // Handle unary minus: if this minus comes at the start, after "(", or
      // after another operator, treat it as part of the number.
      if (
        ch === '-' &&
        (tokens.length === 0 ||
          (tokens[tokens.length - 1].type === 'op' && tokens[tokens.length - 1].value !== ')'))
      ) {
        const numStr = consumeNumber(expr, i);
        tokens.push({type: 'number', value: parseFloat(numStr)});
        i += numStr.length;
        continue;
      }
      tokens.push({type: 'op', value: ch});
      i++;
      continue;
    }
    if (isDigitOrDot(ch)) {
      const numStr = consumeNumber(expr, i);
      tokens.push({type: 'number', value: parseFloat(numStr)});
      i += numStr.length;
      continue;
    }
    // Unknown character – skip
    i++;
  }
  return tokens;
}

function isDigitOrDot(ch: string): boolean {
  return (ch >= '0' && ch <= '9') || ch === '.';
}

function consumeNumber(expr: string, start: number): string {
  let i = start;
  if (expr[i] === '-') i++;
  while (i < expr.length && isDigitOrDot(expr[i])) i++;
  return expr.slice(start, i);
}

// Recursive descent parser: expr -> term ((+|-) term)*
function parseExpression(tokens: Token[], ctx: {pos: number}): number {
  let left = parseTerm(tokens, ctx);
  while (
    ctx.pos < tokens.length &&
    tokens[ctx.pos].type === 'op' &&
    (tokens[ctx.pos].value === '+' || tokens[ctx.pos].value === '-')
  ) {
    const op = tokens[ctx.pos].value;
    ctx.pos++;
    const right = parseTerm(tokens, ctx);
    left = op === '+' ? left + right : left - right;
  }
  return left;
}

// term -> factor ((*|/) factor)*
function parseTerm(tokens: Token[], ctx: {pos: number}): number {
  let left = parseFactor(tokens, ctx);
  while (
    ctx.pos < tokens.length &&
    tokens[ctx.pos].type === 'op' &&
    (tokens[ctx.pos].value === '*' || tokens[ctx.pos].value === '/')
  ) {
    const op = tokens[ctx.pos].value;
    ctx.pos++;
    const right = parseFactor(tokens, ctx);
    left = op === '*' ? left * right : left / right;
  }
  return left;
}

// factor -> NUMBER | "(" expr ")"
function parseFactor(tokens: Token[], ctx: {pos: number}): number {
  if (ctx.pos >= tokens.length) return NaN;

  const token = tokens[ctx.pos];

  if (token.type === 'number') {
    ctx.pos++;
    return token.value;
  }

  if (token.value === '(') {
    ctx.pos++; // skip "("
    const value = parseExpression(tokens, ctx);
    if (ctx.pos < tokens.length && tokens[ctx.pos].type === 'op' && tokens[ctx.pos].value === ')') {
      ctx.pos++; // skip ")"
    }
    return value;
  }

  return NaN;
}

// ---------------------------------------------------------------------------
// Parse a single line into a raw flow (before [?] resolution)
// ---------------------------------------------------------------------------

interface RawFlow {
  source: string;
  target: string;
  rawValue: string;
  color?: string;
  lineNumber: number;
}

function parseLine(line: string, lineNumber: number): RawFlow | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('//')) return null;
  const match = lineRegex.exec(trimmed);
  if (!match?.groups) return null;

  const source = match.groups['source'].trim();
  const target = match.groups['target'].trim();
  const rawValue = match.groups['value'].trim();
  // "color" is an optional capture group – cast to allow undefined
  const colorRaw = (match.groups as Record<string, string | undefined>)['color']?.trim();

  if (!source || !target) return null;

  // Resolve color: CSS name -> hex, or passthrough hex / undefined
  let color: string | undefined;
  if (colorRaw) {
    const lower = colorRaw.toLowerCase();
    color = (CSS3_NAMES_TO_HEX as Record<string, string>)[lower] ?? colorRaw;
  }

  return {source, target, rawValue, color, lineNumber};
}

// ---------------------------------------------------------------------------
// Resolve a raw value string into a number
// ---------------------------------------------------------------------------

function resolveValue(rawValue: string): number | '?' {
  if (rawValue === '?') return '?';

  // Strip commas (thousand separators in input) and currency symbols
  const cleaned = rawValue.replace(/[,$€£₽¥]/g, '');

  // Math expression wrapped in parentheses
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    const inner = cleaned.slice(1, -1);
    return evaluateMathExpression(inner);
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

// ---------------------------------------------------------------------------
// Resolve [?] auto-calculation
// ---------------------------------------------------------------------------

/**
 * For every flow with value "?", compute the value as the sum of all outgoing
 * flows from that flow's target node. Supports chained [?] via recursion.
 */
function resolveAutoValues(rawFlows: RawFlow[]): ParsedFlow[] {
  // Build a map of node -> outgoing flows for quick lookup
  const outgoingByNode = new Map<string, RawFlow[]>();
  for (const flow of rawFlows) {
    const list = outgoingByNode.get(flow.source) ?? [];
    list.push(flow);
    outgoingByNode.set(flow.source, list);
  }

  // Cache resolved values to avoid re-computation
  const resolvedCache = new Map<RawFlow, number>();

  function resolve(flow: RawFlow, visited: Set<RawFlow>): number {
    if (resolvedCache.has(flow)) return resolvedCache.get(flow)!;
    if (visited.has(flow)) return 0; // prevent infinite recursion on cycles

    visited.add(flow);

    const val = resolveValue(flow.rawValue);
    if (val !== '?') {
      resolvedCache.set(flow, val);
      return val;
    }

    // Sum all outgoing flows from the target node
    const outgoing = outgoingByNode.get(flow.target) ?? [];
    let sum = 0;
    for (const child of outgoing) {
      sum += resolve(child, visited);
    }

    resolvedCache.set(flow, sum);
    return sum;
  }

  return rawFlows.map((flow) => ({
    source: flow.source,
    target: flow.target,
    value: resolve(flow, new Set()),
    color: flow.color,
    lineNumber: flow.lineNumber,
  }));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse the full input text into an array of resolved flows.
 *
 * - Skips blank lines and comment lines (`//`)
 * - Evaluates math expressions in parentheses
 * - Resolves [?] auto-sums
 * - Maps CSS color names to hex
 */
export function parseInput(input: string): ParsedFlow[] {
  const lines = input.split('\n');
  const rawFlows: RawFlow[] = [];

  for (let i = 0; i < lines.length; i++) {
    const flow = parseLine(lines[i], i + 1);
    if (flow) rawFlows.push(flow);
  }

  return resolveAutoValues(rawFlows);
}
