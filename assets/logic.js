function schedule(now=Date.now()){
 const base=Math.floor((now+10800000)/86400000)*86400000, rows=[]
 for(let i=0;i<7;i++){
 const date=new Date(base+i*86400000),d=date.getUTCDay(),weekend=d===0||d===6
 const times=weekend?[600,720,900,1080]:[450,600,780,1080,1170,1260]
 times.forEach((m,j)=>{
 const start=+date+(m-180)*60000
 if(start<=now)return
 const [title,coach,len,room]=[['Силовая','Анна Орлова',55,'Зал 1'],['Бокс','Максим Власов',45,'Ринг'],['Растяжка','Вера Ли',50,'Зал 2']][(d+j)%3]
 const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
 rows.push({start,title,coach,len,room,time:fmt(m)+' – '+fmt(m+len),date:date.toLocaleDateString('ru-RU',{timeZone:'UTC',weekday:'short',day:'numeric',month:'long'})})
 })
 }
 return rows
}
function validate(data){
 if(!data||typeof data.name!=='string'||data.name.length>45||!/^\p{L}+(?:[ ’'-]\p{L}+)*$/u.test(data.name)||data.name.length<2)return 'Укажите имя от 2 до 45 букв. Допустимы пробел, апостроф и дефис.'
 if(!Number.isSafeInteger(data.start)||!schedule().some(r=>r.start===data.start))return 'Время недоступно. Выберите другое занятие.'
 return ''
}
