pages.join=()=>`<form class="panel stack" data-form="lookup"><div><div class="eyebrow">Приглашение</div><h1>Войти в шоу</h1>
<p>Введи шесть цифр с экрана ведущего или вставь ссылку на комнату.</p></div>
<input class="codeInput" id="invite" aria-label="Код или ссылка" placeholder="Код или ссылка" value="${esc(code)}" autocomplete="off" required maxlength="2048">
<button class="primary">Продолжить ${icon('arrow')}</button>
</form>`;
actions.lookup=async()=>{
 const raw=$('invite').value.trim();
 let text=raw;
 try{text=new URL(raw).searchParams.get('room')||''}catch{}
 code=text.replace(/[\s-]/g,'');
 if(!/^\d{6}$/.test(code)){code='';throw Error('Нужны шесть цифр или ссылка на комнату.')}
 if(resumeSeat()?.code===code)return actions.resume();
 const {taken}=await request('look');if(integrated)await getCareer();flow='join';prepareProfile(taken);go('profile');
};
