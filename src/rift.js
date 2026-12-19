'use strict';
// 第二幕「灯亮着」. Six pieces of furniture were scrambled by a progress bar
// dragged too hard. Every clue is in the player's own handwriting, so the
// story never has to say whose home this is.
function createRift(kit){
  const gameOnly=document.body.hasAttribute('data-game-only');
  const {$,storage}=Site;
  const {show,tell,navigate,walk,avatar,nickname,pianoNote,places,setRift,room,dialog}=kit;
  const key=kit.preview?'rift.preview.v1':'rift.v1';
  const {items,months}=window.QIZAI;
  const records=items.filter(it=>it.sec==='stage');
  const blank=()=>({points:{},progress:{},hints:{}});
  let state={...blank(),...storage.read(key,null)};
  let active=false,forced=null,swap=false,stopMusic=null,hintTimer=0;
  const tries={},opened={},lastHint={},dial={};
  const box=$('#rift-box'),text=()=>$('#dream-text');
  const points=[
    {id:'drawer',place:'works',name:'书架抽屉',broken:'空白的书',fixed:'书脊上的字回来了',section:'works'},
    {id:'piano',place:'stage',name:'琴凳',broken:'放不出声的唱片',fixed:'唱片又能放了',section:'stage'},
    {id:'tv',place:'tv',name:'电视柜',broken:'雪花屏',fixed:'电视又有画面了',section:'stage'},
    {id:'frame',place:'brands',name:'电子相框',broken:'相框里的陌生人',fixed:'相框里的照片拼回来了',section:'brands'},
    {id:'calendar',place:'calendar',name:'挂历',broken:'不见了的一天',fixed:'10 月 31 日回来了',section:'calendar'},
    {id:'top',place:'top',name:'书架顶层',broken:'最高的那扇门',fixed:'玻璃门打开了',section:'awards'}
  ];
  const done=id=>state.points[id]==='done';
  const count=()=>points.filter(p=>done(p.id)).length;
  const firstFive=()=>points.slice(0,5).every(p=>done(p.id));
  const date=()=>kit.actOne().date||((new Date().getMonth()+1)+' 月 '+new Date().getDate()+' 日');
  function save(){if(!forced)storage.save(key,state);}
  const ready=()=>storage.read(kit.checkpoint,null)?.ready===true;
  const title='第二幕 · 灯亮着';

  // Small DOM helpers for the puzzle trays.
  function el(tag,className,content){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(content!=null)node.textContent=content;
    return node;
  }
  function button(label,onclick,className,aria){
    const node=el('button',className,label);
    node.type='button';node.onclick=onclick;
    if(aria)node.setAttribute('aria-label',aria);
    return node;
  }
  function shake(node){
    node.classList.remove('rift-wrong');void node.offsetWidth;node.classList.add('rift-wrong');
  }

  // The swapped view replays the ending as the visitor. Speakers trade places.
  function cast(lines){
    if(!swap)return lines;
    return lines.flatMap(([who,words,label,onNext,insert])=>{
      if(who==='我'){
        const row=['七仔',words,label,onNext,{...insert,face:'friend'}];
        return words.startsWith('「104光年」')?[row,['我','我在那边，也有一间小小的屋子。墙上贴满了她的海报。',null,null,{face:'self'}]]:[row];
      }
      if(who==='来客')return [['我',words,label,onNext,{...insert,face:'self'}]];
      if(who==='回忆里的我')return [['回忆里的七仔',words,label,onNext,{...insert,face:'friend'}]];
      return [[who,words,label,onNext,insert]];
    });
  }
  function say(words,who='我',after=explore){
    show({title,who,words,options:[['继续  ›',after]]});
  }
  function explore(){kit.explore();}

  // Rabbit hints: three levels, the last one fills in the answer.
  const hints={
    drawer:['她是哪一年，被大家记住的？','白兔那里有她的介绍，看看第一部网络剧。','2015。','填入 2015'],
    piano:['每张票根上都印着是哪一场。按比赛的先后放。','初舞台最先，然后是一公到五公，最后是总决赛。同一场里，帮唱和双人排在后面。','我帮你排好吧。','直接排好'],
    tv:['挂历上记着每天的行程。','先看看录像带背面的日期。','我帮你补全吧。','直接补全'],
    frame:['先拼四个角。','亮的那块在正中间。','我帮你拼好吧。','直接拼好'],
    calendar:['少了哪一天？','白兔那里写着她的生日。','31。','填入 31'],
    top:['挂历背面说，生日那天的数字。','月份加日期。','1031。','填入 1031']
  };
  const hintReady=id=>(tries[id]||0)>=3||Date.now()-(opened[id]||Date.now())>=90000||state.hints[id]>0;
  function openPuzzle(id,make){
    clearTimeout(hintTimer);
    opened[id]??=Date.now();
    const view=make();
    const offer=hintReady(id);
    view.options=[...view.options,...(offer?[['问问白兔',()=>askRabbit(id,make)]]:[])];
    if(!view.options.length)view.options.push(['回客厅',explore]);
    view.away=explore;
    const draw=view.puzzle;
    view.puzzle=node=>{node.dataset.puzzle=id;draw(node);};
    show(view);
    if(!offer)hintTimer=setTimeout(()=>{
      if(dialog.open&&box.dataset.puzzle===id&&!box.hidden)openPuzzle(id,make);
    },Math.max(0,90000-(Date.now()-opened[id])));
  }
  function wrong(id,node,make){
    tries[id]=(tries[id]||0)+1;
    if(node)shake(node);
    text().textContent='好像不对。';
    if(tries[id]===3)setTimeout(()=>{if(box.dataset.puzzle===id&&!box.hidden)openPuzzle(id,make);},500);
  }
  function askRabbit(id,make){
    const seen=state.hints[id]||0;
    const level=seen<3&&(!seen||Date.now()-(lastHint[id]||0)>=20000)?seen+1:seen;
    if(level>seen){state.hints[id]=level;lastHint[id]=Date.now();save();}
    const options=[['回到谜题',()=>openPuzzle(id,make)]];
    if(level===3)options.unshift([hints[id][3],()=>solveNow[id](make)]);
    show({title:'白兔的小提示　'+level+' / 3',who:'白兔',prop:'rabbit',
      words:hints[id][level-1]+(level<3&&level===seen?'\n过一会儿再来问，白兔会说得更多。':''),options,away:explore});
  }

  // A four-digit lock with wheels. Digits can be typed or turned.
  function lockView(id,answer,words,opened){
    dial[id]??=[0,0,0,0];
    const make=()=>({title:points.find(p=>p.id===id).name+' · 密码锁',who:'密码锁',words,
      puzzle(node){
        node.className='rift-lock';
        const inputs=dial[id].map((digit,i)=>{
          const wheel=el('div','rift-wheel');
          const field=el('input');
          field.inputMode='numeric';field.maxLength=1;field.value=digit;
          field.setAttribute('aria-label','第 '+(i+1)+' 位数字');
          const set=n=>{dial[id][i]=(n+10)%10;field.value=dial[id][i];};
          field.oninput=()=>{
            const n=parseInt(field.value.slice(-1),10);
            set(Number.isNaN(n)?0:n);
            if(!Number.isNaN(n))inputs[i+1]?.focus();
          };
          field.onfocus=()=>field.select();
          field.onkeydown=e=>{
            if(e.key==='ArrowUp'){e.preventDefault();set(dial[id][i]+1);}
            if(e.key==='ArrowDown'){e.preventDefault();set(dial[id][i]-1);}
            if(e.key==='Enter'){e.preventDefault();check();}
          };
          wheel.append(button('▲',()=>set(dial[id][i]+1),'rift-turn','第 '+(i+1)+' 位加一'),field,
            button('▼',()=>set(dial[id][i]-1),'rift-turn','第 '+(i+1)+' 位减一'));
          node.append(wheel);
          return field;
        });
      },
      options:[['开锁',check]]});
    function check(){
      if(dial[id].join('')===answer){pianoNote(1174.66);pianoNote(1567.98,.08);opened();}
      else wrong(id,box,make);
    }
    return make;
  }

  // 书架抽屉
  function readWorks(){
    const works=items.filter(it=>it.sec==='works');
    const aired=works.filter(it=>it.status==='已播');
    const chapters=[['第一章 2014–2017',2014,2017],['第二章 2018–2021',2018,2021],['第三章 2022–2024',2022,2024],['第四章 2025–2026',2025,2026]];
    show({title:'影视集',who:'书架',words:'每一页都夹着一张剧照。点开一部，看看那一页。',away:explore,
      puzzle(node){
        node.className='rift-reader';
        for(const [name,from,to] of chapters){
          node.append(el('h3',null,name));
          const row=el('div','rift-shelf');
          for(const it of aired.filter(it=>+it.date.slice(0,4)>=from&&+it.date.slice(0,4)<=to))
            row.append(button(it.title+(it.sub?' · '+it.sub:''),()=>Site.openRecord(it),'rift-book'));
          node.append(row);
        }
        node.append(el('h3',null,'塑封新书'));
        const row=el('div','rift-shelf');
        for(const it of works.filter(it=>it.status!=='已播'))
          row.append(button(it.title,()=>say('这几本还裹着塑封，摸上去是凉的。等这些戏播了，我再陪你一页一页看。','我',readWorks),'rift-book sealed'));
        node.append(row);
      },
      options:[['合上影视集',explore]]});
  }
  const drawer={
    intro:next=>tell('第一件 · 书架：空白的书','books',[
      ['104光年','书架上一整排书，书脊上一个字都没有。'],
      ['我','怎么全是白的？'],
      ['来客','抽屉上有锁。锁边夹着一张书签。','看看书签'],
      ['书签','书签上写着：「她第一次被大家记住的那一年。」'],
      ['我','这字……是我的笔迹？'],
      ['来客','看来这屋子，是在用你记得的事出题。']
    ],next,'输入密码'),
    make:solved=>lockView('drawer','2015','四位数字。书签上写着：「她第一次被大家记住的那一年。」',solved),
    outro:next=>tell('第一件 · 书架：空白的书','shelf',[
      ['104光年','咔哒。抽屉里躺着一本《影视集》。书页上的字，一行一行浮了出来。'],
      ['我','《无心法师》，岳绮罗……字回来了！'],
      ['104光年','书脊上的字一本接一本亮起来，雪花退了下去。'],
      ['我','刚才它们全是白的。就好像……有人把她演过的这些，都按了倒退。'],
      ['来客','那我们帮她按回去。','翻开影视集'],
      ['104光年','书页一张张翻过去，每一页都夹着一张剧照。'],
      ['我','霍锦年、岳绮罗、白晓荷……还有好多，是相册里没有的她。'],
      ['来客','这本比相册厚多了。'],
      ['我','相册是我收的。这本，是她自己一部一部演出来的。'],
      ['104光年','书架边上还有一摞新书，裹着塑封。摸上去是凉的。'],
      ['我','这几本好像是从还没到的日子里漏过来的。等这些戏播了，我再陪你一页一页看。']
    ],next),
    reward:'书脊上的字都回来了。《影视集》可以随时从书架上翻看。',
    reader:['翻开影视集',readWorks]
  };

  // 钢琴琴凳. The ten stages go back in the order the show ran.
  const order=[7,3,9,5,2,8,4,6];
  const rounds=['初舞台','一公','二公','三公团秀','三公帮唱','四公','五公团秀','五公双人','总决赛','总决赛双人'];
  const shuffled=[5,2,8,0,6,3,9,1,7,4];
  const label=n=>Site.asset('assets/stage/label-'+String(n).padStart(2,'0')+'.jpg');
  function slots(){
    state.progress.piano??=[1,0,0,0,0,0,0,0,0,10];
    return state.progress.piano;
  }
  function vinyl(n){
    const disc=el('span','rift-label');
    disc.style.backgroundImage='url("'+label(n)+'")';
    return disc;
  }
  // A record put back in its place plays its stage: the sound of the website's stage clip.
  let spin=null;
  function stopRecord(){
    if(!spin)return;
    const {song,resume}=spin;spin=null;
    song.onended=song.onerror=null;song.pause();song.removeAttribute('src');song.load();
    box.querySelectorAll('.rift-slots .spinning').forEach(b=>b.classList.remove('spinning'));
    if(resume&&active)$('#audio').play().catch(()=>{});
  }
  function playRecord(n){
    const again=spin?.n===n;
    const resume=spin?spin.resume:!$('#audio').paused;
    stopRecord();
    if(again)return; // Tapping the record that is playing stops it.
    const source=Site.stageClip?.(records[n-1]);
    if(!source)return;
    const song=new Audio(source);
    $('#audio').pause();
    spin={n,song,resume};
    song.onended=song.onerror=()=>{if(spin?.song===song)stopRecord();};
    song.play().catch(()=>{if(spin?.song===song)stopRecord();});
    box.querySelector('.rift-slots [data-record="'+n+'"]')?.classList.add('spinning');
  }
  function tickets(next){
    // The stubs give only the running number; the slots are named after the rounds.
    show({title:'第二件 · 钢琴：放不出声的唱片',who:'票根',words:'每张票根上印着第几场，还有那一场唱的歌。场次是按演出的先后排的。',away:explore,
      letterText:shuffled.map(i=>'第 '+(i+1)+' 场　《'+records[i].title+'》').join('\n'),
      options:[[next?'按顺序放回唱片':'回到唱片盒',next||(()=>openPuzzle('piano',piano.make(piano.solved)))]]});
  }
  // The ticket stubs under the records: two concerts and the birthday fan meeting.
  const stubs=()=>[['2025.11.01','《瑶光七遇·生日奇旅》见面会'],
    ...items.filter(it=>it.sec==='concert'&&it.title.includes('演唱会')).map(it=>[it.date,it.title])]
    .sort((a,b)=>a[0].localeCompare(b[0]));
  function readStages(){
    show({title:'唱片盒',who:'琴凳',words:'唱针落下，就是那一场舞台。盒子底下还压着三张票根。',away:explore,
      puzzle(node){
        node.className='rift-reader';
        const row=el('div','rift-shelf');
        records.forEach((it,i)=>row.append(button(rounds[i]+' · '+it.title,()=>Site.openRecord(it),'rift-book rift-sleeve')));
        node.append(el('h3',null,'乘风 2026 · 十首舞台'),row);
        const shelf=el('div','rift-shelf');
        for(const [day,name] of stubs())shelf.append(el('span','rift-stub',day+'　'+name));
        node.append(el('h3',null,'票根'),shelf);
      },
      options:[['盖上琴凳',explore]]});
  }
  const piano={
    intro:next=>tell('第二件 · 钢琴：放不出声的唱片','records',[
      ['104光年','掀开琴凳，里面是一盒黑胶唱片和一沓票根。唱片放上唱机，只有沙沙声。'],
      ['我','唱片是好的，可就是没有声音。'],
      ['来客','顺序乱了吧？盒子里还夹着票根。']
    ],()=>tickets(next),'看看票根'),
    make(solved){
      piano.solved=solved;
      for(let n=1;n<=records.length;n++)new Image().src=label(n); // No blank label while a photo loads.
      let chosen=0;
      const make=()=>({title:'第二件 · 钢琴 · 唱片盒',who:'唱片盒',words:'先点一张唱片，再点它该放的格子。',
        puzzle(node){
          node.className='rift-records';
          const grid=el('ol','rift-slots'),tray=el('div','rift-tray');
          const placed=slots();
          placed.forEach((n,i)=>{
            const slot=button(n?records[n-1].title:'',()=>{
              if(n){playRecord(n);return;}
              if(!chosen){text().textContent='先从下面挑一张唱片。';return;}
              if(chosen===i+1){
                const record=chosen;
                placed[i]=chosen;chosen=0;save();
                if(placed.every(Boolean))solved();else openPuzzle('piano',make);
                playRecord(record);
              }else{chosen=0;wrong('piano',slot,make);tray.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));}
            },n?'filled'+(spin?.n===n?' spinning':''):'',n?rounds[i]+'，已放《'+records[n-1].title+'》，点一下听这一段':rounds[i]+'，空的');
            slot.dataset.slot=i+1;
            if(n)slot.dataset.record=n;
            const cell=el('li');cell.append(el('span','rift-round',rounds[i]),slot);grid.append(cell);
            // A placed record shows that stage's photo on its label.
            if(n){slot.textContent='';slot.append(vinyl(n));slot.title=records[n-1].title;}
          });
          for(const n of order.filter(n=>!placed.includes(n))){
            const disc=button(records[n-1].title,()=>{
              chosen=n;
              tray.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===disc)));
            },'rift-disc','唱片《'+records[n-1].title+'》');
            disc.setAttribute('aria-pressed','false');
            tray.append(disc);
          }
          node.append(grid,tray);
        },
        options:[['看看票根',()=>tickets()]]});
      return make;
    },
    outro:next=>tell('第二件 · 钢琴：放不出声的唱片','piano',[
      ['104光年','最后一张归位。唱针落下，前奏响了。','听一听',()=>[523.25,659.25,783.99].forEach((hz,i)=>pianoNote(hz,i*.18))],
      ['我','我第一次听这首，是在……'],
      ['104光年','另一张沙发上，另一个自己举着手机。',null,null,{prop:'den'}],
      ['回忆里的我','再放一遍！这段我要录下来！',null,null,{prop:'den'}],
      ['我','是在另一张沙发上。我自己的那张。',null,null,{prop:null}],
      ['来客','你自己的？',null,null,{prop:null}],
      ['我','嗯……我原来住的地方，好像也有一张黑色沙发。',null,null,{prop:null}]
    ],next),
    reward:'唱片又能放了。琴凳里的唱片盒可以随时打开。',
    reader:['打开唱片盒',readStages]
  };

  // 电视柜
  const tapes=[
    {date:'04.02',m:4,d:2,half:'《乘风……》',answer:'《乘风2026》',choices:['《是姐姐呀》','《乘风2026》','《娜就聊姐姐》','《我们的宿舍》']},
    {date:'07.30',m:7,d:30,half:'《九……》',answer:'《九门》',choices:['《灼华录》','《我家那闺女2026》','《九门》','和平精英刺激之夜']},
    {date:'10.17',m:10,d:17,half:'《星河回响……》',answer:'《星河回响演唱会》绍兴站',choices:['《星河回响演唱会》佛山站','《星河回响演唱会》绍兴站','《瑶光七遇·生日奇旅》见面会','文荣奖']}
  ];
  const fixedTapes=()=>state.progress.tv??=[];
  function tapeView(tape){
    const make=()=>({title:'第三件 · 电视柜 · 录像带',who:'录像带 '+tape.date,
      words:'标签上只剩「'+tape.half+'」。背面写着「'+tape.date+'」。',
      puzzle(node){
        node.className='rift-choices';
        for(const name of tape.choices){
          const pick=button(name,()=>{
            if(name!==tape.answer){wrong('tv',pick,make);return;}
            fixedTapes().push(tape.date);save();pianoNote(659.25);
            if(fixedTapes().length===tapes.length)tv.solved();
            else show({title:'第三件 · 电视柜',who:'我',words:'是这个。',options:[['看下一盘',()=>openPuzzle('tv',tv.make(tv.solved))]],away:explore});
          });
          node.append(pick);
        }
      },
      options:[['去看挂历',()=>day(tape,make)],['换一盘',()=>openPuzzle('tv',tv.make(tv.solved))]]});
    openPuzzle('tv',make);
  }
  function day(tape,make){
    const entries=months[tape.m-1].days[tape.d-1][2].map(([,event])=>'· '+event);
    show({title:'挂历 · '+tape.m+' 月 '+tape.d+' 日',who:'挂历',words:'挂历翻到这一天，当天的记录亮了起来。',
      letterText:tape.m+' 月 '+tape.d+' 日\n\n'+entries.join('\n'),away:explore,
      options:[['回到录像带',()=>openPuzzle('tv',make)]]});
  }
  function readTapes(){
    show({title:'电视柜 · 录像带',who:'电视柜',words:'每一盘都贴好了标签。点一盘，放给电视看。',away:explore,
      puzzle(node){
        node.className='rift-reader';
        for(const [name,sec] of [['综艺',['variety']],['晚会',['gala']]]){
          node.append(el('h3',null,name));
          const row=el('div','rift-shelf');
          for(const it of items.filter(it=>sec.includes(it.sec)).sort((a,b)=>a.date.localeCompare(b.date)))
            row.append(button(it.date+'　'+it.title,()=>Site.openRecord(it),'rift-book rift-tape'));
          node.append(row);
        }
      },
      options:[['关上电视柜',explore]]});
  }
  const tv={
    intro:next=>tell('第三件 · 电视柜：雪花屏','tv',[
      ['104光年','电视上只有雪花。拉开电视柜，里面一排录像带，其中三盘的标签只剩半截。'],
      ['来客','「《九……》」，后面看不清了。'],
      ['104光年','三盘录像带翻过来，背面各写着一个日期：04.02、07.30、10.17。'],
      ['我','挂历上记着日子，对一对就知道了。']
    ],next,'看看录像带'),
    make(solved){
      tv.solved=solved;
      return ()=>({title:'第三件 · 电视柜 · 录像带',who:'录像带',words:'三盘录像带。挑一盘，看看背面的日期。',
        puzzle(node){
          node.className='rift-choices tapes';
          for(const tape of tapes){
            const ok=fixedTapes().includes(tape.date);
            const item=button((ok?tape.answer:tape.half)+'　'+tape.date,()=>ok?null:tapeView(tape),ok?'done':'',
              ok?'录像带 '+tape.date+'，已补全为'+tape.answer:'录像带 '+tape.date+'，标签只剩'+tape.half);
            node.append(item);
          }
        },
        options:[]});
    },
    outro:next=>tell('第三件 · 电视柜：雪花屏','tv',[
      ['来客','三盘都对上了！',null,null,{prop:null}],
      ['104光年','第一盘录像带推进去。雪花散开，画面亮了。',null,null,{prop:'tvon'}],
      ['我','是她！她在笑……',null,null,{prop:'tvon'}],
      ['104光年','一盘接一盘。屏幕上闪过一间客厅，客厅里有一张黑色沙发。',null,null,{prop:'tvsofa'}],
      ['我','……',null,null,{prop:'tvsofa'}],
      ['我','电视里的沙发，和我身后这张，一模一样。',null,null,{prop:'tvsofa'}],
      ['104光年','你慢慢回过头。沙发上，还留着一个浅浅的窝。',null,null,{prop:null}],
      ['来客','（小声）……原来是这样啊。',null,null,{prop:null}],
      ['我','嘘。别说出来。',null,null,{prop:null}],
      ['来客','嗯，不说。',null,null,{prop:null}],
      ['我','那我们动作轻一点。别把东西弄乱了。',null,null,{prop:null}]
    ],next),
    reward:'电视又有画面了。电视柜里的录像带都贴好了标签。',
    reader:['看看录像带',readTapes]
  };

  // 电子相框. The jigsaw is her birthday photo shoot.
  const photo='assets/story/frame-photo.jpg';
  function birthday(node){
    node.className='rift-poster wide';
    const img=el('img');img.src=Site.asset(photo);img.alt='她的生日写真：对着蛋糕上的小蜡烛笑';
    node.append(img);
  }
  function tiles(){
    if(!state.progress.frame){state.progress.frame=[8,2,6,4,0,1,3,7,5];save();}
    return state.progress.frame;
  }
  // The jujubes on the little round table by the frame: 东阿阿胶's 阿胶枣, one of her endorsements.
  function jujubes(node){
    node.className='rift-jujube';
    const fruit=[[58,62,-20],[96,48,14],[132,66,-6],[78,92,30],[118,96,-28],[158,88,10],[150,40,-34]];
    node.innerHTML='<svg viewBox="0 0 220 140" role="img" aria-label="小圆桌上散着的大枣">'+
      '<defs><radialGradient id="rift-zao" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e2604a"/>'+
      '<stop offset=".55" stop-color="#a8261f"/><stop offset="1" stop-color="#5e1210"/></radialGradient></defs>'+
      '<ellipse cx="110" cy="84" rx="104" ry="46" fill="#e9d2a6"/><ellipse cx="110" cy="78" rx="104" ry="46" fill="#f7e6c1"/>'+
      '<ellipse cx="110" cy="78" rx="92" ry="38" fill="none" stroke="#e1c590" stroke-width="2"/>'+
      fruit.map(([x,y,r])=>'<g transform="translate('+x+' '+y+') rotate('+r+')">'+
        '<ellipse rx="17" ry="11" fill="url(#rift-zao)"/>'+
        '<path d="M-10 -3q5 3 10 0t10 1M-8 4q6-2 12 1" fill="none" stroke="#5e1210" stroke-width="1.4" opacity=".55"/>'+
        '<ellipse cx="-6" cy="-5" rx="5" ry="2.2" fill="#fff" opacity=".35"/><circle cx="16" r="1.8" fill="#6b4a1f"/></g>').join('')+
      '</svg>';
  }
  // The endorsement album under the bag: every poster, oldest first, like a photo book.
  function album(node){
    node.className='rift-album';
    const posters=items.filter(it=>it.sec==='endorse').sort((a,b)=>a.date.localeCompare(b.date));
    const pages=el('div','rift-album-pages');
    pages.tabIndex=0;pages.setAttribute('aria-label','代言合集，可以滚动翻看');
    for(const it of posters){
      const card=gameOnly?el('figure'):button('',()=>Site.openRecord(it),null,it.date+'，'+it.title+'，'+it.sub);
      const img=el('img');img.src=Site.asset(it.img);img.alt=it.title+'官宣海报';img.decoding='async';
      card.append(img,el('small',null,it.date.slice(5).replace('.','/')+'　'+it.title));
      pages.append(card);
    }
    node.append(el('p','rift-album-note','代言合集 · 2026　'+posters.length+' 张　上下滑动翻看'),pages);
  }
  function readAlbum(){
    show({title:'代言合集',who:'相框旁边的相册',words:'一页一页，都是她拍过的代言照片。点一张可以看大图。',puzzle:album,away:explore,
      options:[['合上相册',explore]]});
  }
  const frame={
    intro:next=>tell('第四件 · 相框：相框里的陌生人','shards',[
      ['104光年','电子相框里是一张看不清脸的照片，碎成了九块，还在慢慢挪动。旁边的收藏夹里，还是之前看过的那几段录像：初雪、第二场雪、送给七仔的心。'],
      ['我','这里本来不是这张。']
    ],next,'拼回原样'),
    make(solved){
      frame.solved=solved;
      let picked=-1;
      const make=()=>({title:'第四件 · 相框 · 拼图',who:'电子相框',words:'点两块，交换位置。拼对的那块会亮起来。',
        puzzle(node){
          node.className='rift-jigsaw';
          const order=tiles(),src=Site.asset(photo);
          order.forEach((tile,i)=>{
            const fixed=tile===i;
            const piece=button('',()=>{
              if(fixed)return;
              if(picked<0){picked=i;piece.setAttribute('aria-pressed','true');return;}
              if(picked===i){picked=-1;piece.setAttribute('aria-pressed','false');return;}
              [order[picked],order[i]]=[order[i],order[picked]];
              const hit=order[picked]===picked||order[i]===i;
              picked=-1;save();
              if(hit)pianoNote(880);
              if(order.every((t,j)=>t===j))solved();else openPuzzle('frame',make);
            },(fixed?'fixed':'')+(tile===4?' glow':''),'第 '+(i+1)+' 格'+(fixed?'，已拼对':''));
            piece.style.backgroundImage='url("'+src+'")';
            piece.style.backgroundPosition=(tile%3)*50+'% '+Math.floor(tile/3)*50+'%';
            if(fixed)piece.disabled=true;
            node.append(piece);
          });
        },
        options:[]});
      return make;
    },
    outro:next=>tell('第四件 · 相框：相框里的陌生人',null,[
      ['104光年','最后一块拼上。照片里，她对着蛋糕上的小蜡烛，弯着眼睛笑。',null,null,{puzzle:birthday}],
      ['我','是她的生日写真。',null,null,{puzzle:birthday}],
      ['来客','蜡烛还亮着呢，像是刚许完愿。',null,null,{puzzle:birthday}],
      ['我','不知道她许了什么愿。……希望都能实现。',null,null,{puzzle:birthday}],
      ['104光年','相框旁边的小圆桌上，散着一把红红的大枣，袋子还敞着口。','尝一颗',null,{prop:null,puzzle:jujubes}],
      ['我','……好甜！软软糯糯的，真好吃。',null,null,{prop:null,puzzle:jujubes}],
      ['来客','袋子上写着「阿胶枣」。这不是她代言的那个吗？',null,null,{prop:null}],
      ['104光年','枣袋子底下，压着一本厚厚的相册。封面上写着：代言合集。','翻开相册',null,{prop:null}],
      ['104光年','一页一页，都是她拍过的代言照片。',null,null,{prop:null,puzzle:album}],
      ['我','她拍过的那些海报，原来都被好好收在这里了。',null,null,{prop:null,puzzle:album}],
      ['来客','幸好，一张都没少。'],
      ['我','那就让它们好好待在这儿。'],
      ['我','收藏夹里那几段是我的录像，跟着我的手机一起掉进来的。我拷回手机里，相框还给她。'],
      ['104光年','收藏夹空了。相框里只剩她的照片，一张一张慢慢换。']
    ],next),
    reward:'收藏夹清空了，三段录像已经拷回你的手机。相框旁边的小圆桌上，那本代言合集可以随时翻看。',
    reader:['翻开代言合集',readAlbum]
  };

  // 挂历. Once 31 is back, the whole year is there: the site's twelve 瑶七日历 pages, to scroll through.
  function year(node){
    node.className='rift-year';
    const pages=el('div','rift-year-pages');
    pages.tabIndex=0;pages.setAttribute('aria-label','2026 瑶七日历，可以滚动翻看');
    for(const m of months){
      const img=el('img');img.src=Site.asset(m.image);img.alt='2026 年 '+m.month+' 月瑶七日历';
      img.decoding='async';
      pages.append(img);
    }
    node.append(el('p','rift-album-note','2026 瑶七日历 · 一月到十二月　上下滑动翻看'),pages);
  }
  function readYear(){
    show({title:'挂历 · 2026',who:'瑶七日历',words:'整本挂历都回来了。一月到十二月，每一格都写得满满的。',puzzle:year,away:explore,
      options:[!gameOnly&&['翻到 10 月 31 日',()=>{navigate('calendar');Site.openDate(10,31);}],['合上挂历',explore]].filter(Boolean)});
  }
  const written=()=>state.progress.calendar??='';
  const calendar={
    intro:next=>tell('第五件 · 挂历：不见了的十月三十一日','calendar',[
      ['104光年','挂历翻到十月。30 日后面，直接就是 11 月 1 日。'],
      ['我',date()==='10 月 31 日'?'刚才明明还画着红心的……三十一号呢？':'三十一号呢？'],
      ['来客','被撕掉了？'],
      ['我','不是撕的。是被拖走了……就像进度条一样。'],
      ['来客','你还记得那天是什么日子吗？'],
      ['我','记得。我怎么会不记得。']
    ],next,'补上那一天'),
    make(solved){
      calendar.solved=solved;
      const make=()=>({title:'第五件 · 挂历 · 十月',who:'挂历',words:'点那一格空白，用红笔写上一个日子。',
        puzzle(node){
          node.className='rift-month';
          const grid=el('div','rift-days');
          for(const name of '日一二三四五六')grid.append(el('b',null,name));
          // Sunday-first grid: 2026-10-01 is a Thursday.
          const offset=new Date(2026,9,1).getDay();
          for(let i=0;i<offset;i++)grid.append(el('span'));
          for(let d=1;d<=30;d++)grid.append(el('span',null,String(d)));
          const gap=el('output','rift-gap',written()||'　');
          gap.setAttribute('aria-label','空白的一格');
          grid.append(gap);
          const pad=el('div','rift-pad');
          for(const n of [1,2,3,4,5,6,7,8,9,0])pad.append(button(String(n),()=>{
            state.progress.calendar=(written()+n).slice(-2);gap.textContent=state.progress.calendar;
          }));
          pad.append(button('擦掉',()=>{state.progress.calendar='';gap.textContent='　';}),
            button('写上',()=>{
              if(written()==='31'){save();solved();}
              else{state.progress.calendar='';gap.textContent='　';wrong('calendar',gap,make);}
            },'write'));
          node.append(grid,pad);
        },
        options:[]});
      return make;
    },
    outro:next=>tell('第五件 · 挂历：不见了的十月三十一日','calendar',[
      ['104光年','你用红笔在空白处写下「31」。纸面颤了一下，长出了一整天的格子，上面画着一颗心。',null,null,{prop:'birthday'}],
      ['我','瑶瑶，生日快乐。',null,null,{prop:'birthday'}],
      ['104光年','挂历不再缺页了。一月到十二月，整本 2026 都回来了。',null,null,{prop:null,puzzle:year}],
      ['我','一月、二月、三月……每个月的格子都写得满满的。',null,null,{prop:null,puzzle:year}],
      ['我','拍摄、彩排、上课、赶路……她的 2026，真的好忙啊。',null,null,{prop:null,puzzle:year}],
      ['来客','好多天连轴转，飞来飞去的。',null,null,{prop:null}],
      ['我','希望她以后可以好好休息。多睡一会儿，按时吃饭。',null,null,{prop:null}],
      ['104光年',state.hubu?'门口，小呼的耳朵竖了起来。':'卧室里传来小呼跳下床的声音。',null,null,{prop:'birthday'}],
      ['104光年','挂历背面出现一行字，也是自己的笔迹：「生日那天的数字，能打开最高的那扇门。」',null,null,{prop:'birthday'}]
    ],next),
    reward:'10 月 31 日回来了，整本 2026 挂历也可以翻看了。挂历背面，还多了一行字。',
    reader:['翻看 2026 挂历',readYear]
  };

  // 书架顶层
  function cabinet(node){
    node.className='rift-cabinet';
    // Wins only. Each cup is labelled with its award; nominations stay on the site's award page.
    const awards=items.filter(it=>it.sec==='award'&&!it.title.includes('（提名）')).sort((a,b)=>a.date.localeCompare(b.date));
    for(const it of awards){
      const [event,prize]=it.title.split(' · ');
      const cup=button(prize||event,()=>{
        if(!Site.playAward(it.date))show({title:'奖杯柜',who:prize||event,words:event+'\n'+it.date+(it.sub?'\n'+it.sub:''),options:[['放回去',readAwards]],away:explore});
      },'cup'+(it.date==='2026.10.31'?' lit':''),it.date+'，'+it.title);
      node.append(cup);
    }
    for(let i=0;i<3;i++)node.append(el('span','empty'));
  }
  function readAwards(){
    show({title:'书架顶层 · 奖杯柜',who:'奖杯柜',words:'一座奖杯，一个奖。最后还空着三格。',puzzle:cabinet,away:explore,
      options:[['关上玻璃门',explore]]});
  }
  const top={
    intro:next=>tell('第六件 · 书架顶层：最高的那扇门','glass',[
      ['104光年','书架最上面出现了一扇玻璃门。锁上是四个空格。']
    ],next,'输入密码'),
    make:solved=>lockView('top','1031','四位数字。想想挂历背面那行字。',solved),
    outro:next=>tell('第六件 · 书架顶层：最高的那扇门',null,[
      ['我','一〇三一。'],
      ['104光年','玻璃门开了。里面是一排奖杯，还空着好几格。',null,null,{puzzle:cabinet}],
      ['104光年','最后放进去的那座奖杯亮着，底座上刻着「年度闪耀演员　2026.10.31」。',null,null,{puzzle:cabinet}],
      ['来客','一〇三一……就是刚才的密码！'],
      ['我','她生日那天，大家也送了她一份礼物。','看看那天',()=>Site.playAward('2026.10.31')],
      ['我','原来那天，她是这样过的。真好。'],
      ['我','原来最上面这层，放的是这些年大家给她的认可。'],
      ['来客','还空着好几格呢。'],
      ['我','空着好呀，留给以后。']
    ],next),
    reward:'六处都校准了。墙上的钟，又停了一下。',
    reader:['打开奖杯柜',readAwards]
  };

  const flows={drawer,piano,tv,frame,calendar,top};
  const solveNow={
    drawer:()=>{dial.drawer=[2,0,1,5];openPuzzle('drawer',drawer.make(drawer.solved));},
    top:()=>{dial.top=[1,0,3,1];openPuzzle('top',top.make(top.solved));},
    piano:()=>{state.progress.piano=[1,2,3,4,5,6,7,8,9,10];save();piano.solved();},
    tv:()=>{state.progress.tv=tapes.map(t=>t.date);save();tv.solved();},
    frame:()=>{state.progress.frame=[0,1,2,3,4,5,6,7,8];save();frame.solved();},
    calendar:()=>{state.progress.calendar='31';openPuzzle('calendar',calendar.make(calendar.solved));}
  };
  function calibrate(point,after=explore){
    state.points[point.id]='done';save();update();
    pianoNote(1046.5);pianoNote(1318.5,.12);
    let words=flows[point.id].reward;
    if(point.id!=='top'&&count()===4&&!state.hubu)words+='\n卧室那边传来一阵小跑声。小呼跑到玄关，趴下了。';
    if(point.id!=='top'&&firstFive())words+='\n书架最上面，亮起了一扇玻璃门。';
    show({title:'紊乱点 '+count()+' / 6　已校准',who:'✦  '+point.name,words,prop:'memory',
      options:[[point.id==='top'?'……':'继续  ›',after]]});
  }
  function play(point,replay=false){
    const flow=flows[point.id];
    const finish=()=>flow.outro(replay?explore:()=>calibrate(point,point.id==='top'?remember:explore));
    if(replay){flow.intro(finish);return;}
    const start=()=>{
      const make=flow.make(finish);
      flow.solved=finish;
      openPuzzle(point.id,make);
    };
    flow.intro(start);
  }
  function revisit(point){
    const flow=flows[point.id];
    show({title,who:point.name,words:'这里已经不闪了。还想再看一次吗？',
      options:[['重温这段',()=>play(point,true)],!gameOnly&&flow.reader,!gameOnly&&['看看原页面',()=>navigate(point.section)],['继续探索',explore]]});
  }

  // 小呼 waits by the door once four pieces are fixed.
  function door(){
    if(count()<4)return say('门牌上的名字，快递单上的名字，都是一小团雪花。看不清。');
    if(state.hubu)return say('小呼还趴在门口，下巴搁在爪子上，一直盯着门。','104光年');
    tell('插曲 · 门口的小呼','hubu',[
      ['104光年','小呼趴在门口，下巴搁在爪子上，一直盯着门。'],
      ['我','小呼，你在等谁呀？'],
      ['104光年','小呼尾巴轻轻摇了两下，没有回头。'],
      ['来客','鞋柜里那双旧拖鞋，不是你的尺码吧？'],
      ['我','不是。我们是来做客的。','摸摸小呼'],
      ['104光年','小呼的尾巴又摇了两下，还是没有起身。']
    ],()=>{state.hubu=true;save();explore();});
  }

  function prologue(){
    state.started=true;save();
    tell('第二幕 · 序　不是梦',null,[
      ['104光年','门在身后合上。客厅的灯闪了一下。墙上的钟，往回走了十秒。',null,null,{prop:'clock',effect:'clock'}],
      ['来客','你刚刚……看到了吗？'],
      ['我','看到了。钟在倒着走。'],
      ['104光年','书架、钢琴、电视柜、相框和挂历上，都浮起一层细细的雪花，像信号不好的电视。',null,null,{prop:'static'}],
      ['我','原来刚才……不是梦啊。'],
      ['来客','那我们现在是在哪儿？'],
      ['我','不知道。可这间屋子，我闭着眼都知道灯在哪儿。'],
      ['来客','你看书架，抽屉一闪一闪的。上面还夹着东西。']
    ],()=>{explore();walk('works');},'去看看书架');
  }

  // 我想起来了 → 终章 → 另一边
  function remember(){
    room.classList.remove('rift-empty');room.classList.add('rift-pair');
    tell('第二幕 · 我想起来了',null,cast([
      ['104光年','六件家具同时亮起来。屋里的雪花一下子全散了。墙上的钟停了一下，又往回走了十秒。',null,null,{prop:'clock',effect:'clock'}],
      ['红相册','红相册自己翻到了最后一页。那张白白的照片慢慢显出了画面：两个人站在一起，各举着一支粉色应援棒。',null,null,{cheer:{pair:true,lit:true}}],
      ['来客','这……不是我们吗？'],
      ['我','原来这张照片，一直在等我们来。'],
      ['104光年','另一间小屋，另一张黑色沙发。日期是'+date()+'。手机上，舞台正放到她转身笑的那一下。',null,null,{prop:'den'}],
      ['回忆里的我','再一次……就再看一次。要是能一直停在这十秒就好了。',null,null,{prop:'den'}],
      ['104光年','进度条被拖得太用力了。屏幕上，裂开一道细细的光。',null,null,{prop:'den',effect:'crack'}],
      ['我','我想起来了。'],
      ['我','我不是这里的人。我是从自己那间小屋里，掉进来的。'],
      ['我','白页的书，没声音的唱片，这些雪花……都是我把进度条拖得太用力，弄乱的。'],
      ['我','「104光年」是我给自己那间小屋起的名字。信、应援棒、白兔，还有相框里那几段录像，都是跟着我一起掉进来的。所以我才把两间屋子记混了。'],
      ['来客','我也是。我也在倒那十秒。'],
      ['我','所以你敲门的时候，问「这里是104光年吗」。'],
      ['来客','门上亮着这几个字。我就想，里面一定也有一个七仔。']
    ]),finale);
  }
  function keypad(){
    for(let i=0;i<4;i++)pianoNote(1975.5,.05+i*.24);
  }
  function finale(){
    keypad();
    tell('终章 · 灯亮着',null,cast([
      ['104光年','门外，传来密码锁按键的声音。嘀、嘀、嘀、嘀。'],
      ['来客','……有人回来了。'],
      ['我','雪花都修好了。这里要变回真正的家了。'],
      ['我','我们该走啦。']
    ]),pack,'收拾一下');
  }
  function pack(){
    tell('终章 · 灯亮着',null,cast([
      ['104光年','你把自己带来的东西一样样收好：信、红相册，还有白兔。两支应援棒，一人一支。别人的东西，一样都没碰。',null,null,{prop:'album'}],
      ['来客','餐桌上那摞明信片呢？不带走吗？'],
      ['我','不带。它们还没寄出去呢。总有一天，会一张一张寄到七仔手里的。'],
      ['104光年','你最后抱起红相册，一张纸从夹层里滑出来，飘到了地上。',null,null,{prop:'sheet'}],
      ['来客','掉东西了。'],
      ['104光年','你捡起来。纸上的标题，是她的名字。',null,null,{prop:'sheet'}],
      ['我','这张……是老师写的那张。我第一次认识她，就是读的这一页。'],
      ['来客','你一直夹在相册里？']
    ]),()=>{
      const [who,words,,,insert]=cast([['我','嗯。从那天起，一直夹着。']])[0];
      show({title:'终章 · 灯亮着',who,words,...insert,options:[['读一读',readSheet],['先收好',tuck]]});
    });
  }
  function readSheet(){
    const bio=items.find(it=>it.sec==='bio')?.title||'';
    show({title:'人物介绍',who:'夹在相册里的那张纸',words:'纸已经有点旧了，折痕压得很平。',letterText:'陈瑶\n\n'+bio,
      options:[['读完了',()=>tell('终章 · 灯亮着',null,cast([
        ['我','第一次读的时候，她还只是纸上的几行字。'],
        ['我','现在，我能一行一行，说出后面的故事了。']
      ]),tuck)]]});
  }
  function tuck(){
    tell('终章 · 灯亮着',null,cast([
      ['104光年','你把纸夹回相册，抱紧了。'],
      ['来客','灯呢？'],
      ['我','灯留着。'],
      ['104光年','门口的地上亮起一道裂缝。你回头看了这间屋子最后一眼。',null,null,{prop:'crack'}],
      ['我','打扰啦。谢谢你，让我们待了这么久。'],
      ['104光年','两个人走进裂缝。',null,null,{prop:'crack',effect:'crack'}]
    ]),empty);
  }
  function empty(){
    room.classList.remove('rift-pair');room.classList.add('rift-empty');
    playEnding();
    tell('终章 · 灯亮着',null,[
      ['104光年','空无一人的客厅，灯亮着。小呼抬起头，朝门口跑了过去。门没有打开。'],
      ['104光年','她回来的时候，灯是亮的。'],
      ['104光年','沙发上方那幅长卷里，每一个她都还在。']
    ],otherSide);
  }
  function phone(smile){
    return canvas=>{
      if(!document.contains(canvas))return null;
      const video=document.createElement('video');
      video.muted=true;video.playsInline=true;
      let timer=0;
      video.onloadedmetadata=()=>{
        video.currentTime=24.77;
        if(smile&&!Site.reduced.matches)video.play().catch(()=>{});
        else if(smile)video.currentTime=25.9;
      };
      video.src=Site.asset('assets/story/ten-seconds.mp4');
      function draw(){
        paintMemento(canvas,'handset');
        if(video.readyState>=2)canvas.getContext('2d').drawImage(video,23,17,58,33);
        if(video.currentTime>=26.6)video.pause();
        timer=setTimeout(draw,90);
      }
      draw();
      return ()=>{clearTimeout(timer);video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();};
    };
  }
  function otherSide(){
    room.classList.remove('rift-empty');
    tell('另一边',null,[
      ['104光年','你在自己小屋的黑色沙发上醒过来，白兔还在怀里。手机亮着：'+date()+'。',null,null,{prop:'den'}],
      ['104光年','红相册摊在腿上，那张纸还夹在里面。',null,null,{prop:'den'}],
      ['104光年','视频的进度条，停在她转身的前一秒。',null,null,{prop:'handset',animate:phone(false)}],
      ['我','这一次，我不往回拖了。',null,null,{prop:'handset',animate:phone(false)}],
      ['104光年','她转过身，笑了。',null,null,{prop:'handset',animate:phone(true)}],
      ['104光年','屏幕上方弹出一条新消息：「你也是七仔吗？」',null,null,{prop:'handset',animate:phone(true)}],
      ['我','是呀。']
    ],ending);
  }
  function ending(){
    if(!state.finished){state.finished=true;save();}
    $('#act-credits small').textContent='第二幕　完';
    show({title:'醒在104光年 · 第二幕 · 完',ending:true,who:'104光年',words:'醒在104光年　完',
      options:[['回到104光年',()=>navigate('room')],['再看一遍',()=>{swap=false;stopMusic?.();remember();}],
        ['换到来客视角',()=>{swap=true;stopMusic?.();remember();}],['重玩第二幕',()=>replay(ending)],['从头再玩一遍',()=>startOver(ending)]]});
  }
  // Only the second act starts over: the six pieces scramble again, the first act stays finished.
  function replay(back){
    show({title:'重玩第二幕',who:'104光年',
      words:'第二幕的进度会清空，六处紊乱点和谜题重新出现，从「灯亮着」的开头再走一遍。\n第一幕的进度、你的昵称和形象都会留着。',
      options:[['重新开始第二幕',()=>{
        stopMusic?.();stopRecord();swap=false;forced=null;
        for(const id in tries)delete tries[id];
        for(const id in opened)delete opened[id];
        state=blank();save();
        room.classList.remove('rift-empty','rift-calm');
        navigate('story'); // Back to the living room, where the second act opens.
      }],['先不了',back]]});
  }
  // Clears both acts after a confirmation. The nickname, face and saved letters stay.
  function startOver(back){
    show({title:'从头再玩一遍',who:'104光年',
      words:'两幕的进度都会清空，从黑色沙发上醒来，重新开始。谜题也会重新出现。\n你的昵称、形象和写过的信都会留着。',
      options:[['从头开始',()=>{stopMusic?.();swap=false;state=blank();save();kit.restartAll();}],['先不了',back]]});
  }
  // 《大眠》 plays under the empty room. Add the 128 kbps file, then set its path here.
  const endingSong='';
  function playEnding(){
    stopMusic?.();
    if(!endingSong)return;
    let song;
    try{song=new Audio(Site.asset(endingSong));}
    catch{return;} // The single offline file leaves the song out.
    const music=$('#audio');
    if(!music.paused)music.pause();
    song.volume=0;
    let level=0;
    const fade=setInterval(()=>{level=Math.min(.55,level+.05);song.volume=level;if(level>=.55)clearInterval(fade);},250);
    song.onerror=()=>stopMusic?.();
    song.play().catch(()=>{});
    stopMusic=()=>{clearInterval(fade);song.onerror=null;song.pause();song.removeAttribute('src');song.load();stopMusic=null;};
  }

  // The wall scroll stays still while everything else flickers.
  function wall(){
    const unroll=()=>{
      show({title:'客厅 · 墙上的长卷',scroll:true,who:'墙上的长卷',words:'从这一头到那一头，都是她走过的路。左右滑动，看看这些熟悉的面孔。',
        options:[['继续  ›',explore]]});
      $('#dream-scroll div').scrollLeft=0;
    };
    if(state.gallerySeen){unroll();return;}
    state.gallerySeen=true;save();
    tell('客厅 · 墙上的长卷',null,[
      ['104光年','沙发上方挂着一条长长的长卷，是一张张剧照拼起来的，从左到右站着好多个她。整间屋子都在闪，只有它没有。'],
      ['来客','怎么就它没事？'],
      ['我','一张一张拼得这么牢，进度条也拖不散。']
    ],unroll,'先看看长卷');
  }

  function target(){
    const area=kit.area();
    if(area==='bedroom')return 'back';
    if(area==='dining')return 'room';
    if(state.finished)return null;
    if(count()>=4&&!state.hubu)return 'door';
    const next=points.slice(0,5).find(p=>!done(p.id));
    if(next)return next.place;
    return done('top')?null:'top';
  }
  const names={works:'书架',stage:'琴凳',tv:'电视柜',brands:'电子相框',calendar:'挂历',top:'书架顶层',
    about:'白兔玩偶',letters:'粉色信封',sofa:'黑色沙发',bedroom:'去卧室',dining:'去餐厅',back:'回客厅',room:'回客厅',
    bed:'小呼趴着的床',meal:'圆餐桌'};
  function update(){
    const goal=target(),calm=state.finished;
    const wallButton=$('#wall-scroll');
    wallButton.hidden=kit.area()!=='room';
    if(!wallButton.hidden)wallButton.style.backgroundImage='url("'+$('#dream-scroll img').src+'")';
    $('.visitor-tag span').textContent=nickname();
    $('#story-menu').hidden=$('#memory-book').hidden=false;
    const next=$('#next-clue');
    next.hidden=!goal;
    $('#memory-book').textContent=calm?'✦ 第二幕 · 已完成':'✦ 紊乱点 '+count()+' / 6';
    if(goal){
      next.textContent=(goal==='door'?'小呼':names[goal])+'  →';
      next.onclick=()=>walk(goal);
    }
    room.classList.toggle('rift-calm',!!calm);
    if(kit.area()==='room')Home.show('room');
    for(const p of places){
      const point=points.find(q=>q.place===p.id);
      const label=p.id==='door'?(count()>=4?'小呼':'玄关'):names[p.id]||p.label;
      const broken=point&&!done(point.id)&&!calm&&(point.id!=='top'||firstFive());
      const fixed=point&&done(point.id);
      const ready=p.id===goal;
      p.storyLabel=label;
      $('.place-label',p.button).textContent=(ready||broken?'✦ ':fixed?'✓ ':'')+label;
      p.button.setAttribute('aria-label',label+(broken?'（闪着雪花）':fixed?'，已校准':'')+(ready?'，当前线索':''));
      p.button.classList.remove('seen');
      p.button.classList.toggle('clue',ready);
      p.button.classList.toggle('remembered',!!fixed&&!ready);
      p.button.classList.toggle('rift-snow',!!broken);
    }
    $('#visitor').classList.remove('complete');
  }

  function visit(id){
    if(id==='bedroom'||id==='back'){navigate(id==='back'?'story':'story-bedroom',true);return;}
    if(id==='dining'||id==='room'){navigate(id==='dining'?'story-dining':'story',true);return;}
    const point=points.find(p=>p.place===id);
    if(point){
      if(done(point.id)){revisit(point);return;}
      if(point.id==='top'&&!firstFive()){say('玻璃门上一层雾，什么都看不清。好像还缺了几样东西。');return;}
      play(point);return;
    }
    if(id==='about'){
      show({title:'白兔怀里的小卡片',who:'人物介绍',prop:'rabbit',
        words:'陈瑶，10 月 31 日出生。2015 年，她在《无心法师》里饰演岳绮罗，让许多人记住了她。',options:[['继续  ›',explore]]});
      return;
    }
    if(id==='door'){door();return;}
    const lines={
      sofa:done('tv')?'你没有坐下，只是把靠垫扶正了。':'沙发上还留着一个浅浅的窝。',
      bed:done('tv')?'你在门口停了一下，没有进去。':'小呼趴在床上，眯着眼睛看你。',
      letters:'信是写给以后的我的。走的时候，要记得带上。',
      meal:'桌上还整整齐齐摆着两双筷子。'
    };
    say(lines[id]||'这里没有闪。先去看看还在闪的地方吧。');
  }

  function pause(previous){
    const resume=()=>previous?show(previous):kit.close();
    const rows=points.map(p=>done(p.id)?'✦ '+p.name+' · '+p.fixed:
      '◇ '+(p.id==='top'&&!firstFive()?'？？？':p.name+' · '+p.broken)).join('\n');
    show({title:'醒在104光年 · 第二幕',menu:true,resume,who:state.finished?'第二幕 · 已完成':'紊乱点 '+count()+' / 6',words:rows,
      options:[['继续故事',resume],['先自由玩',()=>navigate(kit.area())],['重温第一幕',kit.restart],
        ...(state.finished?[['重玩第二幕',()=>replay(()=>pause(previous))],['从头再玩一遍',()=>startOver(()=>pause(previous))]]:[]),
        ['回到门口',()=>navigate('welcome')],!gameOnly&&['浏览网站',()=>navigate('home')]]});
  }

  function enter(area){
    active=true;kit.enterArea(area);setRift(true);
    room.classList.add('rift-pair');
    if(forced?.play){const scene=forced.play;forced.play=null;update();scene();return;}
    if(!state.started){
      if(area!=='room'){navigate('story',true);return;}
      update();prologue();return;
    }
    explore();
  }
  function leave(){
    if(!active)return;
    stopRecord();
    active=false;clearTimeout(hintTimer);stopMusic?.();swap=false;
    setRift(false);
    room.classList.remove('rift-pair','rift-empty','rift-calm');
    for(const p of places)p.button.classList.remove('rift-snow');
    if(forced&&!/^#story(?:-dining|-bedroom)?$/.test(location.hash)){state=forced.original;forced=null;}
  }

  // Local preview only. Samples never touch the reader's progress.
  function picker(back){
    function sample(fixed,scene,extra={}){
      return ()=>{
        forced={original:state,play:scene};
        state={...blank(),started:true,...extra};
        for(const id of fixed)state.points[id]='done';
        navigate('story');
      };
    }
    const five=['drawer','piano','tv','frame','calendar'];
    const at=id=>()=>play(points.find(p=>p.id===id));
    show({title:'醒在104光年 · 第二幕',picker:true,menu:true,resume:back,who:'选段试看',
      words:'选段不会覆盖故事进度。想换一段，点「暂离」再选「回到门口」。',
      options:[['回到门口',back],['序',sample([],prologue,{started:false})],['书架抽屉',sample([],at('drawer'))],['琴凳',sample(['drawer'],at('piano'))],
        ['电视柜',sample(['drawer','piano'],at('tv'))],['电子相框',sample(['drawer','piano','tv'],at('frame'))],
        ['小呼',sample(['drawer','piano','tv','frame'],door)],['挂历',sample(['drawer','piano','tv','frame'],at('calendar'),{hubu:true})],
        ['书架顶层',sample(five,at('top'),{hubu:true})],['我想起来了',sample([...five,'top'],remember,{hubu:true})],
        ['终章',sample([...five,'top'],finale,{hubu:true})],['另一边',sample([...five,'top'],otherSide,{hubu:true})]]});
  }

  return {
    get active(){return active;},
    ready,
    pending:()=>ready()&&!state.finished,
    claims:()=>!!forced||!!kit.actOne().finished&&ready(),
    // The living-room TV shows static from the end of act one until the tapes are fixed.
    tvOn:()=>done('tv')||!!state.finished,
    entry:()=>state.started?'第二幕 · 灯亮着 · '+count()+'/6':'第二幕 · 灯亮着',
    enter,leave,update,visit,pause,wall,picker
  };
}

