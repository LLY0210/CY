'use strict';
// Integer-grid artwork shared by the table, menu and visitor poses.
const Poses=(()=>{
  function pen(canvas,w,h){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const c=canvas.getContext('2d');
    c.clearRect(0,0,w,h);
    c.imageSmoothingEnabled=false;
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function oval(x,y,rx,ry,color){
      for(let j=-ry;j<=ry;j++){
        const d=Math.floor((rx+.4)*Math.sqrt(1-(j/(ry+.35))**2));
        rect(x-d,y+j,2*d+1,1,color);
      }
    }
    function line(x,y,dx,dy,color,size=1){
      const n=Math.max(Math.abs(dx),Math.abs(dy),1);
      for(let i=0;i<=n;i++)rect(x+Math.round(i*dx/n),y+Math.round(i*dy/n),size,size,color);
    }
    function heart(x,y,color){
      rect(x-3,y-2,3,2,color);rect(x+1,y-2,3,2,color);
      for(let i=0;i<=3;i++)rect(x-3+i,y+i,7-2*i,1,color);
      rect(x-2,y-1,1,1,'#fff5b4');
    }
    return {c,rect,oval,line,heart};
  }
  const dark='#64342e',cream='#fff9dc',red='#ba251d',gold='#ffb337',green='#4e8d39';
  // Menu, tabletop and matching cards all use the same pixel recipes.
  function food({c,rect,oval,line},x,y,dish,left){
    c.save();c.translate(x,y);
    const bowl=dish==='wontons',pot=dish==='fish';
    const rim=bowl?14:17;
    oval(0,5,rim,6,'#82432e55');
    if(bowl||pot){
      oval(0,2,rim-1,8,dark);oval(0,2,rim-2,7,bowl?'#36788f':'#472c36');
      oval(-1,1,rim-3,7,bowl?'#8fdbd5':'#895054');
      if(pot)for(const d of [-1,1])rect(17*d-2,-4,5,4,dark);
      c.translate(0,-3);
    }else{
      oval(0,2,17,7,dark);oval(0,2,16,6,'#ce9270');
    }
    oval(0,0,rim,7,dark);oval(0,0,rim-1,6,pot?'#e79245':cream);
    oval(0,0,rim-3,5,bowl?'#368d9b':pot?'#7b2b21':'#d99d66');
    oval(0,0,rim-4,4,pot?'#502c2b':'#ffeeb9');
    function pepper(px,py,dir){
      line(px,py,dir*3,-2,'#931625',2);
      line(px,py,dir*3,-2,'#ff4030');rect(px+dir*4,py-3,1,2,'#713e21');
    }
    function onion(px,py){
      rect(px,py,3,2,green);rect(px+1,py-1,2,1,'#b2d853');
    }
    // A piece is visible while at least n bites remain on the plate.
    if(left&&dish==='tofu'){
      const r=4+3*left;
      oval(0,0,r,left+1,'#b72e17');oval(-1,-1,r-1,left,'#ef4e16');
      for(const [a,b,n] of [[-5,-5,3],[2,-5,3],[-10,-2,3],[-3,-2,1],[5,-2,2],[-7,1,2],[0,2,1],[7,1,3]]){
        if(n>left)continue;
        rect(a-1,b-4,6,5,'#b64519');rect(a,b-3,4,3,'#f59a38');
        rect(a,b-4,4,2,'#ffe095');rect(a,b-4,3,1,cream);
        rect(a+3,b-1,1,1,'#93331a');
      }
      onion(-1,-5);onion(3,0);
      if(left>1){onion(-7,1);rect(6,-6,2,1,red);}
    }
    if(left&&bowl){
      oval(0,0,10,4,'#e99838');oval(-1,0,9,3,'#ffcf60');
      for(const [a,b,n] of [[-4,-2,2],[4,-2,3],[0,1,1]]){
        if(n>left)continue;
        oval(a,b-1,4,3,'#c47732');oval(a,b-2,4,3,'#ffe6a2');
        for(const d of [-1,1])line(a+d*4,b-4,-d*3,3,cream,2);
        rect(a-1,b-3,3,2,'#e5a450');rect(a-2,b,5,1,cream);
      }
      onion(-7,-1);onion(4,1);rect(-2,2,2,1,red);rect(7,-2,2,1,red);
    }
    if(left&&pot){
      oval(0,0,13,5,'#ad201b');oval(0,-1,12,4,'#ee541a');
      for(const [a,b,n] of [[0,-3,3],[-7,0,2],[6,0,1],[-1,3,2]]){
        if(n>left)continue;
        line(a-4,b-1,6,-3,'#e79c50',3);line(a-4,b-2,6,-3,cream,2);
        line(a-1,b-3,1,1,'#f6c580');
      }
      pepper(-11,1,1);pepper(2,2,1);pepper(0,-4,-1);
      onion(-3,0);onion(-1,-2);onion(8,-2);
    }
    if(dish==='chicken'){
      if(left)oval(0,0,4+3*left,left+1,'#9c3820');
      for(const [a,b,n] of [[-6,-4,3],[1,-5,2],[7,-3,3],[-10,-1,3],[-3,-2,1],[4,-1,1],[-7,2,2],[1,2,3],[9,1,2]]){
        if(n>left)continue;
        oval(a,b-1,3,2,'#88301a');oval(a,b-2,2,2,'#d66820');
        rect(a-1,b-4,3,2,gold);rect(a-2,b-2,2,1,'#ffe079');
      }
      pepper(-10,1,1);pepper(7,2,1);
      if(left){pepper(-1,2,1);pepper(4,-4,-1);onion(-4,-4);onion(5,-1);}
      if(left===3){pepper(-8,-4,1);pepper(7,-2,1);}
    }
    c.restore();
  }
  function thumbnail(canvas,dish){food(pen(canvas,40,26),20,13,dish,3);}
  const face=document.createElement('canvas');
  function recline(canvas,id,t,tap,sleeping=false){
    const {c,oval,rect,line,heart}=pen(canvas,76,60);
    const [rim,ink,low,mid,white]=Visitor.styles[id].palette;
    const sway=Math.floor(t/520)%2, lift=tap?1:0;
    oval(36,41,23,9,'#4825314a');
    // A tilted head on a cushion, bent knees and two foreshortened feet.
    oval(43,27,17,12,'#532c3f');oval(43,26,16,11,'#cc8767');oval(43,25,15,10,'#ffc890');
    for(let i=-1;i<=1;i++)line(33,22+4*i,15,5,'#fff3ca',2);
    oval(35,35,12,8,rim);oval(35,35,11,7,low);oval(35,34,11,6,white);
    for(const i of [0,1]){
      const x=22+6*i,y=38+5*i-(i?sway:0);
      oval(x+2,y,7,4,rim);oval(x+2,y,6,3,mid);oval(x+2,y-1,5,2,white);
      oval(x-2,y,3,4,rim);oval(x-2,y,2,3,white);rect(x-3,y-1,2,3,low);
    }
    c.save();c.translate(43,22+sway);c.rotate(.36);
    Visitor.draw(face,id,'down',0,sleeping||t%3200>3020,'phone');
    c.drawImage(face,-18,-20);c.restore();
    // On waking up the visitor lifts the phone away from their face.
    const px=sleeping?39:28,py=sleeping?27+sway:30-lift;
    line(37,34,px-36,py-34,ink,4);line(37,34,px-36,py-34,white,3);
    oval(34,36,4,3,rim);oval(34,36,3,2,white);
    c.save();c.translate(px,py);c.rotate(sleeping ? .32 : -.30);
    rect(-5,-7,11,16,'#30243e');rect(-6,-6,13,14,'#30243e');
    rect(-5,-6,11,13,'#8861a3');rect(-5,-6,10,12,'#d7adf0');
    rect(-4,-5,4,4,'#60456c');rect(-3,-4,2,2,'#b8e4ed');heart(0,1,'#ff6e90');
    c.restore();
    for(const i of [-1,1]){
      oval(px+i*6,py+3,2,3,rim);oval(px+i*6,py+3,1,2,white);
    }
    if(sleeping){
      for(const [x,y,w] of [[56,12,4],[62,5,6]]){
        rect(x,y,w,1,cream);line(x+w-1,y,1-w,w-1,cream);rect(x,y+w-1,w,1,cream);
      }
    }else if(tap)heart(26,13,'#f94f72');
    else{rect(17,21,5,1,cream);rect(19,19,1,5,cream);}
  }
  function seated(canvas,id,t,dish,left,bite,drink,extraSetting=false){
    const p=pen(canvas,96,76),{c,rect,oval,line,heart}=p;
    const [rim,ink,low,mid,white]=Visitor.styles[id].palette;
    const eating=bite>0,finished=left===0, sway=Math.floor(t/660)%2;
    const reach=eating?Math.round(Math.sin(Math.PI*bite)*14):0;
    // The upper body ends at the far edge of the tabletop.
    oval(48,50,12,4,'#9d532e36');
    oval(48,45,9,10,rim);oval(48,45,8,9,mid);oval(48,44,7,8,white);
    rect(37,51,23,6,'#ffd3a8');rect(37,51,23,1,'#df8b60');
    Visitor.draw(face,id,'down',0,finished||t%3700>3540,reach>10?'bite':'sit');
    c.drawImage(face,30,13+sway+(reach>8?2:0));
    oval(55,51,4,3,rim);oval(55,51,3,2,white);
    if(dish)food(p,48,59,dish,left);
    if(extraSetting)for(const x of [18,67]){
      for(const d of [0,3]){
        line(x+d,62,11,9,dark,2);line(x+d,62,11,9,'#d58b45');
        rect(x+d,62,2,2,red);
      }
    }
    const hx=37+Math.round(reach*.36),hy=50-Math.round(reach*.65);
    line(40,45,hx-40,hy-45,ink,4);line(40,45,hx-40,hy-45,white,3);
    if(dish&&!finished){
      line(hx-3,hy-1,9,5,'#573341',2);line(hx-3,hy-1,9,5,cream);
      oval(hx+6,hy+4,3,2,'#71566c');oval(hx+6,hy+3,3,1,'#c7e1ee');
      if(reach>1){
        oval(hx+6,hy+2,2,1,dish==='chicken'?gold:cream);
        rect(hx+6,hy+1,2,1,dish==='wontons'?green:red);
      }
    }
    oval(hx,hy,3,3,rim);oval(hx,hy,2,2,white);
    oval(73,58,8,2,'#9351265e');
    if(drink==='coffee'){
      oval(77,53,4,4,dark);oval(77,53,3,3,cream);oval(77,53,2,2,'#d29965');
      oval(72,54,5,5,dark);rect(67,50,11,5,dark);
      oval(72,54,4,4,'#b9daca');rect(68,50,9,5,'#b9daca');
      oval(72,50,5,2,cream);oval(72,50,4,1,'#78432e');
      for(const x of [70,73])line(x,46-sway,1,-4,'#fff5da');
    }else{
      rect(68,46,10,13,dark);rect(69,47,8,11,'#fffbd9');
      rect(69,49,8,8,drink==='juice'?'#ff9b23':'#9cd9df');
      rect(70,50,1,5,white);rect(72,50,2,2,cream);rect(74,53,2,2,cream);
      if(drink==='juice'){oval(77,47,3,3,'#f07e2c');oval(77,47,2,2,'#ffde69');}
      line(74,51,-2,-9,'#d76c65');rect(70,42,3,1,'#d76c65');
    }
    if(finished||reach>10)heart(65,24-sway,'#ef4e64');
    if(finished)heart(30,18+sway,'#ff864e');
  }
  return {recline,seated,thumbnail};
})();
