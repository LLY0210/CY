'use strict';
function createStory({navigate,stop,nickname,knockSound,pianoNote,places,avatar,walk,wake,setRift}){
  const {$,storage}=Site;
  const room=$('#lounge'),dialog=$('#dream'),heading=$('#dream-heading'),exit=$('#dream-exit');
  const voice=$('#dream-voice'),art=$('#souvenir'),letter=$('#dream-letter'),actions=$('#dream-actions');
  const book=$('#memory-book'),next=$('#next-clue'),audio=$('#audio'),menuButton=$('#story-menu'),starKey=$('#piano-key');
  const cheerProp=$('#cheer-prop');
  const albumPage=$('#album-page'),record=$('#album-print');
  const frame=$('#story-photo'),photos=Site.$$('img',frame);
  function enlargePhoto(){
    const image=photos[current.photo];
    Site.gallery([{image,title:image.dataset.caption}]);
  }
  frame.onclick=enlargePhoto;
  const albumTitle='第二章 · 九门档案';
  function enlargeRecord(){
    Site.gallery([{image:$('img',record),original:'assets/room/huo-jinnian.jpg',title:'《九门》档案登记表 · 霍锦年',
      note:'拖动查阅全文，点击图片切换大小',focus:[.64,.195],detail:[.55,.28]}]);
  }
  record.onclick=enlargeRecord;
  const chapters=[['first','初见'],['music','心动'],['film','回应'],['dinner','生活'],['identity','自己']];
  const preview=document.body.hasAttribute('data-preview-act');
  // The trial copy for friends (build --game) has no website: no way out to it from the story.
  const gameOnly=document.body.hasAttribute('data-game-only');
  const key=preview?'dream.preview.v1':'dream.v1';
  const checkpoint=preview?'act2.preview.v1':'act2.v1';
  let excerpt=null,stopEffect;
  const scroll=$('#dream-scroll'),strip=$('div',scroll),wall=$('#wall-scroll');
  const caption=$('#prop-caption');
  const address='104光年，靠窗的黑色沙发';
  const artLabels={address,envelope:address,parcel:'收件人',plaque:'104 光年',rewind:'00:30'};
  function propEffect(prop,effect){
    dialog.dataset.effect=effect||prop||'';
    caption.textContent=artLabels[prop]||'';
    if(!['parcel','clock','rewind','keys','date'].includes(effect||prop))return;
    const rewind=prop==='rewind',reduced=Site.reduced.matches;
    if(reduced){
      if(rewind)caption.textContent='00:30 → 00:20';
      if(effect==='date')caption.textContent='20··.··.··';
      paintMemento(art,prop,rewind?2300:1100);
      return;
    }
    const start=performance.now();
    let timer,video;
    if(rewind){
      video=document.createElement('video');video.muted=true;video.playsInline=true;
      video.onloadedmetadata=()=>{video.currentTime=29.95;};
      video.src=Site.asset('assets/story/ten-seconds.mp4');
    }
    function draw(){
      const ms=performance.now()-start;
      if(rewind){
        const time=30-Math.max(0,Math.min(10,Math.floor((ms-800)/150)));
        caption.textContent='00:'+time;
        if(video?.readyState>=2 && !video.seeking && Math.abs(video.currentTime-time)>.5)
          video.currentTime=Math.min(29.95,time);
      }
      if(effect==='date')caption.textContent=ms>410&&ms<780?'20··.00.00':'20··.··.··';
      paintMemento(art,prop,ms,video);
      if(ms<(rewind?2900:1050))timer=setTimeout(draw,65);
    }
    draw();
    stopEffect=()=>{
      clearTimeout(timer);
      if(video){video.onloadedmetadata=null;video.removeAttribute('src');video.load();}
    };
  }
  Site.$$('button',scroll).forEach((btn,i)=>btn.onclick=()=>strip.scrollBy({
    left:(i?1:-1)*strip.clientWidth*.8,behavior:Site.reduced.matches?'instant':'smooth'
  }));
  $('img',strip).src=Site.asset(Site.media.roles);
  function roleScroll(){
    stop();
    if(rift.active){rift.wall();return;}
    const title='客厅 · 角色长卷';
    if(!state.music){
      tell(title,null,[['我','长卷里的人，好眼熟。可我连自己叫什么都还没想起来。']],explore,'继续找线索');
      return;
    }
    function unroll(){
      show({title,scroll:true,who:'墙上的长卷',words:'从这一头到那一头，都是她走过的路。左右滑动，看看这些熟悉的面孔。',
        options:[['继续找线索',explore]]});
      strip.scrollLeft=0;
    }
    show({title,who:'我',words:'陈瑶……长卷里这些，都是她。先把记忆找全，再来慢慢看。',
      options:[['先看看',unroll],['继续找线索',explore]]});
  }
  wall.onclick=roleScroll;
  const saved=storage.read(key,null);
  let state=saved?.awake===true?saved:{};
  let area='',current=null,played=false,guest=false,stopCheer;
  const original=places.map(p=>p.button.innerHTML);
  const completed=()=>chapters.filter(([id])=>state[id]).length;
  const player=$('#meal-player'),finishLine=$('#meal-finish');
  const wish='我希望自己可以三餐按时吃饭，照顾好自己。';
  const care='也希望大家在工作之余照顾好自己哦。';
  const awardLines=[
    [0,'我要给自己颁的奖项是……'],[2.65,'锵锵！'],[4.42,'三餐按时吃饭奖！'],
    [7,'给自己颁这个奖项呢，是因为……'],[9.9,'呃，现在大家的工作节奏都越来越快。'],
    [13.02,wish],[16.91,care]
  ];
  const openingLines=[
    [0,'我发现有特别多粉丝，'],
    [2.4,'好像他们……'],
    [4.5,'又重新喜欢我了。'],
    [6.25,'当他们看到，'],
    [8.35,'其实我的初心一直没有变的时候，'],
    [10.55,'一直在努力的时候，'],
    [11.95,'我好像又重新地看到他们了。'],
    [14.25,'他们也好像又重新地看到了那个，'],
    [17.6,'他们一开始喜欢的我的那个样子。']
  ];
  const messages={
    opening:{file:'opening',label:'收藏的原声',duration:20,lines:openingLines},
    award:{file:'meal-award',label:'颁奖原声',duration:20,lines:awardLines},
    note:{file:'meal-note',label:'瑶瑶的语音便签',duration:7}
  };
  let stopMessage;
  function playMessage(view){
    const {file,label:description,duration,lines}=messages[view.message];
    const clip=new Audio(Site.asset('assets/story/'+file+'.m4a'));
    const label=$('span',player),time=$('time',player),caption=$('#dream-text');
    let resumeMusic=false,closed=false;
    const restore=()=>{
      if(resumeMusic)audio.play().catch(()=>{});
      resumeMusic=false;
    };
    function update(){
      if(closed)return;
      const t=clip.ended?duration:clip.currentTime;
      const action=clip.error?'重新加载':clip.ended?'再听一遍':!clip.paused?'暂停':t?'继续听':'播放';
      player.title=action+description;
      if(label.textContent!==action)label.innerHTML=Site.icon(clip.paused?'play':'pause')+action;
      time.textContent='0:'+Site.pad(Math.floor(t))+' / 0:'+Site.pad(duration);
      player.style.setProperty('--played',Math.min(100,t/duration*100)+'%');
      if(lines){
        const line=clip.error?lines.map(row=>row[1]).join(''):lines.filter(row=>row[0]<=t).at(-1)[1];
        if(caption.textContent!==line)caption.textContent=line;
      }
    }
    function play(){
      if(clip.error)clip.load();
      if(!audio.paused){resumeMusic=true;audio.pause();}
      clip.play().catch(()=>{if(!closed){restore();update();}});
    }
    clip.onplay=clip.ontimeupdate=clip.onseeked=update;
    clip.onended=clip.onerror=()=>{restore();update();};
    clip.onpause=update;
    player.onclick=()=>clip.paused?play():clip.pause();
    player.append(clip);
    stopMessage=()=>{
      closed=true;
      view.position=clip.ended?0:clip.currentTime;
      view.autoplay=!clip.paused&&!clip.ended;
      clip.onended=clip.onerror=clip.onpause=clip.onplay=clip.ontimeupdate=clip.onseeked=null;
      clip.pause();clip.remove();player.onclick=null;restore();
    };
    if(view.position)clip.currentTime=view.position;
    update();
    if(view.autoplay!==false)play();
  }
  function stopRecordingPlayback(){
    stopMessage?.();stopMessage=null;
  }
  function updateEntry(){
    if(state.finished&&rift.pending()){$('#start-story small').textContent=rift.entry();return;}
    $('#start-story small').textContent=state.finished?'情景模式 · 重温':state.awake?'继续故事 · '+completed()+'/5':'情景模式 · 醒来';
  }
  function save(){
    if(!excerpt){storage.save(key,state);updateEntry();}
  }
  function stopSong(){
    if(played)Site.music.back(played.resume);
    played=false;
  }
  function close(){
    stopEffect?.();stopEffect=null;
    stopRecordingPlayback();
    stopCheer?.();stopCheer=null;
    if(current?.prop==='record'||current?.prop==='photo')$('#viewer').close();
    riftBox.hidden=true;riftBox.replaceChildren();
    current=null;
    dialog.close();
    room.classList.remove('telling','meeting');
  }
  function leave(){
    stopSong();close();guest=false;rift.leave();
    if(!area)return;
    area='';wall.hidden=true;
    if(excerpt&&!/^#story(?:-dining|-bedroom)?$/.test(location.hash)){
      state=excerpt.original;excerpt=null;updateEntry();
    }
    room.classList.remove('dream-door','dream-sleep','dream-open');
    delete room.dataset.story;
    menuButton.hidden=book.hidden=next.hidden=true;
    places.forEach((p,i)=>{
      p.button.innerHTML=original[i];p.button.classList.remove('clue','remembered');
      p.button.setAttribute('aria-label',p.item+' · '+p.label);
      delete p.storyLabel;
    });
  }
  function show(view){
    stopEffect?.();stopEffect=null;
    scroll.hidden=!view.scroll;
    stopRecordingPlayback();
    stopCheer?.();stopCheer=null;
    current=view;
    const {title,who,words,prop,options,letterText,menu,ending,cheer}=view;
    const meet=!menu&&!prop&&!letterText&&!view.ending&&!view.puzzle&&(guest||room.classList.contains('dream-open')||room.classList.contains('rift-pair'));
    $('#meeting').hidden=!meet||!!cheer;
    room.classList.toggle('meeting',meet||!!cheer);
    if(meet&&!cheer){
      const friend=(avatar()+1)%Visitor.styles.length;
      Visitor.draw($('#meeting canvas:first-child'),guest?friend:avatar(),'right');
      Visitor.draw($('#meeting canvas:last-child'),guest?avatar():friend,'left');
    }
    cheerProp.hidden=!cheer;
    if(cheer){
      const [label,action]=options[cheer.wave?1:0];
      cheerProp.setAttribute('aria-label',label);
      cheerProp.onclick=action;
      stopCheer=playCheer($('canvas',cheerProp),avatar(),{...cheer,guest});
    }
    heading.textContent=title;
    dialog.dataset.scene=view.picker?'picker':view.ending?'end':view.puzzle?'puzzle':view.scroll?'prop':cheer?'cheer':letterText?'letter':prop?'prop':'room';
    dialog.dataset.speaker=who||'';
    exit.textContent=menu?'返回':guest?'直接进屋':ending?'回客厅':view.away?'← 回客厅':'暂离';
    const portrait=$('canvas',voice);
    const other=view.face?view.face==='friend':who==='门外的声音'||who==='访客'||who==='门里的人'||who==='来客';
    portrait.hidden=!view.face&&!['我','访客','主人','门外的声音','门里的人','回忆里的我','两个人','来客'].includes(who);
    if(!portrait.hidden)Visitor.draw(portrait,other?(avatar()+1)%Visitor.styles.length:avatar());
    // Narration has no speaker, so it goes without a name plate.
    $('span',voice).textContent=who||'104光年';
    voice.hidden=!who||who==='104光年';
    $('#dream-text').textContent=words;
    player.hidden=!view.message;
    if(view.message)playMessage(view);
    finishLine.hidden=!view.dishDone;
    finishLine.textContent=view.dishDone||'';
    letter.hidden=!letterText;letter.textContent=letterText||'';
    record.hidden=prop!=='record';
    frame.hidden=prop!=='photo';
    albumPage.hidden=record.hidden&&frame.hidden;
    if(!frame.hidden){
      const image=photos[view.photo];
      photos.forEach(img=>img.hidden=img!==image);
      frame.classList.toggle('wide',image.hasAttribute('data-wide'));
      frame.setAttribute('aria-label','放大照片 '+image.dataset.caption);
      $('span',frame).textContent=image.dataset.caption;
    }
    $('#prop-frame').hidden=!prop||!albumPage.hidden;
    if(!$('#prop-frame').hidden&&prop!=='hubu')paintMemento(art,prop);
    propEffect(prop,view.effect);
    if(view.animate)stopEffect=view.animate(art,caption);
    riftBox.hidden=!view.puzzle;riftBox.replaceChildren();
    if(view.puzzle)view.puzzle(riftBox);
    const keyLabel=options[0]?.[0]||'';
    starKey.hidden=prop!=='piano'||!keyLabel.startsWith('弹第');
    if(!starKey.hidden){
      starKey.setAttribute('aria-label',keyLabel+'，琴键');
      starKey.style.left=keyLabel.includes('一')?'36%':'64%';
      starKey.onclick=()=>actions.firstElementChild.click();
    }
    actions.replaceChildren();
    const choices=options.filter(Boolean);
    if(!frame.hidden)choices.push(['放大照片',enlargePhoto]);
    if(!record.hidden)choices.push(['放大档案',enlargeRecord]);
    for(const [label,action] of choices){
      const button=document.createElement('button');
      button.type='button';button.className='room-pill';
      button.textContent=label;button.onclick=action;actions.append(button);
    }
    room.classList.add('telling');
    if(!dialog.open)dialog.showModal();
    actions.firstElementChild?.focus({preventScroll:true});
    dialog.scrollTop=letter.scrollTop=0;
  }
  // Each line waits for the reader. A replay returns to its own branch.
  function tell(title,prop,lines,done,last='继续  ›'){
    function page(i){
      const [who,words,label,onNext,insert]=lines[i],final=i===lines.length-1;
      show({title,prop,who,words,...insert,options:[[label||(final?last:'下一句  ›'),()=>{
        onNext?.();
        if(final)done();else page(i+1);
      }]]});
    }
    page(0);
  }
  function returning(){
    return state.film&&state.dinner?'letters':state.film?'dining':'brands';
  }
  function target(){
    if(area==='bedroom')return 'back';
    if(area==='dining')return state.music&&!state.dinner?'meal':'room';
    if(!state.rabbit)return 'about';
    if(!state.first)return 'works';
    if(!state.music)return 'stage';
    return returning();
  }
  const labels={back:'回客厅',bedroom:'去卧室',bed:'滚两圈',coffee:'用外卖咖啡豆冲一杯',about:'白兔玩偶',works:'红相册',stage:'钢琴',brands:'电子相框',calendar:'挂历',letters:'粉色信封',sofa:'黑色沙发',dining:'去餐厅',meal:'坐下吃饭',room:'回客厅'};
  function update(){
    if(rift.active){rift.update();return;}
    const goal=target(),count=completed();
    wall.hidden=area!=='room';
    if(!wall.hidden)wall.style.backgroundImage='url("'+$('img',strip).src+'")';
    $('.visitor-tag span').textContent=state.identity?nickname():'？？？';
    menuButton.hidden=book.hidden=next.hidden=false;
    book.textContent='✦ 记忆 '+count+' / 5';
    next.textContent=labels[goal]+'  →';
    next.onclick=()=>walk(goal);
    const found={about:state.rabbit,works:state.first,stage:state.music,brands:state.film,meal:state.dinner,dining:state.dinner,letters:state.identity};
    for(const p of places){
      const label=labels[p.id]||p.label;
      const ready=p.id===goal||p.id==='dining'&&state.music&&!state.dinner;
      const known=!!found[p.id];
      p.storyLabel=label;
      const badge=$('.place-label',p.button);
      badge.textContent=(ready?'✦ ':known?'✓ ':'')+label;
      p.button.setAttribute('aria-label',label+(ready?'，当前线索':known?'，已找回':''));
      p.button.classList.remove('seen');
      p.button.classList.toggle('clue',ready);
      p.button.classList.toggle('remembered',known&&!ready);
    }
    $('#visitor').classList.remove('complete');
  }
  function explore(){
    close();stopSong();Leisure.close();
    room.classList.remove('dream-sleep','dream-door','dream-open');
    update();room.focus({preventScroll:true});
  }
  function hint(words){
    const goal=target();
    show({title:'醒在104光年',who:'我',words,options:[
      [labels[goal]+'  →',()=>{explore();walk(goal);}],['再逛逛',explore]
    ]});
  }
  function award(id,words){
    state[id]=true;save();update();stopSong();
    const chapter=chapters.find(([key])=>key===id)[1];
    const card={title:'记忆碎片　'+completed()+' / 5',who:'✦  '+chapter,words,prop:'memory',
      options:[['收好这份记忆',explore]]};
    if(id==='dinner'){
      card.who+=' · 三餐按时吃饭奖';
      card.options.push(['听颁奖原声',()=>show({title:'三餐按时吃饭奖',who:'瑶瑶',prop:'memory',
        message:'award',words:awardLines[0][1],options:[['返回记忆',()=>show(card)]]})]);
    }
    show(card);
  }
  function pause(){
    if(current?.menu){current.resume();return;}
    stop();
    if(rift.active){rift.pause(current);return;}
    const prev=current;
    const resume=()=>prev?show(prev):close();
    const names=chapters.map(([id,name])=>state[id]?'✦ '+name:'◇ ？').join('　');
    show({title:'醒在104光年 · 记忆手册',menu:true,resume,who:'记忆碎片　'+completed()+' / 5',
      words:names+'\n'+(state.identity?'你已经想起了自己的名字。':!state.awake?'从黑色沙发上的一场梦开始。':'下一条线索在「'+labels[target()]+'」。'),
      options:[['继续故事',resume],['先自由玩',()=>navigate(area)],['回到门口',()=>navigate('welcome')],!gameOnly&&['浏览网站',()=>navigate('home')]]});
  }
  menuButton.onclick=book.onclick=()=>pause();
  function dismiss(){
    if(current?.away)current.away();
    else if(guest||current?.ending)navigate('room');
    else pause();
  }
  exit.onclick=dismiss;
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  dialog.addEventListener('keydown',e=>{
    if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
  });
  function memo(done){
    const title=state.date+' · 语音备忘录',prop='phone';
    const note=()=>tell(title,prop,[
      ['录音下的留言','喂，今天是'+state.date+'。老规矩，我问，你答。'],
      ['录音下的留言','现在，你还喜欢她吗？'],
      ['我','……她是谁？']
    ],done);
    const listen=()=>show({title,prop,who:'收藏的原声',message:'opening',
      words:openingLines[0][1],options:[['看录音下的留言',note]]});
    show({title,prop,who:'某条提醒',words:'回答问题　　00:20',
      options:[['▶  播放录音',listen]]});
  }
  function begin(nextArea){
    if(nextArea==='bedroom'&&!state.awake){navigate('story',true);return;}
    if(nextArea==='dining'&&!state.music){navigate('story',true);return;}
    if(!state.date){
      const today=new Date();
      state.date=(today.getMonth()+1)+' 月 '+today.getDate()+' 日';
      save();
    }
    if(rift.claims()){
      area=nextArea;room.dataset.story='owner';rift.enter(nextArea);return;
    }
    area=nextArea;room.dataset.story='owner';update();
    if(excerpt?.play){
      const play=excerpt.play;excerpt.play=null;play();return;
    }
    if(state.finished){endCard();return;}
    if(state.identity){answer();return;}
    if(state.awake)return;
    room.classList.add('dream-sleep');
    const rest={rest:true,sleeping:true};
    Leisure.open('sofa',avatar(),rest);
    tell('醒在104光年 · 我是谁？',null,[
      ['午后','黑色沙发上，你睡得正香。扣在脸上的手机忽然震了两下。','睁开眼睛',()=>{rest.sleeping=false;Leisure.paint();room.classList.remove('dream-sleep');}],
      ['我','唔……谁把手机搁我脸上了？'],
      ['我','哦，我自己。手指还勾着挂绳呢。']
    ],()=>memo(()=>tell('第一章 · 我是谁？',null,[
      ['我','这是哪儿？……可我怎么会知道，灯的开关藏在扶手后面，拖鞋就放在茶几底下？'],
      ['我','……就像在哪儿看过很多遍似的。'],
      ['我','可我……叫什么名字？'],
      ['茶几上','一张快递单压在纸巾盒下。收件人的名字闪了一下，像一小片雪花。','眨眨眼',null,{prop:'parcel'}],
      ['沙发旁','茶几底下滑出一只拖鞋。旁边那张棕色沙发上坐着一只白兔玩偶，爪子底下还压着一角纸。']
    ],()=>{
      state.awake=true;save();explore();wake();
    },'起身找回记忆')));
  }
  function rabbit(){
    tell(albumTitle,'rabbit',[
      ['我','这只兔子……怎么越看越眼熟？怀里好像还夹着什么。','抱起白兔'],
      ['旧书签','请坐在第一排的小朋友把耳朵放低一些。'],
      ['我','第一排？这张书签是写给谁的？','翻过书签'],
      ['书签背面','画着一个书架，第二层用红笔圈出了一本红相册。']
    ],()=>{state.rabbit=true;save();explore();},'去找红相册');
  }
  function album(){
    const thoughts=[
      '红斗篷，闭着眼，指尖托着一簇火，身后还飘着两个纸人。\n……可我怎么一点都不怕，还想多看两眼？',
      '白大褂，无框眼镜，在实验室里盯着电脑，认真得镜片都在反光。\n没有斗篷，也没有法术。同一张脸，怎么能这么不一样？',
      '这张还是新的，边角都没卷。一身浅蓝，站在爆米花摊子前面笑。\n意迟姐姐，是出宫买爆米花吗？什么时候才肯出来见我们呀？'
    ];
    function lastPage(){
      tell(albumTitle,'blank',[
        ['相册末页','一张白白的照片从夹页里滑了出来。','拿起照片'],
        ['我','咦？什么都没拍到？'],
        ['我','可我怎么还特意把它收起来了……','翻到背面'],
        ['照片背面','纸上画着两颗小星星，挨得很近。','把照片放回去',null,{prop:'stars'}]
      ],()=>award('first','我想起了第一次见到霍锦年的那个下午。\n相册末页还夹着一张印有钢琴的节目单。'));
    }
    function turn(i){
      if(i>thoughts.length){
        show({title:albumTitle,prop:'album',who:'我',words:'霍锦年、岳绮罗、白晓荷、李意迟……每一个名字我都认得。\n可照片里的这个人，本名叫什么来着？',
          options:[['翻到末页',lastPage],['上一页',()=>turn(thoughts.length)]]});
        return;
      }
      show({title:albumTitle,prop:'photo',photo:i,who:'我',words:thoughts[i-1],
        options:[['翻下一页',()=>turn(i+1)],['上一页',i===1?()=>front(true):()=>turn(i-1)]]});
    }
    function more(){
      tell(albumTitle,'album',[['红相册','霍锦年后面还有好几页，每一页都夹着一张照片。']],()=>turn(1),'往后翻');
    }
    function readNote(){
      show({title:albumTitle,who:'相册手记',letterText:'《九门》 · 霍锦年\n后来，大家都叫她霍仙姑。\n初见她时，最先记住的是那双眼睛。\n我抱着兔子坐在窗边看她，一抬头，天已经黑了。',
        words:'手记的末尾画着一只白兔，两只耳朵都被压扁了。旁边有一行小字：「像不像她？」',
        options:[['收好档案',more],['重新查阅',look]]});
    }
    function look(){
      tell(albumTitle,'record',[
        ['我','霍锦年。「本名」那一栏还没读到，这个名字就先从我嘴里冒了出来。','回想当时'],
        ['回忆里的我','兔子，耳朵低一点。你挡住她的眼睛了。'],
        ['我','原来，书签上说的「第一排」，就是我的怀里。']
      ],readNote,'翻阅手记');
    }
    function front(revisit=false){
      const options=[['查阅档案',look]];
      if(revisit)options.unshift(['往后翻',()=>turn(1)]);
      show({title:albumTitle,prop:'photo',photo:0,who:'红相册',words:'相册第一页夹着一份泛黄的《九门档案登记表》。右上角贴着一张证件照。',options});
    }
    front();
  }
  function piano(){
    function watch(){
      Cinema.open('ai-ni',avatar(),()=>tell('第三章 · 曲终','piano',[
        ['钢琴旁','最后一个音落下，琴键上掠过一层细细的雪花。',null,null,{effect:'keys'}]
      ],()=>lightsticks(false,()=>award('music','今天的你，你还喜欢陈瑶吗？\n电子相框里有一段收藏的录像，餐厅的灯也亮了。先去哪儿呢？')),'看看琴凳下'),'回到钢琴旁');
    }
    tell('第三章 · 先想起来的名字','piano',[
      ['琴谱','《爱你》。两个琴键上，贴着金色的小星星。','弹第一颗星',()=>pianoNote(392)],
      ['我','咦，脚尖怎么自己跟着打起拍子了？','弹第二颗星',()=>{
        pianoNote(523.25);
        // 《爱你》 takes over from the game's songs here, as if the toes heard it first.
        if(!played)played={resume:!audio.paused};
        Site.music.sing();
      }],
      ['我','瑶瑶！！'],
      ['我','……我刚才喊了谁？','翻过节目单'],
      ['节目单背面','陈瑶　《爱你》'],
      ['我','陈瑶……瑶瑶。'],
      ['我','我连自己叫什么都想不起来，倒先叫出了你的名字。']
    ],watch,'观看《爱你》舞台');
  }
  function lightsticks(pair,done){
    const inside=guest?'门里的人':'我',outside=guest?'我':'访客';
    const title=pair?'104光年 · 留给你的光':'第三章 · 两支应援棒';
    function wave(n){
      show({title,cheer:{pair,lit:true,wave:n},who:pair?inside:'我',
        words:pair?'当然啦！这个位置，我给你留了好久。':'瑶瑶！……咦？喊完这一声，我怎么下意识往旁边看了？',
        options:[[pair?(guest?'进屋玩耍':'请进'):'收好应援棒',done],['再挥一次',()=>wave(n===1?2:1)]]});
    }
    function light(){
      if(!pair)pianoNote(784);
      show({title,cheer:{pair,lit:true},who:pair?outside:'我',
        words:pair?'「给坐在我旁边的你」。那……我能坐你旁边吗？':'咔哒。两支都亮了。我还没想好怎么挥，手就自己举起来了。',
        options:[[pair?'一起挥一挥':'跟着音乐挥一挥',()=>wave(1)]]});
    }
    show({title,cheer:{pair},who:pair?inside:'琴凳下',
      words:pair?'对了，这支粉色应援棒给你。看看手柄上贴的小纸条。':'两支粉色应援棒滚了出来。一支贴着「我的」，另一支贴着「给坐在我旁边的你」。',
      options:[[pair?(guest?'接过应援棒':'递出应援棒'):'点亮应援棒',light]]});
  }
  function photoFrame(){
    function replay(){
      tell('第四章 · 一段舍不得删的录像','film',[
        ['录像 · 初雪','电视刚亮起来，镜头突然一歪。画面里只剩半只拖鞋和一条桌腿。'],
        ['录像里的我','来了来了来了！'],
        ['录像里的我','完了，光顾着鼓掌了。什么都没拍着！'],
        ['我','哈哈哈哈……嗝。连笑到打嗝都一模一样。'],
        ['我','原来在那段录音下面给我出题的……是我自己啊。']
      ],snow,'翻到下一段');
    }
    function snow(){
      tell('第四章 · 第二场雪','film',[...Cinema.snowIntro,
        ['电子相框','角落里的录像日期跳了一下，又跳了回来。',null,null,{effect:'date'}]],
        ()=>Cinema.open('snow',avatar(),watch,'看送心录像'),'看她拍的雪');
    }
    function watch(){Cinema.open('heart',avatar(),finish,'收好这份记忆');}
    function finish(){
      award('film','她给了我们一场雪，我也回了她一颗心。\n'+(state.dinner?'去拆茶几上的信吧。':'肚子咕噜叫了。去餐厅吃点东西吧。'));
    }
    tell('第四章 · 一段舍不得删的录像','film',[
      ['相框收藏夹','一整排照片里，有一段黑乎乎的录像被标了红心。\n「初雪　千万别删」']
    ],replay,'▶  播放录像');
  }
  const reactions={
    cake:['咔嚓。刚咬下去，脑子里就蹦出她吃拿破仑的那张表情包。','她也是这样，捏着一角，张大嘴巴咬了一口。','最后一口了。盘子里的酥皮屑也要捡起来吃掉。'],
    tofu:['嘶，烫！','上回也是急着回去看她，烫到了舌头。','这回慢慢吃。反正我会倒回去看。'],
    noodles:['先咬一块酥肉。咔嚓！','咦，泡在汤里的那一半，软乎乎的。','吸溜——最后一根面条也跑进肚子里啦。'],
    fish:['红烧鲈鱼，先夹一小块鱼肚。','蘸一蘸盘底的汤汁。嗯，鱼肉好嫩。','这边的鱼刺，我都挑干净啦。'],
    toast:['刚出炉的吐司，边边烤得金黄金黄的。','小勺子往下一挖，里面软得像布丁。','还想再来一口……咦，已经见底啦？'],
    chicken:['第一筷子，辣椒。','第二筷子，还是辣椒。鸡呢？','找到了！这块最大的，还是我来吃吧。']
  };
  // What goes through my head at each postcard, before I know who 七仔 is.
  const postcardThoughts=[
    'To：七仔。……七仔是谁？',
    '这是谁写给谁的呀？写信的人没留名字，角落里只盖了一个小圆章：「瑶光」。',
    '……嘴角好像真的翘起来了。',
    '说到火锅，肚子咕噜叫了一声。',
    '写信的人说自己不会讲漂亮话。可这一句，就很好听呀。',
    '「不要心疼我」……写信的人，自己也很辛苦吧。',
    '香油、大蒜、葱花、小米辣……这是什么好吃的？先记下来。',
    '短短一行，字写得大大的。',
    '肉肉是谁呀？听起来软乎乎的。',
    '新学的歌……会是什么歌呢？',
    '离大厨更近一步。我还是先学会煮面吧。',
    '青海。听起来真远，我也想去看看。',
    '收到这么多明信片的人，才更应该说谢谢吧。',
    '「你们的小情话」……「七仔」原来不止一个人？',
    '冲鸭！连字都写得往前冲。',
    '好好好，这就吃。',
    '「快把自己裹起来」……我下意识拢了拢衣领。',
    '一句一句，都在让人放心。',
    '肉肉又在狂奔。写信的人，好像总是笑着的。',
    '天灵灵，地灵灵。我也偷偷跟着念了一遍。',
    '我今年的小目标是什么来着？……想不起来了。',
    '最后一张。这么多张，写的全是同一个名字：七仔。'
  ];
  function dinner(){
    const chapter='插曲 · 多出来的一双筷子';
    Postcards.preload();
    const lastBite={
      cake:'叉起最后一块拿破仑',toast:'舀起最后一勺吐司',noodles:'挑起最后一筷子面',
      chicken:'从辣椒里夹出最大的一块鸡肉',tofu:'夹起最后一块豆腐',fish:'挑净鱼刺，夹起一块鱼肚'
    };
    function onBite(dish,bite){
      const afterBite=()=>{
        const eat=()=>{close();$('#take-bite').focus({preventScroll:true});};
        if(bite===1){eat();return;}
        if(bite===2){
          tell(chapter,'meal',[
            ['餐桌旁','你'+lastBite[dish.id]+'，顺手递向对面的碗。手停在了半空。'],
            ['我','……我在给谁留呀？'],
            ['餐桌旁','对面的椅子空着，桌上却整整齐齐摆着两双筷子。']
          ],eat,'收回手');
          return;
        }
        $('#cake-memory').hidden=true;
        tell(chapter,null,[
          ['餐桌旁','你放下餐具，拉开了对面那把椅子。'],
          ['我','我在等谁来吃饭吗？椅背上还挂着一张纸……','展开纸条'],
          ['纸条','那个愿望，写在给以后的信里了。信在客厅茶几上，粉色的那封。']
        ],()=>award('dinner',state.film?'桌上多出来的那双筷子，会是给谁的呢？回客厅拆信吧。':'纸条背面还有一行字。去看看电子相框里那段什么都没拍着的录像吧。'));
      };
      show({title:chapter,who:'我',words:reactions[dish.id][bite-1],dishDone:bite===3?dish.done:'',
        options:[[bite===1?'继续吃饭':bite===2?'再来一口':'看看对面',afterBite]]});
    }
    const order=()=>{close();Leisure.open('meal',avatar(),{onBite});};
    // A pile of postcards, all to the same 七仔. Who that is only makes sense in chapter five.
    function postcard(i){
      const last=i===Postcards.count-1;
      show({title:chapter,who:'明信片　'+(i+1)+' / '+Postcards.count,words:postcardThoughts[i],puzzle:node=>Postcards.card(node,i),
        options:[!last&&['再翻一张  ›',()=>postcard(i+1)],[last?'收好明信片':'先吃饭',()=>tell(chapter,null,[
          ['我','七仔……到底是谁呢？写信的人，又是谁呀？'],
          ['餐桌旁','你把明信片按编号理好，压回餐桌一角。']
        ],order,'坐下点菜')]]});
    }
    const reply=()=>tell(chapter,'meal',[
      ['我','这人怎么连我打算干什么都知道。'],
      ['餐桌旁','拉开椅子的时候，手肘碰到了什么。餐桌一角压着厚厚一摞明信片，用一根红皮筋捆着。',null,null,{prop:null}]
    ],()=>postcard(0),'拿起来看看');
    show({title:chapter,prop:'meal',who:'冰箱上的便签',message:'note',words:wish+'\n'+care,
      options:[['下一句  ›',reply]]});
  }
  function readLetter(){
    const pages=[
      '嗨，现在的我。\n\n你还喜欢陈瑶吗？\n\n今天我把她的舞台看了四遍。',
      '第一遍顾着尖叫，第二遍笑得眼睛都眯起来了，第三遍终于记得按录像了。\n\n拍得怎么样，你应该已经看过了。',
      '第四遍，我忍不住往旁边转了个头。\n\n我想跟人说，「快看，她刚才冲这边笑了一下！」',
      '旁边坐着那只兔子。\n我跟它说完了。\n它没理我。明明长得那么像她。',
      '今天看完最后一遍，我对着屏幕说了句「瑶瑶，晚安」，然后偷偷给自己许了个愿。',
      '希望下次再看到这里，身边能有个人，跟我一起把进度条往回拖十秒。\n\n连应援棒我都多买了一支。等那个人来，正好一人一支。',
      '我把这间屋子收拾好了，取名叫「104光年」。添了一把椅子，又买了一双拖鞋。\n\n你要是听见敲门声，记得去开门呀。'
    ];
    function unfold(){
      state.identity=true;save();update();
      show({title:'第五块记忆 · 自己',who:'信的落款',words:'纸上写着一个再熟悉不过的名字。',
        letterText:'陈瑶的粉丝，一只七仔\n\n'+nickname()+'\n某年 '+state.date,
        options:[['我想起来了',answer]]});
    }
    function page(i){
      const last=i===pages.length-1;
      const options=[[last?'展开最后一折':'下一页  ›',last?unfold:()=>page(i+1)]];
      if(i)options.push(['上一页',()=>page(i-1)]);
      show({title:'第五章 · 写给以后的自己',who:'粉色信封　'+(i+1)+' / '+pages.length,
        words:last?'信纸的最后一角被折了起来。':'收信地址　104光年，靠窗的黑色沙发',letterText:pages[i],options});
    }
    tell('第五章 · 写给以后的自己','address',[
      ['粉色信封','收信地址那一行，像是有两行字叠在了一起。','揉揉眼睛'],
      ['粉色信封','再看时，只剩下清清楚楚的一行字。\n'+address+'。','拆开信封',null,{prop:'envelope'}]
    ],()=>page(0));
  }
  function answer(){
    tell('记忆碎片　5 / 5 · 自己','memory',[
      ['我',nickname()+'……'],
      ['我','想起来了。我叫'+nickname()+'，是陈瑶的粉丝。大家叫我们七仔。'],
      ['我','七仔……等一下！'],
      ['我','餐桌上那摞明信片，每一张都写着「To：七仔」。',null,null,{prop:null,puzzle:node=>Postcards.card(node,1)}],
      ['我','原来不是谁寄错了地方。那些明信片，是写给我们的，也是写给我的呀。',null,null,{prop:null,puzzle:node=>{Postcards.card(node,1).classList.add('still');}}]
    ],()=>tell('第六章 · 我想起来了','phone',[
      ['以前的留言','现在，你还喜欢她吗？','回答以前的我'],
      ['我','喜欢啊。'],
      ['我','你知道吗？今天我把什么都忘了。可音乐一响，我还是一下就喊出了她的名字。'],
      ['我','所以，以前的我，你放心吧。'],
      ['我','我会一直喜欢陈瑶的。']
    ],wakeAgain,'保存回答'));
  }
  // Both roles hear the very same conversation from opposite sides of the door.
  function doorway(){
    const outside=guest?'我':'门外的声音',inside=guest?'门里的人':'我';
    tell(guest?'104光年 · 初次来访':'门的另一边',null,[
      [outside,'你好，请问……这里是104光年吗？',guest?'等一等':'开门',()=>{if(!guest)room.classList.add('dream-open');}],
      [inside,'是呀。你也是七仔吗？'],
      [outside,'嗯！我第一次来。那个……我是不是来晚了？'],
      [inside,'刚刚好。我正想找个人，陪我倒回去看十秒。'],
      [outside,'你说的是她笑的那里吗？'],
      [inside,'……你也看到了？！']
    ],()=>lightsticks(true,()=>{
      if(guest){close();guest=false;return;}
      Cinema.open('ten-seconds',avatar(),together,'一起笑起来');
    }),'拿出应援棒');
  }
  function wakeAgain(){
    knockSound();
    Leisure.open('sofa',avatar(),{rest:true});
    tell('门的另一边',null,[
      ['咚、咚。','你猛地从黑色沙发上坐起来。手机还扣在脸上。窗外已经是傍晚。'],
      ['我','忘了自己是谁，一路捡着自己留下的字条往前走……我还以为，又进了一趟隔世楼。'],
      ['我','抬头看看，没有戏楼，也没有霍家。……原来刚才，只是做了个梦啊。'],
      ['墙上的钟','嗒。秒针往回跳了一格。',null,null,{prop:'clock'}]
    ],()=>{
      Leisure.close();room.classList.add('dream-door');knockSound();
      tell('门的另一边','plaque',[
        ['咚、咚。','「104光年」还亮着，下面的名字却糊成了一团。还没来得及细看，门外又响了两下。']
      ],doorway,'听听门外');
    },'去门口看看');
  }
  function together(){
    show({title:'终章 · 门的另一边',prop:'slippers',who:'104光年',
      words:'以前许的愿，今天有人敲门来应了。',
      options:[['一起回客厅',epilogue]]});
  }
  function epilogue(){
    room.classList.remove('dream-door','dream-open');
    Home.show('');
    tell('终章 · 门的另一边',null,[
      ['客厅','两个人笑着站起身。身后的电视突然闪了一下。','回头看'],
      ['电视机','谁也没碰遥控器。屏幕上的进度条，自己往回退了十秒。','继续',null,{prop:'rewind'}]
    ],endCard);
  }
  function endCard(){
    Home.show('');
    $('#act-credits small').textContent='第一幕　完';
    if(!state.finished){
      state.finished=true;save();
      if(!excerpt){storage.save(checkpoint,{ready:true,date:state.date,scene:'clock',rewind:10});updateEntry();}
    }
    show({title:'醒在104光年 · 第一幕 · 完',ending:true,who:'104光年',
      words:'屏幕暗了。\n静下来，能听见墙上那只钟的声音。',
      options:[...(rift.ready()?[['第二幕 · 灯亮着',()=>rift.enter('room',true)]]:[]),['自由逛逛',()=>navigate('room')],['回看片尾',epilogue],
        ['换到门外听一听',()=>{navigate('room');knockSound();greet();}]]});
  }
  function greet(){guest=true;doorway();}
  function visit(id,replay=false){
    if(rift.active){rift.visit(id,replay);return;}
    if(id==='bedroom'||id==='back'){navigate(id==='back'?'story':'story-bedroom',true);return;}
    if(id==='dining'||id==='room'){
      if(!state.music&&id==='dining'){hint('餐厅里传来香味。还是先找找客厅里留下的线索吧。');return;}
      navigate(id==='dining'?'story-dining':'story',true);return;
    }
    if(id==='about'&&state.music&&!replay){
      show({title:'白兔怀里的小卡片',who:'人物介绍',prop:'rabbit',
        words:'陈瑶，10 月 31 日出生。2015 年，她在《无心法师》里饰演岳绮罗，让许多人记住了她。',
        options:[['继续探索',explore],['重读书签',rabbit]]});
      return;
    }
    if(!replay&&({about:state.rabbit,works:state.first,stage:state.music,brands:state.film})[id]){
      show({title:'醒在104光年',who:labels[id],words:'这段记忆已经回来了。还想再看一次吗？',
        options:[['重温这段记忆',()=>visit(id,true)],!gameOnly&&['看看原页面',()=>navigate(id)],['继续探索',explore]]});
      return;
    }
    if(id==='about'){rabbit();return;}
    if(id==='works'&&state.rabbit){album();return;}
    if(id==='stage'&&state.first){piano();return;}
    if(id==='brands'&&state.music){photoFrame();return;}
    if(id==='meal'&&state.music){dinner();return;}
    if(id==='letters'&&state.dinner&&state.film){readLetter();return;}
    hint(({
      letters:'封口贴着一句话，「先想好自己的答案。偷看以前的，算作弊。」',
      calendar:state.date+'。用红笔画了一颗心。和手机提醒是同一天！',
      sofa:'沙发上还留着一个浅浅的窝。录音下的留言问我，现在还喜欢她吗？'
    })[id]||'好像还缺了点什么。先去看看发光的线索吧。');
  }
  // Local review starts from temporary chapter states. Never overwrite a reader's save.
  if(preview){
    const scenes=$('#preview-scenes');
    scenes.hidden=false;
    scenes.onclick=()=>{
      function sample(count,play,route='story'){
        return ()=>{
          excerpt={original:state,play};
          state={awake:true,rabbit:true};
          for(const [id] of chapters.slice(0,count))state[id]=true;
          navigate(route);
        };
      }
      show({title:'醒在104光年 · 第一幕',picker:true,menu:true,resume:close,who:'选段试看',
        words:'选段不会覆盖故事进度。想换一段，点「暂离」再选「回到门口」。',
        options:[['回到门口',close],['红相册',sample(0,album)],['钢琴',sample(1,piano)],
          ['角色长卷',sample(2,roleScroll)],['第二场雪',sample(2,photoFrame)],
          ['餐桌',sample(3,dinner,'story-dining')],['粉色信封',sample(4,readLetter)],
          ['门的另一边',sample(5,wakeAgain)],['片尾',sample(5,together)],['第二幕',()=>rift.picker(close)]]});
    };
  }
  function start(){
    if(state.finished&&rift.pending()){navigate('story');return;}
    if(state.finished)state={};
    save();navigate('story');
  }
  const riftBox=$('#rift-box');
  const rift=createRift({show,tell,close,explore,navigate,walk,avatar,nickname,knockSound,pianoNote,places,setRift,stop,stopSong,
    preview,checkpoint,room,dialog,actOne:()=>state,area:()=>area,endActOne:endCard,
    restart:()=>{state={};save();navigate('story');},
    // A fresh start for both acts: act two locks again until act one ends.
    restartAll:()=>{storage.save(checkpoint,null);state={};save();navigate('story');},
    enterArea(next){area=next;room.dataset.story='owner';}});
  Home.snowy=()=>!excerpt&&!!state.finished&&!rift.tvOn();
  updateEntry();
  return {start,begin,leave,visit,greet,pause,standUp:explore,get active(){return !!area;}};
}
