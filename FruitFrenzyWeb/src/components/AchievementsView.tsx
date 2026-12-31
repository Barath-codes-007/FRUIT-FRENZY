import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, Gift, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_CHALLENGES } from '../data/catalog';
import { SaveManager } from '../persistence/SaveManager';
import type { SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
  onClaimAchievement: (id: string, reward: number) => void;
  onClaimDaily: (id: string, reward: number) => void;
}

export const AchievementsView: React.FC<Props> = ({ save, onBack, onClaimAchievement, onClaimDaily }) => {
  const [tab, setTab] = useState<'achievements' | 'daily'>('achievements');

  return (
    <main className="ff-page ff-page-narrow">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Trophies &amp; Daily Goals</h1>
          <p className="ff-subtitle">Complete milestones to earn bonus coins for skins &amp; blade trails.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={`ff-btn ${tab === 'achievements' ? 'ff-btn-primary' : 'ff-btn-cream'}`} onClick={() => setTab('achievements')}>
            <Trophy size={16} /> Achievements
          </button>
          <button type="button" className={`ff-btn ${tab === 'daily' ? 'ff-btn-primary' : 'ff-btn-cream'}`} onClick={() => setTab('daily')}>
            <Gift size={16} /> Daily
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'achievements' &&
          ACHIEVEMENTS.map((a) => {
            const val = SaveManager.getMetricValue(save, a.metric);
            const pct = Math.min(100, Math.round((val / Math.max(1, a.target)) * 100));
            const done = val >= a.target;
            const claimed = save.claimedAchievements.includes(a.id);

            return (
              <div key={a.id} className="ff-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                <div style={{ flex: '1 1 240px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 className="ff-h3">{a.title}</h2>
                    {claimed && <CheckCircle2 size={18} color="#3BA632" />}
                  </div>
                  <p className="ff-subtitle" style={{ margin: '3px 0 8px', fontSize: '0.86rem' }}>{a.description}</p>
                  <div className="ff-progress-track">
                    <div className="ff-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ marginTop: 4, fontSize: '0.78rem', fontWeight: 700, color: 'var(--espresso-muted)' }} className="tabular">
                    {Math.min(val, a.target).toLocaleString()} / {a.target.toLocaleString()}
                  </div>
                </div>

                {claimed ? (
                  <span className="ff-chip" style={{ background: '#DCFCE7', color: '#166534' }}>Claimed</span>
                ) : done ? (
                  <button type="button" className="ff-btn ff-btn-lime" onClick={() => onClaimAchievement(a.id, a.coinReward)}>
                    <Coins size={16} /> Claim +{a.coinReward}
                  </button>
                ) : (
                  <span className="ff-chip tabular">+{a.coinReward} Coins</span>
                )}
              </div>
            );
          })}

        {tab === 'daily' &&
          DAILY_CHALLENGES.map((d) => {
            const val = SaveManager.getMetricValue(save, d.metric);
            const pct = Math.min(100, Math.round((val / Math.max(1, d.target)) * 100));
            const done = val >= d.target;
            const claimed = save.stats.claimedDailyIds.includes(d.id);

            return (
              <div key={d.id} className="ff-card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
                <div style={{ flex: '1 1 240px' }}>
                  <h2 className="ff-h3">{d.title}</h2>
                  <div className="ff-progress-track" style={{ marginTop: 10 }}>
                    <div className="ff-progress-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #FF7A1A 0%, #F5B700 100%)' }} />
                  </div>
                  <div style={{ marginTop: 4, fontSize: '0.78rem', fontWeight: 700, color: 'var(--espresso-muted)' }} className="tabular">
                    {Math.min(val, d.target)} / {d.target} today ({save.stats.dailyDate})
                  </div>
                </div>

                {claimed ? (
                  <span className="ff-chip" style={{ background: '#DCFCE7', color: '#166534' }}>Claimed</span>
                ) : done ? (
                  <button type="button" className="ff-btn ff-btn-primary" onClick={() => onClaimDaily(d.id, d.coinReward)}>
                    <Coins size={16} /> Claim +{d.coinReward}
                  </button>
                ) : (
                  <span className="ff-chip tabular">+{d.coinReward} Coins</span>
                )}
              </div>
            );
          })}
      </div>
    </main>
  );
};
