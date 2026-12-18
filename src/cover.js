'use strict';
(() => {
  const { $, $$, asset, media, icon, pad, gallery, modal, toast } = Site;
  const cover = $('#home');
  const ear = $('#ear');
  const forest = $('#forest');
  const audio = $('#audio');
  const seek = $('#seek');
  const musicButtons = $$('[data-music]');
  $('#expand-cover').onclick = () => gallery([{
    image:forest, original:'assets/photos/forest-original.jpg', focus:[.36,.2], zoomArea:[.30,.43],
    title:'白开水女孩', note:'生日写真'
  }]);

  // Position the music target on the photographed earpiece after object-fit cropping.
  function positionEar() {
    if (!forest.naturalWidth) { ear.hidden = true; return; }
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

  // Short amplitude envelope sampled from the supplied MP3.
  const peaks = [7,3,6,2,7,4,8,9,5,8,13,13,8,11,8,5,12,10,3,10,7,7,9,13,13,21,15,13,18,15,16,15,14,11,14];
  $('#waveform').innerHTML = peaks.map((v,i) =>
    '<rect x="'+(4*i+1)+'" width="1.8" y="'+(12-v*.5)+'" height="'+v+'" rx=".9" fill="currentColor"/>').join('');
  const bars = $$('#waveform rect');
  audio.volume = .55;
  let desired = null;
  // One player, two kinds of music. On the website 《爱你》 waits for the earphone or a music button.
  // Inside the game (the rooms, the story and the little games) 《大眠》 and 《词不达意》 start by
  // themselves, one after the other; pausing them there is remembered for the next visit.
  const aini = {name:'爱你', file:'爱你.mp3', url:() => window.offlineAsset ? asset(media.music) : media.music+'?v=2'};
  const playlist = [
    // 《大眠》: add its 128 kbps file to assets/audio, then put the path here.
    ['大眠', ''],
    ['词不达意', 'assets/audio/ci-bu-da-yi.m4a']
    // The offline 104光年.html leaves them out to stay under GitHub's 100 MB a file: there the game is
    // quiet and the music buttons keep 《爱你》, as on the website.
  ].filter(([,path]) => path && (!window.offlineAsset || window.offlineAsset.has(path))).map(([name,path]) => ({name, file:name+'.m4a', url:() => asset(path)}));
  const gameKey = 'game-music.v1';
  let track = aini, mode = 'site', turn = 0;
  // Where the game's songs were, so a trip to the website or the piano's 《爱你》 carries on from
  // there instead of starting over. Kept for this tab, so a language switch (a reload) carries on too.
  const placeKey = 'qizai.game-music.at';
  let place = {turn:0, time:0};
  try { place = {...place, ...JSON.parse(sessionStorage.getItem(placeKey))}; } catch {}
  function remember() {
    if (mode !== 'game' || track === aini) return;
    place = {turn, time:desired ?? audio.currentTime};
    try { sessionStorage.setItem(placeKey, JSON.stringify(place)); } catch {}
  }
  addEventListener('pagehide', remember);
  const duration = () => Number.isFinite(audio.duration) && audio.duration>0 ? audio.duration : track===aini ? 214.52 : 1;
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
      button.setAttribute('aria-label',(button === ear ? '点击耳机' : '')+(on ? '暂停' : '播放')+'《'+track.name+'》');
      button.setAttribute('aria-pressed',String(on));
    }
    $('.record .icon').outerHTML = icon(on?'pause':'play');
    $('.ear-tip').textContent = on?'暂停音乐':'听一听';
  }
  function ensureTrack() {
    if (!audio.getAttribute('src')) audio.src = track.url();
    else if (audio.error) audio.load();
  }
  // Switch tracks. The file loads when it plays, so the website keeps 《爱你》 unloaded until asked.
  function load(next, at = 0) {
    audio.pause();
    track = next;
    desired = at > 0 ? at : null;
    audio.loop = next === aini || playlist.length === 1;
    audio.removeAttribute('src');
    audio.load();
    updateTime();
    updateMusic();
  }
  // While the living-room TV plays (the sofa view), the songs wait and carry on afterwards.
  let held = false, heldPlaying = false;
  function start() {
    if (held) { heldPlaying = true; return; }
    ensureTrack();
    // A page reloaded inside the game has had no tap yet, and browsers refuse sound until one:
    // the songs then wait for the first tap (a music button handles its own tap).
    audio.play().catch(error => {
      if (error.name !== 'NotAllowedError' || mode !== 'game') return;
      const events = ['pointerup','keydown'];
      const once = event => {
        events.forEach(type => removeEventListener(type, once, true));
        if (held) { heldPlaying = true; return; }
        if (mode === 'game' && audio.paused && !event.target.closest?.('[data-music]')) { ensureTrack(); audio.play().catch(() => {}); }
      };
      events.forEach(type => addEventListener(type, once, true));
    });
  }
  audio.addEventListener('ended', () => {
    if (mode !== 'game' || track === aini) return;
    turn = (turn+1) % playlist.length;
    load(playlist[turn]);
    start();
  });
  function unavailable() {
    audio.pause();
    desired = null;
    updateTime();
    updateMusic();
    const help = $('#audio-help');
    $('#music-title').textContent = track.name;
    $('a',help).href = track.url();
    $('a',help).download = track.file;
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
    const game = mode === 'game' && track !== aini;
    if (!audio.paused) { audio.pause(); updateMusic(); if (game) Site.storage.save(gameKey, false); return; }
    if (game) Site.storage.save(gameKey, true);
    held = false;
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
  Site.music = {
    // The TV on the sofa: hold(true) pauses whatever plays, hold(false) carries on if it was playing.
    hold(on) {
      if (on === held) return;
      if (on) { heldPlaying = !audio.paused; audio.pause(); held = true; return; }
      held = false;
      if (heldPlaying) start();
      heldPlaying = false;
    },
    // Entering the game starts its songs where they were left (the entering tap lets the browser play
    // sound); leaving it for the website stops them and puts 《爱你》 back behind the earphone.
    game(on) {
      if (!playlist.length || (mode === 'game') === on) return;
      remember();
      mode = on ? 'game' : 'site';
      if (!on) { load(aini); return; }
      turn = Math.min(place.turn, playlist.length-1) || 0;
      load(playlist[turn], place.time);
      if (Site.storage.read(gameKey, true) !== false) start();
    },
    // The piano chapter's 《爱你》, inside the game.
    sing() {
      if (track === aini && !audio.paused) return;
      remember();
      load(aini);
      start();
    },
    // After that chapter, back to the game's songs where they were; playing only if they were before.
    back(playing) {
      // Without the game's songs (the offline file), 《爱你》 stops again unless it was playing before.
      if (mode !== 'game') { if (!playing) audio.pause(); return; }
      if (track === aini) { turn = Math.min(place.turn, playlist.length-1) || 0; load(playlist[turn], place.time); }
      if (playing) start();
    }
  };
})();
