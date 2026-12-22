import { useId, useState, type FormEvent } from 'react';
import {
  FFA_MAX_PLAYERS,
  FFA_MIN_PLAYERS,
  FFA_TARGET_DEFAULT,
  FFA_TARGET_OPTIONS,
  NAME_MAX_LENGTH,
  TEAM_MAX_PLAYERS,
  TEAM_MIN_PLAYERS,
  TEAM_TARGET_DEFAULT,
  TEAM_TARGET_OPTIONS,
} from '../../config';
import { validateSetup, type GameSetup } from '../../game';
import { Backglass } from '../components/Backglass';
import { Flipper, Table } from '../components/Controls';
import { Icon } from '../icons';
import { TEAM_ACCENTS } from '../scores';

function PlayerList({
  players,
  onChange,
  max,
  groupLabel,
}: {
  players: string[];
  onChange: (p: string[]) => void;
  max: number;
  groupLabel: string;
}) {
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const inputId = useId();
  const full = players.length >= max;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name) {
      setNote('Type a name first.');
      return;
    }
    if (players.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setNote(`"${name}" is already playing. Add a last initial to tell them apart.`);
      return;
    }
    onChange([...players, name]);
    setDraft('');
    setNote('');
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= players.length) return;
    const next = [...players];
    [next[i], next[j]] = [next[j] as string, next[i] as string];
    onChange(next);
  };

  return (
    <div className="player-list">
      {players.length > 0 ? (
        <ol className="players" aria-label={groupLabel}>
          {players.map((p, i) => (
            <li key={p} className="player-row">
              <span className="player-seat" aria-hidden="true">
                {i + 1}
              </span>
              <span className="player-name">{p}</span>
              <span className="player-tools">
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p} up`}>
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => move(i, 1)}
                  disabled={i === players.length - 1}
                  aria-label={`Move ${p} down`}
                >
                  <Icon name="down" />
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger"
                  onClick={() => onChange(players.filter((_, k) => k !== i))}
                  aria-label={`Remove ${p}`}
                >
                  <Icon name="close" />
                </button>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty">No players yet. Add the first name below.</p>
      )}
      <form className="add-row" onSubmit={add}>
        <label htmlFor={inputId} className="sr-only">
          New player name for {groupLabel}
        </label>
        <input
          id={inputId}
          className="field-input"
          value={draft}
          maxLength={NAME_MAX_LENGTH}
          placeholder={full ? 'This list is full' : 'Player name'}
          disabled={full}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => {
            setDraft(e.target.value);
            if (note) setNote('');
          }}
        />
        <button type="submit" className="add-btn" disabled={full}>
          <Icon name="plus" />
          <span>Add</span>
        </button>
      </form>
      {note && (
        <p className="field-note" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

function TargetPicker({ options, value, onChange }: { options: readonly number[]; value: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <section className="panel target-picker">
      <h2 className="panel-title" id={id}>
        Play to
      </h2>
      <div role="radiogroup" aria-labelledby={id} className="segments" style={{ ['--n' as string]: options.length }}>
        {options.map((n) => (
          <label key={n} className={`segment${n === value ? ' is-on' : ''}`}>
            <input type="radio" name="target" value={n} checked={n === value} onChange={() => onChange(n)} />
            <span className="segment-num">{n}</span>
            <span className="segment-unit">points</span>
          </label>
        ))}
      </div>
    </section>
  );
}

export function Setup({
  mode,
  hasSaved,
  onBack,
  onStart,
}: {
  mode: 'team' | 'ffa';
  hasSaved: boolean;
  onBack: () => void;
  onStart: (setup: GameSetup) => void;
}) {
  const [teamNames, setTeamNames] = useState<[string, string]>(['Lime', 'Plum']);
  const [teamPlayers, setTeamPlayers] = useState<[string[], string[]]>([[], []]);
  const [ffaPlayers, setFfaPlayers] = useState<string[]>([]);
  const [target, setTarget] = useState(mode === 'team' ? TEAM_TARGET_DEFAULT : FFA_TARGET_DEFAULT);
  const [tried, setTried] = useState(false);

  const setup: GameSetup =
    mode === 'team'
      ? {
          mode: 'team',
          targetScore: target,
          teams: [
            { name: teamNames[0], players: teamPlayers[0] },
            { name: teamNames[1], players: teamPlayers[1] },
          ],
        }
      : { mode: 'ffa', targetScore: target, players: ffaPlayers };
  const errors = validateSetup(setup);

  // Players still needed before a game can start; shown on the disabled Start button.
  const missing =
    mode === 'team'
      ? teamPlayers.reduce((n, p) => n + Math.max(0, TEAM_MIN_PLAYERS - p.length), 0)
      : Math.max(0, FFA_MIN_PLAYERS - ffaPlayers.length);
  const startLabel = missing === 0 ? 'Start game' : `Add ${missing} more player${missing === 1 ? '' : 's'}`;

  const start = () => {
    setTried(true);
    if (errors.length === 0) onStart(setup);
  };

  return (
    <Table label={mode === 'team' ? 'Team Battle setup' : 'Free-for-all setup'} className="screen-setup">
      <Backglass title={mode === 'team' ? 'Team Battle' : 'Free-for-all'} onBack={onBack} compact>
        <p className="backglass-tag">
          {mode === 'team'
            ? 'Two teams of 2 or more. The clue-giver role rotates inside each team.'
            : 'Add 3 to 12 players in seating order. The clue-giver goes round the circle.'}
        </p>
      </Backglass>

      {hasSaved && <p className="panel panel-note">Starting a new game ends the game you have saved.</p>}

      {mode === 'team' ? (
        ([0, 1] as const).map((ti) => (
          <section key={ti} className="panel team-panel" style={{ ['--accent' as string]: TEAM_ACCENTS[ti] }}>
            <label className="team-name">
              <span className="panel-title">Team {ti + 1} name</span>
              <input
                className="field-input field-input-team"
                value={teamNames[ti]}
                maxLength={NAME_MAX_LENGTH}
                autoComplete="off"
                onChange={(e) => {
                  const next = [...teamNames] as [string, string];
                  next[ti] = e.target.value;
                  setTeamNames(next);
                }}
              />
            </label>
            <PlayerList
              players={teamPlayers[ti]}
              max={TEAM_MAX_PLAYERS}
              groupLabel={`${teamNames[ti] || `Team ${ti + 1}`} players`}
              onChange={(p) => {
                const next = [...teamPlayers] as [string[], string[]];
                next[ti] = p;
                setTeamPlayers(next);
              }}
            />
          </section>
        ))
      ) : (
        <section className="panel">
          <h2 className="panel-title">Players, in seating order</h2>
          <PlayerList players={ffaPlayers} onChange={setFfaPlayers} max={FFA_MAX_PLAYERS} groupLabel="Players" />
        </section>
      )}

      <TargetPicker options={mode === 'team' ? TEAM_TARGET_OPTIONS : FFA_TARGET_OPTIONS} value={target} onChange={setTarget} />

      <div className="setup-foot">
        {tried && errors.length > 0 && (
          <ul className="errors" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="flipper-row flipper-row-single flipper-row-pinned">
        <Flipper
          tone="hot"
          icon={missing > 0 ? 'plus' : 'play'}
          className="flipper-wide"
          onClick={start}
          disabled={missing > 0}
        >
          {startLabel}
        </Flipper>
      </div>
    </Table>
  );
}
