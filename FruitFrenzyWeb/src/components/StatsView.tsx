import React from 'react';
import { ArrowLeft, Coins, Crown, Crosshair, Flame, Scissors, Star, Timer } from 'lucide-react';
import { LEVELS, STANDARD_FRUITS } from '../data/catalog';
import { SaveManager } from '../persistence/SaveManager';
import type { SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
}

export const StatsView: React.FC<Props> = ({ save, onBack }) => {
  const s = save.stats;
  const totalStars = SaveManager.getTotalStars(save);
  const accuracy = s.totalShotsFired > 0 ? Math.round((s.totalHits / s.totalShotsFired) * 100) : 0;
  const mins = Math.floor(s.totalPlaySeconds / 60);
  const discovered = STANDARD_FRUITS.filter((f) => save.discoveredFruits.includes(f.id)).length;

  const cards = [
    { label: 'Total Slices', value: s.totalSlices.toLocaleString(), icon: Scissors, color: '#3BA632' },
    { label: 'Critical Center Cuts', value: s.totalCriticals.toLocaleString(), icon: Flame, color: '#FF7A1A' },
    { label: 'Shooter Hits', value: s.totalHits.toLocaleString(), icon: Crosshair, color: '#0EA5E9' },
    { label: 'Shooter Accuracy', value: s.totalShotsFired > 0 ? `${accuracy}%` : '—', icon: Crosshair, color: '#0284C7' },
    { label: 'Best Combo', value: `${s.bestCombo}×`, icon: Flame, color: '#E11D48' },
    { label: 'Total Stars', value: `${totalStars} / ${LEVELS.length * 3}`, icon: Star, color: '#C58800' },
    { label: 'Bosses Defeated', value: `${s.bossesDefeated.length} / 3`, icon: Crown, color: '#F5B700' },
    { label: 'Lifetime Coins', value: s.lifetimeCoins.toLocaleString(), icon: Coins, color: '#C58800' },
    { label: 'Play Time', value: mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`, icon: Timer, color: '#624D41' },
  ];

  return (
    <main className="ff-page ff-page-narrow">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Player Statistics</h1>
          <p className="ff-subtitle">Saved locally in your browser with automatic backup &amp; versioning.</p>
        </div>
      </div>

      <div className="ff-grid-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="ff-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Icon size={20} color={c.color} aria-hidden="true" />
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem', fontWeight: 800 }} className="tabular">
                {c.value}
              </div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>{c.label}</div>
            </div>
          );
        })}
      </div>

      <div className="ff-panel" style={{ marginTop: 20 }}>
        <h2 className="ff-h3" style={{ marginBottom: 12 }}>Collection &amp; Mastery</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700, marginBottom: 5 }}>
              <span>Fruits Discovered</span>
              <span className="tabular">{discovered} / {STANDARD_FRUITS.length}</span>
            </div>
            <div className="ff-progress-track">
              <div className="ff-progress-fill" style={{ width: `${Math.round((discovered / STANDARD_FRUITS.length) * 100)}%` }} />
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700, marginBottom: 5 }}>
              <span>Levels Cleared</span>
              <span className="tabular">{Object.values(save.levelProgress).filter((p) => p.cleared).length} / {LEVELS.length}</span>
            </div>
            <div className="ff-progress-track">
              <div className="ff-progress-fill" style={{ width: `${Math.round((Object.values(save.levelProgress).filter((p) => p.cleared).length / LEVELS.length) * 100)}%`, background: 'linear-gradient(90deg, #FF7A1A 0%, #F5B700 100%)' }} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
