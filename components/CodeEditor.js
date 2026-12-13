'use client';

export default function CodeEditor({
  code,
  onChange,
  activeLine,
  errorMsg,
  isRunning,
  onRun,
  onStop,
  onStep,
  onReset,
}) {
  const lines = code.split('\n');

  function handleKeyDown(e) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const next = code.substring(0, start) + '    ' + code.substring(end);
      onChange(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 4;
      });
    }
  }

  return (
    <div className="osrs-panel editor-panel">
      <div className="panel-header">
        <span>automator.py</span>
        <div className="btn-row">
          {!isRunning ? (
            <button className="osrs-btn run-btn" onClick={onRun}>
              ▶ Run
            </button>
          ) : (
            <button className="osrs-btn stop-btn" onClick={onStop}>
              ■ Stop
            </button>
          )}
          <button className="osrs-btn" onClick={onStep} disabled={isRunning}>
            ⏭ Step
          </button>
          <button className="osrs-btn" onClick={onReset}>
            ↺ Reset World
          </button>
        </div>
      </div>

      <div className="editor-body">
        <div className="line-gutter" aria-hidden="true">
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isActive = activeLine === lineNum;
            return (
              <div
                key={lineNum}
                className={`gutter-num ${isActive ? 'active-line' : ''}`}
              >
                {lineNum}
              </div>
            );
          })}
        </div>
        <textarea
          className="code-textarea"
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
        />
      </div>

      {errorMsg && <div className="error-banner">⚠ {errorMsg}</div>}
    </div>
  );
}