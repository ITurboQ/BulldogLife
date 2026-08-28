/* eslint-disable no-bitwise */
/**
 * A small TrueType renderer.
 *
 * The store banner needs the app's own type on it, and the app's type is Poppins, already sitting
 * in `assets/fonts` as `.ttf`. The alternatives were both worse: hand-drawing a stroke alphabet
 * (which would not be Poppins, and would look like it), or adding a canvas/headless-browser
 * dependency to render six words.
 *
 * So this parses the font directly — `cmap` to find a glyph, `loca`/`glyf` to read its outline,
 * `hmtx` for advance widths — flattens the quadratic curves, and fills the result with a scanline
 * rasteriser. It handles what a Latin banner needs: simple glyphs, composite glyphs, and kerning by
 * advance width. It is not a text engine; there is no shaping, no ligatures and no bidi, because
 * the banner is five words of English.
 */

const fs = require('fs');

/* ------------------------------------------------------------------ *
 * Table parsing
 * ------------------------------------------------------------------ */

function readFont(file) {
  const data = fs.readFileSync(file);

  const numTables = data.readUInt16BE(4);
  const tables = {};
  for (let i = 0; i < numTables; i += 1) {
    const offset = 12 + i * 16;
    const tag = data.toString('ascii', offset, offset + 4);
    tables[tag] = { offset: data.readUInt32BE(offset + 8), length: data.readUInt32BE(offset + 12) };
  }

  for (const required of ['head', 'maxp', 'cmap', 'loca', 'glyf', 'hhea', 'hmtx']) {
    if (!tables[required]) throw new Error(`${file}: missing ${required} table`);
  }

  const head = tables.head.offset;
  const unitsPerEm = data.readUInt16BE(head + 18);
  // 0 = short loca (offsets are halved), 1 = long.
  const indexToLocFormat = data.readInt16BE(head + 50);

  const numGlyphs = data.readUInt16BE(tables.maxp.offset + 4);
  const numberOfHMetrics = data.readUInt16BE(tables.hhea.offset + 34);

  return {
    data,
    tables,
    unitsPerEm,
    indexToLocFormat,
    numGlyphs,
    numberOfHMetrics,
    cmap: readCmap(data, tables.cmap.offset),
    ascender: data.readInt16BE(tables.hhea.offset + 4),
    descender: data.readInt16BE(tables.hhea.offset + 6),
  };
}

/**
 * The character-to-glyph map.
 *
 * Only format 4 is read — the segmented BMP mapping every Latin font ships. A font that offered
 * nothing but format 12 would fail loudly here rather than silently rendering blanks.
 */
function readCmap(data, offset) {
  const numSubtables = data.readUInt16BE(offset + 2);
  let best = null;

  for (let i = 0; i < numSubtables; i += 1) {
    const record = offset + 4 + i * 8;
    const platformId = data.readUInt16BE(record);
    const encodingId = data.readUInt16BE(record + 2);
    const subtable = offset + data.readUInt32BE(record + 4);
    const format = data.readUInt16BE(subtable);

    // Windows/Unicode BMP is the one every font has and the one this needs.
    if (format === 4 && (platformId === 3 || platformId === 0)) {
      if (!best || (platformId === 3 && encodingId === 1)) best = subtable;
    }
  }

  if (best === null) throw new Error('no format 4 cmap subtable');

  const segCountX2 = data.readUInt16BE(best + 6);
  const segCount = segCountX2 / 2;

  const endCodes = best + 14;
  const startCodes = endCodes + segCountX2 + 2;
  const idDeltas = startCodes + segCountX2;
  const idRangeOffsets = idDeltas + segCountX2;

  return (codePoint) => {
    for (let segment = 0; segment < segCount; segment += 1) {
      const end = data.readUInt16BE(endCodes + segment * 2);
      if (codePoint > end) continue;

      const start = data.readUInt16BE(startCodes + segment * 2);
      if (codePoint < start) return 0;

      const delta = data.readInt16BE(idDeltas + segment * 2);
      const rangeOffset = data.readUInt16BE(idRangeOffsets + segment * 2);

      if (rangeOffset === 0) return (codePoint + delta) & 0xffff;

      const glyphAddress = idRangeOffsets + segment * 2 + rangeOffset + (codePoint - start) * 2;
      const glyphIndex = data.readUInt16BE(glyphAddress);
      return glyphIndex === 0 ? 0 : (glyphIndex + delta) & 0xffff;
    }
    return 0;
  };
}

