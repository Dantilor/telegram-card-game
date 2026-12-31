window.gnhWarmup = new Promise(resolve=>{
 const signal=()=>{resolve();document.removeEventListener('pointerdown',signal);document.removeEventListener('keydown',signal)};
 document.addEventListener('pointerdown',signal);
 document.addEventListener('keydown',signal);
 document.addEventListener('click',signal,{once:true});
 try { if(location.search || sessionStorage.getItem('gnh.show04.session'))signal(); } catch {signal()}
});
window.gnhDecode=async(ctx,url)=>{
 if(!url.startsWith('media/'))throw Error('Ожидался локальный звук');
 const res=await fetch(url);
 if(!res.ok)throw Error('Не удалось загрузить звук');
 return ctx.decodeAudioData(await res.arrayBuffer());
};