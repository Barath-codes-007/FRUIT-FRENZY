import React from 'react';
import { ArrowLeft, Crosshair, Play, Scissors } from 'lucide-react';
import { LEVELS, spriteUrl } from '../data/catalog';
import type { GameMode, SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
  onSelectMode: (mode: GameMode) => void;
  onBrowseWorlds: () => void;
}

export const ModeSelect: React.FC<Props> = ({ save, onBack, onSelectMode, onBrowseWorlds }) => {
  const sliceCount = LEVELS.filter((l) => l.mode === 'Slice').length;
  const shooterCount = LEVELS.filter((l) => l.mode === 'Shooter').length;

  return (
    <main className="ff-page ff-page-narrow">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Select Arcade Mode</h1>
          <p className="ff-subtitle">Two full physics-driven gameplay modes across all 6 worlds.</p>
        </div>
        <button type="button" className="ff-btn ff-btn-cream" onClick={onBrowseWorlds}>
          Browse All Worlds
        </button>
      </div>

      <div className="ff-grid-2">
        <div className="ff-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="ff-chip" style={{ background: '#DCFCE7', color: '#166534' }}>Mode A</span>
            <span className="ff-chip tabular">{sliceCount} Levels</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '8px 0' }}>
            <img src={spriteUrl('Fruit_Watermelon_HalfL')} alt="Sliced watermelon left" width={92} height={92} />
            <img src={spriteUrl('Fruit_Watermelon_HalfR')} alt="Sliced watermelon right" width={92} height={92} />
          </div>
          <h2 className="ff-h2">Fruit Slice</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.9rem', margin: 0 }}>
            Swipe or drag through flying fruit for swept zero-tunnel cuts, critical centerlines,
            split cross-section halves, special powers, and escalating combos.
          </p>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>
            Total Slices: <span className="tabular">{save.stats.totalSlices.toLocaleString()}</span> • Best Combo:{' '}
            <span className="tabular">{save.stats.bestCombo}×</span>
          </div>
          <button type="button" className="ff-btn ff-btn-lime ff-btn-lg" onClick={() => onSelectMode('Slice')} style={{ marginTop: 'auto' }}>
            <Play size={20} fill="currentColor" /> PLAY SLICE
          </button>
        </div>

        <div className="ff-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="ff-chip" style={{ background: '#E0F2FE', color: '#075985' }}>Mode B</span>
            <span className="ff-chip tabular">{shooterCount} Levels</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '8px 0' }}>
            <img src={spriteUrl('Launcher_Orchard')} alt="Orchard launcher" width={92} height={92} />
            <img src={spriteUrl('Prop_BounceBumper')} alt="Bounce bumper" width={72} height={72} />
          </div>
          <h2 className="ff-h2">Fruit Shooter</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.9rem', margin: 0 }}>
            Aim with real ballistic arc prediction across wind &amp; gravity modifiers. Switch between
            Standard, Split, Piercing, Explosive, and Freeze projectiles to shatter targets &amp; bosses.
          </p>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>
            Total Hits: <span className="tabular">{save.stats.totalHits.toLocaleString()}</span> • Accuracy:{' '}
            <span className="tabular">
              {save.stats.totalShotsFired > 0
                ? `${Math.round((save.stats.totalHits / save.stats.totalShotsFired) * 100)}%`
                : '—'}
            </span>
          </div>
          <button type="button" className="ff-btn ff-btn-frost ff-btn-lg" onClick={() => onSelectMode('Shooter')} style={{ marginTop: 'auto' }}>
            <Crosshair size={20} /> PLAY SHOOTER
          </button>
        </div>
      </div>

      <div className="ff-card" style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.88rem' }}>
          <Scissors size={16} color="#3BA632" /> Desktop: Mouse drag / click + keys 1–5 for ammo, P/Esc to pause, F for fullscreen.
        </div>
      </div>
    </main>
  );
};
