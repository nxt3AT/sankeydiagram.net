const AMOUNT = String.raw`\?|fill|-?[\d.,]+|\([\d.+\-*/()\s]+\)`;
const CURRENCY = '[$€£₽¥]';

/** `SOURCE [AMOUNT] TARGET [COLOR]`, the only place the flow grammar lives. */
export const lineRegex = new RegExp(
  String.raw`^(?<source>.*)\[\s*(?<amount>${AMOUNT})\s*${CURRENCY}?\s*\]\s*(?<target>.+?)(?:\s+\[(?<color>[^\]]+)\])?$`,
  'i',
);

/** The shape of a flow whose amount may be unreadable; `parseAmount` explains what is wrong with it. */
const looseFlowRegex = /^(?<source>.*?)\[(?<amount>[^\]]*)\]\s*(?<target>\S.*)$/;

/** `NODE [COLOR]` */
const nodeColorRegex = /^(?<name>.+?)\s*\[(?<color>[^\]]+)\]$/;
const amountRegex = new RegExp(`^(?:${AMOUNT})$`, 'i');

export type Line =
  | {type: 'skip'}
  | {type: 'end'}
  | {type: 'flow'; source: string; amount: string; target: string; color?: string}
  | {type: 'node'; name: string; color: string}
  | {type: 'invalid'; message: string};

export function readLine(line: string): Line {
  const text = line.trim();
  if (!text || text.startsWith('//') || text.startsWith("'")) return {type: 'skip'};
  if (text.startsWith('"positions":')) return {type: 'end'};

  const flow = (lineRegex.exec(text) ?? looseFlowRegex.exec(text))?.groups;
  if (flow) {
    const source = flow.source.trim();
    if (!source) return {type: 'invalid', message: 'Missing source node'};
    return {
      type: 'flow',
      source,
      amount: flow.amount,
      target: flow.target.trim(),
      color: flow.color,
    };
  }

  const node = nodeColorRegex.exec(text)?.groups;
  if (node) {
    if (amountRegex.test(node.color.trim())) {
      return {type: 'invalid', message: 'Missing target node'};
    }
    return {type: 'node', name: node.name.trim(), color: node.color};
  }
  return {type: 'invalid', message: 'Expected "SOURCE [AMOUNT] TARGET"'};
}
