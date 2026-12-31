using System;
using System.Collections.Generic;
using FruitFrenzy.Core;

namespace FruitFrenzy.Data
{
    [Serializable]
    public class FruitDatabase
    {
        public int schemaVersion;
        public List<FruitRecord> fruits = new List<FruitRecord>();
    }

    [Serializable]
    public class FruitRecord
    {
        public string id;
        public string displayName;
        public string family;
        public string specialType;
        public float radius;
        public float mass;
        public int basePoints;
        public int hitPoints;
        public float speedMultiplier;
        public float sliceImpulse;
        public string skinHex;
        public string juiceHex;
        public string sfxKey;
        public int unlockWorld;
        public string meshWhole;
        public string meshHalfL;
        public string meshHalfR;
        public string description;

        public SpecialFruitType ParsedSpecialType =>
            Enum.TryParse<SpecialFruitType>(specialType, true, out var st) ? st : SpecialFruitType.None;
    }

    [Serializable]
    public class LevelDatabase
    {
        public int schemaVersion;
        public List<WorldRecord> worlds = new List<WorldRecord>();
        public List<LevelRecord> levels = new List<LevelRecord>();
    }

    [Serializable]
    public class WorldRecord
    {
        public int worldId;
        public string name;
        public string themeKey;
        public string musicKey;
        public string skyTopHex;
        public string skyBottomHex;
        public string accentHex;
        public int starsRequired;
        public string description;
    }

    [Serializable]
    public class ModifierSpec
    {
        public string type;
        public float strength;
        public float interval;
        public float duration;

        public PhysicsModifierType ParsedType =>
            Enum.TryParse<PhysicsModifierType>(type, true, out var mt) ? mt : PhysicsModifierType.Wind;
    }

    [Serializable]
    public class ObstacleSpec
    {
        public string type; // Barrier, Shield, Bumper, RotatingRing, Crate
        public float x;
        public float y;
        public float width;
        public float speed;
        public float range;
        public float rotationSpeed;
    }

    [Serializable]
    public class BossSpec
    {
        public string bossId;
        public string displayName;
        public string meshName;
        public int totalHp;
        public int phases;
        public float attackInterval;
        public string minionFruit;
    }

    [Serializable]
    public class LevelRecord
    {
        public int levelId;
        public int worldId;
        public int worldIndex;
        public string name;
        public string mode;
        public string objectiveType;
        public int targetCount;
        public float timeLimitSeconds;
        public int maxAmmo;
        public int maxLives;
        public int difficulty;
        public int[] starThresholds = new int[3];
        public string movementPattern;
        public List<string> fruitPool = new List<string>();
        public List<ModifierSpec> physicsModifiers = new List<ModifierSpec>();
        public List<ObstacleSpec> obstacles = new List<ObstacleSpec>();
        public BossSpec boss;
        public float specialFruitChance;
        public int coinReward;
        public string description;

        public GameMode ParsedMode =>
            Enum.TryParse<GameMode>(mode, true, out var gm) ? gm : GameMode.Slice;

        public ObjectiveType ParsedObjective =>
            Enum.TryParse<ObjectiveType>(objectiveType, true, out var ot) ? ot : ObjectiveType.Score;

        public MovementPattern ParsedPattern =>
            Enum.TryParse<MovementPattern>(movementPattern, true, out var mp) ? mp : MovementPattern.ArcBallistic;
    }

    [Serializable]
    public class ProgressionDatabase
    {
        public int schemaVersion;
        public List<FruitSkinRecord> fruitSkins = new List<FruitSkinRecord>();
        public List<SliceTrailRecord> sliceTrails = new List<SliceTrailRecord>();
        public List<LauncherSkinRecord> launcherSkins = new List<LauncherSkinRecord>();
        public List<AchievementRecord> achievements = new List<AchievementRecord>();
        public List<DailyChallengeRecord> dailyChallenges = new List<DailyChallengeRecord>();
    }

    [Serializable]
    public class FruitSkinRecord
    {
        public string id;
        public string name;
        public int cost;
        public string tintHex;
        public float metallic;
        public float smoothness;
    }

    [Serializable]
    public class SliceTrailRecord
    {
        public string id;
        public string name;
        public int cost;
        public string startHex;
        public string endHex;
    }

    [Serializable]
    public class LauncherSkinRecord
    {
        public string id;
        public string name;
        public int cost;
        public string meshName;
    }

    [Serializable]
    public class AchievementRecord
    {
        public string id;
        public string title;
        public string description;
        public int target;
        public string metric;
        public int coinReward;
    }

    [Serializable]
    public class DailyChallengeRecord
    {
        public string id;
        public string title;
        public string metric;
        public int target;
        public int coinReward;
    }

    [Serializable]
    public class LevelProgressEntry
    {
        public int levelId;
        public int bestStars;
        public int bestScore;
        public int attempts;
        public int clears;
    }

    [Serializable]
    public class SaveData
    {
        public int schemaVersion = 1;
        public int coins = 150;
        public int lifetimeCoins = 150;
        public int bestSliceEndlessScore;
        public int bestShooterScore;
        public int totalSlices;
        public int totalHits;
        public int totalShots;
        public int totalCriticals;
        public int bestCombo;
        public int bossesDefeated;
        public int highestUnlockedLevel = 1;

        public string equippedFruitSkin = "skin_classic";
        public string equippedSliceTrail = "trail_ivory";
        public string equippedLauncherSkin = "launcher_orchard";

        public List<string> unlockedFruitSkins = new List<string> { "skin_classic" };
        public List<string> unlockedSliceTrails = new List<string> { "trail_ivory" };
        public List<string> unlockedLauncherSkins = new List<string> { "launcher_orchard" };
        public List<string> discoveredFruits = new List<string> { "apple", "orange" };
        public List<string> claimedAchievements = new List<string>();
        public List<string> defeatedBossIds = new List<string>();
        public List<LevelProgressEntry> levelProgress = new List<LevelProgressEntry>();

        // Settings
        public bool musicEnabled = true;
        public bool sfxEnabled = true;
        public bool hapticsEnabled = true;
        public float musicVolume = 0.72f;
        public float sfxVolume = 0.90f;
        public int qualityTier = 1; // Balanced
        public bool highRefreshRate = true;

        // Daily Challenge Tracking
        public string dailyDateKey = "";
        public int dailySlices;
        public int dailyBestCombo;
        public int dailyCriticals;
        public int dailyHits;
        public int dailyThreeStars;
        public int dailySpecials;
        public int dailyLevelsCleared;
        public bool dailyClaimed;
    }
}
