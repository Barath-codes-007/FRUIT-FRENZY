import React from 'react';
import { ArrowLeft, Crosshair, Crown, Lock, Scissors, Star } from 'lucide-react';
import { MODIFIER_LABELS, getLevelsForWorld, getWorldById } from '../data/catalog';
import { SaveManager } from '../persistence/SaveManager';
import type { SaveData } from '../types/game';

interface Props {
  worldId: number;
  save: SaveData;
  onBack: () => void;
  onPlayLevel: (levelId: number) => void;
}

export const LevelSelect: React.FC<Props> = ({ worldId, save, onBack, onPlayLevel }) => {
  const world = getWorldById(worldId);
  const levels = getLevelsForWorld(worldId);

  return (
    <main className="ff-page">
      <div
        className="ff-panel"
        style={{
          background: `linear-gradient(145deg, ${world.skyTopHex} 0%, ${world.skyBottomHex} 100%)`,
          marginBottom: 20,
          color: world.themeKey === 'galaxy' || world.themeKey === 'factory' || world.themeKey === 'boss' ? '#FFF8EC' : '#231914',
        }}
      >
        <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
          <ArrowLeft size={18} /> All Worlds
        </button>
        <h1 className="ff-h2">
          World {world.worldId}: {world.name}
        </h1>
        <p style={{ margin: '6px 0 0', opacity: 0.9, fontWeight: 600 }}>{world.description}</p>
      </div>

      <div className="ff-grid-levels">
        {levels.map((level) => {
          const unlocked = SaveManager.isLevelUnlocked(save, level.levelId);
          const prog = save.levelProgress[String(level.levelId)];
          const stars = prog?.stars ?? 0;

          return (
            <button
              key={level.levelId}
              type="button"
              disabled={!unlocked}
              className={`ff-card ff-card-interactive ${!unlocked ? 'ff-card-locked' : ''}`}
              onClick={() => onPlayLevel(level.levelId)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: 14,
                borderColor: level.boss ? '#F5B700' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem' }} className="tabular">
                  {level.worldIndex < 10 ? `0${level.worldIndex}` : level.worldIndex}
                </span>
                {level.boss ? (
                  <span className="ff-chip" style={{ background: '#F5B700', color: '#231914' }}>
                    <Crown size={12} /> Boss
                  </span>
                ) : (
                  <span
                    className="ff-chip"
                    style={{
                      background: level.mode === 'Slice' ? '#DCFCE7' : '#E0F2FE',
                      color: level.mode === 'Slice' ? '#166534' : '#075985',
                    }}
                  >
                    {level.mode === 'Slice' ? <Scissors size={12} /> : <Crosshair size={12} />}
                    {level.mode}
                  </span>
                )}
              </div>

              <div style={{ fontWeight: 800, fontSize: '0.94rem', lineHeight: 1.2 }}>{level.name}</div>

              {level.physicsModifiers.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {level.physicsModifiers.slice(0, 2).map((m) => (
                    <span
                      key={m.type}
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: MODIFIER_LABELS[m.type]?.color ?? '#334155',
                        color: '#FFF8EC',
                      }}
                    >
                      {MODIFIER_LABELS[m.type]?.short ?? m.type}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingTop: 6 }}>
                {unlocked ? (
                  <span style={{ display: 'inline-flex', gap: 2 }}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        size={16}
                        fill={s <= stars ? '#F5B700' : 'transparent'}
                        color={s <= stars ? '#C58800' : '#BFA995'}
                      />
                    ))}
                  </span>
                ) : (
                  <Lock size={15} color="#624D41" />
                )}
                {prog?.bestScore ? (
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--espresso-muted)' }} className="tabular">
                    {prog.bestScore.toLocaleString()}
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
};
