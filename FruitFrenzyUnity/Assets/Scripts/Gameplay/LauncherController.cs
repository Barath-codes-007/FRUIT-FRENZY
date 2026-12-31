using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Responsive touch-based fruit launcher with adjustable aim, special ammo payloads,
    /// recoil feedback, and physically accurate trajectory arc prediction accounting for wind & gravity.
    /// </summary>
    public class LauncherController : MonoBehaviour
    {
        public static LauncherController Instance { get; private set; }

        [Header("Launcher Configuration")]
        [SerializeField] private Camera gameplayCamera;
        [SerializeField] private Transform muzzlePoint;
        [SerializeField] private LineRenderer trajectoryLine;
        [SerializeField] private int trajectorySteps = 24;
        [SerializeField] private float trajectoryTimeStep = 0.055f;
        [SerializeField] private float minLaunchSpeed = 11.5f;
        [SerializeField] private float maxLaunchSpeed = 20.5f;
        [SerializeField] private float maxAimAngleDeg = 64f;

        public ProjectileType SelectedProjectile { get; private set; } = ProjectileType.Standard;
        public int RemainingAmmo { get; private set; }
        public int ShotsFired { get; private set; }
        public bool IsAiming { get; private set; }

        private readonly Plane _actionPlane = new Plane(Vector3.back, Vector3.zero);
        private readonly Vector3[] _arcPoints = new Vector3[32];
        private Vector3 _dragStartWorld;
        private Vector2 _currentAimDir = Vector2.up;
        private float _currentLaunchSpeed = 16f;
        private float _recoilOffset;
        private Vector3 _restPosition;

        public event System.Action<int> OnAmmoChanged;
        public event System.Action<ProjectileType> OnProjectileTypeChanged;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
            if (gameplayCamera == null) gameplayCamera = Camera.main;
            _restPosition = transform.position;
            EnsureTrajectoryLine();
        }

        private void EnsureTrajectoryLine()
        {
            if (trajectoryLine != null) return;
            var go = new GameObject("TrajectoryArc");
            go.transform.SetParent(transform, false);
            trajectoryLine = go.AddComponent<LineRenderer>();
            trajectoryLine.positionCount = trajectorySteps;
            trajectoryLine.startWidth = 0.09f;
            trajectoryLine.endWidth = 0.03f;
            trajectoryLine.useWorldSpace = true;
            trajectoryLine.startColor = new Color(1f, 0.94f, 0.6f, 0.95f);
            trajectoryLine.endColor = new Color(1f, 0.48f, 0.1f, 0.15f);
            trajectoryLine.material = new Material(Shader.Find("Sprites/Default"));
            trajectoryLine.enabled = false;
        }

        public void ConfigureForLevel(int maxAmmo, bool isShooterMode)
        {
            RemainingAmmo = maxAmmo;
            ShotsFired = 0;
            SelectedProjectile = ProjectileType.Standard;
            gameObject.SetActive(isShooterMode);
            if (trajectoryLine != null) trajectoryLine.enabled = false;
            OnAmmoChanged?.Invoke(RemainingAmmo);
        }

        public void CycleProjectileType(ProjectileType type)
        {
            SelectedProjectile = type;
            HapticManager.Instance?.PlaySelection();
            OnProjectileTypeChanged?.Invoke(type);
        }

        private void Update()
        {
            if (GameManager.Instance == null ||
                GameManager.Instance.CurrentState != GameState.Playing ||
                GameManager.Instance.SelectedMode != GameMode.Shooter)
            {
                if (trajectoryLine != null) trajectoryLine.enabled = false;
                return;
            }

            // Smooth recoil recovery
            _recoilOffset = Mathf.Lerp(_recoilOffset, 0f, Time.deltaTime * 14f);
            transform.position = _restPosition - transform.up * _recoilOffset;

            bool down = false, held = false, up = false;
            Vector2 screenPos = Vector2.zero;

            if (Input.touchCount > 0)
            {
                Touch t = Input.GetTouch(0);
                screenPos = t.position;
                down = t.phase == TouchPhase.Began;
                held = t.phase == TouchPhase.Moved || t.phase == TouchPhase.Stationary;
                up = t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled;
            }
            else
            {
                screenPos = Input.mousePosition;
                down = Input.GetMouseButtonDown(0);
                held = Input.GetMouseButton(0);
                up = Input.GetMouseButtonUp(0);
            }

            if (down && ScreenToWorld(screenPos, out var startW))
            {
                IsAiming = true;
                _dragStartWorld = startW;
                UpdateAim(startW);
            }
            else if (held && IsAiming && ScreenToWorld(screenPos, out var currW))
            {
                UpdateAim(currW);
                VFXManager.Instance?.UpdateDarknessSpotlight(screenPos);
            }
            else if (up && IsAiming)
            {
                IsAiming = false;
                if (trajectoryLine != null) trajectoryLine.enabled = false;
                FireProjectile();
            }
        }

        private void UpdateAim(Vector3 pointerWorld)
        {
            Vector3 origin = muzzlePoint != null ? muzzlePoint.position : transform.position;
            Vector2 directVec = (Vector2)(pointerWorld - origin);
            if (directVec.y < 0.6f)
            {
                // Slingshot pullback support if player drags downward below launcher
                Vector2 pull = (Vector2)(_dragStartWorld - pointerWorld);
                if (pull.magnitude > 0.2f) directVec = pull;
            }

            if (directVec.sqrMagnitude < 0.04f) directVec = Vector2.up;
            float angleDeg = Mathf.Atan2(directVec.x, Mathf.Max(0.25f, directVec.y)) * Mathf.Rad2Deg;
            angleDeg = Mathf.Clamp(angleDeg, -maxAimAngleDeg, maxAimAngleDeg);

            float rad = angleDeg * Mathf.Deg2Rad;
            _currentAimDir = new Vector2(Mathf.Sin(rad), Mathf.Cos(rad));
            float powerT = Mathf.Clamp01(directVec.magnitude / 4.2f);
            _currentLaunchSpeed = Mathf.Lerp(minLaunchSpeed, maxLaunchSpeed, powerT);

            transform.rotation = Quaternion.Euler(0f, 0f, -angleDeg);
            DrawTrajectory(origin, _currentAimDir * _currentLaunchSpeed);
        }

        private void DrawTrajectory(Vector3 origin, Vector2 initialVel)
        {
            if (trajectoryLine == null) return;
            var phys = PhysicsController.Instance;
            float g = phys != null ? phys.ActiveGravity : -12.5f;
            float wx = phys != null ? phys.WindAccelX : 0f;

            int steps = Mathf.Min(trajectorySteps, _arcPoints.Length);
            trajectoryLine.positionCount = steps;
            for (int i = 0; i < steps; i++)
            {
                float t = i * trajectoryTimeStep;
                float x = origin.x + initialVel.x * t + 0.5f * wx * 0.45f * t * t;
                float y = origin.y + initialVel.y * t + 0.5f * g * t * t;
                _arcPoints[i] = new Vector3(x, y, 0f);
            }
            trajectoryLine.SetPositions(_arcPoints);
            trajectoryLine.enabled = true;
        }

        public void FireProjectile()
        {
            if (RemainingAmmo == 0)
            {
                AudioManager.Instance?.PlaySfx("sfx_ui_click", 0.5f);
                return;
            }

            if (RemainingAmmo > 0) RemainingAmmo--;
            ShotsFired++;
            OnAmmoChanged?.Invoke(RemainingAmmo);

            Vector3 origin = muzzlePoint != null ? muzzlePoint.position : transform.position + transform.up * 0.65f;
            Vector3 launchVel = (Vector3)(_currentAimDir * _currentLaunchSpeed);

            if (SelectedProjectile == ProjectileType.Split)
            {
                SpawnSingleProjectile(origin, Quaternion.Euler(0, 0, -9f) * launchVel, ProjectileType.Standard);
                SpawnSingleProjectile(origin, launchVel, ProjectileType.Standard);
                SpawnSingleProjectile(origin, Quaternion.Euler(0, 0, 9f) * launchVel, ProjectileType.Standard);
            }
            else
            {
                SpawnSingleProjectile(origin, launchVel, SelectedProjectile);
            }

            _recoilOffset = 0.24f;
            AudioManager.Instance?.PlaySfx("sfx_launch_thwack", 0.9f);
            HapticManager.Instance?.PlayMedium();
            VFXManager.Instance?.SpawnJuiceBurst(origin, new Color(1f, 0.88f, 0.5f), 6);
        }

        private void SpawnSingleProjectile(Vector3 pos, Vector3 vel, ProjectileType type)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = $"Projectile_{type}";
            go.transform.position = pos;
            go.transform.localScale = Vector3.one * (type == ProjectileType.Explosive ? 0.36f : 0.28f);
            var col = go.GetComponent<Collider>();
            if (col != null) Destroy(col);
            var rend = go.GetComponent<Renderer>();
            if (rend != null)
            {
                rend.material.color = type switch
                {
                    ProjectileType.Piercing => new Color(1f, 0.92f, 0.25f),
                    ProjectileType.Explosive => new Color(0.95f, 0.22f, 0.22f),
                    ProjectileType.Freeze => new Color(0.25f, 0.78f, 1f),
                    _ => new Color(1f, 0.55f, 0.12f)
                };
            }
            var ctrl = go.AddComponent<ProjectileController>();
            ctrl.Initialize(vel, type);
        }

        private bool ScreenToWorld(Vector2 screenPos, out Vector3 worldPos)
        {
            if (gameplayCamera == null) gameplayCamera = Camera.main;
            Ray ray = gameplayCamera.ScreenPointToRay(screenPos);
            if (_actionPlane.Raycast(ray, out float enter))
            {
                worldPos = ray.GetPoint(enter);
                worldPos.z = 0f;
                return true;
            }
            worldPos = Vector3.zero;
            return false;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<LauncherController>();
                Instance = null;
            }
        }
    }
}
