import { max, sum } from 'd3-array'
import { measureTextWidth } from '../util.js'
import { loopReach } from '../linkPath.js'

export default function positionHorizontally (G, width, nodeWidth, nodeTitleWithPreAndSuffix) {
  const maxRank = max(G.nodes(), u => G.node(u).rank || 0) || 0

  let leftMargin = 0
  let rightMargin = 0
  if (globalThis.document?.getElementById('sankey-settings-node-text-placement')?.value === 'outside') {
    const sankeySvg = document.querySelector('.nodes text')
    const widthInRank = rank => max(G.nodes(), u => {
      const node = G.node(u)
      if (!node.data || node.rank !== rank) return undefined
      const title = nodeTitleWithPreAndSuffix ? nodeTitleWithPreAndSuffix(node) : node.data.id
      return measureTextWidth(title, sankeySvg)
    }) ?? 0

    leftMargin = 50 + widthInRank(0)
    rightMargin = maxRank === 0 ? 0 : widthInRank(maxRank)
  }

  // Reserve space for the widest turn on each outer column. In narrow
  // layouts, the path renderer compresses the turns to fit the available space.
  let leftTurn = 0
  let rightTurn = 0
  for (const u of G.nodes()) {
    const rank = G.node(u).rank || 0
    const loops = G.outEdges(u, u)
    if (!loops.length || (rank !== 0 && rank !== maxRank)) continue

    const reach = loopReach(sum(loops, edge => G.edge(edge).dy))
    if (rank === 0) leftTurn = Math.max(leftTurn, reach)
    if (rank === maxRank) rightTurn = Math.max(rightTurn, reach)
  }

  // Returns that turn at the same node share one bend. A forward node turns
  // back on its right side, and a backward chain turns forward on its left.
  // Link positions aren't known yet, so upward and downward turns count together.
  const bends = new Map()
  for (const e of G.edges()) {
    const source = G.node(e.v)
    const target = G.node(e.w)
    const rank = source.rank || 0
    if (rank !== (target.rank || 0) || !!source.backwards === !!target.backwards) continue

    const right = !source.backwards
    if (rank !== (right ? maxRank : 0)) continue
    const key = JSON.stringify(right ? ['out', e.v] : ['in', e.w])
    const bend = bends.get(key) ?? { right, thickness: 0 }
    bend.thickness += G.edge(e).dy
    bends.set(key, bend)
  }
  for (const { right, thickness } of bends.values()) {
    if (right) rightTurn = Math.max(rightTurn, loopReach(thickness))
    else leftTurn = Math.max(leftTurn, loopReach(thickness))
  }

  const available = Math.max(0, width - nodeWidth)
  // Keep room for links between columns even when labels are wider than the canvas.
  const labelBudget = available - Math.min(available / 2, maxRank * 16)
  const labelTotal = leftMargin + rightMargin
  const labelScale = labelTotal > labelBudget ? labelBudget / labelTotal : 1
  leftMargin *= labelScale
  rightMargin *= labelScale

  const turnTotal = leftTurn + rightTurn
  const turnSpace = Math.max(0, available - leftMargin - rightMargin) / 2
  const turnScale = turnTotal > turnSpace ? turnSpace / turnTotal : 1
  leftMargin += leftTurn * turnScale
  rightMargin += rightTurn * turnScale

  const dx = maxRank === 0 ? 0 : Math.max(0, available - leftMargin - rightMargin) / maxRank

  G.nodes().forEach(u => {
    const node = G.node(u)
    node.x0 = leftMargin + dx / 1.01 * (node.rank || 0)
    node.x1 = node.x0 + nodeWidth
  })
}
