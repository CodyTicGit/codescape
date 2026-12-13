'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import GameCanvas from '@/components/GameCanvas';
import CodeEditor from '@/components/CodeEditor';
import SidePanels from '@/components/SidePanels';
import { STARTER_CODE, getLevelForXp } from '@/engine/constants';
import {
  createInitialState,
  resetWorldOnly,
  applyGameAction,
  tickWorldTimers,
} from '@/engine/gameReducer';
import { parsePythonProgram, createVmGenerator } from '@/interpreter/pythonVm';

export default function CodeScapePage() {
  const [state, setState] = useState(() => createInitialState());
  const [code, setCode] = useState(STARTER_CODE);
  const [username, setUsername] = useState('Adventurer');
  const [statusMsg, setStatusMsg] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);

  const [isRunning, setIsRunning] = useState(false);
  const [activeLine, setActiveLine] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const stateRef = useRef(state);
  stateRef.current = state;

  const vmRef = useRef(null);
  const chatEndRef = useRef(null);

  const tickRateHz = state.unlocked.includes('clock_speed_2')
    ? 8
    : state.unlocked.includes('clock_speed_1')
    ? 4
    : 2;

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      if (data.entries) setLeaderboard(data.entries);
    } catch {
      // Ignore network errors
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.logs]);

  const executeSingleTick = useCallback(() => {
    setState((prev) => tickWorldTimers(prev));

    if (!vmRef.current) return false;

    try {
      const step = vmRef.current.next();
      if (step.done) {
        vmRef.current = null;
        setIsRunning(false);
        setActiveLine(null);
        setState((prev) => ({
          ...prev,
          logs: [...prev.logs.slice(-49), 'Script finished execution.'],
        }));
        return false;
      }

      const { lineNum, action } = step.value;
      setActiveLine(lineNum);
      setState((prev) => applyGameAction(prev, action).state);
      return true;
    } catch (err) {
      vmRef.current = null;
      setIsRunning(false);
      setActiveLine(err.line || null);
      setErrorMsg(err.message);
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      executeSingleTick();
    }, Math.floor(1000 / tickRateHz));
    return () => clearInterval(interval);
  }, [isRunning, tickRateHz, executeSingleTick]);

  function initVm() {
    setErrorMsg('');
    const ast = parsePythonProgram(code, stateRef.current.unlocked);
    const hooks = {
      getTile: () => {
        const s = stateRef.current;
        return s.grid[s.player.y][s.player.x].type;
      },
      countItem: (item) => stateRef.current.inventory[item] || 0,
      isBagFull: () => {
        const s = stateRef.current;
        const total = Object.values(s.inventory).reduce((a, b) => a + b, 0);
        return total >= s.bagCapacity;
      },
      getPos: () => ({ ...stateRef.current.player }),
      log: (msg) =>
        setState((prev) => ({
          ...prev,
          logs: [...prev.logs.slice(-49), `[print] ${msg}`],
        })),
    };
    vmRef.current = createVmGenerator(ast, hooks);
  }

  function handleRun() {
    try {
      initVm();
      setIsRunning(true);
    } catch (err) {
      setErrorMsg(err.message);
      setActiveLine(err.line || null);
    }
  }

  function handleStop() {
    setIsRunning(false);
    vmRef.current = null;
    setActiveLine(null);
  }

  function handleStep() {
    try {
      if (!vmRef.current) initVm();
      executeSingleTick();
    } catch (err) {
      setErrorMsg(err.message);
      setActiveLine(err.line || null);
    }
  }

function handleResetWorld() {
  vmRef.current = null;
  setIsRunning(false);
  setActiveLine(null);
  setErrorMsg('');
  setState((prev) => {
    const next = resetWorldOnly(prev);
    stateRef.current = next;
    return next;
  });
}

function handleResetCharacter() {
  if (!window.confirm('Reset all skills, GP, bank items, quests, and unlocks?')) {
    return;
  }
  vmRef.current = null;
  setIsRunning(false);
  setActiveLine(null);
  setErrorMsg('');
  const fresh = createInitialState();
  stateRef.current = fresh;
  setState(fresh);
}

  function handleLoadPresetCode(preset) {
    handleStop();
    setErrorMsg('');
    setCode(preset);
  }

  async function handleSaveCloud() {
    const cleanName = username.trim() || 'Adventurer';
    const totalLevel = Object.values(state.skills).reduce(
      (sum, xp) => sum + getLevelForXp(xp),
      0
    );
    setStatusMsg('Saving...');
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanName,
          state,
          code,
          totalLevel,
          gp: state.gp,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setStatusMsg(`Saved "${cleanName}" to SQLite!`);
      fetchLeaderboard();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  }

  async function handleLoadCloud() {
    const cleanName = username.trim() || 'Adventurer';
    setStatusMsg('Loading...');
    try {
      const res = await fetch(`/api/save?username=${encodeURIComponent(cleanName)}`);
      const data = await res.json();
      if (!data.save) {
        setStatusMsg(`No save found for "${cleanName}".`);
        return;
      }
      handleStop();
      setState(data.save.state);
      setCode(data.save.code);
      setStatusMsg(`Loaded "${cleanName}"!`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <h1 className="brand-title">⚔️ CodeScape</h1>
          <span className="muted">
            Clock: {tickRateHz} Hz • Pos: ({state.player.x}, {state.player.y})
          </span>
        </div>

        <div className="auth-controls">
          <input
            className="osrs-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Adventurer name"
            maxLength={24}
          />
          <button className="osrs-btn" onClick={handleSaveCloud}>
            💾 Cloud Save
          </button>
          <button className="osrs-btn" onClick={handleLoadCloud}>
            📂 Load Save
          </button>
          {statusMsg && <span className="gold-text">{statusMsg}</span>}
        </div>
      </header>

      <section className="workspace-grid">
        <CodeEditor
          code={code}
          onChange={setCode}
          activeLine={activeLine}
          errorMsg={errorMsg}
          isRunning={isRunning}
          onRun={handleRun}
          onStop={handleStop}
          onStep={handleStep}
          onResetWorld={handleResetWorld}
          onResetCharacter={handleResetCharacter}
        />

        <div className="center-column">
          <GameCanvas state={state} />
          <div className="chat-box">
            {state.logs.map((line, i) => (
              <div key={i} className="chat-line">
                {line}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
        </div>

        <SidePanels
          state={state}
          onSellBank={() =>
            setState((prev) => applyGameAction(prev, { type: 'SELL_ALL_BANK' }).state)
          }
          onBuyUpgrade={(id) =>
            setState((prev) => applyGameAction(prev, { type: 'BUY_UPGRADE', id }).state)
          }
          onClaimQuest={(id) =>
            setState((prev) => applyGameAction(prev, { type: 'CLAIM_QUEST', id }).state)
          }
          onLoadPresetCode={handleLoadPresetCode}
          leaderboard={leaderboard}
          onRefreshLeaderboard={fetchLeaderboard}
        />
      </section>
    </main>
  );
}