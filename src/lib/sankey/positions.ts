import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {isRecord} from '@/lib/utils';

/** Keeps the well-formed `{name: {x, y}}` entries of untrusted data (storage, share links). */
export function sanitizePositions(raw: unknown): NodePositionOverrides {
  const positions: NodePositionOverrides = {};
  if (!isRecord(raw)) return positions;
  for (const [name, position] of Object.entries(raw)) {
    if (!isRecord(position)) continue;
    const {x, y} = position;
    if (
      typeof x === 'number' &&
      typeof y === 'number' &&
      Number.isFinite(x) &&
      Number.isFinite(y)
    ) {
      positions[name] = {x, y};
    }
  }
  return positions;
}
