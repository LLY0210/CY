'use strict';
// Integer-grid artwork shared by the table, menu and visitor poses.
const Poses=(()=>{
  function pen(canvas,w,h,res=1){
    if(canvas.width!==w*res||canvas.height!==h*res){canvas.width=w*res;canvas.height=h*res;}
    const c=canvas.getContext('2d');
    c.setTransform(res,0,0,res,0,0);
    c.clearRect(0,0,w,h);
    c.imageSmoothingEnabled=res>1;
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
    const bowl=dish==='noodles',pot=dish==='toast';
    const rim=bowl?14:17;
    oval(0,5,rim,6,'#82432e55');
    if(bowl||pot){
      oval(0,2,rim-1,8,dark);oval(0,2,rim-2,7,bowl?'#1f5351':'#183734');
      oval(-1,1,rim-3,7,bowl?'#588886':'#426654');
      if(pot)for(const d of [-1,1])rect(17*d-2,-4,5,4,dark);
      c.translate(0,-3);
    }else{
      oval(0,2,17,7,dark);oval(0,2,16,6,'#ce9270');
    }
    oval(0,0,rim,7,dark);oval(0,0,rim-1,6,pot?'#2a5445':cream);
    oval(0,0,rim-3,5,bowl?'#368d9b':pot?'#19342d':'#d99d66');
    oval(0,0,rim-4,4,pot?'#637e68':'#ffeeb9');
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
      oval(0,0,r,left+1,'#783315');oval(-1,-1,r-1,left,'#b3561b');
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
      oval(0,0,11,5,'#4c261c');oval(0,0,10,4,'#833917');
      // Loops of noodles under the pork and greens.
      for(let i=0;i<left+1;i++){
        const a=i*2-left;
        oval(a,0,3,3,'#f8cb74');oval(a,0,2,2,'#ac5b25');
        line(a-1,2,3,-4,cream);
      }
      for(const d of [-1,1]){
        oval(d*7,0,2,3,'#1f4a27');line(d*7,-1,-d*2,4,green);
        onion(d*8-2,2);onion(d*10-1,-1);onion(d*5-1,-4);
      }
      for(const [a,b,n] of [[-7,-3,3],[0,-4,2],[6,-2,3],[-4,0,1],[3,0,2]]){
        if(left<n)continue;
        oval(a,b,3,2,'#50251c');oval(a,b-1,3,2,'#a54816');
        rect(a-2,b-3,3,2,'#eb902f');rect(a+1,b-2,2,1,'#ffb457');
        rect(a-1,b,2,1,'#ce6920');rect(a-1,b-3,1,1,'#ffda8b');
      }
    }
    if(left&&dish==='fish'){
      oval(0,0,14,5,'#8e4117');oval(0,-1,13,4,'#ce6d25');
      if(left>1)for(const d of [-1,1]){
        line(7,-2,5,4*d,dark,2);line(9,-2,4,3*d,'#eb8d35');
        line(13,-2,0,3*d,'#994318');
      }
      oval(left*2-6,-2,5+2*left,4,'#672f1a');
      oval(left*2-6,-3,4+2*left,3,'#b4571d');
      oval(-7,-3,3,3,'#d78436');rect(-9,-5,2,2,cream);rect(-9,-4,1,1,dark);
      for(let a=-4;a<left*5-5;a+=4){
        line(a,-5,2,4,'#74371c');line(a+1,-5,2,3,'#ffbd68');
      }
      onion(-5,1);onion(4,2);line(-5,-6,9,2,green);line(-2,-4,7,-3,'#9cc735');line(-1,-6,6,2,red);
    }
    if(left&&pot){
      oval(0,0,14,5,'#dda050');oval(0,-1,13,4,'#fff2bb');
      for(const [a,b,n] of [[-7,-3,3],[0,-4,2],[7,-3,3],[-10,0,2],[-3,0,1],[4,0,2],[-6,3,3],[1,3,1],[8,2,3]]){
        if(n>left)continue;
        rect(a-2,b-4,6,5,'#a6581c');rect(a-2,b-3,5,4,'#ffe5a0');
        rect(a-2,b-4,5,3,'#e29337');rect(a-2,b-4,4,1,'#ffcb60');
        rect(a,b-3,2,1,'#cb671b');rect(a-1,b-1,2,1,cream);
      }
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
  function coconut({oval,line,rect},x,y){
    oval(x,y,8,8,'#84472c');oval(x,y,7,7,'#dbac6e');
    oval(x-1,y-1,6,6,'#ffebc1');oval(x-3,y-2,3,4,'#fffbe6');
    oval(x,y-6,5,2,'#fffbe6');rect(x-1,y-7,3,2,'#965c34');
    line(x,y-7,-6,-10,'#7c4227',2);line(x,y-7,-6,-10,'#ffca86');
  }
  function drinkIcon(canvas){coconut(pen(canvas,22,28),11,18);}
  const face=document.createElement('canvas');
  function mascot(c,id){
    const [rim,,,,cream]=Visitor.styles[id].palette;
    function body(x,y,rx,ry,angle=0){
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
      c.fillStyle=cream;c.fill();c.strokeStyle=rim;c.lineWidth=.9;c.stroke();
    }
    function arm(x,y,mx,my,hx,hy){
      c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(mx,my,hx,hy);
      c.strokeStyle=rim;c.lineWidth=5.8;c.stroke();
      c.strokeStyle=cream;c.lineWidth=4;c.stroke();
    }
    return {body,arm};
  }
  function recline(canvas,id,t,tap,sleeping=false){
    const {c,oval,rect,line,heart}=pen(canvas,76,60,5);
    const {body,arm}=mascot(c,id);
    const sway=Math.floor(t/520)%2, lift=tap?1:0;
    oval(36,41,23,9,'#4825314a');
    // A tilted head on a cushion, bent knees and two foreshortened feet.
    oval(43,27,17,12,'#532c3f');oval(43,26,16,11,'#cc8767');oval(43,25,15,10,'#ffc890');
    for(let i=-1;i<=1;i++)line(33,22+4*i,15,5,'#fff3ca',2);
    body(35,35,12,8,-.4);
    for(const i of [0,1]){
      const x=22+6*i,y=38+5*i-(i?sway:0);
      body(x+2,y,7,4,-.23);body(x-2,y,2.9,3.8,.12);
    }
    c.save();c.translate(43,22+sway);c.rotate(.36);
    Visitor.draw(face,id,'down',0,sleeping||t%3200>3020,'phone');
    c.drawImage(face,-18,-20,36,32);c.restore();
    // On waking up the visitor lifts the phone away from their face.
    const px=sleeping?39:28,py=sleeping?27+sway:30-lift;
    arm(39,34,39,39,px+5,py+3);
    c.save();c.translate(px,py);c.rotate(sleeping ? .32 : -.30);
    rect(-5,-7,11,16,'#692939');rect(-6,-6,13,14,'#692939');
    rect(-5,-6,11,13,'#da4774');rect(-5,-6,10,12,'#ff9bbd');
    rect(-4,-6,8,1,'#ffe0e9');rect(-5,-5,1,9,'#ffd1e1');
    rect(-4,-5,4,4,'#853048');rect(-3,-4,2,2,'#b8e4ed');heart(0,1,'#e9275e');
    c.restore();
    for(const i of [-1,1])body(px+i*6,py+3,2.1,2.8,i*.12);
    if(sleeping){
      for(const [x,y,w] of [[56,12,4],[62,5,6]]){
        rect(x,y,w,1,cream);line(x+w-1,y,1-w,w-1,cream);rect(x,y+w-1,w,1,cream);
      }
    }else if(tap)heart(26,13,'#f94f72');
    else{rect(17,21,5,1,cream);rect(19,19,1,5,cream);}
  }
  // Cut portions from the same pastry, keeping the cream layers full-size.
  function napoleon({c,oval,rect},image,left,bite){
    oval(48,63,20,6,'#81412777');
    oval(48,61,20,6,dark);oval(48,60,19,6,cream);
    oval(48,60,17,4,'#e3ac6f');oval(48,60,16,3,'#ffebc2');
    const remaining=left-(bite>.04?1:0);
    if(remaining&&image.naturalWidth){
      c.drawImage(image,0,0,image.naturalWidth*remaining/3,image.naturalHeight,30,50,12*remaining,12);
    }
    for(let i=remaining;i<3;i++){
      rect(34+i*12,61,1.2,.7,'#c8792a');rect(38+i*12,59,1,.6,'#ad5919');
      rect(36+i*12,62,.6,.8,'#ebac55');
    }
  }
  function seated(canvas,id,t,dish,left,bite,drink,extraSetting=false,pastry,held,sip){
    const p=pen(canvas,96,76,5),{c,rect,oval,line,heart}=p;
    const {body,arm}=mascot(c,id);
    const white=Visitor.styles[id].palette[4];
    const lift=Math.min(1,Math.sin(sip*Math.PI)*1.5);
    const eating=bite>0,finished=left===0, sway=Math.floor(t/660)%2;
    const reach=eating?Math.round(Math.sin(Math.PI*bite)*14):0;
    // The upper body ends at the far edge of the tabletop.
    oval(48,50,12,4,'#9d532e36');
    body(48,45,8.5,10);
    rect(37,51,23,6,'#ffd3a8');rect(37,51,23,1,'#df8b60');
    Visitor.draw(face,id,'down',0,finished||t%3700>3540,reach>10||lift>.8?'bite':'sit');
    c.drawImage(face,30,13+sway+(reach>8?2:0),36,32);
    body(55,51,3.3,2.65);
    const serving=dish||held;
    if(serving==='cake')napoleon(p,pastry,left,bite);
    else if(serving)food(p,48,59,serving,left);
    if(dish&&held&&held!==dish){
      if(held==='cake'&&pastry.naturalWidth){
        oval(21,56,10,3,dark);oval(21,55,10,3,cream);
        c.drawImage(pastry,11,50,20,7);
      }else if(held==='toast'){
        c.save();c.translate(20,54);c.scale(.53,.53);
        food(p,0,0,'toast',3);c.restore();
      }
    }
    if(extraSetting)for(const x of [18,67]){
      for(const d of [0,3]){
        line(x+d,62,11,9,dark,2);line(x+d,62,11,9,'#d58b45');
        rect(x+d,62,2,2,red);
      }
    }
    const hx=37+Math.round(reach*.36),hy=50-Math.round(reach*.65);
    arm(40,45,38,47,hx,hy);
    if(dish==='cake'){
      if(bite>.04&&bite<.62&&pastry.naturalWidth){
        const w=pastry.naturalWidth/3;
        c.drawImage(pastry,w*(left-1),0,w,pastry.naturalHeight,hx-2,hy-5,10,7);
      }
    }else if(dish&&!finished){
      line(hx-3,hy-1,9,5,'#573341',2);line(hx-3,hy-1,9,5,cream);
      oval(hx+6,hy+4,3,2,'#71566c');oval(hx+6,hy+3,3,1,'#c7e1ee');
      if(reach>1){
        oval(hx+6,hy+2,2,1,dish==='chicken'?gold:cream);
        rect(hx+6,hy+1,2,1,dish==='noodles'?green:dish==='toast'?gold:red);
      }
    }
    body(hx,hy,2.8,2.8);
    oval(73,58,8,2,'#9351265e');
    if(drink==='coconut'){
      const x=74-Math.round(20*lift),y=51+Math.round(4*lift);
      if(lift)arm(55,46,x+8,y+7,x+6,y+2);
      coconut(p,x,y);
      if(lift)body(x+6,y+2,2.7,2.8);
    }else if(drink==='coffee'){
      oval(77,53,4,4,dark);oval(77,53,3,3,cream);oval(77,53,2,2,'#d29965');
      oval(72,54,5,5,dark);rect(67,50,11,5,dark);
      oval(72,54,4,4,'#b9daca');rect(68,50,9,5,'#b9daca');
      oval(72,50,5,2,cream);oval(72,50,4,1,'#78432e');
      for(const x of [70,73])line(x,46-sway,1,-4,'#fff5da');
    }
    if(finished||reach>10||lift>.7)heart(65,24-sway,'#ef4e64');
    if(finished)heart(30,18+sway,'#ff864e');
  }
  // Lying on the black sofa to watch TV, seen from behind: feet to the left, head on the armrest
  // to the right, hugging the white rabbit, whose head and ears peek up over the visitor's side.
  // A squeeze (0–1) pulls it closer.
  // extra: mask (a sheet mask on the face), sip (0–1, lifting the milk to drink), milk (what is left, 0–1).
  function cuddle(canvas,id,t,squeeze=0,extra={}){
    const {c,heart}=pen(canvas,96,56,5);
    const {body,arm}=mascot(c,id);
    const {mask=false,sip=0,milk=null}=extra||{};
    const breath=Math.sin(t/900)*.45, s=mask?0:Math.sin(Math.min(1,squeeze)*Math.PI);
    const lift=sip>0?Math.min(1,Math.sin(sip*Math.PI)*1.6):0;
    const fur='#fffaf2',seam='#9a7466',inner='#f7b9b4';
    function blob(x,y,rx,ry,angle,fill,line=seam,width=.9){
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
      c.fillStyle=fill;c.fill();if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke();}
    }
    // Shadow on the knitted blanket.
    blob(50,51,30,4.5,0,'#5b31402e',null);
    // The rabbit held at the chest, facing us: long ears first, then its round head.
    const rx=61-s, ry=27+s*.8;
    for(const [d,tilt] of [[-1,-.42],[1,-.12]]){
      const wiggle=tilt+Math.sin(t/430+d)*.05*(1+s*3);
      c.save();c.translate(rx+d*3.4,ry-5);c.rotate(wiggle);
      blob(0,-8.5,3.1,9,0,fur);blob(0,-9,1.4,6.6,0,inner,null);
      c.restore();
    }
    blob(rx,ry,8.2,7,0,fur);
    for(const d of [-1,1]){
      blob(rx+d*3,ry,.95,1.25,0,'#4d2c35',null);
      blob(rx+d*4.8,ry+2.3,1.6,.9,0,'#f6a9a6aa',null);
    }
    blob(rx,ry+1.6,.9,.65,0,'#e48c8f',null);
    // The visitor's back, stretched along the seat; feet tucked up at the far end.
    for(const [x,y,a] of [[27,44,-.5],[31,48,-.2]])body(x,y,4.4,2.7,a);
    body(51,41-breath*.4+s*.4,21+s,11.5-s*.6,-.08);
    // One arm round the rabbit, its paw resting on the rabbit's cheek. To drink, the same arm
    // lets go and brings the glass round to the face, which is turned toward the TV, beyond the head.
    const hand=[55+s+(86-55)*lift,29+(24-29)*lift];
    if(lift>0){
      // Drawn before the head, so the head hides the hand where the glass meets the face.
      arm(60,39,70+8*lift,40-6*lift,hand[0],hand[1]);
      glass(hand[0]+2.5,hand[1]-3.5,-.2-1.05*lift);
      body(hand[0],hand[1],2.7,2.8);
    }else{
      arm(60,39,54,34,hand[0],hand[1]);
      body(hand[0],hand[1],2.7,2.8);
    }
    // The back of the head on the armrest, tipped toward the TV; it nuzzles in on a squeeze.
    // A sheet mask shows only as its wet white edge past the cheek on the TV side.
    Visitor.draw(face,id,'up',0,false,'sit');
    c.save();c.translate(76-s*2.5,29+breath+s);c.rotate(-.4+.12*s);
    if(mask){blob(13.4,3.5,3.6,6.6,.32,'#f4fbff','#9fb8c6',.8);blob(14.6,1.6,1,2.2,.32,'#ffffffcc',null);}
    c.drawImage(face,-18,-17,36,32);c.restore();
    if(s>.2){heart(55,7-Math.round(s*3),'#f94f72');heart(73,10-Math.round(s*2),'#ff864e');}
    function glass(x,y,angle){milkGlass(c,x,y,angle,.72,milk,mask);}
  }
  // A tumbler of warm milk; with the mask on, it gets a straw. Between sips it stands by the
  // visitor's hand (#couch-milk), drawn here at a larger size.
  function milkGlass(c,x,y,angle,size,milk,mask){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
      c.beginPath();c.moveTo(-3,-5);c.lineTo(3,-5);c.lineTo(2.4,5);c.lineTo(-2.4,5);c.closePath();
      c.fillStyle='#bcd6e260';c.fill();
      const top=5-9.4*Math.max(0,Math.min(1,milk??1));
      if(milk!==0){
        c.save();c.clip();c.fillStyle='#fff7e6';c.fillRect(-4,top,8,10);
        c.fillStyle='#e9d2a6';c.fillRect(-4,top,8,.9);c.restore();
      }
      c.strokeStyle='#7f9aa8';c.lineWidth=.8;c.stroke();
      if(mask){c.strokeStyle='#ff8fa8';c.lineWidth=1;c.beginPath();c.moveTo(.8,3);c.lineTo(1.6,-8.5);c.stroke();}
      c.restore();
  }
  function milk(canvas,left,mask){
    const {c}=pen(canvas,10,14,8);
    if(left!==null)milkGlass(c,5,8.4,0,1,left,mask);
  }
  return {recline,seated,cuddle,milk,thumbnail,drinkIcon};
})();
