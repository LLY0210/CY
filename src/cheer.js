'use strict';
// Positions are in a 180 × 130 stage. A lightstick rotates about the paw
// holding it, independently of the face, feet and the other arm.
function playCheer(canvas, avatar, {pair=false, lit=false, wave=0, guest=false}){
  const c=canvas.getContext('2d'), {reduced}=Site;
  const friend=(avatar+1)%Visitor.styles.length;
  const cast=(pair?(guest?[friend,avatar]:[avatar,friend]):[avatar]).map(id=>{
    const face=document.createElement('canvas');
    Visitor.draw(face,id,'down',0,false,wave>1?'encore':wave?'cheer':'hold');
    return {face,palette:Visitor.styles[id].palette};
  });
  c.setTransform(canvas.width/180,0,0,canvas.height/130,0,0);
  c.imageSmoothingEnabled=true;
  function pill(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function star(x,y,r,color){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,d=i%2?r*.32:r;
      c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    c.fill();
  }
  function heart(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    c.beginPath();c.moveTo(0,2.6);
    c.bezierCurveTo(-5.4,-.25,-2.5,-4.1,0,-1.7);
    c.bezierCurveTo(2.5,-4.1,5.4,-.25,0,2.6);
    c.fillStyle='#ff90b6';c.fill();
    pill(-2.05,-1.62,.92,.72,.36,'#fff5ea');c.restore();
  }
  function stick(x,y,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    const edge='#9b3859';
    pill(-4,-12,8,21,1.8,edge);
    pill(-3,-11,6,19,1,'#ff93b9');
    pill(-2.6,-10,1,17,.5,'#ffdaea');
    pill(-2,6,4,1,.5,'#c95577');
    pill(-1.5,-8,3,3,1.5,edge);
    pill(-.9,-7.4,1.8,1.8,.9,lit?'#fff5ae':'#f6abbc');
    if(lit){
      c.shadowColor='#ff75ad';c.shadowBlur=44;
      pill(-5,-52,10,42,1.8,'#ffc1de');
      c.shadowColor='#fff5fc';c.shadowBlur=14;
    }
    pill(-4.8,-52,9.6,42,1.5,lit?'#ff8ab7':edge);
    c.shadowBlur=0;
    pill(-3.9,-51,7.8,40,1,lit?'#fffef9':'#f1dae3');
    pill(-3.7,-50,1,38,.5,'#fff');
    star(0,-47,2,'#ee6792');star(-1,-15,1.6,'#ed7298');star(1.7,-17,1,'#ea779b');
    c.rotate(-Math.PI/2);
    c.font='900 6.7px Arial, sans-serif';c.textAlign='center';
    c.fillStyle='#dd557e';c.fillText('Sebrina',31.5,2.4,26);
    c.restore();
  }
  function dancer({face,palette},side,t){
    const [rim,,,,white]=palette;
    const beat=wave?Math.sin(7*t):0;
    const hop=Math.abs(beat)*4;
    const x=90+side*32;
    c.save();c.translate(x,119);
    if(pair)c.scale(.82,.82);
    c.fillStyle='#351a2f6b';c.beginPath();c.ellipse(0,0,26-hop,4,0,0,Math.PI*2);c.fill();
    c.translate(beat*2,-hop);c.rotate(beat*.07);
    const arms=[];
    for(const d of [-1,1]){
      // The owner offers the spare stick between the two characters.
      // Once accepted, each fan holds one in the outside hand.
      const holds=!pair||(lit?side===d:side<0);
      const outer=side===d;
      const handX=d*(pair&&!outer?37:holds?37:24);
      const handY=holds?(wave?-53+d*beat*3:lit?-46:-27):outer?-15:-25-handX*beat*.07;
      arms.push({d,handX,handY,holds,outer});
    }
    // Draw the outer silhouette before filling the joints.
    for(const border of [true,false]){
      const color=border?rim:white, inset=border?0:1.75;
      pill(-16+inset,-43+inset,32-2*inset,35-2*inset,16-inset,color);
      c.lineCap='round';
      c.strokeStyle=color;
      for(const {d,handX,handY} of arms){
        c.lineWidth=14-2*inset;c.beginPath();
        c.moveTo(d*6,-16);c.lineTo(d*7,-6-Math.max(0,d*beat)*5);c.stroke();
        c.lineWidth=11.6-2*inset;c.beginPath();
        c.moveTo(d*10,-33);c.quadraticCurveTo(d*22,lit?-32:-29,handX,handY);c.stroke();
      }
    }
    for(const {d,handX,handY,holds,outer} of arms){
      if(holds){
        const angle=pair?(outer?d*.24+beat*.1:0):d*.33+beat*.31;
        stick(handX,handY,angle);
        pill(handX-5,handY-5,10,11,5,rim);pill(handX-3.5,handY-3.5,7,8,3.5,white);
      }
    }
    c.drawImage(face,-36,-98,72,64);
    c.restore();
  }
  function paint(t){
    c.clearRect(0,0,180,130);
    if(lit){
      for(let i=0;i<16;i++){
        const x=90+(i%2?1:-1)*(20+i*19%65);
        const y=12+(i*31%96)+Math.sin(t*3+i)*3;
        star(x,y,2.5+Math.cos(i+3*t),i%3?'#fff7c0':'#ffb3cf');
      }
      if(pair)heart(90,36+Math.sin(t*4)*2,3.8);
    }
    if(wave)for(let i=0;i<6;i++){
      const y=(t*.72+i/6)%1;
      c.globalAlpha=Math.sin(y*Math.PI);
      heart(90+(i%2?1:-1)*(58+11*Math.sin(i+y*5)),113-y*97,1.45);
    }
    c.globalAlpha=1;
    cast.forEach((actor,i)=>dancer(actor,pair?i*2-1:0,t));
  }
  const start=performance.now();
  let frame,last=-Infinity;
  function animate(now){
    if(now-last>=1000/30){paint((now-start)/1000);last=now;}
    frame=requestAnimationFrame(animate);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    if(!lit||reduced.matches)paint(.18);
    else {last=-Infinity;animate(performance.now());}
  }
  refresh();
  reduced.addEventListener('change',refresh);
  return ()=>{cancelAnimationFrame(frame);reduced.removeEventListener('change',refresh);};
}
