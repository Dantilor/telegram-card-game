// Лампы с поворотными головами, свет на полу сцены, перспективный пролёт, фонтаны и салют.
window.FinaleSky=(canvas,mode)=>{
 const c=canvas.getContext('2d'),less=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const rnd=Math.random,{sin,cos,PI}=Math,tau=PI*2,clamp=x=>Math.min(1,Math.max(0,x));
 let edit,raf,zero=Date.now(),w,h,u,frameAt=0;
 const pts=Array.from({length:520},()=>[rnd(),rnd(),rnd(),rnd()]);
 function glow(x,y,r,sy,color,p){
   if(p<=0)return;
   c.save();c.translate(x,y);c.scale(1,sy);c.globalAlpha=clamp(p);
   const g=c.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,'#fff9e8');g.addColorStop(.14,color+'bf');g.addColorStop(1,color+'00');
   c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 function beam(x,y,bx,by,width,col,p){
   if(p<.001)return;
   c.save();c.globalCompositeOperation='lighter';
   const g=c.createLinearGradient(x,y,bx,by);
   g.addColorStop(0,col+'bb');g.addColorStop(.42,col+'3a');g.addColorStop(1,col+'05');
   c.fillStyle=g;
   for(let j=1;j<=3;j++){
     const a=width*j/3;
     c.globalAlpha=clamp(p*(4-j)*.16);
     c.beginPath();c.moveTo(x-u*.006,y);c.lineTo(x+u*.006,y);c.lineTo(bx+a,by);c.lineTo(bx-a,by);c.closePath();c.fill()
   }
   glow(bx,by,width*1.52,.092,col,p*.8);
   glow(x,y,u*.068,.72,col,p);glow(x,y,u*.125,.039,col,p);
   c.restore()
 }
 function sparks(t,scale){
   if(t<0||t>5.5)return;
   c.save();c.globalCompositeOperation='lighter';
   const g=h*1.17;
   for(let i=0;i<pts.length;i++){
     const [a,b,z,f]=pts[i],side=i%2?1:-1,k=t-a*2.35;
     if(k<0||k>1.8)continue;
     const vx=(b-.33)*u*.27*side,vy=-h*(.25+.92*z)*scale;
     const x=w*(.5-side*(i%4<2?.36:.46))+vx*k,y=.73*h+vy*k+.5*g*k*k;
     if(y>.738*h)continue;
     c.globalAlpha=clamp((1.5-k)*1.6)*(.54+f*.46);c.lineWidth=.65+f*1.45;c.strokeStyle=z>.65?'#fff5b3':'#ffb73a';
     c.beginPath();c.moveTo(x,y);c.lineTo(x-vx*.016,y-(vy+g*k)*.016);c.stroke()
   }
   for(const s of [-1,1])glow(w*(.5+s*.36),h*.73,u*.13,.5,'#ffb635',clamp(2.5-t)*.83);
   c.restore()
 }
 function firework(x,y,t,col){
   if(t<0||t>1.85)return;
   c.save();c.globalCompositeOperation='lighter';glow(x,y,u*.17,.95,col,Math.exp(-5*t));
   for(let i=0;i<112;i++){
     const [a,b,z]=pts[i],v=u*(.4+b*.38),ang=tau*a,dx=v*cos(ang),dy=v*sin(ang);
     const pos=k=>(1-Math.exp(-2.7*k))*.37;
     const q=pos(t),d=pos(Math.max(0,t-.072)),g=u*.087;
     c.globalAlpha=clamp((1.7-t)*.86)*(.53+.45*z);c.strokeStyle=i%4?col:'#fff9dd';c.lineWidth=.7+z*1.45;
     c.beginPath();c.moveTo(x+dx*d,y+dy*d+g*(t-.072)**2);c.lineTo(x+dx*q,y+dy*q+g*t*t);c.stroke()
   }
   c.restore()
 }
 function fall(t){
   if(t>14)return;
   c.save();
   for(let i=0;i<245;i++){
     const [a,b,z,f]=pts[i],q=t-z*9;
     if(q<0||q>5.4)continue;
     const x=a*w+sin(q*3+f*12)*u*.05,y=h*(-.04+q*(.20+f*.19)+q*q*.018);
     if(y>h||x>w*.24&&x<w*.76&&y<h*.76)continue;
     c.save();c.translate(x,y);c.rotate(q*(b*4+1));c.fillStyle=['#ffd270','#fff5c3','#e9a932','#80bbff'][i%4];c.globalAlpha=.94;
     c.fillRect(0,0,(3+4*f)*sin(q*9+z),4+b*9);c.restore()
   }
   c.restore()
 }
 function draw(){
   const now=Date.now(),t=less?2:(now-zero)/1000,d=Math.min(window.devicePixelRatio||1,1.65,2050/Math.max(innerWidth,innerHeight));
   const movie=mode==='encore'||mode==='overture',win=mode==='champion',arena=movie||win||mode==='launch';
   if(!less)raf=requestAnimationFrame(draw);
   if(!less&&now-frameAt<(movie||t<6?15:31))return;
   frameAt=now;w=innerWidth;h=innerHeight;u=Math.min(w,h);
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
   c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
   let level=arena?.73:.16,hit=-1,speed=.02;
   if(mode==='encore'&&edit){
     const f=FinaleDirector.frame(mode,t,edit),part=f.scene?.name;
     const pace=f.local*5+.51*f.local*f.local;
     level={sealed:.36,hidden:.18,rank:.89,duel:.83,pulse:.5+.27*cos(pace),question:.09,silence:0}[part]||0;
     if(['duel','rank'].includes(part))hit=f.local;
     if(part==='rank'&&f.scene.place===3&&!less)sparks(f.local,.68);
     if(part==='pulse'&&!less){
       const dir=cos(pace),hot=.15+.85*Math.pow(Math.abs(dir),2);
       const bx=w*(.5+.23*dir);
       beam(w*.5,-h*.04,bx,h*.72,u*.29,'#ffc056',hot);
       glow(bx,h*.47,u*.21,1,'#ffb74e',hot*.31)
     }
     speed=.08;
   }else if(movie){
     const f=FinaleDirector.frame(mode,t);
     level=[.29,.87,.86,mode==='encore'?.13:1][f.index]||0;
     if(t<.35)level=0;
     if(f.index===1||f.index===2||f.index===3&&mode==='overture')hit=f.local;
     if(mode==='encore'&&t>9.75)level=0;
     speed=.1;
   }
   if(win)hit=t;
   for(const side of [-1,1])for(let i=0;i<3;i++){
     const x=w*(.5+side*(.42-i*.093)),y=h*(.035+i*.021);
     const power=level*(movie?clamp((t-.35-i*.67)*15):1);
     const q=sin(t*(arena?.93:.4)+i*1.19)+.2*sin(1.7*t);
     beam(x,y,w*(.5+side*(q*.24+(i-1)*.095)),.737*h,u*(.19+.03*i),i===1?'#ffc664':'#62aaff',power);
   }
   if(arena){
     for(const side of [-1,1])for(let i=0;i<2;i++){
       beam(w*(.5+side*(.31+i*.13)),.73*h,w*(.5+side*(.2+.22*cos(t*.62+i*2))),-.1*h,.13*u,i?'#ffd27a':'#5290ff',level*.56)
     }
   }
   c.save();c.globalCompositeOperation='lighter';
   const fly=!less&&hit>=0?1-Math.exp(-hit*2.6):0;
   for(let i=0;i<(arena?340:95);i++){
     const [a,b,z,f]=pts[i],depth=.07+((z+3-fly*.78-t*speed%1)%1);
     const px=(a-.5)*w*1.4/depth,py=(b-.5)*h*1.42/depth;
     if(Math.abs(px)>w*.55||Math.abs(py)>h*.65)continue;
     const size=Math.min(3,.8/depth),x=px+w/2,y=py+h*.43;
     c.globalAlpha=(.58+.39*sin(f*19+t*3))*(arena?1:.6);c.fillStyle=i%3?'#ffc95e':'#d0ecff';c.fillRect(x,y,size,size);
     if(hit>=0&&hit<1.6&&!less){
       c.strokeStyle=c.fillStyle;c.beginPath();c.moveTo(x,y);c.lineTo(x+px*.16*(1-fly),y+py*.16*(1-fly));c.stroke()
     }
   }
   if(!less&&hit>=0&&hit<1.18){
     c.globalAlpha=.73*(1-hit/1.18)**2;c.strokeStyle='#ffda84';c.lineWidth=2;
     c.beginPath();c.arc(w/2,h*.44,u*.12+Math.sqrt(hit)*Math.max(w,h)*.69,0,tau);c.stroke()
   }
   c.restore();
   if(!less&&mode==='overture'&&t>9.6)sparks(t-9.6,.89);
   if(!less&&win){
     sparks(t,1.03);fall(t);
     for(const [x,y,a,col] of [[.13,.25,.12,'#ffc554'],[.84,.18,.51,'#a9d8ff'],[.92,.36,1.37,'#ffbb44'],[.19,.13,2.31,'#ffca52'],[.8,.26,3.56,'#ffdc76'],[.14,.28,4.7,'#9cc8ff']])firework(x*w,y*h,t-a,col)
   }
 }
 draw();
 return {change(k,offset=0,plan){mode=k;edit=plan;zero=Date.now()-offset*1000;if(less)draw()},stop(){if(raf)cancelAnimationFrame(raf)}}
};
