import React from 'react';
import { ArrowLeft, Lock, Star } from 'lucide-react';
import { WORLDS, getLevelsForWorld, spriteUrl } from '../data/catalog';
import { SaveManager } from '../persistence/SaveManager';
import type { SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
  onSelectWorld: (worldId: number) => void;
}

const WORLD_EMBLEM: Record<number, string> = {
  1: 'Fruit_Apple_Whole',
  2: 'Fruit_Pineapple_Whole',
  3: 'Prop_BounceBumper',
  4: 'Fruit_DragonFruit_Whole',
  5: 'Prop_SteelShield',
  6: 'Boss_MegaWatermelon',
};

export const WorldSelect: React.FC<Props> = ({ save, onBack, onSelectWorld }) => {
  const totalStars = SaveManager.getTotalStars(save);

  return (
    <main className="ff-page">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Select World</h1>
          <p className="ff-subtitle">Earn stars to unlock new physics worlds, obstacles &amp; giant bosses.</p>
        </div>
        <div className="ff-stat-pill" style={{ padding: '10px 16px', fontSize: '1rem' }}>
          <Star size={18} fill="#F5B700" color="#C58800" /> {totalStars} Stars
        </div>
      </div>

      <div className="ff-grid-3">
        {WORLDS.map((world) => {
          const unlocked = SaveManager.isWorldUnlocked(save, world.worldId);
          const levels = getLevelsForWorld(world.worldId);
          const maxWorldStars = levels.length * 3;
          const earned = levels.reduce((sum, l) => sum + (save.levelProgress[String(l.levelId)]?.stars ?? 0), 0);
          const pct = Math.round((earned / Math.max(1, maxWorldStars)) * 100);

          return (
            <button
              key={world.worldId}
              type="button"
              disabled={!unlocked}
              className={`ff-card ff-card-interactive ${!unlocked ? 'ff-card-locked' : ''}`}
              onClick={() => onSelectWorld(world.worldId)}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden', padding: 0 }}
            >
              <div
                style={{
                  background: `linear-gradient(155deg, ${world.skyTopHex} 0%, ${world.skyBottomHex} 100%)`,
                  padding: '20px 18px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <span className="ff-chip" style={{ background: 'rgba(255,248,236,0.9)' }}>
                    World {world.worldId}
                  </span>
                  <h2
                    className="ff-h3"
                    style={{
                      marginTop: 8,
                      color: world.themeKey === 'galaxy' || world.themeKey === 'factory' || world.themeKey === 'boss' ? '#FFF8EC' : '#231914',
                    }}
                  >
                    {world.name}
                  </h2>
                </div>
                <img
                  src={spriteUrl(WORLD_EMBLEM[world.worldId] ?? 'Fruit_Apple_Whole')}
                  alt=""
                  width={76}
                  height={76}
                  style={{ filter: 'drop-shadow(0 8px 12px rgba(0,0,0,0.28))' }}
                />
              </div>

              <div style={{ padding: '0 18px 18px', display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
                <p className="ff-subtitle" style={{ margin: 0, fontSize: '0.84rem' }}>{world.description}</p>
                {unlocked ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 800 }}>
                      <span>{levels.length} Levels</span>
                      <span className="tabular">
                        <Star size={13} fill="#F5B700" color="#C58800" style={{ verticalAlign: -2 }} /> {earned}/{maxWorldStars}
                      </span>
                    </div>
                    <div className="ff-progress-track">
                      <div className="ff-progress-fill" style={{ width: `${pct}%`, background: world.accentHex }} />
                    </div>
                  </>
                ) : (
                  <div className="ff-chip" style={{ alignSelf: 'flex-start', background: '#231914', color: '#FFF8EC' }}>
                    <Lock size={13} /> Needs {world.starsRequired} Stars
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
};
