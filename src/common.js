'use strict';
const Site = (() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { items, media, months } = window.QIZAI;
  const category = sec => items.filter(it => it.sec === sec).sort((a,b) =>
    (b.date || '').localeCompare(a.date || '', 'en') || b.at - a.at);
  const asset = path => window.offlineAsset ? window.offlineAsset(path) : path;
  // Only for plain display strings. User-written messages are assigned with textContent.
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const storage = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem('qizai.'+key)) ?? fallback; }
      catch { return fallback; }
    },
    save(key, value) {
      try { localStorage.setItem('qizai.'+key, JSON.stringify(value)); return true; }
      catch { return false; }
    }
  };

  let toastTimer;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }

  function modal(dialog) {
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const dialog of $$('dialog')) {
    dialog.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) dialog.close();
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }

  function swipe(el, move) {
    let point;
    el.addEventListener('touchstart', e => {
      point = e.touches.length===1 && !e.target.closest('button,input,textarea') ? e.touches[0] : null;
    }, {passive:true});
    el.addEventListener('touchend', e => {
      if (!point || e.touches.length || window.visualViewport?.scale > 1.05) return;
      const dx = e.changedTouches[0].clientX - point.clientX;
      const dy = e.changedTouches[0].clientY - point.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.6) move(dx < 0 ? 1 : -1);
      point = null;
    }, {passive:true});
  }

  // Percentages refer to the unmodified panorama. One source serves all its windows.
  function slice(key, start, end, alt = '', focus = .5) {
    const full = key === 'stage' ? 16369/976 : 5152/272;
    const span = (end - start)/100;
    const mid = start + (end - start)*focus;
    return '<span class="slice" style="--full:'+full+';--span:'+span+';--mid:'+mid+'%;--focus:'+focus*100+'%">'+
      '<img src="'+asset(media[key])+'" alt="'+escape(alt)+'" loading="lazy" decoding="async" draggable="false"></span>';
  }

  const viewer = $('#viewer');
  let photos = [], photoIndex = 0;
  function renderPhoto() {
    const it = photos[photoIndex];
    const box = $('.view-content', viewer);
    const caption = $('.view-caption', viewer);
    if (it.crop) {
      const [key, a, b] = it.crop;
      const ratio = (b-a)/100*(key === 'stage' ? 16369/976 : 5152/272);
      box.innerHTML = '<div class="view-strip" style="--ratio:'+ratio+'">'+slice(key,a,b,it.title)+'</div>';
    } else {
      const img = new Image();
      img.src = asset(it.src);
      img.alt = it.title;
      box.replaceChildren(img);
    }
    caption.textContent = it.title;
    if (it.note || photos.length > 1) {
      const info = document.createElement('small');
      info.textContent = [it.note, photos.length > 1 ? pad(photoIndex+1)+' / '+pad(photos.length) : ''].filter(Boolean).join('　·　');
      caption.append(info);
    }
  }
  function stepPhoto(dir) {
    if (photos.length < 2) return;
    photoIndex = (photoIndex + dir + photos.length)%photos.length;
    renderPhoto();
  }
  function gallery(list, index=0) {
    photos = list;
    photoIndex = index;
    viewer.innerHTML = '<button class="tool close" data-close aria-label="关闭大图" autofocus>'+icon('close')+'</button>'+
      '<div class="view-content"></div><p class="view-caption" aria-live="polite"></p>';
    if (list.length > 1) {
      for (const [dir,name,label] of [[-1,'prev','上一张'],[1,'next','下一张']]) {
        const btn = document.createElement('button');
        btn.className = 'circle '+name;
        btn.setAttribute('aria-label',label);
        btn.innerHTML = icon(dir===1?'right':'left');
        btn.onclick = () => stepPhoto(dir);
        viewer.append(btn);
      }
    }
    renderPhoto();
    modal(viewer);
  }
  viewer.addEventListener('click', e => { if (e.target===viewer) viewer.close(); });
  viewer.addEventListener('close', () => { viewer.replaceChildren(); photos=[]; });
  viewer.addEventListener('keydown', e => {
    if (e.key==='ArrowLeft') stepPhoto(-1);
    if (e.key==='ArrowRight') stepPhoto(1);
  });
  swipe(viewer, stepPhoto);

  const header = $('#header');
  const menu = $('#menu-button');
  const nav = $('#nav');
  const mobile = matchMedia('(max-width:1080px)');
  function setMenu(on) {
    header.classList.toggle('open', on);
    menu.setAttribute('aria-expanded',String(on));
    menu.setAttribute('aria-label',on ? '收起导航' : '展开导航');
    menu.innerHTML = icon(on ? 'close' : 'menu');
  }
  menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  document.addEventListener('click', e => {
    if (header.classList.contains('open') && !menu.contains(e.target) && !e.composedPath().includes(menu)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key==='Escape' && header.classList.contains('open')) { setMenu(false); menu.focus(); }
  });
  header.addEventListener('focusout', e => {
    if (header.classList.contains('open') && !header.contains(e.relatedTarget)) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));

  const links = $$('a',nav);
  const chapters = links.map(a => $(a.hash));
  let scheduled = false;
  function synchronize() {
    const limit = header.offsetHeight + Math.min(innerHeight*.29,240);
    const current = chapters.findLastIndex(s => s && s.getBoundingClientRect().top <= limit);
    const solid = $('#home').getBoundingClientRect().bottom <= header.offsetHeight;
    if (solid !== header.classList.contains('solid')) {
      header.classList.toggle('solid',solid);
      $('.dock').hidden = !solid;
    }
    links.forEach((a,i) => {
      if (i===current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function requestSync() {
    if (!scheduled) requestAnimationFrame(synchronize);
    scheduled = true;
  }
  addEventListener('scroll',requestSync,{passive:true});
  addEventListener('resize',requestSync);
  addEventListener('load',requestSync);
  synchronize();

  const theme = $('#theme');
  function setTheme(mode) {
    const dark = mode==='dark';
    document.documentElement.dataset.theme = dark?'dark':'light';
    theme.innerHTML = icon(dark?'sun':'moon');
    theme.setAttribute('aria-label',dark?'切换浅色模式':'切换深色模式');
    theme.setAttribute('aria-pressed',String(dark));
  }
  setTheme(storage.read('theme','light'));
  theme.onclick = () => {
    const mode = document.documentElement.dataset.theme==='dark'?'light':'dark';
    setTheme(mode);
    storage.save('theme',mode);
  };
  return { $, $$, pad, icon, reduced, media, months, category, asset, escape, storage, toast, modal, swipe, slice, gallery, requestSync };
})();
