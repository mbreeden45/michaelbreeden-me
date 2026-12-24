# Zine artwork

Python (numpy, opencv-python-headless, Pillow) that draws the artwork in `public/zine/art`. Everything is original: no flyer art is copied.

- `xerox.py`: the photocopier (blur, toner noise, re-threshold, repeat)
- `letters.py`: a hand-cut stroke alphabet; every letter is drawn fresh, so repeats never match
- `cut.py`, `me.py`: cut out the headshot (`head.png`, the headshot at 1000x1000) and print it as halftone
- `art1.py N` (N = 0 to 2): lettering. `art2.py`: button, record, flag, palms, cassette. `art3.py`: photocopied screenshots, textures, creases

- `poster.html`: the 2026 lineup poster (1080x1350) and, with `#og`, the link preview for `/shows` (1200x630). Open it from the site root and screenshot it

Run from one folder with an `out/` directory in it, then copy the webp files over.
