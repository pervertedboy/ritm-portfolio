// Public portfolio simulator. The published credentials select a demo role.
// Requests and sample records are processed only in this browser.
const portfolioAccounts = [
  {login: 'demo', role: 'admin'},
  {login: 'manager', role: 'manager'}
];
const leadsKey = 'ritm-portfolio.leads.v1';
const accountKey = 'ritm-portfolio.login';
function sampleLeads() {
  const names = ['Анна Мирова', 'Никита Рощин', 'Лина Котова', 'Марк Серов'];
  const sports = ['Силовая', 'Бокс', 'Растяжка'];
  return Array.from({length: 42}, (_, index) => {
    const created = Date.now() - index * 4 * 86400000;
    const status = ['Новая','Продажа','Отказ','В работе','Продажа'][index % 5];
    return {id: 42-index, name: names[index%4], sport: sports[index%3], created,
      status, amount: status === 'Продажа' ? [3200,5600,7900][index%3] : 0,
      note: '', source: 'Демо', closed: ['Продажа','Отказ'].includes(status) ? created : null};
  });
}
async function portfolioRequest(action, options = {}) {
  const input = JSON.parse(options.body || '{}');
  const me = portfolioAccounts.find(user => user.login === sessionStorage.getItem(accountKey));
  const reply = (value, status=200) => Response.json(value,{status});
  const fail = (error,status=422) => reply({error},status);
  if (action === 'me') return reply({me,first:false});
  if (action === 'login') {
    const account = portfolioAccounts.find(user => user.login === input.login.trim().toLowerCase());
    if (!account || input.password !== 'RitmDemo2026') return fail('Проверьте демо-логин и пароль',401);
    sessionStorage.setItem(accountKey,account.login);
    return reply({});
  }
  if (action === 'logout') {sessionStorage.removeItem(accountKey); return reply({});}
  const rows = JSON.parse(localStorage.getItem(leadsKey) || 'null') || sampleLeads();
  const persist = () => localStorage.setItem(leadsKey,JSON.stringify(rows));
  const nextId = () => 1 + Math.max(0,...rows.map(row=>row.id));
  const cancel = id => {
    const row = rows.find(row=>row.booking && row.booking===id);
    if(row && ['Новая','В работе'].includes(row.status)) Object.assign(row,{status:'Отказ',closed:Date.now()});
  };
  if(action==='book'){
    const error=validate(input);
    if(error) return fail(error);
    const session=schedule().find(item=>item.start===input.start);
    const id=crypto.randomUUID();
    cancel(input.previous);
    rows.unshift({id:nextId(),name:input.name,sport:session.title,start:session.start,
      created:Date.now(),status:'Новая',closed:null,amount:0,note:session.coach,source:'Сайт',booking:id});
    persist(); return reply({id,session});
  }
  if(action==='cancel'){cancel(input.id); persist(); return reply({});}
  if(!me) return fail('Требуется демо-вход',401);
  if(action==='list'){persist();return reply({rows, staff:me.role==='admin'?portfolioAccounts:[]});}
  if(action==='save'){
    const previous=rows.find(row=>row.id===input.id);
    if(input.id&&!previous) return fail('Заявка не найдена',404);
    const record=previous||{id:nextId(),created:Date.now(),source:'CRM'};
    const closed=['Продажа','Отказ'].includes(input.status)?record.closed||Date.now():null;
    Object.assign(record,{name:input.name,sport:input.sport,status:input.status,note:input.note,amount:input.status==='Продажа'?input.amount:0,closed});
    if(!previous) rows.unshift(record);
    persist(); return reply({id:record.id});
  }
  if(action==='delete'&&me.role==='admin'){
    const index=rows.findIndex(row=>row.id===input.id);
    if(index>=0) rows.splice(index,1);
    persist();return reply({});
  }
  return fail('Действие недоступно',403);
}
