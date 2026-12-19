'use strict';
// A single walkable floor per room, in the coordinates of the overhead art.
// A second camera projects floor depth into the front illustration. The
// visitor, route and interaction stops stay put when the camera changes.
function createLoft({actor,tap,go}){
  const {$,reduced}=Site, scene=$('#loft-scene'), panel=$('#loft'), tip=$('#loft-tip');
  const board=$('#loft-board'),guest=$('#loft-avatar'),sprite=$('canvas',guest);
  const top=$('#loft-top'),toggle=$('#toggle-loft'),lounge=$('#lounge');
  const tabs=[...panel.querySelectorAll('[data-space]')];
  const {min,max,abs,hypot}=Math;
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  const rooms={
    room:{
      depth:[[0,0],[340,400],[410,441],[700,623],[1024,1024]],
      stops:{about:[558,373],works:[1142,380],stage:[1040,360],calendar:[800,381],
        letters:[740,731],brands:[217,764],sofa:[362,716],couch:[362,716],bedroom:[339,851],dining:[1166,819]},
      free(x,y){
        if(y<340||(x<914&&y<359)||(x>1150&&y<776))return false;
        if((x<427&&y<448)||(x<490&&y<696)||(x<301&&y<755))return false;
        if(y>780&&(x<210||x>1320))return false;
        if(x>1018&&y>430&&y<600)return false;
        return hypot((x-701)/175,(y-552)/165)>1;
      },
      // Each pair of rectangles is [left,top,right,bottom] in front and overhead views.
      objects:{
        guitar:[[1166,87,1258,336],[1234,38,1353,278]],
        works:[[1258,0,1536,295],[1354,0,1536,587]],
        calendar:[[766,8,897,163],[764,0,907,105]],
        about:[[498,190,667,341],[509,175,658,311]],
        stage:[[940,103,1165,355],[973,52,1233,313]],
        cow:[[1034,375,1161,515],[1043,426,1169,573]],
        brands:[[16,493,235,606],[90,605,286,699]],
        sofa:[[50,347,524,624],[94,390,461,679]],
        letters:[[553,391,846,596],[564,424,837,657]]
      }
    },
    dining:{
      depth:[[0,0],[264,355],[480,480],[695,612],[856,741],[1024,1024]],
      stops:{room:[1126,874],meal:[761,892],cake:[453,326],toast:[430,392],
        coconut:[402,494],coffee:[362,702],recipes:[440,575]},
      free(x,y){
        if(y<272||x>1160||x<316||(x<434&&y<300)||(x<399&&y<465))return false;
        if(x>452&&x<1020&&y>378&&y<699)return false;
        if(x>615&&x<867&&y>600&&y<878)return false;
        return y<315||x<603||x>892||y>699;
      },
      objects:{
        recipes:[[551,398,700,501],[534,516,690,642]],
        cake:[[311,50,497,171],[211,15,434,138]],
        toast:[[328,172,497,281],[222,139,434,281]],
        coconut:[[213,282,484,400],[139,282,330,450]],
        coffee:[[36,370,214,537],[92,550,266,746]],
        meal:[[507,320,989,603],[482,338,994,682]]
      }
    },
    bedroom:{
      depth:[[0,0],[112,304],[363,421],[656,590],[780,684],[1024,1024]],
      stops:{bed:[765,511],back:[140,828]},
      free(x,y){
        if(y<106||x>1471)return false;
        if((x<484&&y<241)||(x<452&&y<708)||(x<290&&y<795))return false;
        return x<785||y>675;
      },
      objects:{
        bed:[[819,251,1524,581],[816,176,1516,657]],
        back:[[0,125,94,640],[0,502,105,753]]
      }
    }
  };
  let area='',roof=false,raf=0,zoom=1,panX=0,panY=0,last,drag,dragged=false;
  const pointer=new Map();
  function free(x,y){
    return x>=60&&x<=1488&&y<=981&&rooms[area].free(x,y);
  }
  // Spots the wide view doesn't draw (the free-play postcards) have no stop: null.
  function stopPoint(key){
    const stop=rooms[area].stops[key];
    return stop?{x:stop[0],y:stop[1]}:null;
  }
  function depth(y,inverse=false){
    if(roof)return y;
    const points=rooms[area].depth,i=Number(inverse);
    for(let k=1;k<points.length;k++){
      const a=points[k-1],b=points[k];
      if(y<=b[i])return a[1-i]+(b[1-i]-a[1-i])*(y-a[i])/(b[i]-a[i]);
    }
    return y;
  }
  function request(){
    if(area&&!raf)raf=requestAnimationFrame(paint);
  }
  function paint(){
    raf=0;
    if(!area)return;
    const W=scene.clientWidth,H=scene.clientHeight;
    if(!W||!H)return;
    const person=actor(),x=person.x,y=depth(person.y),source=person.sprite;
    const fit=min(W/1536,H/1024);
    const normal=roof?fit:min(H/1024,W/(area==='bedroom'?852:705));
    zoom=max(zoom,fit/normal);
    const scale=normal*zoom,w=1536*scale,h=1024*scale;
    // Keep the avatar in the safe area while walking. Free panning is
    // independent of movement, so looking around doesn't move the player.
    if(!drag&&(!last||x!==last.x||y!==last.y||W!==last.W||H!==last.H)){
      const follow=(pos,offset,size,margin)=>{
        const at=pos+offset;
        return offset+clamp(at,margin,size-margin)-at;
      };
      // On a portrait screen frame the bed and its occupant beside the visitor.
      if(area==='bedroom'&&!roof&&!last&&zoom===1)panX=(768-1010)*scale;
      panX=follow(W/2+(x-768)*scale,panX,W,W*.23);
      panY=follow(H/2+(y-512)*scale,panY,H,H*.23);
    }
    last={x,y,W,H};
    const limitX=max(0,(w-W)/2),limitY=max(0,(h-H)/2);
    panX=clamp(panX,-limitX,limitX);panY=clamp(panY,-limitY,limitY);
    board.style.width=w+'px';board.style.height=h+'px';
    board.style.transform='translate3d('+((W-w)/2+panX)+'px,'+((H-h)/2+panY)+'px,0)';
    guest.style.left=x/1536*100+'%';guest.style.top=y/1024*100+'%';
    guest.style.width=clamp((roof?86:52+y*.065)*scale,24,160)+'px';
    guest.classList.toggle('complete',person.crown);
    guest.classList.toggle('carrying',!!person.food);
    board.classList.toggle('behind',!roof&&((area==='room'&&y<529)||(area==='dining'&&y<525)));
    if(sprite.width!==source.width||sprite.height!==source.height){
      sprite.width=source.width;sprite.height=source.height;
    }
    const ctx=sprite.getContext('2d');
    ctx.clearRect(0,0,sprite.width,sprite.height);
    ctx.drawImage(source,0,0);
  }
  function hit(e,activate){
    const r=board.getBoundingClientRect();
    const x=(e.clientX-r.left)*1536/r.width,y=(e.clientY-r.top)*1024/r.height;
    const item=Object.entries(rooms[area].objects).find(([,views])=>{
      const [l,t,right,bottom]=views[Number(roof)];
      return x>=l&&x<=right&&y>=t&&y<=bottom;
    });
    const name=item?.[0]||'';
    const title=name&&tap(name,null,false);
    tip.hidden=activate||!title;
    scene.style.cursor=title?'pointer':'grab';
    if(!tip.hidden){
      tip.textContent=title;
      tip.style.left=clamp(e.clientX,92,scene.clientWidth-92)+'px';
      tip.style.top=max(55,e.clientY-16)+'px';
    }
    if(activate&&x>=0&&x<=1536&&y>=0&&y<=1024)tap(name,{x,y:depth(y,true)},true);
  }
  function changeZoom(factor,x=scene.clientWidth/2,y=scene.clientHeight/2){
    const r=scene.getBoundingClientRect();
    const fit=min(r.width/1536,r.height/1024);
    const normal=roof?fit:min(r.height/1024,r.width/705);
    const z=clamp(zoom*factor,fit/normal,4);
    panX+=(x-r.left-r.width/2-panX)*(1-z/zoom);
    panY+=(y-r.top-r.height/2-panY)*(1-z/zoom);
    zoom=z;tip.hidden=true;request();
  }
  function startDrag(){
    const [a,b]=pointer.values();
    drag={a,b,panX,panY,moved:!!b||!!drag?.moved};
  }
  // The scene owns panning. Cancel inertial page flings so the next tap is accepted.
  scene.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
  scene.onpointerdown=e=>{
    if(e.button!==0)return;
    if(!pointer.size)dragged=false;
    scene.setPointerCapture(e.pointerId);
    pointer.set(e.pointerId,e);startDrag();tip.hidden=true;
  };
  scene.onpointermove=e=>{
    if(!pointer.has(e.pointerId)){
      if(e.pointerType==='mouse'&&!drag)hit(e,false);
      return;
    }
    pointer.set(e.pointerId,e);
    const [a,b]=pointer.values();
    const dx=a.clientX-drag.a.clientX,dy=a.clientY-drag.a.clientY;
    if(!drag.moved&&hypot(dx,dy)<5)return;
    drag.moved=true;
    if(b&&drag.b){
      const length=(a,b)=>hypot(a.clientX-b.clientX,a.clientY-b.clientY);
      changeZoom(length(a,b)/max(1,length(drag.a,drag.b)),
        (a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
      startDrag();
    }else{
      panX=drag.panX+dx;panY=drag.panY+dy;request();
    }
  };
  scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=e=>{
    if(!pointer.delete(e.pointerId))return;
    if(pointer.size){startDrag();return;}
    dragged=drag.moved||e.type!=='pointerup';
    drag=null;
  };
  // Navigate on the click itself. Navigating on touch pointerup lets the
  // browser deliver the subsequent synthetic click to the new page.
  scene.onclick=e=>{if(!dragged)hit(e,true);};
  scene.onpointerleave=()=>{tip.hidden=true;};
  scene.addEventListener('wheel',e=>{
    e.preventDefault();changeZoom(Math.exp(-clamp(e.deltaY,-120,120)*.002),e.clientX,e.clientY);
  },{passive:false});
  function reset(overhead){
    roof=overhead;zoom=1;panX=panY=0;last=null;tip.hidden=true;
    panel.toggleAttribute('data-roof',roof);
    $('span',top).textContent=roof?'斜看':'俯视';
    if(!reduced.matches)board.animate([{opacity:.55},{opacity:1}],{duration:270});
    request();
  }
  top.onclick=()=>reset(!roof);
  $('#loft-reset').onclick=()=>reset(false);
  function zoomButton(factor){
    const r=scene.getBoundingClientRect();
    changeZoom(factor,r.left+r.width/2,r.top+r.height/2);
    last=null;
  }
  $('#loft-in').onclick=()=>zoomButton(1.34);
  $('#loft-out').onclick=()=>zoomButton(1/1.34);
  for(const tab of tabs)tab.onclick=()=>{if(area!==tab.dataset.space)go(tab.dataset.space);};
  new ResizeObserver(request).observe(scene);
  let previous='';
  function show(next){
    area=next;
    pointer.clear();drag=null;tip.hidden=true;
    panel.hidden=!area;
    lounge.toggleAttribute('data-loft',!!area);
    toggle.setAttribute('aria-pressed',String(!!area));
    $('span',toggle).textContent=area?'近景':'全景';
    toggle.setAttribute('aria-label',area?'切回近景':'切换全景');
    if(!area)return;
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.space===area));
    if(previous!==area)reset(roof);
    previous=area;request();
  }
  return {show,free,stopPoint,request,get active(){return !!area;}};
}
