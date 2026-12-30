const cpd=document.documentElement.classList.contains('cpd');
const storageKey=cpd?'iatss-cpd-v1':'iatss-planner-v1';
const allowedDays=cpd?[0]:[3,4,5,6];
const dayText=cpd?'일요일':'수·목·금·토';
const cpdDates=[
 '0118 0125 0201 0208 0301','0419 0426 0503 0510 0517','0607 0614 0621 0628 0705',
 '0816 0823 0830 0906 0913','1011 1018 1025 1101 1108',
 '0110 0117 0124 0131 0214','0509 0516 0523 0530 0606','0627 0704 0711 0718 0725',
 '0815 0822 0829 0905 0926','1010 1017 1024 1031 1107'
];
const cpdYear=u=>2026+Math.floor((u-1)/5);
const slots=['10:00–10:20','10:20–10:40','15:20–15:40','15:40–16:00'];
const $=id=>document.getElementById(id);
const colors=cpd?['#f8d4df','#dee7cb','#ebdaf9','#fcdec8','#faecaf','#d4eee6','#d4ecf6','#d4e1fa']:[
  '#f5d9df','#e3eacb','#d7e6fa','#f7dfc7','#e7daf7','#cceae2','#fae9b4','#d4ebef','#f1dce9','#dce4cb',
  '#daf1ff','#ffe2d6','#e8deff','#dcf6e0','#fff0d7','#d5f5f0','#f4dfff','#e1e6ff','#ffe1ed','#eff6ce'
];
const pageSize = 12;
const calendarVersion = '2026-2029.1';
// Inclusive MMDD ranges from the course calendar. Breaks are omitted.
const terms = {
   1: '2026 0117 0121-0124 0128-0131 0204-0207 0225-0228 0304-0307',
   2: '2026 0418 0422-0425 0429-0502 0506-0509 0513-0516 0520-0523',
   3: '2026 0606 0610-0613 0617-0620 0624-0627 0701-0704 0708-0711',
   4: '2026 0815 0819-0822 0826-0829 0902-0905 0909-0912 0916-0919',
   5: '2026 1010 1014-1017 1021-1024 1028-1031 1104-1107 1111-1114',
   6: '2027 0109 0113-0116 0120-0123 0127-0130 0210-0213 0217-0220',
   7: '2027 0508 0512-0515 0519-0522 0526-0529 0602-0605 0609-0612',
   8: '2027 0626 0630-0703 0707-0710 0714-0717 0721-0724 0728-0731',
   9: '2027 0814 0818-0821 0825-0828 0901-0904 0908-0910 0922-0925',
  10: '2027 1009 1013-1016 1020-1023 1027-1030 1103-1106 1110-1113 1117-1120',
  11: '2028 0108 0112-0115 0119-0122 0202-0205 0209-0212 0216-0219',
  12: '2028 0422 0426-0429 0503-0506 0510-0513 0517-0520 0524-0527',
  13: '2028 0610 0614-0617 0621-0624 0628-0701 0705-0708 0712-0715',
  14: '2028 0819 0823-0826 0830-0902 0906-0909 0913-0916 0920-0923',
  15: '2028 1014 1018-1021 1025-1028 1101-1104 1108-1111 1115-1118',
  16: '2029 0106 0110-0113 0117-0120 0124-0127 0131-0203 0207-0209 0217',
  17: '2029 0407 0411-0414 0418-0421 0425-0428 0502-0505 0509-0512',
  18: '2029 0526 0530-0602 0606-0609 0613-0616 0620-0623 0627-0630',
  19: '2029 0811 0815-0818 0822-0825 0829-0901 0905-0908 0912-0915',
  20: '2029 1013 1017-1020 1024-1027 1031-1103 1107-1110 1114-1117'
};
function expandTerm(term) {
  const [year,...blocks] = term.split(' ');
  const utc = mmdd=>Date.UTC(+year,+mmdd.slice(0,2)-1,+mmdd.slice(2));
  const dates = [];
  for (const block of blocks) {
    const [start,end=start] = block.split('-');
    for (let t=utc(start); t<=utc(end); t+=86400000)
      dates.push(new Date(t).toISOString().slice(0,10));
  }
  return dates;
}
const courseCalendar = cpd ? Object.fromEntries(cpdDates.map((line,i)=>[i+1,
  line.split(' ').map(d=>cpdYear(i+1)+'-'+d.slice(0,2)+'-'+d.slice(2))])) : Object.fromEntries(Object.entries(terms).map(([n,term])=>[n,expandTerm(term)]));
