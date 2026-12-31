import React from 'react';
import {
  Coins,
  Maximize2,
  Minimize2,
  Settings,
  Star,
  Volume2,
  VolumeX,
  Home,
} from 'lucide-react';
import type { ScreenId } from '../types/game';

interface Props {
  screen: ScreenId;
  coins: number;
  stars: number;
  maxStars: number;
  muted: boolean;
  fullscreen: boolean;
  claimableCount: number;
  onNavigate: (screen: ScreenId) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export const TopNav: React.FC<Props> = ({
  screen,
  coins,
  stars,
  maxStars,
  muted,
  fullscreen,
  claimableCount,
  onNavigate,
  onToggleMute,
  onToggleFullscreen,
}) => {
  return (
    <header className="ff-topnav">
      <button
        type="button"
        className="ff-brand-btn"
        onClick={() => onNavigate(screen === 'landing' ? 'landing' : 'menu')}
        aria-label="Fruit Frenzy Home"
      >
        <img src="./icons/favicon.png" alt="" aria-hidden="true" />
        <span>FRUIT FRENZY</span>
      </button>

      <div className="ff-nav-group">
        <div className="ff-stat-pill" title="Coins">
          <Coins size={15} color="#C58800" aria-hidden="true" />
          <span>{coins.toLocaleString()}</span>
        </div>
        <div className="ff-stat-pill" title="Total Stars">
          <Star size={15} color="#F5B700" fill="#F5B700" aria-hidden="true" />
          <span>
            {stars}
            <span className="ff-hide-mobile">/{maxStars}</span>
          </span>
        </div>
        {screen !== 'menu' && screen !== 'landing' && (
          <button
            type="button"
            className="ff-icon-btn"
            onClick={() => onNavigate('menu')}
            aria-label="Main Menu"
            title="Main Menu"
          >
            <Home size={18} />
          </button>
        )}
        <button
          type="button"
          className="ff-icon-btn"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          type="button"
          className="ff-icon-btn ff-hide-mobile"
          onClick={onToggleFullscreen}
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button
          type="button"
          className="ff-icon-btn"
          onClick={() => onNavigate('settings')}
          aria-label="Settings"
          title="Settings"
          style={{ position: 'relative' }}
        >
          <Settings size={18} />
          {claimableCount > 0 && screen === 'landing' && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: '#E11D48',
                border: '2px solid #FFF8EC',
              }}
            />
          )}
        </button>
      </div>
    </header>
  );
};
