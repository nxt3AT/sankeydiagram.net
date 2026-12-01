import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';

const values = (input: string) => parseDiagram(input).flows.map((flow) => flow.value);
const messages = (input: string) => parseDiagram(input).issues.map((issue) => issue.message);

describe('flows', () => {
  it('reads SOURCE [AMOUNT] TARGET with 1-based line numbers', () => {
    const {flows, issues} = parseDiagram('\nsource [100] target\n  two words [2.5] other node  ');
    expect(issues).toEqual([]);
    expect(flows).toEqual([
      {source: 'source', target: 'target', value: 100, color: undefined, line: 2},
      {source: 'two words', target: 'other node', value: 2.5, color: undefined, line: 3},
    ]);
  });

  it('handles Windows line endings', () => {
    expect(parseDiagram('a [1] b\r\nb [1] c\r\n').flows).toHaveLength(2);
  });

  it('keeps names case-sensitive and brackets inside names', () => {
    const {flows} = parseDiagram('a [1] b\nA [2] b\nlist [x] [3] end');
    expect(flows.map((flow) => flow.source)).toEqual(['a', 'A', 'list [x]']);
  });

  it('keeps repeated source/target pairs as separate flows', () => {
    expect(parseDiagram('a [1] b\na [2] b').flows.map((flow) => flow.value)).toEqual([1, 2]);
  });

  it('keeps zero-value flows', () => {
    const {flows, issues} = parseDiagram('a [0] b');
    expect(flows[0].value).toBe(0);
    expect(issues).toEqual([]);
  });

  it.each(['$', '€', '£', '₽', '¥'])('ignores the currency suffix %s', (symbol) => {
    expect(values(`a [1,500${symbol}] b`)).toEqual([1500]);
  });

  it('allows whitespace inside the brackets', () => {
    expect(values('a [ 10 ] b')).toEqual([10]);
  });
});

describe('numbers and math', () => {
  it.each([
    ['1,500', 1500],
    ['1,500.50', 1500.5],
    ['1.5', 1.5],
    ['1,5', 1.5],
    ['1,500,000', 1500000],
    ['(1+1)', 2],
    ['(32.5*2)', 65],
    ['(2.5+(2+3))', 7.5],
    ['(-2+5)', 3],
    ['(10000/12)', 10000 / 12],
  ])('reads [%s] as %d', (amount, expected) => {
    expect(values(`a [${amount}] b`)[0]).toBeCloseTo(expected);
  });

  it('reports division by zero and malformed expressions', () => {
    expect(parseDiagram('a [(1/0)] b')).toMatchObject({flows: [], issues: [{line: 1}]});
    expect(messages('a [(1+)] b')[0]).toMatch(/math expression/);
    expect(messages('a [1.2.3] b')[0]).toMatch(/Cannot read the amount "1.2.3"/);
  });

  it.each([
    ['x [(2+3)*2] y', 'Math must be wrapped in parentheses: write [((2+3)*2)]'],
    ['x [2+3] y', 'Math must be wrapped in parentheses: write [(2+3)]'],
    ['x [1e3] y', 'Cannot read the amount "1e3": use a number, [(math)], [?] or [fill]'],
    ['x [100%] y', 'Cannot read the amount "100%": use a number, [(math)], [?] or [fill]'],
    ['x [abc] y', 'Cannot read the amount "abc": use a number, [(math)], [?] or [fill]'],
    ['x [] y', 'Missing amount between the brackets'],
    ['x [  ] y [red]', 'Missing amount between the brackets'],
    ['x [(1+] y', 'Cannot read the amount "(1+": use a number, [(math)], [?] or [fill]'],
  ])('explains the unreadable amount in %j', (input, message) => {
    expect(parseDiagram(input)).toMatchObject({flows: [], issues: [{line: 1, message}]});
  });

  it('rejects negative values', () => {
    expect(parseDiagram('a [-5] b')).toMatchObject({
      flows: [],
      issues: [{line: 1, message: 'Values cannot be negative'}],
    });
    expect(parseDiagram('a [(1-5)] b').flows).toEqual([]);
  });
});

