import sankeyLink from '../src/linkPath.js'
import sankey from '../src/sankey.js'
import { measureTextWidth } from '../src/util.js'
import tape from 'tape'
import compareSVGPath from './compareSVGPath.js'

// tape('sankeyLink() has the expected defaults', test => {
//   var link = sankeyLink()
//   test.equal(link.segments()({segments: 'foo'}), 'foo')
//   test.end()
// })

// tape('sankeyLink.segments(s) tests that s is a function', test => {
//   var link = sankeyLink()
//   test.throws(function () { link.segments(42) })
//   test.throws(function () { link.segments(null) })
//   test.end()
// })

tape('sankeyLink() path curves downwards with different radii', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 10},
      {x: 30, y: 70, ri: 20}
    ],
    dy: 2
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A11 11 1.571 0 1 11,10 ' +
                 'L11,50 ' +
                 'A19 19 1.571 0 0 30,69 ' +
                 'L30,71 ' +
                 'A21 21 1.571 0 1 9,50 ' +
                 'L9,10 ' +
                 'A9 9 1.571 0 0 0,1 ' +
                 'Z')
  test.end()
})

tape('sankeyLink() path curves upwards with different radii', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 10},
      {x: 30, y: -70, ri: 20}
    ],
    dy: 2
  }

  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A9 9 1.571 0 0 9,-10 ' +
                 'L9,-50 ' +
                 'A21 21 1.571 0 1 30,-71 ' +
                 'L30,-69 ' +
                 'A19 19 1.571 0 0 11,-50 ' +
                 'L11,-10 ' +
                 'A11 11 1.571 0 1 0,1 ' +
                 'Z')
  test.end()
})

tape('sankeyLink() default link shape has two adjacent circular arcs', test => {
  const link = {
    points: [
      {x: 0, y: 0},
      {x: 15, y: 10}
    ],
    dy: 2
  }

  // radius = 5
  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A6 6 0.729 0 1 4,0.527 ' +
                 'L12.333,7.981 ' +
                 'A4 4 0.729 0 0 15,9 ' +
                 'L15,11 ' +
                 'A6 6 0.729 0 1 11,9.472 ' +
                 'L2.666,2.018 ' +
                 'A4 4 0.729 0 0 0,1 ' +
                 'Z')
  test.end()
})

tape('sankeyLink() keeps thick steep bends between their endpoints', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 54},
      {x: 96, y: 162, ri: 54}
    ],
    dy: 108
  }

  test.equal(sankeyLink()(link),
    'M0,-54 C48,-54 48,108 96,108 L96,216 C48,216 48,54 0,54 Z')

  link.points[1].y = -162
  test.equal(sankeyLink()(link),
    'M0,-54 C48,-54 48,-216 96,-216 L96,-108 C48,-108 48,54 0,54 Z')
  test.end()
})

tape('sankeyLink() reduces to straight line', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 1},
      {x: 10, y: 0, ri: 1}
    ],
    dy: 2
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A0 0 0 0 0 0,-1 ' +
                 'L10,-1 ' +
                 'A0 0 0 0 0 10,-1 ' +
                 'L10,1 ' +
                 'A0 0 0 0 0 10,1 ' +
                 'L0,1 ' +
                 'A0 0 0 0 0 0,1 ' +
                 'Z')
  test.end()
})

// XXX check this with r0, r1
tape('sankeyLink() specifying link radius', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 1},
      {x: 2, y: 10, ri: 1}
    ],
    dy: 2
  }

  // radius = 1, angle = 90
  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A2 2 1.570 0 1 2,0.999 ' +
                 'L2,9 ' +
                 'A0 0 1.570 0 0 2,9 ' +
                 'L2,11 ' +
                 'A2 2 1.570 0 1 0,9 ' +
                 'L0,1 ' +
                 'A0 0 1.570 0 0 0,1 ' +
                 'Z')
  test.end()
})

tape('sankeyLink() minimum thickness when dy small', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 1},
      {x: 2, y: 10, ri: 1}
    ],
    dy: 2
  }

  const path1 = sankeyLink()(link)
  link.dy = 0.01
  const path2 = sankeyLink()(link)

  compareSVGPath(test, path1, path2)
  test.end()
})

tape('sankeyLink() thickness goes to zero when dy = 0', test => {
  const link = {
    points: [
      {x: 0, y: 0, ro: 1},
      {x: 10, y: 0, ri: 1}
    ],
    dy: 0
  }

  compareSVGPath(test, sankeyLink()(link),
                 'M0,0 ' +
                 'A0 0 0 0 0 0,0 ' +
                 'L10,0 ' +
                 'A0 0 0 0 0 10,0 ' +
                 'L10,0 ' +
                 'A0 0 0 0 0 10,0 ' +
                 'L0,0 ' +
                 'A0 0 0 0 0 0,0 ' +
                 'Z')
  test.end()
})

