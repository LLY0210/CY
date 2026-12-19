'use strict';
// 一打明信片. Each card is one blank card plus its handwriting (assets/postcards), laid where the
// original card had it: [left %, top %, width %, width / height, words]. The words are the
// alt text, read from the handwriting; 「……」 marks a passage too hard to read.
const Postcards=(()=>{
  const {asset}=Site;
  const cards=[
    [7.89,30.12,52.31,1.8402,'我一直在偷偷地看着你们八卦。不得不说，你们的漫画好可爱，我真的很喜欢。'],
    [8.81,34.49,50.42,2.2332,'我可爱的七仔宝宝，每天都要开心哦。'],
    [7.61,31.36,52.85,1.9786,'希望你看到这张卡片时，和我一样是嘴角上扬的。'],
    [9,21.81,50,1.2745,'饿了吗？去吃火锅吧，再来一份花生冰沙，完美～'],
    [7.77,34.61,53.58,2.3712,'太漂亮的话我可能不大会讲，但要相信我的心意，希望你每天都开心。'],
    [7.8,38.76,52.46,3.1008,'不要心疼我，我没什么的，我真的很好的。'],
    [7.57,29.58,52.86,1.8061,'没有什么是大不了的。……香油、大蒜、葱花，再来一勺小米辣就好啦。'],
    [8.18,43.07,51.7,4.5926,'要天天开心哦！'],
    [7.73,31.2,52.65,1.9422,'我今天抱着肉肉玩了好久了。午后的阳光暖暖的。我和肉肉都懒懒的。'],
    [8.37,29.32,51.32,1.764,'最近我新学了一首歌，下次唱给你听。:)'],
    [8.07,31.45,51.42,1.879,'最近新学会了几道菜，越来越觉得离大厨更近一步了。'],
    [8.2,30.67,51.6,1.8511,'去过青海吗？我刚从那里回来，那儿是个很美的地方。'],
    [7.65,35.87,53.09,2.5357,'我想除了“谢谢”，没有更好的词来表达我的心情。谢谢你。'],
    [8.23,31.39,51.64,1.92,'私信我都有尽力去读的，你们的小情话，我都有去听哦。'],
    [7.73,28.34,52.59,1.7021,'我在努力成为更好的自己，我们一起加油吧，冲鸭。'],
    [8.16,31.27,51.73,1.9195,'吃饭了没？一定要好好吃饭呀，每天都要好好吃饭。'],
    [8.02,27.54,52.06,1.6269,'最近天凉了，快把自己裹起来，一起暖暖的。'],
    [7.8,25.44,52.49,1.5128,'一切都会更好的，相信我，都会越来越好的。'],
    [7.99,24.43,52.05,1.4406,'嘿，你知道此刻吗？哈哈哈哈～肉肉又在房间里狂奔了，真幸福呀。'],
    [8.03,31.32,52.09,1.9252,'天灵灵，地灵灵，一切烦恼都不灵。'],
    [8.06,41.37,51.92,3.841,'一年又要过去了，你今年的小目标实现了吗？'],
    [7.74,35.84,53.24,2.5091,'谢谢你们来参加我的生日会，下次我为你们应援。']
  ];
  const count=cards.length,pad=n=>String(n).padStart(2,'0');
  const ink=i=>asset('assets/postcards/ink-'+pad(i+1)+'.webp');
  function image(src,className,alt=''){
    const img=document.createElement('img');
    img.src=src;img.className=className;img.alt=alt;img.decoding='async';img.draggable=false;
    return img;
  }
  // Card i on top of what is left of the pile.
  function card(node,i){
    node.className='postcard-box';
    const [x,y,w,ratio,words]=cards[i];
    const face=document.createElement('figure');
    face.className='postcard';face.dataset.left=String(Math.min(2,count-1-i));
    const writing=image(ink(i),'postcard-ink',words);
    writing.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;aspect-ratio:'+ratio;
    const stamp=document.createElement('span'),page=document.createElement('span');
    stamp.className='postcard-no';stamp.textContent='No.'+pad(i+1);
    page.className='postcard-page';page.textContent=pad(i+1)+' / '+count;
    stamp.setAttribute('aria-hidden','true');page.setAttribute('aria-hidden','true');
    face.append(image(asset('assets/postcards/card.webp'),'postcard-paper'),writing,stamp,page);
    node.append(face);
    return face;
  }
  // The same handwriting, faint, scattered through the light chapters of the website. Each chapter
  // gets its own layer between its background and its content, so no gradient paints over it.
  function scatter(){
    if(document.body.hasAttribute('data-game-only'))return;
    const sections=[...document.querySelectorAll('main > section.chapter:not(.night)')];
    if(!sections.length)return;
    const layers=sections.map(section=>{
      const layer=document.createElement('div');
      layer.className='postcard-scatter';layer.setAttribute('aria-hidden','true');
      section.classList.add('postcard-scattered');section.prepend(layer);
      return layer;
    });
    const per=Math.ceil(count/layers.length);
    cards.forEach((_,i)=>{
      const k=Math.floor(i/layers.length),of=Math.min(per,Math.ceil((count-i%layers.length)/layers.length));
      const img=image(ink(i),'');img.loading='lazy';
      // Fixed pseudo-random spots, so the page looks the same on every visit. Alternate sides, each
      // piece anchored to its own edge so it stays inside the page, small enough to stay crisp.
      const r=n=>{const v=Math.sin((i+1)*n)*43758.5453;return v-Math.floor(v);};
      const side=(i+k)%2===1?'right':'left';
      const top=((k+.5)/of)*100+(r(91.7)-.5)*(40/of);
      img.style.cssText=side+':'+(1.5+r(12.9)*3).toFixed(1)+'%;top:'+Math.min(86,Math.max(14,top)).toFixed(1)+'%;'+
        'width:clamp(104px,'+(9+r(78.2)*3.5).toFixed(1)+'vw,200px);rotate:'+(-5+r(39.4)*10).toFixed(1)+'deg';
      layers[i%layers.length].append(img);
    });
  }
  scatter();
  // Fetch the blank card and the first few cards before the pile is opened.
  function preload(){for(const src of [asset('assets/postcards/card.webp'),ink(0),ink(1),ink(2)])image(src,'');}
  // Free play: the pile next to the coffee on the dining-room sideboard. Flip through it freely.
  let viewer=null,at=0;
  function browse(){
    if(!viewer){
      viewer=document.createElement('dialog');
      viewer.id='postcard-viewer';viewer.setAttribute('aria-labelledby','postcard-viewer-title');
      viewer.innerHTML='<h2 id="postcard-viewer-title">咖啡壶旁的明信片</h2><p class="postcard-count" aria-live="polite"></p>'+
        '<div class="postcard-stage"></div><div class="postcard-turn"><button type="button" class="room-pill" data-step="-1">‹ 上一张</button>'+
        '<button type="button" class="room-pill" data-step="1">下一张 ›</button></div><button type="button" class="room-pill postcard-done">收好</button>';
      viewer.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>turn(+b.dataset.step));
      viewer.querySelector('.postcard-done').onclick=()=>viewer.close();
      viewer.onclick=e=>{if(e.target===viewer)viewer.close();};
      viewer.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1);}};
      document.body.append(viewer);
    }
    turn(0);
    if(!viewer.open)viewer.showModal();
    viewer.querySelector('[data-step="1"]').focus({preventScroll:true});
  }
  function turn(step){
    at=Math.min(count-1,Math.max(0,at+step));
    const stage=viewer.querySelector('.postcard-stage');
    stage.replaceChildren();card(stage,at).classList.toggle('still',!step);
    stage.className='postcard-stage';
    viewer.querySelector('.postcard-count').textContent='明信片　'+(at+1)+' / '+count;
    viewer.querySelector('[data-step="-1"]').disabled=!at;
    viewer.querySelector('[data-step="1"]').disabled=at===count-1;
  }
  return {count,card,preload,browse,words:i=>cards[i][4]};
})();
