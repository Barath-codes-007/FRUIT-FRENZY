import React from 'react';
import {
  Play,
  Scissors,
  Crosshair,
  Globe2,
  BookOpen,
  ShoppingBag,
  Trophy,
  BarChart3,
  Settings,
  Star,
} from 'lucide-react';
import { getLevelById, getWorldById, spriteUrl } from '../data/catalog';
import type { SaveData, ScreenId } from '../types/game';

interface Props {
  save: SaveData;
  nextLevelId: number;
  totalStars: number;
  maxStars: number;
  claimableCount: number;
  onPlayLevel: (levelId: number) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const MainMenu: React.FC<Props> = ({
  save,
  nextLevelId,
  totalStars,
  maxStars,
  claimableCount,
  onPlayLevel,
  onNavigate,
}) => {
  const nextLevel = getLevelById(nextLevelId);
  const nextWorld = getWorldById(nextLevel.worldId);
  const clearedCount = Object.values(save.levelProgress).filter((p) => p.cleared).length;

  return (
    <main className="ff-page">
      <section className="ff-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22, alignItems: 'center', marginBottom: 22 }}>
        <div>
          <span className="ff-chip" style={{ background: nextWorld.skyBottomHex, marginBottom: 10 }}>
            World {nextWorld.worldId} • {nextWorld.name}
          </span>
          <h1 className="ff-h2" style={{ fontSize: 'clamp(1.7rem, 4vw, 2.6rem)' }}>
            Level {nextLevel.levelId}: {nextLevel.name}
          </h1>
          <p className="ff-subtitle">
            {nextLevel.mode} mode • {nextLevel.objectiveType} • Best score{' '}
            <strong className="tabular">{(save.levelProgress[String(nextLevel.levelId)]?.bestScore ?? 0).toLocaleString()}</strong>
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
            <button type="button" className="ff-btn ff-btn-primary ff-btn-lg" onClick={() => onPlayLevel(nextLevel.levelId)}>
              <Play size={20} fill="currentColor" /> CONTINUE
            </button>
            <button type="button" className="ff-btn ff-btn-cream" onClick={() => onNavigate('modes')}>
              Choose Mode
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <img
            src={spriteUrl(nextLevel.boss ? nextLevel.boss.meshName : nextLevel.mode === 'Shooter' ? 'Launcher_Orchard' : 'Fruit_Watermelon_HalfL')}
            alt=""
            width={136}
            height={136}
            style={{ filter: 'drop-shadow(0 14px 18px rgba(35,25,20,0.2))' }}
          />
          <div className="ff-card" style={{ minWidth: 130, textAlign: 'center', padding: 14 }}>
            <Star size={24} fill="#F5B700" color="#C58800" />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 }} className="tabular">
              {totalStars}/{maxStars}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--espresso-muted)', fontWeight: 700 }}>
              {clearedCount} Cleared
            </div>
          </div>
        </div>
      </section>

      <div className="ff-grid-3">
        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('modes')}>
          <div style={{ display: 'flex', gap: 8 }}>
            <Scissors size={22} color="#3BA632" />
            <Crosshair size={22} color="#0EA5E9" />
          </div>
          <h2 className="ff-h3" style={{ marginTop: 10 }}>Game Modes</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>Jump into Fruit Slice or Fruit Shooter levels.</p>
        </button>

        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('worlds')}>
          <Globe2 size={22} color="#FF7A1A" />
          <h2 className="ff-h3" style={{ marginTop: 10 }}>World Map</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>6 handcrafted worlds &amp; 66 arcade levels.</p>
        </button>

        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('codex')}>
          <BookOpen size={22} color="#C58800" />
          <h2 className="ff-h3" style={{ marginTop: 10 }}>Fruit Codex</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>Inspect all 19 fruits &amp; sliced cross-sections.</p>
        </button>

        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('shop')}>
          <ShoppingBag size={22} color="#7C3AED" />
          <h2 className="ff-h3" style={{ marginTop: 10 }}>Shop &amp; Skins</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>Unlock fruit finishes, blade trails &amp; cannons.</p>
        </button>

        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('achievements')} style={{ position: 'relative' }}>
          <Trophy size={22} color="#E11D48" />
          {claimableCount > 0 && (
            <span className="ff-chip" style={{ position: 'absolute', top: 14, right: 14, background: '#E11D48', color: '#FFF8EC' }}>
              {claimableCount} Ready
            </span>
          )}
          <h2 className="ff-h3" style={{ marginTop: 10 }}>Achievements</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>Claim daily challenges &amp; lifetime rewards.</p>
        </button>

        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('stats')}>
          <BarChart3 size={22} color="#0EA5E9" />
          <h2 className="ff-h3" style={{ marginTop: 10 }}>Statistics</h2>
          <p className="ff-subtitle" style={{ fontSize: '0.86rem' }}>Slices, crits, shooter accuracy &amp; bosses.</p>
        </button>
      </div>

      <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="ff-btn ff-btn-cream" onClick={() => onNavigate('settings')}>
          <Settings size={18} /> Settings &amp; Save Backup
        </button>
      </div>
    </main>
  );
};
