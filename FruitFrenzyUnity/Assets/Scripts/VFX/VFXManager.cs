using System.Collections.Generic;
using FruitFrenzy.Core;
using FruitFrenzy.Gameplay;
using FruitFrenzy.Progression;
using UnityEngine;
using UnityEngine.UI;

namespace FruitFrenzy.VFX
{
    /// <summary>
    /// Centralized VFX manager handling dynamic slice trails, juice particle bursts,
    /// splash rings, damped camera shake, floating score popups, and darkness spotlight overlay.
    /// </summary>
    public class VFXManager : MonoBehaviour
    {
        public static VFXManager Instance { get; private set; }

        [SerializeField] private Camera targetCamera;
        [SerializeField] private TrailRenderer sliceTrail;
        [SerializeField] private RawImage darknessOverlay;
        [SerializeField] private RectTransform popupCanvas;

        private Vector3 _cameraRestPos;
        private float _shakeTimer;
        private float _shakeMagnitude;
        private Material _darknessMat;
        private readonly List<FloatingPopup> _popups = new List<FloatingPopup>(16);

        private class FloatingPopup
        {
            public Text text;
            public RectTransform rt;
            public float age;
            public float lifetime;
            public Vector3 velocity;
        }

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
            if (targetCamera == null) targetCamera = Camera.main;
            if (targetCamera != null) _cameraRestPos = targetCamera.transform.position;

            EnsureSliceTrail();
            EnsureDarknessOverlay();
        }

        private void EnsureSliceTrail()
        {
            if (sliceTrail != null) return;
            var go = new GameObject("SliceTrailRibbon");
            go.transform.SetParent(transform, false);
            sliceTrail = go.AddComponent<TrailRenderer>();
            sliceTrail.time = 0.16f;
            sliceTrail.startWidth = 0.22f;
            sliceTrail.endWidth = 0.01f;
            sliceTrail.minVertexDistance = 0.05f;
            sliceTrail.emitting = false;
            var shader = Shader.Find("FruitFrenzy/SliceTrail") ?? Shader.Find("Sprites/Default");
            sliceTrail.material = new Material(shader);
            ApplyEquippedTrailColor();
        }

        public void ApplyEquippedTrailColor()
        {
            if (sliceTrail == null) return;
            Color cStart = Color.white;
            Color cEnd = new Color(1f, 0.55f, 0.12f, 0f);
            var db = GameManager.Instance?.ProgressionDb;
            var save = SaveManager.Instance?.Data;
            if (db != null && save != null)
            {
                for (int i = 0; i < db.sliceTrails.Count; i++)
                {
                    if (db.sliceTrails[i].id == save.equippedSliceTrail)
                    {
                        ColorUtility.TryParseHtmlString(db.sliceTrails[i].startHex, out cStart);
                        ColorUtility.TryParseHtmlString(db.sliceTrails[i].endHex, out cEnd);
                        break;
                    }
                }
            }
            var grad = new Gradient();
            grad.SetKeys(
                new[] { new GradientColorKey(cStart, 0f), new GradientColorKey(cEnd, 1f) },
                new[] { new GradientAlphaKey(0.95f, 0f), new GradientAlphaKey(0f, 1f) }
            );
            sliceTrail.colorGradient = grad;
        }

        private void EnsureDarknessOverlay()
        {
            if (darknessOverlay != null)
            {
                _darknessMat = darknessOverlay.material;
                return;
            }
            var shader = Shader.Find("FruitFrenzy/DarknessSpotlight");
            if (shader == null) return;

            var canvasGo = new GameObject("DarknessCanvas");
            canvasGo.transform.SetParent(transform, false);
            var c = canvasGo.AddComponent<Canvas>();
            c.renderMode = RenderMode.ScreenSpaceOverlay;
            c.sortingOrder = 5;

            var imgGo = new GameObject("DarknessMask");
            imgGo.transform.SetParent(canvasGo.transform, false);
            darknessOverlay = imgGo.AddComponent<RawImage>();
            darknessOverlay.raycastTarget = false;
            var rt = darknessOverlay.rectTransform;
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            _darknessMat = new Material(shader);
            darknessOverlay.material = _darknessMat;
            _darknessMat.SetFloat("_Darkness", 0f);
        }

        public void BeginSliceTrail(Vector3 worldPos)
        {
            if (sliceTrail == null) return;
            ApplyEquippedTrailColor();
            sliceTrail.Clear();
            sliceTrail.transform.position = worldPos;
            sliceTrail.emitting = true;
        }

        public void UpdateSliceTrail(Vector3 worldPos)
        {
            if (sliceTrail == null) return;
            sliceTrail.transform.position = worldPos;
        }

        public void EndSliceTrail()
        {
            if (sliceTrail != null) sliceTrail.emitting = false;
        }

        public void UpdateDarknessSpotlight(Vector2 screenPos)
        {
            if (_darknessMat == null) return;
            float u = Mathf.Clamp01(screenPos.x / Mathf.Max(1f, Screen.width));
            float v = Mathf.Clamp01(screenPos.y / Mathf.Max(1f, Screen.height));
            _darknessMat.SetVector("_SpotCenter", new Vector4(u, v, 0f, 0f));
        }

