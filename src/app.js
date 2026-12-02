(function () {
  const STORAGE_KEY = 'nmj-story-state';

  const DEFAULTS = {
    template: 'announce',
    seriesTitle: '勝手に告知シリーズ',
    catch: '全国の学生必見！！',
    headline: 'SPIKES2026 TOKYO\n企画スタッフ募集',
    photoAspect: '1.52',
    photoX: '50',
    photoY: '50',
    photoZoom: '100',
    photoCredit: '@spikes4s',
    accounts: '@spikes4s',
    organizer: '主催：4S株式会社',
    introTitle: '勝手に告知シリーズ始動',
    introBody: 'NEXT MOVEが\n全国の若者・学生の挑戦の機会を\n勝手に紹介します',
    introTagline: 'あなたのNEXT MOVEはここにある！',
  };

  const form = document.getElementById('form');
  const canvas = document.getElementById('canvas');
  const images = { photo: null, deco: {} };
  let state = loadState();

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return { ...DEFAULTS, ...saved };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function fillForm() {
    for (const el of form.elements) {
      if (el.name && el.type !== 'file' && el.name in state) el.value = state[el.name];
    }
    document.querySelectorAll('.tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.template === state.template);
    });
    document.querySelectorAll('[data-for]').forEach((sec) => {
      sec.hidden = sec.dataset.for !== state.template;
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Google Fonts の日本語は文字単位で分割配信されるため、使う文字を指定して読み込む
  async function ensureFonts() {
    const text = Object.values(state).join('') + '@：！';
    await Promise.all([
      document.fonts.load('900 60px "Noto Sans JP"', text),
      document.fonts.load('700 60px "Noto Sans JP"', text),
      document.fonts.load('800 30px Montserrat', 'THE FUTURE STARTS WITH YOUTH NEXT MOVE JAPAN'),
    ]).catch(() => {});
  }

  let renderToken = 0;
  // iOS の共有はタップ直後に呼ぶ必要があるため、描画のたびに書き出しておく
  let exported = null;
  async function render() {
    const token = ++renderToken;
    exported = null;
    await ensureFonts();
    if (token !== renderToken) return;
    StoryRenderer.renderStory(canvas, state, images);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (token === renderToken && blob) exported = new File([blob], fileName(), { type: 'image/png' });
  }

  function fileName() {
    const name = (state.template === 'intro' ? state.introTitle : state.headline.split('\n')[0]) || 'story';
    return `${name.replace(/[\\/:*?"<>|\s]+/g, '_')}.png`;
  }

  form.addEventListener('input', async (e) => {
    const el = e.target;
    if (el.type === 'file') return;
    state[el.name] = el.value;
    saveState();
    render();
  });

  form.photo.addEventListener('change', async () => {
    const file = form.photo.files[0];
    images.photo = file ? await loadImage(await readFile(file)) : null;
    render();
  });

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.template = tab.dataset.template;
      saveState();
      fillForm();
      render();
    });
  });

  document.getElementById('resetText').addEventListener('click', () => {
    state = { ...DEFAULTS, template: state.template };
    saveState();
    fillForm();
    render();
  });

  document.getElementById('download').addEventListener('click', async () => {
    if (!exported) await render();
    const file = exported;
    const isTouch = matchMedia('(pointer: coarse)').matches;
    if (isTouch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  async function init() {
    fillForm();
    await Promise.all(
      Object.entries(StoryRenderer.DECO_FILES).map(async ([key, src]) => {
        images.deco[key] = await loadImage(src).catch(() => null);
      })
    );
    await render();
  }

  init();
})();