// tape('sankeyLink() self-loops are drawn below with default radius 1.5x width', test => {
//   let link = sankeyLink(),
//       node = {},
//       segment = {
//         x0: 0,
//         x1: 0,
//         y0: 0,
//         y1: 0,
//         dy: 10,
//         source: node,
//         target: node,
//       };

//   // Arc: A rx ry theta large-arc-flag direction-flag x y
//   compareSVGPath(test, link(segment),
//                  'M0.1,-5 ' +
//                  'A12.5 12.5 6.283 1 1 -0.1,-5 ' +
//                  'L-0.1,5 ' +
//                  'A2.5 2.5 6.283 1 0 0.1,5 ' +
//                  'Z');

//   test.end();
// });

tape('sankeyLink() flow from forward to reverse node', test => {
  const link = {
    points: [
      {x: 0, y: 0, d: 'r'},
      {x: 0, y: 50, d: 'l'}
    ],
    dy: 10
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-5 ' +
                 'A15 15 1.570 0 1 15,10 ' +
                 'L15,40 ' +
                 'A15 15 1.570 0 1 0,55 ' +
                 'L0,45 ' +
                 'A5 5 1.570 0 0 5,40 ' +
                 'L5,10 ' +
                 'A5 5 1.570 0 0 0,5 ' +
                 'Z')

  // force radius
  link.points[0].ro = link.points[1].ri = 20
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-5 ' +
                 'A25 25 1.570 0 1 25,20 ' +
                 'L25,30 ' +
                 'A25 25 1.570 0 1 0,55 ' +
                 'L0,45 ' +
                 'A15 15 1.570 0 0 15,30 ' +
                 'L15,20 ' +
                 'A15 15 1.570 0 0 0,5 ' +
                 'Z')

  test.end()
})

tape('sankeyLink() flow from reverse to forward node', test => {
  const link = {
    points: [
      {x: 0, y: 0, d: 'l'},
      {x: 0, y: 50, d: 'r'}
    ],
    dy: 10
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-5 ' +
                 'A15 15 1.570 0 0 -15,10 ' +
                 'L-15,40 ' +
                 'A15 15 1.570 0 0 0,55 ' +
                 'L0,45 ' +
                 'A5 5 1.570 0 1 -5,40 ' +
                 'L-5,10 ' +
                 'A5 5 1.570 0 1 0,5 ' +
                 'Z')
  test.end()
})

tape('sankeyLink() flow from reverse to reverse node', test => {
  const link = {
    points: [
      {x: 20, y: 0, d: 'l'},
      {x: 0, y: 0, d: 'l'}
    ],
    dy: 10
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-5 ' +
                 'A0 0 0 0 0 0,-5 ' +
                 'L20,-5 ' +
                 'A0 0 0 0 0 20,-5 ' +
                 'L20,5 ' +
                 'A0 0 0 0 0 20,5 ' +
                 'L0,5 ' +
                 'A0 0 0 0 0 0,5 ' +
                 'Z')
  test.end()
})

// tape('sankeyLink() flow from forward to offstage node', test => {
//   let segment = {
//     x0: 0,
//     y0: 5,
//     x1: 10,
//     y1: 30,
//     dy: 10,
//     d0: 'r',
//     d1: 'd'
//   }

//   // Arc: A rx ry theta large-arc-flag direction-flag x y
//   compareSVGPath(test, sankeyLink()(segment),
//                  'M0,0 ' +
//                  'A15 15 1.570 0 1 15,15 ' +
//                  'L15,30 5,30 5,15 ' +
//                  'A5 5 1.570 0 0 0,10 ' +
//                  'Z')
//   test.end()
// })

tape('sankeyLink() with multiple segments', test => {
  const link = {
    points: [
      {x: 0, y: 0},
      {x: 10, y: 0},
      {x: 20, y: 0}
    ],
    dy: 2
  }

  // Arc: A rx ry theta large-arc-flag direction-flag x y
  compareSVGPath(test, sankeyLink()(link),
                 'M0,-1 ' +
                 'A0 0 0 0 0 0,-1 ' +
                 'L10,-1 ' +
                 'A0 0 0 0 0 10,-1 ' +
                 'L10,1 ' +
                 'A0 0 0 0 0 10,1 ' +
                 'L0,1 ' +
                 'A0 0 0 0 0 0,1 ' +
                 'Z' +
                 'M10,-1 ' +
                 'A0 0 0 0 0 10,-1 ' +
                 'L20,-1 ' +
                 'A0 0 0 0 0 20,-1 ' +
                 'L20,1 ' +
                 'A0 0 0 0 0 20,1 ' +
                 'L10,1 ' +
                 'A0 0 0 0 0 10,1 ' +
                 'Z')
  test.end()
})


