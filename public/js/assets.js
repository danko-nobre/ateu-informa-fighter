// ============================================================================
// LOSSLESS PNG SPRITESHEETS (256x256 per cell) & STAGE ART
// ============================================================================
const PEDRO_PORTRAIT_SRC = "data:image/jpeg;base64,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";
const pedroImg = new Image();
pedroImg.src = PEDRO_PORTRAIT_SRC;

const SPRITE_META = {
  pedro:           { url: "/sprites/fighters/pedro.png?v=7",           cols: 4, rows: 4, cell: 256 },
  tijolo:          { url: "/sprites/fighters/tijolo.png?v=7",          cols: 4, rows: 2, cell: 256 },
  f50:             { url: "/sprites/fighters/f50.png?v=7",             cols: 4, rows: 2, cell: 256 },
  krupskaia:       { url: "/sprites/fighters/krupskaia.png?v=19",       cols: 4, rows: 2, cell: 256 },
  stalin_kawaii:   { url: "/sprites/fighters/stalin_kawaii.png?v=7",   cols: 4, rows: 2, cell: 256 },
  capitao_burnout: { url: "/sprites/fighters/capitao_burnout.png?v=7", cols: 4, rows: 2, cell: 256 },
  grande_lider:    { url: "/sprites/fighters/grande_lider.png?v=7",    cols: 4, rows: 2, cell: 256 },
  stalin_vargas:   { url: "/sprites/fighters/stalin_vargas.png?v=14", cols: 4, rows: 2, cell: 256 },
};
const SPRITES = {};
Object.entries(SPRITE_META).forEach(([k, m]) => {
  const im = new Image();
  im.src = m.url;
  SPRITES[k] = im;
});

const pracaStageImg = new Image();
pracaStageImg.src = "/stages/praca_vermelha/background.jpg?v=7";
const fxAtlasImg = new Image();
fxAtlasImg.src = "/sprites/fx/atlas.png?v=7";
