const AMOUNT = String.raw`\?|fill|-?[\d.,]+|\([\d.+\-*/()\s]+\)`;
const CURRENCY = '[$€£₽¥]';

/**
 * The `[AMOUNT]` of a flow: `SOURCE [AMOUNT] TARGET [COLOR]`, the only place the flow grammar lives.
 * Sticky, so `readFlow` can try it at every `[` without rescanning (long lines stay linear).
 */
const flowAmountRegex = new RegExp(
  String.raw`\[\s*(?:${CURRENCY}\s*)?(?<amount>${AMOUNT})\s*(?:${CURRENCY}\s*)?\]`,
  'iy',
);

const amountRegex = new RegExp(`^(?:${AMOUNT})$`, 'i');

/** Invisible, and a node name containing one would make an SVG export that is not well-formed XML. */
// oxlint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export type Line =
  | {type: 'skip'}
  | {type: 'end'}
  | {type: 'flow'; source: string; amount: string; target: string; color?: string}
  | {type: 'node'; name: string; color: string}
  | {type: 'invalid'; message: string};

export function readLine(line: string): Line {
  const text = line.replace(CONTROL_CHARS, '').trim();
  if (!text || text.startsWith('//') || text.startsWith("'")) return {type: 'skip'};
  if (text.startsWith('"positions":')) return {type: 'end'};

  const flow = readFlow(text) ?? readLooseFlow(text);
  if (flow) {
    if (!flow.source) return {type: 'invalid', message: 'Missing source node'};
    return {type: 'flow', ...flow};
  }

  const node = readNodeColor(text);
  if (node) {
    if (amountRegex.test(node.color.trim())) {
      return {type: 'invalid', message: 'Missing target node'};
    }
    return {type: 'node', ...node};
  }
  return {type: 'invalid', message: 'Expected "SOURCE [AMOUNT] TARGET"'};
}

/** The last `[AMOUNT]` that has a target behind it; everything before it is the source. */
function readFlow(text: string) {
  for (
    let open = text.lastIndexOf('[');
    open >= 0;
    open = open > 0 ? text.lastIndexOf('[', open - 1) : -1
  ) {
    flowAmountRegex.lastIndex = open;
    const match = flowAmountRegex.exec(text);
    const rest = match && text.slice(open + match[0].length).trimStart();
    if (!match?.groups || !rest) continue;
    return {
      source: text.slice(0, open).trim(),
      amount: match.groups.amount,
      ...splitColor(rest),
    };
  }
}

/** A trailing ` [COLOR]` of the target. */
function splitColor(rest: string): {target: string; color?: string} {
  if (rest.endsWith(']')) {
    const previousClose = rest.lastIndexOf(']', rest.length - 2);
    for (
      let open = rest.indexOf('[', Math.max(previousClose + 1, 1));
      open > 0 && open < rest.length - 2;
      open = rest.indexOf('[', open + 1)
    ) {
      const target = rest.slice(0, open).trimEnd();
      if (target && target.length < open) {
        return {target, color: rest.slice(open + 1, -1)};
      }
    }
  }
  return {target: rest.trimEnd()};
}

/** A flow whose amount may be unreadable (`[abc]`): the first bracket pair with something behind it. `parseAmount` explains what is wrong. */
function readLooseFlow(text: string) {
  let previousClose = -1;
  let open = -1;
  for (let close = text.indexOf(']'); close >= 0; close = text.indexOf(']', close + 1)) {
    if (open <= previousClose) open = text.indexOf('[', previousClose + 1);
    if (open < 0) return;
    const target = open < close ? text.slice(close + 1).trim() : '';
    if (target) {
      return {source: text.slice(0, open).trim(), amount: text.slice(open + 1, close), target};
    }
    previousClose = close;
  }
}

/** `NODE [COLOR]` */
function readNodeColor(text: string) {
  if (!text.endsWith(']')) return;
  const previousClose = text.lastIndexOf(']', text.length - 2);
  const open = text.indexOf('[', Math.max(previousClose + 1, 1));
  if (open < 0 || open >= text.length - 2) return;
  return {name: text.slice(0, open).trim(), color: text.slice(open + 1, -1)};
}