function glyphRange(font, index) {
  const { data, tables, indexToLocFormat } = font;
  const loca = tables.loca.offset;

  const start =
    indexToLocFormat === 0 ? data.readUInt16BE(loca + index * 2) * 2 : data.readUInt32BE(loca + index * 4);
  const end =
    indexToLocFormat === 0
      ? data.readUInt16BE(loca + (index + 1) * 2) * 2
      : data.readUInt32BE(loca + (index + 1) * 4);

  return { start: tables.glyf.offset + start, end: tables.glyf.offset + end, empty: start === end };
}

function advanceWidth(font, index) {
  const { data, tables, numberOfHMetrics } = font;
  const capped = Math.min(index, numberOfHMetrics - 1);
  return data.readUInt16BE(tables.hmtx.offset + capped * 4);
}

/**
 * Reads one glyph's contours in font units.
 *
 * Returns a list of contours, each a list of `{x, y, onCurve}` points. TrueType stores quadratic
 * B-splines where consecutive off-curve points imply a midpoint on the curve; that implication is
 * resolved during flattening rather than here.
 */
function readGlyph(font, index, depth = 0) {
  const { data } = font;
  const range = glyphRange(font, index);
  if (range.empty) return [];

  const numberOfContours = data.readInt16BE(range.start);

  // A composite glyph is a list of references to other glyphs with a transform each. Latin capitals
  // are simple, but punctuation and accented forms are not, so it is handled rather than skipped.
  if (numberOfContours < 0) {
    if (depth > 4) return [];
    return readComposite(font, range, depth);
  }

  let cursor = range.start + 10;

  const endPoints = [];
  for (let i = 0; i < numberOfContours; i += 1) {
    endPoints.push(data.readUInt16BE(cursor));
    cursor += 2;
  }

  const pointCount = numberOfContours === 0 ? 0 : endPoints[endPoints.length - 1] + 1;

  const instructionLength = data.readUInt16BE(cursor);
  cursor += 2 + instructionLength;

  const flags = [];
  while (flags.length < pointCount) {
    const flag = data.readUInt8(cursor);
    cursor += 1;
    flags.push(flag);
    // Bit 3: the next byte says how many more times to repeat this flag.
    if (flag & 8) {
      let repeat = data.readUInt8(cursor);
      cursor += 1;
      while (repeat > 0 && flags.length < pointCount) {
        flags.push(flag);
        repeat -= 1;
      }
    }
  }

  const xs = [];
  let x = 0;
  for (const flag of flags) {
    if (flag & 2) {
      const delta = data.readUInt8(cursor);
      cursor += 1;
      x += flag & 16 ? delta : -delta;
    } else if (!(flag & 16)) {
      x += data.readInt16BE(cursor);
      cursor += 2;
    }
    xs.push(x);
  }

  const ys = [];
  let y = 0;
  for (const flag of flags) {
    if (flag & 4) {
      const delta = data.readUInt8(cursor);
      cursor += 1;
      y += flag & 32 ? delta : -delta;
    } else if (!(flag & 32)) {
      y += data.readInt16BE(cursor);
      cursor += 2;
    }
    ys.push(y);
  }

  const contours = [];
  let first = 0;
  for (const last of endPoints) {
    const contour = [];
    for (let i = first; i <= last; i += 1) {
      contour.push({ x: xs[i], y: ys[i], onCurve: (flags[i] & 1) !== 0 });
    }
    if (contour.length > 0) contours.push(contour);
    first = last + 1;
  }

  return contours;
}

