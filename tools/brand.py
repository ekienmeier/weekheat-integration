"""Draws Weekheat's icon into the integration's brand folder (decisions.md, round 9).

Usage: uv run tools/brand.py

A radiator whose seven fins have the heights of a week's bars, Monday to Sunday, the weekend's two
lower; each fin's colour follows its height (short: blue, tall: red), on a transparent
background. Home Assistant serves the folder's
`icon.png` and `icon@2x.png` (and falls back to them for the logo and the dark variants). The
drawing is made at a larger size and scaled down, so the edges are smooth.
"""

from itertools import pairwise
from pathlib import Path
from typing import Final

from PIL import Image, ImageDraw

ROOT: Final = Path(__file__).resolve().parent.parent  # the repository
BRAND: Final = ROOT / "custom_components" / "weekheat" / "brand"  # what Home Assistant serves
SIZES: Final = {"icon.png": 256, "icon@2x.png": 512}  # the files and their edge in pixels
CANVAS: Final = 2048  # the edge the drawing is made at before it is scaled down
# The fins' heights from Monday to Sunday, as parts of the tallest possible fin.
WEEK: Final = (0.80, 0.90, 0.84, 0.94, 0.86, 0.58, 0.64)
MARGIN: Final = 0.08  # the space around the radiator, as a part of the edge
GAP: Final = 0.45  # the space between two fins, as a part of a fin's width
# A fin's colour by its height (0: the shortest, 1: the tallest), mixed between these stops: the
# shorter ones blue, the taller ones orange to red. No fin falls between blue and orange, where
# the mix would be grey.
SCALE: Final = (
    (0.0, (30, 136, 229)),
    (0.35, (100, 181, 246)),
    (0.55, (255, 167, 38)),
    (1.0, (229, 57, 53)),
)
FRAME: Final = (120, 144, 156)  # the lower pipe and the feet: blue-grey, on light and dark
HEADER: Final = (0.78, 0.86)  # the lower pipe joining the fins: its top and bottom, as parts
FOOT: Final = (0.86, 0.93, 0.07)  # the feet: top, bottom and width, as parts of the edge

type Colour = tuple[int, int, int]  # red, green, blue


def mix(low: Colour, high: Colour, share: float) -> Colour:
    """The colour `share` of the way from `low` to `high`."""
    r, g, b = (round(a + (z - a) * share) for a, z in zip(low, high, strict=True))
    return (r, g, b)


def fin_colour(height: float) -> Colour:
    """A fin's colour: blue for the shortest, red for the tallest (`SCALE`)."""
    share = (height - min(WEEK)) / (max(WEEK) - min(WEEK))
    pairs = pairwise(SCALE)
    (low, colour_low), (high, colour_high) = next(pair for pair in pairs if share <= pair[1][0])
    return mix(colour_low, colour_high, (share - low) / (high - low))


def draw_fins(draw: ImageDraw.ImageDraw, left: float, right: float) -> None:
    """The seven fins, each in the colour of its height."""
    width = (right - left) / (len(WEEK) + GAP * (len(WEEK) - 1))
    bottom, tallest = HEADER[0] * CANVAS, (HEADER[0] - MARGIN) * CANVAS
    for day, height in enumerate(WEEK):
        x = left + day * width * (1 + GAP)
        box = (x, bottom - tallest * height, x + width, bottom + width / 2)
        draw.rounded_rectangle(box, radius=width / 2, fill=fin_colour(height))


def draw_frame(draw: ImageDraw.ImageDraw, left: float, right: float) -> None:
    """The lower pipe over the fins' ends, and the two feet under it, in from its ends."""
    header = (left, HEADER[0] * CANVAS, right, HEADER[1] * CANVAS)
    draw.rounded_rectangle(header, radius=(HEADER[1] - HEADER[0]) * CANVAS / 2, fill=FRAME)
    top, bottom, width = (part * CANVAS for part in FOOT)
    for x in (left + width, right - 2 * width):
        draw.rounded_rectangle((x, top, x + width, bottom), radius=width / 3, fill=FRAME)


def icon(size: int) -> Image.Image:
    """The icon at an edge of `size` pixels."""
    drawing = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    draw = ImageDraw.Draw(drawing)
    left, right = MARGIN * CANVAS, (1 - MARGIN) * CANVAS
    draw_fins(draw, left, right)
    draw_frame(draw, left, right)
    return drawing.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    """Write every size into the brand folder."""
    BRAND.mkdir(exist_ok=True)
    for name, size in SIZES.items():
        icon(size).save(BRAND / name, optimize=True)
        print(f"wrote {BRAND / name}")  # a tool's output


if __name__ == "__main__":
    main()
