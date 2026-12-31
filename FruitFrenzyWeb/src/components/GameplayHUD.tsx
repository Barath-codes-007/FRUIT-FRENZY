import React from 'react';
import {
  Clock,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Snowflake,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { MODIFIER_LABELS } from '../data/catalog';
import type { HudSnapshot, ProjectileType } from '../types/game';

interface Props {
  hud: HudSnapshot;
  muted: boolean;
  fullscreen: boolean;
  showFps: boolean;
  onPause: () => void;
  onSelectAmmo: (ammo: ProjectileType) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

const AMMO_OPTIONS: Array<{ type: ProjectileType; label: string; key: string; emoji: string }> = [
  { type: 'Standard', label: 'Std', key: '1', emoji: '🍎' },
  { type: 'Split', label: 'Split', key: '2', emoji: '🍒' },
  { type: 'Piercing', label: 'Pierce', key: '3', emoji: '🍋' },
  { type: 'Explosive', label: 'Blast', key: '4', emoji: '🍊' },
  { type: 'Freeze', label: 'Frost', key: '5', emoji: '❄️' },
];

export const GameplayHUD: React.FC<Props> = ({
  hud,
  muted,
  fullscreen,
  showFps,
  onPause,
  onSelectAmmo,
  onToggleMute,
  onToggleFullscreen,
}) => {
  const showLives = hud.objectiveType === 'Endless' || hud.objectiveType === 'SurviveTime' || hud.activeModifiers.includes('Survival');

  return (
    <div className="ff-hud" aria-live="polite">
      <div className="ff-hud-top">
        <div className="ff-hud-cluster">
          <div className="ff-hud-pill">
            <span className="ff-hud-score">{hud.score.toLocaleString()}</span>
          </div>

          {!hud.boss && hud.objectiveType !== 'Endless' && hud.objectiveType !== 'SurviveTime' && (
            <div className="ff-hud-pill" title="Objective progress">
              <Target size={16} color="#58C94E" />
              <span>
                {Math.min(hud.progress, hud.targetCount)}/{hud.targetCount}
              </span>
            </div>
          )}

          {hud.objectiveType !== 'Endless' && (
            <div className="ff-hud-pill" style={{ color: hud.timeRemaining <= 10 ? '#FB7185' : '#FFF8EC' }}>
              <Clock size={16} />
              <span>{Math.ceil(hud.timeRemaining)}s</span>
            </div>
          )}

          {showLives && (
            <div className="ff-hud-pill" aria-label={`${hud.lives} lives remaining`}>
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  size={16}
                  fill={i < hud.lives ? '#E11D48' : 'transparent'}
                  color={i < hud.lives ? '#E11D48' : '#9E8B7E'}
                />
              ))}
            </div>
          )}

          {hud.mode === 'Shooter' && (
            <div className="ff-hud-pill" style={{ color: hud.ammo <= 3 ? '#FB7185' : '#FDE047' }}>
              <span>Ammo {hud.ammo}</span>
            </div>
          )}
        </div>

        <div className="ff-hud-cluster">
          {hud.freezeRemaining > 0 && (
            <div className="ff-hud-pill" style={{ borderColor: '#38BDF8', color: '#BAE6FD' }}>
              <Snowflake size={15} /> {hud.freezeRemaining.toFixed(1)}s
            </div>
          )}
          {hud.rainbowRemaining > 0 && (
            <div className="ff-hud-pill" style={{ borderColor: '#EC4899', color: '#FBCFE8' }}>
              <Sparkles size={15} /> 2× {hud.rainbowRemaining.toFixed(1)}s
            </div>
          )}
          {Math.abs(hud.windX) > 4 && (
            <div className="ff-hud-pill" style={{ color: '#BAE6FD' }}>
              <Wind size={15} /> {hud.windX > 0 ? '→' : '←'}
            </div>
          )}
          <button
            type="button"
            className="ff-hud-pill"
            style={{ cursor: 'pointer', padding: '7px 10px' }}
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            type="button"
            className="ff-hud-pill ff-hide-mobile"
            style={{ cursor: 'pointer', padding: '7px 10px' }}
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button
            type="button"
            className="ff-hud-pill"
            style={{ cursor: 'pointer', padding: '7px 11px', background: '#FF7A1A', borderColor: '#FFF8EC' }}
            onClick={onPause}
            aria-label="Pause game"
          >
            <Pause size={18} fill="currentColor" />
          </button>
        </div>
      </div>

      {hud.combo >= 2 && (
        <div
          className="ff-combo-badge"
          style={{
            background: hud.combo >= 8 ? '#F5B700' : hud.combo >= 5 ? '#E11D48' : hud.combo >= 3 ? '#FF7A1A' : '#3BA632',
          }}
        >
          {hud.combo}× COMBO • {hud.multiplier}× PTS
        </div>
      )}

      {hud.boss && (
        <div className="ff-boss-bar">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 800 }}>
            <span>{hud.boss.name}</span>
            <span className="tabular">
              Phase {hud.boss.phase} • {hud.boss.hp}/{hud.boss.maxHp}
            </span>
          </div>
          <div className="ff-boss-track">
            <div className="ff-boss-fill" style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }} />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {hud.activeModifiers.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'center' }}>
            {hud.activeModifiers.map((m) => (
              <span
                key={m}
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: MODIFIER_LABELS[m]?.color ?? '#334155',
                  color: '#FFF8EC',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                }}
              >
                {MODIFIER_LABELS[m]?.label ?? m}
              </span>
            ))}
          </div>
        )}

        {hud.mode === 'Shooter' && (
          <div className="ff-ammo-dock" role="group" aria-label="Projectile ammo selector">
            {AMMO_OPTIONS.map((a) => (
              <button
                key={a.type}
                type="button"
                className={`ff-ammo-btn ${hud.selectedAmmo === a.type ? 'is-active' : ''}`}
                onClick={() => onSelectAmmo(a.type)}
              >
                <span style={{ fontSize: '1rem', lineHeight: 1 }} aria-hidden="true">{a.emoji}</span>
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        )}

        {showFps && (
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FFF8EC', background: 'rgba(35,25,20,0.75)', padding: '2px 8px', borderRadius: 999 }} className="tabular">
            {hud.fps} FPS • {hud.rendererName} • {hud.qualityActive}
          </div>
        )}
      </div>
    </div>
  );
};
