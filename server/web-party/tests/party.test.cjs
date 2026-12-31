const test=require('node:test'),assert=require('node:assert/strict');
const Lobby=require('../show/01_LOBBY/shared/room.js'),server=require('../show/rooms.cjs');
test('Сеть. 3 участника, 18 разных карт, начало нового цикла и защита от двойного нажатия',async t=>{
 if (process.env.GNH_LOCAL_DATABASE!=='1' || !process.env.TEST_SHOW_COOKIE) return t.skip('Run via local-e2e.mjs')

 const fs=require('node:fs'),path=require('node:path');
 const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gnh-progress-'));
 const setup=()=>Object.assign(server.drawStore,require('../show/27_PROGRESS/store.cjs').open(folder));
 setup(); t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 let time=Date.now(),real=Date.now;
 const clock=server.clock;server.clock=()=>time;Date.now=()=>time;
 const express=require('express'),app=express()
 const {webPartyRouter}=await import('../../dist/web/party.js')
 const {pool}=await import('../../dist/db.js')
 app.use(express.json(),webPartyRouter())
 const http=await new Promise(resolve=>{const h=app.listen(0,'127.0.0.1',()=>resolve(h))})
 t.after(async()=>{server.clock=clock;Date.now=real;http.close();await pool.end()});
 const url='http://127.0.0.1:'+http.address().port;
 const cookie=process.env.TEST_SHOW_COOKIE,csrf=process.env.TEST_SHOW_CSRF;
 for(const file of ['seal','back','face']){
  const res=await fetch(url+'/show/04_DRAW/assets/'+file+'.png');assert.equal(res.status,200);await res.arrayBuffer()
 }
 let code;const tokens=[],ids=[];
 async function send(i,action,data={}){
  const res=await fetch(url+'/api/web/ne-po-pravilam',{method:'POST',headers:{...(i===0?{cookie,'x-csrf-token':csrf}:{}),'Content-Type':'application/json',Origin:url},
   body:JSON.stringify({code,token:tokens[i],profileKey:'player-test-'+i,action,data})});
  const result=await res.json();assert.doesNotMatch(JSON.stringify(result),/"(_round|_seats|seen|plan|db)"|player-test-/);
  return result
 }
 const restored=new Set()
 async function restartAfter(i,data,kind){
   if(process.env.GNH_LOCAL_DATABASE!=='1'||!process.env.LOCAL_DATABASE_URL||restored.has(kind))return
   restored.add(kind)
   const {worker}=require('../../ne-po-pravilam/tests/worker.cjs')
   const single=worker(t,'web-party')
   const action={code,token:tokens[i],profileKey:'player-test-'+i,action:'play',data,requestId:require('node:crypto').randomUUID()}
   const accepted=await single.send(action,time)
   single.kill()
   const fresh=worker(t,'web-party')
   const replay=await fresh.send(action,time)
   assert.deepEqual(replay.room,accepted.room)
   assert.equal(replay.id,accepted.id)
   if(kind==='bet'){
     assert.deepEqual(replay.room.finale.submitted,[2])
     const other=await fresh.send({action:'poll',code,token:tokens[2]},time)
     assert(!other.room.finale.players[1].bet)
     assert(!other.room.finale.submitted)
   }
   fresh.kill()
   console.log('Restart and replay OK',kind)
   return replay
 }
 async function call(...args){const result=await send(...args);assert(!result.error,result.error);assert(!result.gone);return result}
 assert.match((await send(0,'create',Lobby.example(0))).error,/закрыт/);
 assert.equal((await send(1,'create',{...Lobby.example(1),title:''})).code,'PREMIUM_REQUIRED');
 for(let i=0;i<3;i++){
  if(i)assert.ok((await call(i,'look')).taken);
  const r=await call(i,i?'join':'create',{...Lobby.example(i),title:''});code=r.room.code;tokens.push(r.token);
  if(i)await call(i,'ready')
 }
 for(let game=0;game<4;game++){
  const {startAt}= (await call(0,'start')).room;time=startAt+35000;
  for(let i=0;i<3;i++){
   const {room}=await call(i,'rulesReady',{startAt});assert.equal(!!room.round,i===2)
  }
  for(let n=1;n<=6;n++){
   const q=(await call(0,'poll')).room.round;
   assert.equal(q.position,n);assert(!q.id);assert.equal(q.state,'spin');
   time=q.at+7499;assert.deepEqual((await call(1,'poll')).room.round,q);
   time++;const choice=(await call(1,'poll')).room.round;assert(choice.id>=1&&choice.id<=18);
   assert.deepEqual((await call(0,'poll')).room.round,choice);
   assert.match((await send(0,'finishTrial',choice)).error,/ещё не открыто/);
   time=q.at+12350;
   assert.deepEqual((await call(2,'poll')).room.round,choice);
   assert.match((await send(1,'finishTrial',choice)).error,/ведущий/);
   const closed=(await call(0,'poll')).room.turn?.id===10;
   const boosted=new Set();
   const play=async(i,op,more={})=>{
     if(op==='buy'){
      if(closed)return call(i,'poll');
      if(more.type===0){
        const {trial}= (await call(i,'poll')).room;
        if(trial.balance<trial.prices[0])more={type:-1};
        else boosted.add(i)
      }
     }
     if(op==='vote'){
       const checked=await restartAfter(i,{...choice,op,...more},'vote')
       if(checked)return checked
     }
     return call(i,'play',{...choice,op,...more})
   };
   let next,repeat;
   if(choice.id===1){
     for(const phase of [0,1,2]){
       for(let i=0;i<3;i++)await play(i,'ready',{phase});
     }
     time+=90000;
     for(let i=0;i<3;i++)await play(i,'budget',{phase:4,cash:[1,1,0],lock:true});
     time+=30000;
     for(const phase of [5,6,7,8]){
       for(let i=0;i<3;i++)next=(await play(i,'ready',{phase})).room.round;
     }
     repeat=await play(2,'ready',{phase:8});
   }else if(choice.id===2){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     for(let phase=0;phase<=9;phase++){
      const v=(await call(0,'poll')).room.trial;
      assert.equal(v.phase,phase);
      for(let i=0;i<3;i++){
       const r=(await play(i,v.step==='bid'?'bid':'ready',{phase,bid:i===0?1:0})).room;
       next=r.round;
       if(v.step==='bid'&&i<2){
        const privateView=(await call(2,'poll')).room.trial;
        assert.equal(privateView.bid,null);assert.equal(privateView.bids,undefined);
        if(phase===7){assert.equal(privateView.lot,undefined);assert.equal(privateView.hint,null)}
       }
      }
     }
     repeat=await play(2,'ready',{phase:9});
   }else if(choice.id===18){
     const current=async i=>(await call(i,'poll')).room.trial;
     const ready=async()=>{const {phase}=await current(0);for(let i=0;i<3;i++)next=(await play(i,'ready',{phase})).room.round};
     const shop=await current(0);
     if(closed){assert.equal(shop.kind,'estate');assert.equal(shop.step,'rules');assert.deepEqual(shop.hand,[])}
     else{assert.equal(shop.kind,'shop');assert(!shop.hand)}
     for(let i=0;i<3;i++)await play(i,'buy',{type:0,card:3});
     assert.equal((await current(0)).step,'rules');await ready();
     const hands=await Promise.all([0,1,2].map(async i=>(await current(i)).hand.map(x=>x.id)));
     assert.equal(new Set(hands.flat()).size,18);
     for(let round=1;round<=6;round++){
      assert.equal((await current(0)).step,'turn');
      for(let j=0;j<3;j++){
       const {actor,phase}=await current(0),v=await current(actor),other=await current((actor+1)%3);
       assert.equal(v.step,'turn');assert(!other.allowed&&!other.seats&&!other.can);
       assert(!JSON.stringify(other).includes(v.hand[0].title));
       const d={phase,card:v.allowed[0]};
       assert((await send((actor+1)%3,'play',{...choice,op:'card',...d})).error);
       await play(actor,'card',d);assert((await send(actor,'play',{...choice,op:'card',...d})).error);
      }
      const z=await current(0);
      if(z.step==='refusal')await play(z.actor,'decide',{phase:z.phase,refuse:true});
      const rev=await current(1);assert.equal(rev.past.length,round);
      time+=450000;assert.equal((await current(1)).step,'reveal');await ready();
     }
     const v=await current(2);assert.equal(v.step,'result');assert.equal(v.hand.length,0);
     assert.deepEqual(v.past.flatMap(h=>h.plays.map(x=>x.card.id)).sort(),hands.flat().sort());
     await ready();repeat=await play(2,'ready',{phase:v.phase});
   }else if(choice.id===17){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'buy',i===1?{type:0,card:1}:{type:-1});
     const ready=async()=>{const {phase}=await current(0);for(let i=0;i<3;i++)next=(await play(i,'ready',{phase})).room.round};
     await ready();
     const seenCards=new Set();
     for(let k=1;k<=3;k++){
      for(let j=0;j<5;j++){
       const v=await current(0),{phase,stage,mode,round_id}=v;
       assert.equal(v.step,'place');assert.equal(stage,j);assert.equal(v.until,undefined);time+=150000;
       assert(!v.deck&&!v.seats&&!v.sequence&&!v.commands&&!v.outcome);
       seenCards.add(v.card.index);
       const data={phase,stage,mode,round_id,command_id:'turn'+j,pos:j};
       await play(1,'place',data);assert.deepEqual(await current(0),v);
       assert((await send(1,'play',{...choice,op:'place',...data})).error);
       await play(0,'place',data);await play(2,'place',data);
       if(k===2&&j===3&&boosted.has(1)){
        const w=await current(1);assert.equal(w.step,'swap');assert(!w.card);assert(!(await current(0)).can);
        await play(1,'swap',{phase:w.phase,stage:4,mode:'swap',round_id,command_id:'swap',pair:[1,2]});
       }
      }
      const rev=await current(0);assert.equal(rev.step,'reveal');
      assert(!rev.outcome.rows);assert.equal(rev.outcome.own.board.length,5);assert(rev.outcome.sorted.every((c,j,x)=>!j||x[j-1].index>c.index));
      time+=864000;assert.equal((await current(0)).phase,rev.phase);
      await ready();
     }
     assert.equal(seenCards.size,15);const final=await current(0);assert.equal(final.step,'result');
     await ready();repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===16){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'buy',i===1?{type:0,card:1}:{type:-1});
     const ready=async()=>{const {phase}=await current(0);for(let i=0;i<3;i++)await play(i,'ready',{phase})};
     await ready();
     for(let k=1;k<=4;k++){
      const talk=await current(0);assert.equal(talk.step,'talk');
      assert(!talk.rule&&!talk.deck&&!talk.sealed&&!talk.receipts);
      time+=180000;assert.equal((await current(1)).step,'talk');await ready();
      const v=await current(0),{phase}=v;assert.equal(v.step,'bid');assert(!('ready' in v));
      const data={phase,bid:0,alt:k===2&&boosted.has(1)?20:null};
      await play(1,'bid',data);await play(1,'bid',data);
      assert.deepEqual(await current(0),v);assert.equal((await current(1)).own.alt,data.alt);
      await play(0,'bid',{phase,bid:null});await play(2,'bid',{phase,bid:null});
      const rev=await current(0);assert.equal(rev.step,'reveal');
      assert.deepEqual(rev.outcome.rows.map(x=>x.score),[0,3,0]);
      await ready();
     }
     const final=await current(0);assert.equal(final.step,'result');
     assert.deepEqual(final.totals,[0,12,0]);
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:final.phase})).room.round;
     repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===15){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'buy',i===0?{type:0,card:3}:{type:-1});
     for(let k=1;k<=3;k++){
      const ready=async()=>{const {phase}=await current(0);for(let i=0;i<3;i++)await play(i,'ready',{phase})};
      await ready();const talk=await current(0);assert.equal(talk.step,'talk');
      assert(!talk.priority&&!talk.choices&&!talk.receipts);
      time+=180000;assert.equal((await current(1)).step,'talk');await ready();
      const v=await current(0),{phase}=v;assert.equal(v.step,'choose');assert(!('ready' in v));
      await play(1,'choose',{phase,choice:['redirect',2]});assert.deepEqual(await current(0),v);
      const data={phase,choice:['rob',1],backup:k===2&&boosted.has(0)?['safe',null]:null};
      await play(0,'choose',data);await play(0,'choose',data);
      assert.deepEqual((await current(0)).choice,data.choice);
      assert(!(await current(2)).backup);
      await play(2,'choose',{phase,choice:['mirror',null]});
      const rev=await current(0);assert.equal(rev.step,'reveal');
      assert.deepEqual(rev.outcome.paths,[[0,[1,2,0],'mirror']]);
      assert.deepEqual(rev.outcome.scores,[1,4,4]);
      await ready();
     }
     const final=await current(0);assert.equal(final.step,'result');
     assert.deepEqual(final.totals,[3,12,12]);
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:final.phase})).room.round;
     repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===14){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'buy',i===0?{type:0,card:1}:{type:-1});
     const seen=new Set(),shown=new Set();
     for(let k=1;k<=3;k++){
      const ready=async()=>{const {phase}=await current(0);for(let i=0;i<3;i++)await play(i,'ready',{phase})};
      await ready();if(k===2)await ready();
      const talk=await current(0);assert.equal(talk.step,'talk');
      assert(!talk.others.some(x=>x.i===0));assert.equal(talk.others.length,2);
      assert(!talk.rule&&!talk.target&&!talk.fallback&&!talk.advice);
      shown.add(talk.layout.join(''));assert.equal(shown.size,k);
      time+=399999;assert.equal((await current(1)).step,'talk');await ready();
      const v=await current(1),{phase}=v;assert.equal(v.step,'choose');assert(!('ready' in v));
      const data={phase,choice:1,backup:k===2&&boosted.has(0)?2:null};
      await play(0,'choose',data);await play(0,'choose',data);
      assert.deepEqual(await current(1),v);assert.equal((await current(0)).choice,1);
      await play(1,'choose',{phase,choice:2});await play(2,'choose',{phase,choice:3});
      const rev=await current(0);assert.equal(rev.step,'reveal');
      for(const row of rev.outcome.rows){assert(!seen.has(row.rule.id));seen.add(row.rule.id)}
      await ready();
     }
     const final=await current(0);assert.equal(final.step,'result');
     assert(final.totals.every(x=>x>=0&&x<=12));
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:final.phase})).room.round;
     repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===13){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     for(let k=1;k<=4;k++){
      const prep=await current(0);assert.equal(prep.step,'prep');
      if(k===4)assert.equal(prep.past.length,3);
      for(let i=0;i<3;i++)await play(i,'ready',{phase:prep.phase});
      const v=await current(1);assert.equal(v.step,'live');
      if(k===2)assert(!('until' in v)&&!('end' in v));else assert.equal(v.until,time+20000);
      const data={phase:v.phase,requestId:'network-red-'+k};
      await play(0,'press',data);await play(0,'press',data);
      assert((await current(0)).pressed);assert.deepEqual(await current(1),v);
      time+=14999;assert.equal((await current(2)).step,'live');
      time+=5001;
      const end=await current(2);assert.equal(end.step,'reveal');
      assert.deepEqual(end.outcome.rows.map(x=>x.gain),[3,0,0]);
      for(let i=0;i<3;i++)await play(i,'ready',{phase:end.phase});
     }
     const final=await current(1);assert.equal(final.step,'result');
     assert.deepEqual(final.totals,[12,0,0]);
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:final.phase})).room.round;
     repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===12){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'ready',{phase:0});
     for(let i=0;i<3;i++)await play(i,'buy',{phase:1,type:-1});
     const cats=new Set();
     for(let k=0;k<3;k++){
      const v=await current(0);assert.equal(v.step,'write');assert.equal(v.until,time+90000);assert.equal(v.deadline,v.until);
      assert(!v.story&&!v.truth&&!v.opts&&!v.source_url);
      await play(0,'draft',{phase:v.phase,text:'Белый зонт',rev:1});
      assert.equal((await current(0)).draft,'Белый зонт');
      assert(!JSON.stringify(await current(1)).includes('Белый зонт'));
      await play(1,'publish',{phase:v.phase,text:'БЕЛЫЙ   зонт!',rev:1});
      time+=89999;assert.equal((await current(2)).step,'write');time++;
      const vote=await current(2);assert.equal(vote.until,null);assert.equal(vote.step,'vote');assert(!vote.story);
      const main=vote.options.findIndex(x=>x.text==='Белый зонт');assert(main>=0);
      assert(!vote.options.some(x=>'truth' in x||'authors' in x));
      await play(2,'vote',{main,phase:vote.phase});assert.equal((await current(0)).vote,null);
      for(let i=0;i<2;i++)await play(i,'vote',{main:null,phase:vote.phase});
      const end=await current(2);assert.equal(end.step,'reveal');cats.add(end.story.category);
      assert.deepEqual(end.results.map(x=>x.gain),[2,2,0]);
      for(let i=0;i<3;i++)await play(i,'ready',{phase:end.phase});
     }
     assert.equal(cats.size,3);
     const final=await current(1);assert.equal(final.step,'result');
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:final.phase})).room.round;
     repeat=await play(2,'ready',{phase:final.phase});
   }else if(choice.id===11){
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'ready',{phase:0});
     for(let i=0;i<3;i++)await play(i,'buy',{phase:1,type:-1});
     const seats=await Promise.all([0,1,2].map(current));
     assert.equal(new Set(seats.map(v=>v.projects[0].product)).size,3);
     assert(!JSON.stringify(seats[0]).includes(seats[1].projects[0].product));
     for(let i=0;i<3;i++)await play(i,'ready',{phase:2});
     for(let j=0;j<3;j++){
      const v=await current(0);assert.equal(v.step,'pitch');assert.equal(v.until,time+90000);assert.equal(v.seconds,90);
      assert.equal(v.project.product,seats[v.speaker].projects[0].product);
      assert.notEqual(v.speaker,v.ask);time+=89999;
      assert.equal((await current(1)).step,'pitch');time++;
      const ask=await current(2);assert.equal(ask.step,'question');assert.equal(ask.seconds,60);
      assert.equal(ask.until,time+60000);time+=59999;
      assert.equal((await current(0)).step,'question');time++;
     }
     const vote=await current(0);
     assert.equal(vote.step,'invest');
     for(let i=0;i<3;i++){
      const ballot=[2,2,2];ballot[i]=0;await play(i,'vote',{ballot,phase:vote.phase});
      if(!i){assert.equal((await current(2)).ballot,null);assert.deepEqual((await current(0)).ballot,ballot)}
     }
     const end=await current(2);
     assert(end.results.every(x=>x.gain===8&&x.favorite));
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:end.phase})).room.round;
     repeat=await play(2,'ready',{phase:end.phase});
   }else if(choice.id===10){
     const current=async i=>(await call(i,'poll')).room.trial;
     const all=async step=>{
      const v=await current(0);assert.equal(v.step,step);assert.equal(v.until,null);
      let result;
      for(let i=0;i<3;i++)result=await play(i,'ready',{phase:v.phase});
      return result;
     };
     await all('rules');
     for(let i=0;i<3;i++)await play(i,'buy',{phase:1,type:-1});
     const seen=new Set();
     for(let turn=1;turn<=3;turn++){
      const group=await Promise.all([0,1,2].map(current));
      assert.equal(new Set(group.map(x=>x.word)).size,3);
      assert(!JSON.stringify(group[0]).includes('"word":"'+group[1].word+'"'));
      seen.add(group[0].topic.id);
      await all('prep');const talk=await current(0);
      assert.equal(talk.until-time,180000);
      const mark={target:1,phase:talk.phase,requestId:'same-request'};
      await play(0,'mark',mark);await play(0,'mark',mark);
      assert.equal((await current(0)).marks.length,1);assert.equal((await current(1)).marks.length,0);
      time+=179999;assert.equal((await current(2)).step,'talk');time++;
      const review=await current(1);
      await play(1,'answer',{phase:review.phase,claim:0,value:'no'});
      assert.deepEqual((await current(0)).answers,{});
      await all('review');const d=await current(2);
      assert.equal(d.items.length,1);assert.equal((await current(0)).items.length,0);
      await play(2,'vote',{phase:d.phase,item:0,value:'yes'});
      assert.deepEqual((await current(0)).votes,{});await all('dispute');
      const u=await current(0);assert.equal(u.results[0].total,turn*2);
      next=(await all('result')).room.round;
      if(turn===3)repeat=await play(2,'ready',{phase:u.phase});
     }
     assert.equal(seen.size,3);
   }else if(choice.id===9){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     const current=async i=>(await call(i,'poll')).room.trial;
     assert.equal((await current(0)).id,undefined);
     const readyAll=async step=>{
      const v=await current(0);assert.equal(v.step,step);assert.equal(v.until,undefined);
      for(let i=0;i<2;i++)await play(i,'ready',{phase:v.phase});
      time+=3600000;assert.equal((await current(2)).step,step);
      return play(2,'ready',{phase:v.phase});
     };
     await readyAll('rules');await readyAll('dossier');
     const masks=await Promise.all([0,1,2].map(current));
     assert.equal(new Set(masks.map(x=>x.id)).size,3);
     assert.equal(masks[0].catalog.length,9);assert.deepEqual(masks[0].catalog,masks[1].catalog);
     for(let k=1;k<=10;k++){
      const v=await current(0);assert.equal(v.step,'choice');assert.equal(v.tick,k);
      for(let i=0;i<2;i++)await play(i,'plan',{phase:v.phase,room:'bar',action:'talk',lock:true});
      time+=3600000;
      const w=await current(2);assert.equal(w.step,'choice');assert(!('pool' in w||'frames' in w||'results' in w));
      await play(2,'plan',{phase:v.phase,room:'bar',action:'talk',lock:true});
      await readyAll('snapshot');
     }
     for(let i=0;i<3;i++){
      const v=await current(i);assert.equal(v.step,'accuse');time+=3600000;
      await play(i,'vote',{phase:v.phase,mask:masks[v.target].id,lock:true});
     }
     const u=await current(0);assert(u.results.every(x=>x.hunt===4));
     assert(u.timeline.every(f=>f.length===9));
     next=(await readyAll('results')).room.round;
     repeat=await play(0,'ready',{phase:u.phase});
   }else if(choice.id===8){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     const current=async i=>(await call(i,'poll')).room.trial;
     time+=25000;
     for(let turn=1;turn<=3;turn++){
      const v=await current(0);assert.equal(v.step,'pair');time+=10000;
      const chat=await current(0);assert.equal(chat.step,'talk');
      await play(0,'say',{phase:chat.phase,slot:0,text:'Договорились?'});
      const peer=await current(chat.deals[0].other);
      assert.equal(peer.deals[1].log[0].text,'Договорились?');
      assert(!JSON.stringify(await current(chat.deals[1].other)).includes('Договорились?'));time+=60000;
      for(let i=0;i<3;i++){
       const m=await current(i);assert.equal(m.step,'decide');assert(m.deals.every(x=>x.choice===null&&x.hint===undefined&&Array.isArray(x.log)));
       assert.equal(JSON.stringify(m).includes('Договорились?'),i!==chat.deals[1].other);
       for(let slot=0;slot<2;slot++)await play(i,'pick',{phase:m.phase,slot,choice:0});
       await play(i,'lock',{phase:m.phase});
      }
      time+=20000;const reveal=await current(0);assert.equal(reveal.step,'reveal');
      assert(reveal.history.at(-1).rows.every(x=>x.capital===8*turn));time+=25000;
     }
     const u=await current(0);assert.equal(u.step,'results');assert(u.result.every(x=>x.gain===8));
     time+=15000;next=(await play(0,'expire',{phase:u.phase})).room.round;
     repeat=await play(1,'expire',{phase:u.phase});
   }else if(choice.id===7){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     const current=async i=>(await call(i,'poll')).room.trial;
     time+=40000;
     const bases=[new Set(),new Set(),new Set()];
     for(let r=1;r<=3;r++){
      const players=await Promise.all([0,1,2].map(current));
      assert.equal(new Set(players.map(v=>v.mine.base)).size,3);
      players.forEach((v,i)=>{assert(!v.rows&&!v.rounds&&!v.seats&&!v.prior);bases[i].add(v.mine.base)});
      time+=150000;assert.equal((await current(0)).step,'inspect');
      for(let i=0;i<3;i++)await play(i,'ready',{phase:players[0].phase});
      for(let j=1;j<=6;j++){
       const v=await current(0);assert.equal(v.turn,j);assert.equal(v.step,'choose');
       for(let i=0;i<3;i++){
        assert.equal((await current(i)).dir,null);
        await play(i,'pick',{phase:v.phase,dir:v.dirs[0]});
       }
       time+=10000;const m=await current(0);assert.equal(m.step,'move');assert.equal(m.motion.dir,v.dirs[0]);time+=3000;
      }
      const end=await current(0);assert.equal(end.step,'tally');assert(end.rows.every(x=>x.gain>0));time+=150000;
      for(let i=0;i<3;i++)await play(i,'ready',{phase:end.phase});
     }
     assert(bases.every(b=>b.size===3));const u=await current(0);assert.equal(u.step,'results');
     time+=150000;assert.equal((await current(1)).step,'results');
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:u.phase})).room.round;
     repeat=await play(1,'ready',{phase:u.phase});
   }else if(choice.id===6){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'ready',{phase:0});
     for(let turn=1;turn<=3;turn++){
      const look=await current(0);assert.equal(look.step,'inspect');time+=150000;
      for(let i=0;i<3;i++)await play(i,'ready',{phase:look.phase});
      const v=await current(0);assert.equal(v.step,'choose');
      for(let i=0;i<3;i++){
       assert.deepEqual((await current(i)).picks,[]);
       for(let cell=0;cell<4;cell++)await play(i,'pick',{phase:v.phase,cell});
       await play(i,'lock',{phase:v.phase});
      }
      const snap=await current(1);assert.equal(snap.step,'freeze');assert(!snap.out&&!snap.board&&!snap.rounds);
      time+=5000;
      const rev=await current(0);assert.equal(rev.step,'reveal');
      assert(rev.out.rows.every(p=>p.loot===0&&p.gain===0));time+=35000;
     }
     const u=await current(0);assert.equal(u.step,'results');assert(u.result.every(r=>r.gain===0));
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:u.phase})).room.round;
     repeat=await play(2,'ready',{phase:u.phase});
   }else if(choice.id===5){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     const current=async i=>(await call(i,'poll')).room.trial;
     for(let i=0;i<3;i++)await play(i,'ready',{phase:0});
     for(let turn=1;turn<=3;turn++){
      const v=await current(0);assert.equal(v.step,'choose');
      for(let i=0;i<3;i++)await play(i,'pick',{phase:v.phase,choice:i});
      assert.equal((await current(1)).own,1);
      time+=30000;
      const pair=await current(0);assert.equal(pair.step,'pair');assert.notEqual(pair.target,0);
      time+=5000;
      for(let i=0;i<3;i++){
       const g=await current(i);assert.equal(g.step,'guess');assert(!g.own&&!g.reveal&&!g.turns);
       await play(i,'pick',{phase:g.phase,choice:g.target});
      }
      time+=35000;
      const rev=await current(0);assert.equal(rev.step,'reveal');
      assert(rev.reveal.rows.every(p=>p.gain===4));time+=40000;
     }
     const u=await current(0);assert.equal(u.step,'results');assert(u.result.every(r=>r.gain===12));
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:u.phase})).room.round;
     repeat=await play(2,'ready',{phase:u.phase});
   }else if(choice.id===4){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     for(let i=0;i<3;i++)await play(i,'ready',{phase:0});
     time+=45000;
     for(let i=0;i<3;i++){
      const v=(await call(i,'poll')).room.trial;
      assert.equal(v.count,i);assert.equal(v.clues.length,4);assert(!v.correct&&!v.mine&&!v.result&&!v.scene);
      await play(i,'sign',{phase:2,pack:1,answers:[i,1,2]});
     }
     assert.equal((await call(1,'poll')).room.trial.phase,6);
     time+=75000;
     for(let i=0;i<3;i++){
      assert.equal((await call(i,'poll')).room.trial.phase,6);
      for(let phase=6;phase<=10;phase++)await play(i,'nextSlide',{phase});
     }
     assert.deepEqual((await call(2,'poll')).room.trial.mine,[2,1,2]);
     for(let i=0;i<3;i++)next=(await play(i,'ready',{phase:11})).room.round;
     repeat=await play(2,'ready',{phase:11});
   }else if(choice.id===3){
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     for(let k=0;k<20;k++){
       const v=(await call(0,'poll')).room.trial;
       if(v.step==='prep'){assert.equal(v.until-time,30000);time+=30000;continue}
       if(v.step==='talk'){
        const views=await Promise.all([0,1,2].map(async i=>(await call(i,'poll')).room.trial));
        const j=views.findIndex(x=>x.sender);assert.notEqual(j,-1);
        assert.equal(views.filter(x=>x.story).length,1);assert.equal(views.filter(x=>x.twists).length,1);
        time+=25000;await play(j,'fire',{phase:v.phase,choice:1});
        assert.equal((await call(v.speaker,'poll')).room.trial.hit.title,views[j].twists[1].title);
        time+=95000;continue
       }
       for(let i=0;i<3;i++)next=(await play(i,v.step==='vote'?'vote':'ready',{phase:v.phase,choice:(i+1)%3})).room.round;
       if(v.step==='results'){repeat=await play(2,'ready',{phase:v.phase});break}
     }
   }else{
     for(let i=0;i<3;i++)await play(i,'buy',{type:-1});
     next=(await play(0,'finish')).room.round;
     repeat=await play(0,'finish');
   }
   assert.deepEqual(repeat.room.round,next);
   ids.push(choice.id);
   if(n===3||n===6){
    assert.equal(next.state,'event');
    if(n===3){assert(!(await call(1,'poll')).room.turn);time+=11500}
    for(let i=0;i<3;i++)next=(await call(i,'play',{...next,event:true,choice:i})).room.round;
   }
   if(n===6)assert.equal(next.state,'final')
  }
  assert.equal(new Set(ids.slice(-6)).size,6);
  const before=(await call(0,'poll')).room;
  for(const step of ['intro','first','swap','changes','bet','last','glory','power','throne','bets']){
    for(let i=0;i<3;i++){
      const data={run:before.round.run,finale:true,step,choice:step==='first'?[i+1,4,5]:step==='last'?[6,(i+1)%3+1,(i+2)%3+1]:step==='bet'&&i===1?[2]:[]};
      const guest=(await call(2,'poll')).room.finale;
      assert.equal(guest.step,step);
      if(step==='first')assert(!guest.players[0].first);
      if(['bet','last','glory','power','throne','bets'].includes(step)){assert(!guest.players[1].bet);assert(!guest.players[1].reward)}
      if(step==='glory')assert.equal(guest.players[1].last.length,1);
      const check=(step==='bet'&&i===1)||(step==='bets'&&i===2)
      if(!check||!await restartAfter(i,data,step))await call(i,'play',data);
      assert((await send(i,'play',data)).error)
    }
  }
  const done=(await call(0,'poll')).room;
  assert.equal(done.finale.step,'crown');
  done.standings.forEach((p,i)=>assert.equal(p.score,before.standings[i].score+done.finale.players[i].reward.bonus));
  for(let i=1;i<3;i++){
   const snapshot=(await call(i,'poll')).room;
   assert.deepEqual(snapshot.standings,done.standings);
   assert.equal(snapshot.finale.step,'crown');
  }
  console.log('Партия',game+1,'карты',ids.slice(-6),'очки',done.standings.map(p=>p.score),'финиш',done.finale.step);
  const lobby=await call(0,'reset');assert(!lobby.room.round);
  assert.equal(lobby.progress.stats.games,game+1);
  if(!game){
   assert(done.finale.unlocked.includes('debut'));
   await call(0,'profile',{name:'Игорь',avatar:0,title:'debut'})
  }
  setup();
  const next=await call(0,'poll');
  assert.equal(next.progress.worn,'debut');assert.equal(next.progress.recent.length,game+1);
  assert.equal(next.progress.events,game+1);assert.equal(next.progress.tried,6*(game+1)%18);
  assert.equal(next.room.players[0].name,'Игорь');assert(!JSON.stringify(next.room).includes('receipts'))
 
 }
 assert.equal(new Set(ids.slice(0,18)).size,18);
});
