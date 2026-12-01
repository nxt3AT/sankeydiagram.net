/**
 */

import { group, sum } from 'd3-array'
import assignRanks from './assignRanks/index.js'
import defaultSortNodes from './sortNodes/index.js'
import { addDummyNodes, removeDummyNodes } from './sortNodes/dummy-nodes.js'
import nestGraph from './sankeyLayout/nest-graph.js'
import positionHorizontally from './sankeyLayout/horizontal.js'
import positionVertically from './sankeyLayout/verticalJustified.js'
import prepareNodePorts from './sankeyLayout/prepare-subdivisions.js'
import orderLinks from './sankeyLayout/link-ordering.js'
import layoutLinks from './sankeyLayout/layout-links.js'
import { buildGraph } from './util.js'

function defaultNodes (graph) {
  return graph.nodes
}

function defaultLinks (graph) {
  return graph.links
}

function defaultNodeId (d) {
  return d.id
}

function defaultNodeBackwards (d) {
  return d.direction && d.direction.toLowerCase() === 'l'
}

function defaultSourceId (d) {
  // return typeof d.source === 'object' ? d.source.id : d.source
  return {
    id: typeof d.source === 'object' ? d.source.id : d.source,
    port: typeof d.sourcePort === 'object' ? d.sourcePort.id : d.sourcePort
  }
}

function defaultTargetId (d) {
  // return typeof d.target === 'object' ? d.target.id : d.target
  return {
    id: typeof d.target === 'object' ? d.target.id : d.target,
    port: typeof d.targetPort === 'object' ? d.targetPort.id : d.targetPort
  }
}

function defaultLinkType (d) {
  return d.type
}

function defaultSortPorts (a, b) {
  // XXX weighted sum
  return a.id.localeCompare(b.id)
}

// function defaultNodeSubdivisions

/**
 *
 * @param [settings]
 * @param {(({data}) => string)} settings.nodeTitleWithPreAndSuffix
 * @returns {{nodes, links}}
 */
