import json
import sys

import cv2
import numpy as np
import potrace

SRC, OUT = sys.argv[1], sys.argv[2]
UP = 4

PALETTE = {
    "bg": "#ffffff",
    "plum": "#3d3144",
    "green": "#7aca6e",
    "navy": "#0d0b53",
    "lid": "#c6d2e4",
    "lidShade": "#8e90ba",
    "lilac": "#b2b1d2",
    "light": "#e5e7f2",
    "skin": "#efc29d",
    "hood": "#475264",
    "hoodLow": "#52668d",
    "hoodShadow": "#323c78",
    "hair": "#aa4055",
    "hairShadow": "#732d60",
    "hairLight": "#c8707c",
    "hairShine": "#e0aac0",
    "navy2": "#232a6c",
}
NAMES = list(PALETTE)
RGB = np.array([[int(PALETTE[n][i:i + 2], 16) for i in (1, 3, 5)] for n in NAMES], np.float32)
IDX = {n: i for i, n in enumerate(NAMES)}


def quantize(img, box, penalty=26 ** 2):
    px = img.astype(np.float32)
    best_cost = np.full(px.shape[:2], np.inf, np.float32)
    lab = np.zeros(px.shape[:2], np.int64)
    for i in range(len(NAMES)):
        d = ((px - RGB[i]) ** 2).sum(-1)
        better = d < best_cost
        best_cost[better] = d[better]
        lab[better] = i
    for i in range(len(NAMES)):
        for j in range(i + 1, len(NAMES)):
            a, b = RGB[i], RGB[j]
            ab = b - a
            t = np.clip(((px - a) @ ab) / float(ab @ ab), 0, 1)
            resid = ((px - (a + t[..., None] * ab)) ** 2).sum(-1) + penalty
            better = resid < best_cost
            best_cost[better] = resid[better]
            lab[better] = np.where(t[better] < 0.5, i, j)
    onehot = np.stack([(lab == i).astype(np.float32) for i in range(len(NAMES))], -1)
    votes = np.stack([cv2.boxFilter(onehot[:, :, i], -1, (box, box)) for i in range(len(NAMES))], -1)
    return votes.argmax(-1)


src = cv2.cvtColor(cv2.imread(SRC), cv2.COLOR_BGR2RGB)
H, W = src.shape[:2]
src = cv2.bilateralFilter(src, 5, 30, 5)
label = quantize(src, 3)
big = cv2.resize(src, (W * UP, H * UP), interpolation=cv2.INTER_CUBIC)
big = cv2.bilateralFilter(big, 9, 40, 9)
label4 = quantize(big, 5)
label[label == IDX["navy2"]] = IDX["navy"]
label4[label4 == IDX["navy2"]] = IDX["navy"]


def smooth_regions(lab, box):
    keep = lab == IDX["navy"]
    ids = [i for i in range(len(NAMES)) if i not in (IDX["navy"], IDX["navy2"])]
    votes = np.stack([cv2.boxFilter((lab == i).astype(np.float32), -1, (box, box)) for i in ids], -1)
    out = np.array(ids)[votes.argmax(-1)]
    out[keep] = IDX["navy"]
    return out


label4 = smooth_regions(label4, 13)


def is_(lab, *names):
    return np.isin(lab, [IDX[n] for n in names])


def fix_hair_tones():
    y4, x4 = np.mgrid[0:H * UP, 0:W * UP]
    for lab, yy_, scale in ((label, None, 1), (label4, y4, UP)):
        ys_ = np.mgrid[0:lab.shape[0], 0:lab.shape[1]][0] / scale
        light = np.isin(lab, [IDX["hairLight"], IDX["hairShine"]])
        lab[light & (ys_ >= 205)] = IDX["skin"]


fix_hair_tones()


def up(mask):
    return cv2.resize(mask.astype(np.uint8), (W * UP, H * UP), interpolation=cv2.INTER_NEAREST).astype(bool)


yy, xx = np.mgrid[0:H, 0:W]

plum = is_(label, "plum", "green")
ys, xs = np.where(plum)
circle = {"cx": float((xs.min() + xs.max() + 1) / 2), "cy": float(ys.min() + (xs.max() - xs.min() + 1) / 2), "r": float((xs.max() - xs.min() + 1) / 2)}
inside_circle = (xx + 0.5 - circle["cx"]) ** 2 + (yy + 0.5 - circle["cy"]) ** 2 <= circle["r"] ** 2

green = is_(label, "green").astype(np.uint8)
n, cc, stats, _ = cv2.connectedComponentsWithStats(green, 8)
lines = []
for i in range(1, n):
    x, y, w, h, a = stats[i]
    if a >= 12 and w > h * 1.6:
        lines.append({"x": int(x), "y": int(y), "w": int(w), "h": int(h)})
lines.sort(key=lambda l: (l["y"], l["x"]))

navy = is_(label, "navy")
zone = (yy > 215) & (yy < 305) & ((xx < 160) | (xx > 298)) & inside_circle
wall = cv2.morphologyEx(navy.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool)
n, cc = cv2.connectedComponents((zone & ~wall).astype(np.uint8), connectivity=4)
outside = np.zeros_like(zone)
for i in range(1, n):
    comp = cc == i
    if (comp & is_(label, "plum", "green")).sum() >= 3:
        outside |= comp
