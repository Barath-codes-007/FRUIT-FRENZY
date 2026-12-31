using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using FruitFrenzy.Gameplay;
using FruitFrenzy.Progression;
using UnityEngine;
using UnityEngine.UI;

namespace FruitFrenzy.UI
{
    public enum ScreenId
    {
        Splash,
        MainMenu,
        ModeSelect,
        WorldSelect,
        LevelSelect,
        GameplayHUD,
        Pause,
        LevelCompleted,
        LevelFailed,
        Rewards,
        FruitCollection,
        Settings,
        Achievements,
        Statistics
    }

    /// <summary>
    /// Complete 14-screen mobile UI manager built programmatically with cohesive
    /// Sun-Drenched Artisanal Arcade tokens (DESIGN_SYSTEM.md) and iPhone safe-area fitting.
    /// Every button connects directly to live gameplay, progression, and settings systems.
    /// </summary>
    public class UIManager : MonoBehaviour
    {
        public static UIManager Instance { get; private set; }

        // Design System Palette
        private static readonly Color Cream = new Color(1.00f, 0.97f, 0.92f, 0.96f);
        private static readonly Color Espresso = new Color(0.14f, 0.10f, 0.08f, 0.92f);
        private static readonly Color Citrus = new Color(1.00f, 0.48f, 0.10f, 1.00f);
        private static readonly Color Lime = new Color(0.27f, 0.73f, 0.24f, 1.00f);
        private static readonly Color Berry = new Color(0.88f, 0.11f, 0.28f, 1.00f);
        private static readonly Color Gold = new Color(0.96f, 0.72f, 0.00f, 1.00f);
        private static readonly Color Frost = new Color(0.22f, 0.74f, 0.97f, 1.00f);

        private Canvas _rootCanvas;
        private RectTransform _safeRoot;
        private readonly Dictionary<ScreenId, GameObject> _screens = new Dictionary<ScreenId, GameObject>(16);
        private Font _font;

        // Live HUD bindings
        private Text _hudScore;
        private Text _hudTimer;
        private Text _hudLives;
        private Text _hudCombo;
        private Text _hudObjective;
        private Image _hudProgressFill;
        private Text _hudBossLabel;
        private Image _hudBossFill;
        private GameObject _hudBossGroup;
        private GameObject _ammoBar;
        private Text _ammoLabel;
        private Text _coinBadge;
        private Text _resultTitle;
        private Text _resultStats;
        private Text _resultStars;
        private int _selectedWorldForLevels = 1;

        private void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(gameObject); return; }
            Instance = this;
            ServiceRegistry.Register(this);
            _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");

            BuildCanvasRoot();
            BuildAll14Screens();

