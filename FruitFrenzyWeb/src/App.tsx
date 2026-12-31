import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioManager } from './audio/AudioManager';
import { AchievementsView } from './components/AchievementsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FruitCodex } from './components/FruitCodex';
import { GameplayHUD } from './components/GameplayHUD';
import { LandingPage } from './components/LandingPage';
import { LevelSelect } from './components/LevelSelect';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { ModeSelect } from './components/ModeSelect';
import { PauseOverlay, ResultOverlay } from './components/ResultOverlays';
import { SettingsView } from './components/SettingsView';
import { ShopAndSkins } from './components/ShopAndSkins';
import { StatsView } from './components/StatsView';
import { TopNav } from './components/TopNav';
import { WorldSelect } from './components/WorldSelect';
import {
  LEVELS,
  getFruitSkinById,
  getLauncherSkinById,
  getLevelById,
  getSliceTrailById,
} from './data/catalog';
import { GameBridge, type ActiveCosmetics } from './game/GameBridge';
import { PhaserEngine } from './game/PhaserEngine';
import {
  isFullscreenActive,
  setGameplayScrollLock,
  toggleFullscreen,
} from './input/InputManager';
import { SaveManager } from './persistence/SaveManager';
import type {
  GameMode,
  HudSnapshot,
  LevelEndResult,
  PlayerSettings,
  ProjectileType,
  SaveData,
  ScreenId,
} from './types/game';

const AMMO_KEYS: Record<string, ProjectileType> = {
  '1': 'Standard',
  '2': 'Split',
  '3': 'Piercing',
  '4': 'Explosive',
  '5': 'Freeze',
};

function buildCosmetics(save: SaveData): ActiveCosmetics {
  const fruitSkin = getFruitSkinById(save.equippedFruitSkin);
  const trail = getSliceTrailById(save.equippedSliceTrail);
  const launcher = getLauncherSkinById(save.equippedLauncherSkin);
  return {
    fruitTintHex: fruitSkin.tintHex,
    trailStartHex: trail.startHex,
    trailEndHex: trail.endHex,
    launcherMesh: launcher.meshName,
  };
}