describe('comments and ignored lines', () => {
  it("skips blank lines and // and ' comments, also when indented", () => {
    const input = ['// comment', "' old comment", '  // indented', '', '   ', 'a [1] b'].join('\n');
    expect(parseDiagram(input)).toMatchObject({flows: [{source: 'a'}], issues: []});
  });

  it('stops at a "positions": line and ignores the rest silently', () => {
    const input = 'a [1] b\n"positions": [[["a"],["b"]]]\nnot valid at all\nb [1] c';
    const {flows, issues} = parseDiagram(input);
    expect(flows).toHaveLength(1);
    expect(issues).toEqual([]);
  });
});

describe('colors', () => {
  it('reads CSS names in any case and hex codes of 3, 4, 6 and 8 digits', () => {
    const colors = parseDiagram(
      'a [1] b [red]\na [1] c [RED]\na [1] d [#F00]\na [1] e [#f00a]\na [1] f [#FF0000]\na [1] g [#ff000080]',
    ).flows.map((flow) => flow.color);
    expect(colors).toEqual(['#ff0000', '#ff0000', '#f00', '#f00a', '#ff0000', '#ff000080']);
  });

  it('reports unknown colors but keeps the flow', () => {
    const {flows, issues} = parseDiagram('a [1] b [nope]\na [1] c [#12345]\na [1] d [#ggg]');
    expect(flows).toHaveLength(3);
    expect(flows.every((flow) => flow.color === undefined)).toBe(true);
    expect(issues.map((issue) => issue.line)).toEqual([1, 2, 3]);
    expect(issues[0].message).toBe('Unknown color "nope"');
  });

  it('does not mistake Object.prototype keys for colors', () => {
    expect(parseDiagram('a [1] b [constructor]').issues).toHaveLength(1);
  });

  it('lets an explicit flow color color the target node', () => {
    const {nodeColors} = parseDiagram('a [1] b [red]\nc [1] b [blue]');
    expect(nodeColors.get('b')).toBe('#ff0000');
    expect(nodeColors.has('a')).toBe(false);
  });

  it('sets node colors with a line of just `Node [color]`', () => {
    const {flows, nodeColors, issues} = parseDiagram(
      'Salary [green]\nSalary [10] Budget\nSalary [5] Bonus [blue]\nBudget [3] Rent',
    );
    expect(issues).toEqual([]);
    expect(nodeColors.get('Salary')).toBe('#008000');
    expect(flows.map((flow) => flow.color)).toEqual(['#008000', '#0000ff', undefined]);
  });

  it('applies node color lines wherever they are written', () => {
    const {flows} = parseDiagram('a [1] b\na [orange]');
    expect(flows[0].color).toBe('#ffa500');
  });

  it('prefers the node color line over a flow color for the node itself', () => {
    const {nodeColors} = parseDiagram('b [green]\na [1] b [red]\na [1] c [red]');
    expect(nodeColors.get('b')).toBe('#008000');
    expect(nodeColors.get('c')).toBe('#ff0000');
  });

  it('reports a colour line with an unknown colour', () => {
    expect(messages('Salary [oops]')).toEqual(['Unknown color "oops"']);
  });
});