export default function sankeyLayout (settings) {
  var nodes = defaultNodes
  var links = defaultLinks
  var nodeId = defaultNodeId
  var nodeBackwards = defaultNodeBackwards
  var sourceId = defaultSourceId
  var targetId = defaultTargetId
  var linkType = defaultLinkType
  var ordering = null
  var rankSets = []
  var maxIterations = 25 // XXX setter/getter
  var nodePosition = null
  var sortPorts = defaultSortPorts
  var sortNodes = defaultSortNodes

  // extent
  var x0 = 0
  var y0 = 0
  var x1 = 1
  var y1 = 1

  // node width
  var dx = 1

  var scale = null
  var linkValue = function (e) { return e.value }
  var whitespace = 0.5
  var verticalLayout = positionVertically()

  function sankey () {
    var graph = {nodes: nodes.apply(null, arguments), links: links.apply(null, arguments)}
    var G = buildGraph(graph, nodeId, nodeBackwards, sourceId, targetId, linkType, linkValue)

    setNodeValues(G, linkValue)

    if (nodePosition) {
      // hard-coded node positions

      G.nodes().forEach(u => {
        const node = G.node(u)
        const pos = nodePosition(node.data)
        node.x0 = pos[0]
        node.x1 = pos[0] + dx
        node.y = pos[1]
      })
      setWidths(G, scale)
    } else {
      // calculate node positions

      if (ordering !== null) {
        applyOrdering(G, ordering)
      } else {
        assignRanks(G, rankSets)
        sortNodes(G, maxIterations)
      }

      addDummyNodes(G)
      setNodeValues(G, linkValue)
      if (ordering === null) {
        // XXX sort nodes?
        sortNodes(G, maxIterations)
      }

      const nested = nestGraph(G.nodes().map(u => G.node(u)))
      maybeScaleToFit(G, nested)
      setWidths(G, scale)

      // position nodes
      verticalLayout(nested, y1 - y0, whitespace)
      positionHorizontally(G, x1 - x0, dx, settings?.nodeTitleWithPreAndSuffix)

      // adjust origin
      G.nodes().forEach(u => {
        const node = G.node(u)
        node.x0 += x0
        node.x1 += x0
        node.y += y0
      })
    }

    // sort & position links
    prepareNodePorts(G, sortPorts)
    orderLinks(G)
    layoutLinks(G)

    const columnBounds = nodePosition ? undefined : getColumnBounds(G, x0, x1)
    if (columnBounds) {
      G.edges().forEach(e => {
        const edge = G.edge(e)
        if (edge.d0 !== edge.d1) {
          const bounds = columnBounds.get(G.node(e.v).rank ?? 0)
          edge.turnLimit = edge.d0 === 'r' ? bounds.right : bounds.left
        }
      })
    }

    removeDummyNodes(G)
    addLinkEndpoints(G, columnBounds, y1)

    copyResultsToGraph(G, graph)

    return graph
  }

  sankey.update = function (graph, doOrderLinks) {
    var G = buildGraph(graph, nodeId, nodeBackwards, sourceId, targetId, linkType, linkValue)
    setNodeValues(G, linkValue)
    const nested = nestGraph(G.nodes().map(u => G.node(u)))
    maybeScaleToFit(G, nested)
    setWidths(G, scale)

    prepareNodePorts(G, sortPorts)
    orderLinks(G)
    layoutLinks(G)

    // removeDummyNodes(G)
    addLinkEndpoints(G)

    copyResultsToGraph(G, graph)

    return graph
  }
  //   if (scale === null) sankey.scaleToFit(graph)
  //   // set node and edge sizes
  //   setNodeValues(graph, linkValue, scale)
  //   if (doOrderLinks) {
  //     orderLinks(graph)
  //   }
  //   layoutLinks(graph)
  //   return graph
  // }

  sankey.nodes = function (x) {
    if (arguments.length) {
      nodes = required(x)
      return sankey
    }
    return nodes
  }

  sankey.links = function (x) {
    if (arguments.length) {
      links = required(x)
      return sankey
    }
    return links
  }

  sankey.nodeId = function (x) {
    if (arguments.length) {
      nodeId = required(x)
      return sankey
    }
    return nodeId
  }

  sankey.nodeBackwards = function (x) {
    if (arguments.length) {
      nodeBackwards = required(x)
      return sankey
    }
    return nodeBackwards
  }

  sankey.sourceId = function (x) {
    if (arguments.length) {
      sourceId = required(x)
      return sankey
    }
    return sourceId
  }

  sankey.targetId = function (x) {
    if (arguments.length) {
      targetId = required(x)
      return sankey
    }
    return targetId
  }

  sankey.linkType = function (x) {
    if (arguments.length) {
      linkType = required(x)
      return sankey
    }
    return linkType
  }

  sankey.sortPorts = function (x) {
    if (arguments.length) {
      sortPorts = required(x)
      return sankey
    }
    return sortPorts
  }

  sankey.sortNodes = function (x) {
    if(arguments.length) {
      if(x == null) {
        sortNodes = defaultSortNodes;
      } else {
        sortNodes = required(x);
      }
      return sankey;
    }
    return sortNodes;
  }

  // sankey.scaleToFit = function (graph) {
  function maybeScaleToFit (G, nested) {
    if (scale !== null) return
    const maxValue = sum(nested.bandValues)
    if (maxValue <= 0) {
      scale = 1
    } else {
      scale = (y1 - y0) / maxValue
      if (whitespace !== 1) scale *= (1 - whitespace)
    }
  }

  sankey.ordering = function (x) {
    if (!arguments.length) return ordering
    ordering = x
    return sankey
  }

  sankey.rankSets = function (x) {
    if (!arguments.length) return rankSets
    rankSets = x
    return sankey
  }

  sankey.nodeWidth = function (x) {
    if (!arguments.length) return dx
    dx = x
    return sankey
  }

  sankey.nodePosition = function (x) {
    if (!arguments.length) return nodePosition
    nodePosition = x
    return sankey
  }

  sankey.size = function (x) {
    if (!arguments.length) return [x1 - x0, y1 - y0]
    x0 = y0 = 0
    x1 = +x[0]
    y1 = +x[1]
    return sankey
  }

  sankey.extent = function (x) {
    if (!arguments.length) return [[x0, y0], [x1, y1]]
    x0 = +x[0][0]
    y0 = +x[0][1]
    x1 = +x[1][0]
    y1 = +x[1][1]
    return sankey
  }

  sankey.whitespace = function (x) {
    if (!arguments.length) return whitespace
    whitespace = x
    return sankey
  }

  sankey.scale = function (x) {
    if (!arguments.length) return scale
    scale = x
    return sankey
  }

  sankey.linkValue = function (x) {
    if (!arguments.length) return linkValue
    linkValue = x
    return sankey
  }

  sankey.verticalLayout = function (x) {
    if (!arguments.length) return verticalLayout
    verticalLayout = required(x)
    return sankey
  }

  function applyOrdering (G, ordering) {
    ordering.forEach((x, i) => {
      x.forEach((u, j) => {
        if (u.forEach) {
          u.forEach((v, k) => {
            const d = G.node(v)
            if (d) {
              d.rank = i
              d.band = j
              d.depth = k
            }
          })
        } else {
          const d = G.node(u)
          if (d) {
            d.rank = i
            // d.band = 0
            d.depth = j
          }
        }
      })
    })
  }

  return sankey
}

