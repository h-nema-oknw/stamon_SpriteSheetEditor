/* global React, ReactDOM, MockSprites, SpriteRenderer, Icons,
          TweaksPanel, TweakSection, TweakColor, TweakRadio, TweakToggle, TweakSlider, useTweaks */

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ============================================================================
// Color presets for BG fill
// ============================================================================
const FILL_PRESETS = [
  { name: 'White',  hex: '#ffffff' },
  { name: 'Black',  hex: '#000000' },
  { name: 'Magenta',hex: '#ff00ff' },  // common chroma-key color
  { name: 'Lime',   hex: '#00ff00' },
  { name: 'Sky',    hex: '#7ec8e3' },
  { name: 'Sand',   hex: '#e6d3a8' },
];

// ============================================================================
// Tiny shared UI primitives
// ============================================================================
function Slider({ value, min, max, step = 0.01, onChange, format }) {
  return (
    <div className="field">
      <input
        type="range"
        className="slider"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {format && (
        <div className="field-row" style={{ marginTop: -4 }}>
          <span className="field-label" />
          <span className="field-value">{format(value)}</span>
        </div>
      )}
    </div>
  );
}

function FieldRow({ label, value, editableValue, onValueChange, min, max, step = 1, suffix = '', children }) {
  return (
    <div className="field">
      <div className="field-row">
        <span className="field-label">{label}</span>
        {editableValue != null ? (
          <div className="field-value-input">
            <input
              type="number"
              value={editableValue}
              min={min} max={max} step={step}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!isNaN(v)) onValueChange(Math.max(min, Math.min(max, v)));
              }}
              onFocus={(e) => e.target.select()}
            />
            {suffix && <span className="field-value-suffix">{suffix}</span>}
          </div>
        ) : value != null && <span className="field-value">{value}</span>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, onChange }) {
  return <div className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

// ============================================================================
// Thumbnail preview that renders a sheet to a small canvas
// ============================================================================
function SheetThumb({ sheet, width, height }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const rendered = SpriteRenderer.renderSheet(sheet);
    const ctx = c.getContext('2d');
    c.width = rendered.width;
    c.height = rendered.height;
    ctx.drawImage(rendered, 0, 0);
  }, [sheet]);
  return <canvas ref={canvasRef} style={{ width, height }} />;
}

function FrameThumb({ sheet, idx }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const { cols, frameW, frameH } = sheet;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const rendered = SpriteRenderer.renderSheet(sheet);
    c.width = frameW;
    c.height = frameH;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, frameW, frameH);
    ctx.drawImage(
      rendered,
      col * frameW, row * frameH, frameW, frameH,
      0, 0, frameW, frameH,
    );
  }, [sheet, idx]);
  return <canvas ref={canvasRef} />;
}

// ============================================================================
// Save status indicator
// ============================================================================
function SaveStatusPill({ state }) {
  const meta = {
    idle:   { label: '\u672a\u4fdd\u5b58', color: 'var(--text-faint)', anim: false },
    saving: { label: '\u4fdd\u5b58\u4e2d\u2026',  color: 'var(--accent-2)',   anim: true },
    saved:  { label: '\u81ea\u52d5\u4fdd\u5b58\u6e08', color: 'var(--accent)',  anim: false },
    error:  { label: '\u4fdd\u5b58\u30a8\u30e9\u30fc', color: 'var(--danger)',  anim: false },
  }[state] || { label: '', color: 'var(--text-faint)', anim: false };
  return (
    <div className="pill save-pill" title="\u30d6\u30e9\u30a6\u30b6\u306b\u81ea\u52d5\u4fdd\u5b58\u3055\u308c\u3066\u3044\u307e\u3059">
      <span
        className={`save-dot ${meta.anim ? 'pulsing' : ''}`}
        style={{ background: meta.color, boxShadow: `0 0 6px ${meta.color}` }}
      />
      <span style={{ color: meta.color }}>{meta.label}</span>
    </div>
  );
}

// ============================================================================
// Top bar
// ============================================================================
function TopBar({ onUpload, onUndo, onRedo, canUndo, canRedo, sheetCount, onDownloadSelected, onDownloadActive, selectedIds, saveState, onClearAll }) {
  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark">S</div>
        <span className="brand-name">STAMON</span>
        <span className="brand-sub">/ スプライトシートエディタ</span>
      </div>
      <div className="topbar-menu">
        <button className="menu-btn">ファイル</button>
        <button className="menu-btn">編集</button>
        <button className="menu-btn">表示</button>
        <button className="menu-btn">ヘルプ</button>
      </div>
      <div className="topbar-spacer" />
      <SaveStatusPill state={saveState} />
      <div className="pill">
        <span className="dot" /> {sheetCount} 枚 読み込み済
      </div>
      <div className="topbar-actions">
        <button className="icon-btn" onClick={onUndo} disabled={!canUndo} title="元に戻す (⌘Z)">
          <Icons.Undo />
        </button>
        <button className="icon-btn" onClick={onRedo} disabled={!canRedo} title="やり直し (⌘⇧Z)">
          <Icons.Redo />
        </button>
        <button className="icon-btn" onClick={onUpload} title="アップロード">
          <Icons.Upload />
        </button>
        <button className="icon-btn" title="書き出し" onClick={selectedIds && selectedIds.size > 0 ? onDownloadSelected : onDownloadActive}>
          <Icons.Download />
        </button>
        <button className="icon-btn" title="すべてクリア" onClick={onClearAll}>
          <Icons.X />
        </button>
        <button className="icon-btn" title="設定">
          <Icons.Settings />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Left panel — sheets list, upload zone, batch summary
// ============================================================================
function LeftPanel({
  sheets, activeId, selectedIds,
  onSelect, onToggleSelect, onUploadFile,
  onSelectAll, onClearSelection, onDeleteSheet,
}) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // default: 3 frames horizontally
      const cols = 3;
      const rows = 1;
      const frameW = Math.floor(img.width / cols);
      const frameH = img.height;
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      onUploadFile({
        name: file.name,
        canvas: c,
        cols,
        rows,
        frameW, frameH,
      });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [onUploadFile]);

  return (
    <div className="left">
      <div className="panel-header">
        <span className="panel-title">シート一覧</span>
        <span className="count-badge">{sheets.length}</span>
      </div>

      <div className="sheet-list">
        <div
          className={`upload-zone ${dragOver ? 'dragover' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault(); setDragOver(false);
            for (const f of e.dataTransfer.files) handleFile(f);
          }}
        >
          <div className="upload-title">+ シートをドロップ</div>
          <div className="upload-sub">PNG をドラッグ、またはクリックして選択</div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              for (const f of e.target.files) handleFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {sheets.map((sheet) => {
          const isSelected = selectedIds.has(sheet.id);
          const isActive = sheet.id === activeId;
          const isEdited = sheet.bg.mode !== 'none'
            || sheet.frames.some(f => f.offsetX || f.offsetY || f.scale !== 1 || f.flipX || f.rotation || f.srcRect);
          return (
            <div
              key={sheet.id}
              className={`sheet-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(sheet.id)}
            >
              <div
                className={`checkbox ${isSelected ? 'checked' : ''}`}
                onClick={(e) => { e.stopPropagation(); onToggleSelect(sheet.id); }}
              />
              <div className="sheet-thumb">
                <SheetThumb sheet={sheet} />
              </div>
              <div className="sheet-meta">
                <div className="sheet-name">{sheet.name}</div>
                <div className="sheet-info">
                  {sheet.cols}×{sheet.rows} · {sheet.frameW}×{sheet.frameH}px
                </div>
              </div>
              {isEdited && <div className="edited-dot" title="編集済み" />}
              <button
                className="sheet-delete"
                title="このシートを削除"
                onClick={(e) => { e.stopPropagation(); onDeleteSheet(sheet.id); }}
              >
                <Icons.X size={11} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="batch-strip">
        <strong>{selectedIds.size}</strong> 件選択中
        <span style={{ flex: 1 }} />
        {selectedIds.size === sheets.length
          ? <button className="btn ghost sm" onClick={onClearSelection}>クリア</button>
          : <button className="btn ghost sm" onClick={onSelectAll}>すべて選択</button>
        }
      </div>
    </div>
  );
}