// Pixel props for the second act, on the same 104 × 72 grid as the keepsakes.
const riftProps={
  static({box,edge,snow,brown,sun,paper}){
    edge(6,8,22,56,brown);for(let y=14;y<60;y+=11)box(9,y,16,2,'#7b4630');
    edge(32,34,26,30,'#3b2a2c');box(35,52,20,4,paper);
    edge(62,16,30,20,'#262331');box(70,38,14,4,'#eee7dc');box(62,42,30,22,'#f4f0ea');
    edge(80,48,18,14,'#5b5359');edge(36,6,18,22,paper);box(36,6,18,5,'#ed6b75');
    snow(9,11,16,50);snow(35,37,20,14);snow(64,18,26,16);snow(82,50,14,10);snow(38,12,14,14);
    box(70,0,1,1,sun);
  },
  books({box,edge,brown,paper,sun,pink,snow}){
    edge(8,4,88,64,brown);
    for(const y of [8,28]){box(11,y+19,82,2,'#6d3a26');for(let i=0;i<11;i++)box(12+i*7,y,5,19,i%3?'#fffdf6':'#f2eee6');}
    snow(12,8,76,10);
    edge(28,48,48,17,'#c17a43');box(46,53,12,8,sun);box(50,51,4,3,'#7a5530');
    box(62,46,6,14,pink);box(63,48,4,1,paper);
  },
  shelf({box,edge,brown,sun}){
    edge(8,4,88,64,brown);
    const tones=['#c94f4f','#3d7e8c','#e5b35a','#6c4f9a','#2f6b4f','#d77a9b','#8a5a3b'];
    for(const y of [8,28]){box(11,y+19,82,2,'#6d3a26');for(let i=0;i<11;i++)box(12+i*7,y+(i%4===1?2:0),5,19-(i%4===1?2:0),tones[(i+y)%7]);}
    edge(28,48,48,17,'#c17a43');box(36,52,32,9,'#fff3cf');box(40,55,24,2,sun);
  },
  records({box,edge,oval,brown,paper,ink,pink}){
    edge(6,10,92,54,brown);box(9,13,86,48,'#4a2a22');
    for(let i=0;i<5;i++){oval(20+i*14,30,6,6,ink);oval(20+i*14,30,2,2,['#ed6b75','#ffcf5a','#6cc4b5','#b28ad8','#ff9a5c'][i]);}
    for(let i=0;i<5;i++){oval(20+i*14,48,6,6,ink);oval(20+i*14,48,2,2,['#9fd16b','#ffd5e0','#7ab3ff','#f7e27a','#e47d7d'][i]);}
    for(let i=0;i<3;i++){edge(78,14+i*7,18,8,paper,'#b78b5b');box(81,17+i*7,10,1,pink);}
  },
  tv({box,edge,snow,ink}){
    edge(12,4,80,50,ink);snow(16,8,72,42);box(26,56,52,12,'#f3efe8');box(26,56,52,2,'#d5cfc5');
    for(let i=0;i<5;i++)box(30+i*9,60,7,6,i===2?'#9c8f86':'#3c3438');
  },
  tvon({box,edge,ink,pink,sun,light,heart}){
    edge(12,4,80,50,ink);box(16,8,72,42,'#ffd7c4');box(16,38,72,12,'#f2b48c');
    box(44,16,16,22,'#5a2f2a');box(46,20,12,12,'#ffe1cf');box(48,26,2,2,ink);box(54,26,2,2,ink);box(50,30,4,1,pink);
    heart(74,16,pink);box(26,56,52,12,'#f3efe8');box(20,12,2,2,sun);box(84,44,2,2,light);
  },
  tvsofa({box,edge,ink}){
    edge(12,4,80,50,ink);box(16,8,72,42,'#c8b7a4');box(16,38,72,12,'#a58a73');
    box(30,24,44,12,'#1d1a22');box(26,30,8,14,'#26222c');box(70,30,8,14,'#26222c');box(32,36,40,6,'#2d2833');
    box(34,26,10,6,'#3a3440');box(26,56,52,12,'#f3efe8');
  },
  shards({box,edge}){
    edge(18,4,68,64,'#3a3240');
    const tones=['#8d7e92','#c9a6b8','#6f6a84','#b8b2c9','#e7c9d6','#7d8fa8','#a7a1b7','#d8b7c4','#958aa6'];
    for(let i=0;i<9;i++){const x=22+(i%3)*20+(i%2?1:-1),y=8+Math.floor(i/3)*19+(i%4===1?2:0);box(x,y,18,17,tones[(i*4)%9]);box(x,y,18,1,'#fff6');}
  },
  calendar({box,edge,paper,pink,ink}){
    edge(20,4,64,66,paper);box(22,6,60,10,pink);box(48,9,8,4,'#fff');
    for(let r=0;r<5;r++)for(let c=0;c<7;c++){
      const n=r*7+c-3;
      if(n<0||n>30)continue;
      if(n===30){for(let i=0;i<7;i+=2){box(24+c*8+i,20+r*9,1,1,ink);box(24+c*8+i,26+r*9,1,1,ink);}continue;}
      box(24+c*8,20+r*9,6,6,'#efdcc0');
    }
  },
  birthday({box,edge,paper,pink,heart}){
    edge(20,4,64,66,paper);box(22,6,60,10,pink);box(48,9,8,4,'#fff');
    for(let r=0;r<5;r++)for(let c=0;c<7;c++){
      const n=r*7+c-3;
      if(n<0||n>30)continue;
      box(24+c*8,20+r*9,6,6,n===30?'#ffd2d8':'#efdcc0');
    }
    heart(51,60,'#d62f4f');
  },
  glass({box,edge,brown,sun}){
    edge(6,14,92,46,brown);box(10,18,84,38,'#5c3b2a');
    for(let i=0;i<6;i++){box(16+i*13,34,7,10,'#8f7a52');box(18+i*13,44,3,6,'#8f7a52');box(15+i*13,50,9,3,'#8f7a52');}
    box(10,18,84,38,'#bfe6f566');for(let i=0;i<8;i++)box(14+i*10,20+i*4,8,1,'#ffffff55');
    edge(46,54,12,10,sun);box(50,57,4,3,'#7a5530');
  },
  den({box,edge,oval,sun}){
    box(0,0,104,72,'#5b3a37');box(0,50,104,22,'#7a4c3a');
    edge(66,8,28,22,'#ffd9a0','#3a2420');box(79,8,2,22,'#3a2420');box(66,18,28,2,'#3a2420');
    box(10,34,52,14,'#1d1a22');box(6,40,8,16,'#26222c');box(58,40,8,16,'#26222c');box(12,46,48,8,'#2d2833');
    box(30,40,10,6,'#f6f1ff');box(31,41,8,4,'#5e7bd6');oval(46,42,4,4,'#fff9da');
    for(let i=0;i<30;i++)box((i*37)%104,(i*53)%72,1,1,'#ffd9a033');
    box(90,4,2,2,sun);
  },
  crack({box,light,sun}){
    box(0,0,104,72,'#2a1f2c');box(0,52,104,20,'#3a2b36');
    for(let y=4;y<70;y++){const x=52+Math.round(Math.sin(y/4)*3);box(x-1,y,3,1,light);box(x-3,y,1,1,sun);box(x+3,y,1,1,sun);}
  },
  sheet({box,edge,ink}){
    edge(30,4,44,64,'#fffdf5','#c9b38f');box(38,10,28,5,ink);
    for(let i=0;i<9;i++)box(36,20+i*5,i===8?18:32,2,'#cbbba3');
    box(30,4,44,1,'#e8dcc4');
  },
  handset({box,edge,ink,sun}){
    edge(18,12,68,44,ink);box(21,15,62,38,'#111');box(23,17,58,33,'#222');
    box(23,51,58,2,'#555');box(23,51,46,2,sun);box(84,30,2,8,'#3b3440');
  }
};
