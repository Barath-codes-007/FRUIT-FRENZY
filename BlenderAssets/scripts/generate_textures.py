"""
FRUIT FRENZY — Procedural Botanical PBR Texture Generator
Generates crisp, original, royalty-free Unity-ready PBR textures:
  - *_BaseMap.png (sRGB albedo)
  - *_Normal.png (OpenGL tangent-space +Y normal map via Sobel height gradient)
  - *_Mask.png (Unity URP MetallicSmoothness: R=Metallic, G=AO, B=0, A=Smoothness)
Also builds matching interior cross-section textures for sliced fruit halves!
"""

import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIRS = [
    r"D:\Documents\projects\fuits\BlenderAssets\textures",
    r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Art\Textures",
]
for d in OUT_DIRS:
    os.makedirs(d, exist_ok=True)


def save_all(name, img_rgb):
    for d in OUT_DIRS:
        img_rgb.save(os.path.join(d, f"{name}.png"), optimize=True)


def height_to_normal(height_01, strength=3.0):
    """Convert [0,1] heightmap numpy array to OpenGL (+Y) RGB tangent-space normal map."""
    h = height_01.astype(np.float32)
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = dy  # OpenGL +Y up
    nz = np.ones_like(h)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    rgb = np.stack([(nx / norm) * 0.5 + 0.5, (ny / norm) * 0.5 + 0.5, (nz / norm) * 0.5 + 0.5], axis=-1)
    return Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), mode="RGB")


def make_mask(metallic_01, ao_01, smoothness_01):
    h, w = smoothness_01.shape
    m = np.clip(metallic_01 * 255, 0, 255).astype(np.uint8)
    a = np.clip(ao_01 * 255, 0, 255).astype(np.uint8)
    b = np.zeros((h, w), dtype=np.uint8)
    s = np.clip(smoothness_01 * 255, 0, 255).astype(np.uint8)
    return Image.fromarray(np.stack([m, a, b, s], axis=-1), mode="RGBA")