tape('sankey() fits a thick backward flow within the layout width', test => {
  for (const width of [1860, 320]) {
    const graph = {
      nodes: [{ id: 'A' }, { id: 'B' }],
      links: [
        { source: 'A', target: 'B', value: 5 },
        { source: 'B', target: 'A', value: 5 }
      ]
    }

    sankey().size([width, 1080])(graph)

    const [a, b] = graph.nodes
    const coordinates = pathCoordinates(sankeyLink()(graph.links[1]))
    const xs = coordinates.map(([x]) => x)
    test.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= width, `return path fits width ${width}`)
    test.ok(Math.min(...xs) < a.x0 && Math.max(...xs) > b.x1, 'both turns extend past their nodes')
    test.ok(a.x1 < b.x0, 'columns remain separated')
  }
  test.end()
})

tape('sankey() keeps interior backward turns in the neighboring column gaps', test => {
  const graph = {
    nodes: ['A', 'B', 'C', 'D', 'E'].map(id => ({ id })),
    links: [
      { source: 'A', target: 'B', value: 10 },
      { source: 'B', target: 'C', value: 10 },
      { source: 'C', target: 'D', value: 10 },
      { source: 'D', target: 'E', value: 10 },
      { source: 'D', target: 'C', value: 100 }
    ]
  }

  sankey().size([320, 1080])(graph)

  const [, b, c, d, e] = graph.nodes
  const [right, , left] = sankeyLink()(graph.links[4]).split('Z').map(pathCoordinates)
  const leftmost = Math.min(...left.map(([x]) => x))
  const rightmost = Math.max(...right.map(([x]) => x))
  test.ok(leftmost > b.x1 && leftmost < c.x0, 'left turn extends into the gap between B and C')
  test.ok(rightmost > d.x1 && rightmost < e.x0, 'right turn extends into the gap between D and E')
  test.end()
})

tape('sankey() gives parallel backward flows a shared boundary at both turns', test => {
  for (const width of [1860, 320]) {
    const graph = {
      nodes: [{ id: 'A' }, { id: 'B' }],
      links: [
        { id: 'forward', source: 'A', target: 'B', value: 5 },
        { id: 'first', source: 'B', target: 'A', value: 2 },
        { id: 'second', source: 'B', target: 'A', value: 1 },
        { id: 'third', source: 'B', target: 'A', value: 3 }
      ]
    }

    sankey().size([width, 1080])(graph)

    const segments = graph.links.slice(1).map(link => sankeyLink()(link).split('Z').map(pathCoordinates))
    for (const [index, side] of [[0, 'right'], [2, 'left']]) {
      const bends = segments.map(link => link[index])
      const round = points => points.map(point => point.map(coordinate => Number(coordinate.toFixed(8))))
      for (let i = 0; i < bends.length - 1; i++) {
        const outer = bends[i]
        const inner = bends[i + 1]
        test.deepEqual(round(outer.slice(4).reverse()), round(inner.slice(0, 4)),
                       `ribbons ${i + 1} and ${i + 2} meet along the ${side} bend at width ${width}`)
        test.ok(outer[1][0] !== inner[1][0], 'the outer edges of adjacent ribbons are distinct')
      }
      test.ok(bends.flat().every(([x]) => x >= 0 && x <= width), `the ${side} bends fit at width ${width}`)
    }
  }
  test.end()
})

tape('sankey() nests returns that leave the same node for different targets', test => {
  for (const width of [700, 260]) {
    const graph = {
      nodes: ['A', 'B', 'C'].map(id => ({ id })),
      links: [
        { source: 'A', target: 'B', value: 10 },
        { source: 'B', target: 'C', value: 10 },
        { source: 'C', target: 'A', value: 1 },
        { source: 'C', target: 'B', value: 8 }
      ]
    }

    sankey().size([width, 300])(graph)

    // Both returns turn down at C. The one leaving the higher port goes round the other.
    const [outer, inner] = graph.links.slice(2)
      .map(link => pathCoordinates(sankeyLink()(link).split('Z')[0]))
      .sort((a, b) => a[0][1] - b[0][1])
    test.equal(inner[1][0], outer[5][0], `the inner return follows the outer one's inner edge at width ${width}`)
    test.ok(inner[5][0] > inner[0][0], `the inner return still bends past the node at width ${width}`)
  }
  test.end()
})

tape('sankey() routes a self-loop around its node', test => {
  const graph = {
    nodes: [{ id: 'A' }],
    links: [{ source: 'A', target: 'A', value: 5 }]
  }

  sankey().size([1860, 1080])(graph)

  const [node] = graph.nodes
  const coordinates = pathCoordinates(sankeyLink()(graph.links[0]))
  const xs = coordinates.map(([x]) => x)
  const ys = coordinates.map(([, y]) => y)
  test.ok(Math.min(...xs) < node.x0 && Math.max(...xs) > node.x1, 'loop extends past both ports')
  test.ok(Math.max(...ys) > node.y1, 'loop curves below the node')
  test.ok(coordinates.every(([x, y]) => x >= 0 && x <= 1860 && y >= 0 && y <= 1080), 'loop fits in the layout')
  test.end()
})

