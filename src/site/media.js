'use strict';
// Embedded in the library UI. No network request is made by loading this file.
window.createYouXiaMedia = function ({ esc, icon, send, native, enable, updateSize }) {
  const el = document.createElement('dialog');
  el.id = 'media-stage';
  el.setAttribute('aria-label', '全屏查看实机画面');
  document.body.append(el);
  let series = 0,
    ctx,
    show,
    silentTimer,
    listenTimer;
  const history = new Map();
  const get = (selector) => el.querySelector(selector);
  const action = (key, label, glyph, cls = '') =>
    `<button type="button" data-m="${key}" class="${cls}" title="${esc(label)}" aria-label="${esc(label)}">${icon(glyph, 19)}</button>`;
  const validVideo = (item) => /^[a-zA-Z0-9_-]{11}$/.test(item?.id) && item.seconds >= 300;
  const source = (url) => {
    try {
      const { protocol, host, pathname, search, hash, username, password } = new URL(url);
      if (protocol !== 'https:' || username || password || hash || search) return '';
      if (
        /^(?:shared(?:\.akamai|\.cloudflare)?|cdn(?:\.akamai|\.cloudflare)?)\.steamstatic\.com$/.test(host) &&
        /^\/(?:store_item_assets\/steam|steam)\/apps\/\d+\/(?:[\w-]+\/)?(?:ss_[a-f0-9]+|\d+)(?:\.\d+x\d+)?\.jpg$/i.test(
          pathname,
        )
      )
        return 'Steam';
    } catch {}
    return '';
  };
  const clock = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    return (
      (minutes >= 60
        ? Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
        : String(minutes)) +
      ':' +
      String(seconds % 60).padStart(2, '0')
    );
  };
  function variants(url, full) {
    if (source(url) !== 'Steam') return [url];
    const orig = url.replace(/(?:\.\d+x\d+)?\.jpg$/i, '.jpg');
    const hd = orig.replace(/\.jpg$/i, '.1920x1080.jpg');
    const thumb = orig.replace(/\.jpg$/i, '.600x338.jpg');
    const alt = hd.replace(
      /https:\/\/(?:cdn|shared)(?:\.akamai|\.cloudflare)?\.steamstatic\.com\/(?:store_item_assets\/)?steam\//,
      'https://shared.steamstatic.com/store_item_assets/steam/',
    );
    return [...new Set(full ? [orig, hd, alt] : [thumb, hd, orig, alt])];
  }
  function loadPicture(img, urls, good, bad) {
    let pointer = 0;
    const next = () => {
      if (!img.isConnected) return;
      img.style.visibility = '';
      if (pointer === urls.length) {
        img.onerror = null;
        img.onload = null;
        bad();
        return;
      }
      img.src = urls[pointer++];
    };
    img.onload = () => {
      if (!img.isConnected) return;
      if (good(img) === false) next();
      else {
        img.style.visibility = '';
        img.classList.add('ready');
      }
    };
    img.onerror = next;
    img.referrerPolicy = 'no-referrer';
    next();
  }
  function request(fresh) {
    if (!ctx || !ctx.online || !native) return;
    ctx.request = ++series;
    ctx.busy = true;
    renderStrip();
    send('getMedia', { id: ctx.id, request: ctx.request, fresh });
  }
  function mount(row, name, online) {
    const box = document.querySelector('#game-media');
    if (!box) return;
    const previous = ctx;
    if (previous && (previous.id !== row.id || !online)) unmount();
    const key = row.id;
    const prior = history.get(key);
    const same = ctx && ctx.id === key && ctx.online === online;
    ctx = {
      id: key,
      name,
      box,
      row,
      online,
      request: same ? ctx.request : 0,
      busy: same ? ctx.busy : false,
      shots: online ? prior?.shots || [] : [],
      films: online ? prior?.films || [] : [],
      offset: 0,
      items: [],
    };
    box.addEventListener('click', (e) => {
      if (ctx?.box !== box) return;
      const b = e.target.closest('[data-m]');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      switch (b.dataset.m) {
        case 'online':
          enable();
          break;
        case 'reload':
          request(true);
          break;
        case 'find':
          send('mediaLink', { id: ctx.id, video: 'search' });
          break;
        case 'left':
        case 'right': {
          const lane = box.querySelector('.media-lane');
          lane?.scrollBy({
            left: (b.dataset.m === 'left' ? -1 : 1) * lane.clientWidth * 0.77,
            behavior: 'smooth',
          });
          break;
        }
        case 'view':
          viewAt(+b.dataset.index, b);
          break;
      }
    });
    if (!online) {
      box.innerHTML = `<div class="media-idle"><span>${icon('landscape', 22)}</span><div><b>实况与截图</b><p>启用后，查看详情会按游戏名或商品编号向 Steam 和 YouTube 请求公开资料。</p></div><button data-m="online" class="lite">启用在线媒体</button></div>`;
      return;
    }
    if (same || !native) renderStrip();
    else request(false);
  }
  function unmount() {
    if (el.open) close();
    if (ctx?.busy) send('cancelMedia');
    ctx = null;
  }
  function receive(msg) {
    if (msg.type === 'leaveViewer') {
      close();
      return true;
    }
    if (msg.type === 'innerFullscreen') {
      if (show) show.inner = !!msg.value;
      return true;
    }
    if (msg.type === 'shelved') {
      close();
      if (ctx?.busy) {
        ctx.busy = false;
        renderStrip();
      }
      return true;
    }
    if (msg.type !== 'media') return false;
    if (!ctx || !ctx.online || msg.id !== ctx.id || msg.request !== ctx.request) return true;
    const info = msg.media || {};
    ctx.shots = (info.shots || []).filter((v) => typeof v === 'string' && source(v)).slice(0, 16);
    ctx.films = (info.films || []).filter(validVideo).slice(0, 3);
    ctx.busy = !!msg.busy;
    history.set(ctx.id, { shots: ctx.shots, films: ctx.films });
    if (info.required > 0) updateSize(ctx.row, info);
    if (!el.open) renderStrip();
    return true;
  }
  function renderStrip() {
    const c = ctx;
    if (!c || !c.online || !c.box.isConnected) return;
    const x = c.box,
      films = c.films,
      shots = c.shots;
    const last = x.querySelector('.media-lane')?.scrollLeft || 0;
    c.items = [...(films.length ? [{ movie: films[0] }] : []), ...shots.map((url, i) => ({ url, i }))];
    const count = [films.length ? films.length + ' 段实况' : '', shots.length ? shots.length + ' 张截图' : '']
      .filter(Boolean)
      .join(' · ');
    const pending = c.busy && !films.length;
    let listing = c.items
      .map(({ movie, i, url }, n) => {
        const label = movie ? '播放实况 · ' + movie.title : '全屏查看截图 ' + (i + 1) + ' · ' + source(url);
        return `<button class="media-card ${movie ? 'film' : 'photo'}" data-index="${n}" data-m="view" aria-label="${esc(label)}" title="${esc(label)}">
        <img alt="" decoding="async" ${n > 4 ? 'loading="lazy"' : ''} />
        ${movie ? `<span class="film-mark">${icon('play', 19)}</span><b>实况</b><small>${clock(movie.seconds)}</small>` : `<span class="zoom-mark">${icon('full', 16)}</span>`}
      </button>`;
      })
      .join('');
    const waiting = `<div class="media-loading"><span></span>${shots.length ? '正在查找实况' : '加载实机画面'}</div>`;
    if (pending) listing = waiting + listing;
    const search =
      !films.length && !c.busy && native
        ? '<button data-m="find" class="media-search">在 YouTube 搜索实况 ↗</button>'
        : '';
    x.innerHTML = `<div class="media-heading"><h3>实机画面</h3>
      <span>${esc(count)}</span><div class="media-tools">
      ${!c.busy ? action('reload', '重新查找画面', 'refresh', 'media-reload') : ''}
      ${c.items.length + (pending ? 1 : 0) > 3 ? action('left', '向左浏览', 'left') + action('right', '向右浏览', 'right') : ''}</div></div>
      ${listing ? `<div class="media-lane">${listing}</div>` : ''}
      <div class="media-credit">
      ${films.length ? `<span>${icon('play', 12)} ${esc(films[0].channel || '玩家实况')} · YouTube</span>` : c.busy ? '' : `<span>暂未找到匹配的实况</span>${search}`}
      ${shots.length ? `<span>截图 · ${esc([...new Set(shots.map(source))].join(' / '))}</span>` : c.busy ? '' : '<span>暂无游戏内截图</span>'}
      </div>`;
    const lane = x.querySelector('.media-lane');
    if (!lane) return;
    lane.scrollLeft = last;
    function scrollState() {
      const left = x.querySelector('[data-m="left"]'),
        right = x.querySelector('[data-m="right"]');
      if (left) left.disabled = lane.scrollLeft < 2;
      if (right) right.disabled = lane.scrollLeft + lane.clientWidth >= lane.scrollWidth - 2;
    }
    scrollState();
    lane.addEventListener('scroll', scrollState, { passive: true });
    for (const b of lane.querySelectorAll('[data-index]')) {
      const item = c.items[+b.dataset.index],
        movie = item.movie;
      const urls = movie
        ? ['mqdefault', 'hqdefault'].map((t) => 'https://i.ytimg.com/vi/' + movie.id + '/' + t + '.jpg')
        : variants(item.url, false);
      loadPicture(
        b.querySelector('img'),
        urls,
        () => true,
        () => {
          b.classList.add('failed');
          if (!movie) b.insertAdjacentHTML('beforeend', '<small>点按加载原图</small>');
        },
      );
    }
  }
  function disposeSource() {
    clearTimeout(silentTimer);
    clearInterval(listenTimer);
    const frame = get('iframe');
    if (frame) frame.remove();
  }
  function close() {
    if (!el.open) return;
    const previous = show,
      oldId = ctx?.id;
    disposeSource();
    show = null;
    el.close();
    el.replaceChildren();
    send('viewer', { show: false });
    if (ctx?.id === oldId) {
      if (ctx.films.length !== previous?.films.length || ctx.shots.length !== previous?.totalShots)
        renderStrip();
      if (previous?.button.isConnected) previous.button.focus({ preventScroll: true });
      else ctx.box.querySelector('button[data-index]')?.focus({ preventScroll: true });
    }
  }
  function viewAt(index, button) {
    if (!ctx?.items[index] || el.open) return;
    show = {
      items: ctx.items,
      films: ctx.films,
      id: ctx.id,
      name: ctx.name,
      totalShots: ctx.shots.length,
      button,
      index,
      alt: 0,
      inner: false,
    };
    el.showModal();
    send('viewer', { show: true });
    draw();
  }
  function awaken() {
    clearTimeout(silentTimer);
    el.classList.remove('idle');
    if (show && !show.items[show.index].movie) silentTimer = setTimeout(() => el.classList.add('idle'), 2700);
  }
  function move(delta) {
    if (!show || show.items.length < 2) return;
    show.index = (show.index + delta + show.items.length) % show.items.length;
    draw();
  }
  function zoom(value, clientX, clientY) {
    if (!show) return;
    const frame = get('.full-image');
    if (!frame) return;
    const factor = Math.min(5, Math.max(1, value)),
      box = el.getBoundingClientRect();
    const x = (clientX ?? box.width / 2) - box.width / 2,
      y = (clientY ?? box.height / 2) - box.height / 2;
    const bound = (v, r) => Math.min(r, Math.max(-r, v));
    const fit = Math.min(box.width / (frame.naturalWidth || 1), box.height / (frame.naturalHeight || 1));
    const ux = Math.max(0, (frame.naturalWidth * fit * factor - box.width) / 2);
    const uy = Math.max(0, (frame.naturalHeight * fit * factor - box.height) / 2);
    show.x = bound(x + ((show.x - x) * factor) / show.scale, ux);
    show.y = bound(y + ((show.y - y) * factor) / show.scale, uy);
    show.scale = factor;
    frame.style.transform = `translate(${show.x}px,${show.y}px) scale(${factor})`;
    frame.style.cursor = factor > 1 ? 'grab' : 'zoom-in';
    const percent = get('[data-m=reset]');
    if (percent) percent.textContent = factor === 1 ? '适应屏幕' : Math.round(100 * factor) + '%';
  }
  function draw() {
    if (!show) return;
    disposeSource();
    const v = show,
      item = v.items[v.index],
      film = item.movie ? v.films[v.alt] : null;
    Object.assign(v, { scale: 1, x: 0, y: 0, drag: null, playerOK: false });
    el.className = film ? 'viewing-film' : 'viewing-image';
    const caption = film ? film.title : v.name;
    const extra = film
      ? `<span class="transport-label">${esc(film.channel || 'YouTube')} · ${clock(film.seconds)}</span>`
      : `<span class="transport-label">${esc(source(item.url))} · 截图 ${item.i + 1} / ${v.totalShots}</span>`;
    const controls = film
      ? `${v.films.length > 1 ? '<button data-m="alt" class="other-film">换一段实况</button>' : ''}<button data-m="out" class="visit">YouTube ${icon('launch', 14)}</button>`
      : `<button data-m="smaller" aria-label="缩小" title="缩小">−</button><button data-m="reset" title="恢复到适应屏幕">适应屏幕</button><button data-m="larger" aria-label="放大" title="放大">+</button>`;
    el.innerHTML = `<header class="stage-hud"><div class="stage-name"><strong title="${esc(caption)}">${esc(caption)}</strong>${extra}</div><span id="stage-status" role="status"></span>
      <div class="stage-actions">${controls}</div>${action('dismiss', '退出全屏 · Esc', 'close', 'stage-exit')}</header>
      <div class="stage-screen">${film ? '' : '<img class="full-image" draggable="false" alt="游戏截图" />'}<div class="stage-wait"><span></span>正在加载${film ? '播放器' : '原图'}</div></div>
      ${v.items.length > 1 ? `<nav class="stage-hud stage-transport" aria-label="切换画面">${action('back', '上一张 · ←', 'left')}<span>${v.index + 1} / ${v.items.length}</span>${action('forward', '下一张 · →', 'right')}</nav>` : ''}`;
    get('.stage-exit').focus({ preventScroll: true });
    awaken();
    const status = get('#stage-status');
    if (film) {
      const frame = document.createElement('iframe');
      frame.title = film.title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      const origin = 'https://www.youtube-nocookie.com';
      const link = new URL(origin + '/embed/' + film.id);
      const start = film.seconds >= 2400 ? 120 : film.seconds >= 900 ? 45 : 15;
      link.search = new URLSearchParams({
        origin: location.origin,
        enablejsapi: 1,
        autoplay: 1,
        playsinline: 1,
        rel: 0,
        start,
        hl: 'zh-CN',
      }).toString();
      const post = (payload) =>
        frame.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...payload }), origin);
      let tries = 0;
      const monitor = () => {
        if (!frame.isConnected || ++tries > 16 || v.playerOK) {
          clearInterval(listenTimer);
          return;
        }
        post({ event: 'listening' });
        for (const event of ['onStateChange', 'onError', 'onPlaybackQualityChange'])
          post({ event: 'command', func: 'addEventListener', args: [event] });
      };
      frame.addEventListener('load', () => {
        if (frame.isConnected) {
          get('.stage-wait')?.remove();
          monitor();
        }
      });
      frame.src = link.href;
      get('.stage-screen').append(frame);
      listenTimer = setInterval(monitor, 700);
      silentTimer = setTimeout(() => {
        if (frame.isConnected && !v.playerOK) {
          status.textContent = '若加载失败，可切换实况或前往 YouTube';
          get('.stage-wait')?.remove();
        }
      }, 14000);
    } else {
      const img = get('.full-image');
      loadPicture(
        img,
        variants(item.url, true),
        (pic) => {
          if (
            pic.naturalWidth < 1280 ||
            pic.naturalHeight < 600 ||
            pic.naturalHeight * pic.naturalWidth < 1280 * 720
          )
            return false;
          get('.stage-wait')?.remove();
          status.textContent = pic.naturalWidth + ' × ' + pic.naturalHeight;
          return true;
        },
        () => {
          const wait = get('.stage-wait');
          if (wait) wait.innerHTML = '高清原图暂时不可用<button data-m="retry">重试</button>';
          awaken();
        },
      );
    }
  }
  const definitions = {
    highres: '高分辨率',
    hd4320: '8K',
    hd2160: '4K',
    hd1440: '1440p',
    hd1080: '1080p',
    hd720: '720p',
    large: '480p',
    medium: '360p',
    small: '240p',
    tiny: '144p',
  };
  window.addEventListener('message', (event) => {
    if (
      !show ||
      event.origin !== 'https://www.youtube-nocookie.com' ||
      event.source !== get('iframe')?.contentWindow
    )
      return;
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    if (!msg) return;
    const status = get('#stage-status');
    if (msg.event === 'onError') {
      clearTimeout(silentTimer);
      clearInterval(listenTimer);
      get('.stage-wait')?.remove();
      status.textContent = '此实况无法内嵌，请换一段或打开原页';
      show.problem = true;
      return;
    }
    if (msg.event === 'onReady' || msg.event === 'infoDelivery' || msg.event === 'initialDelivery') {
      get('.stage-wait')?.remove();
    }
    const quality = msg.event === 'onPlaybackQualityChange' ? msg.info : msg.info?.playbackQuality;
    const playback = msg.event === 'onStateChange' ? msg.info : msg.info?.playerState;
    if (playback === 1) {
      show.playerOK = true;
      show.problem = false;
      clearTimeout(silentTimer);
      clearInterval(listenTimer);
      if (!status.dataset.actual) status.textContent = '正在播放';
    }
    if (!show.problem && Object.hasOwn(definitions, quality)) {
      status.dataset.actual = quality;
      status.textContent = definitions[quality];
    }
  });
  el.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  el.addEventListener('click', (e) => {
    if (!show) return;
    e.stopPropagation();
    const a = e.target.closest('[data-m]')?.dataset.m;
    switch (a) {
      case 'dismiss':
        close();
        break;
      case 'forward':
        move(1);
        break;
      case 'back':
        move(-1);
        break;
      case 'out':
        send('mediaLink', { id: show.id, video: show.films[show.alt].id });
        break;
      case 'alt':
        show.alt = (show.alt + 1) % show.films.length;
        draw();
        break;
      case 'retry':
        draw();
        break;
      case 'larger':
        zoom(show.scale * 1.28);
        break;
      case 'smaller':
        zoom(show.scale / 1.28);
        break;
      case 'reset':
        zoom(1);
        break;
    }
  });
  el.addEventListener('dblclick', (e) => {
    if (show && e.target.matches('.full-image')) zoom(show.scale === 1 ? 2 : 1, e.clientX, e.clientY);
  });
  el.addEventListener(
    'wheel',
    (e) => {
      if (!show || !get('.full-image')) return;
      e.preventDefault();
      awaken();
      zoom(show.scale * (e.deltaY < 0 ? 1.16 : 1 / 1.16), e.clientX, e.clientY);
    },
    { passive: false },
  );
  el.addEventListener('pointerdown', (e) => {
    if (!show || !e.target.matches('.full-image') || e.button !== 0) return;
    show.drag = { x: e.clientX, y: e.clientY, dx: show.x, dy: show.y };
    e.target.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!show) return;
    awaken();
    if (!show.drag || show.scale <= 1) return;
    const d = show.drag;
    show.x = d.dx + e.clientX - d.x;
    show.y = d.dy + e.clientY - d.y;
    zoom(show.scale);
  });
  el.addEventListener('pointerup', (e) => {
    const d = show?.drag;
    if (!d) return;
    show.drag = null;
    if (show.scale === 1 && Math.abs(e.clientX - d.x) > 75 && Math.abs(e.clientY - d.y) < 60)
      move(e.clientX < d.x ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => {
    if (show) show.drag = null;
  });
  el.addEventListener('keydown', (e) => {
    if (!show) return;
    awaken();
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      move(-1);
    } else if (e.key === '+' || e.key === '=') {
      zoom(show.scale * 1.28);
    } else if (e.key === '-') {
      zoom(show.scale / 1.28);
    } else if (e.key === '0') {
      zoom(1);
    }
  });
  window.addEventListener('resize', () => {
    if (show && show.scale !== 1) zoom(show.scale);
  });
  return { mount, receive, close, unmount, opened: () => el.open };
};
