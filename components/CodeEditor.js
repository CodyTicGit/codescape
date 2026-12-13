'use client';

import { useRef } from 'react';

export default function CodeEditor({
  code,
  onChange,
  activeLine,
  isRunning,
  errorMsg,
  onRun,
  onStop,
  onStep,
  onResetWorld,
  onResetCharacter
}) {
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);

  const lines = code.split('\n');

  function handleScroll(e) {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.target.scrollTop;
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextVal = code.substring(0, start) + '    ' + code.substring(end);
      onChange(nextVal);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4;
      });
    }
  }

  return (
    <div className="osrs-panel editor-panel">
      <div className="panel-header">
        <span>AUTOMATION SCRIPT (PYTHON-ESQUE)</span>
        <div className="btn-row">
          {!isRunning ? (
            <button className="osrs-btn btn-green" onClick={onRun}>
              ▶ Run
            </button>
          ) : (
            <button className="osrs-btn btn-red" onClick={onStop}>
              ■ Stop
            </button>
          )}
          <button className="osrs-btn" onClick={onStep} disabled={isRunning}>
            Step
          </button>
          <button className="osrs-btn" onClick={onResetWorld}>
            Reset World
          </button>
          <button className="osrs-btn btn-red" onClick={onResetCharacter}>
            Reset Character
          </button>
        </div>
      </div>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      <div className="editor-body" style={{ display: 'flex', position: 'relative', overflow: 'hidden' }}>
        <div
          ref={gutterRef}
          className="line-gutter"
          style={{
            overflow: 'hidden',
            userSelect: 'none',
            lineHeight: '20px',
            fontSize: '13px',
            paddingTop: '8px',
            paddingBottom: '8px',
          }}
        >
          {lines.map((_, idx) => {
            const lineNumber = idx + 1;
            const isActive = activeLine === lineNumber;
            return (
              <div
                key={lineNumber}
                className={`gutter-num ${isActive ? 'active-line' : ''}`}
                style={{
                  height: '20px',
                  lineHeight: '20px',
                  backgroundColor: isActive ? 'rgba(255, 215, 0, 0.28)' : 'transparent',
                  color: isActive ? '#ffd700' : undefined,
                  fontWeight: isActive ? 'bold' : 'normal',
                }}
              >
                {lineNumber}
              </div>
            );
          })}
        </div>

        <textarea
          ref={textareaRef}
          className="code-textarea"
          value={code}
          wrap="off"
          spellCheck={false}
          onScroll={handleScroll}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{
            lineHeight: '20px',
            fontSize: '13px',
            paddingTop: '8px',
            paddingBottom: '8px',
            whiteSpace: 'pre',
            overflowX: 'auto',
            overflowY: 'auto',
          }}
        />
      </div>
    </div>
  );
}