function readComposite(font, range, depth) {
  const { data } = font;
  let cursor = range.start + 10;
  const contours = [];

  for (;;) {
    const flags = data.readUInt16BE(cursor);
    const glyphIndex = data.readUInt16BE(cursor + 2);
    cursor += 4;

    let dx;
    let dy;
    if (flags & 1) {
      dx = data.readInt16BE(cursor);
      dy = data.readInt16BE(cursor + 2);
      cursor += 4;
    } else {
      dx = data.readInt8(cursor);
      dy = data.readInt8(cursor + 1);
      cursor += 2;
    }

    let a = 1;
    let b = 0;
    let c = 0;
    let d = 1;

    if (flags & 8) {
      a = d = data.readInt16BE(cursor) / 16384;
      cursor += 2;
    } else if (flags & 64) {
      a = data.readInt16BE(cursor) / 16384;
      d = data.readInt16BE(cursor + 2) / 16384;
      cursor += 4;
    } else if (flags & 128) {
      a = data.readInt16BE(cursor) / 16384;
      b = data.readInt16BE(cursor + 2) / 16384;
      c = data.readInt16BE(cursor + 4) / 16384;
      d = data.readInt16BE(cursor + 6) / 16384;
      cursor += 8;
    }

    for (const contour of readGlyph(font, glyphIndex, depth + 1)) {
      contours.push(
        contour.map((point) => ({
          x: a * point.x + c * point.y + dx,
          y: b * point.x + d * point.y + dy,
          onCurve: point.onCurve,
        })),
      );
    }

    // Bit 5: another component follows.
    if (!(flags & 32)) break;
  }

  return contours;
}

/* ------------------------------------------------------------------ *
 * Flattening
 * ------------------------------------------------------------------ */

/**
 * Turns one contour of on/off-curve points into a polygon.
 *
 * Two consecutive off-curve points imply an on-curve point exactly between them — that is how
 * TrueType saves space, and forgetting it produces letters with the corners sliced off.
 */
function flattenContour(contour, transform, steps = 10) {
  if (contour.length === 0) return [];

  const points = [];
  const at = (index) => contour[(index + contour.length) % contour.length];

  // Start on an on-curve point so the walk below always has a current position.
  let startIndex = contour.findIndex((point) => point.onCurve);
  let start;
  if (startIndex === -1) {
    startIndex = 0;
    const a = at(0);
    const b = at(1);
    start = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  } else {
    start = at(startIndex);
  }

  let current = transform(start);
  const polygon = [current];

  for (let step = 1; step <= contour.length; step += 1) {
    const point = at(startIndex + step);

    if (point.onCurve) {
      current = transform(point);
      polygon.push(current);
      continue;
    }

    const next = at(startIndex + step + 1);
    const end = next.onCurve ? next : { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 };

    const control = transform(point);
    const target = transform(end);

    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const inverse = 1 - t;
      polygon.push({
        x: inverse * inverse * current.x + 2 * inverse * t * control.x + t * t * target.x,
        y: inverse * inverse * current.y + 2 * inverse * t * control.y + t * t * target.y,
      });
    }

    current = target;
    if (next.onCurve) step += 1;
  }

  points.push(...polygon);
  return points;
}

/* ------------------------------------------------------------------ *
 * Rasterising
 * ------------------------------------------------------------------ */

/**
 * Scanline fill with the non-zero winding rule, supersampled vertically.
 *
 * `SUB` sub-scanlines per pixel row and analytic horizontal coverage gives clean edges on
 * diagonals and curves without a full 4x4 supersample of the whole banner.
 */
const SUB = 5;

