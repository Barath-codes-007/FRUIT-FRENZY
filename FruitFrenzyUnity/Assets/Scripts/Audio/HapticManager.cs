using System.Runtime.InteropServices;
using FruitFrenzy.Core;
using FruitFrenzy.Progression;
using UnityEngine;

namespace FruitFrenzy.Audio
{
    /// <summary>
    /// Cross-platform haptic feedback wrapper backed by native iOS Core Haptics / UIImpactFeedbackGenerator.
    /// Safely no-ops in Unity Editor or non-iOS platforms.
    /// </summary>
    public class HapticManager : MonoBehaviour
    {
        public static HapticManager Instance { get; private set; }

#if UNITY_IOS && !UNITY_EDITOR
        [DllImport("__Internal")] private static extern void FFHaptics_Init();
        [DllImport("__Internal")] private static extern void FFHaptics_PlayImpact(int style);
        [DllImport("__Internal")] private static extern void FFHaptics_PlayNotification(int type);
        [DllImport("__Internal")] private static extern void FFHaptics_PlaySelection();
#endif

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

#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_Init();
#endif
        }

        private bool IsEnabled => SaveManager.Instance == null || SaveManager.Instance.Data.hapticsEnabled;

        public void PlayLight()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayImpact(0);
#endif
        }

        public void PlayMedium()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayImpact(1);
#endif
        }

        public void PlayHeavy()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayImpact(2);
#endif
        }

        public void PlaySuccess()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayNotification(0);
#endif
        }

        public void PlayWarning()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayNotification(1);
#endif
        }

        public void PlayError()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlayNotification(2);
#endif
        }

        public void PlaySelection()
        {
            if (!IsEnabled) return;
#if UNITY_IOS && !UNITY_EDITOR
            FFHaptics_PlaySelection();
#endif
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<HapticManager>();
                Instance = null;
            }
        }
    }
}
