import type {NodePositionOverrides} from '@/lib/sankey/layout';
import {isRecord} from '@/lib/utils';

/** Keeps the well-formed `{name: {x, y}}` entries of untrusted data (storage, share links). */
export function sanitizePositions(raw: unknown): NodePositionOverrides {
  if (!isRecord(raw)) return {};
  // fromEntries makes a node named `__proto__` an own key, an assignment would set the prototype
  return Object.fromEntries(
    Object.entries(raw).flatMap(([name, position]) => {
      if (!isRecord(position)) return [];
      const {x, y} = position;
      return typeof x === 'number' &&
        typeof y === 'number' &&
        Number.isFinite(x) &&
        Number.isFinite(y)
        ? [[name, {x, y}]]
        : [];
    }),
  );
}
