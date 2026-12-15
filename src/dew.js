'use strict';
(() => {
  const { $, icon, reduced, toast, modal } = Site;
  const layer = $('#dew');
  const cover = $('#home');
  // Shade a translucent sphere once. The normal gives the view-dependent Fresnel
  // rim and reflected sky. The browser only composites small tiles while moving.
  function sphere(phase) {
    const n=224;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    const frame=ctx.createImageData(n,n);
    const gauss = t => Math.exp(-t*t);
    const light = (a,b,u,v,rx,ry) => gauss((a-u)/rx)*gauss((b-v)/ry);
    for(let j=0;j<n;j++) {
      for(let i=0;i<n;i++) {
        const x=(i+.5)*2/n-1, y=(j+.5)*2/n-1;
        const r2=x*x+y*y;
        if (r2>=1) continue;
        const z=Math.sqrt(1-r2);
        const rx=2*x*z, ry=2*y*z, rz=2*z*z-1;
        const fresnel=.026+.974*(1-z)**3.3;
        const r=Math.sqrt(r2);
        const a=Math.atan2(y,x);
        const sky=.5-.5*Math.tanh(3.1*ry+.28*Math.sin(rx*8+phase));
        const reflection=light(rx,ry,-.64,-.67,.42,.3)*gauss((rz-.2)/.6);
        const streak=gauss((r-.806)/.052)*gauss((a+2.16)/.41);
        const sun=light(x,y,-.395,-.61,.086,.061)+.82*light(x,y,-.25,-.68,.037,.027);
        const caustic=gauss((r-.87)/.09)*gauss((a-1.08)/.54);
        const tint=(.11+.65*gauss((r-.88)/.17))*(1-sun);
        const thinFilm=8*z + 1.8*x + 2.8*y + phase;
        const shine=1.5*sun+.52*streak+.3*reflection+.46*caustic;
        const rim=.54*gauss((r-.983)/.017);
        const shadow=gauss((r-.91)/.065)*(.27+.1*Math.sin(a*3));
        const alpha=.032+fresnel*.68+.1*sky*r2+shine+rim+.4*shadow;
        const o=(j*n+i)*4;
        for (let c=0;c<3;c++) {
          const film=(.5+.5*Math.cos(thinFilm+[0,2.1,4.2][c]))*tint;
          const channel=133 + 100*sky + c*12 + 54*film + 170*shine+124*rim-190*shadow;
          frame.data[o+c]=channel+(film-.28)*90;
        }
        frame.data[o+3]=255*Math.min(alpha,1)*Math.min(1,(1-r)*n);
      }
    }
    ctx.putImageData(frame,0,0);
    return canvas;
  }

  // x, y, diameter, relative depth. The middle of the portrait is kept clear.
  const desktop = [[8,32,63,.95],[17,53,21,.58],[4,72,108,.96],[22,76,37,.58],[55,19,42,.75],
    [60,70,23,.4],[92.4,23.5,86,1],[94,57,29,.7],[85,78,54,.85],[13,21,14,.2],[49,56,16,.4]];
  const compact = [[7,39,42,.8],[18,46,16,.48],[4,73,54,.86],[83,27,33,.52],[88,39,62,.9],
    [91,70,19,.55],[80,82,27,.56],[16,85,11,.3]];
  const horizontal = [[7,32,49,.86],[18,49,17,.4],[5,65,58,.93],[24,70,25,.66],
    [53,22,17,.7],[94,32,39,.8],[93,66,21,.58],[47,57,14,.4]];
  const narrow = matchMedia('(max-width:760px), (max-aspect-ratio:4/5)');
  const short = matchMedia('(max-height:590px) and (min-aspect-ratio:6/5)');
  const textures = [sphere(.1), sphere(1.7)];
  let count=0, visible=true;
  const surprise = document.createElement('dialog');
  surprise.className='surprise';
  surprise.setAttribute('aria-label','七仔的彩蛋');
  surprise.innerHTML='<button data-close class="tool" aria-label="关闭">'+icon('close')+'</button>'+
    icon('logo')+'<p>给第七颗泡泡的主人</p><h2>“人生最大的烦恼是你收工了，火锅店也下班了。”</h2>'+
    '<small>陈瑶  ·  澎湃新闻专访  ·  2017.08.29</small>';
  document.body.append(surprise);
  surprise.querySelector('button').onclick = () => surprise.close();
  surprise.addEventListener('click', e => {
    if (e.target===surprise && !surprise.matches(':hover')) surprise.close();
  });
  function pop(btn) {
    if (btn.classList.contains('popped')) return;
    count++;
    btn.classList.add('popped');
    if (!reduced.matches) {
      for (let i=0;i<8;i++) {
        const bead = document.createElement('i');
        const a = i*Math.PI/4+.2;
        const s = .65+Math.random()*.4;
        bead.style.setProperty('--dx',(Math.cos(a)*s*100)+'%');
        bead.style.setProperty('--dy',(Math.sin(a)*s*100)+'%');
        btn.append(bead);
        setTimeout(()=>bead.remove(),820);
      }
    }
    setTimeout(()=>btn.classList.remove('popped'), reduced.matches?400:2500);
    if (count%7===0) modal(surprise);
    else toast('戳破了 '+(count%7)+' / 7 颗泡泡');
  }
  function compose() {
    layer.replaceChildren();
    const layout=short.matches?horizontal:narrow.matches?compact:desktop;
    const scale=Math.min(1.4,Math.max(.7,cover.clientWidth/(short.matches?820:narrow.matches?420:1440)));
    layout.forEach(([x,y,d,depth],i) => {
      const button=document.createElement('button');
      button.className='droplet';
      button.setAttribute('aria-label','戳泡泡 '+(i+1));
      button.title='戳破七颗泡泡，收一份惊喜';
      const size=Math.round(d*scale);
      button.style.cssText='left:'+x+'%;top:'+y+'%;--diameter:'+size+'px;--depth:'+depth+';--duration:'+(7+3*Math.sin(i+1))+'s;--delay:-'+(i*1.72)+'s;';
      const tile=document.createElement('canvas');
      tile.width=tile.height=textures[0].width;
      tile.getContext('2d').drawImage(textures[i%2],0,0);
      button.append(tile);
      button.addEventListener('click',()=>pop(button));
      layer.append(button);
    });
  }
  let frame;
  cover.addEventListener('pointermove', e => {
    if (reduced.matches || !visible || e.pointerType!=='mouse' || frame) return;
    frame=requestAnimationFrame(()=>{
      layer.style.setProperty('--px',((e.clientX/cover.clientWidth-.5)*24)+'px');
      layer.style.setProperty('--py',((e.clientY/cover.clientHeight-.5)*18)+'px');
      frame=0;
    });
  },{passive:true});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    layer.classList.toggle('still',!visible);
  }).observe(cover);
  let width=0;
  new ResizeObserver(()=>{
    if (width!==cover.clientWidth) { width=cover.clientWidth; compose(); }
  }).observe(cover);
  narrow.addEventListener('change',compose);
  short.addEventListener('change',compose);
})();
