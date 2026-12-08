import {parseColor} from '@/lib/colors';
import {parseAmount} from '@/lib/sankey/expression';
import {resolveAmounts} from '@/lib/sankey/resolve';
import type {DraftFlow} from '@/lib/sankey/resolve';
import {readLine} from '@/lib/sankey/syntax';

export interface Flow {
  source: string;
  target: string;
  value: number;
  /** Hex colour from the flow itself or, failing that, from its source node's colour line. */
  color?: string;
  /** 1-based input line the flow was written on. */
  line: number;
}

export interface Issue {
  /** 1-based input line. */
  line: number;
  message: string;
}

export interface ParsedDiagram {
  flows: Flow[];
  /** Hex colours of nodes: colour lines, else the first explicit colour of a flow pointing at the node. */
  nodeColors: Map<string, string>;
  issues: Issue[];
}

interface Draft extends DraftFlow {
  color?: string;
  line: number;
}

/** Parses the plaintext diagram syntax. Never throws: problems end up in `issues`. */
export function parseDiagram(input: string): ParsedDiagram {
  const issues: Issue[] = [];
  const drafts: Draft[] = [];
  const nodeColors = new Map<string, string>();
  const fillSources = new Set<string>();

  function colorOf(raw: string | undefined, line: number): string | undefined {
    if (raw === undefined) return undefined;
    const color = parseColor(raw);
    if (!color) issues.push({line, message: `Unknown color "${raw.trim()}"`});
    return color;
  }

  const lines = input.split('\n');
  for (let index = 0; index < lines.length; index++) {
    const line = index + 1;
    const token = readLine(lines[index]);
    if (token.type === 'end') break;

    if (token.type === 'invalid') {
      issues.push({line, message: token.message});
    } else if (token.type === 'node') {
      const color = colorOf(token.color, line);
      if (color) nodeColors.set(token.name, color);
    } else if (token.type === 'flow') {
      const {source, target} = token;
      const amount = parseAmount(token.amount);
      const color = colorOf(token.color, line);
      if (amount.type === 'error') {
        issues.push({line, message: amount.message});
      } else if (source === target) {
        issues.push({line, message: `"${source}" cannot flow into itself`});
      } else if (amount.type === 'number' && amount.value < 0) {
        issues.push({line, message: 'Values cannot be negative'});
      } else if (amount.type === 'fill' && fillSources.has(source)) {
        issues.push({line, message: `"${source}" already has a [fill] flow`});
      } else {
        if (amount.type === 'fill') fillSources.add(source);
        drafts.push({
          source,
          target,
          amount: amount.type === 'number' ? amount.value : amount.type,
          color,
          line,
        });
      }
    }
  }

  const {values, circular, sharedTarget} = resolveAmounts(drafts);
  for (const index of circular) {
    issues.push({line: drafts[index].line, message: 'Circular [?] / [fill] dependency'});
  }

  const sources = new Set(drafts.map((draft) => draft.source));
  const targets = new Set(drafts.map((draft) => draft.target));
  const sourcesWithFlow = new Set(
    drafts.filter((_, index) => values[index] > 0).map((draft) => draft.source),
  );
  drafts.forEach(({amount, source, target, line}, index) => {
    if (typeof amount === 'number' || circular.has(index)) return;
    const name = amount === 'auto' ? target : source;
    if (amount === 'auto' && !sources.has(target)) {
      issues.push({line, message: `[?] found no flows leaving "${target}"`});
    } else if (amount === 'fill' && !targets.has(source)) {
      issues.push({line, message: `[fill] found no flows entering "${source}"`});
    } else if (values[index] === 0) {
      const operator = amount === 'auto' ? '?' : 'fill';
      const leavesNothing = !sourcesWithFlow.has(target);
      const reason =
        amount === 'fill'
          ? `"${name}" has nothing left`
          : leavesNothing
            ? `the flows leaving "${name}" add up to 0`
            : `"${name}" needs nothing more`;
      issues.push({line, message: `[${operator}] is 0: ${reason}`});
    } else if (sharedTarget.has(index)) {
      issues.push({
        line,
        message: `Several [?] flows enter "${target}", so its amount is split evenly`,
      });
    }
  });

  const lineColors = new Map(nodeColors);
  const flows = drafts.map(({source, target, color, line}, index): Flow => {
    if (color && !nodeColors.has(target)) nodeColors.set(target, color);
    return {source, target, value: values[index], color: color ?? lineColors.get(source), line};
  });

  return {flows, nodeColors, issues: issues.toSorted((a, b) => a.line - b.line)};
}
