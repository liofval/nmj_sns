// 1080x1920 のストーリー画像を Canvas に描画する
(function () {
  const W = 1080;
  const H = 1920;
  const MAX_TEXT_W = 960;
  // ロゴ下〜リンクスタンプ上の範囲に本文を収める
  const CONTENT_TOP = 330;
  const CONTENT_BOTTOM = 1600;
  const JP = '"Noto Sans JP", sans-serif';
  const DECO_FILES = {
    topLeft: 'assets/deco-top-left.png',
    topRight: 'assets/deco-top-right.png',
    bottomRight: 'assets/deco-bottom-right.png',
  };

  let noiseCanvas = null;

  function getNoise() {
    if (noiseCanvas) return noiseCanvas;
    noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = W / 2;
    noiseCanvas.height = H / 2;
    const nctx = noiseCanvas.getContext('2d');
    const img = nctx.createImageData(noiseCanvas.width, noiseCanvas.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 18;
    }
    nctx.putImageData(img, 0, 0);
    return noiseCanvas;
  }

  // ---------- 背景 ----------

  // assets/source-bg.png と同じ左→右のオレンジのグラデーション
  function drawBackground(ctx) {
    const base = ctx.createLinearGradient(0, 0, W, H * 0.4);
    base.addColorStop(0, '#F46E1F');
    base.addColorStop(0.5, '#F2823F');
    base.addColorStop(1, '#F49257');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(getNoise(), 0, 0, W, H);
  }

  // tools/extract_assets.py で切り出した装飾（ロゴ含む）を四隅に置く
  function drawDecorations(ctx, deco) {
    if (deco.topLeft) ctx.drawImage(deco.topLeft, 0, 0);
    if (deco.topRight) ctx.drawImage(deco.topRight, W - deco.topRight.width, 0);
    if (deco.bottomRight) {
      ctx.drawImage(deco.bottomRight, W - deco.bottomRight.width, H - deco.bottomRight.height);
    }
  }

  // ---------- 本文レイアウト ----------

  function fitSize(ctx, lines, weight, size, maxW) {
    let fitted = size;
    for (const line of lines) {
      ctx.font = `${weight} ${size}px ${JP}`;
      const w = ctx.measureText(line).width;
      if (w > maxW) fitted = Math.min(fitted, (size * maxW) / w);
    }
    return Math.floor(fitted);
  }

  function setTextShadow(ctx) {
    ctx.shadowColor = 'rgba(110, 40, 5, 0.38)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
  }

  function splitLines(text) {
    return (text || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // 複数行テキストのブロック。gap は直前の要素との間隔
  function textBlock(ctx, text, opts, s) {
    const lines = splitLines(text);
    if (!lines.length) return null;
    const weight = opts.weight || 900;
    const size = fitSize(ctx, lines, weight, opts.size * s, MAX_TEXT_W);
    const lineH = size * (opts.lineHeight || 1.22);
    return {
      gap: opts.gap * s,
      height: lineH * lines.length,
      draw(y) {
        ctx.save();
        setTextShadow(ctx);
        ctx.font = `${weight} ${size}px ${JP}`;
        ctx.fillStyle = opts.color || '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lines.forEach((line, i) => {
          const ly = y + lineH * i + lineH / 2;
          ctx.fillText(line, W / 2, ly);
          if (opts.underline) {
            const w = ctx.measureText(line).width;
            ctx.shadowColor = 'transparent';
            ctx.fillRect(W / 2 - w / 2, ly + size * 0.62, w, Math.max(2, size * 0.07));
            setTextShadow(ctx);
          }
        });
        ctx.restore();
      },
    };
  }

  function photoBlock(ctx, photo, state, s) {
    if (!photo) return null;
    const aspect = Number(state.photoAspect) || 1.52;
    let w = 760 * s;
    let h = w / aspect;
    const maxH = 640 * s;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    const x = (W - w) / 2;
    const credit = (state.photoCredit || '').trim();
    const creditSize = 25 * s;
    const creditH = credit ? creditSize + 28 * s : 0;
    return {
      gap: 44 * s,
      height: h + creditH,
      draw(y) {
        const radius = 22;
        ctx.save();
        ctx.shadowColor = 'rgba(80, 25, 0, 0.35)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, radius);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, radius);
        ctx.clip();
        const zoom = (Number(state.photoZoom) || 100) / 100;
        const cover = Math.max(w / photo.width, h / photo.height) * zoom;
        const pw = photo.width * cover;
        const ph = photo.height * cover;
        const px = x - (pw - w) * (Number(state.photoX ?? 50) / 100);
        const py = y - (ph - h) * (Number(state.photoY ?? 50) / 100);
        ctx.drawImage(photo, px, py, pw, ph);
        ctx.restore();

        if (credit) {
          ctx.save();
          setTextShadow(ctx);
          ctx.font = `700 ${creditSize}px ${JP}`;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(credit, x + 16 * s, y + h + 28 * s + creditSize / 2);
          ctx.restore();
        }
      },
    };
  }

  function buildBlocks(ctx, state, photo, s) {
    if (state.template === 'intro') {
      return [
        textBlock(ctx, state.introTitle, { size: 66, gap: 0 }, s),
        textBlock(ctx, state.introBody, { size: 50, gap: 120, lineHeight: 1.42 }, s),
        textBlock(ctx, state.introTagline, { size: 44, gap: 140 }, s),
      ].filter(Boolean);
    }
    return [
      textBlock(ctx, state.seriesTitle, { size: 76, gap: 0 }, s),
      textBlock(ctx, state.catch, { size: 46, gap: 34 }, s),
      textBlock(ctx, state.headline, { size: 60, gap: 84, lineHeight: 1.18 }, s),
      photoBlock(ctx, photo, state, s),
      textBlock(ctx, state.accounts, { size: 36, gap: 36, lineHeight: 1.3, underline: true }, s),
      textBlock(ctx, state.organizer, { size: 40, gap: 34, lineHeight: 1.18 }, s),
    ].filter(Boolean);
  }

  function totalHeight(blocks) {
    return blocks.reduce((sum, b, i) => sum + b.height + (i ? b.gap : 0), 0);
  }

  function drawContent(ctx, state, photo) {
    const available = CONTENT_BOTTOM - CONTENT_TOP;
    let s = 1;
    let blocks = buildBlocks(ctx, state, photo, s);
    // 収まらない場合は全体を縮小
    for (let i = 0; i < 8 && totalHeight(blocks) > available; i++) {
      s *= Math.max(0.6, available / totalHeight(blocks));
      blocks = buildBlocks(ctx, state, photo, s);
    }
    const center = (CONTENT_TOP + CONTENT_BOTTOM) / 2 - 10;
    let y = Math.max(CONTENT_TOP, center - totalHeight(blocks) / 2);
    blocks.forEach((b, i) => {
      if (i) y += b.gap;
      b.draw(y);
      y += b.height;
    });
  }

  function renderStory(canvas, state, images) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    drawBackground(ctx);
    drawDecorations(ctx, images.deco);
    drawContent(ctx, state, images.photo);
  }

  window.StoryRenderer = { renderStory, DECO_FILES, W, H };
})();
