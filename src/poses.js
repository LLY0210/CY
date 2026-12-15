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
  const dark='#64342e',cream='#fff9dc',red='#c83e31',gold='#ffb337',basil='#55a04f';
  // The portion shrinks with each bite, leaving a clean plate at the end.
  function food({c,rect,oval,line},x,y,dish,left){
    c.save();c.translate(x,y);
    oval(0,3,17,7,'#82432e66');oval(0,1,17,7,dark);
    oval(0,1,16,6,'#cf9670');oval(0,0,16,6,cream);
    oval(0,0,13,5,'#dc9c6a');oval(0,0,12,4,'#ffecbd');
    if(left&&dish===0){
      const r=3+left*3;
      oval(0,-1,r,2+left,'#b35924');oval(0,-2,r-1,2+left,'#f79822');
      oval(-1,-3,r-2,1+left,'#ffdb54');rect(-3,-4,4,1,'#fff695');
      for(let j=1-left;j<left;j++)line(3*j-1,-3,2,-2,red,2);
      oval(-11,-1,2,2,basil);oval(-9,0,2,1,'#9bcb51');oval(-10,1,1,1,red);
    }
    if(left&&dish===1){
      oval(0,0,12,6,dark);oval(0,0,11,5,'#64a597');oval(0,-2,13,5,dark);
      oval(0,-2,12,4,cream);oval(0,-2,10,3,'#b84b2a');
      for(let i=0;i<left*3;i++){
        const j=-8+i*2;
        line(j,-3,1,2,'#ffca4f');line(j+1,-1,1,-2,cream);
      }
      oval(4,-4,4,3,cream);oval(4,-4,2,2,gold);
      rect(-6,-5,4,2,basil);rect(-4,-6,2,3,'#91bf43');rect(0,-2,2,1,basil);
    }
    if(left&&dish===2){
      const w=left*5,x=-Math.ceil(w/2);
      rect(x-1,-8,w+2,11,dark);rect(x,-7,w,9,'#f0aa68');
      rect(x,-5,w,2,cream);rect(x,-3,w,2,'#f57877');rect(x,-1,w,1,cream);
      oval(0,-7,-x,2,'#ffd3c2');rect(x,-7,w,2,cream);
      oval(0,-10,3,3,red);rect(-1,-11,2,3,'#ff715e');rect(-2,-12,1,1,cream);
      rect(0,-14,2,2,basil);rect(-2,-13,2,1,basil);
    }
    c.restore();
  }
  function thumbnail(canvas,dish){food(pen(canvas,40,26),20,16,dish,3);}
  const face=document.createElement('canvas');
  function recline(canvas,id,t,tap){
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
    Visitor.draw(face,id,'down',0,t%3200>3020,'phone');
    c.drawImage(face,-18,-20);c.restore();
    // The phone is held above the lap, facing the visitor.
    line(37,34,-8,-4,ink,4);line(37,34,-8,-4,white,3);
    oval(34,36,4,3,rim);oval(34,36,3,2,white);
    c.save();c.translate(28,30-lift);c.rotate(-.30);
    rect(-5,-7,11,16,'#30243e');rect(-6,-6,13,14,'#30243e');
    rect(-5,-6,11,13,'#8861a3');rect(-5,-6,10,12,'#d7adf0');
    rect(-4,-5,4,4,'#60456c');rect(-3,-4,2,2,'#b8e4ed');heart(0,1,'#ff6e90');
    c.restore();
    for(const i of [-1,1]){
      oval(28+i*6,33-lift,2,3,rim);oval(28+i*6,33-lift,1,2,white);
    }
    if(tap)heart(26,13,'#f94f72');
    else{rect(17,21,5,1,cream);rect(19,19,1,5,cream);}
  }
  function seated(canvas,id,t,dish,left,bite,drink){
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
    if(dish!==null)food(p,48,59,dish,left);
    const hx=37+Math.round(reach*.36),hy=50-Math.round(reach*.65);
    line(40,45,hx-40,hy-45,ink,4);line(40,45,hx-40,hy-45,white,3);
    if(dish!==null&&!finished){
      line(hx-3,hy-1,9,5,'#573341',2);line(hx-3,hy-1,9,5,cream);
      oval(hx+6,hy+4,3,2,'#71566c');oval(hx+6,hy+3,3,1,'#c7e1ee');
      if(reach>1)oval(hx+6,hy+2,2,1,[gold,'#f17e27','#ef8391'][dish]);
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
