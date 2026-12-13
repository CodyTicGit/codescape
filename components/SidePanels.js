'use client';

import { useState } from 'react';
import { ITEMS, UPGRADES, QUESTS, getLevelForXp, XP_TABLE } from '@/engine/constants';

const EXAMPLE_SCRIPTS = [
  {
    title: 'Starter: Chop & Bank (No Unlocks)',
    code: `for i in range(3):
    move("east")
    move("east")
    harvest()
    move("west")
    move("west")
    bank()`,
  },
  {
    title: 'Bronze Smelter Loop (Needs while + if)',
    code: `while True:
    for i in range(4):
        move("east")
    move("south")
    if get_tile() == "copper_rock":
        harvest()
    move("south")
    if get_tile() == "tin_rock":
        harvest()
    for i in range(4):
        move("west")
    smelt()
    move("north")
    move("north")
    bank()`,
  },
  {
    title: 'Full Lumbridge Showcase (def + if/elif + while)',
    code: `# Automates Mining, Smelting, Combat, Cooking & Banking
def mine_and_smelt():
    for i in range(4):
        move("east")
    move("south")
    if get_tile() == "copper_rock":
        harvest()
    move("south")
    if get_tile() == "tin_rock":
        harvest()
    for i in range(4):
        move("west")
    if count("copper_ore") > 0 and count("tin_ore") > 0:
        smelt()

def hunt_and_cook():
    move("south")
    move("south")
    for i in range(3):
        move("east")
    if get_tile() == "cow":
        harvest()
    for i in range(3):
        move("west")
    if get_tile() == "campfire" and count("raw_beef") > 0:
        cook()
    for i in range(4):
        move("north")
    bank()

while True:
    mine_and_smelt()
    hunt_and_cook()`,
  },
];

export default function SidePanels({
  state,
  onSellBank,
  onBuyUpgrade,
  onClaimQuest,
  onLoadPresetCode,
  leaderboard,
  onRefreshLeaderboard,
}) {
  const [tab, setTab] = useState('skills');

  const skillEntries = Object.entries(state.skills);
  const totalLevel = skillEntries.reduce((sum, [, xp]) => sum + getLevelForXp(xp), 0);
  const bagCount = Object.values(state.inventory).reduce((s, n) => s + n, 0);

  return (
    <div className="osrs-panel side-panel">
      <div className="tab-bar">
        {['skills', 'bank', 'quests', 'tech', 'ranks', 'docs'].map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => {
              setTab(t);
              if (t === 'ranks') onRefreshLeaderboard();
            }}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {tab === 'skills' && (
          <div>
            <div className="stat-summary">
              <span>Total Level: <strong>{totalLevel}</strong></span>
              <span>GP: <strong className="gold-text">{state.gp}</strong></span>
            </div>
            <div className="skills-grid">
              {skillEntries.map(([skill, xp]) => {
                const lvl = getLevelForXp(xp);
                const nextXp = lvl < 99 ? XP_TABLE[lvl + 1] : XP_TABLE[99];
                return (
                  <div key={skill} className="skill-card">
                    <div className="skill-title">{skill.toUpperCase()}</div>
                    <div className="skill-lvl">{lvl} / 99</div>
                    <div className="skill-xp">{xp} / {nextXp} XP</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'bank' && (
          <div>
            <h4>Backpack ({bagCount} / {state.bagCapacity})</h4>
            {Object.keys(state.inventory).length === 0 ? (
              <p className="muted">Empty backpack.</p>
            ) : (
              <ul className="item-list">
                {Object.entries(state.inventory).map(([k, qty]) => (
                  <li key={k}>
                    {ITEMS[k]?.name || k}: <strong>{qty}</strong>
                  </li>
                ))}
              </ul>
            )}

            <hr className="osrs-hr" />
            <div className="row-between">
              <h4>Lumbridge Bank</h4>
              <button className="osrs-btn" onClick={onSellBank}>
                Sell All for GP
              </button>
            </div>
            {Object.keys(state.bank).length === 0 ? (
              <p className="muted">No items banked yet.</p>
            ) : (
              <ul className="item-list">
                {Object.entries(state.bank).map(([k, qty]) => (
                  <li key={k}>
                    {ITEMS[k]?.name || k}: <strong>{qty}</strong>{' '}
                    <span className="muted">({(ITEMS[k]?.value || 1) * qty} GP)</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {tab === 'quests' && (
          <div className="stack">
            {QUESTS.map((q) => {
              const done = state.completedQuests.includes(q.id);
              const ready = !done && q.requirement(state);
              return (
                <div key={q.id} className="card-item">
                  <div className="row-between">
                    <strong className={done ? 'done-text' : 'gold-text'}>{q.title}</strong>
                    <span className="muted">Reward: {q.rewardText}</span>
                  </div>
                  <p>{q.desc}</p>
                  {done ? (
                    <span className="badge-done">Completed</span>
                  ) : (
                    <button
                      className="osrs-btn"
                      disabled={!ready}
                      onClick={() => onClaimQuest(q.id)}
                    >
                      {ready ? 'Claim Reward' : 'In Progress'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'tech' && (
          <div className="stack">
            <div className="stat-summary">
              <span>Available Coins: <strong className="gold-text">{state.gp} GP</strong></span>
            </div>
            {UPGRADES.map((u) => {
              const owned = state.unlocked.includes(u.id);
              return (
                <div key={u.id} className="card-item">
                  <div className="row-between">
                    <strong>{u.name}</strong>
                    <span className="gold-text">{u.costGp} GP</span>
                  </div>
                  <p>{u.desc}</p>
                  {owned ? (
                    <span className="badge-done">Unlocked</span>
                  ) : (
                    <button
                      className="osrs-btn"
                      disabled={state.gp < u.costGp}
                      onClick={() => onBuyUpgrade(u.id)}
                    >
                      Unlock ({u.costGp} GP)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'ranks' && (
          <div>
            <div className="row-between">
              <h4>High Scores (Supabase Live)</h4>
              <button className="osrs-btn" onClick={onRefreshLeaderboard}>
                Refresh
              </button>
            </div>
            <table className="rank-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Adventurer</th>
                  <th>Total Lvl</th>
                  <th>GP</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      Save your progress to post the first score!
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((row, i) => (
                    <tr key={row.username}>
                      <td>{i + 1}</td>
                      <td>{row.username}</td>
                      <td>{row.total_level}</td>
                      <td className="gold-text">{row.gp}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'docs' && (
          <div className="stack">
            <div className="card-item">
              <strong className="gold-text">Built-in Python API</strong>
              <ul className="item-list" style={{ gridTemplateColumns: '1fr' }}>
                <li><code>move(&quot;north&quot;|&quot;south&quot;|&quot;east&quot;|&quot;west&quot;)</code></li>
                <li><code>harvest()</code> — Gather tree, rock, wheat, cow, fish</li>
                <li><code>smelt()</code> — Smelt bars on Furnace (0, 2)</li>
                <li><code>cook()</code> — Cook shrimp/beef on Campfire (0, 4)</li>
                <li><code>bank()</code> — Deposit bag on Bank (0, 0)</li>
                <li><code>get_tile()</code>, <code>count(item)</code>, <code>bag_full()</code></li>
                <li><code>get_x()</code>, <code>get_y()</code>, <code>print(msg)</code></li>
              </ul>
            </div>

            {EXAMPLE_SCRIPTS.map((ex) => (
              <div key={ex.title} className="card-item">
                <div className="row-between">
                  <strong>{ex.title}</strong>
                  <button
                    className="osrs-btn"
                    onClick={() => onLoadPresetCode(ex.code)}
                  >
                    Load Script
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}