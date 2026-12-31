import React, { useRef, useState } from 'react';
import { ArrowLeft, Download, RotateCcw, Upload, Volume2 } from 'lucide-react';
import { SaveManager } from '../persistence/SaveManager';
import type { PlayerSettings, QualityTier, SaveData } from '../types/game';

interface Props {
  save: SaveData;
  rendererName: string;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
  onReplaceSave: (next: SaveData) => void;
}

export const SettingsView: React.FC<Props> = ({
  save,
  rendererName,
  onBack,
  onUpdateSettings,
  onReplaceSave,
}) => {
  const s = save.settings;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const handleExport = () => {
    const json = SaveManager.exportJson(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fruit-frenzy-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Save backup downloaded.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const imported = SaveManager.importJson(text);
    if (imported) {
      onReplaceSave(imported);
      setStatusMsg('Save imported & verified!');
    } else {
      setStatusMsg('Could not read save file.');
    }
    e.target.value = '';
  };

  const handleReset = () => {
    if (!window.confirm('Reset all local Fruit Frenzy progress, stars, coins, and unlocked skins?')) return;
    onReplaceSave(SaveManager.reset());
    setStatusMsg('Progress reset to defaults.');
  };

  return (
    <main className="ff-page ff-page-narrow">
      <div className="ff-section-header">
        <div>
          <button type="button" className="ff-btn ff-btn-cream" onClick={onBack} style={{ marginBottom: 12 }}>
            <ArrowLeft size={18} /> Back
          </button>
          <h1 className="ff-h2">Settings &amp; Save Data</h1>
          <p className="ff-subtitle">Active Renderer: <strong>{rendererName || 'Initializing'}</strong> • Cloud Adapter: Ready ({SaveManager.getCloudAdapter().providerName})</p>
        </div>
      </div>

      <div className="ff-panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 className="ff-h3" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Volume2 size={18} /> Audio
        </h2>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700, fontSize: '0.9rem' }}>
          <span>Master Volume ({Math.round(s.masterVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.masterVolume}
            onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value), muted: false })}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700, fontSize: '0.9rem' }}>
          <span>Sound Effects ({Math.round(s.sfxVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.sfxVolume}
            onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700, fontSize: '0.9rem' }}>
          <span>Music ({Math.round(s.musicVolume * 100)}%)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={s.musicVolume}
            onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
          />
        </label>
      </div>

      <div className="ff-panel" style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="ff-h3">Graphics &amp; Gameplay</h2>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(['auto', 'high', 'balanced', 'low'] as QualityTier[]).map((q) => (
            <button
              key={q}
              type="button"
              className={`ff-btn ${s.qualityTier === q ? 'ff-btn-primary' : 'ff-btn-cream'}`}
              onClick={() => onUpdateSettings({ qualityTier: q })}
              style={{ textTransform: 'capitalize' }}
            >
              {q} Quality
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.92rem', minHeight: 44 }}>
          <span>Show Trajectory Aim Dots (Shooter)</span>
          <input type="checkbox" checked={s.showTrajectoryDots} onChange={(e) => onUpdateSettings({ showTrajectoryDots: e.target.checked })} style={{ width: 22, height: 22 }} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.92rem', minHeight: 44 }}>
          <span>Haptic Vibration (Supported Phones)</span>
          <input type="checkbox" checked={s.hapticsEnabled} onChange={(e) => onUpdateSettings({ hapticsEnabled: e.target.checked })} style={{ width: 22, height: 22 }} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.92rem', minHeight: 44 }}>
          <span>Reduced Motion Mode</span>
          <input type="checkbox" checked={s.reducedMotion} onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })} style={{ width: 22, height: 22 }} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.92rem', minHeight: 44 }}>
          <span>Show FPS &amp; Renderer Diagnostic</span>
          <input type="checkbox" checked={s.showFps} onChange={(e) => onUpdateSettings({ showFps: e.target.checked })} style={{ width: 22, height: 22 }} />
        </label>
      </div>

      <div className="ff-panel" style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="ff-h3">Local Save Backup</h2>
        <p className="ff-subtitle" style={{ margin: 0, fontSize: '0.86rem' }}>
          Progress stays functional offline after assets load. Export a backup anytime to move between devices.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="ff-btn ff-btn-cream" onClick={handleExport}>
            <Download size={17} /> Export Save JSON
          </button>
          <button type="button" className="ff-btn ff-btn-cream" onClick={() => fileRef.current?.click()}>
            <Upload size={17} /> Import Save JSON
          </button>
          <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
          <button type="button" className="ff-btn ff-btn-berry" onClick={handleReset}>
            <RotateCcw size={17} /> Reset Progress
          </button>
        </div>
        {statusMsg && <div className="ff-chip" style={{ alignSelf: 'flex-start', background: '#DCFCE7', color: '#166534' }}>{statusMsg}</div>}
      </div>
    </main>
  );
};