function setNodeValues (G, linkValue) {
  G.nodes().forEach(u => {
    const d = G.node(u)
    let incoming = sum(G.inEdges(u), e => G.edge(e).value)
    let outgoing = sum(G.outEdges(u), e => G.edge(e).value)
    incoming += sum(d.fromElsewhere || [], link => linkValue(link))
    outgoing += sum(d.toElsewhere || [], link => linkValue(link))
    d.value = Math.max(incoming, outgoing)
  })
}

function setWidths (G, scale) {
  G.edges().forEach(e => {
    const edge = G.edge(e)
    edge.dy = edge.value * scale
  })
  G.nodes().forEach(u => {
    const node = G.node(u)
    node.dy = node.value * scale

    // Initialise from/to elsewhere lists
    node.fromElsewhere = (node.fromElsewhere || [])
    node.toElsewhere = (node.toElsewhere || [])
    node.fromElsewhere.forEach(link => {
      link.dy = link.value * scale
      link.source = { id: '__from_elsewhere_' + u }
      link.target = node.data
    })
    node.toElsewhere.forEach(link => {
      link.dy = link.value * scale
      link.source = node.data
      link.target = { id: '__to_elsewhere_' + u }
    })
  })
}

function required (f) {
  if (typeof f !== 'function') throw new Error()
  return f
}

function getColumnBounds (G, left, right) {
  const columns = group(G.nodes().map(u => G.node(u)), node => node.rank ?? 0)
  const ranks = [...columns.keys()].sort((a, b) => a - b)
  const bounds = new Map()
  for (const [i, rank] of ranks.entries()) {
    const [node] = columns.get(rank)
    const next = columns.get(ranks[i + 1])?.[0]
    // Adjacent columns share the gap. Outer columns can use the canvas margin.
    const limit = next ? (node.x1 + next.x0) / 2 : right
    bounds.set(rank, { left, right: limit })
    left = limit
  }
  return bounds
}

function addLinkEndpoints (G, columnBounds, bottom) {
  G.edges().forEach(e => {
    const edge = G.edge(e)
    const start = {x: edge.x0, y: edge.y0, ro: edge.r0, d: edge.d0}
    if (edge.turnLimit !== undefined) start.turnLimit = edge.turnLimit
    edge.points.unshift(start)
    edge.points.push({x: edge.x1, y: edge.y1, ri: edge.r1, d: edge.d1})
  })

  if (columnBounds) setReturnBendOffsets(G)

  const loopBottoms = columnBounds && selfLoopBottoms(G, bottom)
  G.nodes().forEach(u => {
    const node = G.node(u)
    const loops = G.outEdges(u, u).map(e => G.edge(e))
    if (loops.length) {
      const bounds = columnBounds?.get(node.rank ?? 0)
      // The topmost ports take the outermost return path.
      loops.sort((a, b) => a.y0 - b.y0)
      const thickness = sum(loops, loop => loop.dy)
      const weight = loop => Math.max(1, loop.dy)
      const totalWeight = sum(loops, weight)
      let outer = 1
      for (const loop of loops) {
        const inner = outer - weight(loop) / totalWeight / 2
        Object.assign(loop.points[0], {
          loopBase: node.y + node.dy,
          loopLeft: bounds?.left,
          loopRight: bounds?.right,
          loopBottom: loopBottoms?.get(u),
          loopThickness: thickness,
          loopOuter: outer,
          loopInner: inner
        })
        outer = inner
      }
    }
    node.fromElsewhere.forEach(link => {
      link.points = [{x: link.x1, y: link.y1, ri: link.r1, d: link.d1, style: 'down-right'}]
    })
    node.toElsewhere.forEach(link => {
      link.points = [{x: link.x0, y: link.y0, ri: link.r0, d: link.d0, style: 'right-down'}]
    })
  })
}

