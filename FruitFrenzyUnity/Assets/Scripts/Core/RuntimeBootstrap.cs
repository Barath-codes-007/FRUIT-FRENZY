using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Gameplay;
using FruitFrenzy.Progression;
using FruitFrenzy.UI;
using FruitFrenzy.VFX;
using UnityEngine;
using UnityEngine.EventSystems;

namespace FruitFrenzy.Core
{
    /// <summary>
    /// Ensures all core services exist on launch in any scene (Boot, MainMenu, or Gameplay)
    /// so developers can press Play from any scene during testing.
    /// </summary>
    public static class RuntimeBootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
        private static void EnsurePersistentManagers()
        {
            if (Object.FindFirstObjectByType<SaveManager>() != null) return;

            var root = new GameObject("[FruitFrenzy_Services]");
            Object.DontDestroyOnLoad(root);

            root.AddComponent<SaveManager>();
            root.AddComponent<GameManager>();
            root.AddComponent<AudioManager>();
            root.AddComponent<HapticManager>();
            root.AddComponent<ProgressionManager>();
        }
    }

    /// <summary>
    /// Wires scene-local gameplay managers on Gameplay.unity when loaded.
    /// </summary>
    public class GameplaySceneInstaller : MonoBehaviour
    {
        private void Awake()
        {
            if (Camera.main != null)
            {
                Camera.main.transform.position = new Vector3(0f, 0f, -13.5f);
                Camera.main.fieldOfView = 36f;
                Camera.main.clearFlags = CameraClearFlags.SolidColor;
            }

            if (FindFirstObjectByType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem");
                es.AddComponent<EventSystem>();
                es.AddComponent<StandaloneInputModule>();
            }

            EnsureComponent<PhysicsController>();
            EnsureComponent<DifficultyManager>();
            EnsureComponent<ComboManager>();
            EnsureComponent<ScoreManager>();
            EnsureComponent<FruitManager>();
            EnsureComponent<FruitSpawner>();
            EnsureComponent<FruitSlicingSystem>();
            EnsureComponent<VFXManager>();

            if (LauncherController.Instance == null)
            {
                var launcherGo = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                launcherGo.name = "FruitLauncher";
                launcherGo.transform.position = new Vector3(0f, -4.15f, 0f);
                launcherGo.transform.localScale = new Vector3(0.55f, 0.55f, 0.55f);
                var col = launcherGo.GetComponent<Collider>();
                if (col != null) Destroy(col);
                launcherGo.AddComponent<LauncherController>();
            }

            EnsureComponent<UIManager>();
            EnsureComponent<LevelManager>();
        }

        private T EnsureComponent<T>() where T : Component
        {
            var existing = FindFirstObjectByType<T>();
            if (existing != null) return existing;
            var go = new GameObject(typeof(T).Name);
            return go.AddComponent<T>();
        }
    }
}
