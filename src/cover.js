'use strict';
(() => {
  const { $, $$, asset, media, icon, pad, swipe, gallery, slice, modal, toast } = Site;
  const cover = $('#home');
  const ear = $('#ear');
  const forest = $('#forest');
  const audio = $('#audio');
  const seek = $('#seek');
  const musicButtons = $$('[data-music]');
  const galleryItems = [
    {image:forest, original:'assets/photos/forest-original.jpg', focus:[.36,.2], zoomArea:[.30,.43],
      title:'白开水女孩', note:'生日写真', phrase:'“白开水”就是我的特点。'},
    {src:media.portrait, title:'午后暖阳', note:'陈瑶写真', phrase:'在自己的节奏里，温柔又坚定。'},
    {crop:['stage',92.16,96.2], title:'想见你想见你想见你', note:'乘风 2026', phrase:'伴你陈长，扶瑶而上。'}
  ];
  let slide = 0, requestedSlide = 0;

  // Position the music target on the photographed earpiece after object-fit cropping.
  function positionEar() {
    if (slide || !forest.naturalWidth) { ear.hidden = true; return; }
    const {clientWidth:w, clientHeight:h} = forest;
    const scale = Math.max(w/forest.naturalWidth, h/forest.naturalHeight);
    const W = scale*forest.naturalWidth, H = scale*forest.naturalHeight;
    const [x,y] = getComputedStyle(forest).objectPosition.split(' ').map(s=>parseFloat(s)/100);
    const p = (w-W)*x + W*.4154, q = (h-H)*y + H*.1656;
    const size = Math.max(W*.064,44);
    ear.style.cssText = 'left:'+p+'px;top:'+q+'px;width:'+size+'px;height:'+size+'px';
    ear.hidden = p<18 || p>w-18 || q < $('#header').offsetHeight;
  }
  forest.addEventListener('load',positionEar);
  new ResizeObserver(positionEar).observe(cover);
  positionEar();
  let ticket=0;
  async function changeSlide(direction) {
    const request = ++ticket;
    requestedSlide = (requestedSlide + direction + galleryItems.length)%galleryItems.length;
    const item = galleryItems[requestedSlide];
    if (requestedSlide) {
      const source = new Image();
      source.src = asset(item.src || media.stage);
      try { await source.decode(); } catch { /* The browser still has the image element as fallback. */ }
    }
    if (request!==ticket) return;
    slide = requestedSlide;
    cover.dataset.slide = slide;
    $$('.cover-scene',cover).forEach((el,i) => {
      el.hidden = i!==slide;
      if (el.hidden || el.firstElementChild) return;
      if (item.crop) {
        el.innerHTML = '<div class="spotlight">'+slice(...item.crop,item.title)+'</div>';
        $('img',el).loading='eager';
      } else {
        const img = new Image();
        img.className = 'cover-photo';
        img.src = asset(item.src);
        img.alt = item.title;
        el.append(img);
      }
    });
    $('#slide-index').textContent = pad(slide+1);
    $('.slide-position').style.setProperty('--offset',slide*100+'%');
    $('#cover-quote').textContent = item.phrase;
    positionEar();
  }
  $('#slide-prev').onclick = () => changeSlide(-1);
  $('#slide-next').onclick = () => changeSlide(1);
  $('#expand-cover').onclick = () => gallery(galleryItems, slide);
  swipe(cover,changeSlide);
  $('.slide-tools').addEventListener('keydown', e => {
    if (e.key==='ArrowRight' || e.key==='ArrowLeft') changeSlide(e.key==='ArrowRight'?1:-1);
  });

  // Short amplitude envelope sampled from the supplied 215.97 s MP3.
  const peaks = [7,3,6,2,7,4,8,9,5,8,13,13,8,11,8,5,12,10,3,10,7,7,9,13,13,21,15,13,18,15,16,15,14,11,14];
  $('#waveform').innerHTML = peaks.map((v,i) =>
    '<rect x="'+(4*i+1)+'" width="1.8" y="'+(12-v*.5)+'" height="'+v+'" rx=".9" fill="currentColor"/>').join('');
  const bars = $$('#waveform rect');
  audio.volume = .55;
  let desired = null;
  const duration = () => Number.isFinite(audio.duration) && audio.duration>0 ? audio.duration : 215.967;
  const clock = seconds => pad(Math.floor(seconds / 60))+':'+pad(Math.floor(seconds%60));
  function updateTime() {
    const t = desired ?? audio.currentTime;
    seek.value = Math.round(t/duration()*1000);
    seek.setAttribute('aria-valuetext',clock(t)+' / '+clock(duration()));
    $('#elapsed').textContent = clock(t);
    bars.forEach((rect,i)=>rect.setAttribute('opacity', i/bars.length < t/duration() ? 1 : .65));
  }
  function updateMusic() {
    const on = !audio.paused;
    for (const button of musicButtons) {
      button.setAttribute('aria-label',(button === ear ? '点击耳机' : '')+(on ? '暂停' : '播放')+'《爱你》');
      button.setAttribute('aria-pressed',String(on));
    }
    $('.record .icon').outerHTML = icon(on?'pause':'play');
    $('.ear-tip').textContent = on?'暂停音乐':'听一听';
  }
  function ensureTrack() {
    if (!audio.getAttribute('src')) audio.src = asset(media.music);
    else if (audio.error) audio.load();
  }
  function unavailable() {
    audio.pause();
    desired = null;
    updateTime();
    updateMusic();
    const help = $('#audio-help');
    $('a',help).href = asset(media.music);
    if (!help.open) modal(help);
  }
  audio.addEventListener('error',unavailable);
  audio.addEventListener('loadedmetadata', () => {
    if (desired !== null) {
      audio.currentTime = Math.min(desired,duration()-.1);
      desired = null;
    }
    updateTime();
  });
  seek.oninput = () => {
    ensureTrack();
    const t = Math.min(+seek.value/1000*duration(),duration()-.1);
    if (audio.readyState >= 1) audio.currentTime = t;
    else {
      desired = t;
      audio.preload = 'metadata';
    }
    updateTime();
  };
  musicButtons.forEach(btn => btn.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); updateMusic(); return; }
    ensureTrack();
    try { await audio.play(); }
    catch (e) {
      updateMusic();
      if (e.name==='NotSupportedError') unavailable();
      else if (e.name!=='AbortError') toast('请再按一次播放，或检查浏览器的声音权限。');
    }
  }));
  audio.addEventListener('play',updateMusic);
  audio.addEventListener('pause',updateMusic);
  audio.addEventListener('timeupdate',updateTime);
  updateTime();
  updateMusic();
})();