describe('[?]', () => {
  it('sums what leaves the target', () => {
    expect(values('a [?] b\nb [3] c\nb [4] d')).toEqual([7, 3, 4]);
  });

  it('subtracts the other incoming flows of the target', () => {
    expect(values('x [2] b\na [?] b\nb [10] c')).toEqual([2, 8, 10]);
  });

  it('is never negative', () => {
    expect(values('x [20] b\na [?] b\nb [10] c')).toEqual([20, 0, 10]);
  });

  it('chains', () => {
    const input = [
      'salary [20] budget',
      'budget [?] groceries',
      'groceries [3] vegetables',
      'groceries [?] fruits',
      'fruits [10] apples',
      'fruits [5] bananas',
    ].join('\n');
    expect(values(input)).toEqual([20, 18, 3, 15, 10, 5]);
  });

  it('works with the flow written after its dependents', () => {
    expect(values('b [3] c\na [?] b')).toEqual([3, 3]);
  });

  it('works with math expressions below it', () => {
    expect(values('a [?] b\nb [(1+2)] c')).toEqual([3, 3]);
  });

  it('splits the need of a target evenly between several [?] flows and says so', () => {
    const input = 'x [2] b\na [?] b\nc [?] b\nb [10] d';
    expect(values(input)).toEqual([2, 4, 4, 10]);
    expect(values('c [?] b\nx [2] b\na [?] b\nb [10] d')).toEqual([4, 2, 4, 10]);
    expect(parseDiagram(input).issues).toEqual([
      {line: 2, message: 'Several [?] flows enter "b", so its amount is split evenly'},
      {line: 3, message: 'Several [?] flows enter "b", so its amount is split evenly'},
    ]);
  });

  it('says what happens when the need is already covered', () => {
    expect(parseDiagram('x [10] b\na [?] b\nb [4] d').issues).toEqual([
      {line: 2, message: '[?] is 0: "b" needs nothing more'},
    ]);
    expect(parseDiagram('x [10] b\na [?] b\nc [?] b\nb [4] d').issues).toEqual([
      {line: 2, message: '[?] is 0: "b" needs nothing more'},
      {line: 3, message: '[?] is 0: "b" needs nothing more'},
    ]);
  });

  it('names what is missing further down a chain of [?] flows', () => {
    expect(parseDiagram('a [?] b\nb [?] c').issues).toEqual([
      {line: 1, message: '[?] is 0: the flows leaving "b" add up to 0'},
      {line: 2, message: '[?] found no flows leaving "c"'},
    ]);
  });

  it('terminates on cycles and reports them', () => {
    const {flows, issues} = parseDiagram('a [?] b\nb [?] a');
    expect(flows).toHaveLength(2);
    expect(flows.every((flow) => Number.isFinite(flow.value))).toBe(true);
    expect(issues.some((issue) => issue.message.includes('Circular'))).toBe(true);
  });

  it('resolves a loop that is not circular', () => {
    expect(values('a [10] b\nb [?] a')).toEqual([10, 10]);
  });

  it('terminates on long chains', () => {
    const lines = Array.from({length: 1500}, (_, i) => `n${i} [?] n${i + 1}`);
    lines.push('n1500 [5] end');
    const {flows} = parseDiagram(lines.join('\n'));
    expect(flows.every((flow) => flow.value === 5)).toBe(true);
  });

  it('reports a target without outgoing flows', () => {
    expect(parseDiagram('a [?] b')).toMatchObject({
      flows: [{value: 0}],
      issues: [{line: 1, message: '[?] found no flows leaving "b"'}],
    });
  });
});

describe('[fill]', () => {
  it('routes what is left of the incoming value', () => {
    expect(values('Salary [100] Budget\nBudget [60] Rent\nBudget [fill] Surplus')).toEqual([
      100, 60, 40,
    ]);
  });

  it('is case-insensitive and written anywhere', () => {
    expect(values('Budget [FILL] Surplus\nBudget [60] Rent\nSalary [100] Budget')).toEqual([
      40, 60, 100,
    ]);
  });

  it('is never negative', () => {
    expect(values('a [10] b\nb [30] c\nb [fill] d')).toEqual([10, 30, 0]);
  });

  it('is 0 and says why for a source without incoming flows', () => {
    expect(parseDiagram('a [fill] b')).toMatchObject({
      flows: [{value: 0}],
      issues: [{line: 1, message: '[fill] found no flows entering "a"'}],
    });
  });

  it('says so when nothing is left to fill', () => {
    expect(parseDiagram('a [100] m\nm [100] z\nm [fill] w')).toMatchObject({
      issues: [{line: 3, message: '[fill] is 0: "m" has nothing left'}],
    });
  });

  it('composes with [?]', () => {
    const input = [
      'Budget [fill] Surplus',
      'Salary [100] Budget',
      'Budget [?] Food',
      'Food [30] Shop',
      'Budget [20] Rent',
    ].join('\n');
    expect(values(input)).toEqual([50, 100, 30, 30, 20]);
  });

  it('composes with other fill nodes', () => {
    const input = ['A [100] B', 'B [fill] C', 'C [40] D', 'C [fill] E'].join('\n');
    expect(values(input)).toEqual([100, 100, 40, 60]);
  });

  it('subtracts every other outgoing flow, including resolved [?] ones', () => {
    const input = ['a [50] b', 'b [fill] c', 'b [?] d', 'd [20] e', 'b [5] f'].join('\n');
    expect(values(input)).toEqual([50, 25, 20, 20, 5]);
  });

  it('allows only one per source node', () => {
    const {flows, issues} = parseDiagram('a [10] b\nb [fill] c\nb [fill] d');
    expect(flows).toHaveLength(2);
    expect(issues).toEqual([{line: 3, message: '"b" already has a [fill] flow'}]);
  });

  it('allows one fill per node on different nodes', () => {
    expect(parseDiagram('x [5] a\na [fill] b\ny [5] c\nc [fill] d').issues).toEqual([]);
  });

  it('terminates when fill and [?] depend on each other', () => {
    const {flows, issues} = parseDiagram('x [?] b\nb [fill] c');
    expect(flows.every((flow) => Number.isFinite(flow.value))).toBe(true);
    expect(issues.length).toBeGreaterThan(0);
  });
});

