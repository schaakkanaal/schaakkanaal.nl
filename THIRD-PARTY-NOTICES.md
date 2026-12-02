# Third-party notices — ACAS Mario Fusion proof of concept

This experimental page loads the upstream ACAS Fusion engine directly from the
public A.C.A.S GitHub repository through jsDelivr. The engine code and model
files are not copied into the Schaakkanaal repository by this proof of concept.

## A.C.A.S / Fusion
- Project: https://github.com/Psyyke/A.C.A.S
- License: GNU General Public License v3.0 (GPL-3.0)
- Source revision used by this preview: 33826990003d964dc422ac583d21aca341e834ff
- Fusion source: app/assets/engines/Fusion/
- Attribution is retained by loading the upstream source without modifying it.

## Maia 3
- Original Maia project: https://github.com/CSSLab/maia-platform-frontend
- ACAS integration notes identify the Maia 3 integration as GPLv3.
- Model: app/assets/engines/Maia3/model/maia3_simplified.onnx
- The model is fetched by the upstream Maia runtime from its upstream-relative URL.

## Stockfish 18 Lite Single
- Upstream ACAS bundle: app/assets/engines/stockfish-18-lite-single/
- License: GPLv3, as identified in the bundled engine header and upstream notices.
- The WebAssembly binary is fetched by the upstream Stockfish wrapper.

## Other libraries
- chess.js is included in the ACAS repository under its own license.
- chessboard.js and jQuery are loaded from cdnjs; consult their respective project
  license files for the exact license texts.
- jsDelivr serves the pinned A.C.A.S revision; no A.C.A.S source is vendored here.

This is a non-production experiment. Before integrating or redistributing any of
these components as part of the public Schaakkanaal site, review all applicable
licenses and provide the complete corresponding source and notices required by
those licenses.
