#!/usr/bin/env python3
"""Repack sprite assets into fixed-grid sheets used by Phaser.

Inputs (expected under public/assets):
- tower.png
- enemy.png
- shoot.png

Outputs:
- tower_cropped.png
- enemy_cropped.png
- shoot_cropped.png
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from PIL import Image


@dataclass(frozen=True)
class AssetConfig:
    source_name: str
    output_name: str
    cols: int
    rows: int
    frame_w: int
    frame_h: int
    expected_components: int
    padding: int
    min_pixels: int
    detector: str  # alpha | chroma
    chroma_distance_threshold: float = 0.0


ASSETS_DIR = Path(__file__).resolve().parents[1] / "public" / "assets"

CONFIGS: tuple[AssetConfig, ...] = (
    AssetConfig(
        source_name="tower.png",
        output_name="tower_cropped.png",
        cols=6,
        rows=2,
        frame_w=224,
        frame_h=208,
        expected_components=12,
        padding=10,
        min_pixels=6000,
        detector="alpha",
    ),
    AssetConfig(
        source_name="enemy.png",
        output_name="enemy_cropped.png",
        cols=7,
        rows=4,
        frame_w=264,
        frame_h=160,
        expected_components=28,
        padding=12,
        min_pixels=600,
        detector="alpha",
    ),
    AssetConfig(
        source_name="shoot.png",
        output_name="shoot_cropped.png",
        cols=4,
        rows=2,
        frame_w=328,
        frame_h=200,
        expected_components=8,
        padding=12,
        min_pixels=5000,
        detector="chroma",
        chroma_distance_threshold=65.0,
    ),
)


def _assert_exists(path: Path) -> None:
    if not path.exists():
        raise FileNotFoundError(f"Missing asset: {path}")


def _border_average_rgb(image: Image.Image) -> tuple[float, float, float]:
    px = image.load()
    w, h = image.size
    samples: list[tuple[int, int, int]] = []

    for x in range(w):
        samples.append(px[x, 0][:3])
        samples.append(px[x, h - 1][:3])

    for y in range(h):
        samples.append(px[0, y][:3])
        samples.append(px[w - 1, y][:3])

    total = len(samples)
    return (
        sum(c[0] for c in samples) / total,
        sum(c[1] for c in samples) / total,
        sum(c[2] for c in samples) / total,
    )


def _color_distance(c1: tuple[int, int, int], c2: tuple[float, float, float]) -> float:
    dr = c1[0] - c2[0]
    dg = c1[1] - c2[1]
    db = c1[2] - c2[2]
    return (dr * dr + dg * dg + db * db) ** 0.5


def _extract_components(
    image: Image.Image,
    predicate: Callable[[int, int], bool],
    min_pixels: int,
) -> list[tuple[int, int, int, int, int]]:
    px = image.load()
    w, h = image.size
    visited = [[False] * w for _ in range(h)]
    components: list[tuple[int, int, int, int, int]] = []

    for y in range(h):
        for x in range(w):
            if visited[y][x] or not predicate(x, y):
                continue

            queue = deque([(x, y)])
            visited[y][x] = True
            minx = maxx = x
            miny = maxy = y
            count = 0

            while queue:
                cx, cy = queue.popleft()
                count += 1
                minx = min(minx, cx)
                miny = min(miny, cy)
                maxx = max(maxx, cx)
                maxy = max(maxy, cy)

                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx] and predicate(nx, ny):
                        visited[ny][nx] = True
                        queue.append((nx, ny))

            if count >= min_pixels:
                components.append((minx, miny, maxx, maxy, count))

    return components


def _sort_components_row_major(
    components: list[tuple[int, int, int, int, int]],
    cols: int,
    rows: int,
) -> list[tuple[int, int, int, int, int]]:
    comps = sorted(components, key=lambda c: ((c[1] + c[3]) / 2, (c[0] + c[2]) / 2))
    ordered: list[tuple[int, int, int, int, int]] = []

    for row in range(rows):
        start = row * cols
        end = (row + 1) * cols
        row_items = sorted(comps[start:end], key=lambda c: (c[0] + c[2]) / 2)
        ordered.extend(row_items)

    return ordered


def _remove_background_by_chroma(
    crop: Image.Image,
    background_rgb: tuple[float, float, float],
    threshold: float,
) -> Image.Image:
    out = crop.convert("RGBA")
    px = out.load()

    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            dist = _color_distance((r, g, b), background_rgb)
            if dist <= threshold:
                px[x, y] = (0, 0, 0, 0)

    return out


def _repack_one(config: AssetConfig) -> None:
    src = ASSETS_DIR / config.source_name
    out = ASSETS_DIR / config.output_name

    _assert_exists(src)

    image = Image.open(src).convert("RGBA")
    px = image.load()

    if config.detector == "alpha":
        predicate = lambda x, y: px[x, y][3] > 15
        components = _extract_components(image, predicate, config.min_pixels)
        background_rgb: tuple[float, float, float] | None = None
    elif config.detector == "chroma":
        background_rgb = _border_average_rgb(image)

        def _is_foreground(x: int, y: int) -> bool:
            r, g, b, _ = px[x, y]
            return _color_distance((r, g, b), background_rgb) > config.chroma_distance_threshold

        components = _extract_components(image, _is_foreground, config.min_pixels)
    else:
        raise ValueError(f"Unsupported detector: {config.detector}")

    if len(components) < config.expected_components:
        raise RuntimeError(
            f"{config.source_name}: expected >= {config.expected_components} components, got {len(components)}"
        )

    components.sort(key=lambda c: c[4], reverse=True)
    picked = components[: config.expected_components]
    ordered = _sort_components_row_major(picked, config.cols, config.rows)

    sheet = Image.new(
        "RGBA",
        (config.frame_w * config.cols, config.frame_h * config.rows),
        (0, 0, 0, 0),
    )

    for index, (minx, miny, maxx, maxy, _) in enumerate(ordered):
        x0 = max(0, minx - config.padding)
        y0 = max(0, miny - config.padding)
        x1 = min(image.width, maxx + config.padding + 1)
        y1 = min(image.height, maxy + config.padding + 1)

        crop = image.crop((x0, y0, x1, y1)).convert("RGBA")

        if background_rgb is not None:
            crop = _remove_background_by_chroma(
                crop,
                background_rgb,
                config.chroma_distance_threshold,
            )

        if crop.width > config.frame_w or crop.height > config.frame_h:
            raise RuntimeError(
                (
                    f"{config.source_name}: cropped sprite exceeds frame size "
                    f"({crop.width}x{crop.height} > {config.frame_w}x{config.frame_h})"
                )
            )

        row = index // config.cols
        col = index % config.cols
        tx = col * config.frame_w + (config.frame_w - crop.width) // 2
        ty = row * config.frame_h + (config.frame_h - crop.height) // 2
        sheet.alpha_composite(crop, (tx, ty))

    sheet.save(out)
    print(
        (
            f"[OK] {config.output_name} generated from {config.source_name} "
            f"| frame={config.frame_w}x{config.frame_h} grid={config.cols}x{config.rows}"
        )
    )


def main() -> None:
    for cfg in CONFIGS:
        _repack_one(cfg)


if __name__ == "__main__":
    main()