function fillPolygons(polygons, width, height, plot) {
  const edges = [];
  let minY = Infinity;
  let maxY = -Infinity;

  for (const polygon of polygons) {
    for (let i = 0; i < polygon.length; i += 1) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      if (a.y === b.y) continue;
      edges.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, winding: b.y > a.y ? 1 : -1 });
      minY = Math.min(minY, a.y, b.y);
      maxY = Math.max(maxY, a.y, b.y);
    }
  }

  if (edges.length === 0) return;

  const top = Math.max(0, Math.floor(minY));
  const bottom = Math.min(height - 1, Math.ceil(maxY));

  const coverage = new Float32Array(width);

  for (let py = top; py <= bottom; py += 1) {
    coverage.fill(0);

    for (let s = 0; s < SUB; s += 1) {
      const sampleY = py + (s + 0.5) / SUB;
      const crossings = [];

      for (const edge of edges) {
        const lo = Math.min(edge.y0, edge.y1);
        const hi = Math.max(edge.y0, edge.y1);
        if (sampleY < lo || sampleY >= hi) continue;
        const t = (sampleY - edge.y0) / (edge.y1 - edge.y0);
        crossings.push({ x: edge.x0 + t * (edge.x1 - edge.x0), winding: edge.winding });
      }

      if (crossings.length === 0) continue;
      crossings.sort((a, b) => a.x - b.x);

      let winding = 0;
      for (let i = 0; i < crossings.length - 1; i += 1) {
        winding += crossings[i].winding;
        if (winding === 0) continue;

        const spanStart = Math.max(0, crossings[i].x);
        const spanEnd = Math.min(width, crossings[i + 1].x);
        if (spanEnd <= spanStart) continue;

        // Partial pixels at each end of the span, whole ones in between.
        const firstPixel = Math.floor(spanStart);
        const lastPixel = Math.ceil(spanEnd) - 1;

        for (let px = firstPixel; px <= lastPixel && px < width; px += 1) {
          if (px < 0) continue;
          const left = Math.max(spanStart, px);
          const right = Math.min(spanEnd, px + 1);
          if (right > left) coverage[px] += (right - left) / SUB;
        }
      }
    }

    for (let px = 0; px < width; px += 1) {
      const alpha = Math.min(1, coverage[px]);
      if (alpha > 0.002) plot(px, py, alpha);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

function loadFont(file) {
  const font = readFont(file);

  /** Advance width of a string at a given pixel size, before letter spacing. */
  font.measure = (text, size, letterSpacing = 0) => {
    const scale = size / font.unitsPerEm;
    let width = 0;
    for (const character of text) {
      const glyph = font.cmap(character.codePointAt(0));
      width += advanceWidth(font, glyph) * scale + letterSpacing;
    }
    return width - (text.length > 0 ? letterSpacing : 0);
  };

  return font;
}

/**
 * Draws a string.
 *
 * `y` is the baseline. `plot(x, y, alpha)` receives every covered pixel, so the caller decides how
 * to composite — which is what lets the banner draw text at partial opacity over its gradient.
 */
function drawText(font, text, options) {
  const { x = 0, y = 0, size = 48, letterSpacing = 0, align = 'left', plot, width, height } = options;

  const scale = size / font.unitsPerEm;
  let penX = x;

  if (align !== 'left') {
    const measured = font.measure(text, size, letterSpacing);
    penX = align === 'center' ? x - measured / 2 : x - measured;
  }

  for (const character of text) {
    const glyphIndex = font.cmap(character.codePointAt(0));
    const contours = readGlyph(font, glyphIndex);

    if (contours.length > 0) {
      const originX = penX;
      // Font units are y-up from the baseline; the canvas is y-down.
      const transform = (point) => ({ x: originX + point.x * scale, y: y - point.y * scale });
      const polygons = contours.map((contour) => flattenContour(contour, transform)).filter((p) => p.length > 2);
      fillPolygons(polygons, width, height, plot);
    }

    penX += advanceWidth(font, glyphIndex) * scale + letterSpacing;
  }

  return penX - x;
}

module.exports = { loadFont, drawText };
