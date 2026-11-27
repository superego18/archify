import { rectsOverlap, segmentRectClearance } from '../shared/geometry.mjs';

// Keep the compatibility profile's historical inline labels. Showcase labels
// must leave every transition stroke visible, including their own loop.
export function clearLifecycleLabels(meta, placement, { routes, states, contentRight }) {
  if (meta?.quality_profile !== 'showcase') return placement;
  const segments = [...routes.values()].flatMap(({ points }) => points.slice(1)
    .map((end, index) => ({ start: points[index], end })));
  const labels = placement.placedLabels;
  const clear = (rect, owner) => rect.x >= 8 && rect.x + rect.width <= contentRight + 48 && rect.y >= 4
    && [...states.values()].every((state) => !rectsOverlap(rect, state, 4))
    && [...labels].every(([other, bounds]) => other === owner || !rectsOverlap(rect, bounds, 4))
    && segments.every((segment) => (segmentRectClearance(segment, rect) ?? 0) >= 4);
  for (const [transition, rect] of labels) {
    if (clear(rect, transition)) continue;
    const route = routes.get(transition);
    // Native placement still owns crowded/invalid layouts and its repair
    // rounds. Only lift an inline label off its line; do not replan routes.
    // Three-to-five parallel lower-neighbour lanes deliberately use inline
    // labels. Preserve that existing compact-layout contract.
    if (route.labelMode !== 'on' || route.points.length === 2) continue;
    const shifts = [-(rect.height / 2 + 6), rect.height / 2 + 6];
    const candidates = shifts.map((dy) => ({ ...rect, y: rect.y + dy, cy: rect.cy + dy }));
    const left = Math.min(...route.points.map(([x]) => x)) - 6 - rect.width;
    const right = Math.max(...route.points.map(([x]) => x)) + 6;
    candidates.push(...[left, right].map((x) => ({ ...rect, x, cx: x + rect.width / 2 })));
    const chosen = candidates.find((candidate) => clear(candidate, transition));
    if (chosen) labels.set(transition, chosen);
    else if (!placement.unplacedLabels.includes(transition)) placement.unplacedLabels.push(transition);
  }
  return placement;
}

// Serialized into the existing graphics measurement, after fonts and Viewer
// layout settle. DOM boxes and path samples share SVG user coordinates, so
// translated labels, nonzero viewBox origins, and rounded loops are measured.
export function measureLifecycleLabelOcclusion(svg, { visible, box, edgeOwner, text }) {
  if (!svg.hasAttribute('data-lifecycle-layout') || svg.getAttribute('data-quality-profile') !== 'showcase') return [];
  const inverse = svg.getScreenCTM().inverse();
  const routes = [...svg.querySelectorAll('path[data-edge-from][data-edge-to]')]
    .filter(visible).map((element) => {
      const bounds = box(element);
      const matrix = inverse.multiply(element.getScreenCTM());
      const length = element.getTotalLength();
      const count = Math.min(20000, Math.max(1, Math.ceil(length)));
      const points = [];
      for (let index = 0; index <= count; index += 1) {
        const point = element.getPointAtLength(length * index / count);
        const projected = new DOMPoint(point.x, point.y).matrixTransform(matrix);
        points.push([projected.x, projected.y]);
      }
      const authoredPoints = (element.getAttribute('data-composition-points') || '').split(';');
      const stroke = parseFloat(getComputedStyle(element).strokeWidth) || 0;
      return { owner: edgeOwner(element), key: element.getAttribute('data-edge-key'), bounds, points,
        radius: stroke * Math.hypot(matrix.a, matrix.b) / 2, straight: authoredPoints.length === 2 };
    });
  const pairKey = (owner) => [owner.from, owner.to].sort().join('\u0000');
  const parallelCounts = new Map();
  for (const route of routes) {
    if (route.straight) parallelCounts.set(pairKey(route.owner), (parallelCounts.get(pairKey(route.owner)) || 0) + 1);
  }
  function crosses(a, b, rect) {
    let low = 0, high = 1;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const p = [-dx, dx, -dy, dy];
    const q = [a[0] - rect.x, rect.x + rect.w - a[0], a[1] - rect.y, rect.y + rect.h - a[1]];
    for (let index = 0; index < 4; index += 1) {
      if (Math.abs(p[index]) < 1e-9) { if (q[index] < 0) return false; }
      else if (p[index] < 0) low = Math.max(low, q[index] / p[index]);
      else high = Math.min(high, q[index] / p[index]);
      if (low > high) return false;
    }
    return true;
  }
  const issues = [];
  for (const group of svg.querySelectorAll('g[data-edge-from][data-edge-to]')) {
    const elements = [...group.querySelectorAll(':scope > text, :scope > rect.c-mask')];
    for (const route of routes) {
      // Dense neighbour lanes have an established, intentional inline-label
      // contract. That exception covers only a label's own straight route;
      // self-loops, skip arcs and labels covering another route still fail.
      const owner = edgeOwner(group);
      if (route.straight && route.owner.from !== route.owner.to && parallelCounts.get(pairKey(route.owner)) >= 3
        && group.getAttribute('data-edge-key') === route.key
        && owner.id === route.owner.id && owner.from === route.owner.from && owner.to === route.owner.to) continue;
      const hits = elements.filter((element) => {
        const bounds = box(element);
        if (!bounds || !route.bounds || !visible(element)) return false;
        const rect = { x: bounds.x - route.radius, y: bounds.y - route.radius,
          w: bounds.w + route.radius * 2, h: bounds.h + route.radius * 2 };
        const style = getComputedStyle(element);
        if (style.fill === 'none' || Number(style.fillOpacity) === 0) return false;
        if (rect.x > route.bounds.x + route.bounds.w || rect.x + rect.w < route.bounds.x
          || rect.y > route.bounds.y + route.bounds.h || rect.y + rect.h < route.bounds.y) return false;
        return route.points.slice(1).some((end, index) => crosses(route.points[index], end, rect));
      });
      if (hits.length) issues.push({
        check: 'routeLabel', defect: true, subject: edgeOwner(group), text: text(group),
        obstacle: route.owner, elements: hits.map((element) => element.tagName.toLowerCase()),
        boxes: hits.map((element) => box(element)),
      });
    }
  }
  return issues;
}
