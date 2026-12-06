'use strict';
// Replace with the URL shown in Supabase Edge Functions → submit-blitz.
const ENDPOINT = 'https://slashfirxeioagjpvczt.supabase.co/functions/v1/submit-blitz';
const questions = {
 age_group:{title:'Сколько тебе лет?',intro:'А как у тебя с домашками? Пара вопросов, без имени и контактов.',options:[['under_25','Младше 25 лет'],['25_29','25–29 лет'],['30_35','30–35 лет'],['over_35','Старше 35 лет']]},
 attendance:{title:'Ты сейчас ходишь на домашнюю группу?',options:[['regular','🙌 Да, регулярно'],['sometimes','🙂 Хожу иногда'],['interested','👀 Не хожу, но хочу попробовать'],['not_planning','☕ Сейчас не хожу и не планирую']]},
 barrier:{title:'Что мешает ходить или ходить чаще?',intro:'Выбери главную причину.',optional:true,options:[['time','⏰ Не подходит время'],['location','📍 Неудобно добираться'],['no_information','🤷 Не знаю, куда пойти'],['alone','👥 Не хочется идти одному или одной'],['no_energy','🔋 Не хватает сил или времени'],['no_desire','💭 Пока нет желания'],['other','Другая причина']]},
 interest:{title:'Что тебе было бы интересно на домашке?',optional:true,options:[['friends','🤝 Новые знакомства и друзья'],['bible','📖 Изучение Библии'],['community','☕ Общение в уютной атмосфере'],['prayer','🙏 Поддержка и молитва'],['growth','🌱 Духовный рост'],['activities','🎲 Совместный досуг']]}
};
const screen=document.querySelector('#screen'), errorBox=document.querySelector('#error');
const storageKey='dg-blitz-pending-v1';
let pending=null, completed=false, busy=false, step=0;
try {pending=JSON.parse(sessionStorage.getItem(storageKey)||'null');completed=sessionStorage.getItem('dg-blitz-complete-v1')==='1';}catch{}
let answers=pending?{...pending}:{submission_id:crypto.randomUUID(),age_group:null,attendance:null,barrier:null,interest:null};
function path(){return ['age_group','attendance',...(answers.attendance==='regular'?[]:['barrier',...(answers.attendance==='not_planning'?[]:['interest'])])];}
function el(tag,text,cls){const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;}
function button(text,cls,fn,disabled=false){const b=el('button',text,cls);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function progress(n){document.querySelector('#progress').style.width=n+'%';document.querySelector('.track').setAttribute('aria-valuenow',n);}
function error(text=''){errorBox.textContent=text;errorBox.hidden=!text;}
function heading(text){const h=el('h1',text);h.id='question';h.tabIndex=-1;screen.append(h);return h;}
function render(focus=true){screen.replaceChildren();if(completed){success();return;}if(pending){progress(95);heading('Отправка ответа');screen.append(el('p','Ответы готовы. Если соединение прервалось, повтори отправку — дубль не появится.'));screen.append(button(busy?'Отправляем…':'Отправить ещё раз','primary',submit,busy));return;}
 const keys=path(),key=keys[step],q=questions[key];progress(Math.round(step/keys.length*100));const h=heading(q.title);if(q.intro)screen.append(el('p',q.intro));const opts=el('div','','options');const actions=el('div','','actions');const last=step===keys.length-1;
 const next=button(last?'Отправить':'Дальше','primary',advance,!answers[key]);
 for(const [value,label] of q.options){const b=button(label,'',()=>{if(key==='attendance'&&answers[key]!==value){answers.barrier=null;answers.interest=null;}answers[key]=value;for(const child of opts.children)child.setAttribute('aria-pressed',String(child===b));next.disabled=false;next.textContent=step===path().length-1?'Отправить':'Дальше';});b.setAttribute('aria-pressed',String(answers[key]===value));opts.append(b);}
 screen.append(opts);actions.append(next);if(q.optional)actions.append(button('Пропустить','secondary',()=>{answers[key]=null;advance();}));if(step>0)actions.append(button('← Назад','secondary',()=>{step--;error();render();}));screen.append(actions);if(focus)h.focus({preventScroll:true});
}
function advance(){error();if(step<path().length-1){step++;render();}else{pending={...answers};try{sessionStorage.setItem(storageKey,JSON.stringify(pending));}catch{}submit();}}
async function submit(){if(busy)return;busy=true;error();render(false);const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);try{if(ENDPOINT.includes('YOUR_PROJECT_REF'))throw new Error('config');const res=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending),signal:controller.signal});const data=await res.json();if(!res.ok||data.success!==true){if(res.status===409)throw new Error('conflict');throw new Error('server');}completed=true;pending=null;try{sessionStorage.setItem('dg-blitz-complete-v1','1');sessionStorage.removeItem(storageKey);}catch{}error();}catch(e){error(e.message==='config'?'Не настроен адрес функции.':e.message==='conflict'?'Возник конфликт записи. Обратись к служителю стенда.':'Не удалось подтвердить запись. Проверь интернет и повтори отправку.');}finally{clearTimeout(timer);busy=false;render();}}
function success(){progress(100);screen.className='success';screen.append(el('div','💚','heart'));heading('Спасибо! Ответ записан.');screen.append(el('p','Твой ответ поможет нам лучше понять, что важно людям.'));screen.append(el('p',answers.attendance==='regular'?'Здорово, что ты уже часть домашней группы!':'Хочешь подобрать домашнюю группу? Подходи к нам на стенд ДГ — будем рады познакомиться!'));}
render(false);
