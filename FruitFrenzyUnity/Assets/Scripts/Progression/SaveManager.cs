using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Progression
{
    [Serializable]
    internal class SaveEnvelope
    {
        public int schemaVersion = 1;
        public string payloadJson;
        public string sha256;
    }

    /// <summary>
    /// Versioned local save system with SHA-256 tamper/corruption detection,
    /// atomic write-to-temp replacement, and .bak automatic recovery.
    /// </summary>
    [DefaultExecutionOrder(-120)]
    public class SaveManager : MonoBehaviour
    {
        public static SaveManager Instance { get; private set; }

        public const int CurrentSchemaVersion = 1;
        public SaveData Data { get; private set; } = new SaveData();

        private string SavePath => Path.Combine(Application.persistentDataPath, "fruit_frenzy_save.json");
        private string BackupPath => SavePath + ".bak";
        private string TempPath => SavePath + ".tmp";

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

            Load();
        }

        public void Load()
        {
            if (TryReadEnvelope(SavePath, out var primary))
            {
                Data = Migrate(primary);
                EnsureDailyReset();
                return;
            }

            if (TryReadEnvelope(BackupPath, out var backup))
            {
                Debug.LogWarning("[SaveManager] Primary save corrupted or missing; restored from backup.");
                Data = Migrate(backup);
                EnsureDailyReset();
                Save();
                return;
            }

            Data = new SaveData();
            EnsureDailyReset();
            Save();
        }

        private bool TryReadEnvelope(string path, out SaveData data)
        {
            data = null;
            if (!File.Exists(path)) return false;

            try
            {
                string raw = File.ReadAllText(path, Encoding.UTF8);
                var env = JsonUtility.FromJson<SaveEnvelope>(raw);
                if (env == null || string.IsNullOrEmpty(env.payloadJson)) return false;

                string expected = ComputeSha256(env.payloadJson);
                if (!string.Equals(expected, env.sha256, StringComparison.OrdinalIgnoreCase))
                {
                    Debug.LogWarning($"[SaveManager] Checksum mismatch in {path}");
                    return false;
                }

                data = JsonUtility.FromJson<SaveData>(env.payloadJson);
                return data != null;
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[SaveManager] Failed reading {path}: {ex.Message}");
                return false;
            }
        }

        private SaveData Migrate(SaveData loaded)
        {
            if (loaded == null) return new SaveData();
            // Future migrations (e.g., v1 -> v2) apply here cleanly
            loaded.schemaVersion = CurrentSchemaVersion;
            if (loaded.unlockedFruitSkins == null || loaded.unlockedFruitSkins.Count == 0)
                loaded.unlockedFruitSkins = new System.Collections.Generic.List<string> { "skin_classic" };
            if (loaded.unlockedSliceTrails == null || loaded.unlockedSliceTrails.Count == 0)
                loaded.unlockedSliceTrails = new System.Collections.Generic.List<string> { "trail_ivory" };
            if (loaded.unlockedLauncherSkins == null || loaded.unlockedLauncherSkins.Count == 0)
                loaded.unlockedLauncherSkins = new System.Collections.Generic.List<string> { "launcher_orchard" };
            return loaded;
        }

        private void EnsureDailyReset()
        {
            string today = DateTime.UtcNow.ToString("yyyy-MM-dd");
            if (Data.dailyDateKey != today)
            {
                Data.dailyDateKey = today;
                Data.dailySlices = 0;
                Data.dailyBestCombo = 0;
                Data.dailyCriticals = 0;
                Data.dailyHits = 0;
                Data.dailyThreeStars = 0;
                Data.dailySpecials = 0;
                Data.dailyLevelsCleared = 0;
                Data.dailyClaimed = false;
            }
        }

        public void Save()
        {
            try
            {
                EnsureDailyReset();
                string payload = JsonUtility.ToJson(Data);
                var env = new SaveEnvelope
                {
                    schemaVersion = CurrentSchemaVersion,
                    payloadJson = payload,
                    sha256 = ComputeSha256(payload)
                };
                string json = JsonUtility.ToJson(env, true);

                File.WriteAllText(TempPath, json, Encoding.UTF8);
                if (File.Exists(SavePath))
                {
                    File.Copy(SavePath, BackupPath, true);
                    File.Delete(SavePath);
                }
                File.Move(TempPath, SavePath);
            }
            catch (Exception ex)
            {
                Debug.LogError($"[SaveManager] Save failed: {ex.Message}");
            }
        }

        public void ResetProgress()
        {
            Data = new SaveData();
            EnsureDailyReset();
            Save();
        }

        public static string ComputeSha256(string input)
        {
            using (var sha = SHA256.Create())
            {
                byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(input ?? ""));
                var sb = new StringBuilder(64);
                for (int i = 0; i < bytes.Length; i++) sb.Append(bytes[i].ToString("x2"));
                return sb.ToString();
            }
        }

        private void OnApplicationPause(bool pauseStatus)
        {
            if (pauseStatus) Save();
        }

        private void OnApplicationQuit()
        {
            Save();
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<SaveManager>();
                Instance = null;
            }
        }
    }
}