            GameEventBus.Subscribe<ScoreChangedEvent>(OnScoreChanged);
            GameEventBus.Subscribe<ComboChangedEvent>(OnComboChanged);
            GameEventBus.Subscribe<LevelStateEvent>(OnLevelStateChanged);
            GameEventBus.Subscribe<BossUpdatedEvent>(OnBossUpdated);
        }

        private void Start()
        {
            var gm = GameManager.Instance;
            if (gm != null && gm.CurrentState == GameState.Playing)
                ShowScreen(ScreenId.GameplayHUD);
            else
                ShowScreen(ScreenId.Splash);
        }

        private void Update()
        {
            if (GameManager.Instance?.CurrentState != GameState.Playing) return;
            var lm = LevelManager.Instance;
            if (lm == null) return;

            if (_hudTimer != null)
                _hudTimer.text = $"{Mathf.CeilToInt(Mathf.Max(0f, lm.TimeRemaining))}s";
            if (_hudLives != null)
                _hudLives.text = $"♥ {lm.LivesRemaining}";
            if (_hudObjective != null && lm.ActiveLevel != null)
                _hudObjective.text = $"{lm.ActiveLevel.objectiveType}: {lm.ObjectiveCurrent}/{lm.ObjectiveTarget}";
            if (_hudProgressFill != null)
                _hudProgressFill.fillAmount = lm.ProgressNormalized;

            if (_ammoBar != null && lm.ActiveLevel != null)
            {
                bool isShooter = lm.ActiveLevel.ParsedMode == GameMode.Shooter;
                _ammoBar.SetActive(isShooter);
                if (isShooter && _ammoLabel != null && LauncherController.Instance != null)
                    _ammoLabel.text = $"AMMO: {LauncherController.Instance.RemainingAmmo}";
            }
        }

        private void BuildCanvasRoot()
        {
            var go = new GameObject("FruitFrenzyCanvas");
            go.transform.SetParent(transform, false);
            _rootCanvas = go.AddComponent<Canvas>();
            _rootCanvas.renderMode = RenderMode.ScreenSpaceOverlay;
            _rootCanvas.sortingOrder = 10;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080, 1920);
            scaler.matchWidthOrHeight = 0.5f;
            go.AddComponent<GraphicRaycaster>();

            var safeGo = new GameObject("SafeArea");
            safeGo.transform.SetParent(go.transform, false);
            _safeRoot = safeGo.AddComponent<RectTransform>();
            safeGo.AddComponent<SafeAreaFitter>();
        }

        private void BuildAll14Screens()
        {
            _screens[ScreenId.Splash] = BuildSplash();
            _screens[ScreenId.MainMenu] = BuildMainMenu();
            _screens[ScreenId.ModeSelect] = BuildModeSelect();
            _screens[ScreenId.WorldSelect] = BuildWorldSelect();
            _screens[ScreenId.LevelSelect] = BuildLevelSelect();
            _screens[ScreenId.GameplayHUD] = BuildGameplayHUD();
            _screens[ScreenId.Pause] = BuildPause();
            _screens[ScreenId.LevelCompleted] = BuildLevelResult(true);
            _screens[ScreenId.LevelFailed] = BuildLevelResult(false);
            _screens[ScreenId.Rewards] = BuildRewards();
            _screens[ScreenId.FruitCollection] = BuildFruitCollection();
            _screens[ScreenId.Settings] = BuildSettings();
            _screens[ScreenId.Achievements] = BuildAchievements();
            _screens[ScreenId.Statistics] = BuildStatistics();
        }

        public void ShowScreen(ScreenId id)
        {
            foreach (var kv in _screens)
            {
                if (kv.Value != null) kv.Value.SetActive(kv.Key == id);
            }
            if (id == ScreenId.LevelSelect) RebuildLevelGrid();
            if (id == ScreenId.WorldSelect) RebuildWorldList();
            if (id == ScreenId.MainMenu && _coinBadge != null && SaveManager.Instance != null)
                _coinBadge.text = $"★ {ProgressionManager.Instance?.GetTotalStars() ?? 0}   ● {SaveManager.Instance.Data.coins}";
            if (id == ScreenId.Statistics) RebuildStatistics();
            if (id == ScreenId.FruitCollection) RebuildCollection();
            if (id == ScreenId.Achievements) RebuildAchievements();
            if (id == ScreenId.Rewards) RebuildRewards();
        }

        // ---------- 14 SCREEN BUILDERS ----------

        private GameObject BuildSplash()
        {
            var p = CreatePanel("Screen_Splash", new Color(0.11f, 0.24f, 0.22f, 0.96f));
            AddText(p.transform, "FRUIT\nFRENZY", 118, Gold, new Vector2(0, 180), new Vector2(920, 320), TextAnchor.MiddleCenter);
            AddText(p.transform, "Slice it. Shoot it. Master the chaos.", 38, Cream, new Vector2(0, -40), new Vector2(880, 90), TextAnchor.MiddleCenter);
            AddButton(p.transform, "TAP TO PLAY", Citrus, Color.white, new Vector2(0, -290), new Vector2(540, 128), () =>
            {
                AudioManager.Instance?.PlaySfx("sfx_ui_pop");
                ShowScreen(ScreenId.MainMenu);
            });
            return p;
        }

        private GameObject BuildMainMenu()
        {
            var p = CreatePanel("Screen_MainMenu", new Color(0.13f, 0.28f, 0.34f, 0.88f));
            _coinBadge = AddText(p.transform, "★ 0   ● 150", 36, Gold, new Vector2(0, 790), new Vector2(780, 70), TextAnchor.MiddleCenter);
            AddText(p.transform, "FRUIT FRENZY", 94, Cream, new Vector2(0, 560), new Vector2(920, 140), TextAnchor.MiddleCenter);
            AddText(p.transform, "Slice it. Shoot it. Master the chaos.", 32, new Color(1, 0.92f, 0.72f), new Vector2(0, 465), new Vector2(880, 60), TextAnchor.MiddleCenter);

            AddButton(p.transform, "PLAY", Citrus, Color.white, new Vector2(0, 220), new Vector2(680, 136), () => ShowScreen(ScreenId.WorldSelect));
            AddButton(p.transform, "GAME MODES", Lime, Color.white, new Vector2(0, 55), new Vector2(680, 114), () => ShowScreen(ScreenId.ModeSelect));
            AddButton(p.transform, "FRUIT COLLECTION", new Color(0.76f, 0.22f, 0.48f), Color.white, new Vector2(-175, -95), new Vector2(330, 108), () => ShowScreen(ScreenId.FruitCollection));
            AddButton(p.transform, "REWARDS & SHOP", Gold, Espresso, new Vector2(175, -95), new Vector2(330, 108), () => ShowScreen(ScreenId.Rewards));
            AddButton(p.transform, "ACHIEVEMENTS", Frost, Espresso, new Vector2(-175, -230), new Vector2(330, 108), () => ShowScreen(ScreenId.Achievements));
            AddButton(p.transform, "STATISTICS", new Color(0.45f, 0.52f, 0.62f), Color.white, new Vector2(175, -230), new Vector2(330, 108), () => ShowScreen(ScreenId.Statistics));
            AddButton(p.transform, "SETTINGS", Espresso, Cream, new Vector2(0, -375), new Vector2(460, 102), () => ShowScreen(ScreenId.Settings));
            return p;
        }

        private GameObject BuildModeSelect()
        {
            var p = CreatePanel("Screen_ModeSelect", Espresso);
            AddText(p.transform, "CHOOSE MODE", 66, Cream, new Vector2(0, 650), new Vector2(880, 100), TextAnchor.MiddleCenter);
            AddButton(p.transform, "FRUIT SLICE\nQuick Swipe Arcade", Citrus, Color.white, new Vector2(0, 270), new Vector2(760, 210), () =>
            {
                GameManager.Instance?.SelectMode(GameMode.Slice);
                GameManager.Instance?.StartLevel(1);
            });
            AddButton(p.transform, "FRUIT SHOOTER\nAim & Launch Targets", Lime, Color.white, new Vector2(0, 10), new Vector2(760, 210), () =>
            {
                GameManager.Instance?.SelectMode(GameMode.Shooter);
                GameManager.Instance?.StartLevel(2);
            });
            AddButton(p.transform, "ENDLESS CHAOS\nSurvival High Score", Berry, Color.white, new Vector2(0, -250), new Vector2(760, 210), () =>
            {
                GameManager.Instance?.StartLevel(22);
            });
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -680), new Vector2(420, 104), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private GameObject BuildWorldSelect()
        {
            var p = CreatePanel("Screen_WorldSelect", Espresso);
            AddText(p.transform, "SELECT WORLD", 62, Cream, new Vector2(0, 800), new Vector2(860, 90), TextAnchor.MiddleCenter);
            var list = new GameObject("WorldList");
            list.transform.SetParent(p.transform, false);
            var rt = list.AddComponent<RectTransform>();
            rt.anchoredPosition = new Vector2(0, 40);
            rt.sizeDelta = new Vector2(920, 1280);
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(420, 102), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private void RebuildWorldList()
        {
            var list = _screens[ScreenId.WorldSelect].transform.Find("WorldList");
            ClearChildren(list);
            var worlds = GameManager.Instance?.LevelsDb?.worlds;
            if (worlds == null) return;

            for (int i = 0; i < worlds.Count; i++)
            {
                var w = worlds[i];
                bool unlocked = ProgressionManager.Instance == null || ProgressionManager.Instance.IsWorldUnlocked(w.worldId);
                ColorUtility.TryParseHtmlString(w.accentHex, out var col);
                if (!unlocked) col = new Color(0.28f, 0.28f, 0.32f);
                string label = unlocked ? $"WORLD {w.worldId}: {w.name}" : $"LOCKED ({w.starsRequired}★) — {w.name}";
                int wid = w.worldId;
                AddButton(list, label, col, Color.white, new Vector2(0, 520 - i * 195), new Vector2(860, 152), () =>
                {
                    if (!unlocked) { AudioManager.Instance?.PlaySfx("sfx_ui_click"); return; }
                    _selectedWorldForLevels = wid;
                    ShowScreen(ScreenId.LevelSelect);
                });
            }
        }

        private GameObject BuildLevelSelect()
        {
            var p = CreatePanel("Screen_LevelSelect", Espresso);
            AddText(p.transform, "SELECT LEVEL", 60, Cream, new Vector2(0, 800), new Vector2(860, 90), TextAnchor.MiddleCenter);
            var grid = new GameObject("LevelGrid");
            grid.transform.SetParent(p.transform, false);
            var rt = grid.AddComponent<RectTransform>();
            rt.anchoredPosition = new Vector2(0, 30);
            rt.sizeDelta = new Vector2(920, 1280);
            AddButton(p.transform, "BACK TO WORLDS", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(520, 102), () => ShowScreen(ScreenId.WorldSelect));
            return p;
        }

        private void RebuildLevelGrid()
        {
            var grid = _screens[ScreenId.LevelSelect].transform.Find("LevelGrid");
            ClearChildren(grid);
            var levels = GameManager.Instance?.LevelsDb?.levels;
            if (levels == null) return;

            int shown = 0;
            for (int i = 0; i < levels.Count; i++)
            {
                var l = levels[i];
                if (l.worldId != _selectedWorldForLevels) continue;
                int col = shown % 3;
                int row = shown / 3;
                float x = (col - 1) * 290f;
                float y = 460f - row * 235f;
                int stars = ProgressionManager.Instance?.GetLevelProgress(l.levelId).bestStars ?? 0;
                string starStr = new string('★', stars) + new string('☆', Mathf.Max(0, 3 - stars));
                Color btnCol = l.boss != null ? Berry : (l.ParsedMode == GameMode.Shooter ? Frost : Citrus);
                int lid = l.levelId;
                AddButton(grid, $"L{l.levelId}\n{l.mode}\n{starStr}", btnCol, Color.white, new Vector2(x, y), new Vector2(256, 196), () =>
                {
                    GameManager.Instance?.StartLevel(lid);
                });
                shown++;
            }
        }

        private GameObject BuildGameplayHUD()
        {
            var p = CreatePanel("Screen_GameplayHUD", Color.clear);
            _hudScore = AddText(p.transform, "0", 72, Color.white, new Vector2(-240, 810), new Vector2(460, 100), TextAnchor.MiddleLeft);
            _hudTimer = AddText(p.transform, "60s", 46, Gold, new Vector2(210, 825), new Vector2(220, 70), TextAnchor.MiddleRight);
            _hudLives = AddText(p.transform, "♥ 3", 44, Berry, new Vector2(210, 760), new Vector2(220, 60), TextAnchor.MiddleRight);
            _hudCombo = AddText(p.transform, "", 54, Gold, new Vector2(0, 610), new Vector2(600, 90), TextAnchor.MiddleCenter);
            _hudObjective = AddText(p.transform, "Slice: 0/12", 34, Cream, new Vector2(-120, 725), new Vector2(620, 56), TextAnchor.MiddleLeft);

            // Progress bar
            var barBg = CreateRect(p.transform, "ProgressBg", new Color(0, 0, 0, 0.45f), new Vector2(-120, 675), new Vector2(620, 24));
            _hudProgressFill = CreateFillImage(barBg.transform, Lime);

            // Boss HP bar
            _hudBossGroup = CreateRect(p.transform, "BossBar", new Color(0, 0, 0, 0.65f), new Vector2(0, 535), new Vector2(760, 44));
            _hudBossFill = CreateFillImage(_hudBossGroup.transform, Berry);
            _hudBossLabel = AddText(_hudBossGroup.transform, "BOSS", 26, Color.white, Vector2.zero, new Vector2(740, 40), TextAnchor.MiddleCenter);
            _hudBossGroup.SetActive(false);

            // Pause button (touch-friendly >= 104px)
            AddButton(p.transform, "II", Espresso, Cream, new Vector2(420, 800), new Vector2(116, 116), () =>
            {
                GameManager.Instance?.TogglePause();
                ShowScreen(ScreenId.Pause);
            });

            // Shooter ammo & projectile selector bar
            _ammoBar = CreateRect(p.transform, "AmmoBar", new Color(0.12f, 0.10f, 0.08f, 0.72f), new Vector2(0, -780), new Vector2(980, 128));
            _ammoLabel = AddText(_ammoBar.transform, "AMMO: 14", 32, Gold, new Vector2(-340, 0), new Vector2(240, 80), TextAnchor.MiddleCenter);
            AddButton(_ammoBar.transform, "STD", Citrus, Color.white, new Vector2(-105, 0), new Vector2(140, 88), () => LauncherController.Instance?.CycleProjectileType(ProjectileType.Standard));
            AddButton(_ammoBar.transform, "SPLIT", Lime, Color.white, new Vector2(55, 0), new Vector2(140, 88), () => LauncherController.Instance?.CycleProjectileType(ProjectileType.Split));
            AddButton(_ammoBar.transform, "PIERCE", Gold, Espresso, new Vector2(215, 0), new Vector2(150, 88), () => LauncherController.Instance?.CycleProjectileType(ProjectileType.Piercing));
            AddButton(_ammoBar.transform, "BOOM", Berry, Color.white, new Vector2(380, 0), new Vector2(140, 88), () => LauncherController.Instance?.CycleProjectileType(ProjectileType.Explosive));
            _ammoBar.SetActive(false);
            return p;
        }

        private GameObject BuildPause()
        {
            var p = CreatePanel("Screen_Pause", new Color(0.10f, 0.08f, 0.07f, 0.86f));
            AddText(p.transform, "PAUSED", 78, Cream, new Vector2(0, 380), new Vector2(720, 120), TextAnchor.MiddleCenter);
            AddButton(p.transform, "RESUME", Lime, Color.white, new Vector2(0, 140), new Vector2(600, 124), () =>
            {
                GameManager.Instance?.TogglePause();
                ShowScreen(ScreenId.GameplayHUD);
            });
            AddButton(p.transform, "RESTART", Citrus, Color.white, new Vector2(0, -20), new Vector2(600, 120), () =>
            {
                LevelManager.Instance?.RetryLevel();
                ShowScreen(ScreenId.GameplayHUD);
            });
            AddButton(p.transform, "SETTINGS", Frost, Espresso, new Vector2(0, -175), new Vector2(600, 114), () => ShowScreen(ScreenId.Settings));
            AddButton(p.transform, "MAIN MENU", new Color(0.35f, 0.32f, 0.32f), Color.white, new Vector2(0, -330), new Vector2(600, 114), () =>
            {
                GameManager.Instance?.ReturnToMainMenu();
                ShowScreen(ScreenId.MainMenu);
            });
            return p;
        }

        private GameObject BuildLevelResult(bool victory)
        {
            var p = CreatePanel(victory ? "Screen_Victory" : "Screen_Failed", Espresso);
            var title = AddText(p.transform, victory ? "LEVEL COMPLETE!" : "LEVEL FAILED", 72, victory ? Lime : Berry, new Vector2(0, 420), new Vector2(880, 120), TextAnchor.MiddleCenter);
            var stars = AddText(p.transform, victory ? "★★★" : "☆☆☆", 96, Gold, new Vector2(0, 250), new Vector2(600, 130), TextAnchor.MiddleCenter);
            var stats = AddText(p.transform, "Score: 0", 42, Cream, new Vector2(0, 60), new Vector2(820, 220), TextAnchor.MiddleCenter);
            if (victory) { _resultTitle = title; _resultStars = stars; _resultStats = stats; }

            if (victory)
            {
                AddButton(p.transform, "NEXT LEVEL", Lime, Color.white, new Vector2(0, -180), new Vector2(620, 128), () =>
                {
                    LevelManager.Instance?.NextLevel();
                    ShowScreen(ScreenId.GameplayHUD);
                });
            }
            AddButton(p.transform, "REPLAY", Citrus, Color.white, new Vector2(0, victory ? -335 : -180), new Vector2(620, 120), () =>
            {
                LevelManager.Instance?.RetryLevel();
                ShowScreen(ScreenId.GameplayHUD);
            });
            AddButton(p.transform, "MAIN MENU", new Color(0.34f, 0.34f, 0.38f), Color.white, new Vector2(0, victory ? -485 : -335), new Vector2(620, 110), () =>
            {
                GameManager.Instance?.ReturnToMainMenu();
                ShowScreen(ScreenId.MainMenu);
            });
            return p;
        }

        private GameObject BuildRewards()
        {
            var p = CreatePanel("Screen_Rewards", Espresso);
            AddText(p.transform, "REWARDS & SHOP", 60, Gold, new Vector2(0, 800), new Vector2(880, 90), TextAnchor.MiddleCenter);
            var body = new GameObject("RewardsList");
            body.transform.SetParent(p.transform, false);
            body.AddComponent<RectTransform>().sizeDelta = new Vector2(920, 1300);
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(420, 102), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private void RebuildRewards()
        {
            var body = _screens[ScreenId.Rewards].transform.Find("RewardsList");
            ClearChildren(body);
            var pm = ProgressionManager.Instance;
            var db = GameManager.Instance?.ProgressionDb;
            if (pm == null || db == null) return;

            var daily = pm.GetTodayChallenge();
            if (daily != null)
            {
                int val = pm.GetMetricValue(daily.metric);
                string status = SaveManager.Instance.Data.dailyClaimed ? "CLAIMED" : $"{val}/{daily.target} — +{daily.coinReward}●";
                AddButton(body, $"DAILY: {daily.title}\n{status}", Gold, Espresso, new Vector2(0, 560), new Vector2(860, 150), () =>
                {
                    pm.ClaimDailyChallenge();
                    RebuildRewards();
                });
            }

            float y = 350f;
            foreach (var trail in db.sliceTrails)
            {
                bool owned = SaveManager.Instance.Data.unlockedSliceTrails.Contains(trail.id);
                string lbl = owned ? $"{trail.name} (EQUIP)" : $"{trail.name} — {trail.cost}●";
                AddButton(body, lbl, Citrus, Color.white, new Vector2(0, y), new Vector2(820, 108), () =>
                {
                    pm.BuyOrEquipSliceTrail(trail.id, trail.cost);
                    RebuildRewards();
                });
                y -= 130f;
            }
            foreach (var lskin in db.launcherSkins)
            {
                bool owned = SaveManager.Instance.Data.unlockedLauncherSkins.Contains(lskin.id);
                string lbl = owned ? $"{lskin.name} (EQUIP)" : $"{lskin.name} — {lskin.cost}●";
                AddButton(body, lbl, Frost, Espresso, new Vector2(0, y), new Vector2(820, 108), () =>
                {
                    pm.BuyOrEquipLauncherSkin(lskin.id, lskin.cost);
                    RebuildRewards();
                });
                y -= 130f;
            }
        }

        private GameObject BuildFruitCollection()
        {
            var p = CreatePanel("Screen_Collection", Espresso);
            AddText(p.transform, "FRUIT COLLECTION", 58, Cream, new Vector2(0, 800), new Vector2(880, 90), TextAnchor.MiddleCenter);
            var list = new GameObject("CollectionGrid");
            list.transform.SetParent(p.transform, false);
            list.AddComponent<RectTransform>().sizeDelta = new Vector2(920, 1300);
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(420, 102), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private void RebuildCollection()
        {
            var grid = _screens[ScreenId.FruitCollection].transform.Find("CollectionGrid");
            ClearChildren(grid);
            var fruits = GameManager.Instance?.FruitsDb?.fruits;
            var save = SaveManager.Instance?.Data;
            if (fruits == null || save == null) return;

            int shown = 0;
            foreach (var f in fruits)
            {
                if (f.family == "special") continue;
                bool found = save.discoveredFruits.Contains(f.id);
                int col = shown % 2;
                int row = shown / 2;
                ColorUtility.TryParseHtmlString(f.skinHex, out var c);
                if (!found) c = new Color(0.28f, 0.28f, 0.32f);
                string txt = found ? $"{f.displayName}\n{f.basePoints} pts • {f.hitPoints} HP" : $"??? (World {f.unlockWorld})";
                AddButton(grid, txt, c, Color.white, new Vector2(col == 0 ? -225 : 225, 490 - row * 165), new Vector2(420, 140), () => { });
                shown++;
            }
        }

        private GameObject BuildSettings()
        {
            var p = CreatePanel("Screen_Settings", Espresso);
            AddText(p.transform, "SETTINGS", 66, Cream, new Vector2(0, 740), new Vector2(820, 100), TextAnchor.MiddleCenter);
            var s = SaveManager.Instance?.Data ?? new SaveData();

            AddButton(p.transform, $"MUSIC: {(s.musicEnabled ? "ON" : "OFF")}", Lime, Color.white, new Vector2(0, 420), new Vector2(680, 118), () =>
            {
                s.musicEnabled = !s.musicEnabled;
                AudioManager.Instance?.ApplyVolumeSettings();
                SaveManager.Instance?.Save();
                BuildSettingsRefresh(ScreenId.Settings);
            });
            AddButton(p.transform, $"SOUND SFX: {(s.sfxEnabled ? "ON" : "OFF")}", Citrus, Color.white, new Vector2(0, 270), new Vector2(680, 118), () =>
            {
                s.sfxEnabled = !s.sfxEnabled;
                SaveManager.Instance?.Save();
                BuildSettingsRefresh(ScreenId.Settings);
            });
            AddButton(p.transform, $"HAPTICS: {(s.hapticsEnabled ? "ON" : "OFF")}", Frost, Espresso, new Vector2(0, 120), new Vector2(680, 118), () =>
            {
                s.hapticsEnabled = !s.hapticsEnabled;
                if (s.hapticsEnabled) HapticManager.Instance?.PlaySelection();
                SaveManager.Instance?.Save();
                BuildSettingsRefresh(ScreenId.Settings);
            });
            AddButton(p.transform, $"QUALITY: {(QualityTier)s.qualityTier}", Gold, Espresso, new Vector2(0, -30), new Vector2(680, 118), () =>
            {
                s.qualityTier = (s.qualityTier + 1) % 3;
                GameManager.Instance?.ApplyQualityTier((QualityTier)s.qualityTier);
                SaveManager.Instance?.Save();
                BuildSettingsRefresh(ScreenId.Settings);
            });
            AddButton(p.transform, $"120Hz PROMOTION: {(s.highRefreshRate ? "ON" : "OFF")}", new Color(0.58f, 0.36f, 0.85f), Color.white, new Vector2(0, -180), new Vector2(680, 118), () =>
            {
                s.highRefreshRate = !s.highRefreshRate;
                GameManager.Instance?.ApplyDevicePreferences();
                SaveManager.Instance?.Save();
                BuildSettingsRefresh(ScreenId.Settings);
            });
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -680), new Vector2(460, 108), () =>
            {
                if (GameManager.Instance?.CurrentState == GameState.Paused) ShowScreen(ScreenId.Pause);
                else ShowScreen(ScreenId.MainMenu);
            });
            return p;
        }

        private void BuildSettingsRefresh(ScreenId id)
        {
            Destroy(_screens[id]);
            _screens[id] = BuildSettings();
            ShowScreen(id);
        }

        private GameObject BuildAchievements()
        {
            var p = CreatePanel("Screen_Achievements", Espresso);
            AddText(p.transform, "ACHIEVEMENTS", 58, Cream, new Vector2(0, 800), new Vector2(880, 90), TextAnchor.MiddleCenter);
            var list = new GameObject("AchList");
            list.transform.SetParent(p.transform, false);
            list.AddComponent<RectTransform>().sizeDelta = new Vector2(920, 1300);
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(420, 102), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private void RebuildAchievements()
        {
            var list = _screens[ScreenId.Achievements].transform.Find("AchList");
            ClearChildren(list);
            var pm = ProgressionManager.Instance;
            var achs = GameManager.Instance?.ProgressionDb?.achievements;
            if (pm == null || achs == null) return;

            for (int i = 0; i < Mathf.Min(8, achs.Count); i++)
            {
                var a = achs[i];
                int val = pm.GetMetricValue(a.metric);
                bool claimed = SaveManager.Instance.Data.claimedAchievements.Contains(a.id);
                Color col = claimed ? Lime : (val >= a.target ? Gold : new Color(0.28f, 0.28f, 0.32f));
                string tag = claimed ? "CLAIMED" : $"{val}/{a.target} (+{a.coinReward}●)";
                string aid = a.id;
                AddButton(list, $"{a.title} — {tag}\n{a.description}", col, claimed ? Color.white : (val >= a.target ? Espresso : Cream),
                    new Vector2(0, 520 - i * 150), new Vector2(880, 130), () =>
                    {
                        pm.ClaimAchievement(aid);
                        RebuildAchievements();
                    });
            }
        }

        private GameObject BuildStatistics()
        {
            var p = CreatePanel("Screen_Statistics", Espresso);
            AddText(p.transform, "PLAYER STATISTICS", 58, Cream, new Vector2(0, 760), new Vector2(880, 90), TextAnchor.MiddleCenter);
            AddText(p.transform, "", 38, Cream, new Vector2(0, 40), new Vector2(860, 1080), TextAnchor.MiddleCenter).name = "StatsText";
            AddButton(p.transform, "BACK", new Color(0.32f, 0.32f, 0.36f), Color.white, new Vector2(0, -760), new Vector2(420, 102), () => ShowScreen(ScreenId.MainMenu));
            return p;
        }

        private void RebuildStatistics()
        {
            var t = _screens[ScreenId.Statistics].transform.Find("StatsText")?.GetComponent<Text>();
            var s = SaveManager.Instance?.Data;
            if (t == null || s == null) return;
            float acc = s.totalShots > 0 ? (100f * s.totalHits / s.totalShots) : 0f;
            t.text =
                $"Total Stars: {ProgressionManager.Instance?.GetTotalStars() ?? 0}\n\n" +
                $"Fruits Sliced: {s.totalSlices}\n\n" +
                $"Critical Hits: {s.totalCriticals}\n\n" +
                $"Best Combo: {s.bestCombo}x\n\n" +
                $"Shooter Accuracy: {acc:F1}%\n\n" +
                $"Bosses Defeated: {s.bossesDefeated}/3\n\n" +
                $"Codex Discovered: {s.discoveredFruits.Count}/14\n\n" +
                $"Lifetime Coins: {s.lifetimeCoins}";
        }

        // ---------- EVENT HANDLERS ----------

        private void OnScoreChanged(ScoreChangedEvent ev)
        {
            if (_hudScore != null) _hudScore.text = ev.Score.ToString("N0");
        }

        private void OnComboChanged(ComboChangedEvent ev)
        {
            if (_hudCombo != null)
                _hudCombo.text = ev.ComboCount >= 2 ? $"{ev.ComboCount} COMBO!  {ev.Multiplier}x" : "";
        }

        private void OnBossUpdated(BossUpdatedEvent ev)
        {
            if (_hudBossGroup == null) return;
            _hudBossGroup.SetActive(ev.CurrentHp > 0);
            if (_hudBossFill != null) _hudBossFill.fillAmount = ev.MaxHp > 0 ? (float)ev.CurrentHp / ev.MaxHp : 0f;
            if (_hudBossLabel != null) _hudBossLabel.text = $"{ev.BossName}  (Phase {ev.Phase})  {ev.CurrentHp}/{ev.MaxHp}";
        }

        private void OnLevelStateChanged(LevelStateEvent ev)
        {
            if (ev.NewState == GameState.Playing) ShowScreen(ScreenId.GameplayHUD);
            else if (ev.NewState == GameState.Paused) ShowScreen(ScreenId.Pause);
            else if (ev.NewState == GameState.Victory)
            {
                ShowScreen(ScreenId.LevelCompleted);
                if (_resultStars != null) _resultStars.text = new string('★', ev.StarsEarned) + new string('☆', Mathf.Max(0, 3 - ev.StarsEarned));
                if (_resultStats != null) _resultStats.text = $"Score: {ScoreManager.Instance?.CurrentScore ?? 0:N0}\nBest Combo: {ComboManager.Instance?.BestComboThisRun ?? 0}x\n{ev.Reason}";
            }
            else if (ev.NewState == GameState.Defeat)
            {
                ShowScreen(ScreenId.LevelFailed);
            }
        }

        // ---------- UI HELPERS ----------

        private GameObject CreatePanel(string name, Color bg)
        {
            var go = new GameObject(name);
            go.transform.SetParent(_safeRoot, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            if (bg.a > 0f)
            {
                var img = go.AddComponent<Image>();
                img.color = bg;
            }
            return go;
        }

        private GameObject CreateRect(Transform parent, string name, Color bg, Vector2 pos, Vector2 size)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            var img = go.AddComponent<Image>();
            img.color = bg;
            return go;
        }

        private Image CreateFillImage(Transform parent, Color color)
        {
            var go = new GameObject("Fill");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            var img = go.AddComponent<Image>();
            img.color = color;
            img.type = Image.Type.Filled;
            img.fillMethod = Image.FillMethod.Horizontal;
            return img;
        }

        private Text AddText(Transform parent, string text, int size, Color color, Vector2 pos, Vector2 box, TextAnchor align)
        {
            var go = new GameObject("Text");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchoredPosition = pos;
            rt.sizeDelta = box;
            var t = go.AddComponent<Text>();
            t.text = text;
            t.font = _font;
            t.fontSize = size;
            t.fontStyle = FontStyle.Bold;
            t.color = color;
            t.alignment = align;
            t.raycastTarget = false;
            return t;
        }

        private Button AddButton(Transform parent, string label, Color bg, Color fg, Vector2 pos, Vector2 size, UnityEngine.Events.UnityAction onClick)
        {
            var go = CreateRect(parent, "Btn_" + label.Replace("\n", "_"), bg, pos, size);
            var btn = go.AddComponent<Button>();
            btn.onClick.AddListener(() =>
            {
                AudioManager.Instance?.PlaySfx("sfx_ui_click", 0.7f);
                HapticManager.Instance?.PlayLight();
                onClick?.Invoke();
            });
            var t = AddText(go.transform, label, 30, fg, Vector2.zero, size - new Vector2(24, 16), TextAnchor.MiddleCenter);
            t.fontSize = size.y >= 150 ? 36 : 30;
            return btn;
        }

        private static void ClearChildren(Transform tr)
        {
            if (tr == null) return;
            for (int i = tr.childCount - 1; i >= 0; i--) Destroy(tr.GetChild(i).gameObject);
        }

        private void OnDestroy()
        {
            GameEventBus.Unsubscribe<ScoreChangedEvent>(OnScoreChanged);
            GameEventBus.Unsubscribe<ComboChangedEvent>(OnComboChanged);
            GameEventBus.Unsubscribe<LevelStateEvent>(OnLevelStateChanged);
            GameEventBus.Unsubscribe<BossUpdatedEvent>(OnBossUpdated);
            if (Instance == this)
            {
                ServiceRegistry.Unregister<UIManager>();
                Instance = null;
            }
        }
    }
}
