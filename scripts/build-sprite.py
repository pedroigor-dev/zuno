import sys
import numpy as np
from PIL import Image

src = sys.argv[1]
out = sys.argv[2]
im = np.asarray(Image.open(src).convert("RGBA")).astype(int)
ox, oy, W, H = 262, 140, 72, 92
art = np.zeros((H, W, 4), dtype=np.uint8)
for j in range(H):
    for i in range(W):
        cell = im[oy + j * 10 + 3 : oy + j * 10 + 7, ox + i * 10 + 3 : ox + i * 10 + 7].reshape(-1, 4)
        if np.median(cell[:, 3]) < 128:
            continue
        art[j, i, :3] = np.median(cell[cell[:, 3] > 128][:, :3], axis=0)
        art[j, i, 3] = 255

OUTLINE = np.array([46, 28, 40, 255], dtype=np.uint8)
FACE = art[52, 30].copy()


def take(r0, r1, c0, c1):
    part = np.zeros_like(art)
    part[r0:r1, c0:c1] = art[r0:r1, c0:c1]
    return part


feet_l = take(83, 91, 14, 32)
feet_r = take(83, 91, 40, 58)
arm_l = take(66, 79, 0, 11)
arm_r = take(67, 79, 60, 72)
body = art.copy()
for r0, r1, c0, c1 in [(83, 91, 14, 32), (83, 91, 40, 58), (66, 79, 0, 11), (67, 79, 60, 72)]:
    body[r0:r1, c0:c1] = 0
for r in range(66, 79):
    if body[r, 11, 3] and not body[r, 10, 3]:
        body[r, 11] = OUTLINE
    if body[r, 59, 3] and not body[r, 60, 3]:
        body[r, 59] = OUTLINE
for c in range(14, 58):
    if body[82, c, 3] and not body[83, c, 3]:
        body[82, c] = OUTLINE


def blink(layer):
    layer = layer.copy()
    for c0 in (23, 45):
        layer[55:63, c0 : c0 + 9] = FACE
        for dx, dy in [(3, 0), (4, 0), (5, 0), (2, 1), (6, 1), (1, 2), (7, 2)]:
            layer[57 + dy, c0 + dx] = OUTLINE
            layer[57 + dy + 1, c0 + dx] = OUTLINE if dx in (3, 4, 5) else layer[57 + dy + 1, c0 + dx]
    return layer


FW, FH, PX, PY = 84, 104, 6, 10


def paste(canvas, layer, dx, dy):
    ys, xs = np.nonzero(layer[:, :, 3])
    for y, x in zip(ys, xs):
        ty, tx = y + dy + PY, x + dx + PX
        if 0 <= ty < FH and 0 <= tx < FW:
            canvas[ty, tx] = layer[y, x]


def squash(layer, keep):
    result = np.zeros_like(layer)
    for i, r in enumerate(keep):
        result[83 + i] = layer[r]
    return result


def frame(bob=0, fl=0, fr=0, al=0, ar=0, eyes=False, sit=False, wave=0):
    canvas = np.zeros((FH, FW, 4), dtype=np.uint8)
    b = blink(body) if eyes else body
    if sit:
        keep = [83, 84, 85, 88, 89, 90]
        paste(canvas, squash(feet_l, keep), -2, 3)
        paste(canvas, squash(feet_r, keep), 2, 3)
        paste(canvas, b, 0, 3 + bob)
        paste(canvas, arm_l, 0, 3 + bob + al)
        if wave:
            paste(canvas, arm_r, 2 + (wave - 1) * 2, 3 + bob - 17 + (wave - 1))
        else:
            paste(canvas, arm_r, 0, 3 + bob + ar)
        return canvas
    paste(canvas, feet_l, 0, -fl)
    paste(canvas, feet_r, 0, -fr)
    paste(canvas, b, 0, bob)
    paste(canvas, arm_l, 0, bob + al)
    paste(canvas, arm_r, 0, bob + ar)
    return canvas


frames = [
    frame(),
    frame(eyes=True),
    frame(bob=-1, fl=3, al=2, ar=-2),
    frame(bob=0),
    frame(bob=-1, fr=3, al=-2, ar=2),
    frame(bob=0),
    frame(sit=True),
    frame(sit=True, eyes=True),
    frame(sit=True, wave=1, eyes=True),
    frame(sit=True, wave=2, eyes=True),
    frame(sit=True, bob=-1),
]
sheet = np.concatenate(frames, axis=1)
Image.fromarray(sheet).save(out, optimize=True)
print(len(frames), sheet.shape)