// ============================================================================
// Pixel grid overlay — draws a grid of cells on top of the canvas
// ============================================================================
function PixelGridOverlay({ width, height, cellPx }) {
  if (cellPx < 3) return null; // too dense to be useful
  return (
    <div
      className="pixel-grid-overlay"
      style={{
        width, height,
        '--cell': `${cellPx}px`,
        '--major': `${cellPx * 4}px`,
      }}
    />
  );
}

// ============================================================================
// Center canvas + toolbar + frame strip
// ============================================================================
function CenterCanvas({
  sheet, activeFrameIdx, onSelectFrame,
  zoom, setZoom,
  showGrid, setShowGrid,
  showOriginal, setShowOriginal,
  showPixelGrid, setShowPixelGrid,
  pixelGridSize, setPixelGridSize,
  picking, onPick,
  isPlaying, setIsPlaying, fps, setFps,
  playFrame,
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  // Render sheet
  useEffect(() => {
    if (!sheet || !canvasRef.current) return;
    const display = showOriginal
      ? SpriteRenderer.getEffectiveSource(sheet)
      : SpriteRenderer.renderSheet(sheet);
    const c = canvasRef.current;
    c.width = display.width;
    c.height = display.height;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(display, 0, 0);
  }, [sheet, showOriginal]);

  const handleCanvasClick = (e) => {
    if (!sheet) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * sheet.source.width;
    const y = ((e.clientY - rect.top) / rect.height) * sheet.source.height;
    if (picking) {
      onPick(Math.floor(x), Math.floor(y));
    }
  };

  if (!sheet) {
    return (
      <div className="center">
        <div className="canvas-toolbar">
          <span style={{ color: 'var(--text-faint)', fontSize: 11.5 }}>シートが選択されていません</span>
        </div>
        <div className="canvas-stage">
          <div className="canvas-empty">
            <div className="big">スプライトシート未読み込み</div>
            左のシート一覧に PNG をドロップして始めましょう。
          </div>
        </div>
      </div>
    );
  }

  const displayW = sheet.source.width * zoom;
  const displayH = sheet.source.height * zoom;

  return (
    <div className="center">
      <div className="canvas-toolbar">
        <button
          className={`tool-btn ${showGrid ? 'active' : ''}`}
          onClick={() => setShowGrid(!showGrid)}
          title="フレーム境界表示"
        >
          <Icons.Crop /> フレーム境界
        </button>
        <button
          className={`tool-btn ${showPixelGrid ? 'active' : ''}`}
          onClick={() => setShowPixelGrid(!showPixelGrid)}
          title="ピクセルグリッド表示"
        >
          <Icons.Grid /> マス目
        </button>
        {showPixelGrid && (
          <select
            className="px-grid-select"
            value={pixelGridSize}
            onChange={(e) => setPixelGridSize(parseInt(e.target.value))}
          >
            <option value={4}>4 px</option>
            <option value={8}>8 px</option>
            <option value={16}>16 px</option>
            <option value={32}>32 px</option>
            <option value={64}>64 px</option>
          </select>
        )}
        <button
          className={`tool-btn ${showOriginal ? 'active' : ''}`}
          onClick={() => setShowOriginal(!showOriginal)}
          title="原画と比較"
        >
          <Icons.Eye /> 原画比較
        </button>
        <div className="toolbar-divider" />
        <span style={{ fontSize: 11.5, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
          {sheet.name} <span style={{ color: 'var(--text-faint)' }}>· {sheet.source.width}×{sheet.source.height}</span>
        </span>

        <div className="zoom-control">
          <button onClick={() => setZoom(Math.max(0.5, zoom - 0.5))}>−</button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(Math.min(8, zoom + 0.5))}>+</button>
        </div>
      </div>

      <div
        ref={wrapRef}
        className={`canvas-stage ${picking ? 'picking' : ''}`}
        onClick={handleCanvasClick}
      >
        <div className="canvas-frame" style={{ width: displayW, height: displayH }}>
          <canvas
            ref={canvasRef}
            style={{ width: displayW, height: displayH }}
          />
          {showPixelGrid && (
            <PixelGridOverlay
              width={displayW}
              height={displayH}
              cellPx={pixelGridSize * zoom}
            />
          )}
          {showGrid && !picking && (
            <div className="canvas-grid">
              {Array.from({ length: sheet.cols * sheet.rows }).map((_, i) => {
                const col = i % sheet.cols;
                const row = Math.floor(i / sheet.cols);
                const isPlayHL = isPlaying && i === playFrame;
                const isSel = i === activeFrameIdx;
                const fw = sheet.frameW * zoom;
                const fh = sheet.frameH * zoom;
                return (
                  <div
                    key={i}
                    className={`frame-overlay ${isSel || isPlayHL ? 'selected' : ''}`}
                    style={{
                      left: col * fw,
                      top: row * fh,
                      width: fw,
                      height: fh,
                    }}
                    onClick={(e) => { e.stopPropagation(); onSelectFrame(i); }}
                  >
                    <span className="frame-label">{i}</span>
                  </div>
                );
              })}
            </div>
          )}
          {showGrid && !picking && (() => {
            const ft = sheet.frames[activeFrameIdx];
            if (!ft || !ft.srcRect) return null;
            return (
              <div
                className="srcrect-overlay"
                style={{
                  left: ft.srcRect.x * zoom,
                  top: ft.srcRect.y * zoom,
                  width: ft.srcRect.w * zoom,
                  height: ft.srcRect.h * zoom,
                  pointerEvents: 'none',
                }}
              >
                <span className="srcrect-label">サンプリング範囲 #{activeFrameIdx}</span>
              </div>
            );
          })()}
        </div>
      </div>

      <FrameStrip
        sheet={sheet}
        activeFrameIdx={activeFrameIdx}
        onSelectFrame={onSelectFrame}
        isPlaying={isPlaying}
        setIsPlaying={setIsPlaying}
        fps={fps}
        setFps={setFps}
        playFrame={playFrame}
      />
    </div>
  );
}

function FrameStrip({ sheet, activeFrameIdx, onSelectFrame, isPlaying, setIsPlaying, fps, setFps, playFrame }) {
  const total = sheet.cols * sheet.rows;
  return (
    <div className="frame-strip">
      <div className="frame-strip-header">
        <span className="frame-strip-title">フレーム</span>
        <span className="count-badge">{total}</span>
        <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>
          {isPlaying ? `再生中 · フレーム ${playFrame + 1}` : `選択中 · フレーム ${activeFrameIdx + 1}`}
        </span>
        <div className="play-control">
          <input
            type="range" min={1} max={24} step={1}
            value={fps}
            onChange={(e) => setFps(parseInt(e.target.value))}
          />
          <span style={{ minWidth: 38 }}>{fps} fps</span>
          <button className="play-btn" onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? <Icons.Pause size={10} /> : <Icons.Play size={10} />}
          </button>
        </div>
      </div>
      <div className="frame-strip-content">
        {Array.from({ length: total }).map((_, i) => {
          const ft = sheet.frames[i];
          const edited = ft && (ft.offsetX || ft.offsetY || ft.scale !== 1 || ft.flipX || ft.rotation || ft.srcRect);
          return (
            <div
              key={i}
              className={`frame-thumb ${i === activeFrameIdx ? 'selected' : ''}`}
              onClick={() => onSelectFrame(i)}
            >
              <FrameThumb sheet={sheet} idx={i} />
              <span className="idx">{i}</span>
              {edited ? <span className="edited" title="編集済み" /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// Right panel tabs
// ============================================================================
function RightPanel({
  tab, setTab,
  sheet, activeFrameIdx, selectedIds,
  picking, setPicking,
  onPatchBg, onPatchFrame, onPatchAllFrames, onNudgeAllFrames,
  onResetFrame, onResetAllFrames,
  onAutoCenter, onAutoCenterAll,
  onApplyToSelected, onSyncFramesToSelected, sheets, onToggleSelect,
  onResetBg,
  onPatchGrid, onApplyGridToSelected,
  onDownloadSelected, onDownloadActive,
  editAllFrames, setEditAllFrames,
}) {
  if (!sheet) {
    return (
      <div className="right">
        <div className="panel-body">
          <div className="callout">左のシート一覧から編集したいスプライトシートを選択してください。</div>
        </div>
      </div>
    );
  }
  const frameMods = sheet.frames.filter(
    f => f.offsetX || f.offsetY || f.scale !== 1 || f.flipX || f.rotation || f.srcRect
  ).length;
  return (
    <div className="right">
      <div className="tab-bar">
        <div className={`tab ${tab === 'grid' ? 'active' : ''}`} onClick={() => setTab('grid')}>
          グリッド
        </div>
        <div className={`tab ${tab === 'bg' ? 'active' : ''}`} onClick={() => setTab('bg')}>
          背景 {sheet.bg.mode !== 'none' && <span className="tab-badge" />}
        </div>
        <div className={`tab ${tab === 'character' ? 'active' : ''}`} onClick={() => setTab('character')}>
          キャラ {frameMods > 0 && <span className="tab-badge" />}
        </div>
        <div className={`tab ${tab === 'batch' ? 'active' : ''}`} onClick={() => setTab('batch')}>
          一括 {selectedIds.size > 0 && <span className="tab-badge" />}
        </div>
      </div>

      <div className="panel-body">
        {tab === 'grid' && (
          <GridPanel
            sheet={sheet}
            selectedIds={selectedIds}
            onPatchGrid={onPatchGrid}
            onApplyGridToSelected={onApplyGridToSelected}
          />
        )}
        {tab === 'bg' && (
          <BgPanel
            sheet={sheet}
            picking={picking}
            setPicking={setPicking}
            onPatchBg={onPatchBg}
            onResetBg={onResetBg}
          />
        )}
        {tab === 'character' && (
          <CharPanel
            sheet={sheet}
            frameIdx={activeFrameIdx}
            onPatchFrame={onPatchFrame}
            onPatchAllFrames={onPatchAllFrames}
            onNudgeAllFrames={onNudgeAllFrames}
            onResetFrame={onResetFrame}
            onResetAllFrames={onResetAllFrames}
            onAutoCenter={onAutoCenter}
            onAutoCenterAll={onAutoCenterAll}
            editAllFrames={editAllFrames}
            setEditAllFrames={setEditAllFrames}
          />
        )}
        {tab === 'batch' && (
          <BatchPanel
            sheet={sheet}
            sheets={sheets}
            selectedIds={selectedIds}
            onToggleSelect={onToggleSelect}
            onApplyToSelected={onApplyToSelected}
            onSyncFramesToSelected={onSyncFramesToSelected}
            onDownloadSelected={onDownloadSelected}
            onDownloadActive={onDownloadActive}
          />
        )}
      </div>
    </div>
  );
}

// --- Grid panel ---
function GridPanel({ sheet, selectedIds, onPatchGrid, onApplyGridToSelected }) {
  const presets = [16, 24, 32, 48, 64, 96, 128, 192, 256];
  const cols = sheet.cols, rows = sheet.rows;
  const sw = sheet.source.width, sh = sheet.source.height;
  // Detect "good fit" (no remainder)
  const colsFits = sw % sheet.frameW === 0;
  const rowsFits = sh % sheet.frameH === 0;

  // Source-level transform (scale + offset). Defaults for back-compat.
  const sourceScale   = sheet.sourceScale   != null ? sheet.sourceScale   : 1;
  const sourceOffsetX = sheet.sourceOffsetX != null ? sheet.sourceOffsetX : 0;
  const sourceOffsetY = sheet.sourceOffsetY != null ? sheet.sourceOffsetY : 0;
  const bumpSourceScale = (delta, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    const next = Math.max(0.1, Math.min(4, sourceScale + delta * mult / 100));
    onPatchGrid({ sourceScale: next });
  };
  const nudgeSource = (dx, dy, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    onPatchGrid({
      sourceOffsetX: sourceOffsetX + dx * mult,
      sourceOffsetY: sourceOffsetY + dy * mult,
    });
  };
  const resetSourceXform = () => onPatchGrid({ sourceScale: 1, sourceOffsetX: 0, sourceOffsetY: 0 });
  const sourceModified = sourceScale !== 1 || sourceOffsetX !== 0 || sourceOffsetY !== 0;

  return (
    <>
      <div className="tool-section">
        <div className="tool-section-title">シート情報</div>
        <div className="sample-color" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text)' }}>
              {sheet.name}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-faint)', marginTop: 4 }}>
              ソース: {sw} × {sh} px
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
              フレーム数: {cols * rows}
            </div>
          </div>
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">ソース画像</div>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 6, lineHeight: 1.5 }}>
          グリッドを切る前に画像全体を縮小／移動できます。キャラがフレームの外にはみ出している時に使います。
        </div>

        <FieldRow label="全体スケール" value={`${Math.round(sourceScale * 100)}%`}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="step-pad">
              <button onClick={(e) => bumpSourceScale(-1, e)} title="縮小 (⇧ で ±10%)">−</button>
              <button className="center-btn" onClick={() => onPatchGrid({ sourceScale: 1 })} title="スケールをリセット">100%</button>
              <button onClick={(e) => bumpSourceScale(1, e)} title="拡大 (⇧ で ±10%)">+</button>
            </div>
            <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
              <kbd className="kbd">⇧</kbd> + クリックで ±10%
            </div>
          </div>
        </FieldRow>
        <FieldRow
          label="スケール"
          editableValue={Math.round(sourceScale * 100)}
          onValueChange={(v) => onPatchGrid({ sourceScale: v / 100 })}
          min={10} max={400}
          suffix="%"
        >
          <input
            type="range" min={0.1} max={4} step={0.01}
            value={sourceScale}
            className="slider"
            onChange={(e) => onPatchGrid({ sourceScale: parseFloat(e.target.value) })}
          />
        </FieldRow>

        <FieldRow label="位置" value={`${Math.round(sourceOffsetX)}, ${Math.round(sourceOffsetY)}`}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="nudge-pad">
              <button disabled />
              <button onClick={(e) => nudgeSource(0, -1, e)} title="上 (⇧ で ±10)">↑</button>
              <button disabled />
              <button onClick={(e) => nudgeSource(-1, 0, e)} title="左 (⇧ で ±10)">←</button>
              <button className="center-btn" onClick={() => onPatchGrid({ sourceOffsetX: 0, sourceOffsetY: 0 })} title="位置をリセット">0,0</button>
              <button onClick={(e) => nudgeSource(1, 0, e)} title="右 (⇧ で ±10)">→</button>
              <button disabled />
              <button onClick={(e) => nudgeSource(0, 1, e)} title="下 (⇧ で ±10)">↓</button>
              <button disabled />
            </div>
            <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
              <kbd className="kbd">⇧</kbd> + クリックで ±10px
            </div>
          </div>
        </FieldRow>

        {sourceModified && (
          <button className="btn sm ghost full" onClick={resetSourceXform}>
            ソース変形をリセット
          </button>
        )}
      </div>

      <div className="tool-section">
        <div className="tool-section-title">フレームサイズ</div>
        <div className="num-grid">
          <NumberField
            label="幅 (W)"
            value={sheet.frameW}
            min={4} max={sw}
            warn={!colsFits}
            onChange={(v) => onPatchGrid({ frameW: v })}
          />
          <NumberField
            label="高さ (H)"
            value={sheet.frameH}
            min={4} max={sh}
            warn={!rowsFits}
            onChange={(v) => onPatchGrid({ frameH: v })}
          />
        </div>
        <div className="toggle-row">
          <span className="field-label">縦横を揃える (正方形)</span>
          <Toggle
            on={sheet.frameW === sheet.frameH}
            onChange={(v) => { if (v) onPatchGrid({ frameH: sheet.frameW }); }}
          />
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">グリッド分割</div>
        <div className="num-grid">
          <NumberField label="列数 (Cols)" value={cols} min={1} max={64}
            onChange={(v) => onPatchGrid({ cols: v, frameW: Math.floor(sw / v) })} />
          <NumberField label="行数 (Rows)" value={rows} min={1} max={64}
            onChange={(v) => onPatchGrid({ rows: v, frameH: Math.floor(sh / v) })} />
        </div>
        {(!colsFits || !rowsFits) && (
          <div style={{ fontSize: 10.5, color: 'var(--warn)', lineHeight: 1.4 }}>
            ⚠ フレームサイズがソース画像と整数倍になっていません。端のピクセルは無視されます。
          </div>
        )}
      </div>

      <div className="tool-section">
        <div className="tool-section-title">正方形プリセット</div>
        <div className="preset-grid">
          {presets.map(p => {
            const active = sheet.frameW === p && sheet.frameH === p;
            return (
              <button
                key={p}
                className={`btn sm ${active ? 'primary' : ''}`}
                onClick={() => onPatchGrid({ frameW: p, frameH: p })}
              >
                {p}px
              </button>
            );
          })}
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">一括適用</div>
        <div className="callout">
          選択中の <strong>{selectedIds.size}</strong> 件のシートに、
          同じフレームサイズ（{sheet.frameW}×{sheet.frameH}px）を適用します。
          <div className="small">各シートの列数・行数は画像の寸法に合わせて自動計算されます。</div>
        </div>
        <button
          className="btn primary full"
          disabled={selectedIds.size === 0}
          onClick={onApplyGridToSelected}
        >
          <Icons.Layers /> サイズを統一（{selectedIds.size} 件）
        </button>
      </div>

      <div style={{ fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
        ※ フレームサイズを変えると、キャラクター調整の値はリセットされます。
      </div>
    </>
  );
}

function NumberField({ label, value, min, max, onChange, warn }) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <div className="number-field">
      <div className="number-field-label">{label}</div>
      <div className={`number-field-control ${warn ? 'warn' : ''}`}>
        <button onClick={dec} title="-1">−</button>
        <input
          type="number"
          value={value}
          min={min} max={max}
          onChange={(e) => {
            const v = parseInt(e.target.value);
            if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
        />
        <button onClick={inc} title="+1">+</button>
      </div>
    </div>
  );
}

// --- BG panel ---
function BgPanel({ sheet, picking, setPicking, onPatchBg, onResetBg }) {
  const { bg } = sheet;
  const hasSample = !!bg.sampleColor;

  return (
    <>
      <div className="tool-section">
        <div className="tool-section-title">1. 背景色をサンプル</div>
        <button
          className={`btn ${picking ? 'primary' : ''} full`}
          onClick={() => setPicking(!picking)}
        >
          <Icons.Picker /> {picking ? 'キャンバスをクリックして取得…' : '背景色をスポイト'}
        </button>
        {hasSample ? (
          <div className="sample-color">
            <div
              className="sample-color-chip"
              style={{ background: SpriteRenderer.rgbToHex(bg.sampleColor.r, bg.sampleColor.g, bg.sampleColor.b) }}
            />
            <div className="sample-color-info">
              <span className="hex">{SpriteRenderer.rgbToHex(bg.sampleColor.r, bg.sampleColor.g, bg.sampleColor.b).toUpperCase()}</span>
              <br />
              rgb({bg.sampleColor.r}, {bg.sampleColor.g}, {bg.sampleColor.b})
            </div>
          </div>
        ) : (
          <div className={`picker-prompt ${picking ? 'active' : ''}`}>
            {picking
              ? '⌖ キャンバス上でクリックして色を取得'
              : 'まだサンプルしていません'}
          </div>
        )}
      </div>

      <div className="tool-section">
        <div className="tool-section-title">2. 適用モード</div>
        <div className="btn-row">
          <button
            className={`btn sm ${bg.mode === 'none' ? 'primary' : ''}`}
            onClick={() => onPatchBg({ mode: 'none' })}
          >
            元のまま
          </button>
          <button
            className={`btn sm ${bg.mode === 'transparent' ? 'primary' : ''}`}
            disabled={!hasSample}
            onClick={() => onPatchBg({ mode: 'transparent' })}
          >
            透明化
          </button>
          <button
            className={`btn sm ${bg.mode === 'fill' ? 'primary' : ''}`}
            disabled={!hasSample}
            onClick={() => onPatchBg({ mode: 'fill' })}
          >
            塗りつぶし
          </button>
        </div>
      </div>

      {bg.mode === 'fill' && (
        <div className="tool-section">
          <div className="tool-section-title">塗りつぶし色</div>
          <div className="color-row">
            {FILL_PRESETS.map(p => {
              const isActive = bg.targetColor
                && SpriteRenderer.rgbToHex(bg.targetColor.r, bg.targetColor.g, bg.targetColor.b) === p.hex;
              return (
                <div
                  key={p.hex}
                  className={`swatch ${isActive ? 'active' : ''}`}
                  style={{ background: p.hex }}
                  title={p.name}
                  onClick={() => {
                    const c = SpriteRenderer.parseHex(p.hex);
                    onPatchBg({ targetColor: { ...c, a: 255 } });
                  }}
                />
              );
            })}
            <label className="swatch custom" title="カスタムカラー" style={{ position: 'relative' }}>
              <input
                type="color"
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                onChange={(e) => {
                  const c = SpriteRenderer.parseHex(e.target.value);
                  onPatchBg({ targetColor: { ...c, a: 255 } });
                }}
              />
            </label>
          </div>
        </div>
      )}

      <div className="tool-section">
        <div className="tool-section-title">しきい値</div>
        <FieldRow label="許容範囲" value={`${Math.round(bg.tolerance * 100)}%`}>
          <input
            type="range" min={0.02} max={0.6} step={0.01}
            value={bg.tolerance}
            className="slider"
            onChange={(e) => onPatchBg({ tolerance: parseFloat(e.target.value) })}
          />
        </FieldRow>
        <div style={{ fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
          AI生成画像の背景には色ムラがあります。値を上げると、近い色もまとめて処理します。
        </div>
      </div>

        {bg.mode !== 'none' && (
        <button className="btn full ghost" onClick={onResetBg}>
          <Icons.Reset /> 背景編集をリセット
        </button>
      )}
    </>
  );
}

// --- Character panel ---
function CharPanel({ sheet, frameIdx, onPatchFrame, onPatchAllFrames, onNudgeAllFrames, onResetFrame, onResetAllFrames, onAutoCenter, onAutoCenterAll, editAllFrames, setEditAllFrames }) {
  const ft = sheet.frames[frameIdx] || SpriteRenderer.defaultFrameTransform();
  const totalFrames = sheet.cols * sheet.rows;

  // Wrap patch: if "all frames" mode, apply to every frame
  const patch = (p) => {
    if (editAllFrames) onPatchAllFrames(p);
    else onPatchFrame(frameIdx, p);
  };
  const nudge = (dx, dy, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    if (editAllFrames) onNudgeAllFrames(dx * mult, dy * mult);
    else onPatchFrame(frameIdx, { offsetX: ft.offsetX + dx * mult, offsetY: ft.offsetY + dy * mult });
  };
  const bumpScale = (delta, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    const next = Math.max(0.1, Math.min(4, (ft.scale || 1) + delta * mult / 100));
    patch({ scale: next });
  };
  const bumpRotation = (delta, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    const next = Math.max(-180, Math.min(180, (ft.rotation || 0) + delta * mult));
    patch({ rotation: next });
  };

  // --- Sampling rect (srcRect) ---
  // Default rect = frame slot. When custom, sample from a user-defined region.
  const col = frameIdx % sheet.cols;
  const row = Math.floor(frameIdx / sheet.cols);
  const defaultRect = { x: col * sheet.frameW, y: row * sheet.frameH, w: sheet.frameW, h: sheet.frameH };
  const rect = ft.srcRect || defaultRect;
  const hasCustomRect = !!ft.srcRect;
  const patchRect = (r) => {
    // Only apply to the active frame — sampling rect is per-frame by definition,
    // even in "all frames" mode (each frame's character lives in a different spot).
    onPatchFrame(frameIdx, { srcRect: r });
  };
  const nudgeRect = (key, delta, e) => {
    const mult = (e && e.shiftKey) ? 10 : 1;
    patchRect({ ...rect, [key]: rect[key] + delta * mult });
  };
  const resetRect = () => onPatchFrame(frameIdx, { srcRect: null });
  const fitRectWidth = () => {
    if (!ft.srcRect) return;
    onPatchFrame(frameIdx, { scale: sheet.frameW / Math.max(1, rect.w) });
  };

  return (
    <>
      <div className="tool-section">
        <div className="tool-section-title">編集対象</div>
        <div className="seg-control">
          <button
            className={editAllFrames ? '' : 'active'}
            onClick={() => setEditAllFrames(false)}
          >
            このフレームのみ
            <span className="seg-sub">#{frameIdx}</span>
          </button>
          <button
            className={editAllFrames ? 'active' : ''}
            onClick={() => setEditAllFrames(true)}
          >
            すべてのフレーム
            <span className="seg-sub">{totalFrames} 枚</span>
          </button>
        </div>
        {editAllFrames && (
          <div className="callout" style={{ padding: '8px 10px', fontSize: 11 }}>
            <strong>一括編集モード</strong><br />
            <span className="small">スライダー操作はすべて同じ値で適用、ナッジボタンは各フレームに同じ差分を加算します。</span>
          </div>
        )}
      </div>

      <div className="tool-section">
        <div className="tool-section-title">
          {editAllFrames ? `${totalFrames} フレームを一括調整` : `フレーム #${frameIdx} の調整`}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 2 }}>
          AI生成画像によるキャラ位置のブレを補正します。
        </div>

        <FieldRow label="位置" value={`${Math.round(ft.offsetX)}, ${Math.round(ft.offsetY)}`}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="nudge-pad">
              <button disabled />
              <button onClick={(e) => nudge(0, -1, e)} title="上 (⇧ で ±10)">↑</button>
              <button disabled />
              <button onClick={(e) => nudge(-1, 0, e)} title="左 (⇧ で ±10)">←</button>
              <button className="center-btn" onClick={() => patch({ offsetX: 0, offsetY: 0 })} title="位置をリセット">0,0</button>
              <button onClick={(e) => nudge(1, 0, e)} title="右 (⇧ で ±10)">→</button>
              <button disabled />
              <button onClick={(e) => nudge(0, 1, e)} title="下 (⇧ で ±10)">↓</button>
              <button disabled />
            </div>
            <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
              <kbd className="kbd">⇧</kbd> + クリックで ±10px
            </div>
          </div>
        </FieldRow>

        <FieldRow
          label="X 偏移"
          editableValue={Math.round(ft.offsetX)}
          onValueChange={(v) => patch({ offsetX: v })}
          min={-sheet.frameW} max={sheet.frameW}
          suffix="px"
        >
          <input
            type="range" min={-sheet.frameW} max={sheet.frameW} step={1}
            value={ft.offsetX}
            className="slider"
            onChange={(e) => patch({ offsetX: parseFloat(e.target.value) })}
          />
        </FieldRow>
        <FieldRow
          label="Y 偏移"
          editableValue={Math.round(ft.offsetY)}
          onValueChange={(v) => patch({ offsetY: v })}
          min={-sheet.frameH} max={sheet.frameH}
          suffix="px"
        >
          <input
            type="range" min={-sheet.frameH} max={sheet.frameH} step={1}
            value={ft.offsetY}
            className="slider"
            onChange={(e) => patch({ offsetY: parseFloat(e.target.value) })}
          />
        </FieldRow>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">サンプリング範囲</div>
        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 8, lineHeight: 1.5 }}>
          フレーム区切りを無視して、独自の範囲を元画像からサンプリングします。
          キャラがフレーム外にはみ出している時に使用します。
        </div>

        <div className="toggle-row" style={{ marginBottom: 8 }}>
          <span className="field-label">カスタム範囲を使用</span>
          <Toggle
            on={hasCustomRect}
            onChange={(v) => onPatchFrame(frameIdx, { srcRect: v ? { ...defaultRect } : null })}
          />
        </div>

        {hasCustomRect && (
          <>
            <FieldRow label="位置 (X,Y)" value={`${Math.round(rect.x)}, ${Math.round(rect.y)}`}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div className="nudge-pad">
                  <button disabled />
                  <button onClick={(e) => nudgeRect('y', -1, e)} title="上 (⇧ で ±10)">↑</button>
                  <button disabled />
                  <button onClick={(e) => nudgeRect('x', -1, e)} title="左 (⇧ で ±10)">←</button>
                  <button className="center-btn" onClick={() => patchRect({ ...rect, x: defaultRect.x, y: defaultRect.y })} title="フレームの位置に合わせる">⌖</button>
                  <button onClick={(e) => nudgeRect('x', 1, e)} title="右 (⇧ で ±10)">→</button>
                  <button disabled />
                  <button onClick={(e) => nudgeRect('y', 1, e)} title="下 (⇧ で ±10)">↓</button>
                  <button disabled />
                </div>
                <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
                  <kbd className="kbd">⇧</kbd> + クリックで ±10px
                </div>
              </div>
            </FieldRow>

            <div className="num-grid">
              <NumberField label="X" value={Math.round(rect.x)} min={-sheet.source.width} max={sheet.source.width * 2}
                onChange={(v) => patchRect({ ...rect, x: v })} />
              <NumberField label="Y" value={Math.round(rect.y)} min={-sheet.source.height} max={sheet.source.height * 2}
                onChange={(v) => patchRect({ ...rect, y: v })} />
            </div>

            <FieldRow label="サイズ (W×H)" value={`${Math.round(rect.w)} × ${Math.round(rect.h)}`}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div className="step-pad" style={{ gridTemplateColumns: '28px 56px 28px' }}>
                  <button onClick={(e) => nudgeRect('w', -1, e)} title="幅を狭める (⇧ で ±10)">⇤</button>
                  <button className="center-btn" onClick={() => patchRect({ ...rect, w: defaultRect.w })} title="幅をフレームに合わせる">W</button>
                  <button onClick={(e) => nudgeRect('w', 1, e)} title="幅を広げる (⇧ で ±10)">⇥</button>
                </div>
                <div className="step-pad" style={{ gridTemplateColumns: '28px 56px 28px' }}>
                  <button onClick={(e) => nudgeRect('h', -1, e)} title="高さを狭める (⇧ で ±10)">⤒</button>
                  <button className="center-btn" onClick={() => patchRect({ ...rect, h: defaultRect.h })} title="高さをフレームに合わせる">H</button>
                  <button onClick={(e) => nudgeRect('h', 1, e)} title="高さを広げる (⇧ で ±10)">⤓</button>
                </div>
              </div>
            </FieldRow>

            <div className="num-grid">
              <NumberField label="幅 (W)" value={Math.round(rect.w)} min={4} max={sheet.source.width * 2}
                onChange={(v) => patchRect({ ...rect, w: v })} />
              <NumberField label="高さ (H)" value={Math.round(rect.h)} min={4} max={sheet.source.height * 2}
                onChange={(v) => patchRect({ ...rect, h: v })} />
            </div>

            <div className="btn-row" style={{ marginTop: 6 }}>
              <button className="btn sm" onClick={fitRectWidth} title="サイズを frameW / 範囲W に設定し、範囲がフレーム幅に収まるようにする">
                範囲幅にフィット
              </button>
              <button className="btn sm ghost" onClick={resetRect}>
                範囲をリセット
              </button>
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 6, lineHeight: 1.4 }}>
              「範囲幅にフィット」を押すと、現在のサンプリング範囲がフレーム幅に収まるよう「サイズ」を自動調整します。
            </div>
          </>
        )}
      </div>

      <div className="tool-section">
        <div className="tool-section-title">サイズと回転</div>

        <FieldRow label="拡大縮小" value={`${Math.round((ft.scale || 1) * 100)}%`}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="step-pad">
              <button onClick={(e) => bumpScale(-1, e)} title="縮小 (⇧ で ±10%)">−</button>
              <button className="center-btn" onClick={() => patch({ scale: 1 })} title="サイズをリセット">100%</button>
              <button onClick={(e) => bumpScale(1, e)} title="拡大 (⇧ で ±10%)">+</button>
            </div>
            <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
              <kbd className="kbd">⇧</kbd> + クリックで ±10%
            </div>
          </div>
        </FieldRow>
        <FieldRow
          label="サイズ"
          editableValue={Math.round((ft.scale || 1) * 100)}
          onValueChange={(v) => patch({ scale: v / 100 })}
          min={10} max={400}
          suffix="%"
        >
          <input
            type="range" min={0.1} max={4} step={0.01}
            value={ft.scale}
            className="slider"
            onChange={(e) => patch({ scale: parseFloat(e.target.value) })}
          />
        </FieldRow>

        <FieldRow label="回転" value={`${Math.round(ft.rotation || 0)}°`}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="step-pad">
              <button onClick={(e) => bumpRotation(-1, e)} title="左回り (⇧ で ±10°)">↺</button>
              <button className="center-btn" onClick={() => patch({ rotation: 0 })} title="角度をリセット">0°</button>
              <button onClick={(e) => bumpRotation(1, e)} title="右回り (⇧ で ±10°)">↻</button>
            </div>
            <div style={{ flex: 1, fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
              <kbd className="kbd">⇧</kbd> + クリックで ±10°
            </div>
          </div>
        </FieldRow>
        <FieldRow
          label="角度"
          editableValue={ft.rotation || 0}
          onValueChange={(v) => patch({ rotation: v })}
          min={-180} max={180}
          suffix="°"
        >
          <input
            type="range" min={-180} max={180} step={1}
            value={ft.rotation || 0}
            className="slider"
            onChange={(e) => patch({ rotation: parseFloat(e.target.value) })}
          />
        </FieldRow>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">向き</div>
        <div className="toggle-row">
          <span className="field-label">左右反転</span>
          <Toggle on={ft.flipX} onChange={(v) => patch({ flipX: v })} />
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">自動整列</div>
        <button
          className="btn full"
          disabled={!sheet.bg.sampleColor}
          onClick={() => onAutoCenter(frameIdx)}
        >
          <Icons.Center /> このフレームを中央揃え
        </button>
        <button
          className="btn full"
          disabled={!sheet.bg.sampleColor}
          onClick={onAutoCenterAll}
        >
          <Icons.Sparkle /> すべてのフレームを中央揃え
        </button>
        {!sheet.bg.sampleColor && (
          <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
            ※先に「背景」タブで背景色をスポイトしてください。
          </div>
        )}
      </div>

      <div className="btn-row" style={{ marginTop: 'auto' }}>
        <button className="btn" onClick={() => onResetFrame(frameIdx)}>
          <Icons.Reset /> このフレームをリセット
        </button>
        <button className="btn danger" onClick={onResetAllFrames}>
          全フレームリセット
        </button>
      </div>
    </>
  );
}

// --- Batch panel ---
function BatchPanel({ sheet, sheets, selectedIds, onToggleSelect, onApplyToSelected, onSyncFramesToSelected, onDownloadSelected, onDownloadActive }) {
  const others = sheets.filter(s => s.id !== sheet.id);
  return (
    <>
      <div className="callout">
        <strong>{sheet.name}</strong> の編集を、選択した他のシートにも適用します。<br />
        <span className="small">1体のキャラに複数のモーションがある時の効率化に。</span>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">対象シート</div>
        <div className="batch-list">
          {others.map(s => {
            const sel = selectedIds.has(s.id);
            return (
              <div key={s.id} className="batch-item" onClick={() => onToggleSelect(s.id)}>
                <div className={`checkbox ${sel ? 'checked' : ''}`} />
                <span className="name">{s.name}</span>
                <span className="frame-count">{s.cols * s.rows}f</span>
              </div>
            );
          })}
          {others.length === 0 && (
            <div style={{ padding: 8, color: 'var(--text-faint)', fontSize: 11, textAlign: 'center' }}>
              他にシートがありません
            </div>
          )}
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">一括適用</div>
        <button
          className="btn primary full"
          disabled={selectedIds.size === 0 || sheet.bg.mode === 'none'}
          onClick={onApplyToSelected}
        >
          <Icons.Layers /> 背景設定をコピー（{selectedIds.size} 件）
        </button>
        <button
          className="btn full"
          disabled={selectedIds.size === 0}
          onClick={onSyncFramesToSelected}
        >
          <Icons.Sliders /> キャラ調整をコピー（{selectedIds.size} 件）
        </button>
        <div style={{ fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
          ※ 背景設定 = サンプル色 / モード / 塗り色 / しきい値<br />
          ※ キャラ調整はフレーム数が同じシートにのみ適用されます
        </div>
      </div>

      <div className="tool-section">
        <div className="tool-section-title">書き出し</div>
        <button
          className="btn primary full"
          disabled={selectedIds.size === 0}
          onClick={onDownloadSelected}
        >
          <Icons.Download /> 選択シートをダウンロード（{selectedIds.size} 件）
        </button>
        <button className="btn full" onClick={onDownloadActive}>
          <Icons.Download /> 現在のシートだけダウンロード
        </button>
        <div style={{ fontSize: 10.5, color: 'var(--text-faint)', lineHeight: 1.4 }}>
          ※ 2件以上は ZIP、1件は PNG として書き出されます。すべての編集を反映済みの状態で出力されます。
        </div>
      </div>
    </>
  );
}

// ============================================================================
// Status bar
// ============================================================================
function StatusBar({ sheet, activeFrameIdx, zoom }) {
  if (!sheet) return null;
  const ft = sheet.frames[activeFrameIdx] || {};
  return (
    <div className="status-bar">
      <div className="status-item"><strong>{sheet.name}</strong></div>
      <div className="status-item">フレーム: {activeFrameIdx + 1} / {sheet.cols * sheet.rows}</div>
      <div className="status-item">偏移: {Math.round(ft.offsetX || 0)}, {Math.round(ft.offsetY || 0)}</div>
      <div className="status-item">サイズ: {((ft.scale || 1) * 100).toFixed(0)}%</div>
      <div className="status-item">反転: {ft.flipX ? 'ON' : 'OFF'}</div>
      <div className="status-spacer" />
      <div className="status-item">ズーム: {Math.round(zoom * 100)}%</div>
      <div className="status-item">背景: <strong>{({ none: '未編集', fill: '塗りつぶし', transparent: '透明' })[sheet.bg.mode]}</strong></div>
    </div>
  );
}

// ============================================================================
// Main App
// ============================================================================
function App() {
  const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
    "theme": "dark"
  }/*EDITMODE-END*/;
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tweaks.theme);
  }, [tweaks.theme]);

  const [sheets, setSheets] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeFrameIdx, setActiveFrameIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [tab, setTab] = useState('grid');
  const [picking, setPicking] = useState(false);
  const [editAllFrames, setEditAllFrames] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showPixelGrid, setShowPixelGrid] = useState(false);
  const [pixelGridSize, setPixelGridSize] = useState(16);
  const [showOriginal, setShowOriginal] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [fps, setFps] = useState(8);
  const [playFrame, setPlayFrame] = useState(0);

  // Undo/redo
  const undoStack = useRef([]);
  const redoStack = useRef([]);

  const pushHistory = useCallback(() => {
    undoStack.current.push(serializeSheets(sheets));
    if (undoStack.current.length > 30) undoStack.current.shift();
    redoStack.current = [];
  }, [sheets]);

  // Bootstrap: restore previous session from IndexedDB
  const [bootstrapped, setBootstrapped] = useState(false);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const restored = await SheetStore.loadAll();
        if (cancelled) return;
        if (restored.length > 0) {
          // Advance the id counter past any restored IDs
          let maxId = 0;
          for (const s of restored) {
            const n = parseInt(String(s.id).replace(/^s/, ''), 10);
            if (!isNaN(n) && n > maxId) maxId = n;
          }
          setSheetIdCounter(maxId);
          setSheets(restored);
          setActiveId(restored[0].id);
        }
      } catch (e) {
        console.warn('Restore failed:', e);
      } finally {
        if (!cancelled) setBootstrapped(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Auto-save sheets to IndexedDB (debounced) whenever they change post-bootstrap
  const saveTimerRef = useRef(null);
  useEffect(() => {
    if (!bootstrapped) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveState('saving');
    saveTimerRef.current = setTimeout(async () => {
      try {
        await SheetStore.saveAll(sheets);
        setSaveState('saved');
      } catch (e) {
        console.warn('Save failed:', e);
        setSaveState('error');
      }
    }, 350);
    return () => clearTimeout(saveTimerRef.current);
  }, [sheets, bootstrapped]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !activeId) return;
    const sheet = sheets.find(s => s.id === activeId);
    if (!sheet) return;
    const total = sheet.cols * sheet.rows;
    const intervalMs = 1000 / fps;
    const t = setInterval(() => {
      setPlayFrame(p => (p + 1) % total);
    }, intervalMs);
    return () => clearInterval(t);
  }, [isPlaying, fps, activeId, sheets]);

  const activeSheet = sheets.find(s => s.id === activeId) || null;

  // --- Actions ---
  const onUploadFile = ({ name, canvas, cols, rows, frameW, frameH }) => {
    const sheet = makeSheet({
      name, canvas, cols, rows, frameW, frameH, animation: '',
    });
    setSheets(prev => [...prev, sheet]);
    setActiveId(sheet.id);
    setActiveFrameIdx(0);
  };

  const onSelect = (id) => {
    setActiveId(id);
    setActiveFrameIdx(0);
    setPlayFrame(0);
    setIsPlaying(false);
  };

  const onToggleSelect = (id) => {
    setSelectedIds(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const onSelectAll = () => setSelectedIds(new Set(sheets.map(s => s.id)));
  const onClearSelection = () => setSelectedIds(new Set());

  const onDeleteSheet = async (id) => {
    if (!confirm('このシートを削除しますか？保存されたデータも消去されます。')) return;
    try { await SheetStore.deleteSheet(id); } catch (e) { console.warn(e); }
    setSheets(prev => prev.filter(s => s.id !== id));
    setSelectedIds(prev => {
      const n = new Set(prev); n.delete(id); return n;
    });
    if (activeId === id) {
      const remaining = sheets.filter(s => s.id !== id);
      setActiveId(remaining[0]?.id || null);
      setActiveFrameIdx(0);
    }
  };

  const onClearAll = async () => {
    if (!confirm('すべてのシートと保存データを削除しますか？')) return;
    try { await SheetStore.clearAll(); } catch (e) { console.warn(e); }
    setSheets([]);
    setSelectedIds(new Set());
    setActiveId(null);
    setActiveFrameIdx(0);
    undoStack.current = [];
    redoStack.current = [];
  };

  const onPick = (x, y) => {
    if (!activeSheet) return;
    const c = SpriteRenderer.samplePixel(SpriteRenderer.getEffectiveSource(activeSheet), x, y);
    onPatchBg({ sampleColor: c, mode: activeSheet.bg.mode === 'none' ? 'transparent' : activeSheet.bg.mode });
    setPicking(false);
  };

  const updateActive = (mut) => {
    setSheets(prev => prev.map(s => s.id === activeId ? mut(s) : s));
  };

  const onPatchBg = (patch) => {
    pushHistory();
    updateActive(s => ({ ...s, bg: { ...s.bg, ...patch } }));
  };

  const onPatchGrid = (patch) => {
    pushHistory();
    const gridKeys = ['frameW', 'frameH', 'cols', 'rows'];
    const gridChanged = gridKeys.some(k => k in patch);
    updateActive(s => {
      const next = { ...s, ...patch };
      // recompute cols/rows from frameW/frameH if size was set directly
      if ('frameW' in patch && !('cols' in patch)) {
        next.cols = Math.max(1, Math.floor(s.source.width / next.frameW));
      }
      if ('frameH' in patch && !('rows' in patch)) {
        next.rows = Math.max(1, Math.floor(s.source.height / next.frameH));
      }
      if (gridChanged) {
        // reset frame transforms when the grid itself changes
        const total = next.cols * next.rows;
        next.frames = Array.from({ length: total }, () => SpriteRenderer.defaultFrameTransform());
      }
      return next;
    });
    if (gridChanged) {
      setActiveFrameIdx(0);
      setPlayFrame(0);
    }
  };

  const onApplyGridToSelected = () => {
    if (!activeSheet) return;
    pushHistory();
    const targetW = activeSheet.frameW;
    const targetH = activeSheet.frameH;
    setSheets(prev => prev.map(s => {
      if (!selectedIds.has(s.id) || s.id === activeSheet.id) return s;
      const cols = Math.max(1, Math.floor(s.source.width / targetW));
      const rows = Math.max(1, Math.floor(s.source.height / targetH));
      return {
        ...s,
        frameW: targetW,
        frameH: targetH,
        cols, rows,
        frames: Array.from({ length: cols * rows }, () => SpriteRenderer.defaultFrameTransform()),
      };
    }));
  };

  const onResetBg = () => {
    pushHistory();
    updateActive(s => ({ ...s, bg: SpriteRenderer.defaultBg() }));
  };

  const onPatchFrame = (idx, patch) => {
    pushHistory();
    updateActive(s => {
      const frames = s.frames.slice();
      frames[idx] = { ...frames[idx], ...patch };
      return { ...s, frames };
    });
  };

  const onPatchAllFrames = (patch) => {
    pushHistory();
    updateActive(s => ({
      ...s,
      frames: s.frames.map(f => ({ ...f, ...patch })),
    }));
  };

  const onNudgeAllFrames = (dx, dy) => {
    pushHistory();
    updateActive(s => ({
      ...s,
      frames: s.frames.map(f => ({
        ...f,
        offsetX: f.offsetX + dx,
        offsetY: f.offsetY + dy,
      })),
    }));
  };

  const onResetFrame = (idx) => {
    pushHistory();
    updateActive(s => {
      const frames = s.frames.slice();
      frames[idx] = SpriteRenderer.defaultFrameTransform();
      return { ...s, frames };
    });
  };

  const onResetAllFrames = () => {
    pushHistory();
    updateActive(s => ({
      ...s,
      frames: s.frames.map(() => SpriteRenderer.defaultFrameTransform()),
    }));
  };

  const onAutoCenter = (idx) => {
    if (!activeSheet) return;
    const off = SpriteRenderer.computeAutoCenter(activeSheet, idx);
    if (!off) return;
    onPatchFrame(idx, off);
  };

  const onAutoCenterAll = () => {
    if (!activeSheet) return;
    pushHistory();
    updateActive(s => {
      const frames = s.frames.map((f, i) => {
        const off = SpriteRenderer.computeAutoCenter(s, i);
        return off ? { ...f, ...off } : f;
      });
      return { ...s, frames };
    });
  };

  // ---------- Download helpers ----------
  const ensurePngName = (name) => {
    if (/\.(png|jpg|jpeg|webp)$/i.test(name)) {
      return name.replace(/\.(jpg|jpeg|webp)$/i, '.png');
    }
    return name + '.png';
  };

  const renderSheetToBlob = (sheet) =>
    new Promise((resolve) => {
      const c = SpriteRenderer.renderSheet(sheet);
      c.toBlob((b) => resolve(b), 'image/png');
    });

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  };

  const onDownloadActive = async () => {
    if (!activeSheet) return;
    const blob = await renderSheetToBlob(activeSheet);
    triggerDownload(blob, ensurePngName(activeSheet.name));
  };

  const onDownloadSelected = async () => {
    const targets = sheets.filter(s => selectedIds.has(s.id));
    if (targets.length === 0) return;
    if (targets.length === 1) {
      const blob = await renderSheetToBlob(targets[0]);
      triggerDownload(blob, ensurePngName(targets[0].name));
      return;
    }
    if (!window.JSZip) {
      alert('JSZip is not loaded.');
      return;
    }
    const zip = new window.JSZip();
    const usedNames = new Set();
    for (const sheet of targets) {
      const blob = await renderSheetToBlob(sheet);
      let name = ensurePngName(sheet.name);
      let i = 1;
      while (usedNames.has(name)) {
        const base = name.replace(/\.png$/, '');
        name = `${base}_${i++}.png`;
      }
      usedNames.add(name);
      zip.file(name, blob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const stamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    triggerDownload(zipBlob, `stamon_sprites_${stamp}.zip`);
  };

  const onApplyToSelected = () => {
    if (!activeSheet) return;
    pushHistory();
    setSheets(prev => prev.map(s => {
      if (!selectedIds.has(s.id) || s.id === activeSheet.id) return s;
      return { ...s, bg: { ...activeSheet.bg } };
    }));
  };

  const onSyncFramesToSelected = () => {
    if (!activeSheet) return;
    pushHistory();
    setSheets(prev => prev.map(s => {
      if (!selectedIds.has(s.id) || s.id === activeSheet.id) return s;
      if (s.frames.length !== activeSheet.frames.length) return s;
      return { ...s, frames: activeSheet.frames.map(f => ({ ...f })) };
    }));
  };

  // Undo / Redo
  const onUndo = () => {
    if (undoStack.current.length === 0) return;
    const snap = undoStack.current.pop();
    redoStack.current.push(serializeSheets(sheets));
    setSheets(restoreSheets(snap, sheets));
  };
  const onRedo = () => {
    if (redoStack.current.length === 0) return;
    const snap = redoStack.current.pop();
    undoStack.current.push(serializeSheets(sheets));
    setSheets(restoreSheets(snap, sheets));
  };

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); onUndo(); }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'Z' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); onRedo(); }
      if (e.key === 'Escape') setPicking(false);
      if (!activeSheet) return;
      const total = activeSheet.cols * activeSheet.rows;
      if (e.key === 'ArrowRight' && !e.metaKey) setActiveFrameIdx(i => (i + 1) % total);
      if (e.key === 'ArrowLeft' && !e.metaKey)  setActiveFrameIdx(i => (i - 1 + total) % total);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <div className="app">
        <TopBar
          onUpload={() => document.querySelector('.upload-zone').click()}
          onUndo={onUndo}
          onRedo={onRedo}
          canUndo={undoStack.current.length > 0}
          canRedo={redoStack.current.length > 0}
          sheetCount={sheets.length}
          selectedIds={selectedIds}
          onDownloadSelected={onDownloadSelected}
          onDownloadActive={onDownloadActive}
          saveState={saveState}
          onClearAll={onClearAll}
        />
        <LeftPanel
          sheets={sheets}
          activeId={activeId}
          selectedIds={selectedIds}
          onSelect={onSelect}
          onToggleSelect={onToggleSelect}
          onUploadFile={onUploadFile}
          onSelectAll={onSelectAll}
          onClearSelection={onClearSelection}
          onDeleteSheet={onDeleteSheet}
        />
        <CenterCanvas
          sheet={activeSheet}
          activeFrameIdx={activeFrameIdx}
          onSelectFrame={setActiveFrameIdx}
          zoom={zoom} setZoom={setZoom}
          showGrid={showGrid} setShowGrid={setShowGrid}
          showOriginal={showOriginal} setShowOriginal={setShowOriginal}
          showPixelGrid={showPixelGrid} setShowPixelGrid={setShowPixelGrid}
          pixelGridSize={pixelGridSize} setPixelGridSize={setPixelGridSize}
          picking={picking} onPick={onPick}
          isPlaying={isPlaying} setIsPlaying={setIsPlaying}
          fps={fps} setFps={setFps}
          playFrame={playFrame}
        />
        <RightPanel
          tab={tab} setTab={setTab}
          sheet={activeSheet}
          activeFrameIdx={activeFrameIdx}
          selectedIds={selectedIds}
          picking={picking} setPicking={setPicking}
          onPatchBg={onPatchBg}
          onResetBg={onResetBg}
          onPatchFrame={onPatchFrame}
          onPatchAllFrames={onPatchAllFrames}
          onNudgeAllFrames={onNudgeAllFrames}
          onResetFrame={onResetFrame}
          onResetAllFrames={onResetAllFrames}
          onAutoCenter={onAutoCenter}
          onAutoCenterAll={onAutoCenterAll}
          editAllFrames={editAllFrames}
          setEditAllFrames={setEditAllFrames}
          onApplyToSelected={onApplyToSelected}
          onSyncFramesToSelected={onSyncFramesToSelected}
          sheets={sheets}
          onToggleSelect={onToggleSelect}
          onPatchGrid={onPatchGrid}
          onApplyGridToSelected={onApplyGridToSelected}
          onDownloadSelected={onDownloadSelected}
          onDownloadActive={onDownloadActive}
        />
      </div>

      <TweaksPanel title="Tweaks">
        <TweakSection label="外観">
          <TweakRadio
            label="テーマ"
            value={tweaks.theme}
            onChange={(v) => setTweak('theme', v)}
            options={[
              { value: 'dark',  label: 'ダーク' },
              { value: 'amber', label: 'アンバー' },
              { value: 'light', label: 'ライト' },
            ]}
          />
        </TweakSection>
      </TweaksPanel>
    </>
  );
}

// ============================================================================
// helpers — make sheet, serialize/restore for undo
// ============================================================================
let _sheetId = 0;
function setSheetIdCounter(n) { _sheetId = Math.max(_sheetId, n); }
function makeSheet({ name, canvas, animation, cols, rows, frameW, frameH }) {
  return {
    id: 's' + (++_sheetId),
    name,
    animation: animation || '',
    source: canvas,
    cols, rows, frameW, frameH,
    sourceScale: 1,
    sourceOffsetX: 0,
    sourceOffsetY: 0,
    bg: SpriteRenderer.defaultBg(),
    frames: Array.from({ length: cols * rows }, () => SpriteRenderer.defaultFrameTransform()),
  };
}

function serializeSheets(sheets) {
  // store only the editable state, not source canvases
  return sheets.map(s => ({
    id: s.id,
    bg: JSON.parse(JSON.stringify(s.bg)),
    frames: s.frames.map(f => ({ ...f })),
  }));
}

function restoreSheets(snapshot, current) {
  const byId = new Map(snapshot.map(x => [x.id, x]));
  return current.map(s => {
    const snap = byId.get(s.id);
    if (!snap) return s;
    return { ...s, bg: snap.bg, frames: snap.frames };
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
