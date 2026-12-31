import React from 'react';
import {
  ArrowRight,
  Coins,
  Home,
  Play,
  RotateCcw,
  Star,
  Target,
} from 'lucide-react';
import type { LevelEndResult } from '../types/game';

interface PauseProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export const PauseOverlay: React.FC<PauseProps> = ({ levelName, onResume, onRestart, onExit }) => (
  <div className="ff-overlay" role="dialog" aria-modal="true" aria-label="Game paused">
    <div className="ff-modal">
      <span className="ff-chip">Paused</span>
      <h2 className="ff-h2" style={{ marginTop: 10 }}>{levelName}</h2>
      <p className="ff-subtitle" style={{ margin: '8px auto 20px' }}>Take a breather — your run is saved right here.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button type="button" className="ff-btn ff-btn-primary ff-btn-lg" onClick={onResume}>
          <Play size={20} fill="currentColor" /> RESUME
        </button>
        <button type="button" className="ff-btn ff-btn-cream" onClick={onRestart}>
          <RotateCcw size={18} /> Restart Level
        </button>
        <button type="button" className="ff-btn ff-btn-cream" onClick={onExit}>
          <Home size={18} /> Exit to Levels
        </button>
      </div>
    </div>
  </div>
);

interface ResultProps {
  result: LevelEndResult;
  hasNextLevel: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}

export const ResultOverlay: React.FC<ResultProps> = ({ result, hasNextLevel, onNext, onRetry, onExit }) => (
  <div className="ff-overlay" role="dialog" aria-modal="true" aria-label={result.won ? 'Level complete' : 'Level failed'}>
    <div className="ff-modal" style={{ borderColor: result.won ? '#3BA632' : '#E11D48' }}>
      <span
        className="ff-chip"
        style={{
          background: result.won ? '#DCFCE7' : '#FFE4E6',
          color: result.won ? '#166534' : '#9F1239',
        }}
      >
        {result.won ? 'Victory!' : result.failReason || 'Try Again'}
      </span>
      <h2 className="ff-h2" style={{ marginTop: 10 }}>
        {result.won ? (result.bossDefeated ? 'Boss Defeated!' : 'Sweet Harvest!') : 'So Close!'}
      </h2>

      {result.won && (
        <div className="ff-star-row" aria-label={`${result.stars} out of 3 stars`}>
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              size={44}
              fill={s <= result.stars ? '#F5B700' : 'transparent'}
              color={s <= result.stars ? '#C58800' : '#D6C2AA'}
              style={{
                filter: s <= result.stars ? 'drop-shadow(0 4px 0 rgba(189,131,0,0.4))' : 'none',
                transition: `transform 300ms var(--ease-pop) ${s * 100}ms`,
              }}
            />
          ))}
        </div>
      )}

      <div className="ff-grid-2" style={{ margin: '16px 0 22px', gap: 10 }}>
        <div className="ff-card" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>SCORE</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800 }} className="tabular">
            {result.score.toLocaleString()}
          </div>
        </div>
        <div className="ff-card" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>COINS</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800, color: '#C58800', display: 'inline-flex', alignItems: 'center', gap: 5 }} className="tabular">
            <Coins size={18} /> +{result.coinsEarned}
          </div>
        </div>
        <div className="ff-card" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>ACCURACY</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 5 }} className="tabular">
            <Target size={16} color="#0EA5E9" /> {result.accuracy}%
          </div>
        </div>
        <div className="ff-card" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--espresso-muted)' }}>BEST COMBO</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }} className="tabular">
            {result.bestCombo}×
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {result.won && hasNextLevel ? (
          <button type="button" className="ff-btn ff-btn-lime ff-btn-lg" onClick={onNext}>
            NEXT LEVEL <ArrowRight size={20} />
          </button>
        ) : (
          <button type="button" className="ff-btn ff-btn-primary ff-btn-lg" onClick={onRetry}>
            <RotateCcw size={20} /> RETRY LEVEL
          </button>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          {result.won && (
            <button type="button" className="ff-btn ff-btn-cream" style={{ flex: 1 }} onClick={onRetry}>
              <RotateCcw size={16} /> Replay
            </button>
          )}
          <button type="button" className="ff-btn ff-btn-cream" style={{ flex: 1 }} onClick={onExit}>
            <Home size={16} /> Levels
          </button>
        </div>
      </div>
    </div>
  </div>
);
