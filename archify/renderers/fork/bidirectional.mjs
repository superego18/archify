// Fork extension (superego18/archify dev_chanju): bidirectional connections.
// Kept out of upstream renderers so upstream merges touch only the call sites.
import { asArray } from '../shared/geometry.mjs';

const START_SUFFIX = '-start';

// Start markers mirror the shared arrowheads with orient="auto-start-reverse",
// so the head at the source points back toward it. Emitted only when needed so
// diagrams without bidirectional connections keep their exact bytes.
export function bidirectionalMarkerDefinitions(connections) {
  if (!asArray(connections).some((conn) => conn?.bidirectional === true)) return '';
  return ['default', 'emphasis', 'security', 'dashed'].map((tone) => {
    const id = tone === 'default' ? 'arrowhead' : `arrowhead-${tone}`;
    return `
          <marker id="${id}${START_SUFFIX}" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto-start-reverse">
            <polygon points="0 0, 10 3.5, 0 7" class="m-${tone}" />
          </marker>`;
  }).join('');
}

export function bidirectionalEdgeAttrs(conn, marker) {
  return conn?.bidirectional === true ? ` marker-start="url(#${marker}${START_SUFFIX})" data-edge-bidirectional="true"` : '';
}

// Mirror the exact marker selected by upstream, including bounded widths and
// change-review tones. Dynamic ids must not reference the old fixed markers.
export function bidirectionalMarkerFor(conn, marker, definitions, { scale, tone, bounded = false }) {
  if (conn?.bidirectional !== true) return;
  const id = `${marker}${START_SUFFIX}`;
  if (definitions.some(definition => definition.includes(`id="${id}"`))) return;
  // Shared upstream markers inherit each edge's stroke width. Only the
  // edge-specific bounded marker bakes its measured scale into SVG units.
  const units = bounded ? 'userSpaceOnUse' : 'strokeWidth';
  const markerScale = bounded ? scale : 1;
  definitions.push(`
          <marker id="${id}" markerUnits="${units}" viewBox="0 0 10 7" markerWidth="${10 * markerScale}" markerHeight="${7 * markerScale}" refX="9" refY="3.5" orient="auto-start-reverse">
            <polygon points="0 0, 10 3.5, 0 7" class="m-${tone}" />
          </marker>`);
}
