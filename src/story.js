'use strict';
function createStory({navigate,stop,nickname,knockSound,pianoNote,places,avatar,walk,wake}){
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
  const key='dream.v1';
  const saved=storage.read(key,null);
  let state=saved?.awake===true?saved:{};
  let area='',current=null,played=false,guest=false,stopCheer;
  const original=places.map(p=>p.button.innerHTML);
  const completed=()=>chapters.filter(([id])=>state[id]).length;
  // Only let a device-local Mandarin voice read fixed lines. Never send
  // a nickname or recorded audio to a service.
  const synth=window.speechSynthesis;
  const localVoice=()=>synth?.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang));
  let reading=false;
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
  function stopReading(){
    stopMessage?.();stopMessage=null;
    if(reading)synth.cancel();
    reading=false;
  }
  function read(words){
    const voice=localVoice();
    if(!voice)return;
    const message=new SpeechSynthesisUtterance(words);
    message.voice=voice;message.lang=voice.lang;message.rate=.96;
    reading=true;synth.speak(message);
  }
  function updateEntry(){
    $('#start-story small').textContent=state.finished?'情景模式 · 重温':state.awake?'继续故事 · '+completed()+'/5':'情景模式 · 醒来';
  }
  function save(){
    storage.save(key,state);updateEntry();
  }
  function stopSong(){
    if(played)audio.pause();
    played=false;
  }
  function close(){
    stopReading();
    stopCheer?.();stopCheer=null;
    if(current?.prop==='record'||current?.prop==='photo')$('#viewer').close();
    current=null;
    dialog.close();
    room.classList.remove('telling','meeting');
  }
  function leave(){
    stopSong();close();guest=false;
    if(!area)return;
    area='';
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
    stopReading();
    stopCheer?.();stopCheer=null;
    current=view;
    const {title,who,words,prop,options,letterText,menu,ending,cheer}=view;
    const meet=!menu&&!prop&&(guest||room.classList.contains('dream-open'));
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
    dialog.dataset.scene=cheer?'cheer':letterText?'letter':prop?'prop':'room';
    dialog.dataset.speaker=who||'';
    exit.textContent=menu?'返回':guest?'直接进屋':ending?'回客厅':'暂离';
    const portrait=$('canvas',voice);
    const other=who==='门外的声音'||who==='访客'||who==='门里的人';
    portrait.hidden=!['我','访客','主人','门外的声音','门里的人','回忆里的我','两个人'].includes(who);
    if(!portrait.hidden)Visitor.draw(portrait,other?(avatar()+1)%Visitor.styles.length:avatar());
    $('span',voice).textContent=who||'104光年';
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
    if(!$('#prop-frame').hidden)paintMemento(art,prop);
    if(who==='录音')read(words);
    const keyLabel=options[0][0];
    starKey.hidden=prop!=='piano'||!keyLabel.startsWith('弹第');
    if(!starKey.hidden){
      starKey.setAttribute('aria-label',keyLabel+'，琴键');
      starKey.style.left=keyLabel.includes('一')?'36%':'64%';
      starKey.onclick=()=>actions.firstElementChild.click();
    }
    actions.replaceChildren();
    const choices=[...options];
    if(!frame.hidden)choices.push(['放大照片',enlargePhoto]);
    if(!record.hidden)choices.push(['放大档案',enlargeRecord]);
    for(const [label,action] of choices){
      const button=document.createElement('button');
      button.type='button';button.className='room-pill';
      button.textContent=label;button.onclick=action;actions.append(button);
    }
    room.classList.add('telling');
    if(!dialog.open)dialog.showModal();
    actions.firstElementChild.focus({preventScroll:true});
    dialog.scrollTop=letter.scrollTop=0;
  }
  // Each line waits for the reader. A replay returns to its own branch.
  function tell(title,prop,lines,done,last='继续'){
    function page(i){
      const [who,words,label,onNext]=lines[i],final=i===lines.length-1;
      show({title,prop,who,words,options:[[label||(final?last:'下一句  ›'),()=>{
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
    const goal=target(),count=completed();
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
    const prev=current;
    const resume=()=>prev?show(prev):close();
    const names=chapters.map(([id,name])=>state[id]?'✦ '+name:'◇ ？').join('　');
    show({title:'醒在104光年 · 记忆手册',menu:true,resume,who:'记忆碎片　'+completed()+' / 5',
      words:names+'\n'+(state.identity?'你已经想起了自己的名字。':!state.awake?'从黑色沙发上的一场梦开始。':'下一条线索在「'+labels[target()]+'」。'),
      options:[['继续故事',resume],['先自由玩',()=>navigate(area)],['回到门口',()=>navigate('welcome')],['浏览网站',()=>navigate('home')]]});
  }
  menuButton.onclick=book.onclick=()=>pause();
  function dismiss(){
    if(guest||current?.ending)navigate('room');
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
      ['录音下的留言','喂，又到'+state.date+'啦。老规矩，我问，你答。'],
      ['录音下的留言','今年，你还喜欢她吗？'],
      ['我','……她是谁？']
    ],done);
    const listen=()=>show({title,prop,who:'收藏的原声',message:'opening',
      words:openingLines[0][1],options:[['看录音下的留言',note]]});
    show({title,prop,who:'一年前的提醒',words:'回答去年的问题　　00:20',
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
    area=nextArea;room.dataset.story='owner';update();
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
      ['我','可我……叫什么名字？'],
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
      '这张还是新的，边角都没卷。一身浅蓝，站在爆米花摊子前面笑。\n长公主殿下，是出宫买爆米花吗？什么时候才肯出来见我们呀？'
    ];
    function lastPage(){
      award('first','我想起了第一次见到霍锦年的那个下午。\n相册末页还夹着一张印有钢琴的节目单。');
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
      show({title:albumTitle,who:'相册手记',letterText:'《九门》 · 霍锦年\n初见她时，最先记住的是那双眼睛。\n我抱着兔子坐在窗边看她，一抬头，天已经黑了。',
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
      Cinema.open('ai-ni',avatar(),()=>lightsticks(false,()=>award('music','今年，你还喜欢陈瑶吗？\n电子相框里有一段收藏的录像，餐厅的灯也亮了。先去哪儿呢？')),'看看琴凳下');
    }
    tell('第三章 · 先想起来的名字','piano',[
      ['琴谱','《爱你》。两个琴键上，贴着金色的小星星。','弹第一颗星',()=>pianoNote(392)],
      ['我','咦，脚尖怎么自己跟着打起拍子了？','弹第二颗星',()=>{
        pianoNote(523.25);
        if(audio.paused){played=true;$('#room-music').click();}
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
        words:pair?'当然啦！这个位置，我给你留了一年。':'瑶瑶！……咦？喊完这一声，我怎么下意识往旁边看了？',
        options:[[pair?(guest?'进屋玩耍':'请进'):'收好应援棒',done],['再挥一次',()=>wave(n===1?2:1)]]});
    }
    function light(){
      pianoNote(784);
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
        ['录像 0104','电视刚亮起来，镜头突然一歪。画面里只剩半只拖鞋和一条桌腿。'],
        ['录像里的我','来了来了来了！'],
        ['录像里的我','完了，光顾着鼓掌了。什么都没拍着！'],
        ['我','哈哈哈哈……嗝。连笑到打嗝都一模一样。'],
        ['我','原来在那段录音下面给我出题的……是我自己啊。']
      ],snow,'翻到下一段');
    }
    function snow(){
      tell('第四章 · 第二场雪','film',Cinema.snowIntro,
        ()=>Cinema.open('snow',avatar(),watch,'看送心录像'),'看她拍的雪');
    }
    function watch(){Cinema.open('heart',avatar(),finish,'收好这份记忆');}
    function finish(){
      award('film','她给了我们一场雪，我也回了她一颗心。\n'+(state.dinner?'去拆茶几上的信吧。':'肚子咕噜叫了。去餐厅吃点东西吧。'));
    }
    tell('第四章 · 一段舍不得删的录像','film',[
      ['相框收藏夹','一整排照片里，有一段黑乎乎的录像被标了红心。\n「0104　千万别删」']
    ],replay,'▶  播放录像');
  }
  const reactions={
    cake:['咔嚓。刚咬下去，脑子里就蹦出她吃拿破仑的那张表情包。','她也是这样，捏着一角，张大嘴巴咬了一口。','最后一口了。盘子里的酥皮屑也要捡起来吃掉。'],
    tofu:['嘶，烫！','上回也是急着回去看她，烫到了舌头。','这回慢慢吃。反正我会倒回去看。'],
    noodles:['先咬一块酥肉。咔嚓！','咦，泡在汤里的那一半，软乎乎的。','吸溜——最后一根面条也跑进肚子里啦。'],
    fish:['红烧鲈鱼，先夹一小块鱼肚。','蘸一蘸盘底的汤汁。嗯，鱼肉好嫩。','这边的鱼刺，我都挑干净啦。'],
    toast:['刚出炉的吐司，边边烤得金黄金黄的。','小勺子往下一挖，里面软得像布丁。','还想再来一口……咦，已经见底啦？'],
    chicken:['第一筷子，辣椒。','第二筷子，还是辣椒。鸡呢？','找到了！这块最大的，留给……']
  };
  function dinner(){
    const chapter='第六章 · 多出来的一双筷子';
    function onBite(dish,bite){
      const afterBite=()=>{
        if(bite<3){close();$('#take-bite').focus({preventScroll:true});return;}
        $('#cake-memory').hidden=true;
        tell(chapter,null,[
          ['餐桌旁','你很自然地把对面的椅子拉了出来。这才看见，桌上有两双筷子。'],
          ['我','我在等谁来吃饭吗？椅背上还挂着一张纸……','展开纸条'],
          ['纸条','今年的愿望，写在给明年的信里了。信在客厅茶几上，粉色的那封。']
        ],()=>award('dinner',state.film?'桌上多出来的那双筷子，会是给谁的呢？回客厅拆信吧。':'纸条背面还有一行字。去看看电子相框里那段什么都没拍着的录像吧。'));
      };
      show({title:chapter,who:'我',words:reactions[dish.id][bite-1],dishDone:bite===3?dish.done:'',
        options:[[bite<3?'继续吃饭':'看看对面',afterBite]]});
    }
    const order=()=>{close();Leisure.open('meal',avatar(),{onBite});};
    const reply=()=>tell(chapter,'meal',[['我','这人怎么连我打算干什么都知道。']],order,'坐下点菜');
    show({title:chapter,prop:'meal',who:'冰箱上的便签',message:'note',words:wish+'\n'+care,
      options:[['下一句  ›',reply]]});
  }
  function readLetter(){
    const pages=[
      '嗨，一年后的我。\n\n今年，你还喜欢陈瑶吗？\n\n今天我把她的舞台看了四遍。',
      '第一遍顾着尖叫，第二遍笑得眼睛都眯起来了，第三遍终于记得按录像了。\n\n拍得怎么样，你应该已经看过了。',
      '第四遍，我忍不住往旁边转了个头。\n\n我想跟人说，「快看，她刚才冲这边笑了一下！」',
      '旁边坐着那只兔子。\n我跟它说完了。\n它没理我。明明长得那么像她。',
      '今天看完最后一遍，我对着屏幕说了句「瑶瑶，晚安」，然后偷偷给自己许了个愿。',
      '希望明年再看到这里，身边能有个人，跟我一起把进度条往回拖十秒。\n\n连应援棒我都多买了一支。等那个人来，正好一人一支。',
      '我把这间屋子收拾好了，取名叫「104光年」。添了一把椅子，又买了一双拖鞋。\n\n你要是听见敲门声，记得去开门呀。'
    ];
    function unfold(){
      state.identity=true;save();update();
      show({title:'第五块记忆 · 自己',who:'信的落款',words:'纸上写着一个再熟悉不过的名字。',
        letterText:'陈瑶的粉丝，一只七仔\n\n'+nickname()+'\n去年，'+state.date,
        options:[['我想起来了',answer]]});
    }
    function page(i){
      const last=i===pages.length-1;
      const options=[[last?'展开最后一折':'下一页  ›',last?unfold:()=>page(i+1)]];
      if(i)options.push(['上一页',()=>page(i-1)]);
      show({title:'第七章 · 写给一年后的自己',who:'粉色信封　'+(i+1)+' / '+pages.length,
        words:last?'信纸的最后一角被折了起来。':'收信地址　104光年，靠窗的黑色沙发',letterText:pages[i],options});
    }
    page(0);
  }
  function answer(){
    tell('记忆碎片　5 / 5 · 自己','memory',[
      ['我',nickname()+'……'],
      ['我','想起来了。我叫'+nickname()+'，是陈瑶的粉丝。大家叫我们七仔。']
    ],()=>tell('第八章 · 我想起来了','phone',[
      ['录音','今年，你还喜欢她吗？','回答去年的我'],
      ['我','喜欢啊。'],
      ['我','你知道吗？今天我把什么都忘了。可音乐一响，我还是一下就喊出了她的名字。'],
      ['我','所以，去年的我，你放心吧。'],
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
      Cinema.open('ten-seconds',avatar(),endCard,'一起笑起来');
    }),'拿出应援棒');
  }
  function wakeAgain(){
    knockSound();
    Leisure.open('sofa',avatar(),{rest:true});
    tell('门的另一边',null,[
      ['咚、咚。','你猛地从黑色沙发上坐起来。手机还扣在脸上。窗外已经是傍晚。'],
      ['我','忘了自己是谁，一路捡着自己留下的字条往前走……我还以为，又进了一趟隔世楼。'],
      ['我','抬头看看，没有戏楼，也没有霍家。……原来刚才，只是做了个梦啊。']
    ],()=>{
      Leisure.close();room.classList.add('dream-door');knockSound();doorway();
    },'去门口看看');
  }
  function endCard(){
    state.finished=true;save();
    show({title:'醒在104光年 · 完',ending:true,prop:'slippers',who:'104光年',
      words:'去年许的愿，今年有人敲门来应了。',
      options:[['一起回客厅',()=>navigate('room')],['换到门外听一听',()=>{navigate('room');knockSound();greet();}]]});
  }
  function greet(){guest=true;doorway();}
  function visit(id,replay=false){
    if(id==='bedroom'||id==='back'){navigate(id==='back'?'story':'story-bedroom',true);return;}
    if(id==='dining'||id==='room'){
      if(!state.music&&id==='dining'){hint('餐厅里传来香味。还是先找找客厅里留下的线索吧。');return;}
      navigate(id==='dining'?'story-dining':'story',true);return;
    }
    if(!replay&&({about:state.rabbit,works:state.first,stage:state.music,brands:state.film})[id]){
      show({title:'醒在104光年',who:labels[id],words:'这段记忆已经回来了。还想再看一次吗？',
        options:[['重温这段记忆',()=>visit(id,true)],['打开原栏目',()=>navigate(id)],['继续探索',explore]]});
      return;
    }
    if(id==='about'){rabbit();return;}
    if(id==='works'&&state.rabbit){album();return;}
    if(id==='stage'&&state.first){piano();return;}
    if(id==='brands'&&state.music){photoFrame();return;}
    if(id==='meal'&&state.music){dinner();return;}
    if(id==='letters'&&state.dinner&&state.film){readLetter();return;}
    hint(({
      letters:'封口贴着一句话，「先想好自己的答案。偷看去年的，算作弊。」',
      calendar:state.date+'。用红笔画了一颗心。和手机提醒是同一天！',
      sofa:'沙发上还留着一个浅浅的窝。录音下的留言问我，今年还喜欢她吗？'
    })[id]||'好像还缺了点什么。先去看看发光的线索吧。');
  }
  function start(){
    if(state.finished)state={};
    save();navigate('story');
  }
  updateEntry();
  return {start,begin,leave,visit,greet,pause,standUp:explore,get active(){return !!area;}};
}