const initial={am:['강윤희','최지윤','박건희','김나래','이도진','황선영','박연주','이숙영','이종원','정예진'],pm:['고찬영','전혜영','장지원','채은희','류도준','박진영','이지혜','전민옥','유서진','김인희'],unit:11,teacher1:'',teacher2:'',calendar:courseCalendar,calendarVersion,source:'',draft:''};
if(cpd) Object.assign(initial,{am:['미연','용대','정화','유선','미영','서진','서빈','주영'],pm:[],unit:6,teacher1:'군다',
 studentSpellings:Object.fromEntries(['Miyeon','Yongdae','Jeonghwa','Yuseon','Miyoung','Seojin','Seobin','Jooyoung'].map((n,i)=>['am'+i,n]))});
function loadState() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const next = {...structuredClone(initial), ...saved};
  if (saved && saved.calendarVersion !== calendarVersion) {
    // Replace the old partial calendar once. Keep local names, image and extra units.
    next.previousCalendar = saved.calendar;
    next.calendar = {...saved.calendar, ...structuredClone(courseCalendar)};
    next.unit = initial.unit;
    next.calendarVersion = calendarVersion;
  }
  if (cpd && !next.miyeonUpdated) {
    if (next.am[0] === '인희' && !next.am.includes('미연')) {
      next.am[0] = initial.am[0];
      next.studentSpellings = {...next.studentSpellings, am0:initial.studentSpellings.am0};
    } else if (saved && next.am[0] !== initial.am[0] && !saved.studentSpellings) {
      delete next.studentSpellings.am0;
    }
    next.miyeonUpdated = true;
  }
  return next;
}
const state = loadState();
let generated = null;
let datePage = 0;
const pageResults = new Map();
const startingOrders = new Map();
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));return true}catch{$('validation').textContent='브라우저 저장 공간이 부족합니다. 이미지를 더 작은 크기로 등록해 주세요.';return false}}
function invalidate(clearPages=true){
  if (clearPages) { pageResults.clear(); startingOrders.clear(); }
  generated=null;
  $('preview').replaceChildren();
  $('audit').hidden=true;$('actions').hidden=true;$('preview').hidden=true;$('empty').hidden=false;validate()}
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
  const previousPair=saturdayPair();
  const english = rosterLang==='en';
  const previous = english ? studentEnglish(type,index) : old;
  const duplicated = !english && next!==old && [...state.am,...state.pm].some(n=>n.trim()===next);
  $('nameStatus').textContent = '';
  if (!next || duplicated) {
    $('nameStatus').textContent = duplicated ? '이미 등록된 이름입니다. 다른 이름을 입력해 주세요.' : '이름을 비울 수 없어 이전 이름을 유지했습니다.';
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
    if(cpd) delete state.studentSpellings?.[type+index];
  }
  setRosterLabel(container,type,index);
  if (JSON.stringify(previousPair)!==JSON.stringify(saturdayPair())) invalidate();
  fitRoster();
  validate();
  persist();
  if (generated) {
    if(cpd) return showResult(generated);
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
  for (const [type,label] of cpd?[['am','교사']]:[['am','오전반'],['pm','오후반']]) {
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
      input.setAttribute('aria-label',`${label} ${i+1}번 ${rosterLang==='ko'?'한글':'영문'} 이름`);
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
function unitDates() { return state.calendar[state.unit] ??= []; }
// Keep manually edited pages independent, including Unit 10's 8/8/9 layout.
function pageStarts() {
  const total = unitDates().length;
  const custom = state.pageLengths?.[state.unit];
  if (custom?.length && custom.reduce((sum,n)=>sum+n,0)===total) {
    let offset=0;
    return custom.map(n=>{const start=offset; offset+=n; return start;});
  }
  if (state.unit===10 && total===25) return [0,8,16];
  return Array.from({length:Math.max(1,Math.ceil(total/pageSize))},(_,i)=>i*pageSize);
}
function pageCount() { return pageStarts().length; }
function selectedDates() {
  const starts = pageStarts();
  return unitDates().slice(starts[datePage],starts[datePage+1]);
}
function pageLengths() {
  const starts=pageStarts();
  return starts.map((start,i)=>(starts[i+1] ?? unitDates().length)-start);
}
function savePageLengths(lengths) {
  state.pageLengths ??= {};
  state.pageLengths[state.unit]=lengths.filter(n=>n>0);
}
function clearResetNotice() {
  $('dateResetNotice').hidden=true;
  $('undoResetDates').onclick=null;
}
function datesChanged(firstPage) {
  clearResetNotice();
  for (const page of pageResults.keys()) if (page>=firstPage) pageResults.delete(page);
  invalidate(false);
  persist();
}
function showDatePage(page) {
  if (page===datePage || page<0 || page>=pageCount()) return;
  datePage = page;
  invalidate(false);
  datesUI();
  const current = pageResults.get(datePage);
  if (current) showResult(current);
  $('datePages').querySelector('[aria-current]').focus({preventScroll:true});
}
function renderPager() {
  const root = $('datePages'), total = pageCount();
  root.replaceChildren();
  root.hidden = total===1;
  function button(label, page, title) {
    const btn = document.createElement('button');
    btn.type='button';
    btn.textContent = label;
    btn.setAttribute('aria-label',title);
    if (page===datePage) btn.setAttribute('aria-current','page');
    btn.disabled = page<0 || page>=total;
    btn.onclick = ()=>showDatePage(page);
    root.append(btn);
  }
  button('‹',datePage-1,'이전 수업일 페이지');
  for (let i=0;i<total;i++) button(String(i+1),i,`수업일 ${i+1}페이지`);
  button('›',datePage+1,'다음 수업일 페이지');
}
function datesUI() {
  clearResetNotice();
  const list = unitDates();
  datePage = Math.min(datePage,pageCount()-1);
  const start = pageStarts()[datePage], dates = selectedDates();
  $('addDate').setAttribute('aria-haspopup',dates.length>=pageSize?'dialog':'false');
  $('dates').replaceChildren();
  const range = dates.length===1 ? String(start+1) : `${start+1}–${start+dates.length}`;
  $('dateNote').textContent = list.length
    ? `총 ${list.length}회 중 ${range}회차 · 현재 페이지 ${dates.length}일`
    : '등록된 일정이 없습니다. 날짜를 추가하거나 일정을 등록하세요.';
  renderPager();
  dates.forEach((date,index)=>{
    const i = start+index;
    const row = document.createElement('div');
    row.className='date-row';
    const input = document.createElement('input');
    input.type='date';
    input.value=date;
    input.setAttribute('aria-label',`${i+1}번째 수업일`);
    input.onchange=()=>{
      list[i]=input.value;
      datesChanged(datePage);
    };
    input.onblur=()=>{
      if (!input.value || list[i]!==input.value || list[i]===date) return;
      const value=list[i];
      // A blank slot on another page must stay there until it is filled.
      const sorted=list.filter(Boolean).sort();
      let k=0;
      list.forEach((item,j)=>{ if (item) list[j]=sorted[k++]; });
      if (list[i]!==value) {
        const originalPage=datePage;
        datePage=pageStarts().filter(start=>start<=list.indexOf(value)).length-1;
        datesChanged(Math.min(originalPage,datePage));
        datesUI();
      }
    };
    const del=document.createElement('button');
    del.textContent='×';
    del.setAttribute('aria-label',`${i+1}번째 수업일 삭제`);
    del.onclick=()=>{
      const lengths=pageLengths();
      lengths[datePage]--;
      list.splice(i,1);
      savePageLengths(lengths);
      datesChanged(datePage);
      datesUI();
      if (pageResults.has(datePage)) showResult(pageResults.get(datePage));
    };
    row.append(input,del);
    $('dates').append(row);
  });
  validate();
}
function replaceUnitDates(dates, lengths, page) {
  state.calendar[state.unit]=dates;
  if (lengths) savePageLengths(lengths);
  else if (state.pageLengths) delete state.pageLengths[state.unit];
  datePage=page;
  invalidate();
  datesUI();
  persist();
}
$('resetDates').onclick=()=>{
  const unit=state.unit, defaults=courseCalendar[unit] || [];
  const previous=unitDates().slice(), layout=pageLengths(), page=datePage;
  const custom=state.pageLengths?.[unit]?.length;
  if (!custom && defaults.length===previous.length && defaults.every((date,i)=>date===previous[i])) {
    if (datePage) showDatePage(0);
    return;
  }
  replaceUnitDates([...defaults],null,0);
  $('dateResetNotice').hidden=false;
  $('undoResetDates').onclick=()=>{
    if (state.unit===unit) replaceUnitDates(previous,custom ? layout : null,page);
  };
};
// Look ahead from the selected page. Only append a page if none has space.
function dateDestination() {
  const lengths=pageLengths();
  const available=lengths.findIndex((count,i)=>i>=datePage && count<pageSize);
  return available<0 ? lengths.length : available;
}
function insertDate() {
  const lengths=pageLengths();
  datePage=dateDestination();
  if (datePage===lengths.length) lengths.push(0);
  const end=lengths.slice(0,datePage+1).reduce((sum,n)=>sum+n,0);
  unitDates().splice(end,0,'');
  lengths[datePage]++;
  savePageLengths(lengths);
  datesChanged(datePage);
  datesUI();
  $('dates').lastElementChild.querySelector('input').focus();
}
$('addDate').onclick=()=>{
  const target=dateDestination();
  if (target===datePage) return insertDate();
  $('dateOverflowMessage').textContent=target===pageCount()
    ? '최대 12일이 초과되어 새 페이지로 추가됩니다.'
    : target===datePage+1
      ? '12일이 초과되어 다음 페이지에 날짜가 추가됩니다.'
      : `12일이 초과되어 ${target+1}페이지에 날짜가 추가됩니다.`;
  $('dateOverflow').showModal();
};
$('cancelDate').onclick=()=>$('dateOverflow').close();
$('confirmDate').onclick=()=>{
  $('dateOverflow').close();
  insertDate();
};
function inputIssue(ds) {
  const dateInput=i=>$('dates').children[i]?.querySelector('input');
  if (!ds.length) return ['수업일을 등록해 주세요.', $('addDate')];
  const missing=ds.findIndex(d=>!d);
  if (missing>=0) return ['날짜 추가를 누르고 날짜를 기입하지 않았습니다.', dateInput(missing)];
  const invalid=ds.findIndex(d=>!validDate(d)||!allowedDays.includes(day(d)));
  if (invalid>=0) return ['수업일은 유효한 '+dayText+' 날짜로 입력해 주세요.',dateInput(invalid)];
  const list=unitDates();
  const duplicate=ds.findLastIndex(d=>list.indexOf(d)!==list.lastIndexOf(d));
  if (duplicate>=0) return ['중복된 수업일을 정리해 주세요.',dateInput(duplicate)];
  const names=[...state.am,...state.pm].map(n=>n.trim());
  if(cpd) {
    if(names.includes('')||new Set(names).size!==8) return ['서로 다른 교사 이름 8개를 입력해 주세요.'];
    return state.teacher1.trim()?[]:['티처 이름을 입력해 주세요.',$('teacher1')];
  }
  if (names.some(n=>!n)) return ['학생 이름을 모두 입력해 주세요.'];
  if (new Set(names).size!==20) return ['서로 다른 학생 이름 20개를 입력해 주세요.'];
  const first=state.teacher1.trim(), second=state.teacher2.trim();
  if (!first||!second) return ['두 분의 티처 이름을 입력해 주세요.',$(first?'teacher2':'teacher1')];
  if (first===second) return ['서로 다른 두 분의 티처 이름을 입력해 주세요.',$('teacher2')];
  return [];
}
function updateLessonWarning() {
  const bar=$('oddDays');
  if(!bar) return;
  const dates=selectedDates();
  bar.hidden=dates.length%2===0 || dates.some(d=>!validDate(d)||day(d)!==0) || new Set(dates).size!==dates.length;
  if(bar.hidden){ bar.textContent=''; return; }
  const low=Math.floor(dates.length/2);
  const reason=generated?'모두에게 같은 횟수의 개인레슨을 배정하지 못했습니다.':'모두에게 같은 횟수의 개인레슨을 배정할 수 없습니다.';
  bar.textContent=`수업일이 홀수(${dates.length}일)라서 ${reason} 4명은 ${low+1}회, 나머지 4명은 ${low}회씩 받습니다.`;
}
function validate(showNotice=false) {
  if(cpd) updateLessonWarning();
  const ds=selectedDates();
  describeRotation(ds.length);
  if(!cpd){
    const note=$('saturdayNotice');
    note.hidden=Number(state.unit)!==6;
    note.textContent=saturdayPair() ? '유닛 6 토요일만 전민옥은 오전반, 황선영은 오후반으로 배정됩니다.' : '토요일 반 교환을 적용하려면 오전반 황선영과 오후반 전민옥의 이름을 확인해 주세요.';
  }
  const [message,field]=inputIssue(ds);
  // The dimmed button is still a keyboard-accessible way to get help.
  $('generate').toggleAttribute('data-incomplete',!!message);
  $('generate').setAttribute('aria-haspopup',message?'dialog':'false');
  $('validation').textContent=message||'';
  if (message && showNotice===true) {
    $('validationMessage').textContent=message;
    const dialog=$('validationDialog');
    dialog.addEventListener('close',()=>field?.focus(),{once:true});
    dialog.showModal();
  }
  return !message;
}
$('confirmValidation').onclick=()=>$('validationDialog').close();
for(let i=1;i<=(cpd?20:30);i++)$('unit').add(new Option(cpd?`${cpdYear(i)} · Unit ${(i-1)%5+1}`:`Unit ${i}`,i));$('unit').value=state.unit;$('unit').onchange=()=>{state.unit=+$('unit').value;datePage=0;datesUI();persist();invalidate()};for(const id of ['teacher1','teacher2']){$(id).value=state[id];$(id).oninput=()=>{state[id]=$(id).value;persist();invalidate()}}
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

function arrange(type, dates, mode='mix', ids=shuffled([0,1,2,3,4,5,6,7,8,9]), priorSwaps=0, extraFirst=false) {
  const teams = [ids.slice(0,5),ids.slice(5)];
  const history = ids.map(()=>({last:-1, slots:[0,0,0,0,0]}));
  // Advance the swap order, without creating lessons for unseen pages.
  // Swapping the same slot twice cancels out, so ten swaps form one cycle.
  let slot=0;
  function swap() {
    [teams[0][slot],teams[1][slot]] = [teams[1][slot],teams[0][slot]];
    slot=(slot+1)%5;
  }
  if (mode==='mix') for (let i=0;i<priorSwaps%10;i++) swap();
  return dates.map((date,day)=>{
    if (mode==='mix' && day>0 && day%2===(extraFirst?1:0)) swap();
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
  if(cpd && name==='군다') return 'Gunda';
  if(cpd && role==='student') return name.replace(/[가-힣]+/g,transliterate);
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
function saturdayPair(){
  if(cpd || Number(state.unit)!==6) return null;
  const am=state.am.indexOf('황선영'), pm=state.pm.indexOf('전민옥');
  return am<0 || pm<0 ? null : {am,pm};
}
function lessonStudent(type,id,lang,date){
  const pair=saturdayPair();
  if(pair && day(date)===6 && id===pair[type]){
    const other=type==='am'?'pm':'am';
    return student(other,pair[other],lang);
  }
  return student(type,id,lang);
}
function student(type, id, lang) {
  const name = state[type][id].trim();
  const text = lang==='en' ? studentEnglish(type,id) : name;
  // Keep the given name together for family-name-first spellings.
  const familyFirst = /^(Hwang|Lee|Choi) /i.test(text);
  const split = familyFirst ? text.indexOf(' ') : text.lastIndexOf(' ');
  const lines = !cpd && lang==='en' && split>0 ? [text.slice(0,split),text.slice(split+1)] : [text];
  return {lines, color:colors[(type==='am'?0:10)+id]};
}
$('editEnglish').onclick = () => {
  const fields = $('englishFields');
  fields.replaceChildren();
  (cpd?[state.teacher1]:[state.teacher1,state.teacher2]).forEach((source,i)=>{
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
  if(cpd) return {
    teachers:slots, session:'CPD',date:en?'Date':'날짜',
    title:`CPD · ${cpdYear(state.unit)} Unit ${(state.unit-1)%5+1} TURNS`,
    subtitle:en?englishName(state.teacher1,'teacher')+' · Sunday private lessons':state.teacher1.trim()+' · 일요일 개인레슨',
    order:en?'Group class 10:40–13:00 / 14:00–15:20 · Lunch 13:00–14:00':'공통 수업 10:40–13:00 / 14:00–15:20 · 점심 13:00–14:00',
    saturday:en?'Without a private lesson, attend from 10:40 to 15:20.':'개인레슨이 없는 날은 10:40–15:20에 참여합니다.'
  };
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
const dateWidth = 500, teacherWidth = (contentWidth - dateWidth) / (cpd?4:2);
const tableTop = 430, headingHeight = cpd ? 98 : 106;
const relative = px => (100 * px / contentWidth).toFixed(5) + 'cqw';
function sheetMetrics(count, lang) {
  if(cpd && lang==='both'){
    const row=Math.min(140,740/count), pill=Math.min(72,Math.max(count>10?43:52,row*.62));
    const namePt=count>10?8:10, datePt=namePt;
    return {row,pill,inset:105,gap:0,nameWidth:teacherWidth-210,datePt,namePt,
      datePx:datePt*300/72,namePx:namePt*300/72,nameLeading:1};
  }
  const en = lang==='en', row = cpd ? Math.min(142.5,830/count) * (en ? 1.2 : 1) : Math.min(136,1660/count);
  // At the reference preview width, 10 and 5 export pixels are about 2 and 1 CSS pixels.
  // Center the narrower Korean group while keeping each label's width.
  // English labels shrink symmetrically around their previous centers.
  const inset = cpd ? 105 : en ? 46 : 90, gap = en ? 34 : 48;
  // Keep enough height for both lines on dense English sheets.
  const pill = cpd ? Math.min(68,row*.8) : en ? Math.max(65, Math.min(94, row * .94) - 10)
                  : Math.max(50, Math.min(86, row * .83) - 10);
  const nameWidth = cpd?teacherWidth-2*inset:(teacherWidth - 2*inset - 4*gap) / 5;
  const datePt = en && !cpd ? 9 : 11;
  const namePt = en ? (cpd ? 10 : 8) : 11;
  // Tighten line spacing on dense English sheets without reducing the type size.
  const namePx = namePt*300/72;
  const nameLeading = Math.min(1.06, pill / (2.04 * namePx));
  return {row,pill,inset,gap,nameWidth,datePt,namePt,datePx:datePt*300/72,namePx,nameLeading};
}

function renderSheet(type, rows, lang) {
  const copy = copyFor(type,cpd?'en':lang);
  const m = sheetMetrics(rows.length,lang);
  const styles = [
    ['row',m.row],['pill',m.pill],['lesson-size',m.datePx],['name-size',m.namePx],['title-size',titlePx],
    ['gap',m.gap],['inset',m.inset],['date-width',dateWidth],['heading-height',headingHeight]
  ].map(([key,value])=>'--'+key+':'+relative(value)).join(';');
  function table(lang){
    const date=lang==='ko'?'날짜':'Date';
    const groupCell = (group,date) => `<td><div class="names">${group.map(id=>{
      const s = lessonStudent(type,id,lang,date);
      return `<span class="namepill" style="background:${s.color}">${s.lines.map(line=>`<span>${escapeHTML(line)}</span>`).join(' ')}</span>`;
    }).join('')}</div></td>`;
    return `<table lang="${lang}" class="lesson-table"><thead><tr><th>${date}</th>${copy.teachers.map(name=>`<th><span>${escapeHTML(name)}</span></th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr><td>${dateLabel(r.date,lang)}</td>${r.groups.map(group=>groupCell(group,r.date)).join('')}</tr>`).join('')}</tbody></table>`;
  }
  return `<article class="sheet" lang="${cpd?'en':lang}" style="--caption-ink:${captionInk};--lesson-print:${m.datePt}pt;--name-print:${m.namePt}pt;--name-leading:${m.nameLeading};${styles}">
    <div class="sheet-head"><b>${cpd?'IATSS CPD COURSE':'IATSS TRAINEE COURSE'}</b><span>PERSONAL LESSON</span></div>
    <h3>${escapeHTML(copy.title)}</h3>
    <div class="subtitle"><span>${escapeHTML(copy.subtitle)}</span></div>
    ${lang==='both'?table('ko')+table('en'):table(lang)}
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
let language = cpd && !state.singleSheet ? 'both' : ['ko','en','both'].includes(state.language) ? state.language : 'both';
function refreshSheets() {
  const languages = !cpd && language==='both' ? ['ko','en'] : [language];
  const pages = languages.flatMap(lang=>(cpd?['am']:['am','pm']).map(type=>({lang,type})));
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
    btn.textContent = lang==='both'?'한·영 CPD':(lang==='en'?'영어 ':'한국어 ')+(cpd?'CPD':sessions.ko[type]);
    btn.setAttribute('aria-label',btn.textContent+' PNG 저장');
    btn.onclick = ()=>download(type,lang);
    $('pngButtons').append(btn);
  }
  fitNames();
}
$('languages').onclick = event => {
  const choice = event.target.dataset.language;
  if (!choice || choice===language) return;
  if(cpd) state.singleSheet=true;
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
  if(cpd){
    $('rotationNote').textContent='하루 4명씩, 두 수업일에 8명 모두 한 번씩 배정합니다. 개인레슨 시간은 순환합니다.';
    return;
  }
  const each = Math.floor(days/2);
  const split = days%2 ? `학생별로 두 티처에게 ${each}회와 ${each+1}회씩 받습니다.` :
    `학생마다 두 티처에게 각각 ${each}회씩 받습니다.`;
  const rule = rotation.value==='strict'
    ? '같은 조 5명이 매 수업일 티처를 바꿉니다.'
    : '두 수업일마다 양쪽 조에서 한 명씩 맞바꿉니다.';
  $('rotationNote').textContent = rule + (days>0 && days<=pageSize ? ' '+split : '');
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
  $('auditBody').innerHTML = (cpd?['am']:['am','pm']).map(type=>`
    <table>
      <caption>${sessions.ko[type]}</caption>
      <thead><tr><th>학생</th><th>${escapeHTML(state.teacher1)}</th><th>${escapeHTML(state.teacher2)}</th><th>연속 배정</th></tr></thead>
      <tbody>${stats[type].map((s,id)=>`<tr><th scope="row">${escapeHTML(state[type][id])}</th><td>${s.counts[0]}회</td><td>${s.counts[1]}회</td><td>${s.repeats}회</td></tr>`).join('')}</tbody>
    </table>`).join('');
  $('audit').hidden=false;
}
refreshSheets();
// Pair up the extra lessons of odd-length pages, even if another page
// lies between them. Derive the same plan regardless of generation order.
function arrangeCPD(dates,mode){
  if(!startingOrders.has('cpd') || pageResults.size===Number(pageResults.has(datePage)))
    startingOrders.set('cpd',shuffled([0,1,2,3,4,5,6,7]));
  const order=startingOrders.get('cpd');
  return dates.map((date,i)=>{
    const dayIndex=pageStarts()[datePage]+i, pair=Math.floor(dayIndex/2);
    // Change partners by swapping the two participants sharing a slot.
    const groups=slots.map((_,slot)=>{
      const column=(slot+4-pair%4)%4;
      const swap=mode==='mix' && column<pair%4;
      return [order[column+4*((dayIndex+Number(swap))%2)]];
    });
    return {date,groups};
  });
}
function arrangePage(type, dates, mode) {
  const otherPages = pageResults.size - Number(pageResults.has(datePage));
  if (!otherPages) startingOrders.set(type,shuffled([0,1,2,3,4,5,6,7,8,9]));
  const ids = startingOrders.get(type);
  // Give both students the same teacher sequence so exchanging Saturday
  // attendance preserves each person's teacher totals and repeat counts.
  const pair=saturdayPair();
  if(pair && type==='pm'){
    const target=startingOrders.get('am').indexOf(pair.am);
    const current=ids.indexOf(pair.pm);
    [ids[target],ids[current]]=[ids[current],ids[target]];
  }
  let swaps=0, pending=null;
  for (const [page,n] of pageLengths().entries()) {
    const exchanges=mode==='mix' ? Math.floor((n-1)/2) : 0;
    const closing = n%2===1 && pending!==null;
    // Adjacent odd pages can share a two-day pair across the break.
    const extraFirst = closing && pending===swaps;
    if (closing && !extraFirst) swaps=(pending-exchanges+10)%10;
    if (page===datePage) {
      const order=pending===null ? ids : [...ids.slice(5),...ids.slice(0,5)];
      return arrange(type,dates,mode,order,swaps,extraFirst);
    }
    swaps=(swaps+exchanges)%10;
    if (n%2) pending=closing ? null : swaps;
  }
}
$('generate').onclick = () => {
  if (!validate(true)) return;
  const dates=selectedDates();
  const mode=rotation.value;
  const next=cpd?{am:arrangeCPD(dates,mode)}:{am:arrangePage('am',dates,mode),pm:arrangePage('pm',dates,mode)};
  if (showResult(next)) document.querySelector('.preview-tools').scrollIntoView({behavior:'smooth',block:'start'});
};
function showResult(next) {
  if(cpd){
    const ids=next.am.flatMap(r=>r.groups.flat());
    $('audit').hidden=false;
    $('auditTitle').textContent='개인레슨 배정 확인 · 총 '+ids.length+'회';
    $('auditBody').textContent=state.am.map((n,i)=>n+' '+ids.filter(id=>id===i).length+'회').join(' · ');
    generated=next;
    updateLessonWarning();
    pageResults.set(datePage,next);
    refreshSheets();
    return true;
  }
  const mode=rotation.value;
  const stats={am:auditClass(next.am,mode),pm:auditClass(next.pm,mode)};
  if (!stats.am || !stats.pm) {
    invalidate();
    $('validation').textContent='배정 횟수를 확인할 수 없습니다. 레슨표를 다시 생성해 주세요.';
    return;
  }
  generated=next;
  pageResults.set(datePage,next);
  renderAudit(stats,next.am.length);
  refreshSheets();
  return true;
}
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
  const copy = copyFor(type,cpd?'en':lang);
  const {nameWidth,gap,inset} = m;
  const fileName = 'IATSS_Unit'+state.unit+(pageCount()>1?'_p'+(datePage+1):'')+'_'+(lang==='ko'?(cpd?'CPD_KO':sessions.ko[type]):copy.session+(lang==='both'?'_KO_EN':'_EN'))+'_A4.png';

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
  text(cpd?'IATSS CPD COURSE':'IATSS TRAINEE COURSE', 0, 142, 36, captionInk);
  c.textAlign = 'right';
  text('PERSONAL LESSON', contentWidth, 142, 36, captionInk);
  c.textAlign = 'left';
  c.fillStyle = '#555';
  c.fillRect(0, 178, contentWidth, 6);
  text(copy.title, 0, 290, titlePx);
  text(copy.subtitle, 0, 370, 46, captionInk);
  function drawTable(lang,top){
    const bodyTop = top + headingHeight, end = bodyTop + m.row * rows.length;
    c.fillStyle = '#f2f2f2';
    c.fillRect(0, top, contentWidth, headingHeight);
    c.textAlign = 'center';
    centered(lang==='ko'?'날짜':'Date', dateWidth / 2, top + headingHeight / 2, cpd ? 42 : 48, dateWidth);
    copy.teachers.forEach((name, i) =>
      centered(name, dateWidth + teacherWidth * (i + .5), top + headingHeight / 2, cpd ? 42 : 54, teacherWidth, .88));
    rows.forEach((row, r) => {
      const mid = bodyTop + (r + .5) * m.row;
      centered(dateLabel(row.date,lang), dateWidth / 2, mid, m.datePx, dateWidth);
      row.groups.forEach((group, t) => {
        group.forEach((id, k) => {
          const s = lessonStudent(type,id,lang,row.date);
          const left = dateWidth + teacherWidth * t + inset + k * (nameWidth + gap);
          c.fillStyle = s.color;
          c.beginPath();
          c.roundRect(left, mid - m.pill / 2, nameWidth, m.pill, cpd ? 999 : 14);
          c.fill();
          s.lines.forEach((line,index)=>{
            const y = mid + (index-(s.lines.length-1)/2)*m.namePx*m.nameLeading;
            centered(line,left+nameWidth/2,y,m.namePx,nameWidth,.90);
          });
        });
      });
    });
    line(0, top, contentWidth, top);
    for (let r = 0; r <= rows.length; r++) line(0, bodyTop + r * m.row, contentWidth, bodyTop + r * m.row);
    for (const x of [0,...copy.teachers.map((_,i)=>dateWidth+i*teacherWidth),contentWidth]) line(x, top, x, end);
    return end;
  }
  let end=drawTable(lang==='both'?'ko':lang,lang==='both'?469:tableTop);
  if(lang==='both') end=drawTable('en',end+119);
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
function calendarString(){return Object.entries(state.calendar).filter(([,d])=>d.length).map(([unit,dates])=>`${unit}: ${dates.join(', ')}`).join('\n')}
$('review').onclick=()=>{$('calendarText').value=state.draft||calendarString();$('calendarError').textContent='';$('calendarModal').showModal()};
function parseCalendar(text){const result={};for(const line of text.split('\n').filter(l=>l.trim())){const match=line.match(/^\s*(?:unit\s*)?(\d+)\s*[:：]\s*(.+)$/i);if(!match)throw Error('각 줄을 “유닛 번호: YYYY-MM-DD, YYYY-MM-DD” 형식으로 입력해 주세요.');const unit=+match[1];if(unit<1||unit>(cpd?20:30))throw Error(cpd?'유닛 번호는 1~20 사이로 입력해 주세요.':'유닛 번호는 1~30 사이로 입력해 주세요.');const found=match[2].match(/\d{4}-\d{2}-\d{2}/g)||[];let dates=found;if(/[~～–]/.test(match[2])&&found.length===2){if(!found.every(validDate)||found[0]>found[1])throw Error('날짜 범위를 확인해 주세요.');dates=[];const d=new Date(found[0]+'T12:00:00');for(let n=0;n<366&&d<=new Date(found[1]+'T12:00:00');n++,d.setDate(d.getDate()+1)){if(allowedDays.includes(d.getDay()))dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)}}if(!dates.length||dates.some(d=>!validDate(d)||!allowedDays.includes(day(d))))throw Error(`Unit ${unit}: ${dayText}의 유효한 날짜를 입력해 주세요.`);result[unit]=[...new Set(dates)].sort()}if(!Object.keys(result).length)throw Error('일정을 입력해 주세요.');return result}
$('saveCalendar').onclick=()=>{try{const parsed=parseCalendar($('calendarText').value);for (const [unit,dates] of Object.entries(parsed)) {
    if (state.pageLengths && dates.join()!==state.calendar[unit]?.join()) delete state.pageLengths[unit];
  }
  state.calendar={...state.calendar,...parsed};state.draft='';datePage=0;persist();datesUI();invalidate();$('calendarModal').close()}catch(e){$('calendarError').textContent=e.message}};
function compress(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('이미지를 읽을 수 없습니다. JPG 또는 PNG로 등록해 주세요.'))};img.src=url})}
function normalizeOCR(text){let year=(text.match(/20\d{2}/)||[cpd?String(cpdYear(state.unit)):terms[state.unit]?.slice(0,4) || String(new Date().getFullYear())])[0];let lines=[],unit=state.unit;for(let line of text.split('\n')){const u=line.match(/(?:unit|유닛)\s*(\d+)/i);if(u)unit=+u[1];const dates=[];for(const m of line.matchAll(/(?:(20\d{2})\s*[.년/\-]\s*)?(\d{1,2})\s*[.월/\-]\s*(\d{1,2})\s*일?/g)){const d=`${m[1]||year}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;if(validDate(d))dates.push(d)}if(dates.length)lines.push(`${unit}: ${dates.join(/[~～–]/.test(line)?' ~ ':', ')}`)}const merged={};for(const l of lines){const [u,...rest]=l.split(':');(merged[u]??=[]).push(rest.join(':').trim())}return Object.entries(merged).map(([u,v])=>`${u}: ${v.join(', ')}`).join('\n')}
function syncUploadColor() {
  $('upload').classList.toggle('has-file', $('upload').files.length > 0);
}
window.addEventListener('pageshow',syncUploadColor);
$('upload').onchange=async()=>{syncUploadColor();const file=$('upload').files[0];if(!file)return;try{state.source=await compress(file);persist();$('sourceImage').src=state.source;$('sourceImage').hidden=false;$('ocrStatus').textContent='일정 이미지를 읽는 중입니다…';if(!window.Tesseract)throw Error('문자 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인하거나 유닛별 일정을 직접 입력해 주세요.');const worker=await Tesseract.createWorker('kor+eng');let text;try{text=(await worker.recognize(state.source)).data.text}finally{await worker.terminate()}state.draft=normalizeOCR(text)||`${state.unit}: `;persist();$('calendarText').value=state.draft;$('calendarError').textContent='자동 인식 결과입니다. 연도·유닛·날짜를 원본과 대조한 뒤 확인 및 등록을 눌러 주세요.';$('calendarModal').showModal();$('ocrStatus').textContent='이미지 보관 완료 · 인식 결과를 확인하고 등록해 주세요.'}catch(e){$('ocrStatus').textContent=e.message}};
if(state.source){$('sourceImage').src=state.source;$('sourceImage').hidden=false}roster();datesUI();persist();
