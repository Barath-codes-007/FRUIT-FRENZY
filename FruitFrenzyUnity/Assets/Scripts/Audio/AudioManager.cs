using System.Collections;
using System.Collections.Generic;
using FruitFrenzy.Core;
using FruitFrenzy.Progression;
using UnityEngine;

namespace FruitFrenzy.Audio
{
    /// <summary>
    /// Pooled mobile-friendly AudioManager with randomized SFX pitch/volume variation
    /// and smooth crossfading world background music loops.
    /// </summary>
    public class AudioManager : MonoBehaviour
    {
        public static AudioManager Instance { get; private set; }

        [SerializeField] private int sfxPoolSize = 14;

        private readonly Dictionary<string, AudioClip> _clipCache = new Dictionary<string, AudioClip>(48);
        private AudioSource[] _sfxPool;
        private int _sfxCursor;
        private AudioSource _musicA;
        private AudioSource _musicB;
        private bool _useMusicA = true;
        private string _currentMusicKey;
        private Coroutine _fadeRoutine;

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

            _sfxPool = new AudioSource[sfxPoolSize];
            for (int i = 0; i < sfxPoolSize; i++)
            {
                var go = new GameObject($"SFX_Voice_{i}");
                go.transform.SetParent(transform, false);
                var src = go.AddComponent<AudioSource>();
                src.playOnAwake = false;
                src.spatialBlend = 0f;
                _sfxPool[i] = src;
            }

            _musicA = CreateMusicSource("Music_A");
            _musicB = CreateMusicSource("Music_B");

            PreloadCoreClips();
        }

        private AudioSource CreateMusicSource(string objName)
        {
            var go = new GameObject(objName);
            go.transform.SetParent(transform, false);
            var src = go.AddComponent<AudioSource>();
            src.loop = true;
            src.playOnAwake = false;
            src.spatialBlend = 0f;
            src.volume = 0f;
            return src;
        }

        private void PreloadCoreClips()
        {
            // Also register clips imported in Resources or assigned via Editor builder
            var sfxClips = Resources.LoadAll<AudioClip>("Audio/SFX");
            foreach (var c in sfxClips) _clipCache[c.name] = c;
            var musicClips = Resources.LoadAll<AudioClip>("Audio/Music");
            foreach (var c in musicClips) _clipCache[c.name] = c;
        }

        public void RegisterClip(string key, AudioClip clip)
        {
            if (!string.IsNullOrEmpty(key) && clip != null)
                _clipCache[key] = clip;
        }

        public void PlaySfx(string key, float volumeScale = 1f, float pitchJitter = 0.06f)
        {
            var save = SaveManager.Instance != null ? SaveManager.Instance.Data : null;
            if (save != null && !save.sfxEnabled) return;

            if (!_clipCache.TryGetValue(key, out var clip) || clip == null) return;

            var src = _sfxPool[_sfxCursor];
            _sfxCursor = (_sfxCursor + 1) % _sfxPool.Length;

            float baseVol = save != null ? save.sfxVolume : 0.9f;
            src.pitch = 1f + Random.Range(-pitchJitter, pitchJitter);
            src.volume = Mathf.Clamp01(baseVol * volumeScale);
            src.PlayOneShot(clip);
        }

        public void PlayComboSfx(int comboCount)
        {
            int idx = Mathf.Clamp(comboCount, 1, 8);
            PlaySfx($"sfx_combo_{idx}", 0.85f, 0.02f);
        }

        public void PlaySliceWhoosh()
        {
            int idx = Random.Range(1, 4);
            PlaySfx($"sfx_slice_whoosh_{idx}", 0.55f, 0.08f);
        }

        public void PlayMusic(string musicKey, float crossfadeSeconds = 0.9f)
        {
            if (string.IsNullOrEmpty(musicKey) || musicKey == _currentMusicKey) return;
            _currentMusicKey = musicKey;

            if (!_clipCache.TryGetValue(musicKey, out var clip) || clip == null) return;

            var next = _useMusicA ? _musicA : _musicB;
            var prev = _useMusicA ? _musicB : _musicA;
            _useMusicA = !_useMusicA;

            next.clip = clip;
            next.Play();

            if (_fadeRoutine != null) StopCoroutine(_fadeRoutine);
            _fadeRoutine = StartCoroutine(CrossfadeMusic(prev, next, crossfadeSeconds));
        }

        private IEnumerator CrossfadeMusic(AudioSource fromSrc, AudioSource toSrc, float dur)
        {
            float t = 0f;
            float fromStart = fromSrc.volume;
            while (t < dur)
            {
                t += Time.unscaledDeltaTime;
                float u = Mathf.Clamp01(t / Mathf.Max(0.05f, dur));
                float targetVol = GetTargetMusicVolume();
                fromSrc.volume = Mathf.Lerp(fromStart, 0f, u);
                toSrc.volume = Mathf.Lerp(0f, targetVol, u);
                yield return null;
            }
            fromSrc.Stop();
            fromSrc.volume = 0f;
            toSrc.volume = GetTargetMusicVolume();
        }

        public void ApplyVolumeSettings()
        {
            float mv = GetTargetMusicVolume();
            if (_musicA.isPlaying) _musicA.volume = mv;
            if (_musicB.isPlaying) _musicB.volume = mv;
        }

        private float GetTargetMusicVolume()
        {
            var save = SaveManager.Instance != null ? SaveManager.Instance.Data : null;
            if (save == null) return 0.72f;
            return save.musicEnabled ? Mathf.Clamp01(save.musicVolume) : 0f;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<AudioManager>();
                Instance = null;
            }
        }
    }
}
