# Art

The scripts that made the 3D pictures of the site, and the program that checks the solitaire deals. The website does not need this folder; it is here so that pictures can be made again or changed.

You need Python 3 with `pip install bpy pillow numpy opencv-python fonttools playwright`. For the mahjong characters, put `YujiBoku-Regular.ttf` (Google Fonts, SIL Open Font License 1.1) into `art/font`. Pictures land in `art/out`.

| Script | What it makes |
| --- | --- |
| `kit.py` | Materials, light, camera and shapes that all others use |
| `icons.py`, `cycle.py`, `marble.py` | The icons of the tools and puzzles, and the glass marbles |
| `pieces.py` | Chess pieces, checkers, Ludo pawns, the die, the pictures on the cards, the blank mahjong tile, and the icons of the six games. `-q` renders a quick draft |
| `dominoes.py` | The domino tiles, their back and the icon of the game; `python3 dominoes.py pack` puts them into `src/play` and `src/3d` |
| `bell.py` | The bell for notifications, and the small one-color picture that Android shows with them |
| `faces.py` | The 42 faces of the mahjong tiles as one drawing, `out/faces.svg`; save it as `out/faces.png`, 1050 by 1200 pixels |
| `suits.py` | The small suits on the cards, `src/play/suits.svg` |
| `pack.py` | Packs everything into `src/play` and `src/3d` |
| `share.py` | The pictures for Facebook and WhatsApp |
| `cover.py` | The picture for sharing the front page, and cover and profile picture of the page on Facebook |

Solitaire: `node decks.mjs 1 4097 > d.txt`, then `gcc -O3 -o solve solve.c && ./solve 60000 < d.txt > s.txt`, then `node check.mjs s.txt`. The last step plays every solution again with the rules of the site and writes the numbers of the deals to `ok.json`. In `src/js/m/solitaire.js` they are stored with one bit for each deal.
