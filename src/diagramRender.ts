/**
 * Renders a diagram through VoltPlan's `/api/diagram/generate`.
 *
 * Asks for `?format=json`, which answers in one render the PNG for the model and
 * text-only hosts, a light SVG for the MCP App viewer (icons referenced from
 * VoltPlan instead of inlined) and the warnings about the system: only this mode
 * has them. A VoltPlan that predates the JSON mode ignores the parameter and
 * answers the PNG or SVG alone; the viewer then shows that PNG.
 */

import type { DiagramRequest } from './diagramInput.js';
import { stripEmbeddedImages } from './diagramInput.js';
import { VOLTPLAN_API_URL } from './catalog.js';

export interface RenderedDiagram {
  /** Base64 PNG for the model and hosts without MCP Apps. */
  png?: string;
  /** SVG for the viewer, icons referenced by URL. */
  viewerSvg?: string;
  /** SVG markup without icons, returned as text when the caller asked for SVG. */
  svgText?: string;
  /** What is dangerous or open in this system, in English sentences. */
  warnings?: string[];
}

export async function fetchDiagram(
  request: DiagramRequest,
  format: 'png' | 'svg',
  fetchImpl: typeof fetch = fetch
): Promise<{ result: RenderedDiagram } | { error: string }> {
  const url = `${VOLTPLAN_API_URL}/api/diagram/generate?format=json`;
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: format === 'png' ? 'image/png' : 'image/svg+xml' },
      body: JSON.stringify(request),
    });
  } catch (err) {
    return { error: `Diagram generation failed: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!response.ok) {
    return { error: `Diagram generation failed (${response.status}): ${await response.text()}` };
  }

  const type = response.headers.get('content-type') ?? '';
  if (type.includes('application/json')) {
    const body = (await response.json()) as { svg?: unknown; png?: unknown; warnings?: unknown };
    const svg = typeof body.svg === 'string' && body.svg ? body.svg : undefined;
    const warnings = Array.isArray(body.warnings) ? body.warnings.filter((w): w is string => typeof w === 'string') : [];
    return {
      result: {
        ...(format === 'svg'
          ? svg ? { svgText: stripEmbeddedImages(svg) } : {}
          : {
              ...(typeof body.png === 'string' && body.png ? { png: body.png } : {}),
              ...(svg ? { viewerSvg: svg } : {}),
            }),
        ...(warnings.length > 0 ? { warnings } : {}),
      },
    };
  }
  if (type.includes('image/png')) {
    return { result: { png: Buffer.from(await response.arrayBuffer()).toString('base64') } };
  }
  // Without the JSON mode: SVG requested, or VoltPlan could not rasterize and fell back to SVG.
  return { result: { svgText: stripEmbeddedImages(await response.text()) } };
}
