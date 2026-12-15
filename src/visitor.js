'use strict';
// A single cream-and-pink mascot in four moods. All poses share a 36 × 48
// coordinate system, including the portraits and separate head for activities.
const Visitor=(()=>{
  const palette=['#b85c7c','#cf6489','#f7b3c9','#ffe6ed','#fffaf6'];
  const styles=['弯弯笑眼','星星眼','爱心眼','淡定脸'].map(name=>({name,palette}));
  const [rim,ink,low,,cream]=palette;
  const cloud=new Path2D('M18 10.8 Q16.2 9.6 14.3 10.9 C12.8 9.1 9.8 9.5 9.6 12.5 C6 12.2 5.5 16.3 8.6 18.6 C6.8 19.8 8.5 22.8 10.4 23.2 C10.4 25.2 12.8 26.4 14.6 26 C16.2 27.9 19.8 27.9 21.4 26 C23.3 26.4 25.6 25.2 25.6 23.2 C27.6 22.8 29.2 19.8 27.4 18.6 C30.5 16.3 30 12.2 26.4 12.5 C26.2 9.5 23.2 9.1 21.7 10.9 Q19.8 9.6 18 10.8Z');
  const heart=new Path2D('M0 1.9 C-3.9 -.2 -1.65 -3.2 0 -1.35 C1.65 -3.2 3.9 -.2 0 1.9Z');
  const star=new Path2D('M0 -2.05 Q.35 -.38 1.95 0 Q.35 .32 0 2.05 Q-.35 .32 -1.95 0 Q-.35 -.38 0 -2.05Z');
  function draw(canvas,id,dir='down',step=0,blink=false,pose=''){
    const c=canvas.getContext('2d');
    const side=dir==='right'||dir==='left',back=dir==='up',portrait=canvas.classList.contains('face-only');
    const res=6,h=pose?32:portrait?34:48;
    if(canvas.width!==36*res||canvas.height!==h*res){canvas.width=36*res;canvas.height=h*res;}
    c.setTransform(res,0,0,res,0,0);c.clearRect(0,0,36,h);
    c.lineJoin=c.lineCap='round';
    function paint(path,fill='',width=0,color=rim){
      const shape=typeof path==='string'?new Path2D(path):path;
      if(fill){c.fillStyle=fill;c.fill(shape);}
      if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(shape);}
    }
    function oval(x,y,rx,ry,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
    }
    function limb(path,size){
      paint(path,'',size+1.6);paint(path,'',size,cream);
    }
    if(dir==='left'){c.translate(36,0);c.scale(-1,1);}
    if(!pose&&!portrait){
      // Trailing heel lifts on each step. Swing the arms in opposition.
      for(const d of [-1,1]){
        const lift=step===d?2.45:0;
        const x=18+(side?d*(step?4:1.55):d*3.35);
        limb('M'+(18+d*2.7)+' 39 Q'+x+' 41 '+x+' '+(44.1-lift),4.95);
      }
      c.translate(0,step?-.7:0);
      const body='M13.7 26 Q9.3 30.5 10.9 36.3 Q11.2 40.3 13.1 41.3 L22.9 41.3 Q24.8 40.3 25.1 36.3 Q26.7 30.5 22.3 26 Z';
      for(const border of [true,false]){
        paint(body,cream,border?.8:0);
        if(!side)for(const d of [-1,1]){
          c.save();c.translate(18,30);c.scale(d,1);
          paint('M4.1 -.7 Q8 .5 9.9 '+(5+step*d*2.5),'',border?5.3:3.7,border?rim:cream);
          c.restore();
        }
      }
      paint('M11.9 39 Q18 37 24.1 39 L23.1 42 L12.9 42Z',cream);
      paint('M17.3 42 Q18 40.5 18.7 42','',.8);
      if(side){
        limb('M17 31 Q16.3 34 '+(17+step*4.2)+' 36.5',3.65);
      }
    }
    if(portrait){c.translate(18,17);c.scale(1.19,1.19);c.translate(-18,-14.5);}
    if(pose){c.translate(18,16.3);c.scale(1.12,1.12);c.translate(-18,-14.5);}
    // The white centre of the curl follows the movement of the tip.
    const tip=step*.85;
    const curl='M18 9 C18 5.8 '+(21+tip)+' 1.35 '+(24+tip)+' 2.4';
    paint(curl,'',1.9);paint(curl,'',.78,cream);
    paint(cloud,cream,.86);
    paint('M18 8.2 C15.35 5.95 13.05 9.7 17.4 10.85 Q18 11.1 18.6 10.85 C22.95 9.7 20.65 5.95 18 8.2Z',low,.72);
    if(back)return;
    if(side){c.translate(9,0);c.scale(.7,1);}
    const mood=pose==='encore'?(id===2?1:2):id;
    const cheering=pose==='cheer'||pose==='encore';
    for(const d of [-1,1]){
      const x=18+d*4.25;
      oval(18+d*6.28,20.95,1.75,.59,low);
      oval(18+d*6.28,20.91,1.18,.35,ink);
      c.save();c.translate(x,17.35);
      if(blink)paint('M-1.6 .1 Q0 1 1.6 .1','',.77);
      else if(mood===0)paint('M-1.7 .72 C-1.2 -1.66 .97 -1.66 1.62 .72','',1.05,ink);
      else if(mood===1)paint(star,'#ffe0e8',.8,ink);
      else if(mood===2)paint(heart,ink,.24,ink);
      else{
        paint('M-1.8 -.48 L1.8 -.48','',.89,rim);
        oval(0,.35,.91,1.3,rim);
      }
      c.restore();
    }
    if(pose==='bite'||mood===1&&!cheering){
      oval(18,22.72,1.6,1.82,ink);oval(18,22.72,.84,1.04,cream);
    }else if(cheering){
      paint('M15.55 21.7 Q18 22.36 20.45 21.7 C20.22 26 15.78 26 15.55 21.7Z',ink,.46,ink);
      paint('M16.5 23.67 Q18 22.8 19.6 23.67 Q18 25.15 16.5 23.67',low);
    }else if(mood===3)paint('M16.8 23 L19.2 23','',.82,rim);
    else if(mood===2)paint('M15.75 22 Q16.9 24.17 18 22.36 Q19.1 24.17 20.25 22','',.78,ink);
    else paint('M16.5 22.44 Q18 24.68 19.5 22.44','',.79,ink);
  }
  return {styles,draw};
})();
