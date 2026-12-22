const rows=schedule(), $=id=>document.getElementById(id)
const [day,list,slot,person,err,modal,signup,info,mine,submitBtn]=['day','list','slot','person','err','modal','signup','info','mine','submitBtn'].map($)
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
let draft=read('ritm-portfolio.draft'), saved=read('ritm-portfolio.booking')
for(const date of new Set(rows.map(r=>r.date)))day.add(new Option(date,date))
for(const r of rows)slot.add(new Option(r.date+' · '+r.time.slice(0,5)+' · '+r.title,r.start))
person.value=draft.name||''
if(rows.some(r=>r.start===draft.start))slot.value=draft.start
const selected=()=>rows[slot.selectedIndex]
day.value=selected().date
function persist(){
 const r=selected()
 info.textContent=r.coach+' · '+r.room+' · '+r.len+' мин'
 err.textContent=''
 localStorage.setItem('ritm-portfolio.draft',JSON.stringify({name:person.value,start:r.start}))
}
function book(start){
 if(start)slot.value=start
 persist();modal.showModal()
}
slot.onchange=()=>{day.value=selected().date;persist();draw()}
person.oninput=persist
day.onchange=()=>{slot.value=rows.find(r=>r.date===day.value).start;persist();draw()}
function draw(){
 list.replaceChildren()
 for(const r of rows.filter(r=>r.date===day.value&&r.start>Date.now())){
 const div=document.createElement('div')
 div.className='row'
 div.innerHTML='<b>'+r.time+'</b><strong>'+r.title+'</strong><span>'+r.coach+'<br>'+r.room+' · '+r.len+' мин</span><button>Записаться ↗</button>'
 const btn=div.querySelector('button')
 btn.onclick=()=>book(r.start)
 if(saved.start===r.start){btn.textContent='Вы записаны';btn.disabled=true}
 list.append(div)
 }
 if(!list.children.length)list.textContent='На сегодня занятия закончились. Выберите другой день.'
 mine.replaceChildren()
 const r=rows.find(r=>r.start===saved.start&&r.start>Date.now())
 if(!r)return
 mine.innerHTML='<small>Моя пробная тренировка · демо</small><h3>'+r.title+' · '+r.date+'</h3><p>'+r.time+' МСК · '+r.coach+' · '+r.room+'</p><button onclick="calendar()">В календарь ↓</button><button class="secondary" onclick="cancelBooking()">Отменить запись</button>'
}
async function cancelBooking(){try{const res=await portfolioRequest('cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:saved.id})});if(!res.ok)throw Error()}catch{return alert('Не удалось отменить запись')};saved={};localStorage.removeItem('ritm-portfolio.booking');draw()}
function calendar(){
 const r=rows.find(r=>r.start===saved.start)
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RITM//Demo//RU','BEGIN:VEVENT','UID:'+saved.id+'@ritmclubtoday','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(r.start),'DTEND:'+stamp(r.start+r.len*60000),'SUMMARY:РИТМ · '+r.title+' (демо)','LOCATION:Москва Лесная 7','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));a.download='ritm.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
signup.onsubmit=async e=>{
 e.preventDefault()
 const data={name:person.value.trim(),start:selected().start,previous:saved.id}
 const error=validate(data)
 if(error){err.textContent=error;return}
 if(saved.start>Date.now()&&saved.start!==data.start&&!confirm('Заменить предыдущую пробную тренировку?'))return
 submitBtn.disabled=true
 try{
 const res=await portfolioRequest('book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const out=await res.json()
 if(!res.ok){err.textContent=out.error;return}
 saved={start:out.session.start,id:out.id}
 localStorage.setItem('ritm-portfolio.booking',JSON.stringify(saved))
 person.value='';persist();modal.close();draw();mine.scrollIntoView({block:'center'})
 }catch{err.textContent='Не удалось сохранить запись. Проверьте подключение и доступ к хранилищу браузера.'}
 finally{submitBtn.disabled=false}
}
draw();setInterval(draw,30000)

const zones=[['Силовая','Свободные веса, стойки и дорожки. На первом занятии тренер покажет, как настроить тренажёры под себя.'],['Бокс','Работаем на мешках и лапах. На ринг можно выйти уже на первой тренировке. Спаррингов нет.'],['Растяжка','Здесь занимаются босиком. Коврики и мячи уже в зале. Дотягиваться до пола с первого раза не обязательно.']]
let activeZone=-1
function highlight(i){
 activeZone=i===activeZone?-1:i
 $('drawing').classList.toggle('focused',activeZone>=0)
 document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.pick===activeZone))
 document.querySelectorAll('[data-zone]').forEach(el=>el.classList.toggle('chosen',+el.dataset.zone===activeZone))
 const panel=$('details')
 panel.hidden=activeZone<0
 if(panel.hidden)return
 const [title,description]=zones[i],next=rows.find(r=>r.title===title&&r.start>Date.now())
 panel.textContent=description
 if(next){
 const btn=document.createElement('button')
 btn.textContent=title+' · '+next.date+' · '+next.time.slice(0,5)+' ↗'
 btn.onclick=()=>{day.value=next.date;draw();book(next.start)}
 panel.append(document.createElement('br'),btn)
 }
}
document.querySelectorAll('[data-pick]').forEach(el=>{el.setAttribute('aria-pressed','false');el.onclick=()=>highlight(+el.dataset.pick)})
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('links').classList.toggle('open'))
$('links').onclick=()=>{$('links').classList.remove('open');$('menu').setAttribute('aria-expanded','false')}
const slides=[
 ['Первая тренировка<br>бесплатно','Силовые, бокс или растяжка. Выберите занятие и познакомьтесь с клубом на Лесной.','Выбрать занятие',0,()=>book()],
 ['Все три зала<br>по одной карте','От 3 200 ₽ за 30 дней. Меняйте направления хоть каждую неделю.','Смотреть тарифы',1,()=>$('price').scrollIntoView()],
 ['Бокс с нуля<br>без спаррингов','45 минут в ринге. Максим Власов покажет стойку и поможет собрать первую связку.','Выбрать бокс',2,()=>showZone(1)]
]
let idx=0
function slide(n){
 idx=(n+slides.length)%slides.length
 const [title,sub,label,image,click]=slides[idx]
 $('headline').innerHTML=title;$('subtitle').textContent=sub;$('action').textContent=label;$('cta').onclick=click
 $('cover').className='visual shot f'+image
 document.querySelectorAll('.dots button').forEach((el,i)=>el.setAttribute('aria-pressed',idx===i))
}
function showZone(i){if(activeZone!==i)highlight(i);$('club').scrollIntoView()}
slide(0)
let startX
$('cover').ontouchstart=e=>startX=e.touches[0].clientX
$('cover').ontouchend=e=>{let dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>50)slide(idx-Math.sign(dx))}
