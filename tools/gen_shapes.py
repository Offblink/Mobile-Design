#!/usr/bin/env python3
"""从 Material 形状 SVG 路径生成 shared/shapes.css 的 clip-path 多边形。

为什么要有这个脚本
------------------
M3 Expressive 的 35 个形状官方只给了 Figma Design Kit 与 Compose 的
`MaterialShapes` API，**Web 端没有实现**。要在纯 CSS 里用，只能把贝塞尔路径
采样成等点数的多边形，再用 `clip-path: polygon()` 落地。

等点数是关键：所有形状都是 POINTS 个点，浏览器才能在两个形状之间直接插值
`clip-path` —— 形状形变（shape morph）于是变成一条 CSS transition。

数据来源：matraic/m3e (MIT) `packages/web/src/shape/ShapePolygon.ts` 的
SVG 路径（400×400 viewBox），采样/归一化思路同其 `generateClipPaths`。
官方 35 形状里的 ClamShell 在该数据集中缺路径，这里以 Hexagon 占位并标注。

用法：
    python tools/gen_shapes.py            # 写 shared/shapes.css
    python tools/gen_shapes.py --check     # 只校验 CSS 是否与数据一致
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "tools" / "shape-paths.json"
OUT = ROOT / "shared" / "shapes.css"

POINTS = 96          # 每个形状的采样点数：够顺滑，CSS 体积可控
CURVE_STEPS = 16     # 单段三次贝塞尔的采样步数


def parse_path(d: str):
    """把 SVG path 拆成 (cmd, [numbers]) 序列。支持 M/L/H/V/C/S/Q/T/Z。"""
    out = []
    for cmd, body in re.findall(r"([MLHVCSQTZmlhvcsqtz])([^MLHVCSQTZmlhvcsqtz]*)", d):
        nums = [float(n) for n in re.findall(r"-?\d+\.?\d*(?:e[-+]?\d+)?", body)]
        out.append((cmd, nums))
    return out


def flatten(d: str, steps: int = CURVE_STEPS):
    pts = []
    cur = (0.0, 0.0)
    start = (0.0, 0.0)
    prev_ctrl = cur          # 上一个控制点，S/T 反射用
    prev_cmd = ""
    for cmd, a in parse_path(d):
        if cmd == "M":
            cur = (a[0], a[1])
            start = cur
            pts.append(cur)
        elif cmd == "L":
            for i in range(0, len(a), 2):
                cur = (a[i], a[i + 1])
                pts.append(cur)
        elif cmd == "H":
            for v in a:
                cur = (v, cur[1])
                pts.append(cur)
        elif cmd == "V":
            for v in a:
                cur = (cur[0], v)
                pts.append(cur)
        elif cmd in "CSQT":
            if cmd == "C":
                stride, make = 6, lambda s: ((a[s], a[s + 1]), (a[s + 2], a[s + 3]), (a[s + 4], a[s + 5]))
            elif cmd == "S":
                stride, make = 4, lambda s: (reflect(prev_ctrl, cur), (a[s], a[s + 1]), (a[s + 2], a[s + 3]))
            elif cmd == "Q":
                stride, make = 4, lambda s: (quad_to_cubic(cur, (a[s], a[s + 1]), (a[s + 2], a[s + 3])))
            else:  # T
                stride, make = 2, lambda s: (quad_to_cubic(cur, reflect(prev_ctrl, cur), (a[s], a[s + 1])))
            for i in range(0, len(a) - stride + 1, stride):
                p1, p2, p3 = make(i)
                for s in range(1, steps + 1):
                    t = s / steps
                    u = 1 - t
                    pts.append((
                        u * u * u * cur[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
                        u * u * u * cur[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
                    ))
                prev_ctrl = p2
                cur = p3
        elif cmd == "Z":
            pts.append(start)
            cur = start
        prev_cmd = cmd
    return pts


def reflect(ctrl, cur):
    return (2 * cur[0] - ctrl[0], 2 * cur[1] - ctrl[1])


def quad_to_cubic(p0, p1, p2):
    """Q(p0,p1,p2) → 等价 C 的两个控制点。"""
    c1 = (p0[0] + 2 / 3 * (p1[0] - p0[0]), p0[1] + 2 / 3 * (p1[1] - p0[1]))
    c2 = (p2[0] + 2 / 3 * (p1[0] - p2[0]), p2[1] + 2 / 3 * (p1[1] - p2[1]))
    return (c1, c2, p2)


def resample(pts, n: int):
    """按弧长等距重采样——保证点沿轮廓均匀分布，插值时不会一边挤一边松。"""
    closed = pts + [pts[0]]
    arc = [0.0]
    for i in range(1, len(closed)):
        dx = closed[i][0] - closed[i - 1][0]
        dy = closed[i][1] - closed[i - 1][1]
        arc.append(arc[-1] + (dx * dx + dy * dy) ** 0.5)
    total = arc[-1]
    out = []
    j = 1
    for i in range(n):
        target = (i / n) * total
        while j < len(arc) - 1 and arc[j] < target:
            j += 1
        span = arc[j] - arc[j - 1]
        t = (target - arc[j - 1]) / span if span else 0.0
        out.append((
            closed[j - 1][0] + t * (closed[j][0] - closed[j - 1][0]),
            closed[j - 1][1] + t * (closed[j][1] - closed[j - 1][1]),
        ))
    return out


def normalize(pts):
    """缩放到 0..100 的百分比盒子，保持长宽比。"""
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    w, h = (x1 - x0) or 1, (y1 - y0) or 1
    s = 100.0 / max(w, h)
    ox = (x0 + x1) / 2
    oy = (y0 + y1) / 2
    return [((x - ox) * s + 50, (y - oy) * s + 50) for x, y in pts]


def polygon(pts):
    return "polygon(" + ",".join(
        f"{x:.2f}% {y:.2f}%" for x, y in pts
    ) + ")"


CN = {
    "circle": "圆形", "square": "方形", "slanted": "斜切", "arch": "拱形",
    "fan": "扇形", "arrow": "箭头", "semicircle": "半圆", "oval": "椭圆",
    "pill": "胶囊", "triangle": "三角", "diamond": "菱形", "hexagon": "六边形（替 ClamShell）",
    "pentagon": "五边形", "gem": "宝石", "sunny": "阳光", "very-sunny": "烈日",
    "4-sided-cookie": "四边饼干", "6-sided-cookie": "六边饼干", "7-sided-cookie": "七边饼干",
    "9-sided-cookie": "九边饼干", "12-sided-cookie": "十二边饼干",
    "4-leaf-clover": "四叶草", "8-leaf-clover": "八叶草", "ghost-ish": "幽灵",
    "burst": "爆裂", "soft-burst": "柔爆裂", "boom": "爆破", "soft-boom": "柔爆破",
    "flower": "花形", "puffy": "蓬松", "puffy-diamond": "蓬松菱形",
    "pixel-circle": "像素圆", "pixel-triangle": "像素三角", "bun": "面包", "heart": "心形",
}

# 官方名字 → 便于书写的 class 后缀
SLUG = {
    "4-sided-cookie": "cookie-4",
    "6-sided-cookie": "cookie-6",
    "7-sided-cookie": "cookie-7",
    "9-sided-cookie": "cookie-9",
    "12-sided-cookie": "cookie-12",
    "4-leaf-clover": "clover-4",
    "8-leaf-clover": "clover-8",
    "ghost-ish": "ghost",
}

HEADER = """/* ============================================================
   mobile-design · M3 Expressive 形状库（35 shapes）
   由 tools/gen_shapes.py 生成，不要手改。

   官方状态：35 形状只随 Figma Design Kit 与 Compose `MaterialShapes` 发布，
   **Web 端没有实现**。这里把每个形状的贝塞尔轮廓按弧长重采样成 {n} 个点，
   落成 `clip-path: polygon()`：
     - 所有形状点数相同 → 两个 `.shape-*` 之间可直接过渡 clip-path，形变免费
     - 百分比坐标 → 形状跟着元素盒子缩放，不需要固定尺寸
     - 纯 CSS / file:// 可用，无 JS、无图片

   用法：
     <div class="shape shape-cookie-9"></div>
     .shape{aspect-ratio:1;background:linear-gradient(...)}
   形变：给元素换 class 即可，transition 写在 clip-path 上。
   ============================================================ */

.shape{
  aspect-ratio:1;
  clip-path:polygon(0% 0%,100% 0%,100% 100%,0% 100%);
  transition:clip-path var(--spring-expressive-default-spatial, cubic-bezier(.38,1.21,.22,1)) var(--spring-expressive-default-spatial-dur, 500ms);
}
@media (prefers-reduced-motion:reduce){ .shape{transition:none} }
"""


def build():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    parts = [HEADER.replace("{n}", str(POINTS))]
    for name, d in data.items():
        cls = "shape-" + SLUG.get(name, name)
        pts = normalize(resample(flatten(d), POINTS))
        cn = CN.get(name, "")
        label = f"{cn} · {name}" if cn else name
        parts.append(f"\n/* {label} */\n.{cls}{{clip-path:{polygon(pts)}}}")
    return "".join(parts) + "\n"


def main():
    css = build()
    if "--check" in sys.argv:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != css:
            print("shared/shapes.css 与 shape-paths.json 不一致，请重新生成", file=sys.stderr)
            return 1
        print("shared/shapes.css 已是最新")
        return 0
    OUT.write_text(css, encoding="utf-8")
    print(f"wrote {OUT} ({len(css)/1024:.1f} KB, {css.count('.shape-')} shapes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
