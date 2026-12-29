'use strict';
(() => {
  const $ = (q, r = document) => r.querySelector(q),
    $$ = (q, r = document) => Array.from(r.querySelectorAll(q));
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
    );
  const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
  const normalize = (t) =>
    String(t || '')
      .toLowerCase()
      .replace(/[™®©]/g, '')
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]/gu, '');
  const icons = {
    landscape:
      '<rect x="3" y="3.5" width="18" height="17" rx="3"/><circle cx="9" cy="9" r="1.7"/><path d="m4 17 4.2-4.2 3.6 3.6 4.7-5.1 4.5 4.3"/>',
    search: '<circle cx="10.7" cy="10.7" r="7.3"/><path d="m16 16 5 5"/>',
    refresh: '<path d="M20 10a8.25 8.25 0 0 0-14-4l-2 2m0-5v5h5M4 14a8.25 8.25 0 0 0 14 4l2-2m0 5v-5h-5"/>',
    settings:
      '<path d="m9 4 1-2h4l1 2 2.5 1.5 2.5.1 2 3.5-1.5 2.2v1.4L22 15l-2 3.5-2.5.1L15 20l-1 2h-4l-1-2-2.5-1.4-2.5-.1L2 15l1.5-2.3v-1.4L2 9l2-3.4 2.5-.1Z"/><circle cx="12" cy="12" r="3.3"/>',
    clock: '<circle cx="12" cy="12" r="9.1"/><path d="M12 6.6v5.8l3.9 2.1"/>',
    time: '<path d="M6 3h12M6 21h12M7 3v3.6c0 2 3.5 4.5 5 5.4-1.5.9-5 3.4-5 5.4V21M17 3v3.6c0 2-3.5 4.5-5 5.4 1.5.9 5 3.4 5 5.4V21M8.5 7.5h7"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m5 15 7-7 7 7"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    launch: '<path d="M13 5h6v6M19 5 9 15M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>',
    bookmark: '<path d="M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4z"/>',
    saved: '<path d="M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4z" fill="currentColor"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    spark:
      '<path fill="currentColor" stroke="none" d="M10.1 1.5c.5 0 .7.6.8 1.1 1.5 6.4 2.2 7.1 8.5 8.6.6.1 1.1.3 1.1.8s-.5.7-1.1.8c-6.3 1.5-7 2.2-8.5 8.6-.1.5-.3 1.1-.8 1.1s-.7-.6-.8-1.1C7.8 15 7.1 14.3.8 12.8c-.9-.2-.9-1.4 0-1.6C7.1 9.7 7.8 9 9.3 2.6c.1-.5.3-1.1.8-1.1M19 .6q.9 3.8 4.6 4.6Q19.9 6 19 9.8q-.9-3.8-4.6-4.6Q18.1 4.4 19 .6"/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" transform="rotate(12 12 12)"/><path stroke-width="3.1" d="M8.4 6.8h.01m7.2 10.4h.01M12 12h.01"/>',
    game: '<path d="M6.5 6h11c3.6 0 5.6 12.5 3.5 13.2-1.7.6-3.4-1.9-5-4.1H8c-1.6 2.2-3.3 4.7-5 4.1C.9 18.5 2.9 6 6.5 6Z"/><path d="M6.1 10.6h4m-2-2v4m6.6-1.2h.1m2.4-2h.1"/>',
    steam:
      '<g stroke="none" fill="currentColor"><path d="M12 1A11 11 0 0 0 1 11.35l5.89 2.43a3.28 3.28 0 0 1 1.91-.55l2.61-3.75a4.46 4.46 0 1 1 4.46 4.45l-3.78 2.66a3.36 3.36 0 0 1-6.6.94L1.4 15.85A11 11 0 1 0 12 1"/><path d="M8.68 18.89a2.31 2.31 0 0 0 .91-4.44 2.4 2.4 0 0 0-1.68-.08l1.58.65a1.65 1.65 0 0 1-1.29 3.03l-1.53-.64a2.28 2.28 0 0 0 2.01 1.48"/><path fill-rule="evenodd" d="M15.88 6.54a2.98 2.98 0 1 1 0 5.96 2.98 2.98 0 1 1 0-5.96m0 .86a2.12 2.12 0 1 0 0 4.24 2.12 2.12 0 1 0 0-4.24"/></g>',
    epic: '<path d="M3.5 2.6Q3.5 1.5 5 1.5h14q1.5 0 1.5 1.1v15.6q0 .8-1 1.2L12 23l-7.5-3.6q-1-.4-1-1.2Z" fill="currentColor" stroke="none"/><text x="12" y="12.2" fill="#17181c" stroke="none" font-family="Arial" text-anchor="middle" font-weight="1000" font-size="7" letter-spacing="-.15">EPIC</text><path stroke="#17181c" stroke-width="1.3" d="M7 15h10"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
    compact:
      '<g fill="currentColor" stroke="none">' +
      [2, 9.5, 17]
        .map((y) => [2, 9.5, 17].map((x) => `<rect x="${x}" y="${y}" width="5" height="5" rx="1"/>`).join(''))
        .join('') +
      '</g>',
    filter:
      '<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
    sort: '<path d="M6 4v16m-3-3 3 3 3-3m2-12h10m-10 6h7m-7 6h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
    tag: '<path d="M3 4h9l9 9-8 8-10-10V4Z"/><circle cx="7.5" cy="8" r="1"/>',
    moon: '<path d="M20.4 13.7A8.4 8.4 0 0 1 10.3 3.6a8.7 8.7 0 1 0 10.1 10.1Z"/><path d="M18 3v5m-2.5-2.5h5"/>',
    tick: '<circle cx="12" cy="12" r="9.1"/><path d="m8 12 2.6 2.6 5.6-5.6"/>',
    skip: '<path d="M3 3l18 18M10.6 5.4Q17 4.2 22 12q-1.2 2.4-3.5 4.4M6.5 6.5Q3.4 8.6 2 12q7.7 11.6 15.6 5.6M9.6 9.6a3.4 3.4 0 0 0 4.8 4.8"/>',
    tray: '<path d="M4 4h16v12H4zM7 20h10m-5 0v-4m-3-6 3 3 3-3m-3-3v6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    play: '<path fill="currentColor" d="M6.5 4.5a1 1 0 0 1 1.5-.9l12 7.5a1 1 0 0 1 0 1.8L8 20.4a1 1 0 0 1-1.5-.9Z"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
    shuffle:
      '<path d="M3 6h2c3 0 4 2 5 3m4 6c1.4 2 2.4 3 5 3h2m-3-3 3 3-3 3M3 18h2c6 0 8-12 14-12h2m-3-3 3 3-3 3"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
    back: '<path d="M4 12h16m-9-7-7 7 7 7"/>',
    star: '<path d="m12 2.3 3.05 6.16 6.8.98-4.9 4.8 1.14 6.76L12 17.8 5.9 21l1.16-6.76-4.91-4.8 6.8-.98z"/>',
    drive: '<path d="M3 13 6 5h12l3 8M3 13h18v6H3zM6 16h1m3 0h1"/>',
    people:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 2.5-6 6.5-6s6.5 2 6.5 6M16 5q5 3 0 6m2 3q4 1 4 6"/>',
    full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    reset: '<path d="M4 4v5h5M4 9a8.5 8.5 0 1 1-.2 5"/>',
  };
  const icon = (k, size = 18, cls = '') =>
    `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${icons[k] || ''}</svg>`;
  $$('[data-icon]').forEach((s) => (s.innerHTML = icon(s.dataset.icon, 20)));
  const native = window.chrome?.webview;
  function send(type, more = {}) {
    if (native) native.postMessage({ type, ...more });
  }
  function toast(txt) {
    const e = $('#toast');
    (dlg.open ? dlg : document.body).append(e);
    e.textContent = txt;
    e.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => e.classList.remove('show'), 2650);
  }
  const dt = (s, full = false) =>
    s
      ? new Date(s * 1000)
          .toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            ...(full ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
          })
          .replaceAll('/', '.')
      : '暂无记录';
  function span(min, compact = false) {
    if (!min) return '暂无数据';
    if (min < 60) return Math.max(1, Math.round(min)) + (compact ? ' 分' : ' 分钟');
    let h = min / 60;
    return Number(h.toFixed(h >= 100 ? 0 : 1)).toLocaleString('zh-CN') + (compact ? ' h' : ' 小时');
  }
  function played(sec) {
    return !sec ? '暂无记录' : sec < 60 ? sec + ' 秒' : span(sec / 60);
  }
  const hours = (g, small = false) =>
    g.open ? (small ? '自由游玩' : '无固定主线') : g.m ? span(g.m, small) : '时长待补';
  const platName = (p) => (p === 'e' ? 'Epic Games' : 'Steam'),
    platIcon = (p, n = 16) => icon(p === 'e' ? 'epic' : 'steam', n);
  const localArt = (k) => (k ? 'art/' + encodeURIComponent(k) : '');
  const scene = (g) => localArt(g.hero || g.cover);
  const nextTry = (g) =>
    g.tryFor < 60 ? g.tryFor + ' 分钟' : g.tryFor === 60 ? '1 小时' : g.tryFor + ' 分钟';
  const appName = (g) =>
    g.title
      .replace(/[™®]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const fmt = (n) => n.toLocaleString('zh-CN');
  const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
  const genres = [
    '动作',
    '射击',
    '冒险',
    '角色扮演',
    '解谜',
    '策略',
    '休闲',
    '模拟',
    '开放世界',
    '竞技',
    '肉鸽',
    '叙事',
    '恐怖',
    '探索',
    '生存',
    '格斗',
    '平台跳跃',
    '潜行',
    '竞速',
    '卡牌',
    '回合制',
    '体育',
    '类魂',
    '科幻',
    '城市建造',
    '跑酷',
    '治愈',
    '塔防',
    '独立',
  ];
  const prefsGenres = [
    '动作',
    '射击',
    '冒险',
    '角色扮演',
    '策略',
    '解谜',
    '开放世界',
    '探索',
    '格斗',
    '叙事',
    '竞速',
    '恐怖',
    '肉鸽',
    '生存',
    '休闲',
    '模拟',
    '类魂',
    '潜行',
  ];
  const durations = [
    ['any', '所有时长'],
    ['short', '3 小时以内'],
    ['night', '3 – 8 小时'],
    ['mid', '8 – 20 小时'],
    ['long', '20 – 40 小时'],
    ['epic', '40 小时以上'],
    ['endless', '无固定主线'],
    ['missing', '时长待补'],
  ];
  const sorts = [
    ['top', '推荐优先'],
    ['name', '游戏名称'],
    ['small', '主线从短到长'],
    ['spaceUp', '容量从小到大'],
    ['spaceDown', '容量从大到小'],

    ['score', '口碑优先'],
    ['recent', '最近玩过'],
    ['played', '游玩最多'],
    ['new', '发行年份'],
    ['acquired', '最近入库 · Epic'],
  ];
  const statuses = [
    ['all', '所有游戏'],
    ['fresh', '暂无游玩记录'],
    ['started', '玩过的游戏'],
    ['installed', '已安装'],
    ['resume', '试玩不足 2 小时'],
    ['favorites', '平台收藏'],
    ['both', '双平台拥有'],
  ];
  const modes = [
    ['all', '全部玩法'],
    ['单人', '单人'],
    ['合作', '合作'],
    ['多人', '多人'],
    ['支持手柄', '支持手柄'],
    ['本地多人', '本地多人'],
  ];
  const moods = {
    all: [],
    fight: ['动作', '格斗', '类魂', '跑酷', '射击', '砍杀'],
    easy: ['休闲', '治愈', '探索', '步行模拟', '钓鱼'],
    plot: ['叙事', '角色扮演', '剧情丰富', '推理'],
    think: ['策略', '解谜', '回合制', '卡牌', '城市建造'],
    friend: ['合作', '本地多人', '在线多人'],
    dark: ['恐怖', '生存恐怖', '黑暗奇幻'],
  };
  const moodnames = {
    all: '都可以',
    fight: '爽快战斗',
    easy: '轻松一下',
    plot: '沉浸剧情',
    think: '动动脑筋',
    friend: '和朋友玩',
    dark: '紧张刺激',
  };
  const defaults = () => ({
    onlineMedia: false,

    wish: [],
    done: [],
    skip: [],
    restore: [],
    hide: [],
    notes: {},
    extra: [],
    small: true,
    collection: true,
    prioritize: true,
    compact: false,
    toTray: false,
    useHistory: true,
  });
  let P = defaults(),
    D = { rows: [] },
    all = [],
    byId = new Map(),
    view = [],
    ranked = [],
    heroSet = [],
    trend = [],
    ready = false;
  let state = {
    page: 'wall',
    sub: 'wish',
    plat: 'a',
    query: '',
    genre: 'all',
    duration: 'any',
    status: 'all',
    mode: 'all',
    sort: 'top',
    fresh: false,
    inst: false,
    stars: false,
    hero: 0,
    minutes: 45,
    mood: 'all',
    quickPlat: 'a',
    onlyLocal: false,
    finish: false,
    shuffle: 0,
    seen: [],
    limit: 48,
    category: 'prefs',
    dialog: '',
    dlgStore: 0,
    navFrom: '',
  };
  const S = state,
    has = (arr, id) => P[arr].includes(id);
  const want = (g) => has('wish', g.id),
    done = (g) => has('done', g.id),
    skipped = (g) => has('skip', g.id);
  const hidden = (g) =>
    has('hide', g.id) ||
    !!(g.filter && P.small && (P.collection || !g.filter.includes('小游戏')) && !has('restore', g.id));
  const noPlay = (g) => !(g.sec || g.last || done(g));
  const visible = () => all.filter((g) => !hidden(g));
  const within = (g, k) =>
    ({
      any: true,
      short: g.m && g.m <= 180,
      night: g.m > 180 && g.m <= 480,
      mid: g.m > 480 && g.m <= 1200,
      long: g.m > 1200 && g.m <= 2400,
      epic: g.m > 2400,
      endless: g.open,
      missing: !g.open && !g.m,
    })[k];
  const includes = (g, tags) => tags.some((t) => g.tags.includes(t) || g.features.includes(t));
  function elapsed(g) {
    if (g.tryFor) return Math.min(g.m || Infinity, +g.tryFor);
    if (g.open) {
      if (includes(g, ['策略', 'MOBA', '城市建造', '角色扮演', '管理'])) return 60;
      if (includes(g, ['射击', '竞技', '生存'])) return 30;
      return 25;
    }
    if (g.m && g.m < 60) return Math.max(1, Math.min(g.m, 25));
    if (includes(g, ['肉鸽', '跑酷', '格斗', '竞速', '塔防', '体育'])) return 25;
    if (includes(g, ['休闲', '解谜', '平台跳跃', '治愈', '街机', '卡牌'])) return 20;
    if (includes(g, ['策略', '角色扮演', '开放世界', '模拟'])) return 60;
    if (includes(g, ['射击', '动作', '叙事', '恐怖'])) return 40;
    return 30;
  }
  function merge(data) {
    // Match titles only when both caches have exactly one entry and there is no
    // obvious year conflict. Preserve edition qualifiers and both launch IDs.
    const titles = new Map(),
      combined = new Map(),
      grouped = new Map();
    for (const row of data.rows || []) {
      const key = normalize(row.title);
      if (key.length < 3) continue;
      if (!titles.has(key)) titles.set(key, []);
      titles.get(key).push(row);
    }
    for (const candidates of titles.values()) {
      if (candidates.length !== 2 || candidates[0].id[0] === candidates[1].id[0]) continue;
      const [a, b] = candidates,
        ay = a.release || a.meta?.year,
        by = b.release || b.meta?.year;
      if (ay && by && Math.abs(ay - by) > 2) continue;
      const marked = (x) =>
        P.notes[x.id] || ['wish', 'done', 'hide', 'restore', 'skip'].some((k) => P[k].includes(x.id));
      const main = candidates.find(marked) || candidates.find((x) => x.id.startsWith('e'));
      for (const x of candidates) combined.set(x.id, main.id);
    }
    for (const row of data.rows || []) {
      const id = combined.get(row.id) || row.id;
      if (!grouped.has(id)) grouped.set(id, []);
      grouped.get(id).push(row);
    }
    let output = [];
    for (let [id, rows] of grouped) {
      let r = rows.find((r) => r.id === id) || rows[0],
        m = rows.find((x) => x.meta?.m)?.meta || r.meta || {};
      const versions = rows
        .slice()
        .sort(
          (a, b) =>
            +!!b.installed - +!!a.installed ||
            (b.seconds || 0) - (a.seconds || 0) ||
            (a.id[0] === 'e' ? -1 : 1),
        );
      let imgs = rows.find((t) => t.id[0] === 'e' && t.cover) || r;
      const tagall = uniq(rows.flatMap((x) => x.tags || []));
      const tags = tagall.filter(
        (t) =>
          !['免费', '抢先体验', '单人', '多人', '独立', '第三人称', '第一人称', '高难度', '像素'].includes(t),
      );
      const time = rows.reduce((n, x) => n + (x.seconds || 0), 0);
      const steam = rows.find((x) => x.id[0] === 's');
      const platforms = uniq(rows.map((r) => r.id[0]));
      const name = steam?.local || r.local || r.title;
      const g = {
        ...m,
        id,
        rows: versions,
        platforms,
        name,
        title: r.title,
        cover: imgs.cover || rows.find((x) => x.cover)?.cover,
        hero: imgs.hero || versions.find((x) => x.hero)?.hero,
        features: uniq(rows.flatMap((x) => x.features || [])),
        tags: uniq([...tags, ...tagall]),
        sec: time,
        last: Math.max(...rows.map((x) => x.last || 0)),
        added: Math.max(...rows.map((x) => x.added || 0)),
        installed: rows.some((x) => x.installed),
        star: rows.some((x) => x.star),
        incompatible: rows.every((x) => x.incompatible),
        year: m.year || r.release || steam?.release,
        dev: r.dev || steam?.dev,
        filter: rows.every((a) => a.filter) ? r.filter : null,
        score: steam?.score || steam?.meta?.vp || 0,
        vs: steam?.meta?.vs || 0,
        localScore: !!steam?.score,
        isEpic: platforms.includes('e'),
        isSteam: platforms.includes('s'),
        family: m.family || id,
        open: !!m.open,
        m: m.open ? 0 : m.m || 0,
      };
      if (g.features.some((t) => ['本地多人', '在线多人'].includes(t)) && !g.features.includes('多人'))
        g.features.push('多人');
      if (!g.tags.length) g.tags = ['其他'];
      g.tryFor = elapsed(g);
      g.search = normalize(
        [
          g.name,
          m.orig,
          m.alias,
          ...rows.flatMap((x) => [x.local, x.title, x.id[0] === 's' ? x.id.slice(1) : '']),
          ...g.tags,
          ...g.features,
          g.dev,
        ].join(' '),
      );
      output.push(g);
    }
    return output;
  }
  function digest(s, seed = 0) {
    let h = 2166136261 ^ seed;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return (h >>> 0) / 4294967296;
  }
  const today = Number(new Date().toLocaleDateString('sv-SE').replaceAll('-', '')) || 1;
  function computeRanks() {
    const hist = new Map();
    const seen = new Set();
    for (const g of all) {
      if (g.sec > 0 || g.last || done(g)) seen.add(g.family);
      if (hidden(g) || skipped(g)) continue;
      const w =
        (P.useHistory ? Math.min(4.5, Math.log2(1 + g.sec / 3600)) + (g.star ? 1.6 : 0) : 0) +
        (want(g) ? 4 : 0) +
        (done(g) ? 1.6 : 0);
      g.tags.slice(0, 5).forEach((t, j) => hist.set(t, (hist.get(t) || 0) + w * (1 - 0.13 * j)));
    }
    trend = [...hist.entries()]
      .filter(([t, v]) => v > 0 && prefsGenres.includes(t))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([t]) => t);
    for (const g of all) {
      const a = g.tags.filter((t) => P.extra.includes(t));
      const b = g.tags.filter((t) => trend.includes(t));
      const f = P.extra.length ? (a.length ? Math.min(40, 28 + 5 * a.length) : -12) : 0;
      let s = g.cover ? 3 : 0;
      if (g.score) s += Math.min(19, (g.score - 70) * 0.68) * Math.min(1, (g.vs || 750) / 500);
      if (g.vs) s += Math.min(10, Math.log10(g.vs) * 2);
      if (g.m) s += g.m <= 600 ? 7 : 3;
      if (g.m && g.mc > 50) s += 4;
      s += g.tags
        .slice(0, 4)
        .reduce(
          (score, t, i) => score + (trend.includes(t) ? (8 - trend.indexOf(t)) * (1 - i * 0.16) : 0),
          0,
        );
      s +=
        f +
        (g.star && P.useHistory ? 8 : 0) +
        (g.isEpic && P.prioritize ? 8 : 0) +
        (g.installed ? 4 : 0) +
        (want(g) ? 11 : 0);
      if (!noPlay(g)) s -= g.sec < 7200 ? 14 : 35;
      if (seen.has(g.family) && noPlay(g)) s -= 29;
      if (g.caution || g.incompatible) s -= 70;
      if (skipped(g) || done(g)) s -= 150;
      if (g.open) s -= 4;
      g.rank = s + digest(g.id, today) * 4;
      g.fit = a[0] || b[0] || g.tags[0];
      g.canPick = !(skipped(g) || done(g) || hidden(g) || g.incompatible || g.caution);
      g.famSeen = seen.has(g.family);
    }
    const playedBefore = all.filter((g) => P.useHistory && g.sec >= 3600 && !hidden(g) && !skipped(g));
    const specific = [
      '类魂',
      '格斗',
      '射击',
      '潜行',
      '生存',
      '竞技',
      '解谜',
      '叙事',
      '科幻',
      '恐怖',
      '开放世界',
      '竞速',
      '策略',
      '肉鸽',
      '平台跳跃',
      '武侠',
      '战术',
      '回合制',
      '跑酷',
      '沙盒',
    ];
    for (const g of all) {
      g.anchor = null;
      if (!g.canPick || g.sec || !playedBefore.length) continue;
      let best = 0;
      for (const old of playedBefore) {
        if (old.family === g.family) continue;
        const shared = g.tags
          .slice(0, 5)
          .filter((t) => specific.includes(t) && old.tags.slice(0, 5).includes(t));
        if (!shared.length) continue;
        if (
          (old.open || g.open) &&
          old.open !== g.open &&
          !shared.includes('射击') &&
          !shared.includes('竞速')
        )
          continue;
        const affinity =
          shared.length * 2 +
          (old.open === g.open ? 2 : 0) +
          Math.min(2, Math.log2(old.sec / 3600 + 1) / 2) +
          1 / (1 + g.tags.indexOf(shared[0])) +
          1 / (1 + old.tags.indexOf(shared[0]));
        if (affinity > best) {
          g.anchor = { title: old.name, tag: shared[0] };
          best = affinity;
        }
      }
    }
    ranked = visible().sort((a, b) => b.rank - a.rank);
    const featured = ranked.filter(
      (g) => g.canPick && !g.famSeen && g.hero && (!P.extra.length || includes(g, P.extra)),
    );
    const candidates = uniq([
      ...featured,
      ...ranked.filter((g) => g.canPick && g.hero),
      ...ranked.filter((g) => g.canPick && g.cover),
    ]);
    const first = [],
      seenTags = new Set();
    for (const g of candidates.slice(0, 22)) {
      const tag = g.tags[0];
      if (!seenTags.has(tag)) {
        first.push(g);
        seenTags.add(tag);
      }
      if (first.length >= 4) break;
    }
    heroSet = uniq([...first, ...candidates]).slice(0, 6);
    if (S.hero >= heroSet.length) S.hero = 0;
  }
  function profile(raw) {
    let val = defaults();
    if (raw && typeof raw === 'object')
      for (let k of Object.keys(val)) {
        if (Array.isArray(val[k]))
          val[k] = Array.isArray(raw[k]) ? uniq(raw[k].filter((x) => typeof x === 'string')) : [];
        else if (typeof val[k] === 'boolean' && typeof raw[k] === 'boolean') val[k] = raw[k];
        else if (k === 'notes' && raw.notes && typeof raw.notes === 'object')
          val.notes = Object.fromEntries(
            Object.entries(raw.notes)
              .filter(([k, v]) => typeof v === 'string' && k.length < 120)
              .map(([k, v]) => [k, v.slice(0, 500)]),
          );
      }
    return val;
  }
  function persist() {
    if (native) send('save', { prefs: P });
    else
      try {
        localStorage.setItem('youxia-v1', JSON.stringify(P));
      } catch {
        toast('无法写入本机偏好');
      }
  }
  function setIn(a, id, v) {
    P[a] = v ? uniq([...P[a], id]) : P[a].filter((k) => k !== id);
  }
  let importBusy = false;
  function receive(m) {
    if (gallery.receive(m)) return;
    if (m.type === 'import') {
      importBusy = !!m.active;
      if (S.dialog === 'settings') settings(true);
      if (importBusy) toast('正在处理参考数据…');
      return;
    }
    if (m.type === 'notice') {
      $('#sync').classList.remove('busy');
      toast(m.text);
      return;
    }
    if (m.type === 'busy') {
      $('#sync').classList.add('busy');
      return;
    }
    if (!m.data) return;
    if (m.type === 'init') P = profile(m.prefs);
    $('#sync').classList.remove('busy');
    const same =
      ready &&
      m.type === 'snapshot' &&
      D.rows?.length === m.data.rows?.length &&
      JSON.stringify(D.rows) === JSON.stringify(m.data.rows) &&
      D.epicNotice === m.data.epicNotice &&
      D.steamNotice === m.data.steamNotice &&
      D.noEpicTimes === m.data.noEpicTimes &&
      D.noSteamTimes === m.data.noSteamTimes;
    if (same) {
      D = m.data;
      updateHead();
      updateFooter();
      if (S.dialog === 'settings') settings(true);
      if (m.manual)
        toast(
          D.steamNotice || D.epicNotice
            ? '部分来源沿用上次记录，详情见偏好与数据'
            : '已更新本机库存 · ' + visible().length + ' 款游戏',
        );
      return;
    }
    const diff = ready && D.rows ? m.data.rows.length - D.rows.length : 0;
    const keep = S.limit,
      oldScroll = scrollY;
    D = m.data;
    all = merge(D);
    byId = new Map(all.map((g) => [g.id, g]));
    computeRanks();
    ready = true;
    if (m.type !== 'init') S.limit = keep;
    render(true);
    if (m.type !== 'init') {
      scrollTo(0, oldScroll);
      if (S.dialog === 'settings') settings(true);
      else if (
        S.dialog === 'detail' &&
        byId.has(S.detail) &&
        !gallery.opened() &&
        document.activeElement?.id !== 'note'
      )
        details(S.detail, true);
    }
    if (m.manual)
      toast(
        D.steamNotice || D.epicNotice
          ? '部分来源沿用上次记录，详情见偏好与数据'
          : diff > 0
            ? '已更新，新增 ' + diff + ' 条记录'
            : '已更新本机库存 · ' + visible().length + ' 款游戏',
      );
  }

  function activePlatform(g) {
    return S.plat === 'a' || g.platforms.includes(S.plat);
  }
  function checkStatus(g) {
    return {
      all: true,
      fresh: noPlay(g),
      started: !!g.sec || !!g.last,
      installed: g.installed,
      resume: g.sec > 0 && g.sec < 7200,
      favorites: g.star,
      both: g.platforms.length === 2,
    }[S.status];
  }
  const bySort = {
    spaceUp: (a, b) => diskSort(a, b, 1),
    spaceDown: (a, b) => diskSort(a, b, -1),

    top: (a, b) => b.rank - a.rank,
    name: (a, b) => collator.compare(a.name, b.name),
    small: (a, b) => (a.m || 1e7) - (b.m || 1e7),
    score: (a, b) => b.score - a.score || (b.vs || 0) - (a.vs || 0),
    recent: (a, b) => b.last - a.last,
    played: (a, b) => b.sec - a.sec,
    new: (a, b) => (b.year || 0) - (a.year || 0),
    acquired: (a, b) => b.added - a.added,
  };
  const defaultFilters = () =>
    Object.assign(S, {
      plat: 'a',
      query: '',
      genre: 'all',
      duration: 'any',
      status: 'all',
      mode: 'all',
      sort: 'top',
      fresh: false,
      inst: false,
      stars: false,
      limit: 48,
    });
  const unf = () =>
    S.plat === 'a' &&
    !S.query &&
    S.genre === 'all' &&
    S.duration === 'any' &&
    S.status === 'all' &&
    S.mode === 'all' &&
    !S.fresh &&
    !S.inst &&
    !S.stars &&
    S.sort === 'top';
  function match(g) {
    const term = normalize(S.query);
    return (
      (!term || g.search.includes(term)) &&
      (S.genre === 'all' || g.tags.includes(S.genre)) &&
      within(g, S.duration) &&
      checkStatus(g) &&
      (!S.fresh || noPlay(g)) &&
      (!S.inst || g.installed) &&
      (!S.stars || g.score >= 85) &&
      (S.mode === 'all' || g.features.includes(S.mode)) &&
      (S.sort !== 'acquired' || g.added)
    );
  }
  function shortlist() {
    const unique = new Set();
    let c = ranked.filter(
      (g) =>
        g.canPick &&
        (!S.onlyLocal || g.installed) &&
        (S.quickPlat === 'a' || g.platforms.includes(S.quickPlat)) &&
        (S.finish ? g.m && (!S.minutes || g.m <= S.minutes) : !S.minutes || g.tryFor <= S.minutes),
    );
    if (S.mood !== 'all')
      c = c.filter(
        (g) =>
          includes(g, moods[S.mood]) &&
          !(
            S.mood === 'easy' &&
            includes(g, [
              '高难度',
              '恐怖',
              '心理恐怖',
              '射击',
              '丧尸',
              '生存恐怖',
              '类魂',
              '格斗',
              '黑暗奇幻',
            ])
          ),
      );
    if (!S.onlyLocal && c.some((g) => !g.famSeen)) c = c.filter((g) => !g.famSeen);
    c = c
      .map((g) => ({
        g,
        v:
          g.rank +
          (S.minutes && g.m && g.m <= S.minutes ? 22 : 0) +
          (S.mood !== 'all' ? g.tags.slice(0, 2).filter((t) => moods[S.mood].includes(t)).length * 20 : 0) +
          (S.shuffle ? digest(g.id, S.shuffle) * 35 : 0),
      }))
      .sort((a, b) => b.v - a.v)
      .map((x) => x.g);
    c = c.filter((g) => !unique.has(g.family) && !!unique.add(g.family));
    const unused = c.filter((g) => !S.seen.includes(g.id));
    const choice = [...unused, ...c.filter((g) => S.seen.includes(g.id))];
    if (S.quickPlat === 'a' && !S.shuffle && !S.onlyLocal) balance(choice);
    return choice.slice(0, 6);
  }
  function baseRows() {
    if (S.page === 'list')
      return all.filter(
        (g) =>
          ({
            wish: want(g),
            done: done(g),
            skip: skipped(g),
            blocked: hidden(g),
            notes: !!P.notes[g.id],
            played: g.sec > 0 || g.last > 0,
          })[S.sub],
      );
    if (S.page === 'pick') return shortlist();
    return ranked;
  }
  const catTitle = (k) =>
    ({ wish: '想玩', done: '已通关', skip: '不再推荐', blocked: '已过滤', notes: '有笔记', played: '玩过' })[
      k
    ];
  const dataBtn = (act, value = '') => `data-act="${act}" data-value="${esc(value)}"`;
  const btnIcon = (act, id, k, label, cls = '') =>
    `<button type="button" class="iconbtn ${cls}" ${dataBtn(act, id)} title="${esc(label)}" aria-label="${esc(label)}">${icon(k, 18)}</button>`;
  const wishBtn = (g, cls = '') =>
    `<button class="lite savebtn ${want(g) ? 'kept' : ''} ${cls}" ${dataBtn('want', g.id)} aria-pressed="${want(g)}">${icon(want(g) ? 'saved' : 'bookmark', 17)}${want(g) ? '已想玩' : '想玩'}</button>`;
  function thumb(g, role = '') {
    let platforms = g.platforms.map((k) => platIcon(k, 17)).join('');
    let flag = done(g)
      ? `<b class="coverstate">${icon('tick', 13)}已通关</b>`
      : g.installed
        ? `<b class="coverstate">${icon('drive', 13)}已安装</b>`
        : '';
    let label = want(g) ? '移出想玩清单' : '加入想玩清单';
    let title = esc(g.name),
      note = appName(g) === g.name ? '' : esc(appName(g));
    let duration = g.m ? span(g.m, true) : g.open ? '自由玩' : '时长待补';
    let timeLabel = g.open ? '按局或长期游玩' : g.m ? '参考主线 ' + span(g.m) : '没有可靠的主线时长';
    return `<div class="artwork">
  <div class="fallback" aria-hidden="true">${icon('game', 28)}<span>${title}</span></div>
  ${g.cover ? `<img class="poster" src="${localArt(g.cover)}" loading="lazy" decoding="async" alt="">` : ''}
  <div class="artshade"></div>
  <span class="platforms" title="${g.platforms.map(platName).join(' · ')}">${platforms}</span>
  ${flag}
  <button class="saveicon ${want(g) ? 'kept' : ''}" ${dataBtn('want', g.id)} title="${label}" aria-label="${label} · ${title}" aria-pressed="${want(g)}">${icon(want(g) ? 'saved' : 'bookmark', 17)}</button>
  </div>
  <div class="caption"><div class="cap-title" title="${title}  ${note}">${title}</div>
    <div class="cap-genre"><span title="${esc(g.tags.slice(0, 5).join(' · '))}">${esc(g.tags.slice(0, 2).join(' · '))}</span></div>
    <div class="cap-info"><span class="cap-time" title="${timeLabel}">${icon('clock', 13)}${duration}</span>${diskBadge(g)}</div>
  </div>`;
  }
  function timePhrase(g) {
    return g.m ? '主线约 ' + span(g.m) : g.open ? '无固定主线' : '暂无主线统计';
  }
  function describe(g) {
    if (g.m && g.m <= 180)
      return `主线约 ${span(g.m)}。可以找个晚上一次玩完，也可以先用 ${nextTry(g)} 体验开场。`;
    const angles = [
      [['类魂', '格斗', '砍杀'], '先观察对手的出招，试着把一次闪避接成反击。打通一小段就能判断战斗手感。'],
      [['竞速', '驾驶'], '选一条短路线熟悉转向，第二次再试不同的入弯时机。适合想快速进入状态的时候。'],
      [['潜行', '战术'], '给自己定一个小目标。先观察巡逻路线，再试一次不被发现的行动。'],
      [
        ['射击', '第一人称射击', '第三人称射击'],
        '先用一局或一小段关卡找准瞄准手感。想和朋友一起玩，可以先确认联机模式。',
      ],
      [['肉鸽', '卡牌'], '先完整地跑一轮，看看随机出现的能力能不能形成有意思的组合。'],
      [['策略', '回合制', '即时战略'], '从小规模的场景起步。先弄清资源和单位之间的关系，再挑战较长的对局。'],
      [['解谜', '推理'], '先解一小组谜题，记下暂时看不懂的线索。适合想专心思考一会儿的晚上。'],
      [
        ['叙事', '剧情丰富', '视觉小说'],
        '把第一章或第一次关键选择当成今晚的终点，给角色一点时间讲完自己的故事。',
      ],
      [
        ['恐怖', '生存恐怖', '心理恐怖'],
        '从第一个安全地点开始，留意周围的声音和退路。想体验紧张气氛时可以试一段。',
      ],
      [
        ['探索', '开放世界', '冒险'],
        '选一个看起来有趣的地点当作目的地，沿路看看有什么发现。第一晚不用清完地图。',
      ],
      [
        ['模拟', '管理', '建造'],
        '给自己定一个能看见成果的小目标。建好第一个设施，或体验一轮从投入到产出的循环。',
      ],
      [['平台跳跃', '跑酷'], '先摸清跳跃和落地的节奏。找一段有挑战的路线，试着一次跑顺。'],
      [['角色扮演', '动作'], '先体验开场的一次任务或战斗，看看角色的动作和成长方式是否合你心意。'],
      [['休闲', '治愈', '派对'], '适合短时间换换心情。先试一轮，再决定要不要继续。'],
    ];
    const label = angles.find(([tags]) => includes(g, tags));
    if (label) return label[1];
    if (g.open) return `先预留 ${nextTry(g)} 试一局。联机或竞技对局可能比预计的更久。`;
    if (g.m) return `按每晚一小时估算，大约 ${Math.ceil(g.m / 60)} 个晚上可以走完主线。`;
    return `可以先用 ${nextTry(g)} 体验开场，再决定要不要把它放进想玩清单。`;
  }
  function reason(g) {
    if (hidden(g)) return has('hide', g.id) ? '你手动隐藏了这款游戏。' : g.filter || '已过滤';
    if (done(g)) return '已标记通关，不再进入日常推荐。';
    if (skipped(g)) return '你已将它移出推荐，仍可随时从游戏库找到。';
    if (g.incompatible) return '平台缓存显示当前环境可能无法直接运行，请在启动器中确认。';
    if (g.caution) return '这款游戏的在线服务或当前版本可能有变化，请先在平台确认可用性。';
    if (want(g)) return '已经收入你的想玩清单。';
    let z = [];
    if (P.extra.includes(g.fit)) z.push('符合你选的「' + g.fit + '」偏好');
    else if (g.anchor) z.push('和你玩过的《' + g.anchor.title + '》一样，有' + g.anchor.tag + '元素');
    else if (trend.includes(g.fit) && P.useHistory) z.push('你常玩' + g.fit + '类游戏');
    if (g.installed) z.push('已安装，可以直接开始');
    else if (noPlay(g) && !g.famSeen) z.push(g.isEpic ? 'Epic 暂无游玩记录' : '暂无游玩记录');
    else if (g.sec > 0 && g.sec < 7200) z.push('之前只玩了 ' + played(g.sec));
    else if (g.famSeen && !g.sec) z.push('其他版本有游玩记录');
    if (z.length < 2 && g.m && g.m <= 180) z.push('适合一晚通关');
    if (z.length < 2 && g.score >= 85) z.push('Steam 玩家好评 ' + g.score + '%');
    if (!z.length) z.push('可以从' + (g.tags[0] || '新') + '玩法开始尝试');
    return z.slice(0, 2).join('，') + '。';
  }
  function drawHero() {
    const el = $('#hero'),
      g = heroSet[S.hero];
    el.hidden = S.page !== 'wall' || !unf() || !g;
    if (el.hidden) return;
    const h = { pos: '50% 42%', color: '#1d242e' };
    const desc = describe(g);
    const num = (i) => String(i + 1).padStart(2, '0');
    const name = g.name === appName(g) ? '' : appName(g).split(' - ')[0];
    el.className = 'hero' + (!g.hero ? ' portraitHero' : '');
    el.style.setProperty('--scene', h.color);
    el.innerHTML = `<div class="scene" aria-hidden="true"><img src="${scene(g)}" alt="" fetchpriority="high" style="object-position:${h.pos}"></div><div class="cinema"></div>
 <div class="intro">
    <div class="eyebrow">${icon('spark', 16)} <b>今晚推荐</b><i></i><span>${platIcon(g.isEpic ? 'e' : 's', 16)} ${g.isEpic ? 'Epic Games' : 'Steam'}</span></div>
    <div class="heroTitle"><h1 class="${g.name.length > 12 ? 'long' : g.name.length > 6 ? 'medium' : ''}">${esc(g.name)}</h1>${name && g.name.length < 7 && name.length <= 17 ? `<span>${esc(name)}</span>` : ''}</div>
    <div class="facts"><span>${esc(g.tags.slice(0, 2).join(' / '))}</span><i></i><span>${icon('clock', 16)}${timePhrase(g)}</span><i></i>${diskBadge(g)}<i class="try-divider"></i><span class="try-fact">${icon('moon', 16)}建议先玩 ${nextTry(g)}</span></div>
    <p>${esc(desc)}</p>
    <div class="cta"><button class="primary" ${dataBtn('detail', g.id)}>查看详情 ${icon('arrow', 17)}</button>${wishBtn(g)}</div>
 </div>
 <div class="hero-switch"><div class="dots" aria-label="选择推荐">${heroSet.map((q, i) => `<button class="${i === S.hero ? 'on' : ''}" ${dataBtn('hero', i)} title="${esc(q.name)}" aria-label="推荐 ${num(i)} ${esc(q.name)}"></button>`).join('')}</div>
 <span class="slideNo">${num(S.hero)}<small> / ${num(heroSet.length - 1)}</small></span>
 ${btnIcon('slide', '-1', 'left', '上一个推荐', 'round') + btnIcon('slide', '1', 'right', '下一个推荐', 'round')}</div>`;
  }
  function radio(act, val, text, chosen, k = '') {
    return `<button ${dataBtn(act, val)} class="option ${chosen ? 'yes' : ''}" aria-pressed="${chosen}">${k ? icon(k, 16) : ''}${esc(text)}</button>`;
  }
  function drawSection() {
    const el = $('#section');
    el.hidden = S.page === 'wall';
    if (el.hidden) return;
    if (S.page === 'list') {
      const types = ['wish', 'done', 'played', 'notes', 'skip', 'blocked'];
      const total = (k) =>
        all.filter(
          (g) =>
            ({
              wish: want(g),
              done: done(g),
              skip: skipped(g),
              blocked: hidden(g),
              notes: P.notes[g.id],
              played: g.sec || g.last,
            })[k],
        ).length;
      el.innerHTML = `<section class="listhead"><div><h1>我的清单</h1><p>标记和笔记保存在这台电脑上。</p></div><button class="lite" data-act="export">${icon('download', 16)}导出当前列表</button></section>
   <div class="pills">${types.map((k) => radio('sub', k, catTitle(k) + '  ' + total(k), k === S.sub)).join('')}</div>
   ${S.sub === 'blocked' ? '<p class="subline">这些游戏已从海报墙和日常推荐中隐藏。点开详情可以查看原因或单独恢复。</p>' : ''}`;
    } else {
      el.innerHTML = `<section class="pickbox">
   <div class="pickintro"><span>${icon('spark', 20)} 按心情挑游戏</span><h1>今晚玩什么？</h1><p>告诉我今晚有多久，先从你还没玩过的游戏里选。</p></div>
   <div class="choicegroups">
    <div><b>可用时间</b><div class="pills">${[
      [20, '20 分钟'],
      [30, '半小时'],
      [45, '45 分钟'],
      [60, '1 小时'],
      [120, '2 小时'],
      [180, '3 小时'],
      [0, '不限'],
    ]
      .map(([v, t]) => radio('minutes', v, t, S.minutes === v))
      .join('')}</div></div>
    <div><b>今晚想要</b><div class="pills">${Object.keys(moodnames)
      .map((k) => radio('mood', k, moodnames[k], S.mood === k))
      .join('')}</div></div>
    <div><b>从哪里选</b><div class="pills">${['a', 'e', 's'].map((p) => radio('quickPlat', p, p === 'a' ? '全部平台' : platName(p), S.quickPlat === p, p === 'a' ? '' : p === 'e' ? 'epic' : 'steam')).join('')}${radio('local', '1', '只看已安装', S.onlyLocal, 'drive')}${radio('finish', '1', '一口气通关', S.finish, 'clock')}</div></div>
   </div></section>`;
    }
  }
  const optName = (items, v) => items.find((a) => a[0] === v)?.[1] || '';
  function popbtn(k, label, active = false, ic = '', cls = '') {
    return `<button class="drop ${active ? 'on' : ''} ${cls}" ${dataBtn('pop', k)} aria-haspopup="true" aria-expanded="false">${ic ? icon(ic, 17) : ''}<span>${esc(label)}</span>${icon('down', 13)}</button>`;
  }
  function drawBar() {
    const b = $('#bar');
    b.className = 'toolbar';
    if (S.page === 'pick') {
      b.classList.add('quickbar');
      b.innerHTML = `<div class="sectitle"><strong>为你挑了 ${view.length} 款</strong><span>${S.finish ? '按完整主线时长筛选' : '按建议单次时间筛选'}</span></div><div class="right"><button class="lite" data-act="another">${icon('refresh', 16)}换一批</button><button class="primary" data-act="random">${icon('dice', 18)}就选一款</button></div>`;
      return;
    }
    const base = baseRows().filter(match);
    const cnt = (p) => base.filter((g) => p === 'a' || g.platforms.includes(p)).length;
    let btn = (v, txt, ic) =>
      `<button class="tab ${S.plat === v ? 'chosen' : ''}" ${dataBtn('platform', v)} aria-pressed="${S.plat === v}">${ic ? icon(ic, 18) : ''}${txt}<span>${cnt(v)}</span></button>`;
    b.innerHTML = `<div class="tabs">${btn('a', S.page === 'list' ? '全部' : '全部游戏', '')}${btn('e', 'Epic', 'epic')}${btn('s', 'Steam', 'steam')}</div>
 <div class="right filters">
  <button class="fresh ${S.fresh ? 'on' : ''}" ${dataBtn('fresh', '')} aria-pressed="${S.fresh}" title="没有本机时长、最近游玩和通关记录"><span class="tickbox">${S.fresh ? icon('check', 12) : ''}</span>还没玩过</button>
  <span class="sep"></span>
  ${popbtn('genre', S.genre === 'all' ? '类型' : S.genre, S.genre !== 'all')}
  ${popbtn('duration', S.duration === 'any' ? '主线时长' : optName(durations, S.duration), S.duration !== 'any')}
  <button class="drop slim ${S.mode !== 'all' || S.status !== 'all' || S.inst || S.stars ? 'on' : ''}" ${dataBtn('pop', 'filter')} title="更多筛选" aria-haspopup="true">${icon('filter', 17)}<span>筛选</span></button>
  <span class="sep"></span>
  ${popbtn('sort', optName(sorts, S.sort), S.sort !== 'top', 'sort', 'sortbtn')}
  ${btnIcon('compact', '', P.compact ? 'grid' : 'compact', P.compact ? '放大海报' : '紧凑排列', 'density')}
  ${btnIcon('wallpaper', '', 'landscape', '把当前列表导出为 4K 或 8K 海报墙', 'density wallimage')}
 </div>`;
  }
  function summary() {
    const el = $('#summary');
    el.hidden = S.page === 'pick' || unf();
    if (el.hidden) {
      el.innerHTML = '';
      return;
    }
    const a = [];
    if (S.query) a.push('搜索 “' + S.query + '”');
    if (S.plat !== 'a') a.push(platName(S.plat));
    if (S.fresh) a.push('还没玩过');
    if (S.genre !== 'all') a.push(S.genre);
    if (S.duration !== 'any') a.push(optName(durations, S.duration));
    if (S.mode !== 'all') a.push(S.mode);
    if (S.status !== 'all') a.push(optName(statuses, S.status));
    if (S.inst) a.push('已安装');
    if (S.stars) a.push('好评 ≥ 85%');
    if (S.sort === 'acquired') a.push('仅含 Epic 入库日期');
    el.innerHTML = `<div class="summaryline"><div><strong>${view.length} 款</strong><span>${esc(a.join(' · '))}</span></div><button data-act="reset">${icon('close', 14)}清除筛选</button></div>`;
  }
  function card(g, i) {
    if (S.page === 'pick')
      return `<article class="game pickcard" tabindex="0" role="button" aria-label="${esc(g.name)} 详情" ${dataBtn('detail', g.id)}>
 <div class="pickimage"><div class="fallback">${icon('game', 30)}</div>${g.cover ? `<img class="poster" src="${localArt(g.cover)}" alt="">` : ''}</div>
 <div class="picktext"><div class="labelset">${g.platforms.map((k) => platIcon(k, 17)).join('')} ${esc(g.tags.slice(0, 2).join(' · '))}</div><h2>${esc(g.name)}</h2>
 <div class="picktimes">${icon('moon', 15)} ${S.finish ? '预计够玩完' : '先玩 ' + nextTry(g)} <i></i> ${timePhrase(g)} <i></i> ${diskBadge(g)}</div><p>${esc(describe(g))}</p><small>${esc(reason(g))}</small></div>
 <button class="saveicon ${want(g) ? 'kept' : ''}" ${dataBtn('want', g.id)} title="想玩" aria-label="想玩">${icon(want(g) ? 'saved' : 'bookmark', 17)}</button></article>`;
    return `<article class="game" tabindex="0" role="button" ${dataBtn('detail', g.id)} aria-label="${esc(g.name)} · ${timePhrase(g)} · ${esc(diskFor(diskRow(g)).label)}">
  ${thumb(g)}${S.page === 'list' && S.sub === 'blocked' ? `<button class="restore" ${dataBtn('restore', g.id)}>${icon('reset', 14)}恢复显示</button>` : ''}
  ${S.page === 'list' && S.sub === 'notes' ? `<div class="cardnote">${esc(P.notes[g.id])}</div>` : ''}
  ${(S.page === 'list' && S.sub === 'played') || ['played', 'recent'].includes(S.sort) ? `<div class="cardnote">${g.sec ? '已玩 ' + played(g.sec) : g.last ? '有启动记录' : '暂无记录'} ${S.sort === 'recent' && g.last ? ' · ' + dt(g.last) : ''}</div>` : ''}
  </article>`;
  }
  function drawGrid(append = false) {
    const el = $('#grid');
    el.className = S.page === 'pick' ? 'grid choices' : 'grid' + (P.compact ? ' compact' : '');
    if (!view.length) {
      const lst = S.page === 'list' && unf(),
        emptyLib = all.length === 0;
      const blockedMatches =
        S.page === 'wall' && S.query
          ? all.filter((g) => hidden(g) && g.search.includes(normalize(S.query))).length
          : 0;
      let title = emptyLib ? '暂时没有读取到游戏' : lst ? '这里还没有游戏' : '没有找到匹配的游戏';
      let desc = emptyLib
        ? '请在 Steam 或 Epic 的游戏库加载完成后重新读取。'
        : lst && S.sub === 'wish'
          ? '在海报上点书签，就能把想玩的游戏收进这里。'
          : lst
            ? '你可以在游戏详情里管理通关、笔记和推荐。'
            : S.page === 'pick'
              ? S.finish
                ? '暂时找不到能在这段时间内通关的游戏。可以放宽时长，或取消「一口气通关」。'
                : '试试放宽可用时间、平台或心情。'
              : '试试其他关键词，或取消部分筛选。';
      if (S.page === 'pick' && S.finish && !D.timeEntries) {
        title = '需要导入时长参考';
        desc = '选择「偏好与数据」里的「库存与来源」即可下载或导入离线时长。';
      }
      if (blockedMatches) {
        title = '在已过滤的清单中找到 ' + blockedMatches + ' 款';
        desc = '可以查看过滤原因，再决定是否恢复显示。';
      }
      el.innerHTML = `<div class="empty">${icon('game', 42)}<h2>${title}</h2><p>${desc}</p><button class="lite" data-act="${blockedMatches ? 'findHidden' : emptyLib ? 'sync' : lst ? 'home' : S.page === 'pick' ? (S.finish && !D.timeEntries ? 'reference' : 'resetPick') : 'reset'}">${blockedMatches ? '查看已过滤结果' : emptyLib ? '重新读取' : lst ? '返回游戏库' : S.page === 'pick' && S.finish && !D.timeEntries ? '导入时长参考' : '重置条件'}</button></div>`;
    } else {
      let items = view
        .slice(append ? el.children.length : 0, S.limit)
        .map(card)
        .join('');
      if (append) el.insertAdjacentHTML('beforeend', items);
      else el.innerHTML = items;
    }
    $('#more').innerHTML =
      view.length > S.limit
        ? `<button class="lite" data-act="more">显示更多 · ${S.limit} / ${view.length}</button>`
        : '';
  }
  function updateHead() {
    $$('#primary button').forEach((b) => {
      b.classList.toggle('selected', b.dataset.value === S.page);
      if (b.dataset.value === S.page) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $('#savedCount').textContent = P.wish.length ? String(P.wish.filter((k) => byId.has(k)).length) : '';
    const search = $('#search');
    if (search.value !== S.query) search.value = S.query;
    $('.searchbox').classList.toggle('typing', !!S.query);
    $('.searchbox button').hidden = !S.query;
    $('#sync').title = '重新读取本机库存 · 上次 ' + dt(D.scanned, true);
    $('#sync').classList.toggle('warn', !!(D.epicNotice || D.steamNotice || D.noEpicTimes || D.noSteamTimes));
  }
  function balance(rows) {
    if (rows.length < 4) return rows;
    const first = rows.slice(0, Math.min(50, rows.length));
    const pool = first.filter((g) => g.canPick && !g.famSeen && g.isSteam && !g.isEpic);
    let i = 2;
    for (let g of pool) {
      let j = rows.indexOf(g);
      if (i > 16) break;
      if (
        j >= i &&
        rows[i].rank - g.rank <= 26 &&
        !rows.slice(i - 2, i + 1).some((g) => g.isSteam && !g.isEpic)
      ) {
        rows.splice(j, 1);
        rows.splice(i, 0, g);
      }
      i += 3;
    }
    return rows;
  }
  function render(keep = false) {
    if (!ready) return;
    if (!keep) S.limit = 48;
    updateHead();
    drawHero();
    drawSection();
    view = baseRows();
    if (S.page !== 'pick') {
      view = view.filter((g) => activePlatform(g) && match(g));
      if (S.page === 'list' && S.sort === 'top' && ['wish', 'done', 'skip'].includes(S.sub))
        view.sort((a, b) => P[S.sub].indexOf(b.id) - P[S.sub].indexOf(a.id));
      else if (S.page === 'list' && S.sort === 'top' && S.sub === 'played') view.sort(bySort.recent);
      else view.sort(bySort[S.sort]);
      if (S.page === 'wall' && S.plat === 'a' && S.sort === 'top' && !S.query) {
        if (unf() && heroSet[S.hero] && view.length > 14) {
          let idx = view.indexOf(heroSet[S.hero]);
          if (idx >= 0 && idx < 8) view.splice(10, 0, ...view.splice(idx, 1));
        }
        balance(view);
      }
    }
    drawBar();
    summary();
    drawGrid();
    updateFooter();
  }
  function updateFooter() {
    $('#foot').innerHTML =
      `<span>${icon('drive', 15)} 本地库存 · ${dt(D.scanned, true)} ${D.steamNotice || D.epicNotice ? ' · 部分沿用快照' : ''}</span><button data-act="blocked">已过滤 ${all.filter(hidden).length} 款</button><button data-act="settings">偏好与数据 ${icon('right', 13)}</button>`;
  }

  function popup(key, anchor) {
    const pop = $('#popover');
    if (!pop.hidden && pop.dataset.key === key) {
      hidePop();
      return;
    }
    hidePop();
    const choices = (vs, scope) =>
      vs
        .map(
          ([k, v]) =>
            `<button class="popopt ${S[scope] === k ? 'active' : ''}" ${dataBtn('choose', k)} data-scope="${scope}">${esc(v)}${S[scope] === k ? icon('check', 15) : ''}</button>`,
        )
        .join('');
    const check = (k, t) =>
      `<button class="popopt" ${dataBtn('toggle', k)}>${t}<span class="toggle ${S[k] ? 'yes' : ''}"></span></button>`;
    let html = '';
    if (key === 'genre') {
      const rows = baseRows(),
        list = uniq([...genres, ...rows.flatMap((g) => g.tags)]).filter((t) =>
          rows.some((g) => g.tags.includes(t)),
        );
      html = `<h3>游戏类型</h3><div class="genrepills">${choices([['all', '全部类型'], ...list.map((t) => [t, t])], 'genre')}</div>`;
    } else if (key === 'duration') html = '<h3>主线通关参考</h3>' + choices(durations, 'duration');
    else if (key === 'sort') html = '<h3>排序方式</h3>' + choices(sorts, 'sort');
    else if (key === 'filter')
      html = `<h3>更多筛选</h3>${check('inst', '只看已安装') + check('stars', '好评率 85% 以上')}<h3>游玩状态</h3>${choices(
        statuses.filter((t) => !['installed', 'fresh'].includes(t[0])),
        'status',
      )}<h3>玩法与设备</h3><div class="genrepills">${choices(modes, 'mode')}</div>`;
    if (!html) return;
    pop.dataset.key = key;
    pop.innerHTML = html;
    pop.hidden = false;
    pop.scrollTop = 0;
    anchor.setAttribute('aria-expanded', 'true');
    const rect = anchor.getBoundingClientRect();
    pop.style.left =
      Math.max(12, Math.min(innerWidth - pop.offsetWidth - 16, rect.right - pop.offsetWidth)) + 'px';
    let top = rect.bottom + 10,
      room = innerHeight - top - 20;
    if (room < Math.min(pop.scrollHeight, 340) && rect.top > room && rect.top > 300) {
      pop.style.maxHeight = rect.top - 24 + 'px';
      top = Math.max(10, rect.top - pop.offsetHeight - 9);
    } else pop.style.maxHeight = Math.max(190, room) + 'px';
    pop.style.top = top + 'px';
  }
  function hidePop() {
    $('#popover').hidden = true;
    $('#popover').style.maxHeight = '';
    $$('[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }
  const dlg = $('#modal');
  function diskFor(r) {
    const exact = r.size > 0 && r.installed;
    const estimate = !exact && r.estimate > 0;
    const bytes = exact ? r.size : estimate ? r.estimate : r.required || 0;
    const notes = {
      epic: 'Epic 空间要求',
      steam: 'Steam 空间要求',
      pc: '同作 PC 版空间要求',
      publisher: '官方空间要求',
      estimate: 'PC 版参考估算',
    };
    const basis = exact
      ? '本机已安装'
      : estimate
        ? r.id[0] === 's'
          ? 'Steam 文件估算'
          : '上次安装估算'
        : notes[r.basis] || 'PC 版空间要求';
    if (!bytes) return { bytes: 0, value: '待补充', label: '大小未知', basis: '暂无可靠容量' };
    const approx = estimate || (!exact && r.basis === 'estimate');
    const mb = bytes / 1048576;
    const value = mb < 1024 ? Math.max(1, Math.round(mb)) + ' MB' : +(mb / 1024).toFixed(1) + ' GB';
    return {
      bytes,
      value: (approx ? '约 ' : '') + value,
      label: (exact ? '' : approx ? '≈ ' : '预留 ') + value,
      basis,
    };
  }
  function diskRow(g) {
    const platform = S.page === 'pick' ? S.quickPlat : S.plat;
    const rows = g.rows.filter((r) => r.id[0] === platform);
    const group = rows.length ? rows : g.rows;
    return (
      group.find((r) => r.installed && r.size > 0) ||
      group.find((r) => r.estimate > 0) ||
      group.find((r) => r.required > 0) ||
      group[0]
    );
  }
  function diskSort(a, b, direction) {
    const left = diskFor(diskRow(a)).bytes,
      right = diskFor(diskRow(b)).bytes;
    return !left || !right ? Number(!left) - Number(!right) : direction * (left - right);
  }
  function diskBadge(g) {
    const r = diskRow(g),
      d = diskFor(r);
    const hint = platName(r.id[0]) + ' · ' + d.basis + (d.bytes ? ' · ' + d.value : '');
    return `<span class="disk-badge${d.bytes ? '' : ' unknown'}" data-disk="${esc(g.id)}" title="${esc(hint)}">${icon('drive', 14)}${esc(d.label)}</span>`;
  }
  function diskMetric(r) {
    const d = diskFor(r);
    return metric('游戏大小', d.value, d.basis, 'disk-metric');
  }
  function diskFields(g) {
    const r = diskRow(g),
      d = diskFor(r);
    return [d.bytes ? Math.round((d.bytes / 1048576) * 10) / 10 : '', platName(r.id[0]) + ' · ' + d.basis];
  }
  const gallery = window.createYouXiaMedia({
    esc,
    icon,
    send,
    native,
    enable() {
      P.onlineMedia = true;
      persist();
      details(S.detail, true);
    },
    updateSize(row, info) {
      if (row.required === info.required && row.basis === info.basis) return;
      row.required = info.required;
      row.basis = info.basis;
      const g = byId.get(S.detail);
      if (!g || !g.rows.includes(row)) return;
      const m = dlg.querySelector('.disk-metric');
      if (m) m.outerHTML = diskMetric(row);
      for (const badge of document.querySelectorAll('[data-disk]')) {
        if (badge.dataset.disk === g.id) badge.outerHTML = diskBadge(g);
      }
    },
  });

  function showDialog(mode, html, keep = false) {
    if (mode !== 'detail') gallery.unmount();

    hidePop();
    let y = keep ? dlg.scrollTop : 0;
    S.dialog = mode;
    if (dlg.querySelector('#toast')) document.body.append($('#toast'));
    dlg.className = mode;
    dlg.innerHTML = html;
    if (!dlg.open) {
      dlg.showModal();
      document.documentElement.classList.add('locked');
    }
    dlg.scrollTop = y;
  }
  function closeDialog() {
    gallery.unmount();

    if (wall) disposeWall();
    if (dlg.open) dlg.close();
    S.dialog = '';
    document.documentElement.classList.remove('locked');
  }
  function commitNote() {
    let area = $('textarea[data-note]', dlg);
    if (!area) return;
    if (area.value.trim()) P.notes[area.dataset.note] = area.value.trim().slice(0, 500);
    else delete P.notes[area.dataset.note];
    persist();
  }
  function metric(label, value, sub = '', cls = '') {
    return `<div class="metric ${cls}"><span>${esc(label)}</span><strong>${esc(value)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  }
  function sample(n) {
    return n > 0 ? fmt(n) + ' 人填报' + (n < 5 ? ' · 样本少' : '') : '暂无统计';
  }
  const closeBtn = () => btnIcon('close', '', 'close', '关闭', 'dialogclose');
  function details(id, keep = false) {
    const g = byId.get(id);
    if (!g) return;
    if (!keep) S.dlgStore = Math.max(0, g.rows.indexOf(diskRow(g)));
    S.detail = id;
    const r = g.rows[S.dlgStore] || g.rows[0];
    const isnative = !!native;
    const actiontxt = r.installed ? '启动游戏' : r.id[0] === 's' ? '在 Steam 库中打开' : '打开 Epic 游戏库';
    const nativeAct = r.installed ? 'launch' : 'library';
    const src = g.hero || g.cover;
    const alt = appName(g);
    const p = r.id[0];
    const versions = g.rows
      .map(
        (v, i) =>
          `<button class="version ${r === v ? 'sel' : ''}" ${dataBtn('version', i)} title="${esc(v.title)}" aria-pressed="${r === v}">${platIcon(v.id[0], 17)}${platName(v.id[0])}${g.rows.filter((u) => u.id[0] === v.id[0]).length > 1 ? ' · ' + (i + 1) : ''}<span>${v.installed ? '已安装' : v.last && !v.seconds ? '曾启动' : played(v.seconds)}</span></button>`,
      )
      .join('');
    const available = !g.open && !!(g.m || g.x);
    const timeEntry = `<div class="measures ${available ? '' : 'free'}">${
      available
        ? metric('主线', g.m ? span(g.m) : '—', sample(g.mc), 'highlight') +
          metric('主线 + 支线', g.x ? span(g.x) : '—', sample(g.xc))
        : metric(
            '常规时长',
            g.open ? '无固定主线' : '暂无可靠统计',
            g.open ? '按局或长期游玩' : '可先试一小段',
            'highlight',
          )
    }${diskMetric(r)}</div>`;
    let titleTime = g.open
      ? '这种玩法按单次安排时间更合适。'
      : available
        ? '参考时长取自导入的离线数据，个人进度会有差异。'
        : '还没有匹配的主线时长。可在偏好与数据中导入参考表。';
    const filters = hidden(g)
      ? `<div class="reason filterreason">${icon('skip', 17)}<span>已过滤 · ${esc(has('hide', g.id) ? '手动隐藏' : g.filter)}</span><button ${dataBtn('restore', id)}>恢复显示</button></div>`
      : '';
    const chips = uniq([...g.tags.slice(0, 5), ...(r.features || [])]).slice(0, 10);
    let platformDetails = uniq([
      r.seconds ? '已玩 ' + played(r.seconds) : r.last ? '有启动记录，时长未知' : '暂无游玩记录',
      r.recent ? '近两周 ' + played(r.recent) : '',
      r.added ? dt(r.added) + ' 入库' : '',
      r.last ? '上次游玩 ' + dt(r.last) : '',
      r.installed ? '已安装' : '未安装',
      r.star ? '平台收藏' : '',
    ]);
    showDialog(
      'detail',
      `
  ${closeBtn()}
  <div class="detailtop">
    ${src ? `<img src="${scene(g)}" class="detailart ${g.hero ? '' : 'blurred'}" alt="">` : ''}<div class="darken"></div>
    <div class="detail-title"><div class="eyebrow">${g.platforms.map((k) => platIcon(k, 17)).join('')} ${g.platforms.map(platName).join(' + ')}${g.year ? `<i></i>${g.year}` : ''}</div>
     <h1 id="dialogtitle" class="${g.name.length > 18 ? 'smaller' : ''}">${esc(g.name)}</h1>
     ${alt.toLowerCase() !== g.name.toLowerCase() ? `<p>${esc(alt)}</p>` : ''}
     <div class="minirow">${g.score ? `<span class="rating" title="${g.localScore ? 'Steam 客户端评价缓存' : '导入的 Steam 历史统计'}">${icon('steam', 15)}${g.score}% 好评</span><i></i>` : ''}${esc(g.dev || g.tags.slice(0, 2).join(' · '))}</div></div>
  </div>
  <div class="detailbody">
   ${filters}
   <div class="playrow"><button class="primary launchbtn" ${dataBtn('open', r.id)} data-target="${isnative ? nativeAct : 'store'}">${icon(r.installed && isnative ? 'play' : 'launch', 16)}${isnative ? actiontxt : '查看商店页'}</button>
    ${wishBtn(g)}
    <button class="lite ${done(g) ? 'kept' : ''}" ${dataBtn('done', id)} aria-pressed="${done(g)}">${icon('tick', 17)}${done(g) ? '已通关' : '标为通关'}</button>
    <button class="lite softskip" ${dataBtn('skip', id)}>${icon('skip', 16)}${skipped(g) ? '恢复推荐' : '不再推荐'}</button>
   </div>
   <div class="tagrow">${chips.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
   ${timeEntry}
   <div class="fineprint"><span>${esc(titleTime)}${g.edition && available && g.orig ? ' 参考版本为 ' + esc(g.orig) + '。' : ''}</span>${g.hid && available ? `<button ${dataBtn('open', r.id)} data-target="time">时长来源 ${icon('launch', 13)}</button>` : ''}</div>
   <section id="game-media" aria-label="实机画面"></section>
   <div class="guidance"><b>${icon('spark', 16)}${g.open ? '建议留出' : '建议先玩'} ${nextTry(g)}</b>
    <p>${esc(describe(g))}</p>${!hidden(g) ? `<span>${esc(reason(g))}</span>` : ''}
   </div>
   <div class="platforminfo"><div class="versions">${versions}</div>
    <div class="source-line"><span>${esc(r.title)}</span>${btnIcon('copy', r.id, 'copy', '复制平台原名')}</div>
    <p>${esc(platformDetails.join('　·　'))}</p>
    <div class="links">
    ${native && !r.installed && !r.incompatible && !g.caution ? `<button ${dataBtn('open', r.id)} data-target="install">前往 ${p === 's' ? 'Steam' : 'Epic'} 安装 ${icon('download', 14)}</button>` : ''}
    <button ${dataBtn('open', r.id)} data-target="store">${p === 's' ? 'Steam 商店' : '在 Epic 商店搜索'} ${icon('launch', 13)}</button>
    ${g.vs ? `<span>${g.localScore ? '评分取自 Steam 客户端' : 'Steam 历史样本 ' + fmt(g.vs) + ' 条'}</span>` : ''}
    ${r.incompatible ? '<span>启动器标记兼容性待确认</span>' : ''}</div>
   </div>
   <div class="notes"><label for="note">我的笔记</label><small>自动保存在本机</small><textarea maxlength="500" rows="2" id="note" data-note="${esc(id)}" placeholder="记下进度、下次要做的事…">${esc(P.notes[id] || '')}</textarea></div>
   <div class="detailsbottom"><button class="textbtn" ${dataBtn(hidden(g) ? 'restore' : 'hide', id)}>${icon(hidden(g) ? 'reset' : 'skip', 14)}${hidden(g) ? '恢复显示' : '从海报墙隐藏'}</button>
    ${S.page === 'pick' ? '<button class="textbtn" data-act="random">换一款 ' + icon('shuffle', 15) + '</button>' : ''}
   </div>
  </div>`,
      keep,
    );
    gallery.mount(r, g.name, P.onlineMedia);
  }

  function switchrow(k, title, desc) {
    return `<button class="switchrow" ${dataBtn('pref', k)} role="switch" aria-checked="${P[k]}"><div><b>${title}</b><small>${desc}</small></div><i class="toggle ${P[k] ? 'yes' : ''}"></i></button>`;
  }
  function settings(keep = false) {
    const s = all.filter((g) => g.isSteam),
      e = all.filter((g) => g.isEpic),
      v = visible();
    const f = D.rows.filter((r) => r.filter),
      u = f.filter((r) => r.filter.includes('小游戏')).length;
    const source = (p, rows, ts, notice) =>
      `<div class="sourcecard">${platIcon(p, 22)} <div><p>${platName(p)} <b>${rows.length} 款</b></p><small>${esc(notice || '缓存时间 ' + dt(ts, true))}</small></div></div>`;
    const prefs = `
  ${!D.timeEntries ? '<button data-act="reference" class="getdata"><span>想查看主线通关时间？</span><b>导入时长参考 ›</b></button>' : ''}
  <h3>推荐偏好</h3>
  <p>可以多选，留空时根据游玩记录推荐。</p>
  <div class="pills prefpills">${prefsGenres.map((g) => radio('favtag', g, g, P.extra.includes(g))).join('')}</div>
  ${P.useHistory && trend.length ? `<div class="suggestion">${icon('spark', 15)} 游玩偏好参考　${esc(trend.slice(0, 4).join(' · '))}</div>` : ''}
  ${switchrow('useHistory', '参考我的游玩记录', '综合游玩时长、平台收藏与清单。单款游戏的影响设有上限。')}
  ${switchrow('prioritize', '优先发掘 Epic 库存', '同等条件下优先推荐 Epic 里还没玩过的作品。')}
  ${switchrow('small', '过滤 Steam 小游戏', `${u} 款来自「小游戏」分类，另有 ${f.length - u} 款按历史价格与评价筛选。只影响游匣。`)}
  ${P.small && u ? switchrow('collection', '同时隐藏我的「小游戏」分类', '关闭后，保留该分类中的作品，仅应用额外的低价和口碑规则。') : ''}
  <div class="prefbuttons"><button class="textbtn" data-act="blocked">查看已过滤的 ${all.filter(hidden).length} 款 ${icon('right', 14)}</button><button class="textbtn" data-act="resetPref">恢复推荐默认值</button></div>
  ${native ? switchrow('onlineMedia', '在线实况与高清截图', '默认关闭。打开详情时，用当前游戏名称或商品编号向 Steam 和 YouTube 查找画面与容量。点击视频才会播放。') : ''}
  ${native ? switchrow('toTray', '关闭窗口时留在托盘', '托盘运行时会继续读取本机缓存。右键托盘图标可彻底退出。') : ''}
  <div class="prefbuttons">${native ? `<button class="lite" data-act="background">${icon('tray', 16)}现在收进托盘</button><button class="lite" data-act="quit">退出游匣</button>` : ''}</div>
 `;
    const sources = `<div class="stats"><div><b>${v.length}</b><small>海报墙</small></div><div><b>${v.filter(noPlay).length}</b><small>暂无记录</small></div><div><b>${v.filter((g) => g.installed).length}</b><small>已安装</small></div><div><b>${v.filter((g) => g.m).length}</b><small>有主线时长</small></div></div>
 <div class="sources">${source('e', e, D.epicStamp, D.epicNotice || (D.noEpicTimes ? '暂时无法更新游玩时长' : ''))}${source('s', s, D.steamStamp, D.steamNotice || (D.noSteamTimes ? '暂时无法更新游玩时长' : ''))}</div>
 <p class="stamp">上次读取 ${dt(D.scanned, true)} · 共 ${D.rows.length} 条游戏记录，合并同版重复条目后为 ${all.length} 款。</p>
 <div class="prefbuttons"><button class="lite" data-act="sync">${icon('refresh', 16)}重新读取</button><button class="lite" data-act="export">${icon('download', 16)}导出当前列表</button><button class="lite" data-act="wallpaper">${icon('landscape', 16)}导出海报墙</button></div>
 <h3>离线参考数据</h3>
 <p>已导入 ${fmt(D.timeEntries || 0)} 条时长和 ${fmt(D.priceEntries || 0)} 条 Steam 统计。首次使用可下载时长表，或从本机选择 CSV 或 ZIP 文件。</p>
 <div class="prefbuttons importbuttons"><button class="lite" data-act="importTimes" ${importBusy ? 'disabled' : ''}>${icon('download', 16)}从 GitHub 获取时长</button><button class="lite" data-act="importFile" ${importBusy ? 'disabled' : ''}>导入本地文件</button></div>
 <p class="importstatus" role="status">${importBusy ? '正在处理参考数据，请稍候…' : '下载需确认，全表约 37 MB。只在本机匹配游戏，不会上传库存。'}</p>
 <h3>本地读取范围</h3>
 <p>Epic 使用本机已拥有清单、目录、游玩和安装记录。Steam 结合软件包、游戏资料、安装清单和当前用户的游玩记录识别，排除工具、附加内容、测试版及限时免费周末。共享、退款和更换账号后可能有出入。</p>
 <p>打开或驻留托盘时，每 45 秒检查一次本地缓存的变化。可在平台退出时读取已有快照。网页新领取、异机游玩或授权变化，需要相应客户端先同步到本机。没有游玩记录时，仍可能在其他设备上玩过。</p>
 <p>两平台重复的同版游戏按一张海报展示，分别保留平台时长。其他版本可能独立展示。已过滤的项目可逐个恢复。</p>
 <h3>数据和估算</h3>
 <p>通关数据来自可选的 HowLongToBeat 离线表或你导入的时长表。按游戏名精确匹配，重名、地区译名和不同版本可能无法识别。建议时长是按玩法估算的单次体验时间。</p>
 <p>Steam 口碑优先取自客户端。导入统计表后，还可按历史价格、评价量和低于 70% 的好评率过滤低价小体量游戏，另含少量免费或未标价的冷门游戏。可单独恢复，不修改 Steam。</p>
 <p>游戏大小优先取自本机清单或安装目录。「≈」为估算，「预留」为商店或同作 PC 版本的空间要求。安装语言、更新和附加内容会影响实际占用。1 GB 按 1024 MB 显示。</p>
 <p>开启在线媒体后，查看详情时会按当前游戏的名称或商品编号请求 Steam、YouTube 和相应图片服务。只在点击实况时加载播放器。媒体按标题自动匹配，可能遇到同名作品、剧透或片源下架。视频清晰度由播放器和网络决定。</p>
 <p>游匣无需登录。清单、笔记、封面和媒体索引保存在本机。平台、商店和时长来源链接由你点击后打开。</p>`;
    showDialog(
      'settings',
      `<div class="settingstop"><h2 id="dialogtitle">偏好与数据</h2>${closeBtn()}</div><div class="settingstabs">${radio('category', 'prefs', '我的偏好', S.category === 'prefs') + radio('category', 'data', '库存与来源', S.category === 'data')}</div><div class="settingsbody">${S.category === 'prefs' ? prefs : sources}</div>`,
      keep,
    );
  }
  function exportRows() {
    let rows = view.map((g) => [
      g.name,
      g.title,
      g.platforms.map(platName).join(' + '),
      g.tags.slice(0, 5).join(' / '),
      g.sec ? Math.round((g.sec / 60) * 10) / 10 : '',
      g.m || '',
      g.x || '',
      ...diskFields(g),
      g.tryFor,
      g.installed ? '已安装' : '未安装',
      [want(g) && '想玩', done(g) && '已通关', skipped(g) && '不再推荐', hidden(g) && '已过滤']
        .filter(Boolean)
        .join(' / '),
      P.notes[g.id] || '',
    ]);
    if (!rows.length) {
      toast('当前列表为空');
      return;
    }
    if (native) {
      send('export', { rows });
      return;
    }
    const q = (v) =>
      '"' +
      String(v)
        .replace(/^\s*([=+@-])/, "'$1")
        .replaceAll('"', '""') +
      '"';
    let blob = new Blob(
      [
        '\ufeff游戏名,原名,平台,游戏类型,个人游玩分钟,主线参考分钟,主线加支线分钟,游戏大小（MB）,容量依据,建议单次分钟,安装状态,清单,备注\r\n' +
          rows.map((a) => a.map(q).join(',')).join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8;' },
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '游匣-游戏清单.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  let wall = null;
  function disposeWall() {
    const w = wall;
    if (!w) return;
    wall = null;
    for (const frame of w.frames) {
      if (frame?.tile) frame.tile.width = frame.tile.height = 1;
    }
    w.frames = [];
    w.ready = false;
  }
  function planWall(n) {
    if (n <= 12) return { cols: n <= 4 ? n : Math.ceil(n / 2), rows: n <= 4 ? 1 : 2, slots: 0, small: true };
    let best = Infinity,
      cols = 1,
      rows = 1;
    for (let k = 1; k <= Math.min(n + 2, Math.ceil(Math.sqrt(n) * 2.8) + 4); k++) {
      let r = Math.ceil((n + 2) / k),
        ratio = (16 * r) / (9 * k),
        blanks = k * r - n;
      const cost =
        Math.abs(Math.log(ratio / 0.748)) * 1.8 +
        (blanks - 2) / Math.max(n, 5) +
        (Math.max(0, blanks - k * 0.36) * 0.65) / k +
        Math.max(0, blanks - k) * 0.28;
      if (cost < best) {
        best = cost;
        cols = k;
        rows = r;
      }
    }
    return { cols, rows, slots: cols * rows - n };
  }
  function colorStudy(px) {
    let x = 0,
      y = 0,
      bright = 0,
      weight = 0;
    for (let i = 0; i < px.length; i += 4) {
      let r = px[i],
        g = px[i + 1],
        b = px[i + 2],
        hi = Math.max(r, g, b),
        lo = Math.min(r, g, b),
        d = hi - lo;
      bright += 0.24 * r + 0.63 * g + 0.13 * b;
      if (d < 9) continue;
      let angle = ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * Math.PI) / 3;
      let c = d * Math.sqrt(d) * Math.min(1, hi / 110);
      x += Math.cos(angle) * c;
      y += Math.sin(angle) * c;
      weight += c;
    }
    const count = px.length / 4,
      chroma = Math.hypot(x, y) / count;
    let hue = ((Math.atan2(y, x) * 180) / Math.PI + 373) % 360;
    if (chroma < 62 || !weight) hue = 370 + Math.max(0, 62 - chroma) * 0.22;
    return { hue, luma: bright / count, sat: chroma };
  }
  function orderedFrames(w) {
    if (w.order !== 'palette') return w.frames;
    let values = w.frames.slice().sort((a, b) => a.hue - b.hue),
      v = Array(values.length);
    if (w.small) return values;
    for (let col = 0; col < w.cols; col++) {
      const size = col < w.cols - w.slots ? w.rows : w.rows - 1;
      const set = values.splice(0, size).sort((a, b) => b.luma - a.luma);
      for (let y = 0; y < set.length; y++) v[y * w.cols + col] = set[y];
    }
    return v;
  }
  function smallCollection(ctx, w, frames, W, H) {
    const family = '"Microsoft YaHei UI","Segoe UI",sans-serif';
    function textAt(x, y, t, s, color = '#f6f5f7', bold = 600, align = 'left', span = W * 0.85) {
      ctx.fillStyle = color;
      ctx.font = bold + ' ' + Math.max(7, Math.round(s * H)) + 'px ' + family;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      if (ctx.measureText(t).width > span * 1.35) {
        let original = t;
        while (t.length > 1 && ctx.measureText(t + '…').width > span * 1.35) t = t.slice(0, -1);
        if (t !== original) t += '…';
      }
      ctx.fillText(t, W * x, H * y, span);
    }
    function tile(index, x, y, h) {
      const t = frames[index].tile,
        ww = (h * H * t.width) / t.height;
      ctx.save();
      ctx.fillStyle = '#17191e';
      ctx.shadowColor = '#000a';
      ctx.shadowBlur = H * 0.025;
      ctx.shadowOffsetY = H * 0.012;
      ctx.beginPath();
      ctx.roundRect(W * x - ww / 2, H * y, ww, H * h, H * 0.012);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.clip();
      ctx.drawImage(t, W * x - ww / 2, H * y, ww, H * h);
      ctx.lineWidth = H * 0.002;
      ctx.strokeStyle = '#ffffff33';
      ctx.stroke();
      ctx.restore();
    }
    const n = frames.length,
      light = '#a9abb7',
      accent = '#ff825f',
      g = frames[0].game;
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.filter = 'blur(' + Math.min(105, H * 0.05) + 'px) saturate(115%)';
    ctx.drawImage(frames[0].tile, -W * 0.08, -H * 0.62, W * 1.16, H * 2.12);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, W, H);
    shade.addColorStop(0, '#10131bdc');
    shade.addColorStop(0.66, '#12141b62');
    shade.addColorStop(1, '#0e0f15d2');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
    if (n === 1) {
      textAt(0.084, 0.263, w.brand, 0.033, accent, 700);
      textAt(0.08, 0.408, g.name, g.name.length > 10 ? 0.062 : 0.095, '#fff', 750, 'left', W * 0.475);
      if (g.name !== appName(g)) textAt(0.084, 0.517, appName(g), 0.035, light, 500, 'left', W * 0.45);
      textAt(0.084, 0.639, g.tags.slice(0, 3).join('   /   '), 0.034, '#e6e4eb', 550, 'left', W * 0.45);
      textAt(
        0.084,
        0.733,
        timePhrase(g) + '   ·   ' + diskFor(diskRow(g)).label + '   ·   建议先玩 ' + nextTry(g),
        0.031,
        '#ffc1ab',
        550,
        'left',
        W * 0.45,
      );
      tile(0, 0.758, 0.088, 0.824);
      return;
    }
    const rows = w.rows,
      cols = w.cols,
      margin = 0.06;
    textAt(0.058, 0.081, '我的游戏库', 0.042, '#fff', 700);
    textAt(0.94, 0.081, w.brand + '     /     ' + n + ' 款游戏', 0.026, accent, 650, 'right');
    const gap = rows === 1 ? 0.018 : 0.014;
    const h = Math.min(
      rows === 1 ? 0.683 : 0.328,
      (((1 - margin * 2 - gap * (cols - 1)) / cols) * (16 / 9)) / 0.71,
    );
    const step = (h * 0.71 * 9) / 16 + gap;
    for (let r = 0; r < rows; r++) {
      const count = Math.min(cols, n - r * cols);
      const y = (rows === 1 ? 0.506 : 0.318 + r * 0.417) - h / 2;
      for (let c = 0; c < count; c++) {
        const i = r * cols + c,
          x = 0.5 + (c - (count - 1) / 2) * step,
          t = frames[i].game;
        tile(i, x, y, h);
        const box = (step - gap) * W;
        textAt(
          x,
          y + h + (rows === 1 ? 0.043 : 0.027),
          t.name,
          rows === 1 ? 0.029 : 0.021,
          '#f7f8fc',
          650,
          'center',
          box,
        );
        textAt(
          x,
          y + h + (rows === 1 ? 0.092 : 0.057),
          timePhrase(t) + '   ·   ' + diskFor(diskRow(t)).label,
          rows === 1 ? 0.021 : 0.016,
          light,
          450,
          'center',
          box,
        );
      }
    }
  }
  function paintWall(w, canvas, width) {
    const height = (width * 9) / 16;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#101114';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const dx = width / w.cols,
      dy = height / w.rows,
      gap = Math.max(1, Math.round(Math.min(width / 880, dx * 0.023)));
    const frames = orderedFrames(w);
    if (w.small) {
      smallCollection(ctx, w, frames, width, height);
      return;
    }
    frames.forEach((frame, i) => {
      const c = i % w.cols,
        r = Math.floor(i / w.cols);
      const x = Math.round(c * dx + gap / 2),
        y = Math.round(r * dy + gap / 2);
      ctx.drawImage(
        frame.tile,
        x,
        y,
        Math.round((c + 1) * dx - gap / 2) - x,
        Math.round((r + 1) * dy - gap / 2) - y,
      );
    });
    const slotW = w.slots * dx,
      cx = width - slotW * 0.5,
      cy = height - dy * 0.5;
    const fs = Math.round(Math.min(slotW / 6.5, dy * 0.26, width / 28));
    ctx.fillStyle = '#ff805d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(fs * 0.5) + 'px "Segoe UI", "Microsoft YaHei UI", sans-serif';
    ctx.fillText(w.brand, cx, cy - fs * 0.68, slotW * 0.93);
    ctx.fillStyle = '#f7f7f8';
    ctx.font = 'bold ' + fs + 'px "Microsoft YaHei UI",sans-serif';
    ctx.fillText(fmt(w.games.length) + ' 款游戏', cx, cy + fs * 0.37, slotW * 0.9);
  }
  function refreshWallpaper() {
    const w = wall;
    if (!w || !w.ready) return;
    paintWall(w, $('#wallpaper'), 1536);
    $('#wpstatus').textContent = w.missing
      ? '有 ' + w.missing + ' 款使用文字封面'
      : '已排好 ' + w.frames.length + ' 张海报';
    $('#wpSave').disabled = false;
  }
  async function createWallpaper() {
    if (!view.length) {
      toast('请先选择要保存的游戏');
      return;
    }
    disposeWall();
    const gs = view.slice(),
      stores = uniq(gs.flatMap((g) => g.platforms));
    const w = (wall = {
      games: gs,
      frames: [],
      ready: false,
      missing: 0,
      quality: 8,
      order: 'palette',
      brand: stores.length === 2 ? 'EPIC   +   STEAM' : stores[0] === 'e' ? 'EPIC  GAMES' : 'STEAM',
      ...planWall(gs.length),
    });
    showDialog(
      'wallpaper',
      `<div class="settingstop"><h2 id="dialogtitle">导出海报墙</h2>${closeBtn()}</div>
  <div class="wplead">当前列表 · ${gs.length} 款游戏 <span id="wpstatus" role="status">正在读取本机封面…</span></div>
  <div class="wppreview"><canvas id="wallpaper" aria-label="海报墙预览"></canvas><div id="wpProgress"><div class="wpbar"><i></i></div><span>正在排列海报</span></div></div>
  <div class="wpcontrols">
    <div class="pills">${radio('wporder', 'palette', '按色彩', true)}${radio('wporder', 'list', '当前排序', false)}</div>
    <div class="pills">${radio('wpquality', 4, '4K', false)}${radio('wpquality', 8, '8K', true)}</div>
    <button class="primary" data-act="wpsave" id="wpSave" disabled>${icon('download', 17)}保存 JPG</button>
  </div><p class="wpnote">仅生成图片，不会更改桌面壁纸。可先用平台、类型或清单筛出要展示的游戏。</p>`,
    );
    let k = 0,
      done = 0;
    const worker = async () => {
      const probe = document.createElement('canvas');
      probe.width = probe.height = 16;
      const lens = probe.getContext('2d', { willReadFrequently: true });
      while (k < gs.length && wall === w) {
        let i = k++,
          g = gs[i],
          img = new Image();
        img.decoding = 'async';
        let ok = false;
        if (g.cover) {
          img.src = localArt(g.cover);
          try {
            await img.decode();
            ok = img.naturalWidth > 0;
          } catch {}
        }
        if (wall !== w) return;
        const tile = document.createElement('canvas');
        const ratio = w.small ? 0.71 : (16 * w.rows) / (9 * w.cols);
        tile.width = Math.ceil(Math.min(1100, 7680 / w.cols));
        tile.height = Math.ceil(tile.width / ratio);
        const ctx = tile.getContext('2d', { alpha: false });
        ctx.fillStyle = '#27252d';
        ctx.fillRect(0, 0, tile.width, tile.height);
        if (ok) {
          const sw = img.naturalWidth,
            sh = img.naturalHeight,
            scale = Math.max(tile.width / sw, tile.height / sh),
            dw = sw * scale,
            dh = sh * scale;
          const y = 0.44;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, (tile.width - dw) / 2, (tile.height - dh) * y, dw, dh);
        } else {
          ctx.fillStyle = '#f2e3da';
          ctx.textAlign = 'center';
          ctx.font = '600 ' + Math.round(tile.width / 8) + 'px "Microsoft YaHei UI",sans-serif';
          ctx.fillText(g.name, tile.width * 0.5, tile.height * 0.5, tile.width * 0.88);
          w.missing++;
        }
        lens.drawImage(tile, 0, 0, 16, 16);
        w.frames[i] = { tile, game: g, ...colorStudy(lens.getImageData(0, 0, 16, 16).data) };
        img.removeAttribute('src');
        img = null;
        done++;
        if (done % 8 === 0 || done === gs.length) {
          $('#wpstatus').textContent = done + ' / ' + gs.length;
          $('.wpbar i').style.width = (100 * done) / gs.length + '%';
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(4, gs.length) }, worker));
      if (wall !== w) return;
      $('#wpProgress').hidden = true;
      w.ready = true;
      refreshWallpaper();
    } catch (e) {
      if (wall === w) {
        disposeWall();
        closeDialog();
        toast('未能生成图片。可以缩小列表后再试。');
      }
    }
  }
  function setWallOption(el, k, v) {
    if (!wall) return;
    wall[k] = v;
    for (const b of el.parentNode.querySelectorAll('button')) {
      b.classList.toggle('yes', b === el);
      b.setAttribute('aria-pressed', b === el);
    }
    if (k === 'order') refreshWallpaper();
  }
  async function saveWallpaper() {
    const w = wall;
    if (!w?.ready || w.busy) return;
    w.busy = true;
    const canvas = document.createElement('canvas');
    const save = $('#wpSave');
    save.disabled = true;
    $('#wpstatus').textContent = '正在生成 ' + w.quality + 'K 图片…';
    try {
      paintWall(w, canvas, w.quality === 8 ? 7680 : 3840);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93));
      canvas.width = canvas.height = 1;
      if (!blob || wall !== w) return;
      if (native) {
        const data = await new Promise((resolve, reject) => {
          let f = new FileReader();
          f.onload = () => resolve(f.result.split(',')[1]);
          f.onerror = reject;
          f.readAsDataURL(blob);
        });
        if (wall !== w) return;
        send('poster', { data, count: w.games.length, size: w.quality });
      } else {
        let a = document.createElement('a');
        a.download = '游戏海报墙-' + w.quality + 'K.jpg';
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }
      $('#wpstatus').textContent = w.quality + 'K  ·  ' + (blob.size / 1048576).toFixed(1) + ' MB';
    } catch {
      if (wall === w) toast('导出图片失败，请试试 4K。');
    } finally {
      canvas.width = canvas.height = 1;
      w.busy = false;
      save.disabled = false;
    }
  }
  function moreRows() {
    if (S.limit >= view.length || dlg.open) return;
    S.limit += 48;
    drawGrid(true);
  }
  function nav(pg, sub = 'wish') {
    closeDialog();
    defaultFilters();
    S.page = pg;
    S.sub = sub;
    S.hero = 0;
    render();
    scrollTo(0, 0);
  }
  function setPick() {
    S.shuffle = 0;
    S.seen = [];
    render();
  }
  function applyPref() {
    S.hero = 0;
    persist();
    computeRanks();
    render(true);
    if (S.dialog === 'settings') settings(true);
  }
  function mark(act, id) {
    let toggling = { want: 'wish', done: 'done', skip: 'skip', hide: 'hide', restore: 'restore' }[act],
      on = !has(toggling, id);
    if (act === 'restore') {
      setIn('hide', id, false);
      setIn('restore', id, true);
    } else {
      setIn(toggling, id, on);
      if (on && act === 'want') {
        setIn('skip', id, false);
        setIn('hide', id, false);
        if (byId.get(id)?.filter) setIn('restore', id, true);
      }
      if (on && act === 'done') setIn('wish', id, false);
      if (on && act === 'hide') setIn('restore', id, false);
    }
    persist();
    computeRanks();
    let msg = {
      want: on ? '已加入想玩清单' : '已移出想玩清单',
      done: on ? '已标为通关' : '已取消通关标记',
      skip: on ? '将不再推荐这款游戏' : '已恢复推荐',
      hide: '已从海报墙隐藏，可在「我的清单」恢复',
      restore: '已恢复显示',
    }[act];
    if (S.dialog === 'detail') commitNote();
    const keepY = scrollY;
    if (act === 'want' && S.page === 'wall' && !hidden(byId.get(id))) {
      updateHead();
      $$('[data-act="want"]')
        .filter((e) => e.dataset.value === id)
        .forEach((e) => {
          e.setAttribute('aria-pressed', on);
          e.classList.toggle('kept', on);
          e.title = on ? '移出想玩清单' : '加入想玩清单';
          e.setAttribute('aria-label', e.title);
          e.innerHTML =
            icon(on ? 'saved' : 'bookmark', 17) +
            (e.classList.contains('savebtn') ? (on ? '已想玩' : '想玩') : '');
        });
    } else {
      render(true);
      scrollTo(0, keepY);
    }
    if (S.dialog === 'detail') {
      if (act === 'hide' || act === 'restore') closeDialog();
      else details(id, true);
    }
    toast(msg);
  }
  function clearAndRender() {
    render();
    scrollTo(0, 0);
  }
  function pickOne() {
    let options = view.filter((g) => g.canPick && (!dlg.open || g.id !== S.detail));
    if (!options.length) {
      toast('没有其他候选，试试换一批');
      return;
    }
    const g = options[Math.floor(Math.random() * options.length)];
    details(g.id);
  }
  function hit(b) {
    if (!b) return;
    const a = b.dataset.act,
      v = b.dataset.value;
    let scope = b.dataset.scope;
    if (a !== 'pop') hidePop();
    switch (a) {
      case 'home':
        nav('wall');
        break;
      case 'nav':
        nav(v);
        break;
      case 'top':
        scrollTo({ top: 0, behavior: 'smooth' });
        break;
      case 'more':
        moreRows();
        break;
      case 'slide':
        S.hero = (S.hero + Number(v) + heroSet.length) % heroSet.length;
        drawHero();
        break;
      case 'hero':
        S.hero = +v;
        drawHero();
        break;
      case 'want':
      case 'done':
      case 'skip':
      case 'hide':
      case 'restore':
        mark(a, v);
        break;
      case 'detail':
        details(v);
        break;
      case 'version':
        S.dlgStore = +v;
        details(S.detail, true);
        break;
      case 'pop':
        popup(v, b);
        break;
      case 'choose':
        S[scope] = v;
        if (scope === 'status' && v !== 'all') S.fresh = false;
        clearAndRender();
        break;
      case 'toggle':
        S[v] = !S[v];
        clearAndRender();
        break;
      case 'platform':
        S.plat = v;
        if (v === 's' && S.sort === 'acquired') S.sort = 'top';
        clearAndRender();
        break;
      case 'fresh':
        S.fresh = !S.fresh;
        if (S.fresh && ['started', 'resume'].includes(S.status)) S.status = 'all';
        clearAndRender();
        break;
      case 'compact':
        P.compact = !P.compact;
        persist();
        render(true);
        break;
      case 'clearSearch':
        S.query = '';
        clearAndRender();
        $('#search').focus();
        break;
      case 'reset':
        defaultFilters();
        clearAndRender();
        break;
      case 'sub':
        nav('list', v);
        break;
      case 'findHidden': {
        let term = S.query;
        nav('list', 'blocked');
        S.query = term;
        clearAndRender();
        break;
      }
      case 'blocked':
        nav('list', 'blocked');
        break;
      case 'minutes':
        S.minutes = +v;
        setPick();
        break;
      case 'mood':
      case 'quickPlat':
        S[a] = v;
        setPick();
        break;
      case 'local':
        S.onlyLocal = !S.onlyLocal;
        setPick();
        break;
      case 'finish':
        S.finish = !S.finish;
        setPick();
        break;
      case 'resetPick':
        Object.assign(S, { minutes: 45, mood: 'all', quickPlat: 'a', onlyLocal: false, finish: false });
        setPick();
        break;
      case 'another':
        S.seen = uniq([...S.seen, ...view.map((g) => g.id)]).slice(-80);
        S.shuffle++;
        render();
        break;
      case 'random':
        pickOne();
        break;
      case 'close':
        closeDialog();
        break;
      case 'settings':
        S.category = 'prefs';
        settings();
        break;
      case 'category':
        S.category = v;
        settings();
        break;
      case 'pref':
        P[v] = !P[v];
        applyPref();
        break;
      case 'favtag':
        setIn('extra', v, !has('extra', v));
        applyPref();
        break;
      case 'resetPref':
        Object.assign(P, { extra: [], prioritize: true, useHistory: true, small: true, collection: true });
        applyPref();
        toast('推荐偏好已重置');
        break;
      case 'importTimes':
      case 'importFile':
        if (!importBusy) send(a);
        break;
      case 'reference':
        S.category = 'data';
        settings();
        break;
      case 'sync':
        closeDialog();
        if (native) {
          $('#sync').classList.add('busy');
          send('refresh');
        } else location.reload();
        break;
      case 'background':
        closeDialog();
        send('background');
        break;
      case 'quit':
        send('close');
        break;
      case 'export':
        exportRows();
        break;
      case 'wallpaper':
        createWallpaper();
        break;
      case 'wporder':
        setWallOption(b, 'order', v);
        break;
      case 'wpquality':
        setWallOption(b, 'quality', +v);
        break;
      case 'wpsave':
        saveWallpaper();
        break;
      case 'copy':
        if (native) send('open', { id: v, target: 'copy' });
        else
          navigator.clipboard
            ?.writeText(byId.get(S.detail)?.rows[S.dlgStore]?.title || '')
            .then(() => toast('已复制游戏原名'))
            .catch(() => toast('请选中游戏原名复制'));
        break;
      case 'open': {
        let target = b.dataset.target;
        if (native) send('open', { id: v, target });
        else {
          const g = byId.get(S.detail);
          let url =
            target === 'time'
              ? 'https://howlongtobeat.com/game/' + Number(g.hid)
              : v[0] === 's'
                ? 'https://store.steampowered.com/app/' + Number(v.slice(1)) + '/'
                : 'https://store.epicgames.com/zh-CN/browse?q=' + encodeURIComponent(g.title);
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        break;
      }
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) {
      if (b.tagName === 'BUTTON') e.preventDefault();
      hit(b);
    } else if (!e.target.closest('#popover')) hidePop();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#popover,[data-act="pop"]')) hidePop();
  });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) {
      let r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closeDialog();
    }
  });
  dlg.addEventListener('close', () => {
    if (dlg.open) return;
    gallery.unmount();

    if (wall) disposeWall();
    if (dlg.querySelector('#toast')) document.body.append($('#toast'));
    S.dialog = '';
    document.documentElement.classList.remove('locked');
    if (S.page === 'list' && S.sub === 'notes') render(true);
  });
  dlg.addEventListener('input', (e) => {
    if (e.target.dataset.note) commitNote();
  });
  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.target.matches('textarea')) return;
    if (e.key === 'Escape' && !dlg.open) {
      if (!$('#popover').hidden) {
        hidePop();
        return;
      }
      if (S.query) {
        S.query = '';
        clearAndRender();
      }
      $('#search').blur();
      return;
    }
    if (
      !dlg.open &&
      ((e.ctrlKey && e.key.toLowerCase() === 'k') ||
        (!e.ctrlKey && e.key === '/' && !e.target.matches('input')))
    ) {
      e.preventDefault();
      $('#search').focus();
      $('#search').select();
      return;
    }
    if (e.target.matches('input')) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.game')) {
      e.preventDefault();
      hit(e.target);
    }
    if (
      !dlg.open &&
      $('#popover').hidden &&
      !$('#hero').hidden &&
      scrollY < 250 &&
      ['ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      S.hero = (S.hero + (e.key === 'ArrowLeft' ? -1 : 1) + heroSet.length) % heroSet.length;
      drawHero();
    }
  });
  let composing = false;
  const search = $('#search');
  function runSearch() {
    if (composing || !ready) return;
    if (S.page === 'pick') {
      S.page = 'wall';
      defaultFilters();
    }
    S.query = search.value;
    clearAndRender();
  }
  search.addEventListener('input', runSearch);
  search.addEventListener('compositionstart', () => (composing = true));
  search.addEventListener('compositionend', () => {
    composing = false;
    runSearch();
  });
  document.addEventListener(
    'scroll',
    () => {
      $('.totop').hidden = scrollY < 580;
      if (!$('#popover').hidden) hidePop();
      if (scrollY + innerHeight > document.documentElement.scrollHeight - 850) moreRows();
    },
    { passive: true },
  );
  window.addEventListener('resize', hidePop);
  document.addEventListener(
    'error',
    (e) => {
      if (e.target.tagName === 'IMG' && !e.target.closest('#media-stage,#game-media'))
        e.target.style.visibility = 'hidden';
    },
    true,
  );
  if (native) {
    native.addEventListener('message', (e) => receive(e.data));
    send('ready');
  } else if (window.LOCAL_GAMES) {
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem('youxia-v1') || '{}');
    } catch {}
    receive({ type: 'init', data: window.LOCAL_GAMES, prefs });
  }
})();