def value_noise(h, w, scale, seed=0):
    rng = np.random.default_rng(seed)
    gh = max(2, h // scale)
    gw = max(2, w // scale)
    grid = rng.random((gh, gw), dtype=np.float32)
    img = Image.fromarray((grid * 255).astype(np.uint8), mode="L").resize((w, h), Image.Resampling.BICUBIC)
    return np.asarray(img, dtype=np.float32) / 255.0


def fbm(h, w, seed=0, octaves=(64, 32, 16, 8)):
    out = np.zeros((h, w), dtype=np.float32)
    amp = 0.5
    tot = 0.0
    for i, sc in enumerate(octaves):
        out += amp * value_noise(h, w, sc, seed + i * 17)
        tot += amp
        amp *= 0.5
    return out / max(tot, 1e-6)


def uv_grid(size):
    lin = np.linspace(0.0, 1.0, size, dtype=np.float32)
    u, v = np.meshgrid(lin, lin)
    return u, v


def polar_grid(size):
    lin = np.linspace(-1.0, 1.0, size, dtype=np.float32)
    x, y = np.meshgrid(lin, lin)
    r = np.sqrt(x * x + y * y)
    ang = np.arctan2(y, x)
    return x, y, r, ang


def lerp_color(c0, c1, t):
    t = np.clip(t, 0.0, 1.0)[..., None]
    return np.array(c0, dtype=np.float32) * (1.0 - t) + np.array(c1, dtype=np.float32) * t


def save_pbr_set(prefix, base_rgb, height_01, smoothness_val=0.55, metallic_01=None, ao_01=None, normal_strength=2.5):
    h, w = base_rgb.shape[:2]
    if np.isscalar(height_01):
        height_01 = np.full((h, w), float(height_01), dtype=np.float32)
    base_img = Image.fromarray(np.clip(base_rgb, 0, 255).astype(np.uint8), mode="RGB")
    save_all(f"{prefix}_BaseMap", base_img)
    save_all(f"{prefix}_Normal", height_to_normal(height_01, normal_strength))
    met = np.zeros((h, w), dtype=np.float32) if metallic_01 is None else metallic_01
    ao = np.clip(0.82 + 0.18 * height_01, 0.0, 1.0) if ao_01 is None else ao_01
    smo = np.full((h, w), smoothness_val, dtype=np.float32) if np.isscalar(smoothness_val) else smoothness_val
    save_all(f"{prefix}_Mask", make_mask(met, ao, smo))


def radial_citrus_inside(size, rind_col, pith_col, pulp_dark, pulp_light, segments=10, seed=1):
    x, y, r, ang = polar_grid(size)
    n = fbm(size, size, seed, (64, 32, 16, 8))
    rgb = np.zeros((size, size, 3), dtype=np.float32)
    rgb[:] = rind_col
    # Outer pith ring
    rgb = np.where((r < 0.90)[..., None], pith_col, rgb)
    # Pulp mask
    seg_phase = np.abs(np.sin(ang * segments * 0.5))
    membrane = seg_phase < 0.095
    vesicles = value_noise(size, size, 8, seed + 5) * 0.5 + value_noise(size, size, 4, seed + 11) * 0.5
    pulp_col = lerp_color(pulp_dark, pulp_light, np.clip(vesicles * 1.15 - 0.1 + 0.25 * (1.0 - r), 0, 1))
    in_pulp = (r > 0.10) & (r < 0.81) & (~membrane)
    rgb = np.where(in_pulp[..., None], pulp_col, rgb)
    # Soft white core
    rgb = np.where((r <= 0.11 + 0.02 * n)[..., None], pith_col, rgb)
    # Wet bump height for juicy vesicles
    height = np.where(in_pulp, 0.45 + 0.45 * vesicles, 0.72)
    smooth = np.where(in_pulp, 0.86, 0.32)
    return rgb, height, smooth


def build_all_fruit_textures(size=512):
    u, v = uv_grid(size)
    x, y, r, ang = polar_grid(size)

    # 1. APPLE
    n = fbm(size, size, 1)
    stripes = 0.5 + 0.5 * np.sin((u * 26.0 + n * 1.4) * math.pi * 2)
    skin = lerp_color((176, 22, 28), (235, 58, 42), stripes * 0.6 + n * 0.4)
    yellow_blush = np.clip((v - 0.62) * 2.5 + (n - 0.55) * 0.8, 0, 1)
    skin = lerp_color(skin, (242, 212, 92), yellow_blush * 0.55)
    lenticels = (value_noise(size, size, 4, 2) > 0.96).astype(np.float32)
    skin = lerp_color(skin, (248, 232, 175), lenticels * 0.65)
    save_pbr_set("T_Apple_Skin", skin, 0.6 + 0.18 * n, 0.74, normal_strength=1.4)

    flesh = lerp_color((250, 244, 216), (236, 222, 175), np.clip(r * 1.05, 0, 1))
    rim = np.clip((r - 0.88) * 14.0, 0, 1)
    flesh = lerp_color(flesh, (195, 28, 30), rim)
    img = Image.fromarray(np.clip(flesh, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(img)
    cx = cy = size // 2
    for s in range(5):
        a = s * (2 * math.pi / 5) - math.pi / 2
        px = cx + math.cos(a) * size * 0.08
        py = cy + math.sin(a) * size * 0.08
        dr.ellipse((px - 10, py - 18, px + 10, py + 18), fill=(72, 42, 24))
    save_pbr_set("T_Apple_Inside", np.asarray(img, dtype=np.float32), 0.7 + 0.1 * n, 0.68, normal_strength=1.2)

    # 2. WATERMELON
    nw = fbm(size, size, 3)
    stripe_wave = np.sin((u * 11.0 + nw * 0.35) * math.pi * 2)
    is_dark = np.clip((stripe_wave + 0.25) * 3.0, 0, 1)
    wm_skin = lerp_color((118, 176, 66), (24, 78, 34), is_dark)
    wm_skin = lerp_color(wm_skin, (52, 118, 42), nw * 0.28)
    save_pbr_set("T_Watermelon_Skin", wm_skin, 0.55 + 0.18 * nw, 0.62, normal_strength=1.8)

    wm_in = lerp_color((226, 36, 56), (248, 86, 98), np.clip(1.0 - r * 0.6 + nw * 0.18, 0, 1))
    wm_in = np.where((r > 0.79)[..., None], (238, 244, 210), wm_in)
    wm_in = np.where((r > 0.88)[..., None], (36, 108, 42), wm_in)
    img = Image.fromarray(np.clip(wm_in, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(img)
    for ring_r, count in [(0.34, 8), (0.58, 14)]:
        for i in range(count):
            a = i * (2 * math.pi / count) + (0.2 if ring_r > 0.4 else 0.0)
            px = cx + math.cos(a) * size * ring_r * 0.5
            py = cy + math.sin(a) * size * ring_r * 0.5
            dr.ellipse((px - 7, py - 11, px + 7, py + 11), fill=(26, 20, 18))
    save_pbr_set("T_Watermelon_Inside", np.asarray(img, dtype=np.float32), 0.55 + 0.25 * nw, 0.82, normal_strength=2.2)

    # 3. ORANGE
    no = fbm(size, size, 5, (32, 16, 8, 4))
    dimples = value_noise(size, size, 4, 6)
    or_skin = lerp_color((236, 112, 12), (255, 162, 24), no * 0.7 + dimples * 0.3)
    save_pbr_set("T_Orange_Skin", or_skin, 0.3 + 0.7 * dimples, 0.48, normal_strength=4.2)
    rgb, hgt, sm = radial_citrus_inside(size, (245, 134, 18), (250, 240, 214), (235, 112, 14), (255, 178, 38), 10, 7)
    save_pbr_set("T_Orange_Inside", rgb, hgt, sm, normal_strength=3.0)

    # 4. PINEAPPLE
    npn = fbm(size, size, 9)
    cell_u = np.abs(np.sin((u * 14.0 + v * 14.0) * math.pi))
    cell_v = np.abs(np.sin((u * 14.0 - v * 14.0) * math.pi))
    scale = np.minimum(cell_u, cell_v)
    pn_skin = lerp_color((112, 68, 22), (236, 168, 32), np.clip(scale * 1.45, 0, 1))
    pn_skin = lerp_color(pn_skin, (206, 128, 20), npn * 0.25)
    save_pbr_set("T_Pineapple_Skin", pn_skin, scale, 0.35, normal_strength=6.0)
    pn_in = lerp_color((248, 208, 46), (255, 238, 122), np.clip(1.0 - r * 0.4 + npn * 0.2, 0, 1))
    pn_in = np.where((r < 0.19)[..., None], (244, 224, 136), pn_in)
    pn_in = np.where((r > 0.87)[..., None], (164, 102, 26), pn_in)
    save_pbr_set("T_Pineapple_Inside", pn_in, 0.6 + 0.3 * npn, 0.78, normal_strength=2.2)

    # 5. BANANA
    nb = fbm(size, size, 11)
    bn_skin = lerp_color((238, 204, 34), (255, 232, 76), nb * 0.65 + (1 - v) * 0.35)
    tips = np.clip((np.abs(v - 0.5) - 0.40) * 14.0, 0, 1)
    bn_skin = lerp_color(bn_skin, (78, 56, 26), tips)
    speck = (value_noise(size, size, 6, 12) > 0.94).astype(np.float32)
    bn_skin = lerp_color(bn_skin, (96, 68, 30), speck * 0.55)
    save_pbr_set("T_Banana_Skin", bn_skin, 0.6 + 0.2 * nb, 0.46, normal_strength=1.4)
    bn_in = lerp_color((248, 238, 186), (232, 214, 152), np.clip(r * 0.9, 0, 1))
    bn_in = np.where((r > 0.84)[..., None], (246, 218, 58), bn_in)
    save_pbr_set("T_Banana_Inside", bn_in, 0.65 + 0.1 * nb, 0.42, normal_strength=1.5)

    # 6. STRAWBERRY
    ns = fbm(size, size, 13)
    sb_skin = lerp_color((196, 18, 34), (242, 48, 52), (1.0 - v) * 0.5 + ns * 0.5)
    img = Image.fromarray(np.clip(sb_skin, 0, 255).astype(np.uint8))
    h_img = Image.new("L", (size, size), 180)
    dr = ImageDraw.Draw(img)
    dh = ImageDraw.Draw(h_img)
    for row in range(18):
        yy = int((row + 0.5) * size / 18)
        off = 0.5 if row % 2 else 0.0
        for col in range(18):
            xx = int(((col + off) % 18) * size / 18)
            dr.ellipse((xx - 3, yy - 5, xx + 3, yy + 5), fill=(246, 212, 82))
            dh.ellipse((xx - 6, yy - 8, xx + 6, yy + 8), fill=90)
            dh.ellipse((xx - 3, yy - 4, xx + 3, yy + 4), fill=235)
    save_pbr_set("T_Strawberry_Skin", np.asarray(img, dtype=np.float32), np.asarray(h_img, dtype=np.float32) / 255.0, 0.60, normal_strength=4.5)
    sb_in = lerp_color((250, 218, 214), (235, 58, 66), np.clip(r * 1.15 - 0.15, 0, 1))
    sb_in = np.where((r < 0.22)[..., None], (255, 244, 232), sb_in)
    save_pbr_set("T_Strawberry_Inside", sb_in, 0.6 + 0.2 * ns, 0.80, normal_strength=1.8)

    # 7. COCONUT
    nc = fbm(size, size, 15, (64, 16, 8, 4))
    fibers = value_noise(size, size, 4, 16) * 0.5 + np.sin(u * 90.0 + nc * 10.0) * 0.2 + 0.3
    cc_skin = lerp_color((78, 46, 24), (138, 86, 46), nc * 0.55 + fibers * 0.45)
    save_pbr_set("T_Coconut_Skin", cc_skin, fibers, 0.18, normal_strength=5.0)
    cc_in = np.full((size, size, 3), (250, 248, 240), dtype=np.float32)
    cc_in = np.where((r < 0.55)[..., None], (216, 232, 236), cc_in)
    cc_in = np.where((r > 0.82)[..., None], (102, 60, 32), cc_in)
    save_pbr_set("T_Coconut_Inside", cc_in, np.where(r < 0.55, 0.25, 0.78), np.where(r < 0.55, 0.94, 0.40), normal_strength=2.5)

    # 8. MANGO
    nm = fbm(size, size, 19)
    mg_skin = lerp_color((248, 178, 26), (236, 76, 36), np.clip((1.0 - v) * 0.8 + nm * 0.35 - 0.15, 0, 1))
    mg_skin = lerp_color(mg_skin, (96, 168, 48), np.clip((v - 0.68) * 2.8, 0, 1) * 0.55)
    save_pbr_set("T_Mango_Skin", mg_skin, 0.6 + 0.15 * nm, 0.64, normal_strength=1.5)
    mg_in = lerp_color((255, 194, 34), (242, 138, 14), np.clip(r * 0.8 + nm * 0.2, 0, 1))
    mg_in = np.where((r < 0.26)[..., None], (232, 208, 142), mg_in)
    mg_in = np.where((r > 0.88)[..., None], (236, 98, 28), mg_in)
    save_pbr_set("T_Mango_Inside", mg_in, 0.6 + 0.2 * nm, 0.84, normal_strength=1.8)

    # 9. GRAPES
    ng = fbm(size, size, 23)
    gr_skin = lerp_color((72, 22, 112), (144, 58, 186), ng * 0.65 + (1 - v) * 0.35)
    bloom = np.clip((ng - 0.45) * 1.4, 0, 1) * 0.35
    gr_skin = lerp_color(gr_skin, (206, 188, 224), bloom)
    save_pbr_set("T_Grapes_Skin", gr_skin, 0.6 + 0.15 * ng, 0.52, normal_strength=1.4)
    gr_in = lerp_color((184, 212, 152), (138, 72, 162), np.clip(r * 1.1, 0, 1))
    save_pbr_set("T_Grapes_Inside", gr_in, 0.7, 0.86, normal_strength=1.2)

    # 10. KIWI
    nk = fbm(size, size, 27, (32, 16, 8, 4))
    kw_skin = lerp_color((108, 74, 42), (156, 112, 66), nk)
    save_pbr_set("T_Kiwi_Skin", kw_skin, nk, 0.14, normal_strength=5.2)
    kw_in = lerp_color((112, 192, 42), (176, 224, 96), np.clip(1.0 - r * 0.7 + nk * 0.15, 0, 1))
    kw_in = np.where((r < 0.22)[..., None], (242, 244, 212), kw_in)
    kw_in = np.where((r > 0.86)[..., None], (122, 84, 46), kw_in)
    img = Image.fromarray(np.clip(kw_in, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(img)
    for i in range(28):
        a = i * (2 * math.pi / 28)
        rr = size * (0.165 + 0.025 * (i % 2))
        px = cx + math.cos(a) * rr
        py = cy + math.sin(a) * rr
        dr.ellipse((px - 4, py - 6, px + 4, py + 6), fill=(22, 20, 18))
    save_pbr_set("T_Kiwi_Inside", np.asarray(img, dtype=np.float32), 0.6 + 0.2 * nk, 0.86, normal_strength=2.0)

    # 11. LEMON
    nl = fbm(size, size, 29, (32, 16, 8, 4))
    ld = value_noise(size, size, 4, 30)
    lm_skin = lerp_color((236, 208, 22), (255, 240, 78), nl * 0.65 + ld * 0.35)
    save_pbr_set("T_Lemon_Skin", lm_skin, 0.35 + 0.65 * ld, 0.56, normal_strength=3.6)
    rgb, hgt, sm = radial_citrus_inside(size, (248, 222, 34), (252, 250, 232), (232, 206, 46), (255, 242, 134), 9, 31)
    save_pbr_set("T_Lemon_Inside", rgb, hgt, sm, normal_strength=2.8)

    # 12. DRAGON FRUIT
    nd = fbm(size, size, 33)
    df_skin = lerp_color((196, 18, 98), (238, 52, 134), nd * 0.65 + (1 - v) * 0.35)
    green_tips = np.clip((np.sin(u * 20.0) * np.sin(v * 14.0) - 0.52) * 4.0, 0, 1)
    df_skin = lerp_color(df_skin, (112, 198, 52), green_tips)
    save_pbr_set("T_DragonFruit_Skin", df_skin, 0.5 + 0.3 * nd, 0.58, normal_strength=2.8)
    df_in = np.full((size, size, 3), (246, 244, 242), dtype=np.float32)
    df_in = np.where((r > 0.82)[..., None], (224, 32, 112), df_in)
    img = Image.fromarray(np.clip(df_in, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(img)
    rng = np.random.default_rng(42)
    for _ in range(130):
        aa = rng.uniform(0, 2 * math.pi)
        rr = math.sqrt(rng.uniform(0.0, 0.78)) * (size * 0.5)
        px = cx + math.cos(aa) * rr
        py = cy + math.sin(aa) * rr
        dr.ellipse((px - 3, py - 3, px + 3, py + 3), fill=(24, 22, 26))
    save_pbr_set("T_DragonFruit_Inside", np.asarray(img, dtype=np.float32), 0.65 + 0.1 * nd, 0.82, normal_strength=1.5)

    # 13. PEACH
    np_ = fbm(size, size, 37)
    pc_skin = lerp_color((248, 166, 98), (232, 68, 72), np.clip((1.0 - v) * 0.75 + np_ * 0.45 - 0.12, 0, 1))
    pc_skin = lerp_color(pc_skin, (255, 224, 134), np.clip((v - 0.55) * 1.8, 0, 1) * 0.5)
    save_pbr_set("T_Peach_Skin", pc_skin, 0.5 + 0.3 * value_noise(size, size, 4, 38), 0.24, normal_strength=2.2)
    pc_in = lerp_color((255, 212, 112), (242, 102, 72), np.clip((0.36 - r) * 3.0, 0, 1))
    pc_in = np.where((r < 0.22)[..., None], (126, 62, 34), pc_in)
    pc_in = np.where((r > 0.88)[..., None], (232, 76, 64), pc_in)
    save_pbr_set("T_Peach_Inside", pc_in, 0.6 + 0.15 * np_, 0.76, normal_strength=1.8)

    # 14. CHERRY
    nch = fbm(size, size, 41)
    ch_skin = lerp_color((118, 6, 22), (206, 18, 42), nch * 0.5 + (1 - v) * 0.5)
    save_pbr_set("T_Cherry_Skin", ch_skin, 0.7 + 0.08 * nch, 0.90, normal_strength=0.8)
    ch_in = lerp_color((182, 18, 38), (118, 8, 22), np.clip(r * 0.9, 0, 1))
    ch_in = np.where((r < 0.28)[..., None], (224, 198, 162), ch_in)
    save_pbr_set("T_Cherry_Inside", ch_in, 0.7, 0.88, normal_strength=1.0)

    # Special Fruit Materials
    # Golden
    ngld = fbm(size, size, 51)
    gld = lerp_color((216, 152, 18), (255, 224, 88), ngld)
    save_pbr_set("T_Special_Golden", gld, 0.6 + 0.2 * ngld, 0.88, metallic_01=np.full((size, size), 0.92, dtype=np.float32), normal_strength=1.6)
    # Frozen
    nfr = fbm(size, size, 53, (32, 16, 8, 4))
    frz = lerp_color((112, 206, 250), (226, 248, 255), nfr)
    save_pbr_set("T_Special_Frozen", frz, nfr, 0.92, metallic_01=np.full((size, size), 0.12, dtype=np.float32), normal_strength=3.2)
    # Rainbow
    hue = (u + v * 0.35) % 1.0
    r_ch = np.clip(np.abs(hue * 6 - 3) - 1, 0, 1)
    g_ch = np.clip(2 - np.abs(hue * 6 - 2), 0, 1)
    b_ch = np.clip(2 - np.abs(hue * 6 - 4), 0, 1)
    rbw = np.stack([r_ch, g_ch, b_ch], axis=-1) * 235.0 + 20.0
    save_pbr_set("T_Special_Rainbow", rbw, 0.6 + 0.15 * nfr, 0.86, normal_strength=1.4)
    # Mystery
    mys = lerp_color((88, 24, 158), (242, 68, 178), np.clip(np.sin(u * 12) * 0.5 + 0.5, 0, 1) * 0.55 + ngld * 0.45)
    save_pbr_set("T_Special_Mystery", mys, 0.5 + 0.3 * ngld, 0.78, metallic_01=np.full((size, size), 0.38, dtype=np.float32), normal_strength=2.2)

    # Foliage / Stem / Props / Launcher
    nlf = fbm(size, size, 61)
    leaf = lerp_color((42, 128, 36), (118, 192, 52), nlf)
    save_pbr_set("T_Leaf", leaf, 0.5 + 0.3 * np.sin(v * 28.0), 0.45, normal_strength=2.2)
    wood = lerp_color((92, 54, 28), (168, 108, 62), 0.5 + 0.5 * np.sin(v * 34.0 + nlf * 5.0))
    save_pbr_set("T_Wood_Cedar", wood, nlf, 0.36, normal_strength=2.8)
    brass = lerp_color((176, 132, 46), (236, 196, 86), nlf * 0.6 + value_noise(size, size, 8, 67) * 0.4)
    save_pbr_set("T_Metal_Brass", brass, 0.6 + 0.18 * nlf, 0.78, metallic_01=np.full((size, size), 0.94, dtype=np.float32), normal_strength=1.8)
    steel = lerp_color((118, 130, 144), (186, 198, 212), nlf * 0.7 + value_noise(size, size, 4, 69) * 0.3)
    save_pbr_set("T_Metal_Steel", steel, 0.55 + 0.25 * nlf, 0.72, metallic_01=np.full((size, size), 0.90, dtype=np.float32), normal_strength=2.0)
    terra = lerp_color((196, 86, 48), (232, 128, 76), nlf)
    save_pbr_set("T_Bounce_Terracotta", terra, nlf, 0.52, normal_strength=2.4)
    bamboo = lerp_color((142, 168, 72), (206, 214, 118), 0.6 * nlf + 0.4 * (0.5 + 0.5 * np.sin(v * 20.0)))
    save_pbr_set("T_Bamboo", bamboo, 0.5 + 0.25 * np.sin(v * 20.0), 0.44, normal_strength=2.6)

    print("Generated all PBR texture sets successfully.")


if __name__ == "__main__":
    build_all_fruit_textures(512)