tape('sankey() fits a thick self-loop above the next node in its column', test => {
  const graph = {
    nodes: [{ id: 'A' }, { id: 'B' }],
    links: [
      { source: 'A', target: 'A', value: 9 },
      { source: 'B', target: 'B', value: 1 }
    ]
  }

  sankey().size([1860, 1080])(graph)

  const [a, b] = graph.nodes
  const bottom = Math.max(...pathCoordinates(sankeyLink()(graph.links[0])).map(([, y]) => y))
  test.equal(a.x0, b.x0, 'both nodes are in the same column')
  test.ok(bottom > a.y1, 'the loop still returns below its own node')
  test.ok(bottom < b.y0, 'the return stays above the following node and its loop')
  test.end()
})

tape('sankey() keeps thick self-loops clear of their neighboring columns', test => {
  const graph = {
    nodes: ['A', 'B', 'C', 'D'].map(id => ({ id })),
    links: [
      { source: 'A', target: 'B', value: 10 },
      { source: 'B', target: 'C', value: 10 },
      { source: 'C', target: 'D', value: 10 },
      ...['A', 'B', 'C', 'D'].map(id => ({ source: id, target: id, value: 100 }))
    ]
  }

  sankey().size([1860, 1080])(graph)

  const paths = graph.links.slice(3).map(link => pathCoordinates(sankeyLink()(link)))
  for (let i = 0; i < graph.nodes.length - 1; i++) {
    const left = graph.nodes[i]
    const right = graph.nodes[i + 1]
    const leftLoopRight = Math.max(...paths[i].map(([x]) => x))
    const rightLoopLeft = Math.min(...paths[i + 1].map(([x]) => x))
    test.ok(leftLoopRight > left.x1 && leftLoopRight <= rightLoopLeft && rightLoopLeft < right.x0,
            `loops extend into the ${left.id}–${right.id} gap without overlapping`)
  }
  test.end()
})

tape('sankey() gives parallel self-loops distinct return bands', test => {
  const graph = {
    nodes: [{ id: 'A' }],
    links: [
      { id: '1', source: 'A', target: 'A', value: 5 },
      { id: '2', source: 'A', target: 'A', value: 5 }
    ]
  }

  sankey().size([1860, 1080])(graph)

  const [outer, inner] = graph.links.map(link => pathCoordinates(sankeyLink()(link)))
  test.ok(outer[3][1] > inner[3][1], 'each loop has a different lower extent')
  test.deepEqual(outer[10], inner[3], 'parallel ribbons meet along a common boundary below the node')
  test.end()
})

tape('sankey() keeps a zero-only self-loop finite', test => {
  const graph = {
    nodes: [{ id: 'A' }],
    links: [{ source: 'A', target: 'A', value: 0 }]
  }

  sankey().size([320, 180])(graph)
  test.equal(sankeyLink()(graph.links[0]), '', 'a loop with no rendered thickness has no path')
  const path = sankeyLink().minWidth(() => 2.5)(graph.links[0])
  test.ok(path.startsWith('M') && !/NaN|Infinity/.test(path), 'zero-width loop has a valid path')
  test.end()
})

tape('sankey() keeps columns separated when outside labels exceed the available width', test => {
  const originalDocument = globalThis.document
  const originalWindow = globalThis.window
  const originalCanvas = measureTextWidth.canvas
  delete measureTextWidth.canvas
  globalThis.document = {
    getElementById: () => ({ value: 'outside' }),
    querySelector: () => ({}),
    createElement: () => ({
      getContext: () => ({ measureText: () => ({ width: 300 }) })
    })
  }
  globalThis.window = { getComputedStyle: () => ({ font: '20px sans-serif' }) }

  try {
    const graph = {
      nodes: [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
      links: [
        { source: 'A', target: 'B', value: 5 },
        { source: 'B', target: 'C', value: 5 },
        { source: 'C', target: 'B', value: 2 }
      ]
    }

    sankey().size([120, 180])(graph)
    const [a, b, c] = graph.nodes
    test.ok(a.x1 < b.x0 && b.x1 < c.x0, 'all ranks retain a visible gap')
    test.ok(a.x0 >= 0 && c.x1 <= 120, 'nodes stay inside the layout')
  } finally {
    globalThis.document = originalDocument
    globalThis.window = originalWindow
    measureTextWidth.canvas = originalCanvas
  }
  test.end()
})

function pathCoordinates (path) {
  return [...path.matchAll(/([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?),([+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/gi)]
    .map(([, x, y]) => [Number(x), Number(y)])
}
