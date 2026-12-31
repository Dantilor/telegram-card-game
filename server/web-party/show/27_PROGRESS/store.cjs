'use strict';
const fs=require('node:fs'),path=require('node:path');
const P=require('./engine.js');
function open(folder, initial){
 const file=folder&&path.join(folder,'progress-v1.json');
 let state=initial||{version:1,history:{},accounts:{}};
 const read=p=>{
   const data=JSON.parse(fs.readFileSync(p,'utf8'));
   if(data?.version!==1||!data.history||!data.accounts)throw Error('Неизвестный формат прогресса.');
   return data
 };
 if(file){
   fs.mkdirSync(folder,{recursive:true,mode:0o700});
   if(fs.existsSync(file)){
    try{state=read(file)}catch(e){
     if(!fs.existsSync(file+'.bak'))throw e;
     state=read(file+'.bak');
     fs.renameSync(file,file+'.bad-'+Date.now());fs.copyFileSync(file+'.bak',file)
    }
   }else if(fs.existsSync(file+'.bak'))state=read(file+'.bak')
 }
 function commit(next){
  if(file){
   const tmp=file+'.'+process.pid+'.tmp';
   try{
    const fd=fs.openSync(tmp,'w',0o600);
    try{fs.writeFileSync(fd,JSON.stringify(next));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
    if(fs.existsSync(file)){
      fs.copyFileSync(file,tmp+'.bak');fs.renameSync(tmp+'.bak',file+'.bak')
    }
    fs.renameSync(tmp,file)
   }catch(e){
    console.error('Ошибка записи прогресса',e.code);
    throw Error('Не удалось сохранить прогресс. Проверь свободное место и доступ к папке данных.')
   }
  }
  state=next
 }
 return {
  entry:key=>({history:state.history[key],account:state.accounts[key]}),
  read:key=>structuredClone(state.history[key]),
  write(players){
   const history={...state.history};
   for(const [key,value] of Object.entries(players))if(key.startsWith('demo-'))history[key]=structuredClone(value);
   commit({...state,history})
  },
  profile:key=>P.privateView(state.accounts[key],state.history[key]),
  wear(key,title){
   if(!key?.startsWith('demo-'))return;
   const account=state.accounts[key]||{};
   if(title&&!P.owns(account.stats||{},title))throw Error('Титул пока закрыт.');
   if((account.worn||'')===title)return;
   commit({...state,accounts:{...state.accounts,[key]:{...account,worn:title}}})
  },
  record(run,rows){
   const accounts={...state.accounts},earned={};let changed=false;
   for(const row of rows){
    const old=accounts[row.key],next=P.add(old,row,run);
    if(old!==next)changed=true;
    accounts[row.key]=next;earned[row.i]=next.receipts[run]
   }
   if(changed)commit({...state,accounts});
   return earned
  }
 }
}
module.exports={open};
