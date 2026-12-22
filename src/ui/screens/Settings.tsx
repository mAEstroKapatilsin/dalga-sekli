import { useState } from 'react';
import { Backglass } from '../components/Backglass';
import { RailButton, Slider, Table, Toggle } from '../components/Controls';
import { useSettings } from '../settings';

export function SettingsScreen({
  hasGame,
  onBack,
  onAbandon,
  onHowTo,
}: {
  hasGame: boolean;
  onBack: () => void;
  onAbandon: () => void;
  onHowTo: () => void;
}) {
  const { settings, update } = useSettings();
  const [confirm, setConfirm] = useState(false);
  const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;

  return (
    <Table label="Settings" className="screen-settings">
      <Backglass title="Settings" onBack={onBack} compact />
      <section className="panel">
        <Toggle
          label="Vibration"
          hint={canVibrate ? 'Ticks as the needle moves, buzz on the reveal.' : 'This phone or browser does not support vibration.'}
          checked={settings.haptics}
          onChange={(v) => update({ haptics: v })}
        />
        <Toggle label="Music" hint="Lounge music while you play." checked={settings.music} onChange={(v) => update({ music: v })} />
        <Slider
          label="Music volume"
          value={settings.musicVolume}
          disabled={!settings.music}
          onChange={(v) => update({ musicVolume: v })}
        />
        <Toggle label="Sound effects" hint="Clicks and reveal chimes." checked={settings.sound} onChange={(v) => update({ sound: v })} />
        <Toggle
          label="Reduce motion"
          hint="No lamp chases or rolling reels; screens switch instantly. Also follows your phone setting."
          checked={settings.reducedMotion}
          onChange={(v) => update({ reducedMotion: v })}
        />
      </section>

      <RailButton icon="help" onClick={onHowTo}>
        How to play
      </RailButton>

      {hasGame && (
        <section className="danger-zone" aria-label="Current game">
          {!confirm ? (
            <RailButton tone="danger" icon="trash" onClick={() => setConfirm(true)}>
              Abandon game
            </RailButton>
          ) : (
            <div className="panel confirm" role="alert">
              <p>End this game for everyone? The scores will be lost.</p>
              <div className="confirm-row">
                <RailButton onClick={() => setConfirm(false)}>Keep playing</RailButton>
                <RailButton tone="danger" icon="trash" onClick={onAbandon}>
                  Yes, end it
                </RailButton>
              </div>
            </div>
          )}
        </section>
      )}

      <RailButton tone="lit" icon="back" onClick={onBack}>
        {hasGame ? 'Back to the game' : 'Back'}
      </RailButton>
    </Table>
  );
}
