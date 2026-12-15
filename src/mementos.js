'use strict';
// A handful of small, original pixel props for the memories in the room.
function paintMemento(canvas,prop){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,104,72);
  const ink='#4c2b36',paper='#ffe8b5',light='#fff9da',sun='#ffb336',leaf='#367056';
  const pink='#ed6b75',brown='#955334';
  const box=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h);};
  function edge(x,y,w,h,t,b=ink){
    box(x+2,y,w-4,h,b);box(x,y+2,w,h-4,b);box(x+2,y+2,w-4,h-4,t);
  }
  function oval(x,y,rx,ry,t){
    for(let i=-ry;i<=ry;i++){
      const d=Math.round(rx*Math.sqrt(1-i*i/((ry+.25)**2)));
      box(x-d,y+i,d*2+1,1,t);
    }
  }
  function star(x,y){
    box(x-1,y-5,3,11,brown);box(x-5,y-1,11,3,brown);
    box(x-2,y-2,5,5,sun);box(x,y-4,1,9,light);box(x-4,y,9,1,light);
  }
  function heart(x,y,t){
    box(x-5,y-3,4,2,t);box(x+1,y-3,4,2,t);
    for(let i=0;i<6;i++)box(x-6+i,y-1+i,13-2*i,1,t);
  }
  function slipper(x,y,t){
    edge(x,y,15,28,t);box(x+2,y+4,11,14,ink);
    box(x+3,y+3,9,13,light);box(x+2,y+14,11,3,ink);
    box(x+3,y+15,9,5,paper);box(x+4,y+6,3,6,t);
  }
  if(prop==='rabbit'){
    for(const d of [-1,1]){
      edge(47+10*d,5,11,32,light);box(51+10*d,10,3,19,'#ffb3a4');
    }
    oval(52,39,24,20,ink);oval(52,39,22,18,light);
    for(const d of [-1,1]){
      box(42+(d+1)*9,36,3,5,ink);box(37+(d+1)*13,42,6,2,'#ee9d95');
    }
    box(50,41,5,2,brown);box(52,43,1,2,brown);
    edge(30,49,44,15,paper);box(34,53,36,2,'#d58e60');heart(52,56,pink);
    for(const x of [30,74]){oval(x,54,6,7,ink);oval(x,54,4,5,light);}
  }else if(prop==='album'){
    edge(28,9,48,57,brown);edge(29,48,47,15,paper);
    edge(28,5,49,53,'#bf3743');box(33,8,3,47,'#ee7273');
    box(39,7,2,49,'#862a33');edge(46,15,25,22,paper,brown);
    heart(58,25,pink);box(47,44,22,2,sun);box(50,49,16,1,sun);
    box(59,58,8,11,leaf);box(62,67,2,3,paper);
  }else if(prop==='piano'||prop==='note'){
    edge(9,24,86,37,brown);box(12,27,80,3,'#dc8846');
    for(let i=0;i<8;i++){
      const x=13+10*i;
      box(x,33,9,23,light);
      if(i===2||i===5)box(x,49,9,7,'#fadb78');
    }
    for(const i of [1,2,4,5,6])box(10+10*i,32,5,15,ink);
    for(const x of [32,62]){
      box(x,7,3,13,ink);box(x+2,7,6,4,ink);oval(x-3,19,5,3,ink);
      oval(x-3,18,3,1,sun);
    }
    star(37,52);star(67,52);
  }else if(prop==='film'){
    edge(10,9,84,54,brown);edge(13,11,78,48,'#814331');
    for(let x=15;x<80;x+=24)box(x,13,2,44,'#98563c');
    box(52,13,33,7,'#c48950');box(63,20,10,21,ink);box(65,20,4,18,brown);
    slipper(32,32,pink);box(32,57,15,4,ink);
    box(23,17,5,5,'#ff6957');heart(80,48,pink);
  }else if(prop==='meal'){
    edge(18,36,68,16,brown);box(21,40,62,3,'#da8856');
    oval(52,35,31,9,ink);oval(52,34,29,8,paper);
    for(const x of [38,66]){
      edge(x-7,29,15,9,'#73aba4');oval(x,30,7,3,light);
      box(x+9,28,1,12,brown);box(x+11,28,1,12,brown);
      box(x-3,20,1,5,light);box(x,17,2,5,light);
    }
    heart(52,10,pink);box(26,52,5,9,ink);box(73,52,5,9,ink);
  }else if(prop==='slippers'){
    edge(10,26,84,31,brown);box(13,29,78,23,'#d79856');
    for(let i=0;i<4;i++)slipper(16+i*18+(i>1?3:0),22,i<2?pink:'#70ccbd');
    heart(52,12,pink);
  }else if(prop==='memory'){
    oval(52,36,28,28,ink);oval(52,35,26,26,sun);oval(52,34,22,22,light);
    oval(52,34,19,19,'#f5ac51');heart(52,34,'#b5354a');
    star(39,21);star(65,48);
  }else{
    edge(32,2,40,68,'#ff9bbd');edge(35,5,34,60,'#ffebf0');
    box(46,6,12,3,ink);heart(52,21,'#e9275e');
    for(let i=0;i<9;i++){
      const h=[4,8,15,8,18,10,14,8,5][i];
      box(39+i*3,40-Math.floor(h/2),2,h,'#ae4261');
    }
    edge(44,53,16,7,leaf);
  }
  star(16,16);star(87,58);
}