outside4 = up(outside)
fix = outside4 & ~is_(label4, "bg", "plum", "green", "lilac", "navy")
label4[fix & up(inside_circle)] = IDX["plum"]
label4[fix & ~up(inside_circle)] = IDX["bg"]

head_box = (xx > 165) & (xx < 300) & (yy > 140) & (yy < 280)
n, cc, stats, _ = cv2.connectedComponentsWithStats((navy & head_box).astype(np.uint8), 8)
eyes = []
eye_mask = np.zeros_like(navy)
for i in range(1, n):
    x, y, w, h, a = stats[i]
    if 30 <= a <= 220 and 6 <= w <= 16 and 8 <= h <= 20 and 225 < y + h / 2 < 255 and 192 < x + w / 2 < 268:
        eye_mask |= cc == i
        eyes.append({"cx": float(x + w / 2), "cy": float(y + h / 2), "rx": float(w / 2), "ry": float(h / 2)})
eyes.sort(key=lambda e: e["cx"])
eye_mask = cv2.dilate(eye_mask.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)

lum = cv2.cvtColor(cv2.imread(SRC), cv2.COLOR_BGR2GRAY)
stroke_mask = np.zeros_like(navy)
for x0, x1, y0, y1 in ((196, 219, 221, 233), (239, 263, 221, 233), (212, 240, 254, 263)):
    stroke_mask[y0:y1, x0:x1] |= lum[y0:y1, x0:x1] < 175
strokes = [
    {"kind": "brow", "d": "M200.5 229.8Q207.8 223.7 215.2 229.3", "w": 2.8},
    {"kind": "brow", "d": "M241.8 229.8Q249.3 223.4 257.2 229.4", "w": 2.8},
    {"kind": "mouth", "d": "M217.2 257Q223.4 262.6 232.2 259.6", "w": 2.4},
]
stroke_mask = cv2.dilate(stroke_mask.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & ~eye_mask
print("strokes", strokes)

head_core = (is_(label, "skin", "hair", "hairShadow", "hairLight", "hairShine") & head_box) | eye_mask
head_region = cv2.dilate(head_core.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool) & head_box
head4 = up(head_region) & is_(label4, "skin", "hair", "hairShadow", "hairLight", "hairShine", "navy")
head_label = np.where(head4, label4, IDX["bg"])
head_label[up(eye_mask | stroke_mask) & head4] = IDX["skin"]

skull_region = ((xx - 229) ** 2 + (yy - 334) ** 2 <= 26 ** 2) & (yy > 302) & (yy < 360)
skull_core = skull_region & is_(label, "navy", "bg", "light")
skull_core = cv2.morphologyEx(skull_core.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool)
skull4 = up(skull_core)
skull_white = cv2.GaussianBlur(skull4.astype(np.float32), (0, 0), 2) > 0.5

body_label = label4.copy()
body_label[is_(label4, "plum", "green")] = IDX["bg"]
body_label[head4] = IDX["hood"]
body_label[up(eye_mask)] = IDX["hood"]
body_label[skull_white] = IDX["lid"]


def trace(mask, sigma=1.1, level=0.5):
    m = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), sigma) > level
    if not m.any():
        return ""
    path = potrace.Bitmap(~m).trace(turdsize=40, alphamax=1.0, opticurve=True, opttolerance=0.4)
    f = lambda p: f"{p.x / UP:.1f} {p.y / UP:.1f}".replace(".0 ", " ")
    out = []
    for curve in path:
        out.append("M" + f(curve.start_point))
        for seg in curve:
            if seg.is_corner:
                out.append("L" + f(seg.c) + "L" + f(seg.end_point))
            else:
                out.append("C" + f(seg.c1) + " " + f(seg.c2) + " " + f(seg.end_point))
        out.append("Z")
    return "".join(out).replace(".0C", "C").replace(".0L", "L").replace(".0Z", "Z")


def layers(lab, order):
    result = []
    for i, name in enumerate(order):
        mask = np.isin(lab, [IDX[n] for n in order[i:]]) if name != "navy" else lab == IDX["navy"]
        d = trace(mask, 0.9, 0.4) if name == "navy" else trace(mask, 1.3)
        if d:
            result.append({"fill": PALETTE[name], "d": d})
    return result


body = layers(body_label, ["lilac", "hood", "hoodLow", "hoodShadow", "lid", "lidShade", "light", "skin", "hair", "hairShadow", "hairLight", "hairShine", "navy"])
head = layers(head_label, ["skin", "hair", "hairShadow", "hairLight", "hairShine", "navy"])
skull_navy = skull4 & (label4 == IDX["navy"])
skull = [{"fill": "#ffffff", "d": trace(skull_white, 1.0)}, {"fill": PALETTE["navy"], "d": trace(skull_navy, 0.9)}]

json.dump({"size": W, "circle": circle, "lines": lines, "eyes": eyes, "strokes": strokes, "body": body, "head": head, "skull": skull,
           "colors": {"plum": PALETTE["plum"], "green": PALETTE["green"], "navy": PALETTE["navy"]}}, open(OUT, "w"))
print("lines", len(lines), "eyes", [(e["cx"], e["cy"], e["rx"], e["ry"]) for e in eyes], "bytes", sum(len(l["d"]) for l in body + head + skull))
