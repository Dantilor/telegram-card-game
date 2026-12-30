actions.career=async()=>{
 await getCareer();
 const {stats:s,recent,worn,cycle,tried,events}=career;
 const earned=TITLES.filter(t=>hasTitle(t.id));
 const stat=(n,label)=>'<div><strong>'+(n||0)+'</strong><span>'+label+'</span></div>';
 const record=(name,n)=>'<div><span>'+name+'</span><b>'+(n||0)+'</b></div>';
 const games=recent.map((m,i)=>{
  const event=TurningPoint.bank.find(e=>e.id===m.event);
  return '<details><summary><span>'+(i?'Партия № '+(s.games-i):'Последняя партия')+'</span><b>'+m.rank+' из '+m.players+'</b><strong>'+m.score+' '+icon('crown',15)+'</strong></summary>'+
    (event?'<small>'+esc(event.name)+'</small>':'')+m.rounds.map(([id,n])=>record(esc(DrawCatalog[id-1]?.name),n)).join('')+
    (m.adjustment?record('За событие',(m.adjustment>0?'+':'')+m.adjustment):'')+
    record('Последний козырь','+'+m.bonus)+'</details>'
 }).join('');
 const latest=(recent[0]?.unlocked||[]).map(id=>badge(id)).join('');
 dialog('<section class="career"><header><div class="eyebrow">Не по правилам</div><h2>Моя статистика</h2></header>'+
 '<div class="careerNumbers">'+stat(s.games,'Партий')+stat(s.wins,'Личных побед')+stat(s.shared,'Общих побед')+'</div>'+
 '<button class="careerHall" data-act="titles" data-value="stats">'+titleMedal(worn||earned.at(-1)?.id||'debut')+
 '<span><strong>Зал титулов</strong><small>Открыто '+earned.length+' из '+TITLES.length+'</small></span>'+icon('arrow')+'</button>'+
 (latest?'<div class="careerAwards"><small>Получено в последней партии</small>'+latest+'</div>':'')+
 (games?'<h3>Последние партии</h3>'+games+'<h3>Рекорды и достижения</h3><div class="careerRows">'+
 record('Лучший счёт',s.best)+record('Всего очков шоу',s.points)+record('Рекорд в финале',s.final_best)+record('Самый большой камбэк',s.comeback)+record('Побед с отрывом в одно очко',s.narrow)+record('Успешных саботажей',s.hits)+record('Заблокировано атак',s.blocks)+record('Успешных ставок «Ва-банк»',s.single)+record('Успехов в «Безумии амбиций»',s.double)+'</div>':
 '<p>Заверши первую партию из шести испытаний, чтобы открыть титул «Первый эфир».</p>')+
 '<h3>Жеребьёвка</h3><div class="careerRows">'+record('Испытания · цикл '+cycle,tried+' / 18')+record('События в текущем цикле',events+' / 12')+'</div>'+
 '<small class="careerNote">'+(volatileStorage?'Браузер не разрешил сохранение. После закрытия вкладки профиль может стать недоступен.':offline?'Прогресс хранится в этом браузере. В режиме «Экраны» награды не начисляются.':'Для доступа к профилю используй этот браузер и тот же адрес игры.')+'</small></section>');
 $('modal').scrollTop=0
};