        public void SpawnJuiceBurst(Vector3 pos, Color color, int count = 16)
        {
            var go = new GameObject("JuiceBurst");
            go.transform.position = pos;
            var ps = go.AddComponent<ParticleSystem>();
            var main = ps.main;
            main.startColor = color;
            main.startSize = new ParticleSystem.MinMaxCurve(0.08f, 0.22f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(2.2f, 6.4f);
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.32f, 0.68f);
            main.gravityModifier = 1.4f;
            main.loop = false;
            main.maxParticles = Mathf.Clamp(count, 4, 48);

            var em = ps.emission;
            em.rateOverTime = 0;
            em.SetBursts(new[] { new ParticleSystem.Burst(0f, (short)count) });

            var shape = ps.shape;
            shape.shapeType = ParticleSystemShapeType.Sphere;
            shape.radius = 0.22f;

            var rend = go.GetComponent<ParticleSystemRenderer>();
            rend.material = new Material(Shader.Find("Sprites/Default"));

            ps.Play();
            Destroy(go, 1.0f);
        }

        public void SpawnSplashDecal(Vector3 pos, Color color)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Quad);
            go.name = "SplashDecal";
            go.transform.position = new Vector3(pos.x, pos.y, 0.85f);
            go.transform.rotation = Quaternion.Euler(0f, 0f, Random.Range(0f, 360f));
            go.transform.localScale = Vector3.one * Random.Range(0.9f, 1.6f);
            var col = go.GetComponent<Collider>();
            if (col != null) Destroy(col);
            var rend = go.GetComponent<Renderer>();
            var mat = new Material(Shader.Find("Sprites/Default"));
            color.a = 0.48f;
            mat.color = color;
            rend.material = mat;
            Destroy(go, 1.4f);
        }

        public void SpawnFloatingText(Vector3 worldPos, string label, Color color)
        {
            if (popupCanvas == null)
            {
                var cGo = new GameObject("FloatingPopupCanvas");
                cGo.transform.SetParent(transform, false);
                var canvas = cGo.AddComponent<Canvas>();
                canvas.renderMode = RenderMode.ScreenSpaceOverlay;
                canvas.sortingOrder = 25;
                var scaler = cGo.AddComponent<CanvasScaler>();
                scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
                scaler.referenceResolution = new Vector2(1080, 1920);
                popupCanvas = cGo.GetComponent<RectTransform>();
            }

            if (targetCamera == null) targetCamera = Camera.main;
            Vector3 sp = targetCamera != null ? targetCamera.WorldToScreenPoint(worldPos) : new Vector3(Screen.width * 0.5f, Screen.height * 0.5f, 0f);

            var go = new GameObject("Popup");
            go.transform.SetParent(popupCanvas, false);
            var txt = go.AddComponent<Text>();
            txt.text = label;
            txt.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            txt.fontSize = 44;
            txt.fontStyle = FontStyle.Bold;
            txt.alignment = TextAnchor.MiddleCenter;
            txt.color = color;
            txt.raycastTarget = false;
            var outline = go.AddComponent<Outline>();
            outline.effectColor = new Color(0.14f, 0.10f, 0.08f, 0.85f);
            outline.effectDistance = new Vector2(3, -3);

            var rt = txt.rectTransform;
            rt.position = sp;
            rt.sizeDelta = new Vector2(420, 90);

            _popups.Add(new FloatingPopup
            {
                text = txt,
                rt = rt,
                age = 0f,
                lifetime = 0.78f,
                velocity = new Vector3(Random.Range(-18f, 18f), 140f, 0f)
            });
        }

        public void ShakeCamera(float magnitude, float duration)
        {
            _shakeMagnitude = Mathf.Max(_shakeMagnitude, magnitude);
            _shakeTimer = Mathf.Max(_shakeTimer, duration);
        }

        private void LateUpdate()
        {
            if (targetCamera != null)
            {
                Vector3 offset = Vector3.zero;
                if (_shakeTimer > 0f)
                {
                    _shakeTimer -= Time.unscaledDeltaTime;
                    float amp = _shakeMagnitude * Mathf.Clamp01(_shakeTimer * 4f);
                    offset += new Vector3(Random.Range(-amp, amp), Random.Range(-amp, amp), 0f);
                }
                if (PhysicsController.Instance != null)
                {
                    var q = PhysicsController.Instance.GetQuakeOffset();
                    offset += new Vector3(q.x, q.y, 0f);
                }
                targetCamera.transform.position = _cameraRestPos + offset;
            }

            if (_darknessMat != null && PhysicsController.Instance != null)
            {
                _darknessMat.SetFloat("_Darkness", PhysicsController.Instance.DarknessAlpha);
            }

            float dt = Time.unscaledDeltaTime;
            for (int i = _popups.Count - 1; i >= 0; i--)
            {
                var p = _popups[i];
                p.age += dt;
                if (p.age >= p.lifetime || p.text == null)
                {
                    if (p.text != null) Destroy(p.text.gameObject);
                    _popups.RemoveAt(i);
                    continue;
                }
                float t = p.age / p.lifetime;
                p.rt.position += p.velocity * dt * (1f - t * 0.5f);
                float popScale = t < 0.16f ? Mathf.Lerp(0.6f, 1.18f, t / 0.16f) : Mathf.Lerp(1.18f, 0.92f, (t - 0.16f) / 0.84f);
                p.rt.localScale = Vector3.one * popScale;
                var c = p.text.color;
                c.a = Mathf.Clamp01(1f - Mathf.Max(0f, (t - 0.55f) / 0.45f));
                p.text.color = c;
            }
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<VFXManager>();
                Instance = null;
            }
        }
    }
}
