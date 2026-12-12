#!/usr/bin/env python3
"""럭노트(LuckNote) PWA 아이콘 생성기.

1024px 마스터를 그린 뒤 512 / 192 로 다운스케일한다.
- 다크 네이비/블랙 그라데이션 배경 + 상단 골드 글로우
- 황금빛 네잎클로버 (maskable 안전영역: 중심 80% 원 안에 수록)
"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

S = 1024          # master size
SS = 2            # supersample factor for shape masks
W = S * SS

NAVY_TOP = (18, 20, 34)
NAVY_BOT = (6, 7, 12)


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def background():
    # 세로 그라데이션
    img = Image.new("RGB", (W, W), NAVY_BOT)
    d = ImageDraw.Draw(img)
    for y in range(W):
        t = y / (W - 1)
        # 위쪽은 살짝 더 밝은 네이비, 아래는 거의 블랙
        tt = t ** 0.85
        d.line([(0, y), (W, y)], fill=lerp(NAVY_TOP, NAVY_BOT, tt))

    # 상단 중앙 골드 글로우
    glow = Image.new("L", (W, W), 0)
    gd = ImageDraw.Draw(glow)
    cx, cy = W // 2, int(W * 0.20)
    r = int(W * 0.56)
    steps = 90
    for i in range(steps, 0, -1):
        t = i / steps
        rr = int(r * t)
        val = int(46 * (1 - t) ** 2.1)
        gd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=val)
    glow = glow.filter(ImageFilter.GaussianBlur(W * 0.03))
    gold_layer = Image.new("RGB", (W, W), (255, 196, 74))
    img = Image.composite(gold_layer, img, glow.point(lambda v: v))

    # 하단 좌측 보랏빛 기운 (사이트 카드 톤과 맞춤)
    glow2 = Image.new("L", (W, W), 0)
    g2 = ImageDraw.Draw(glow2)
    cx2, cy2 = int(W * 0.12), int(W * 1.02)
    r2 = int(W * 0.58)
    for i in range(steps, 0, -1):
        t = i / steps
        rr = int(r2 * t)
        val = int(46 * (1 - t) ** 2.0)
        g2.ellipse([cx2 - rr, cy2 - rr, cx2 + rr, cy2 + rr], fill=val)
    glow2 = glow2.filter(ImageFilter.GaussianBlur(W * 0.035))
    vio_layer = Image.new("RGB", (W, W), (104, 84, 220))
    img = Image.composite(vio_layer, img, glow2.point(lambda v: v))

    # 아주 옅은 비네트
    vig = Image.new("L", (W, W), 0)
    vd = ImageDraw.Draw(vig)
    pad = int(W * 0.02)
    vd.rectangle([pad, pad, W - pad, W - pad], outline=255, width=int(W * 0.12))
    vig = vig.filter(ImageFilter.GaussianBlur(W * 0.09)).point(lambda v: int(v * 0.55))
    img = Image.composite(Image.new("RGB", (W, W), (0, 0, 0)), img, vig)
    return img


def heart_polygon(length_px, steps=360):
    """하트를 단위 좌표로 만든 뒤 길이(꼭짓점~꼭대기)를 length_px로 맞춘다.
    반환: 꼭짓점이 (0,0)이고 위(-y)로 뻗은 점 목록."""
    raw = []
    for i in range(steps):
        t = 2 * math.pi * i / steps
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        raw.append((x, y))
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    # 하트 꼭짓점은 y 최소값. 화면 좌표로는 아래쪽 끝.
    tip_y = min(ys)
    top_y = max(ys)
    h = top_y - tip_y
    k = length_px / h
    cx = (max(xs) + min(xs)) / 2.0
    return [((p[0] - cx) * k, (tip_y - p[1]) * k) for p in raw]


def clover_mask():
    """네 잎 클로버 마스크 (W×W, L). 잎은 대각선 방향, 줄기는 아래로."""
    mask = Image.new("L", (W, W), 0)
    cx = cy = W / 2.0
    leaf_len = W * 0.295          # 중심 → 잎 꼭대기
    poly = heart_polygon(leaf_len)

    base = Image.new("L", (W, W), 0)
    d = ImageDraw.Draw(base)
    # 잎 하나를 중심에서 위로 뻗게 놓는다(꼭짓점이 중심보다 살짝 아래 → 가운데가 메워짐).
    tip_y = cy + W * 0.022
    d.polygon([(cx + x, tip_y + y) for (x, y) in poly], fill=255)
    # 대각선 4방향 → 위/아래/좌/우에 홈이 생겨 클로버 실루엣이 된다.
    for ang in (45, 135, 225, 315):
        rot = base.rotate(ang, resample=Image.BICUBIC, center=(cx, cy))
        mask = ImageChops.lighter(mask, rot)

    # 줄기: 아래쪽 홈을 따라 내려간다.
    stem = Image.new("L", (W, W), 0)
    sd = ImageDraw.Draw(stem)
    top = cy - W * 0.02
    bot = cy + W * 0.375
    w0, w1 = W * 0.026, W * 0.014
    sd.polygon([(cx - w0, top), (cx + w0, top), (cx + w1, bot), (cx - w1, bot)], fill=255)
    sd.ellipse([cx - w1, bot - w1 * 1.15, cx + w1, bot + w1 * 1.15], fill=255)
    mask = ImageChops.lighter(mask, stem)
    return mask


def gold_fill():
    """황금 그라데이션 (대각선)."""
    img = Image.new("RGB", (W, W))
    d = ImageDraw.Draw(img)
    c1 = (255, 240, 186)   # 하이라이트
    c2 = (247, 201, 72)    # 메인 골드
    c3 = (196, 132, 26)    # 딥 골드
    for y in range(W):
        t = y / (W - 1)
        if t < 0.55:
            col = lerp(c1, c2, (t / 0.55) ** 0.9)
        else:
            col = lerp(c2, c3, ((t - 0.55) / 0.45) ** 1.1)
        d.line([(0, y), (W, y)], fill=col)
    # 좌상단에서 오는 광택
    shine = Image.new("L", (W, W), 0)
    sh = ImageDraw.Draw(shine)
    sh.polygon([(0, 0), (W * 0.75, 0), (0, W * 0.62)], fill=70)
    shine = shine.filter(ImageFilter.GaussianBlur(W * 0.06))
    img = Image.composite(Image.new("RGB", (W, W), (255, 252, 235)), img, shine)
    return img


def draw_sparkle(img, cx, cy, size, color=(255, 238, 178), alpha=235):
    """4방향 반짝임."""
    layer = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    long_r, thin = size, size * 0.115
    d.polygon([(cx, cy - long_r), (cx + thin, cy), (cx, cy + long_r), (cx - thin, cy)],
              fill=color + (alpha,))
    d.polygon([(cx - long_r, cy), (cx, cy - thin), (cx + long_r, cy), (cx, cy + thin)],
              fill=color + (alpha,))
    d.ellipse([cx - thin * 1.25, cy - thin * 1.25, cx + thin * 1.25, cy + thin * 1.25],
              fill=(255, 255, 245, min(255, alpha + 15)))
    layer = layer.filter(ImageFilter.GaussianBlur(W * 0.0016))
    return Image.alpha_composite(img.convert("RGBA"), layer)


def build():
    img = background().convert("RGBA")
    mask = clover_mask()
    cx = cy = W / 2.0

    # 1) 바깥 그림자는 두지 않는다(어두운 배경에서 지저분한 테가 생깁니다).

    # 2) 골드 테두리(살짝 어두운 림) — 마스크 팽창 - 마스크
    rim = mask.filter(ImageFilter.MaxFilter(7))
    rim = ImageChops.subtract(rim, mask).filter(ImageFilter.GaussianBlur(W * 0.0007))
    rim_layer = Image.new("RGBA", (W, W), (255, 226, 150, 255))
    rim_layer.putalpha(rim.point(lambda v: int(v * 0.62)))
    img = Image.alpha_composite(img, rim_layer)

    # 3) 몸통
    body = gold_fill().convert("RGBA")
    body.putalpha(mask)
    img = Image.alpha_composite(img, body)

    # 3b) 가장자리 안쪽 어두운 선 — 은은한 입체감 (따뜻한 갈색)
    inner = ImageChops.subtract(mask, mask.filter(ImageFilter.MinFilter(9)))
    inner = inner.filter(ImageFilter.GaussianBlur(W * 0.003))
    inner_shadow = Image.new("RGBA", (W, W), (122, 70, 6, 255))
    inner_shadow.putalpha(inner.point(lambda v: int(v * 0.40)))
    img = Image.alpha_composite(img, inner_shadow)

    # 3c) 중심부 음영 — 잎이 모이는 곳에 깊이를 준다.
    core = Image.new("L", (W, W), 0)
    cd = ImageDraw.Draw(core)
    r0 = W * 0.062
    for i in range(28, 0, -1):
        t = i / 28.0
        rr = int(r0 * t)
        val = int(92 * (1 - t) ** 1.4)
        cd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=val)
    core = core.filter(ImageFilter.GaussianBlur(W * 0.008))
    core_layer = Image.new("RGBA", (W, W), (96, 54, 2, 255))
    core_layer.putalpha(ImageChops.multiply(core, mask))
    img = Image.alpha_composite(img, core_layer)

    # 4) 안쪽 하이라이트 (위쪽 가장자리)
    hi = mask.filter(ImageFilter.GaussianBlur(W * 0.012))
    hi = ImageChops.subtract(hi, mask.filter(ImageFilter.MinFilter(7)))
    hi = hi.transform(hi.size, Image.AFFINE, (1, 0, 0, 0, 1, W * 0.008), resample=Image.BICUBIC)
    hi_layer = Image.new("RGBA", (W, W), (255, 250, 225, 255))
    hi_layer.putalpha(hi.point(lambda v: int(v * 0.75)))
    img = Image.alpha_composite(img, hi_layer)

    # 5) 잎맥 음영 — 중심에서 잎 방향으로 뻗는 옅은 선
    veins = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    vd = ImageDraw.Draw(veins)
    cx = cy = W / 2
    for ang in (45, 135, 225, 315):
        a = math.radians(ang - 90)
        x2 = cx + math.cos(a) * W * 0.215
        y2 = cy + math.sin(a) * W * 0.215
        vd.line([(cx, cy), (x2, y2)], fill=(150, 96, 12, 55), width=int(W * 0.007))
    veins = veins.filter(ImageFilter.GaussianBlur(W * 0.006))
    vm = ImageChops.multiply(veins.split()[3], mask)
    veins.putalpha(vm)
    img = Image.alpha_composite(img, veins)

    # 6) 반짝임
    img = draw_sparkle(img, W * 0.715, W * 0.300, W * 0.070)
    img = draw_sparkle(img, W * 0.290, W * 0.345, W * 0.042, alpha=195)
    img = draw_sparkle(img, W * 0.760, W * 0.700, W * 0.032, alpha=150)

    out = img.convert("RGB").resize((S, S), Image.LANCZOS)
    return out


if __name__ == "__main__":
    master = build()
    master.resize((512, 512), Image.LANCZOS).save("assets/icon-512.png", optimize=True)
    for size in (192, 180, 32):
        master.resize((size, size), Image.LANCZOS).save(f"assets/icon-{size}.png", optimize=True)
    print("done")
