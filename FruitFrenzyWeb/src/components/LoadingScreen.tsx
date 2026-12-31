import React from 'react';

interface Props {
  progress: number;
  label?: string;
}

export const LoadingScreen: React.FC<Props> = ({ progress, label = 'Preparing Orchard Assets…' }) => {
  const pct = Math.max(4, Math.min(100, Math.round(progress * 100)));
  return (
    <div className="ff-loading" role="status" aria-live="polite">
      <img
        src="./assets/sprites/Fruit_Watermelon_Whole.webp"
        alt="Fruit Frenzy loading"
        width={108}
        height={108}
        style={{ filter: 'drop-shadow(0 12px 20px rgba(35,25,20,0.22))', animation: 'ffDrift 2.6s ease-in-out infinite' }}
      />
      <h1 className="ff-h1" style={{ fontSize: 'clamp(2rem, 6vw, 3.2rem)' }}>
        FRUIT FRENZY
      </h1>
      <div style={{ width: 'min(320px, 82vw)' }}>
        <div className="ff-progress-track" style={{ height: 14, borderWidth: 2 }}>
          <div
            className="ff-progress-fill"
            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #FF7A1A 0%, #F5B700 100%)' }}
          />
        </div>
        <p style={{ margin: '10px 0 0', fontWeight: 700, fontSize: '0.9rem' }} className="tabular">
          {label} {pct}%
        </p>
      </div>
    </div>
  );
};
