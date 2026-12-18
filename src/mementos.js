'use strict';
// A handful of small, original pixel props for the memories in the room.
function paintMemento(canvas,prop,elapsed=0,still=null){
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
  // Brief signal faults. Keep the same pixel grid and palette as the keepsakes.
  const flash=elapsed>330&&elapsed<730;
  function snow(x,y,w,h){
    const tones=['#302837','#6d6774','#aaa6ab','#f4e8d2'];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)
      box(x+i,y+j,1,1,tones[(Math.random()*4)|0]);
  }
  if(prop==='parcel'){
    edge(12,13,80,48,'#ba7044');box(15,15,74,40,'#dc9c60');
    box(46,15,12,44,'#ecba80');edge(22,18,60,35,light,brown);
    box(27,22,17,3,brown);box(27,29,6,2,brown);
    for(let i=0;i<8;i++)box(36+i*3,28,2,4,'#c9b797');
    if(flash)snow(35,27,26,6);
    box(27,36,49,1,'#cabc9d');
    for(let x=28;x<70;x+=3)box(x,40,x%4?1:2,8,ink);
    heart(71,27,pink);
  }else if(prop==='blank'||prop==='stars'){
    edge(21,8,62,59,brown);edge(21,5,62,59,light);
    if(prop==='blank'){
      edge(27,11,50,39,'#fffcf0','#ebd9b8');
      box(31,13,40,1,'#fff');box(27,54,10,2,paper);
    }else{
      box(24,8,56,52,'#f6deb5');box(26,10,52,48,'#fff0d5');
      const sketch=[
        '       #       ',
        '      #+#      ',
        '      #+#      ',
        '     #+++#     ',
        '#####+.+++#####',
        ' #+++++++++++# ',
        '  #+++++++++#  ',
        '   #+++++++#   ',
        '   #+++++++#   ',
        '   #+++#+++#   ',
        '  #++## ##++#  ',
        '  ###     ###  ',
        '  #         #  '
      ];
      for(const x of [35,54])sketch.forEach((row,j)=>{
        for(let i=0;i<row.length;i++){
          if(row[i]!==' ')box(x+i,(x===35?28:26)+j,1,1,row[i]==='#'?'#ad6436':row[i]==='.'?light:'#ffca50');
        }
      });
    }
    return;
  }else if(prop==='envelope'||prop==='address'){
    edge(9,14,86,46,'#ffb3af');box(12,17,80,39,'#ffd1bd');
    for(let i=0;i<6;i++)edge(15+i*6,20,5,6,light,'#c96961');
    edge(74,19,14,13,paper,'#b56351');heart(81,25,pink);
    box(16,45,71,1,'#cd8379');box(63,50,24,1,'#cd8379');
  }else if(prop==='clock'){
    for(const [r,t] of [[31,ink],[29,brown],[26,sun],[24,light]])oval(52,36,r,r,t);
    function hand(n,r,start,w,color){
      for(let d=start;d<=r;d++)
        box(52+Math.round(d*Math.sin(n*Math.PI/30)),36-Math.round(d*Math.cos(n*Math.PI/30)),w,w,color);
    }
    for(let i=0;i<60;i+=5)hand(i,21,18,2,brown);
    hand(31,11,0,2,ink);hand(9,16,0,2,ink);
    hand(elapsed<740?52:51,20,-4,1,'#ba273c');oval(52,36,2,2,pink);
  }else if(prop==='plaque'){
    for(let i=0;i<14;i++)for(const d of [-1,1])box(51+d*i*2,5+i,3,2,ink);
    oval(52,6,3,3,brown);edge(11,18,82,42,brown);edge(14,21,76,36,leaf,paper);
    for(const x of [19,84])oval(x,38,1,1,sun);
    for(let i=0;i<11;i++)box(36+i*3,45+i%2,3,4,['#9baf89','#718f70','#c7c893'][i%3]);
  }else if(prop==='rewind'){
    edge(19,58,8,9,brown);edge(77,58,8,9,brown);
    edge(5,6,94,55,brown);edge(9,10,75,47,'#231d30');
    for(const y of [19,31]){oval(89,y,4,4,ink);oval(89,y,3,3,paper);}
    for(let y=42;y<=53;y+=3)box(87,y,5,1,ink);
    if(still?.readyState>=2)c.drawImage(still,11,12,71,40);
    if(flash||elapsed>=2520)snow(11,12,71,40);
    const x=79-Math.round(22*Math.min(1,Math.max(0,(elapsed-800)/1500)));
    box(13,52,67,2,'#766269');box(13,52,x-13,2,sun);box(x-1,51,3,4,light);
    return;
  }else if(prop==='rabbit'){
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
    if(prop==='piano'&&flash)snow(14,36,77,13);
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
  }else if(typeof riftProps==='object'&&Object.hasOwn(riftProps,prop)){
    // Second-act props live with the act in rift.js.
    riftProps[prop]({box,edge,oval,star,heart,snow,ink,paper,light,sun,leaf,pink,brown});
    return;
  }else{
    edge(32,2,40,68,'#ff9bbd');edge(35,5,34,60,'#ffebf0');
    box(46,6,12,3,ink);heart(52,21,'#e9275e');
    for(let i=0;i<9;i++){
      const h=[4,8,15,8,18,10,14,8,5][i];
      box(39+i*3,40-Math.floor(h/2),2,h,'#ae4261');
    }
    edge(44,53,16,7,leaf);
  }
  if(!['plaque','clock','parcel','address','envelope'].includes(prop)){
    star(16,16);star(87,58);
  }
}
