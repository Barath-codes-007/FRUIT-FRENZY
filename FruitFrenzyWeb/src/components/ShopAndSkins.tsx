import React, { useState } from 'react';
import { ArrowLeft, Check, Coins } from 'lucide-react';
import { FRUIT_SKINS, LAUNCHER_SKINS, SLICE_TRAILS, spriteUrl } from '../data/catalog';
import type { SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
  onBuyOrEquip: (category: 'fruit' | 'trail' | 'launcher', id: string, cost: number) => void;
}

export const ShopAndSkins: React.FC<Props> = ({ save, onBack, onBuyOrEquip }) => {
  const [tab, setTab] = useState<'trails' | 'launchers' | 'fruits'>('trails');

  return (
    <main className="ff-page">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Skins &amp; Blade Shop</h1>
          <p className="ff-subtitle">Spend coins earned in play to customize your blades, launchers &amp; fruit finish.</p>
        </div>
        <div className="ff-stat-pill" style={{ padding: '10px 16px', fontSize: '1rem' }}>
          <Coins size={18} color="#C58800" /> {save.coins.toLocaleString()}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <button type="button" className={`ff-btn ${tab === 'trails' ? 'ff-btn-primary' : 'ff-btn-cream'}`} onClick={() => setTab('trails')}>
          Slice Trails
        </button>
        <button type="button" className={`ff-btn ${tab === 'launchers' ? 'ff-btn-primary' : 'ff-btn-cream'}`} onClick={() => setTab('launchers')}>
          Launchers
        </button>
        <button type="button" className={`ff-btn ${tab === 'fruits' ? 'ff-btn-primary' : 'ff-btn-cream'}`} onClick={() => setTab('fruits')}>
          Fruit Finishes
        </button>
      </div>

      {tab === 'trails' && (
        <div className="ff-grid-2">
          {SLICE_TRAILS.map((item) => {
            const owned = save.ownedSliceTrails.includes(item.id);
            const equipped = save.equippedSliceTrail === item.id;
            return (
              <div key={item.id} className="ff-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    height: 68,
                    borderRadius: 14,
                    background: '#231914',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      width: '88%',
                      height: 12,
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${item.endHex} 0%, ${item.startHex} 100%)`,
                      transform: 'rotate(-6deg)',
                      boxShadow: `0 0 18px ${item.startHex}`,
                    }}
                  />
                </div>
                <h2 className="ff-h3">{item.name}</h2>
                <button
                  type="button"
                  disabled={!owned && save.coins < item.cost}
                  className={`ff-btn ${equipped ? 'ff-btn-lime' : owned ? 'ff-btn-cream' : 'ff-btn-primary'}`}
                  onClick={() => onBuyOrEquip('trail', item.id, item.cost)}
                >
                  {equipped ? <><Check size={17} /> Equipped</> : owned ? 'Equip Trail' : <><Coins size={16} /> Buy {item.cost}</>}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'launchers' && (
        <div className="ff-grid-3">
          {LAUNCHER_SKINS.map((item) => {
            const owned = save.ownedLauncherSkins.includes(item.id);
            const equipped = save.equippedLauncherSkin === item.id;
            return (
              <div key={item.id} className="ff-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', textAlign: 'center' }}>
                <div style={{ width: '100%', padding: 14, borderRadius: 16, background: 'var(--cream-soft)' }}>
                  <img src={spriteUrl(item.meshName)} alt={item.name} width={96} height={96} style={{ filter: 'drop-shadow(0 10px 12px rgba(35,25,20,0.2))' }} />
                </div>
                <h2 className="ff-h3">{item.name}</h2>
                <button
                  type="button"
                  disabled={!owned && save.coins < item.cost}
                  style={{ width: '100%' }}
                  className={`ff-btn ${equipped ? 'ff-btn-lime' : owned ? 'ff-btn-cream' : 'ff-btn-primary'}`}
                  onClick={() => onBuyOrEquip('launcher', item.id, item.cost)}
                >
                  {equipped ? <><Check size={17} /> Equipped</> : owned ? 'Equip' : <><Coins size={16} /> Buy {item.cost}</>}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'fruits' && (
        <div className="ff-grid-2">
          {FRUIT_SKINS.map((item) => {
            const owned = save.ownedFruitSkins.includes(item.id);
            const equipped = save.equippedFruitSkin === item.id;
            return (
              <div key={item.id} className="ff-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: 16, borderRadius: 16, background: 'var(--cream-soft)', display: 'flex', justifyContent: 'center', gap: 12 }}>
                  <img src={spriteUrl('Fruit_Apple_Whole')} alt="" width={68} height={68} style={{ filter: item.id === 'skin_frost' ? 'hue-rotate(155deg) saturate(1.1)' : item.id === 'skin_gilded' ? 'sepia(0.8) saturate(2.2)' : 'none' }} />
                  <img src={spriteUrl('Fruit_Watermelon_Whole')} alt="" width={68} height={68} style={{ filter: item.id === 'skin_frost' ? 'hue-rotate(155deg) saturate(1.1)' : item.id === 'skin_gilded' ? 'sepia(0.8) saturate(2.2)' : 'none' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="ff-h3">{item.name}</h2>
                  <span style={{ width: 22, height: 22, borderRadius: '50%', background: item.tintHex, border: '2px solid var(--border-strong)' }} />
                </div>
                <button
                  type="button"
                  disabled={!owned && save.coins < item.cost}
                  className={`ff-btn ${equipped ? 'ff-btn-lime' : owned ? 'ff-btn-cream' : 'ff-btn-primary'}`}
                  onClick={() => onBuyOrEquip('fruit', item.id, item.cost)}
                >
                  {equipped ? <><Check size={17} /> Equipped</> : owned ? 'Equip Finish' : <><Coins size={16} /> Buy {item.cost}</>}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