describe('issues', () => {
  it('reports unreadable lines with their number and a hint', () => {
    expect(parseDiagram('a [1] b\nthis is nothing\n\nc [2] d')).toMatchObject({
      flows: [{line: 1}, {line: 4}],
      issues: [{line: 2, message: 'Expected "SOURCE [AMOUNT] TARGET"'}],
    });
  });

  it('explains lines with a value but no target or no source', () => {
    expect(messages('a [10]')).toEqual(['Missing target node']);
    expect(messages('[10] b')).toEqual(['Missing source node']);
  });

  it('rejects self-loops', () => {
    expect(parseDiagram('a [5] a')).toMatchObject({
      flows: [],
      issues: [{line: 1, message: '"a" cannot flow into itself'}],
    });
  });

  it('lists issues in line order', () => {
    const lines = parseDiagram('a [-1] b\nnonsense\na [(1/0)] c\na [1] a').issues.map(
      (i) => i.line,
    );
    expect(lines).toEqual([1, 2, 3, 4]);
  });

  it('never throws on arbitrary input', () => {
    const alphabet = [
      'a',
      ' ',
      '[',
      ']',
      '(',
      ')',
      '?',
      '-',
      '.',
      ',',
      '1',
      '0',
      '/',
      '*',
      '#',
      '"',
      "'",
      '\n',
    ];
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 300; i++) {
      const text = Array.from(
        {length: 40},
        () => alphabet[Math.floor(next() * alphabet.length)],
      ).join('');
      expect(() => parseDiagram(text)).not.toThrow();
    }
  });
});

describe('currency symbols', () => {
  it.each(['$', '€', '£', '₽', '¥'])('ignores a leading %s', (symbol) => {
    expect(values(`a [${symbol}1,500.50] b\nb [ ${symbol} 2] c`)).toEqual([1500.5, 2]);
  });
});

describe('absurd amounts', () => {
  it('reports amounts above 1e15 instead of summing up to Infinity', () => {
    const {flows, issues} = parseDiagram(
      'a [1e308] b\na [(10*1000000000000000)] b\nx [1000000000000000] y',
    );
    expect(flows.map((flow) => flow.line)).toEqual([3]);
    expect(issues.map((issue) => issue.line)).toEqual([1, 2]);
    expect(issues[1].message).toContain('too large');
    expect(values('a [' + '9'.repeat(400) + '] b')).toEqual([]);
  });
});

describe('control characters', () => {
  it('are stripped from names', () => {
    const {flows} = parseDiagram('a\u0000b [1] c\u0007\nd\u007f [2] e\tf');
    expect(flows.map(({source, target}) => [source, target])).toEqual([
      ['ab', 'c'],
      ['d', 'e\tf'],
    ]);
  });
});

const fast = (input: string) => {
  const start = performance.now();
  parseDiagram(input);
  return performance.now() - start;
};

const circular = (input: string) =>
  parseDiagram(input).issues.filter((issue) => issue.message.includes('Circular'));

const resolved = (order: string[]) =>
  parseDiagram(order.join('\n'))
    .flows.map((flow) => `${flow.source}>${flow.target}=${flow.value}`)
    .toSorted();

