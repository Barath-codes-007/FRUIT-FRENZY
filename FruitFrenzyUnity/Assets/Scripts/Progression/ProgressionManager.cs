using System;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Progression
{
    /// <summary>
    /// Manages coins, star totals, world unlocks, fruit codex discovery, cosmetics shop,
    /// achievements, and deterministic daily challenge rotation.
    /// </summary>
    public class ProgressionManager : MonoBehaviour
    {
        public static ProgressionManager Instance { get; private set; }

        private SaveData Save => SaveManager.Instance.Data;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            ServiceRegistry.Register(this);
        }

        public int GetTotalStars()
        {
            int sum = 0;
            for (int i = 0; i < Save.levelProgress.Count; i++)
                sum += Save.levelProgress[i].bestStars;
            return sum;
        }

        public int GetHighestUnlockedWorld()
        {
            var db = GameManager.Instance?.LevelsDb;
            if (db == null) return 1;
            int stars = GetTotalStars();
            int highest = 1;
            for (int i = 0; i < db.worlds.Count; i++)
                if (stars >= db.worlds[i].starsRequired) highest = Mathf.Max(highest, db.worlds[i].worldId);
            return highest;
        }

        public bool IsWorldUnlocked(int worldId)
        {
            var w = GameManager.Instance?.GetWorldRecord(worldId);
            return w != null && GetTotalStars() >= w.starsRequired;
        }

        public LevelProgressEntry GetLevelProgress(int levelId)
        {
            for (int i = 0; i < Save.levelProgress.Count; i++)
                if (Save.levelProgress[i].levelId == levelId) return Save.levelProgress[i];
            var entry = new LevelProgressEntry { levelId = levelId };
            Save.levelProgress.Add(entry);
            return entry;
        }

        public void RecordLevelResult(LevelRecord level, bool victory, int score, int stars, int coinBonus)
        {
            if (level == null) return;
            var entry = GetLevelProgress(level.levelId);
            entry.attempts++;

            if (victory)
            {
                entry.clears++;
                Save.dailyLevelsCleared++;
                if (stars >= 3) Save.dailyThreeStars++;

                int prevStars = entry.bestStars;
                entry.bestStars = Mathf.Max(entry.bestStars, stars);
                entry.bestScore = Mathf.Max(entry.bestScore, score);
                Save.highestUnlockedLevel = Mathf.Max(Save.highestUnlockedLevel, level.levelId + 1);

                if (level.boss != null && !Save.defeatedBossIds.Contains(level.boss.bossId))
                {
                    Save.defeatedBossIds.Add(level.boss.bossId);
                    Save.bossesDefeated = Save.defeatedBossIds.Count;
                }

                int newStarBonus = Mathf.Max(0, stars - prevStars) * 15;
                AddCoins(level.coinReward + newStarBonus + coinBonus);
            }
            else
            {
                AddCoins(Mathf.Max(5, coinBonus / 2));
            }

            if (level.ParsedObjective == ObjectiveType.Endless)
                Save.bestSliceEndlessScore = Mathf.Max(Save.bestSliceEndlessScore, score);
            if (level.ParsedMode == GameMode.Shooter)
                Save.bestShooterScore = Mathf.Max(Save.bestShooterScore, score);

            SaveManager.Instance.Save();
        }

        public void AddCoins(int amount)
        {
            if (amount <= 0) return;
            Save.coins += amount;
            Save.lifetimeCoins += amount;
        }

        public void DiscoverFruit(string fruitId, SpecialFruitType specialType)
        {
            if (specialType != SpecialFruitType.None)
            {
                Save.dailySpecials++;
                return;
            }
            if (!Save.discoveredFruits.Contains(fruitId))
            {
                Save.discoveredFruits.Add(fruitId);
                AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
            }
        }

        public void RecordSlice(bool isCritical, int comboCount)
        {
            Save.totalSlices++;
            Save.dailySlices++;
            if (isCritical)
            {
                Save.totalCriticals++;
                Save.dailyCriticals++;
            }
            Save.bestCombo = Mathf.Max(Save.bestCombo, comboCount);
            Save.dailyBestCombo = Mathf.Max(Save.dailyBestCombo, comboCount);
        }

        public void RecordShot(bool hit, bool isCritical, int comboCount)
        {
            Save.totalShots++;
            if (hit)
            {
                Save.totalHits++;
                Save.dailyHits++;
                if (isCritical) Save.totalCriticals++;
                Save.bestCombo = Mathf.Max(Save.bestCombo, comboCount);
                Save.dailyBestCombo = Mathf.Max(Save.dailyBestCombo, comboCount);
            }
        }

        public bool BuyOrEquipFruitSkin(string skinId, int cost)
        {
            if (Save.unlockedFruitSkins.Contains(skinId))
            {
                Save.equippedFruitSkin = skinId;
                SaveManager.Instance.Save();
                AudioManager.Instance?.PlaySfx("sfx_ui_click");
                return true;
            }
            if (Save.coins < cost) return false;
            Save.coins -= cost;
            Save.unlockedFruitSkins.Add(skinId);
            Save.equippedFruitSkin = skinId;
            SaveManager.Instance.Save();
            AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
            HapticManager.Instance?.PlaySuccess();
            return true;
        }

        public bool BuyOrEquipSliceTrail(string trailId, int cost)
        {
            if (Save.unlockedSliceTrails.Contains(trailId))
            {
                Save.equippedSliceTrail = trailId;
                SaveManager.Instance.Save();
                AudioManager.Instance?.PlaySfx("sfx_ui_click");
                return true;
            }
            if (Save.coins < cost) return false;
            Save.coins -= cost;
            Save.unlockedSliceTrails.Add(trailId);
            Save.equippedSliceTrail = trailId;
            SaveManager.Instance.Save();
            AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
            HapticManager.Instance?.PlaySuccess();
            return true;
        }

        public bool BuyOrEquipLauncherSkin(string launcherId, int cost)
        {
            if (Save.unlockedLauncherSkins.Contains(launcherId))
            {
                Save.equippedLauncherSkin = launcherId;
                SaveManager.Instance.Save();
                AudioManager.Instance?.PlaySfx("sfx_ui_click");
                return true;
            }
            if (Save.coins < cost) return false;
            Save.coins -= cost;
            Save.unlockedLauncherSkins.Add(launcherId);
            Save.equippedLauncherSkin = launcherId;
            SaveManager.Instance.Save();
            AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
            HapticManager.Instance?.PlaySuccess();
            return true;
        }

        public int GetMetricValue(string metric)
        {
            return metric switch
            {
                "totalSlices" => Save.totalSlices,
                "bestCombo" => Save.bestCombo,
                "totalCriticals" => Save.totalCriticals,
                "totalHits" => Save.totalHits,
                "totalStars" => GetTotalStars(),
                "highestWorld" => GetHighestUnlockedWorld(),
                "bossesDefeated" => Save.bossesDefeated,
                "fruitsDiscovered" => Save.discoveredFruits.Count,
                "lifetimeCoins" => Save.lifetimeCoins,
                "dailySlices" => Save.dailySlices,
                "dailyBestCombo" => Save.dailyBestCombo,
                "dailyCriticals" => Save.dailyCriticals,
                "dailyHits" => Save.dailyHits,
                "dailyThreeStars" => Save.dailyThreeStars,
                "dailySpecials" => Save.dailySpecials,
                "dailyLevelsCleared" => Save.dailyLevelsCleared,
                _ => 0
            };
        }

        public bool ClaimAchievement(string achievementId)
        {
            var db = GameManager.Instance?.ProgressionDb;
            if (db == null || Save.claimedAchievements.Contains(achievementId)) return false;

            for (int i = 0; i < db.achievements.Count; i++)
            {
                var a = db.achievements[i];
                if (a.id != achievementId) continue;
                if (GetMetricValue(a.metric) < a.target) return false;
                Save.claimedAchievements.Add(a.id);
                AddCoins(a.coinReward);
                SaveManager.Instance.Save();
                AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
                HapticManager.Instance?.PlaySuccess();
                return true;
            }
            return false;
        }

        public DailyChallengeRecord GetTodayChallenge()
        {
            var list = GameManager.Instance?.ProgressionDb?.dailyChallenges;
            if (list == null || list.Count == 0) return null;
            int idx = Mathf.Abs(DateTime.UtcNow.DayOfYear) % list.Count;
            return list[idx];
        }

        public bool ClaimDailyChallenge()
        {
            var daily = GetTodayChallenge();
            if (daily == null || Save.dailyClaimed) return false;
            if (GetMetricValue(daily.metric) < daily.target) return false;
            Save.dailyClaimed = true;
            AddCoins(daily.coinReward);
            SaveManager.Instance.Save();
            AudioManager.Instance?.PlaySfx("sfx_ui_unlock");
            HapticManager.Instance?.PlaySuccess();
            return true;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<ProgressionManager>();
                Instance = null;
            }
        }
    }
}
