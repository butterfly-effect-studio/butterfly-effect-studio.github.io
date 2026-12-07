Scripts that made `img/process/card-demo.gif` (blank card out of the envelope, pen strokes, painting blooms in).
`blank.py` aligns the green envelope scans and saves each frame plus a card mask; `layers.py` rebuilds each frame from clean layers
(envelope back + flap from the open frame, a straight-edged white card, the front pocket cut along a straight V); `build.py` strings the steps together. Pen frames go in as `pen_*.png`.
The envelope scans themselves are not in the repo. The older `envelope-open-*.gif` files are kept as backups.
`pen.py` poses the brush pen (`brush-pen.png`, a cut-out of an AI-generated image of our pea-ink cuticle brush pen) over the blank card, one pose per frame.
Run the purple one with `blank.py <scans> <out> <out> purple` and `ENV=purple python layers.py`.