describe('long lines', () => {
  it.each([
    ['spaces', 'a' + ' '.repeat(100000) + 'b'],
    ['tabs', 'a' + '\t'.repeat(30000) + 'b'],
    ['open brackets', '['.repeat(20000)],
    ['close brackets before an open one', ']'.repeat(20000) + '['],
    ['unclosed amounts', '[1 '.repeat(20000)],
    ['unclosed colors', 'a [1] b' + ' [x'.repeat(20000)],
    ['padded amount', 'a [1' + ' '.repeat(100000) + 'x'],
    ['padded target', 'a [1] b' + ' '.repeat(100000) + 'x'],
    ['nested parentheses', 'a [' + '('.repeat(50000) + '] b'],
    ['flows', 'a [1] b '.repeat(20000)],
  ])('stay fast: %s', (_, input) => {
    expect(fast(input)).toBeLessThan(200);
  });

  it('reads brackets inside names as before', () => {
    const {flows, nodeColors} = parseDiagram(
      'a [1] b [2] c [red]\nlist [x] [3] end [blue]\nn [green]',
    );
    expect(flows.map(({source, target}) => [source, target])).toEqual([
      ['a [1] b', 'c'],
      ['list [x]', 'end'],
    ]);
    expect(nodeColors.get('n')).toBe('#008000');
  });

  it('reads a color behind a target that starts with a bracket, and no color from empty brackets', () => {
    const {flows, issues} = parseDiagram('a [1] [x [red]\na [1] b []');
    expect(flows.map(({target, color}) => [target, color])).toEqual([
      ['[x', '#ff0000'],
      ['b []', undefined],
    ]);
    expect(issues).toEqual([]);
  });
});

describe('many [?] flows', () => {
  it('into one target resolve in linear time', () => {
    const start = performance.now();
    const {flows} = parseDiagram('s [?] h\n'.repeat(20000) + 'h [5] z');
    expect(performance.now() - start).toBeLessThan(500);
    expect(flows[0].value).toBe(5 / 20000);
  });

  it('chain of any length without overflowing the stack', () => {
    const lines = Array.from({length: 20000}, (_, i) => `n${i} [?] n${i + 1}`);
    const {flows, issues} = parseDiagram([...lines, 'n20000 [5] z'].join('\n'));
    expect(issues).toEqual([]);
    expect(flows.every((flow) => flow.value === 5)).toBe(true);
  });

  it('fill chains do not overflow the stack either', () => {
    const lines = Array.from({length: 20000}, (_, i) => `n${i} [fill] n${i + 1}`);
    expect(() => parseDiagram(['s [5] n0', ...lines].join('\n'))).not.toThrow();
  });
});

describe('circular dependencies', () => {
  const lines = [
    'n0 [6] n3',
    'n1 [?] n2',
    'n3 [?] n0',
    'n0 [fill] n3',
    'n3 [fill] n0',
    'n3 [3] n2',
  ];
  it('resolve to 0 whatever the line order', () => {
    expect(values(lines.join('\n'))).toEqual([6, 0, 0, 0, 0, 3]);
    expect(values(lines.toReversed().join('\n'))).toEqual([3, 0, 0, 0, 0, 6]);
    expect(circular(lines.join('\n')).map((issue) => issue.line)).toEqual([3, 4, 5]);
  });

  it('covers every [?] into a target of the cycle, and leaves flows that merely depend on it at 0', () => {
    const input = 'a [?] b\nb [?] a\nc [?] a\nx [?] c';
    expect(values(input)).toEqual([0, 0, 0, 0]);
    expect(circular(input).map((issue) => issue.line)).toEqual([1, 2, 3]);
  });

  it('does not claim a target in a cycle needs nothing', () => {
    const input = 'c [?] b\nb [10] c\nb [?] a\na [?] b';
    expect(circular(input).map((issue) => issue.line)).toEqual([1, 3, 4]);
    expect(messages(input).some((message) => message.includes('needs nothing'))).toBe(false);
  });

  it('give the same values for every order of the lines', () => {
    let seed = 7;
    const random = (limit: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed >>> 8) % limit;
    };
    const shuffled = (items: string[]) =>
      items
        .map((item) => [random(1e9), item] as const)
        .toSorted((a, b) => a[0] - b[0])
        .map(([, item]) => item);
    const nodes = ['a', 'b', 'c', 'd'];

    for (let round = 0; round < 300; round++) {
      const fillSources = new Set<string>();
      const graph: string[] = [];
      for (let i = 0, count = 3 + random(6); i < count; i++) {
        const source = nodes[random(4)];
        const target = nodes[(nodes.indexOf(source) + 1 + random(3)) % 4];
        const kind = random(3);
        if (kind === 0 && !fillSources.has(source)) {
          fillSources.add(source);
          graph.push(`${source} [fill] ${target}`);
        } else {
          graph.push(`${source} [${kind === 1 ? '?' : 1 + random(9)}] ${target}`);
        }
      }
      const expected = resolved(graph);
      for (let attempt = 0; attempt < 3; attempt++) {
        expect(resolved(shuffled(graph)), graph.join(' | ')).toEqual(expected);
      }
    }
  });
});
