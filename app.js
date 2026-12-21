const $=id=>document.getElementById(id);
const colors=[
  '#f5d9df','#e3eacb','#d7e6fa','#f7dfc7','#e7daf7','#cceae2','#fae9b4','#d4ebef','#f1dce9','#dce4cb',
  '#daf1ff','#ffe2d6','#e8deff','#dcf6e0','#fff0d7','#d5f5f0','#f4dfff','#e1e6ff','#ffe1ed','#eff6ce'
];
const initial={am:['강윤희','최지윤','박건희','김나래','이도진','황선영','박연주','이숙영','이종원','정예진'],pm:['고찬영','전혜영','장지원','채은희','류도준','박진영','이지혜','전민옥','유서진','김인희'],unit:5,teacher1:'',teacher2:'',calendar:{5:['2026-10-10','2026-10-14','2026-10-15','2026-10-16','2026-10-17','2026-10-21','2026-10-22','2026-10-23','2026-10-24','2026-10-28','2026-10-29','2026-10-30']},source:'',draft:''};
let state;try{state={...initial,...JSON.parse(localStorage.getItem('iatss-planner-v1')||'{}')}}catch{state=structuredClone(initial)}let generated=null;
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist(){try{localStorage.setItem('iatss-planner-v1',JSON.stringify(state));return true}catch{$('validation').textContent='브라우저 저장 공간이 부족합니다. 이미지를 더 작은 크기로 등록해 주세요.';return false}}
function invalidate(){generated=null;$('audit').hidden=true;$('actions').hidden=true;$('preview').hidden=true;$('empty').hidden=false;validate()}
let rosterLang = state.rosterLang === 'en' ? 'en' : 'ko';
function setRosterLabel(container, type, index) {
  const {lines} = student(type,index,rosterLang);
  const caption = container.querySelector('.student-label');
  caption.replaceChildren();
  for (const text of lines) {
    const line = document.createElement('span');
    line.textContent = text;
    caption.append(line);
  }
  container.title = lines.join(' ');
  container.querySelector('input').value = container.title;
}
function fitRoster() {
  const lines = $('rosters').querySelectorAll('.student-label>span');
  const fits = Array.from(lines,line=>[line, Math.min(1,(line.parentElement.clientWidth-4)/Math.max(line.offsetWidth,1))]);
  for (const [line,ratio] of fits) line.style.transform = `scaleX(${ratio})`;
}
function commitStudent(container, type, index) {
  const input = container.querySelector('input');
  const next = input.value.trim().replace(/\s+/g,' ');
  const old = state[type][index].trim();
  const english = rosterLang==='en';
  const previous = english ? studentEnglish(type,index) : old;
  const duplicated = !english && next!==old && [...state.am,...state.pm].some(n=>n.trim()===next);
  $('nameStatus').textContent = '';
  if (!next || duplicated) {
    $('nameStatus').textContent = duplicated ? '이미 등록된 학생입니다. 다른 이름을 입력해 주세요.' : '이름을 비울 수 없어 이전 이름을 유지했습니다.';
    input.value = previous;
    return;
  }
  input.value=next;
  if (next===previous) return;
  if (english) {
    state.studentSpellings ??= {};
    state.studentSpellings[type+index] = next;
  } else {
    // Keep an explicitly edited English spelling associated with this student's slot.
    const custom = state.english?.['student:'+old];
    if (custom) {
      state.studentSpellings ??= {};
      state.studentSpellings[type+index] ??= custom;
    }
    state[type][index] = next;
  }
  setRosterLabel(container,type,index);
  fitRoster();
  validate();
  persist();
  if (generated) {
    const stats = {am:auditClass(generated.am,rotation.value),pm:auditClass(generated.pm,rotation.value)};
    renderAudit(stats,generated.am.length);
    refreshSheets();
  }
}
function roster() {
  const root = $('rosters');
  root.replaceChildren();
  root.lang = rosterLang;
  for (const btn of $('rosterLanguages').children) {
    btn.setAttribute('aria-pressed', String(btn.dataset.language===rosterLang));
  }
  for (const [type,label] of [['am','오전반'],['pm','오후반']]) {
    const row=document.createElement('div'), title=document.createElement('b'), chips=document.createElement('div');
    row.className='roster-line';
    title.textContent=label;
    title.lang='ko';
    chips.className='chips';
    state[type].forEach((_,i)=>{
      const container=document.createElement('div'), caption=document.createElement('span'), input=document.createElement('input');
      container.className='student-cell';
      container.style.background=colors[(type==='am'?0:10)+i];
      caption.className='student-label';
      caption.setAttribute('aria-hidden','true');
      input.className='student';
      input.autocomplete='off';
      input.spellcheck=false;
      input.enterKeyHint='done';
      input.setAttribute('aria-label',`${label} ${i+1}번 학생 ${rosterLang==='ko'?'한글':'영문'} 이름`);
      input.onfocus=()=>{
        $('nameStatus').textContent='';
        const rect=container.getBoundingClientRect();
        const bounds=root.getBoundingClientRect();
        const width=Math.min(184,bounds.width-12);
        const left=Math.max(bounds.left+6,Math.min(rect.left+rect.width/2-width/2,bounds.right-width-6));
        input.style.setProperty('--edit-left',(left-rect.left)+'px');
        input.style.setProperty('--edit-width',width+'px');
        input.select();
      };
      input.onkeydown=event=>{
        if (event.isComposing || event.keyCode===229) return;
        if (event.key==='Escape') input.value=container.title;
        if (event.key==='Escape' || event.key==='Enter') {
          event.preventDefault();
          input.blur();
        }
      };
      input.onblur=()=>commitStudent(container,type,i);
      container.append(caption,input);
      setRosterLabel(container,type,i);
      chips.append(container);
    });
    row.append(title,chips);
    root.append(row);
  }
  fitRoster();
}
$('rosterLanguages').onclick = event=>{
  const lang=event.target.dataset.language;
  if (!lang || lang===rosterLang) return;
  $('nameStatus').textContent='';
  state.rosterLang=rosterLang=lang;
  roster();
  persist();
};
new ResizeObserver(fitRoster).observe($('rosters'));
document.fonts.ready.then(fitRoster);
function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s))&&new Date(s).toISOString().slice(0,10)===s}
function day(s){return new Date(s+'T12:00:00').getDay()}
function selectedDates(){return [...(state.calendar[state.unit]||[])].sort()}
function datesUI(){const list=state.calendar[state.unit]||[];$('dates').innerHTML='';$('dateNote').textContent=list.length?`${list.length}회 수업 · 날짜를 눌러 개별 수정 가능${state.unit==5?' · 첨부 표 기준(연도 2026)':''}`:'등록된 일정이 없습니다. 일정 이미지를 등록하거나 날짜를 추가하세요.';list.forEach((date,i)=>{const row=document.createElement('div');row.className='date-row';const input=document.createElement('input');input.type='date';input.value=date;input.setAttribute('aria-label',`${i+1}번째 수업일`);input.onchange=()=>{list[i]=input.value;persist();invalidate()};const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label','날짜 삭제');del.onclick=()=>{list.splice(i,1);datesUI();persist();invalidate()};row.append(input,del);$('dates').append(row)});validate()}
function validate(){const ds=selectedDates();describeRotation(ds.length);const allNames=[...state.am,...state.pm];let msg='';if(!ds.length)msg='수업일을 등록해 주세요.';else if(ds.length>24)msg='유닛당 수업일은 24개 이하로 등록해 주세요.';else if(ds.some(d=>!validDate(d)||![3,4,5,6].includes(day(d))))msg='수업일은 유효한 수·목·금·토 날짜로 입력해 주세요.';else if(new Set(ds).size!==ds.length)msg='중복된 수업일을 정리해 주세요.';else if(allNames.some(n=>!n.trim()))msg='학생 이름을 모두 입력해 주세요.';else if(new Set(allNames.map(n=>n.trim())).size!==20)msg='서로 다른 학생 이름 20개를 입력해 주세요.';else if(!state.teacher1.trim()||!state.teacher2.trim())msg='두 분의 티처 이름을 입력해 주세요.';else if(state.teacher1.trim()===state.teacher2.trim())msg='서로 다른 두 분의 티처 이름을 입력해 주세요.';$('generate').disabled=!!msg;$('validation').textContent=msg;return !msg}
for(let i=1;i<=30;i++)$('unit').add(new Option(`Unit ${i}`,i));$('unit').value=state.unit;$('unit').onchange=()=>{state.unit=+$('unit').value;datesUI();persist();invalidate()};for(const id of ['teacher1','teacher2']){$(id).value=state[id];$(id).oninput=()=>{state[id]=$(id).value;persist();invalidate()}}$('addDate').onclick=()=>{(state.calendar[state.unit]??=[]).push('');datesUI();persist();invalidate()};
// Each pair of lesson dates gives every student exactly one turn with each teacher.
function shuffled(values) {
  const a = [...values];
  for (let i=a.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}

// Only 5! orders per group. Prefer less-used positions, never yesterday's position.
function permutations(ids) {
  if (!ids.length) return [[]];
  return ids.flatMap(id => permutations(ids.filter(x=>x!==id)).map(rest=>[id,...rest]));
}
const slotOrders = permutations([0,1,2,3,4]);
function lessonOrder(group, history) {
  let best, bestScore = Infinity;
  for (const order of slotOrders) {
    let score = Math.random();
    for (let k=0; k<5; k++) {
      const student = history[group[order[k]]];
      if (student.last === k) { score=Infinity; break; }
      score += student.slots[k];
    }
    if (score < bestScore) { bestScore=score; best=order; }
  }
  const ordered = best.map(i=>group[i]);
  ordered.forEach((id,k)=>{
    history[id].last=k;
    history[id].slots[k]++;
  });
  return ordered;
}

function arrange(type, dates, mode='mix') {
  const ids = shuffled([0,1,2,3,4,5,6,7,8,9]);
  const teams = [ids.slice(0,5),ids.slice(5)];
  const history = ids.map(()=>({last:-1, slots:[0,0,0,0,0]}));
  let queues = [[],[]];
  return dates.map((date,day)=>{
    if (mode==='mix' && day>0 && day%2===0) {
      // Swap one student from each group only BETWEEN pairs. Draw without
      // replacement, so all ten have one repeat before any has a second.
      if (!queues[0].length) queues = teams.map(shuffled);
      const [a,b] = queues.map(q=>q.pop());
      teams[0][teams[0].indexOf(a)]=b;
      teams[1][teams[1].indexOf(b)]=a;
    }
    const groups = [teams[day%2],teams[1-day%2]].map(team=>lessonOrder(team,history));
    return {date,groups};
  });
}
// Keep preferred spellings keyed by the source name, even when the unit changes.
const spellings = new Map(Object.entries({
  강윤희:'Yoonhee Kang', 최지윤:'Choi Jiyun', 박건희:'Gunnhee Park', 김나래:'Narae kim', 이도진:'Do-jin Lee',
  황선영:'Hwang Sun Young', 박연주:'Yeanju Park', 이숙영:'Sookyoung Lee', 이종원:'Jongwon Lee', 정예진:'Yejin Jeong',
  고찬영:'Chanyoung Ko', 전혜영:'Hye yeong Jeon', 장지원:'Jiwon Jang', 채은희:'EunHee Chae', 류도준:'Dojun Ryu',
  박진영:'Jinyoung Park', 이지혜:'Lee ji hye', 전민옥:'Minok Jeon', 유서진:'Seojin Yoo', 김인희:'Inni Kim',
  군다:'Gunda', 유동:'Yoodong', 마이클:'Michael'
}));
const surnames = new Map(Object.entries({김:'Kim',이:'Lee',박:'Park',최:'Choi',강:'Kang',정:'Jung',신:'Shin',전:'Jeon',윤:'Yoon',임:'Lim',장:'Jang',오:'Oh',권:'Kwon',류:'Ryu',안:'Ahn',황:'Hwang',송:'Song',한:'Han'}));
const initials = 'g kk n d tt r m b pp s ss - j jj ch k t p h'.split(' ');
const vowels = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' ');
const finals = '- k k k n n n t l k m l l l p l m p p t t ng t t k t p t'.split(' ');
function transliterate(word) {
  const result = Array.from(word, syllable => {
    const n = syllable.charCodeAt(0) - 44032;
    return initials[Math.floor(n/588)] + vowels[Math.floor(n/28)%21] + finals[n%28];
  }).join('').replaceAll('-', '');
  return result.charAt(0).toUpperCase() + result.slice(1);
}
function englishName(source, role) {
  const name = source.trim();
  const preferred = state.english?.[role+':'+name];
  if (preferred) return preferred;
  if (spellings.has(name)) return spellings.get(name);
  const latin = name.match(/\(([A-Za-z][^가-힣()]*)\)/);
  if (latin) return latin[1].trim();
  if (role==='student' && /^[가-힣]{2,4}$/.test(name)) {
    return transliterate(name.slice(1))+' '+(surnames.get(name[0]) || transliterate(name[0]));
  }
  return name.replace(/[가-힣]+/g,transliterate);
}
function studentEnglish(type,id) {
  return state.studentSpellings?.[type+id] || englishName(state[type][id],'student');
}
function student(type, id, lang) {
  const name = state[type][id].trim();
  const text = lang==='en' ? studentEnglish(type,id) : name;
  // Keep the given name together for family-name-first spellings.
  const familyFirst = /^(Hwang|Lee|Choi) /i.test(text);
  const split = familyFirst ? text.indexOf(' ') : text.lastIndexOf(' ');
  const lines = lang==='en' && split>0 ? [text.slice(0,split),text.slice(split+1)] : [text];
  return {lines, color:colors[(type==='am'?0:10)+id]};
}
$('editEnglish').onclick = () => {
  const fields = $('englishFields');
  fields.replaceChildren();
  [state.teacher1,state.teacher2].forEach((source,i)=>{
    const name=source.trim();
    const label=document.createElement('label'), tag=document.createElement('span');
    tag.textContent=name || '티처 '+(i+1);
    const input=document.createElement('input');
    input.value=input.defaultValue=englishName(name,'teacher');
    input.placeholder=name ? '영문 이름' : '먼저 이름을 입력하세요';
    input.disabled=!name;
    input.required=true;
    input.pattern='.*\\S.*';
    input.dataset.key='teacher:'+name;
    input.autocomplete='off';
    label.append(tag,input);
    fields.append(label);
  });
  $('englishModal').showModal();
};
$('cancelEnglish').onclick = () => $('englishModal').close();
$('englishForm').onsubmit = event => {
  event.preventDefault();
  state.english ??= {};
  for (const input of $('englishFields').querySelectorAll('input:enabled')) {
    if (input.value !== input.defaultValue) state.english[input.dataset.key] = input.value.trim().replace(/\s+/g,' ');
  }
  persist();
  $('englishModal').close();
  refreshSheets();
};

const sessions = {ko:{am:'오전반',pm:'오후반'},en:{am:'Morning',pm:'Afternoon'}};
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const weekdays = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ');
function dateLabel(date, lang) {
  const d = new Date(date+'T12:00:00');
  if (lang==='en') return `${weekdays[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
  return `${d.getMonth()+1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
}
function copyFor(type, lang) {
  const en = lang==='en';
  const teachers = [state.teacher1,state.teacher2].map(name=>en ? englishName(name,'teacher') : name.trim());
  const session = sessions[lang][type];
  const start = type==='am' ? '10:00' : en ? 'Wed–Fri 18:45 / Sat 14:00' : '수·목·금 18:45 / 토 14:00';
  const timing = en ? 'Start' : '레슨 시작';
  return {
    teachers, session, date:en?'Date':'날짜',
    title:`Unit ${state.unit} ${session} TURNS`,
    subtitle:`${teachers.join(' & ')} · ${timing} ${start}`,
    order:en?'Read from left to right for the lesson order. Each teacher sees five students.':'왼쪽부터 개인레슨 순서입니다. 각 티처당 5명씩 진행합니다.',
    saturday:en?'Saturday: Joint class 12:00–13:00 · Lunch 13:00–14:00':'토요일 합반 12:00–13:00 · 점심시간 13:00–14:00'
  };
}

// Measurements shared by the scalable preview, print layout and 300 dpi export.
const captionInk = '#737373';
const titlePx = 17.2 * 300 / 72;
const pageWidth = 3508, pageHeight = 2480, margin = 140;
const contentWidth = pageWidth - margin * 2;
const dateWidth = 500, teacherWidth = (contentWidth - dateWidth) / 2;
const tableTop = 430, headingHeight = 106;
const relative = px => (100 * px / contentWidth).toFixed(5) + 'cqw';
function sheetMetrics(count, lang) {
  const en = lang==='en', row = Math.min(136,1660/count);
  // At the reference preview width, 10 and 5 export pixels are about 2 and 1 CSS pixels.
  // Center the narrower Korean group while keeping each label's width.
  // English labels shrink symmetrically around their previous centers.
  const inset = en ? 46 : 90, gap = en ? 34 : 48;
  // Keep enough height for both lines on dense English sheets.
  const pill = en ? Math.max(65, Math.min(94, row * .94) - 10)
                  : Math.max(50, Math.min(86, row * .83) - 10);
  const nameWidth = (teacherWidth - 2*inset - 4*gap) / 5;
  const datePt = en ? 9 : 11;
  const namePt = en ? 8 : 11;
  // Tighten line spacing on dense English sheets without reducing the type size.
  const namePx = namePt*300/72;
  const nameLeading = Math.min(1.06, pill / (2.04 * namePx));
  return {row,pill,inset,gap,nameWidth,datePt,namePt,datePx:datePt*300/72,namePx,nameLeading};
}

function renderSheet(type, rows, lang) {
  const copy = copyFor(type,lang);
  const m = sheetMetrics(rows.length,lang);
  const styles = [
    ['row',m.row],['pill',m.pill],['lesson-size',m.datePx],['name-size',m.namePx],['title-size',titlePx],
    ['gap',m.gap],['inset',m.inset],['date-width',dateWidth],['heading-height',headingHeight]
  ].map(([key,value])=>'--'+key+':'+relative(value)).join(';');
  const groupCell = group => `<td><div class="names">${group.map(id=>{
    const s = student(type,id,lang);
    return `<span class="namepill" style="background:${s.color}">${s.lines.map(line=>`<span>${escapeHTML(line)}</span>`).join(' ')}</span>`;
  }).join('')}</div></td>`;
  return `<article class="sheet" lang="${lang}" style="--caption-ink:${captionInk};--lesson-print:${m.datePt}pt;--name-print:${m.namePt}pt;--name-leading:${m.nameLeading};${styles}">
    <div class="sheet-head"><b>IATSS TRAINEE COURSE</b><span>PERSONAL LESSON</span></div>
    <h3>${escapeHTML(copy.title)}</h3>
    <div class="subtitle"><span>${escapeHTML(copy.subtitle)}</span></div>
    <table class="lesson-table"><thead><tr><th>${copy.date}</th>${copy.teachers.map(name=>`<th><span>${escapeHTML(name)}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr><td>${dateLabel(r.date,lang)}</td>${r.groups.map(groupCell).join('')}</tr>`).join('')}</tbody></table>
    <div class="sheetfoot">${copy.order}<br>${copy.saturday}</div>
  </article>`;
}

// Fit only lines that need it. Inline-block headings are centered from their natural width.
function fitNames() {
  const labels = $('preview').querySelectorAll('.namepill>span,th>span,.subtitle>span');
  const fits = Array.from(labels, label=>{
    const parent = label.parentElement;
    const room = parent.matches('.subtitle') ? 1 : parent.matches('th') ? .88 : .90;
    return [label,Math.min(1,parent.clientWidth*room/Math.max(1,label.offsetWidth))];
  });
  for (const [label,ratio] of fits) label.style.transform = `scaleX(${ratio})`;
}
new ResizeObserver(fitNames).observe($('preview'));
document.fonts.ready.then(fitNames);
let language = ['ko','en','both'].includes(state.language) ? state.language : 'both';
function refreshSheets() {
  const languages = language==='both' ? ['ko','en'] : [language];
  const pages = languages.flatMap(lang=>['am','pm'].map(type=>({lang,type})));
  for (const btn of $('languages').children) btn.setAttribute('aria-pressed',String(btn.dataset.language===language));
  $('pageCount').textContent = `A4 · ${pages.length}장`;
  $('print').textContent = `확인 완료 및 출력 (${pages.length}장)`;
  if (!generated) return;
  $('preview').innerHTML = pages.map(({type,lang})=>renderSheet(type,generated[type],lang)).join('');
  $('preview').hidden=false;
  $('empty').hidden=true;
  $('actions').hidden=false;
  $('pngButtons').innerHTML='<b>PNG 저장</b>';
  for (const {type,lang} of pages) {
    const btn = document.createElement('button');
    btn.textContent = (lang==='en'?'영어 ':'한국어 ')+sessions.ko[type];
    btn.setAttribute('aria-label',btn.textContent+' PNG 저장');
    btn.onclick = ()=>download(type,lang);
    $('pngButtons').append(btn);
  }
  fitNames();
}
$('languages').onclick = event => {
  const choice = event.target.dataset.language;
  if (!choice || choice===language) return;
  state.language = language = choice;
  persist();
  refreshSheets();
};
const rotation = $('rotation');
rotation.value = state.rotation==='strict' ? 'strict' : 'mix';
rotation.onchange = () => {
  state.rotation = rotation.value;
  persist();
  invalidate();
};
function describeRotation(days) {
  const each = Math.floor(days/2);
  const split = days%2 ? `학생별로 두 티처에게 ${each}회와 ${each+1}회씩 받습니다.` :
    `학생마다 두 티처에게 각각 ${each}회씩 받습니다.`;
  const rule = rotation.value==='strict'
    ? '같은 조 5명이 매 수업일 티처를 바꿉니다.'
    : '두 수업일마다 양쪽 조에서 한 명씩 맞바꿉니다.';
  $('rotationNote').textContent = rule + (days>0 && days<=24 ? ' '+split : '');
}

// Count the actual assignments, including repeats across weekends or breaks.
function auditClass(rows, mode) {
  const stats = Array.from({length:10},()=>({counts:[0,0],last:null,run:0,repeats:0}));
  for (const {groups} of rows) {
    if (groups.length!==2 || groups.some(g=>g.length!==5) || new Set(groups.flat()).size!==10) return null;
    groups.forEach((group,t)=>group.forEach(id=>{
      const s = stats[id];
      s.counts[t]++;
      if (s.last===t) s.repeats++;
      s.run = s.last===t ? s.run+1 : 1;
      s.longest = Math.max(s.longest || 0,s.run);
      s.last=t;
    }));
  }
  const exchanges = mode==='strict' ? 0 : Math.floor((rows.length-1)/2);
  const valid = stats.every(s=>Math.abs(s.counts[0]-s.counts[1])<=1 && s.longest<=2 &&
    s.repeats>=Math.floor(exchanges/5) && s.repeats<=Math.ceil(exchanges/5));
  return valid ? stats : null;
}
function renderAudit(stats, days) {
  const repeats = Object.values(stats).flat().map(s=>s.repeats);
  const low=Math.min(...repeats), high=Math.max(...repeats);
  const split=days%2 ? `티처별 ${Math.floor(days/2)}회·${Math.ceil(days/2)}회` : `티처별 각 ${days/2}회`;
  const same=high===0 ? '연속 배정 없음' : `연속 배정 ${low===high?'각 '+high:low+'~'+high}회`;
  $('auditTitle').textContent = `학생별 배정 확인 · ${split} · ${same}`;
  $('auditBody').innerHTML = ['am','pm'].map(type=>`
    <table>
      <caption>${sessions.ko[type]}</caption>
      <thead><tr><th>학생</th><th>${escapeHTML(state.teacher1)}</th><th>${escapeHTML(state.teacher2)}</th><th>연속 배정</th></tr></thead>
      <tbody>${stats[type].map((s,id)=>`<tr><th scope="row">${escapeHTML(state[type][id])}</th><td>${s.counts[0]}회</td><td>${s.counts[1]}회</td><td>${s.repeats}회</td></tr>`).join('')}</tbody>
    </table>`).join('');
  $('audit').hidden=false;
}
refreshSheets();
$('generate').onclick = () => {
  if (!validate()) return;
  const dates=selectedDates();
  const mode=rotation.value;
  const next={am:arrange('am',dates,mode),pm:arrange('pm',dates,mode)};
  const stats={am:auditClass(next.am,mode),pm:auditClass(next.pm,mode)};
  if (!stats.am || !stats.pm) {
    invalidate();
    $('validation').textContent='배정 횟수를 확인할 수 없습니다. 레슨표를 다시 생성해 주세요.';
    return;
  }
  generated=next;
  renderAudit(stats,dates.length);
  refreshSheets();
  document.querySelector('.preview-tools').scrollIntoView({behavior:'smooth',block:'start'});
};
$('edit').onclick=()=>{$('editModal').showModal();$('editModal').addEventListener('close',()=>{$('teacher1').focus()},{once:true})};
$('print').onclick=async()=>{await document.fonts.ready;window.print()};
// Set the physical print size even when the browser exports canvas PNGs at 96 dpi.
async function a4Png(blob) {
  // PNG pHYs chunk at 11,811 pixels per metre (300 dpi), including length and CRC.
  const density = new Uint8Array([0,0,0,9,112,72,89,115,0,0,46,35,0,0,46,35,1,120,165,63,118]);
  const bytes = await blob.arrayBuffer();
  const data = new DataView(bytes);
  let at = 33; // After signature and IHDR
  while (at + 12 <= bytes.byteLength) {
    const type = data.getUint32(at + 4);
    if (type === 0x70485973 || type === 0x49444154) { // Replace pHYs or insert before IDAT.
      const next = type === 0x70485973 ? at + data.getUint32(at) + 12 : at;
      return new Blob([blob.slice(0, at), density, blob.slice(next)], {type: 'image/png'});
    }
    at += data.getUint32(at) + 12;
  }
  return blob;
}

async function download(type,lang) {
  if (!generated) return;
  const rows = generated[type], m = sheetMetrics(rows.length,lang);
  const copy = copyFor(type,lang);
  const {nameWidth,gap,inset} = m;
  const fileName = 'IATSS_Unit'+state.unit+'_'+(lang==='ko'?sessions.ko[type]:copy.session+'_EN')+'_A4.png';
  const names = state[type].map((_,i)=>student(type,i,lang));
  await document.fonts.load(`${m.namePx}px Gmarket`);
  await document.fonts.ready;

  const canvas = document.createElement('canvas');
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const c = canvas.getContext('2d');
  const ink = '#000';
  const text = (s, x, y, size, color = ink, max = contentWidth) => {
    c.font = `${size}px Gmarket, sans-serif`;
    c.fillStyle = color;
    c.fillText(s, x, y, max);
  };
  const centered = (s, x, y, size, width, room = .94) => {
    c.font = `${size}px Gmarket, sans-serif`;
    const bounds = c.measureText(s);
    const offset = (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2;
    text(s, x, y + offset, size, ink, width * room);
  };
  const line = (x1, y1, x2, y2) => {
    c.strokeStyle = '#ccc';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  c.fillStyle = '#fff';
  c.fillRect(0, 0, pageWidth, pageHeight);
  c.translate(margin, 0);
  text('IATSS TRAINEE COURSE', 0, 142, 36, captionInk);
  c.textAlign = 'right';
  text('PERSONAL LESSON', contentWidth, 142, 36, captionInk);
  c.textAlign = 'left';
  c.fillStyle = '#555';
  c.fillRect(0, 178, contentWidth, 6);
  text(copy.title, 0, 290, titlePx);
  text(copy.subtitle, 0, 370, 46, captionInk);
  const bodyTop = tableTop + headingHeight, end = bodyTop + m.row * rows.length;
  c.fillStyle = '#f2f2f2';
  c.fillRect(0, tableTop, contentWidth, headingHeight);
  c.textAlign = 'center';
  centered(copy.date, dateWidth / 2, tableTop + headingHeight / 2, 48, dateWidth);
  copy.teachers.forEach((name, i) =>
    centered(name, dateWidth + teacherWidth * (i + .5), tableTop + headingHeight / 2, 54, teacherWidth, .88));
  rows.forEach((row, r) => {
    const mid = bodyTop + (r + .5) * m.row;
    centered(dateLabel(row.date,lang), dateWidth / 2, mid, m.datePx, dateWidth);
    row.groups.forEach((group, t) => {
      group.forEach((id, k) => {
        const s = names[id];
        const left = dateWidth + teacherWidth * t + inset + k * (nameWidth + gap);
        c.fillStyle = s.color;
        c.beginPath();
        c.roundRect(left, mid - m.pill / 2, nameWidth, m.pill, 14);
        c.fill();
        s.lines.forEach((line,index)=>{
          const y = mid + (index-(s.lines.length-1)/2)*m.namePx*m.nameLeading;
          centered(line,left+nameWidth/2,y,m.namePx,nameWidth,.90);
        });
      });
    });
  });
  line(0, tableTop, contentWidth, tableTop);
  for (let r = 0; r <= rows.length; r++) line(0, bodyTop + r * m.row, contentWidth, bodyTop + r * m.row);
  for (const x of [0, dateWidth, dateWidth + teacherWidth, contentWidth]) line(x, tableTop, x, end);
  c.textAlign = 'left';
  text(copy.order, 0, end + 79, 34, '#555');
  text(copy.saturday, 0, end + 137, 34, '#555');
  canvas.toBlob(async blob => {
    if (!blob) return;
    const a = document.createElement('a'), url = URL.createObjectURL(await a4Png(blob));
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
function calendarString(){return Object.entries(state.calendar).map(([unit,dates])=>`${unit}: ${dates.join(', ')}`).join('\n')}
$('review').onclick=()=>{$('calendarText').value=state.draft||calendarString();$('calendarError').textContent='';$('calendarModal').showModal()};
function parseCalendar(text){const result={};for(const line of text.split('\n').filter(l=>l.trim())){const match=line.match(/^\s*(?:unit\s*)?(\d+)\s*[:：]\s*(.+)$/i);if(!match)throw Error('각 줄을 “유닛 번호: YYYY-MM-DD, YYYY-MM-DD” 형식으로 입력해 주세요.');const unit=+match[1];if(unit<1||unit>30)throw Error('유닛 번호는 1~30 사이로 입력해 주세요.');const found=match[2].match(/\d{4}-\d{2}-\d{2}/g)||[];let dates=found;if(/[~～–]/.test(match[2])&&found.length===2){if(!found.every(validDate)||found[0]>found[1])throw Error('날짜 범위를 확인해 주세요.');dates=[];const d=new Date(found[0]+'T12:00:00');for(let n=0;n<366&&d<=new Date(found[1]+'T12:00:00');n++,d.setDate(d.getDate()+1)){if([3,4,5,6].includes(d.getDay()))dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)}}if(!dates.length||dates.some(d=>!validDate(d)||![3,4,5,6].includes(day(d))))throw Error(`Unit ${unit}: 수·목·금·토의 유효한 날짜를 입력해 주세요.`);if(dates.length>24)throw Error('A4 한 장에 출력할 수 있도록 유닛당 수업일은 24개 이하로 등록해 주세요.');result[unit]=[...new Set(dates)].sort()}if(!Object.keys(result).length)throw Error('일정을 입력해 주세요.');return result}
$('saveCalendar').onclick=()=>{try{const parsed=parseCalendar($('calendarText').value);state.calendar={...state.calendar,...parsed};state.draft='';persist();datesUI();invalidate();$('calendarModal').close()}catch(e){$('calendarError').textContent=e.message}};
function compress(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('이미지를 읽을 수 없습니다. JPG 또는 PNG로 등록해 주세요.'))};img.src=url})}
function normalizeOCR(text){let year=(text.match(/20\d{2}/)||['2026'])[0];let lines=[],unit=state.unit;for(let line of text.split('\n')){const u=line.match(/(?:unit|유닛)\s*(\d+)/i);if(u)unit=+u[1];const dates=[];for(const m of line.matchAll(/(?:(20\d{2})\s*[.년/\-]\s*)?(\d{1,2})\s*[.월/\-]\s*(\d{1,2})\s*일?/g)){const d=`${m[1]||year}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;if(validDate(d))dates.push(d)}if(dates.length)lines.push(`${unit}: ${dates.join(/[~～–]/.test(line)?' ~ ':', ')}`)}const merged={};for(const l of lines){const [u,...rest]=l.split(':');(merged[u]??=[]).push(rest.join(':').trim())}return Object.entries(merged).map(([u,v])=>`${u}: ${v.join(', ')}`).join('\n')}
$('upload').onchange=async()=>{const file=$('upload').files[0];if(!file)return;try{state.source=await compress(file);persist();$('sourceImage').src=state.source;$('sourceImage').hidden=false;$('ocrStatus').textContent='일정 이미지를 읽는 중입니다…';if(!window.Tesseract)throw Error('문자 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인하거나 유닛별 일정을 직접 입력해 주세요.');const worker=await Tesseract.createWorker('kor+eng');let text;try{text=(await worker.recognize(state.source)).data.text}finally{await worker.terminate()}state.draft=normalizeOCR(text)||`${state.unit}: `;persist();$('calendarText').value=state.draft;$('calendarError').textContent='자동 인식 결과입니다. 연도·유닛·날짜를 원본과 대조한 뒤 확인 및 등록을 눌러 주세요.';$('calendarModal').showModal();$('ocrStatus').textContent='이미지 보관 완료 · 인식 결과를 확인하고 등록해 주세요.'}catch(e){$('ocrStatus').textContent=e.message}};
if(state.source){$('sourceImage').src=state.source;$('sourceImage').hidden=false}roster();datesUI();
