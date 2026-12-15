'use strict';
// A 36 × 48 sprite, based on the little smiling white mascot. Each part is
// drawn on an integer grid so the portraits and all walking frames match.
const Visitor = (() => {
  const styles=[
    {name:'原味小粉', palette:['#8e4358','#dc6986','#f5aec0','#ffe2e7','#fffdf8']},
    {name:'薄荷新芽', palette:['#326762','#3b9986','#8acbb0','#cff1db','#faffef']},
    {name:'紫芋蝴蝶结', palette:['#684675','#a26caf','#d7a4da','#f4ddf8','#fff9ff']},
    {name:'奶油小花', palette:['#8f4b35','#d87c37','#f5b760','#ffe7aa','#fffcea']},
  ];
  function draw(canvas,id,dir='down',step=0,blink=false,pose=''){
    const c=canvas.getContext('2d');
    canvas.width=36;canvas.height=pose?32:canvas.classList.contains('face-only')?34:48;
    const [rim,ink,low,mid,white]=styles[id].palette;
    const side=dir==='right'||dir==='left', back=dir==='up';
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function oval(x,y,w,h,color) {
      for(let j=-h;j<=h;j++){
        const a=Math.floor((w+.35)*Math.sqrt(1-(j/(h+.35))**2));
        box(x-a,y+j,2*a+1,1,color);
      }
    }
    function line(color,...points) {
      for(let i=2;i<points.length;i+=2){
        const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
        const n=Math.max(Math.abs(dx),Math.abs(dy));
        for(let j=0;j<=n;j++)box(x+Math.round(j*dx/n),y+Math.round(j*dy/n),1,1,color);
      }
    }
    if(dir==='left'){c.translate(36,0);c.scale(-1,1);}
    // The feet pass under the body. The trailing foot lifts as the other lands.
    if(!pose)for(const i of [-1,1]){
      const x=18+i*(side?(step?5:1):3),y=44-(step===i?2:0);
      oval(x,y,3,2,rim);box(x-3,y-3,7,3,rim);box(x-2,y-3,5,5,low);
      box(x-2,y-2,4,3,white);box(x-2,y-3,5,2,white);
    }
    c.translate(0,step?-1:0);
    if(!pose){
      oval(18,36,side?6:7,9,rim);oval(18,36,side?5:6,8,low);
      oval(18,36,5,7,mid);oval(19,36,4,6,white);
      box(16,42,5,2,mid);
    }
    if(!back&&!pose){
      if(side){
        const x=17+step*3;
        oval(x,36,3,4,ink);oval(x,36,2,3,white);
      }else{
        for(const i of [-1,1]){
          const x=18+i*5;
          box(x-1,31,3,6,white);
          box(x+i*2,32,1,5,ink);
          line(ink,x-i*2,34,x-i*2,36,18,38);
          line(ink,x+i*2,36,x+i*2,38,x,40,18,40);
          box(x-1,37,3,2,white);
        }
        box(17,38,3,2,low);box(18,38,1,2,ink);
      }
    }
    // Top curl, two soft pointed cheeks, and the little folded ears.
    const tip=step===1?1:0;
    oval(10+tip,7,5,5,rim);oval(10+tip,7,4,4,mid);
    for(let i=0;i<11;i++){
      const left=5+Math.floor(i*.25)+tip, right=15+Math.min(i,7);
      box(left,i+6,right-left,1,rim);
      box(left+1,i+6,right-left-2,1,mid);
      box(left+2,i+6,right-left-4,1,white);
    }
    box(9+tip,4,3,2,white);
    line(ink,9+tip,6,12+tip,6,16,9,18,13);
    for(const i of [-1,1]){
      const x=18+i*10;
      oval(x,17,3,6,rim);oval(x,17,2,5,mid);box(x-1,13,3,7,white);
      oval(x+i*2,21,3,4,rim);oval(x+i*2,21,2,3,low);
    }
    oval(18,22,12,10,rim);oval(18,22,11,9,low);
    oval(18,21,11,9,mid);oval(18,21,10,8,white);box(14,28,8,2,white);
    for(const i of [-1,1]){
      const x=18+i*9;
      box(x-1,14,3,6,white);
      line(ink,x-i*3,15,x,12,x+i,12);
    }
    for(const i of [-1,1]){
      oval(18+i*2,12,2,3,ink);oval(18+i*2,12,1,2,mid);
      box(18+i*2,11,1,2,white);
    }
    box(17,13,3,2,ink);
    if(!back) {
      for(const i of [-1,1]) {
        if(side&&i===-1)continue;
        const x=side?24:18+i*5;
        box(x-3,24,6,2,'#ffb8b2');box(x-2,24,1,1,'#ff9286');box(x,24,1,1,'#ff9286');
        if(blink)box(x-2,22,5,1,rim);
        else if(pose==='phone'){
          box(x-3,21,5,1,rim);box(x-3,22,3,2,rim);box(x-3,22,1,1,white);
        }
        else {
          line(ink,x-3,22,x-2,20,x-1,19,x+1,19,x+2,20,x+2,22);
          box(x-2,20,5,1,rim);box(x-2,21,1,2,ink);box(x,21,1,2,ink);box(x+2,21,1,2,ink);
        }
      }
      if(pose==='bite'){oval(18,27,2,2,rim);box(17,28,3,1,'#ff9b94');}
      else if(side)line(ink,26,26,27,27,28,26);
      else {
        line(ink,15,25,16,27,17,28,19,28,21,26);
        box(17,27,3,1,ink);
      }
    }
    if(id===1){
      line('#406942',20,11,21,7,24,5);
      oval(26,5,4,2,'#397453');oval(26,4,3,1,'#a4d767');
      oval(19,5,2,2,'#397453');box(18,4,3,2,'#bedc66');
    }
    if(id===2) {
      for(const x of [22,30]){
        oval(x,13,3,4,rim);oval(x,13,2,3,'#c581e1');box(x-1,11,2,2,'#ffd7fa');
      }
      oval(26,13,2,2,rim);box(25,12,3,3,'#ffc6eb');
    }
    if(id===3) {
      for(const [x,y] of [[27,10],[30,13],[29,16],[25,16],[24,13]]){
        oval(x,y,2,2,ink);oval(x,y,1,1,'#fff7da');
      }
      oval(27,13,2,2,'#e2852a');box(26,12,3,2,'#ffdb5c');
    }
  }
  return {styles,draw};
})();
