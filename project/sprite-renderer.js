// Pure pixel manipulation: background detection/replacement and frame transforms.
// No React, no DOM events. Just canvas math.

(function (global) {

  function colorDistance(r1, g1, b1, r2, g2, b2) {
    const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function parseHex(hex) {
    const m = hex.replace('#', '');
    const r = parseInt(m.substring(0, 2), 16);
    const g = parseInt(m.substring(2, 4), 16);
    const b = parseInt(m.substring(4, 6), 16);
    return { r, g, b };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  // Read a single pixel as {r,g,b,a}
  function samplePixel(canvas, x, y) {
    const ctx = canvas.getContext('2d');
    const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] };
  }

  // Returns ImageData where pixels matching sampleColor within tolerance are
  // either made transparent or replaced with targetColor (with alpha=255).
  // tolerance: 0..1 (we scale to 0..441 RGB distance).
  function replaceBackground(sourceImageData, sampleColor, tolerance, targetColor /* {r,g,b,a} | null */) {
    const out = new ImageData(
      new Uint8ClampedArray(sourceImageData.data),
      sourceImageData.width,
      sourceImageData.height,
    );
    const d = out.data;
    const maxDist = 441.67;
    const threshold = tolerance * maxDist;
    const { r: sr, g: sg, b: sb } = sampleColor;

    for (let i = 0; i < d.length; i += 4) {
      const dist = colorDistance(d[i], d[i+1], d[i+2], sr, sg, sb);
      if (dist <= threshold) {
        // soft feathering at the edge
        const edgeBand = threshold * 0.25;
        const t = dist > threshold - edgeBand
          ? 1 - (threshold - dist) / edgeBand
          : 0;
        if (targetColor) {
          // replace with target, blending at the edge
          d[i]   = Math.round(targetColor.r * (1 - t) + d[i]   * t);
          d[i+1] = Math.round(targetColor.g * (1 - t) + d[i+1] * t);
          d[i+2] = Math.round(targetColor.b * (1 - t) + d[i+2] * t);
          d[i+3] = 255;
        } else {
          // make transparent (with feathered edge)
          d[i+3] = Math.round(255 * t);
        }
      }
    }
    return out;
  }

  // Find bounding box of non-background pixels in an ImageData with alpha
  // (i.e. after replaceBackground with targetColor=null was applied).
  function findCharBBox(imageData) {
    const { data, width, height } = imageData;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const a = data[(y * width + x) * 4 + 3];
        if (a > 32) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  /**
   * Build an "effective source" canvas: the sheet.source pre-transformed
   * by the sheet-level (source) scale + offset. Frames are then sampled
   * from this transformed canvas instead of the raw source.
   *
   * The output canvas is always the same dimensions as sheet.source — we
   * draw the (scaled+translated) image into that fixed frame so the grid
   * coordinates (col*frameW, row*frameH) keep meaning what they look like.
   */
  function getEffectiveSource(sheet, outCanvas) {
    const { source } = sheet;
    const sourceScale = sheet.sourceScale != null ? sheet.sourceScale : 1;
    const sourceOffsetX = sheet.sourceOffsetX || 0;
    const sourceOffsetY = sheet.sourceOffsetY || 0;
    if (sourceScale === 1 && sourceOffsetX === 0 && sourceOffsetY === 0) {
      return source;
    }
    const w = source.width;
    const h = source.height;
    if (!outCanvas) outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const ctx = outCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.save();
    // Scale around source center, then apply offset in source-pixel space.
    ctx.translate(w / 2 + sourceOffsetX, h / 2 + sourceOffsetY);
    ctx.scale(sourceScale, sourceScale);
    ctx.drawImage(source, -w / 2, -h / 2);
    ctx.restore();
    return outCanvas;
  }

  /**
   * Render a sheet with its current edits to an output canvas.
   *  sheet: { source, cols, rows, frameW, frameH, bg, frames, sourceScale?, sourceOffsetX?, sourceOffsetY? }
   *  bg: { mode: 'none' | 'fill' | 'transparent', sampleColor, targetColor, tolerance }
   *  frames[i]: { offsetX, offsetY, scale, flipX, rotation }
   *  outCanvas (optional): reuse canvas for output
   */
  function renderSheet(sheet, outCanvas) {
    const { cols, rows, frameW, frameH, bg, frames, source } = sheet;
    const w = source.width;
    const h = source.height;
    const effSource = getEffectiveSource(sheet);

    if (!outCanvas) outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext('2d');
    outCtx.clearRect(0, 0, w, h);

    // background fill behind everything
    if (bg.mode === 'fill' && bg.targetColor) {
      outCtx.fillStyle = `rgba(${bg.targetColor.r}, ${bg.targetColor.g}, ${bg.targetColor.b}, 1)`;
      outCtx.fillRect(0, 0, w, h);
    }

    // helper temp canvas, reused (size set per-frame)
    const tmp = document.createElement('canvas');
    const tmpCtx = tmp.getContext('2d');

    const srcCtx = effSource.getContext('2d');

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = row * cols + col;
        const frameTransform = frames[idx] || { offsetX: 0, offsetY: 0, scale: 1, flipX: false, rotation: 0 };
        const fx = col * frameW;
        const fy = row * frameH;

        // resolve sampling rect: custom srcRect overrides the default frame slot
        const rect = frameTransform.srcRect
          ? { x: frameTransform.srcRect.x, y: frameTransform.srcRect.y, w: frameTransform.srcRect.w, h: frameTransform.srcRect.h }
          : { x: fx, y: fy, w: frameW, h: frameH };

        // clip rect to source bounds — getImageData needs an in-bounds region
        const cx0 = Math.max(0, rect.x);
        const cy0 = Math.max(0, rect.y);
        const cx1 = Math.min(w, rect.x + rect.w);
        const cy1 = Math.min(h, rect.y + rect.h);
        const cw = cx1 - cx0;
        const ch = cy1 - cy0;
        if (cw <= 0 || ch <= 0) continue;

        // get source pixels
        const srcData = srcCtx.getImageData(cx0, cy0, cw, ch);

        // apply bg replacement
        let processed = srcData;
        if (bg.mode !== 'none' && bg.sampleColor) {
          processed = replaceBackground(
            srcData,
            bg.sampleColor,
            bg.tolerance,
            bg.mode === 'fill' ? bg.targetColor : null,
          );
        }

        // draw onto temp at the full requested rect size (so clipping
        // shows as transparent padding, keeping the rect's center stable)
        tmp.width = rect.w;
        tmp.height = rect.h;
        tmpCtx.clearRect(0, 0, rect.w, rect.h);
        tmpCtx.putImageData(processed, cx0 - rect.x, cy0 - rect.y);

        // draw to output centered on the frame slot, applying per-frame transform
        outCtx.save();
        outCtx.translate(fx + frameW / 2 + frameTransform.offsetX, fy + frameH / 2 + frameTransform.offsetY);
        if (frameTransform.flipX) outCtx.scale(-1, 1);
        outCtx.scale(frameTransform.scale, frameTransform.scale);
        outCtx.rotate((frameTransform.rotation || 0) * Math.PI / 180);
        outCtx.drawImage(tmp, -rect.w / 2, -rect.h / 2);
        outCtx.restore();
      }
    }
    return outCanvas;
  }

  // Compute auto-center offset for a given frame
  function computeAutoCenter(sheet, frameIdx) {
    const { source, cols, frameW, frameH, bg, frames } = sheet;
    if (!bg.sampleColor) return null;
    const effSource = getEffectiveSource(sheet);
    const col = frameIdx % cols;
    const row = Math.floor(frameIdx / cols);
    const fx = col * frameW;
    const fy = row * frameH;
    const ft = frames[frameIdx] || {};
    const rect = ft.srcRect
      ? { x: ft.srcRect.x, y: ft.srcRect.y, w: ft.srcRect.w, h: ft.srcRect.h }
      : { x: fx, y: fy, w: frameW, h: frameH };
    const cx0 = Math.max(0, rect.x);
    const cy0 = Math.max(0, rect.y);
    const cx1 = Math.min(source.width, rect.x + rect.w);
    const cy1 = Math.min(source.height, rect.y + rect.h);
    const cw = cx1 - cx0;
    const ch = cy1 - cy0;
    if (cw <= 0 || ch <= 0) return null;
    const srcCtx = effSource.getContext('2d');
    const srcData = srcCtx.getImageData(cx0, cy0, cw, ch);
    const processed = replaceBackground(srcData, bg.sampleColor, bg.tolerance, null);
    const bbox = findCharBBox(processed);
    if (!bbox) return null;
    // bbox is in the clipped-region's coords — shift to rect-local coords
    const rectLocalCx = (cx0 - rect.x) + bbox.x + bbox.w / 2;
    const rectLocalCy = (cy0 - rect.y) + bbox.y + bbox.h / 2;
    // per-frame transform draws the rect centered on the frame slot, then
    // scales. To put the char center on the frame center, the offset (which
    // is applied BEFORE the scale, in source pixels) must shift
    // (rectLocalC - rect.w/2) to 0 after the scale.
    const scale = ft.scale != null ? ft.scale : 1;
    return {
      offsetX: (rect.w / 2 - rectLocalCx) * scale,
      offsetY: (rect.h / 2 - rectLocalCy) * scale,
    };
  }

  // Build a default bg state
  function defaultBg() {
    return {
      mode: 'none',
      sampleColor: null,
      targetColor: { r: 255, g: 255, b: 255, a: 255 },
      tolerance: 0.18,
    };
  }

  function defaultFrameTransform() {
    return { offsetX: 0, offsetY: 0, scale: 1, flipX: false, rotation: 0 };
  }

  global.SpriteRenderer = {
    renderSheet,
    replaceBackground,
    samplePixel,
    computeAutoCenter,
    getEffectiveSource,
    parseHex,
    rgbToHex,
    defaultBg,
    defaultFrameTransform,
    findCharBBox,
  };
})(window);