export function App() {
  const [save, setSave] = useState<SaveData>(() => SaveManager.load());
  const [screen, setScreen] = useState<ScreenId>('landing');
  const [selectedWorldId, setSelectedWorldId] = useState<number>(1);
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [engineReady, setEngineReady] = useState<boolean>(false);
  const [rendererName, setRendererName] = useState<string>('WebGL');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [paused, setPaused] = useState<boolean>(false);
  const [result, setResult] = useState<LevelEndResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState<boolean>(false);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PhaserEngine | null>(null);
  const pendingLevelRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const totalStars = useMemo(() => SaveManager.getTotalStars(save), [save]);
  const maxStars = LEVELS.length * 3;
  const claimableCount = useMemo(() => SaveManager.countClaimableRewards(save), [save]);

  const nextLevelId = useMemo(() => {
    const firstUncleared = LEVELS.find(
      (l) => SaveManager.isLevelUnlocked(save, l.levelId) && !save.levelProgress[String(l.levelId)]?.cleared
    );
    return firstUncleared?.levelId ?? 1;
  }, [save]);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2100);
  }, []);

  // Sync audio settings immediately
  useEffect(() => {
    AudioManager.updateSettings(save.settings);
  }, [save.settings]);

  // Manage body scroll lock strictly during active gameplay
  useEffect(() => {
    setGameplayScrollLock(screen === 'playing');
    return () => setGameplayScrollLock(false);
  }, [screen]);

  // Fullscreen event sync
  useEffect(() => {
    const onFs = () => setFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  // Mount Phaser engine once cleanly
  useEffect(() => {
    if (!canvasHostRef.current) return;
    const engine = new PhaserEngine();
    engineRef.current = engine;
    engine.mount(canvasHostRef.current);

    const unsubs = [
      GameBridge.loadProgress.on((p) => {
        setLoadProgress(p);
        if (p >= 1) setEngineReady(true);
      }),
      GameBridge.engineReady.on(({ rendererName: name }) => setRendererName(name)),
      GameBridge.hudUpdate.on((snap) => setHud(snap)),
      GameBridge.toast.on(({ text }) => showToast(text)),
      GameBridge.levelEnded.on(({ result: endRes, telemetry }) => {
        setResult(endRes);
        setPaused(false);
        const level = getLevelById(endRes.levelId);
        const updated = SaveManager.applyLevelResult(saveRef.current, endRes, {
          mode: level.mode,
          shotsFired: telemetry.shotsFired,
          shotsHit: telemetry.shotsHit,
          specialsHit: telemetry.specialsHit,
          discoveredThisRun: telemetry.discoveredFruits,
        });
        setSave(updated);
      }),
    ];

    return () => {
      for (const u of unsubs) u();
      engine.destroy();
      engineRef.current = null;
    };
  }, [showToast]);

  const launchLevel = useCallback((levelId: number) => {
    AudioManager.unlock();
    AudioManager.playSfx('sfx_ui_click', 0.65, 0.04);
    const level = getLevelById(levelId);
    setActiveLevelId(level.levelId);
    setSelectedWorldId(level.worldId);
    setResult(null);
    setPaused(false);
    setScreen('playing');

    if (!engineReady) {
      pendingLevelRef.current = level.levelId;
      return;
    }

    window.requestAnimationFrame(() => {
      engineRef.current?.fitToContainer();
      GameBridge.startLevel.emit({
        level,
        cosmetics: buildCosmetics(saveRef.current),
        settings: saveRef.current.settings,
      });
    });
  }, [engineReady]);

  useEffect(() => {
    if (engineReady && pendingLevelRef.current !== null) {
      const id = pendingLevelRef.current;
      pendingLevelRef.current = null;
      launchLevel(id);
    }
  }, [engineReady, launchLevel]);

  const handleNavigate = useCallback((next: ScreenId) => {
    AudioManager.unlock();
    AudioManager.playSfx('sfx_ui_click', 0.55, 0.04);
    if (screen === 'playing' && next !== 'playing') {
      GameBridge.stopLevel.emit();
      AudioManager.stopMusic();
    }
    setResult(null);
    setPaused(false);
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [screen]);

  const handleTogglePause = useCallback(() => {
    if (screen !== 'playing' || result) return;
    setPaused((prev) => {
      const next = !prev;
      GameBridge.setPaused.emit(next);
      return next;
    });
  }, [screen, result]);

  const handleUpdateSettings = useCallback((patch: Partial<PlayerSettings>) => {
    setSave((prev) => {
      const next = SaveManager.updateSettings(prev, patch);
      GameBridge.updateSettings.emit({ settings: next.settings, cosmetics: buildCosmetics(next) });
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    handleUpdateSettings({ muted: !saveRef.current.settings.muted });
  }, [handleUpdateSettings]);

  const handleToggleFullscreen = useCallback(async () => {
    const active = await toggleFullscreen(document.documentElement);
    setFullscreen(active);
    window.setTimeout(() => engineRef.current?.fitToContainer(), 120);
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    const target =
      LEVELS.find((l) => l.mode === mode && SaveManager.isLevelUnlocked(saveRef.current, l.levelId) && !saveRef.current.levelProgress[String(l.levelId)]?.cleared) ??
      LEVELS.find((l) => l.mode === mode);
    if (target) launchLevel(target.levelId);
  }, [launchLevel]);

  const handleBuyOrEquip = useCallback((category: 'fruit' | 'trail' | 'launcher', id: string, cost: number) => {
    AudioManager.unlock();
    setSave((prev) => {
      const ownedList =
        category === 'fruit' ? prev.ownedFruitSkins : category === 'trail' ? prev.ownedSliceTrails : prev.ownedLauncherSkins;
      const alreadyOwned = ownedList.includes(id);
      if (!alreadyOwned && prev.coins < cost) return prev;

      const next: SaveData = {
        ...prev,
        coins: alreadyOwned ? prev.coins : prev.coins - cost,
        ownedFruitSkins: category === 'fruit' && !alreadyOwned ? [...prev.ownedFruitSkins, id] : prev.ownedFruitSkins,
        ownedSliceTrails: category === 'trail' && !alreadyOwned ? [...prev.ownedSliceTrails, id] : prev.ownedSliceTrails,
        ownedLauncherSkins: category === 'launcher' && !alreadyOwned ? [...prev.ownedLauncherSkins, id] : prev.ownedLauncherSkins,
        equippedFruitSkin: category === 'fruit' ? id : prev.equippedFruitSkin,
        equippedSliceTrail: category === 'trail' ? id : prev.equippedSliceTrail,
        equippedLauncherSkin: category === 'launcher' ? id : prev.equippedLauncherSkin,
      };
      SaveManager.save(next);
      AudioManager.playSfx(alreadyOwned ? 'sfx_ui_pop' : 'sfx_ui_unlock', 0.8);
      GameBridge.updateSettings.emit({ settings: next.settings, cosmetics: buildCosmetics(next) });
      return next;
    });
  }, []);

  const handleClaimAchievement = useCallback((id: string, reward: number) => {
    setSave((prev) => {
      if (prev.claimedAchievements.includes(id)) return prev;
      const next: SaveData = {
        ...prev,
        coins: prev.coins + reward,
        claimedAchievements: [...prev.claimedAchievements, id],
        stats: { ...prev.stats, lifetimeCoins: prev.stats.lifetimeCoins + reward },
      };
      SaveManager.save(next);
      AudioManager.playSfx('sfx_ui_unlock', 0.85);
      showToast(`+${reward} Coins Claimed!`);
      return next;
    });
  }, [showToast]);

  const handleClaimDaily = useCallback((id: string, reward: number) => {
    setSave((prev) => {
      if (prev.stats.claimedDailyIds.includes(id)) return prev;
      const next: SaveData = {
        ...prev,
        coins: prev.coins + reward,
        stats: {
          ...prev.stats,
          lifetimeCoins: prev.stats.lifetimeCoins + reward,
          claimedDailyIds: [...prev.stats.claimedDailyIds, id],
        },
      };
      SaveManager.save(next);
      AudioManager.playSfx('sfx_ui_unlock', 0.85);
      showToast(`Daily Reward +${reward}!`);
      return next;
    });
  }, [showToast]);

  // Global keyboard shortcuts (desktop friendly!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'f' || e.key === 'F') {
        void handleToggleFullscreen();
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }
      if (screen === 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          handleTogglePause();
          return;
        }
        if (AMMO_KEYS[e.key]) {
          GameBridge.selectAmmo.emit(AMMO_KEYS[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, handleToggleFullscreen, handleToggleMute, handleTogglePause]);

  const activeLevel = getLevelById(activeLevelId);
  const hasNextLevel = activeLevelId < LEVELS.length;

  return (
    <ErrorBoundary>
      <div className="ff-shell">
        {/* Persistent WebGL/Canvas Phaser Engine Layer */}
        <div
          ref={canvasHostRef}
          className={`ff-canvas-layer ${screen === 'playing' ? 'is-active' : ''}`}
          aria-hidden={screen !== 'playing'}
        />

        {!engineReady && screen === 'playing' && <LoadingScreen progress={loadProgress} label="Loading Arcade Engine…" />}

        {screen !== 'playing' && (
          <TopNav
            screen={screen}
            coins={save.coins}
            stars={totalStars}
            maxStars={maxStars}
            muted={save.settings.muted}
            fullscreen={fullscreen}
            claimableCount={claimableCount}
            onNavigate={handleNavigate}
            onToggleMute={handleToggleMute}
            onToggleFullscreen={handleToggleFullscreen}
          />
        )}

        {screen === 'landing' && (
          <LandingPage
            onPlayNow={() => launchLevel(nextLevelId)}
            onQuickMode={handleSelectMode}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'menu' && (
          <MainMenu
            save={save}
            nextLevelId={nextLevelId}
            totalStars={totalStars}
            maxStars={maxStars}
            claimableCount={claimableCount}
            onPlayLevel={launchLevel}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'modes' && (
          <ModeSelect
            save={save}
            onBack={() => handleNavigate('menu')}
            onSelectMode={handleSelectMode}
            onBrowseWorlds={() => handleNavigate('worlds')}
          />
        )}

        {screen === 'worlds' && (
          <WorldSelect
            save={save}
            onBack={() => handleNavigate('menu')}
            onSelectWorld={(wid) => {
              setSelectedWorldId(wid);
              handleNavigate('levels');
            }}
          />
        )}

        {screen === 'levels' && (
          <LevelSelect
            worldId={selectedWorldId}
            save={save}
            onBack={() => handleNavigate('worlds')}
            onPlayLevel={launchLevel}
          />
        )}

        {screen === 'codex' && <FruitCodex save={save} onBack={() => handleNavigate('menu')} />}

        {screen === 'shop' && (
          <ShopAndSkins
            save={save}
            onBack={() => handleNavigate('menu')}
            onBuyOrEquip={handleBuyOrEquip}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsView
            save={save}
            onBack={() => handleNavigate('menu')}
            onClaimAchievement={handleClaimAchievement}
            onClaimDaily={handleClaimDaily}
          />
        )}

        {screen === 'stats' && <StatsView save={save} onBack={() => handleNavigate('menu')} />}

        {screen === 'settings' && (
          <SettingsView
            save={save}
            rendererName={rendererName}
            onBack={() => handleNavigate('menu')}
            onUpdateSettings={handleUpdateSettings}
            onReplaceSave={(next) => {
              setSave(next);
              GameBridge.updateSettings.emit({ settings: next.settings, cosmetics: buildCosmetics(next) });
            }}
          />
        )}

        {screen === 'playing' && hud && (
          <GameplayHUD
            hud={hud}
            muted={save.settings.muted}
            fullscreen={fullscreen}
            showFps={save.settings.showFps}
            onPause={handleTogglePause}
            onSelectAmmo={(a) => GameBridge.selectAmmo.emit(a)}
            onToggleMute={handleToggleMute}
            onToggleFullscreen={handleToggleFullscreen}
          />
        )}

        {screen === 'playing' && paused && !result && (
          <PauseOverlay
            levelName={`${activeLevel.levelId}. ${activeLevel.name}`}
            onResume={handleTogglePause}
            onRestart={() => launchLevel(activeLevel.levelId)}
            onExit={() => handleNavigate('levels')}
          />
        )}

        {screen === 'playing' && result && (
          <ResultOverlay
            result={result}
            hasNextLevel={hasNextLevel}
            onNext={() => launchLevel(result.levelId + 1)}
            onRetry={() => launchLevel(result.levelId)}
            onExit={() => handleNavigate('levels')}
          />
        )}

        {toast && (
          <div className="ff-toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