function selfLoopBottoms (G, bottom) {
  if (!G.edges().some(e => e.v === e.w)) return undefined

  const result = new Map()
  const columns = group(G.nodes(), u => G.node(u).rank || 0)
  for (const column of columns.values()) {
    column.sort((a, b) => G.node(b).y - G.node(a).y)
    let limit = bottom
    for (const u of column) {
      const node = G.node(u)
      result.set(u, limit)
      if (node.dy > 0) limit = Math.min(limit, node.y)
    }
  }
  return result
}

// Returns that turn at the same node in the same direction nest inside each
// other, whether or not they share a target. They share one bend, and each
// gets its own lane in it.
function setReturnBendOffsets (G) {
  const bends = new Map()
  G.edges().forEach(e => {
    const link = G.edge(e)
    const last = link.points.length - 1
    for (let i = 0; i < last; i++) {
      const point = link.points[i]
      if (point.turnLimit === undefined) continue
      // A return turns at its source on the way out and at its target on the way back.
      const node = i === 0 ? ['out', e.v] : i + 1 === last ? ['in', e.w] : undefined
      if (!node) continue
      const direction = link.points[i + 1].y >= point.y ? 1 : -1
      const key = JSON.stringify([...node, direction])
      if (!bends.has(key)) bends.set(key, [])
      bends.get(key).push({ point, direction, dy: link.dy })
    }
  })

  for (const turns of bends.values()) {
    const thickness = sum(turns, turn => turn.dy)
    if (turns.length < 2 || thickness <= 0) continue
    // The turn that starts furthest back along its direction takes the outer lane.
    turns.sort((a, b) => a.direction * (a.point.y - b.point.y))
    let offset = 0
    for (const turn of turns) {
      turn.point.turnThickness = thickness
      turn.point.turnOffset = offset
      offset += turn.dy
    }
  }
}

function copyResultsToGraph (G, graph) {
  G.nodes().forEach(u => {
    const node = G.node(u)

    // Build lists of edge data objects
    node.data.incoming = []
    node.data.outgoing = []
    node.data.ports = node.ports
    node.data.ports.forEach(port => {
      port.incoming = []
      port.outgoing = []
    })

    node.data.dy = node.dy
    node.data.x0 = node.x0
    node.data.x1 = node.x1
    node.data.y0 = node.y
    node.data.y1 = node.y + node.dy
    node.data.rank = node.rank
    node.data.band = node.band
    node.data.depth = node.depth
    node.data.value = node.value
    node.data.spaceAbove = node.spaceAbove
    node.data.spaceBelow = node.spaceBelow
  })

  G.edges().forEach(e => {
    const edge = G.edge(e)
    edge.data.source = G.node(e.v).data
    edge.data.target = G.node(e.w).data
    edge.data.sourcePort = edge.sourcePort
    edge.data.targetPort = edge.targetPort
    // console.log(edge)
    edge.data.source.outgoing.push(edge.data)
    edge.data.target.incoming.push(edge.data)
    if (edge.data.sourcePort) edge.data.sourcePort.outgoing.push(edge.data)
    if (edge.data.targetPort) edge.data.targetPort.incoming.push(edge.data)
    edge.data.value = edge.value
    edge.data.type = edge.type
    edge.data.dy = edge.dy
    edge.data.points = edge.points || []
    // edge.data.id = `${e.v}-${e.w}-${e.name}`
  })
}
