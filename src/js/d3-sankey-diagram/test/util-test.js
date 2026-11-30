import { buildGraph } from '../src/util.js'
import tape from 'tape'

function build (links) {
  const graph = { nodes: [{ id: 'a' }, { id: 'b' }], links }
  return buildGraph(graph, d => d.id, () => false, d => d.source, d => d.target,
                    d => d.type, d => d.value)
}

tape('buildGraph() keeps parallel links that have ids', test => {
  const G = build([
    { id: 'a-b:0', source: 'a', target: 'b', value: 1 },
    { id: 'a-b:1', source: 'a', target: 'b', value: 2 }
  ])

  test.equal(G.edgeCount(), 2, 'both links kept')
  test.deepEqual(G.outEdges('a').map(e => G.edge(e).value), [1, 2], 'link values kept')
  test.end()
})

tape('buildGraph() names links by type when they have no id', test => {
  const G = build([
    { source: 'a', target: 'b', type: 'x', value: 1 },
    { source: 'a', target: 'b', type: 'y', value: 2 }
  ])

  test.deepEqual(G.edges().map(e => e.name), ['x', 'y'])
  test.end()
})
