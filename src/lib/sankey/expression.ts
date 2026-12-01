export type Amount =
  | {type: 'number'; value: number}
  | {type: 'auto'}
  | {type: 'fill'}
  | {type: 'error'; message: string};

const TOKEN = /\s+|\d+\.?\d*|\.\d+|[-+*/()]/g;
const MAX_EXPRESSION_LENGTH = 500;
/** Beyond this doubles lose exact integers, and a few huge flows would sum up to Infinity. */
export const MAX_AMOUNT = 1e15;

/** Evaluates `+ - * /`, unary signs and parentheses. NaN when malformed, ±Infinity on division by zero. */
export function evaluateExpression(source: string): number {
  const matches = source.match(TOKEN) ?? [];
  if (source.length > MAX_EXPRESSION_LENGTH || matches.join('') !== source) return NaN;
  const tokens = matches.filter((token) => token.trim() !== '');
  let position = 0;

  function expression(): number {
    let value = term();
    while (tokens[position] === '+' || tokens[position] === '-') {
      const operator = tokens[position++];
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function term(): number {
    let value = unary();
    while (tokens[position] === '*' || tokens[position] === '/') {
      const operator = tokens[position++];
      const right = unary();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  }

  function unary(): number {
    const token = tokens[position++];
    if (token === '-') return -unary();
    if (token === '+') return unary();
    if (token === '(') {
      const value = expression();
      return tokens[position++] === ')' ? value : NaN;
    }
    return token !== undefined && /^[\d.]/.test(token) ? Number(token) : NaN;
  }

  const value = expression();
  return position === tokens.length ? value : NaN;
}

/**
 * Reads `1500`, `1,500`, `1,500.50`, `1.500,50` and `1,5`. A lone comma is a thousands separator only
 * when every group behind it has exactly three digits, otherwise it is the decimal mark.
 */
export function parseNumber(text: string): number {
  if (!/^-?[\d.,]+$/.test(text)) return NaN;
  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  let normalized = text;
  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot ? text.replaceAll('.', '').replace(',', '.') : text.replaceAll(',', '');
  } else if (lastComma >= 0) {
    normalized = /^-?\d{1,3}(,\d{3})+$/.test(text)
      ? text.replaceAll(',', '')
      : text.replace(',', '.');
  }
  return /\d/.test(normalized) ? Number(normalized) : NaN;
}

/** Interprets the text between the brackets of a flow: a number, a `(math expression)`, `?` or `fill`. */
export function parseAmount(raw: string): Amount {
  const shown = raw.trim();
  const text = shown.toLowerCase();
  if (text === '?') return {type: 'auto'};
  if (text === 'fill') return {type: 'fill'};
  if (text === '') return error('Missing amount between the brackets');

  if (text.startsWith('(') && text.endsWith(')')) {
    const value = evaluateExpression(text);
    return Number.isFinite(value)
      ? withinLimit(value, shown)
      : error(`Invalid math expression "${shown}" (check the parentheses and division by zero)`);
  }

  const value = parseNumber(text);
  if (!Number.isNaN(value)) return withinLimit(value, shown);
  if (/^[\d.+\-*/()\s]+$/.test(text) && Number.isFinite(evaluateExpression(text))) {
    return error(`Math must be wrapped in parentheses: write [(${shown})]`);
  }
  return error(`Cannot read the amount "${shown}": use a number, [(math)], [?] or [fill]`);
}

function withinLimit(value: number, shown: string): Amount {
  return value > MAX_AMOUNT
    ? error(
        `The amount "${shown}" is too large (the maximum is ${MAX_AMOUNT.toLocaleString('en-US')})`,
      )
    : {type: 'number', value};
}

function error(message: string): Amount {
  return {type: 'error', message};
}
