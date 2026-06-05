// Inline SVG icons. Exported on window.Icons.
(function (global) {
  const I = (path, opts = {}) => (props = {}) => (
    <svg
      width={props.size || 14}
      height={props.size || 14}
      viewBox={opts.viewBox || '0 0 24 24'}
      fill="none"
      stroke="currentColor"
      strokeWidth={opts.strokeWidth || 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {path}
    </svg>
  );

  const Icons = {
    Move:   I(<><path d="M5 12h14M12 5v14M5 12l3-3M5 12l3 3M19 12l-3-3M19 12l-3 3M12 5l-3 3M12 5l3 3M12 19l-3-3M12 19l3-3"/></>),
    Picker: I(<><path d="M19 3l2 2-8 8 1 1-1.5 1.5-3-3L11 11l1 1 8-8z"/><path d="M11 13l-7 7v1h1l7-7"/></>),
    Bucket: I(<><path d="M5 11l7-7 7 7-7 7-7-7z"/><path d="M5 11h14"/><path d="M20 18c.5 1 1 2 1 2.5a1.5 1.5 0 11-3 0c0-.5.5-1.5 1-2.5l.5-1 .5 1z"/></>),
    Eraser: I(<><path d="M16 3l5 5-9 9H7l-3-3 9-9"/><path d="M9 17h13"/></>),
    Crop:   I(<><path d="M6 2v16h16"/><path d="M2 6h16v16"/></>),
    Grid:   I(<><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></>),
    Eye:    I(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></>),
    EyeOff: I(<><path d="M2 12s3.5-7 10-7c2 0 3.8.6 5.3 1.5M22 12s-3.5 7-10 7c-2 0-3.8-.6-5.3-1.5"/><path d="M4 4l16 16"/></>),
    FlipH:  I(<><path d="M12 3v18"/><path d="M8 7l-4 5 4 5"/><path d="M16 7l4 5-4 5"/></>),
    FlipV:  I(<><path d="M3 12h18"/><path d="M7 8l5-4 5 4"/><path d="M7 16l5 4 5-4"/></>),
    Rotate: I(<><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></>),
    Reset:  I(<><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></>),
    Play:   I(<><path d="M6 4l14 8-14 8V4z" fill="currentColor"/></>),
    Pause:  I(<><rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none"/></>),
    Upload: I(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></>),
    Download:I(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></>),
    Plus:   I(<><path d="M12 5v14M5 12h14"/></>),
    X:      I(<><path d="M6 6l12 12M18 6l-12 12"/></>),
    Undo:   I(<><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-4"/></>),
    Redo:   I(<><path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h4"/></>),
    Wand:   I(<><path d="M3 21l9-9"/><path d="M15 6l3 3"/><path d="M18 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z"/><path d="M5 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z"/></>),
    Layers: I(<><path d="M12 2l10 5-10 5-10-5 10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></>),
    Sliders:I(<><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--bg-0)"/><circle cx="15" cy="12" r="2" fill="var(--bg-0)"/><circle cx="7" cy="18" r="2" fill="var(--bg-0)"/></>),
    Person: I(<><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-7 8-7s7 3 8 7"/></>),
    Check:  I(<><path d="M5 13l4 4 10-10"/></>),
    Folder: I(<><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></>),
    Settings:I(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>),
    Sparkle:I(<><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z"/></>),
    Crosshair:I(<><circle cx="12" cy="12" r="9"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></>),
    Center: I(<><circle cx="12" cy="12" r="2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><rect x="4" y="4" width="16" height="16" strokeDasharray="2 3"/></>),
  };

  global.Icons = Icons;
})(window);
