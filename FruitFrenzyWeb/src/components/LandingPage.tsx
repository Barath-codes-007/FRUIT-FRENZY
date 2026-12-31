import React from 'react';
import {
  Play,
  Crosshair,
  Scissors,
  Globe2,
  BookOpen,
  ShoppingBag,
  Trophy,
  BarChart3,
  MonitorSmartphone,
} from 'lucide-react';
import { LEVELS, STANDARD_FRUITS, WORLDS, spriteUrl } from '../data/catalog';
import type { ScreenId } from '../types/game';

interface Props {
  onPlayNow: () => void;
  onQuickMode: (mode: 'Slice' | 'Shooter') => void;
  onNavigate: (screen: ScreenId) => void;
}

export const LandingPage: React.FC<Props> = ({ onPlayNow, onQuickMode, onNavigate }) => {
  return (
    <main className="ff-page">
      <section className="ff-hero">
        <div>
          <span className="ff-chip" style={{ background: '#FFF8EC', marginBottom: 14 }}>
            <MonitorSmartphone size={13} aria-hidden="true" /> Instant Browser Arcade
          </span>
          <h1 className="ff-hero-title">
            FRUIT
            <span>FRENZY</span>
          </h1>
          <p className="ff-subtitle" style={{ fontSize: 'clamp(1.02rem, 1.8vw, 1.24rem)', marginTop: 14 }}>
            Slice it. Shoot it. Master the chaos. Play directly in any modern browser on Windows,
            Mac, iPhone, iPad, or Android — zero downloads, instant action.
          </p>

          <div className="ff-hero-cta-row">
            <button type="button" className="ff-btn ff-btn-primary ff-btn-lg" onClick={onPlayNow}>
              <Play size={22} fill="currentColor" aria-hidden="true" />
              PLAY NOW
            </button>
            <button
              type="button"
              className="ff-btn ff-btn-cream ff-btn-lg"
              onClick={() => onNavigate('menu')}
            >
              Arcade Hub
            </button>
          </div>

          <div className="ff-hero-cta-row" style={{ marginTop: 14 }}>
            <button type="button" className="ff-btn ff-btn-lime" onClick={() => onQuickMode('Slice')}>
              <Scissors size={18} aria-hidden="true" /> Quick Slice
            </button>
            <button type="button" className="ff-btn ff-btn-frost" onClick={() => onQuickMode('Shooter')}>
              <Crosshair size={18} aria-hidden="true" /> Quick Shooter
            </button>
          </div>
        </div>

        <div className="ff-hero-stage" aria-hidden="true">
          <div className="ff-hero-plate">
            <img className="ff-hero-fruit f1" src={spriteUrl('Fruit_Watermelon_HalfL')} alt="" />
            <img className="ff-hero-fruit f2" src={spriteUrl('Fruit_Pineapple_Whole')} alt="" />
            <img className="ff-hero-fruit f3" src={spriteUrl('Fruit_DragonFruit_Whole')} alt="" />
            <img className="ff-hero-fruit f4" src={spriteUrl('Fruit_Orange_Whole')} alt="" />
            <img className="ff-hero-fruit f5" src={spriteUrl('Launcher_Orchard')} alt="" />
          </div>
        </div>
      </section>

      <section className="ff-feature-strip" aria-label="Game highlights">
        <div className="ff-feature-card">
          <strong className="tabular">2 Modes</strong>
          <span>Fruit Slice &amp; Ballistic Shooter</span>
        </div>
        <div className="ff-feature-card">
          <strong className="tabular">{WORLDS.length} Worlds</strong>
          <span>Orchard to Boss Arena</span>
        </div>
        <div className="ff-feature-card">
          <strong className="tabular">{LEVELS.length} Levels</strong>
          <span>10 physics modifiers &amp; 3 bosses</span>
        </div>
        <div className="ff-feature-card">
          <strong className="tabular">{STANDARD_FRUITS.length}+5 Fruits</strong>
          <span>Studio 2.5D sculpted sprites</span>
        </div>
      </section>

      <section style={{ marginTop: 28 }} className="ff-grid-2">
        <button
          type="button"
          className="ff-card ff-card-interactive"
          onClick={() => onQuickMode('Slice')}
          style={{ display: 'flex', alignItems: 'center', gap: 18 }}
        >
          <img
            src={spriteUrl('Fruit_Watermelon_HalfR')}
            alt=""
            width={88}
            height={88}
            style={{ flexShrink: 0, filter: 'drop-shadow(0 8px 12px rgba(35,25,20,0.22))' }}
          />
          <div>
            <span className="ff-chip" style={{ background: '#DCFCE7', color: '#166534' }}>Mode A</span>
            <h2 className="ff-h3" style={{ marginTop: 6 }}>Fruit Slice Arena</h2>
            <p className="ff-subtitle" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
              Swipe or drag with zero-tunnel swept cuts, centerline crits, split halves &amp; combos.
            </p>
          </div>
        </button>

        <button
          type="button"
          className="ff-card ff-card-interactive"
          onClick={() => onQuickMode('Shooter')}
          style={{ display: 'flex', alignItems: 'center', gap: 18 }}
        >
          <img
            src={spriteUrl('Launcher_Brass')}
            alt=""
            width={88}
            height={88}
            style={{ flexShrink: 0, filter: 'drop-shadow(0 8px 12px rgba(35,25,20,0.22))' }}
          />
          <div>
            <span className="ff-chip" style={{ background: '#E0F2FE', color: '#075985' }}>Mode B</span>
            <h2 className="ff-h3" style={{ marginTop: 6 }}>Fruit Shooter Arena</h2>
            <p className="ff-subtitle" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
              Real trajectory arcs, bumpers, steel shields &amp; 5 special ammo types.
            </p>
          </div>
        </button>
      </section>

      <section style={{ marginTop: 22 }} className="ff-grid-4">
        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('worlds')}>
          <Globe2 size={22} color="#3BA632" />
          <h3 className="ff-h3" style={{ marginTop: 8 }}>6 Worlds</h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--espresso-muted)' }}>Explore all arenas</span>
        </button>
        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('codex')}>
          <BookOpen size={22} color="#FF7A1A" />
          <h3 className="ff-h3" style={{ marginTop: 8 }}>Fruit Codex</h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--espresso-muted)' }}>Whole &amp; sliced gallery</span>
        </button>
        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('shop')}>
          <ShoppingBag size={22} color="#C58800" />
          <h3 className="ff-h3" style={{ marginTop: 8 }}>Skins &amp; Trails</h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--espresso-muted)' }}>Customize blades</span>
        </button>
        <button type="button" className="ff-card ff-card-interactive" onClick={() => onNavigate('achievements')}>
          <Trophy size={22} color="#E11D48" />
          <h3 className="ff-h3" style={{ marginTop: 8 }}>Achievements</h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--espresso-muted)' }}>Daily &amp; lifetime goals</span>
        </button>
      </section>

      <footer
        style={{
          marginTop: 34,
          paddingTop: 18,
          borderTop: '2px solid var(--border-warm)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: '0.84rem',
          color: 'var(--espresso-muted)',
        }}
      >
        <span>© {new Date().getFullYear()} FRUIT FRENZY • Browser-Native Arcade</span>
        <span style={{ display: 'inline-flex', gap: 16 }}>
          <button
            type="button"
            onClick={() => onNavigate('stats')}
            style={{ background: 'none', border: 0, cursor: 'pointer', color: 'inherit', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <BarChart3 size={14} /> Player Stats
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            style={{ background: 'none', border: 0, cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
          >
            Settings &amp; Save
          </button>
        </span>
      </footer>
    </main>
  );
};
