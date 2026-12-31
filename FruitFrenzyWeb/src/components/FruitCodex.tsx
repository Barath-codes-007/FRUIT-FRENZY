import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { SPECIAL_FRUITS, STANDARD_FRUITS, spriteUrl } from '../data/catalog';
import type { SaveData } from '../types/game';

interface Props {
  save: SaveData;
  onBack: () => void;
}

export const FruitCodex: React.FC<Props> = ({ save, onBack }) => {
  const [tab, setTab] = useState<'standard' | 'special'>('standard');
  const list = tab === 'standard' ? STANDARD_FRUITS : SPECIAL_FRUITS;
  const discoveredCount = STANDARD_FRUITS.filter((f) => save.discoveredFruits.includes(f.id)).length;

  return (
    <main className="ff-page">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Fruit Collection Codex</h1>
          <p className="ff-subtitle">
            Studio-rendered Blender 2.5D fruits with cross-section cut interiors. Discovered{' '}
            <strong className="tabular">{discoveredCount}/{STANDARD_FRUITS.length}</strong> standard fruits.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`ff-btn ${tab === 'standard' ? 'ff-btn-primary' : 'ff-btn-cream'}`}
            onClick={() => setTab('standard')}
          >
            Standard ({STANDARD_FRUITS.length})
          </button>
          <button
            type="button"
            className={`ff-btn ${tab === 'special' ? 'ff-btn-primary' : 'ff-btn-cream'}`}
            onClick={() => setTab('special')}
          >
            <Sparkles size={16} /> Special ({SPECIAL_FRUITS.length})
          </button>
        </div>
      </div>

      <div className="ff-grid-3">
        {list.map((fruit) => {
          const found = save.discoveredFruits.includes(fruit.id) || tab === 'special';
          return (
            <div key={fruit.id} className="ff-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="ff-chip" style={{ background: fruit.skinHex, color: '#FFF8EC', borderColor: 'transparent', textShadow: '0 1px 2px rgba(0,0,0,0.35)' }}>
                  {fruit.specialType !== 'None' ? fruit.specialType : fruit.family}
                </span>
                {found && <CheckCircle2 size={18} color="#3BA632" aria-label="Discovered" />}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: '10px 6px',
                  borderRadius: 16,
                  background: 'var(--cream-soft)',
                }}
              >
                <img
                  src={spriteUrl(fruit.meshWhole)}
                  alt={`${fruit.displayName} whole`}
                  width={76}
                  height={76}
                  decoding="sync"
                  style={{ filter: found ? 'drop-shadow(0 8px 10px rgba(35,25,20,0.22))' : 'brightness(0.45) saturate(0.25) opacity(0.72)' }}
                />
                {fruit.specialType === 'None' && (
                  <img
                    src={spriteUrl(fruit.meshHalfL)}
                    alt={`${fruit.displayName} sliced interior`}
                    width={68}
                    height={68}
                    decoding="sync"
                    style={{ filter: found ? 'drop-shadow(0 8px 10px rgba(35,25,20,0.22))' : 'brightness(0.45) saturate(0.25) opacity(0.62)' }}
                  />
                )}
              </div>

              <h2 className="ff-h3">{fruit.displayName}</h2>
              <p className="ff-subtitle" style={{ margin: 0, fontSize: '0.84rem' }}>{fruit.description}</p>
              <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 800, color: 'var(--espresso-muted)' }}>
                <span className="tabular">{fruit.basePoints} pts</span>
                <span className="tabular">{fruit.hitPoints} HP • W{fruit.unlockWorld}</span>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
};
