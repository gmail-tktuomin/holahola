"""Azulejo tiles: every topic is a tile that gets painted when it is completed."""
from markupsafe import Markup, escape

FOUR = (0, 90, 180, 270)
EIGHT = (0, 45, 90, 135, 180, 225, 270, 315)

# Each motif is a list of (SVG shape, colour number, rotations) on a 100x100 grid.
MOTIFS = [
    [('circle cx="0" cy="0" r="24"', 1, FOUR),
     ('ellipse cx="50" cy="26" rx="8" ry="19"', 2, EIGHT),
     ('circle cx="50" cy="50" r="11"', 3, (0,))],
    [('path d="M0 0H30L0 30Z"', 4, FOUR),
     ('rect x="24" y="24" width="52" height="52"', 1, (0, 45)),
     ('circle cx="50" cy="50" r="17"', 2, (0,)),
     ('circle cx="50" cy="50" r="7"', 3, (0,))],
    [('circle cx="50" cy="27" r="19"', 1, FOUR),
     ('path d="M0 0H18L0 18Z"', 3, FOUR),
     ('path d="M50 26 74 50 50 74 26 50Z"', 2, (0,)),
     ('circle cx="50" cy="50" r="8"', 1, (0,))],
    [('path d="M0 0H46A46 46 0 0 1 0 46Z"', 1, FOUR),
     ('path d="M0 0H28A28 28 0 0 1 0 28Z"', 2, FOUR),
     ('path d="M50 30 70 50 50 70 30 50Z"', 3, (0,))],
    [('path d="M50 50C14 46 6 28 6 6 28 6 46 14 50 50Z"', 1, FOUR),
     ('path d="M50 4 58 22 50 40 42 22Z"', 2, FOUR),
     ('circle cx="50" cy="50" r="9"', 3, (0,))],
]


def tile(index, done, extra_class=''):
    """Return the tile as inline SVG. Every fifth tile shifts the colours by one."""
    shift = index // len(MOTIFS)
    shapes = []
    for shape, colour, rotations in MOTIFS[index % len(MOTIFS)]:
        fill = (colour - 1 + shift) % 4 + 1
        for angle in rotations:
            shapes.append(
                f'<g transform="rotate({angle} 50 50)">'
                f'<{shape} class="p" style="--d:{len(shapes)};fill:var(--t{fill})"/></g>'
            )
    classes = escape(f'tile {"done" if done else ""} {extra_class}'.strip())
    return Markup(f'<svg class="{classes}" viewBox="0 0 100 100" aria-hidden="true">{"".join(shapes)}</svg>')
