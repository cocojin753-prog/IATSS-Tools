const $=id=>document.getElementById(id);
const colors=[
  '#f5d9df','#e3eacb','#d7e6fa','#f7dfc7','#e7daf7','#cceae2','#fae9b4','#d4ebef','#f1dce9','#dce4cb',
  '#daf1ff','#ffe2d6','#e8deff','#dcf6e0','#fff0d7','#d5f5f0','#f4dfff','#e1e6ff','#ffe1ed','#eff6ce'
];
const initial={am:['강윤희','최지윤','박건희','김나래','이도진','황선영','박연주','이숙영','이종원','정예진'],pm:['고찬영','전혜영','장지원','채은희','류도준','박진영','이지혜','전민옥','유서진','김인희'],unit:5,teacher1:'',teacher2:'',calendar:{5:['2026-10-10','2026-10-14','2026-10-15','2026-10-16','2026-10-17','2026-10-21','2026-10-22','2026-10-23','2026-10-24','2026-10-28','2026-10-29','2026-10-30']},source:'',draft:''};
let state;try{state={...initial,...JSON.parse(localStorage.getItem('iatss-planner-v1')||'{}')}}catch{state=structuredClone(initial)}let generated=null;
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist(){try{localStorage.setItem('iatss-planner-v1',JSON.stringify(state));return true}catch{$('validation').textContent='브라우저 저장 공간이 부족합니다. 이미지를 더 작은 크기로 등록해 주세요.';return false}}
function invalidate(){generated=null;$('actions').hidden=true;$('preview').hidden=true;$('empty').hidden=false;validate()}
function roster(){ $('rosters').innerHTML='';for(const [type,label] of [['am','오전반'],['pm','오후반']]){const row=document.createElement('div');row.className='roster-line';const title=document.createElement('b');title.textContent=label;row.append(title);const chips=document.createElement('div');chips.className='chips';state[type].forEach((name,i)=>{const input=document.createElement('input');input.className='student';input.value=name;input.style.background=colors[(type==='am'?0:10)+i];input.setAttribute('aria-label',`${label} ${i+1}번 학생`);input.oninput=()=>{state[type][i]=input.value;persist();invalidate()};chips.append(input)});row.append(chips);$('rosters').append(row)}}
function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s))&&new Date(s).toISOString().slice(0,10)===s}
function day(s){return new Date(s+'T12:00:00').getDay()}
function selectedDates(){return [...(state.calendar[state.unit]||[])].sort()}
function datesUI(){const list=state.calendar[state.unit]||[];$('dates').innerHTML='';$('dateNote').textContent=list.length?`${list.length}회 수업 · 날짜를 눌러 개별 수정 가능${state.unit==5?' · 첨부 표 기준(연도 2026)':''}`:'등록된 일정이 없습니다. 일정 이미지를 등록하거나 날짜를 추가하세요.';list.forEach((date,i)=>{const row=document.createElement('div');row.className='date-row';const input=document.createElement('input');input.type='date';input.value=date;input.setAttribute('aria-label',`${i+1}번째 수업일`);input.onchange=()=>{list[i]=input.value;persist();invalidate()};const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label','날짜 삭제');del.onclick=()=>{list.splice(i,1);datesUI();persist();invalidate()};row.append(input,del);$('dates').append(row)});validate()}
function validate(){const ds=selectedDates();const allNames=[...state.am,...state.pm];let msg='';if(!ds.length)msg='수업일을 등록해 주세요.';else if(ds.length>24)msg='유닛당 수업일은 24개 이하로 등록해 주세요.';else if(ds.some(d=>!validDate(d)||![3,4,5,6].includes(day(d))))msg='수업일은 유효한 수·목·금·토 날짜로 입력해 주세요.';else if(new Set(ds).size!==ds.length)msg='중복된 수업일을 정리해 주세요.';else if(allNames.some(n=>!n.trim()))msg='학생 이름을 모두 입력해 주세요.';else if(new Set(allNames.map(n=>n.trim())).size!==20)msg='서로 다른 학생 이름 20개를 입력해 주세요.';else if(!state.teacher1.trim()||!state.teacher2.trim())msg='두 분의 티처 이름을 입력해 주세요.';else if(state.teacher1.trim()===state.teacher2.trim())msg='서로 다른 두 분의 티처 이름을 입력해 주세요.';$('generate').disabled=!!msg;$('validation').textContent=msg;return !msg}
for(let i=1;i<=30;i++)$('unit').add(new Option(`Unit ${i}`,i));$('unit').value=state.unit;$('unit').onchange=()=>{state.unit=+$('unit').value;datesUI();persist();invalidate()};for(const id of ['teacher1','teacher2']){$(id).value=state[id];$(id).oninput=()=>{state[id]=$(id).value;persist();invalidate()}}$('addDate').onclick=()=>{(state.calendar[state.unit]??=[]).push('');datesUI();persist();invalidate()};
// Candidate search penalizes repeated pairs, yesterday's pairs, teacher imbalance and order repetition.
function shuffled(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function arrange(type,dates){const pairs={},teacher={},positions={};let previous=new Set();return dates.map(date=>{const active=Array.from({length:10},(_,i)=>i);
let best,score=Infinity;
for(let trial=0;trial<700;trial++){const order=shuffled(active);let s=0;order.forEach((id,k)=>{const t=k<5?0:1;const counts=teacher[id]||[0,0];s+=Math.pow(counts[t]+1-counts[1-t],2)*2+(positions[id]?.[k%5]||0)*.35});for(let start of [0,5])for(let i=start;i<start+5;i++)for(let j=i+1;j<start+5;j++){const key=[order[i],order[j]].sort((a,b)=>a-b).join('-');s+=(pairs[key]||0)*3+(previous.has(key)?10:0)}if(s<score){score=s;best=order}}
const now=new Set();for(let start of [0,5])for(let i=start;i<start+5;i++)for(let j=i+1;j<start+5;j++){const key=[best[i],best[j]].sort((a,b)=>a-b).join('-');pairs[key]=(pairs[key]||0)+1;now.add(key)}previous=now;best.forEach((id,k)=>{(teacher[id]??=[0,0])[k<5?0:1]++;(positions[id]??=[0,0,0,0,0])[k%5]++});return {date,groups:[best.slice(0,5),best.slice(5)]}})}
function dateLabel(date){const d=new Date(date+'T12:00:00');return `${d.getMonth()+1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`}
function student(type,i){return {name:state[type][i],color:colors[(type==='am'?0:10)+i]}}
function sheetSubtitle(type, count) {
  const session = type === 'am' ? '오전반' : '오후반';
  const start = type === 'am' ? '10:00' : '수·목·금 18:45 / 토 14:00';
  return `${state.teacher1} & ${state.teacher2} · ${session} · ${count}회 · 레슨 시작 ${start}`;
}
const saturdayNote = '토요일 합반 12:00–13:00 · 점심시간 13:00–14:00';
// Express screen and print measurements as a share of the 300 dpi sheet's content width.
const lessonPt = 11;
const titlePt = 17.2;
const titlePx = titlePt * 300 / 72;
const lessonPx = lessonPt * 300 / 72;
const pageWidth = 3508, pageHeight = 2480, margin = 140;
const contentWidth = pageWidth - margin * 2;
const dateWidth = 500, teacherWidth = (contentWidth - dateWidth) / 2;
const inset = 64, gap = 16, nameWidth = (teacherWidth - 2 * inset - 4 * gap) / 5;
const tableTop = 430, headingHeight = 106;
const relative = px => (100 * px / contentWidth).toFixed(5) + 'cqw';

function sheetMetrics(count) {
  const row = Math.min(136, 1660 / count);
  return {
    row,
    pill: Math.min(102, row * .83)
  };
}

function renderSheet(type, rows) {
  const title = type === 'am' ? '오전반' : '오후반';
  const m = sheetMetrics(rows.length);
  const styles = [
    ['row', m.row], ['pill', m.pill], ['lesson-size', lessonPx], ['title-size', titlePx],
    ['gap', gap], ['inset', inset], ['date-width', dateWidth], ['heading-height', headingHeight]
  ].map(([key, value]) => `--${key}:${relative(value)}`).join(';');
  const groupCell = group => `<td><div class="names">${group.map(id => {
    const s = student(type, id);
    return `<span class="namepill" style="background:${s.color}"><span>${escapeHTML(s.name)}</span></span>`;
  }).join('')}</div></td>`;
  return `<article class="sheet" style="--lesson-print:${lessonPt}pt;${styles}">
    <div class="sheet-head"><b>IATSS TRAINEE COURSE</b><span>PERSONAL LESSON · ${title}</span></div>
    <h3>Unit ${state.unit} — TURNS Schedule</h3>
    <div class="subtitle">${escapeHTML(sheetSubtitle(type, rows.length))}</div>
    <table class="lesson-table"><thead><tr><th>날짜</th><th>${escapeHTML(state.teacher1)}</th><th>${escapeHTML(state.teacher2)}</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${dateLabel(r.date)}</td>${r.groups.map(groupCell).join('')}</tr>`).join('')}</tbody></table>
    <div class="sheetfoot">왼쪽부터 개인레슨 순서입니다. 각 티처당 5명씩 진행합니다.<br>${saturdayNote}</div>
  </article>`;
}

// Only reduce longer edited names when they would cross a slot boundary.
function fitNames() {
  const fits = [...document.querySelectorAll('.namepill>span')].map(label => {
    const ratio = label.parentElement.clientWidth * .94 / label.offsetWidth;
    return [label, Math.min(1, ratio)];
  });
  for (const [label, ratio] of fits) label.style.transform = `scaleX(${ratio})`;
}
new ResizeObserver(fitNames).observe($('preview'));
document.fonts.ready.then(fitNames);
$('generate').onclick=()=>{if(!validate())return;const dates=selectedDates();generated={am:arrange('am',dates),pm:arrange('pm',dates)};$('preview').innerHTML=renderSheet('am',generated.am)+renderSheet('pm',generated.pm);$('preview').hidden=false;$('empty').hidden=true;$('actions').hidden=false;$('preview').scrollIntoView({behavior:'smooth',block:'start'})};$('edit').onclick=()=>{$('editModal').showModal();$('editModal').addEventListener('close',()=>{$('teacher1').focus()},{once:true})};$('print').onclick=async()=>{await document.fonts.ready;window.print()};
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

async function download(type) {
  if (!generated) return;
  await document.fonts.load(`${lessonPx}px Gmarket`);
  await document.fonts.ready;
  const rows = generated[type], m = sheetMetrics(rows.length);
  const canvas = document.createElement('canvas');
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const c = canvas.getContext('2d');
  const ink = '#30402c', olive = '#566747';
  const text = (s, x, y, size, color = ink, max = contentWidth) => {
    c.font = `${size}px Gmarket, sans-serif`;
    c.fillStyle = color;
    c.fillText(s, x, y, max);
  };
  const centered = (s, x, y, size, width) => {
    c.font = `${size}px Gmarket, sans-serif`;
    const bounds = c.measureText(s);
    const offset = (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2;
    text(s, x, y + offset, size, ink, width * .94);
  };
  const line = (x1, y1, x2, y2) => {
    c.strokeStyle = '#d4d5c6';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  c.fillStyle = '#fff';
  c.fillRect(0, 0, pageWidth, pageHeight);
  c.translate(margin, 0);
  text('IATSS TRAINEE COURSE', 0, 142, 36, olive);
  c.textAlign = 'right';
  text('PERSONAL LESSON · ' + (type === 'am' ? '오전반' : '오후반'), contentWidth, 142, 36, olive);
  c.textAlign = 'left';
  c.fillStyle = olive;
  c.fillRect(0, 178, contentWidth, 6);
  text(`Unit ${state.unit} — TURNS Schedule`, 0, 290, titlePx);
  text(sheetSubtitle(type, rows.length), 0, 370, 46, '#616a57');
  const bodyTop = tableTop + headingHeight, end = bodyTop + m.row * rows.length;
  c.fillStyle = '#f2f2e7';
  c.fillRect(0, tableTop, contentWidth, headingHeight);
  c.textAlign = 'center';
  centered('날짜', dateWidth / 2, tableTop + headingHeight / 2, 48, dateWidth);
  [state.teacher1, state.teacher2].forEach((name, i) =>
    centered(name, dateWidth + teacherWidth * (i + .5), tableTop + headingHeight / 2, 54, teacherWidth));
  rows.forEach((row, r) => {
    const mid = bodyTop + (r + .5) * m.row;
    centered(dateLabel(row.date), dateWidth / 2, mid, lessonPx, dateWidth);
    row.groups.forEach((group, t) => {
      group.forEach((id, k) => {
        const s = student(type, id);
        const left = dateWidth + teacherWidth * t + inset + k * (nameWidth + gap);
        c.fillStyle = s.color;
        c.beginPath();
        c.roundRect(left, mid - m.pill / 2, nameWidth, m.pill, 14);
        c.fill();
        centered(s.name, left + nameWidth / 2, mid, lessonPx, nameWidth);
      });
    });
  });
  line(0, tableTop, contentWidth, tableTop);
  for (let r = 0; r <= rows.length; r++) line(0, bodyTop + r * m.row, contentWidth, bodyTop + r * m.row);
  for (const x of [0, dateWidth, dateWidth + teacherWidth, contentWidth]) line(x, tableTop, x, end);
  c.textAlign = 'left';
  text('왼쪽부터 개인레슨 순서입니다. 각 티처당 5명씩 진행합니다.', 0, end + 79, 34, '#646c5a');
  text(saturdayNote, 0, end + 137, 34, '#646c5a');
  canvas.toBlob(async blob => {
    if (!blob) return;
    const a = document.createElement('a'), url = URL.createObjectURL(await a4Png(blob));
    a.href = url;
    a.download = `IATSS_Unit${state.unit}_${type==='am'?'오전반':'오후반'}_A4.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
$('downloadAM').onclick=()=>download('am');$('downloadPM').onclick=()=>download('pm');
function calendarString(){return Object.entries(state.calendar).map(([unit,dates])=>`${unit}: ${dates.join(', ')}`).join('\n')}
$('review').onclick=()=>{$('calendarText').value=state.draft||calendarString();$('calendarError').textContent='';$('calendarModal').showModal()};
function parseCalendar(text){const result={};for(const line of text.split('\n').filter(l=>l.trim())){const match=line.match(/^\s*(?:unit\s*)?(\d+)\s*[:：]\s*(.+)$/i);if(!match)throw Error('각 줄을 “유닛 번호: YYYY-MM-DD, YYYY-MM-DD” 형식으로 입력해 주세요.');const unit=+match[1];if(unit<1||unit>30)throw Error('유닛 번호는 1~30 사이로 입력해 주세요.');const found=match[2].match(/\d{4}-\d{2}-\d{2}/g)||[];let dates=found;if(/[~～–]/.test(match[2])&&found.length===2){if(!found.every(validDate)||found[0]>found[1])throw Error('날짜 범위를 확인해 주세요.');dates=[];const d=new Date(found[0]+'T12:00:00');for(let n=0;n<366&&d<=new Date(found[1]+'T12:00:00');n++,d.setDate(d.getDate()+1)){if([3,4,5,6].includes(d.getDay()))dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)}}if(!dates.length||dates.some(d=>!validDate(d)||![3,4,5,6].includes(day(d))))throw Error(`Unit ${unit}: 수·목·금·토의 유효한 날짜를 입력해 주세요.`);if(dates.length>24)throw Error('A4 한 장에 출력할 수 있도록 유닛당 수업일은 24개 이하로 등록해 주세요.');result[unit]=[...new Set(dates)].sort()}if(!Object.keys(result).length)throw Error('일정을 입력해 주세요.');return result}
$('saveCalendar').onclick=()=>{try{const parsed=parseCalendar($('calendarText').value);state.calendar={...state.calendar,...parsed};state.draft='';persist();datesUI();invalidate();$('calendarModal').close()}catch(e){$('calendarError').textContent=e.message}};
function compress(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height));c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('이미지를 읽을 수 없습니다. JPG 또는 PNG로 등록해 주세요.'))};img.src=url})}
function normalizeOCR(text){let year=(text.match(/20\d{2}/)||['2026'])[0];let lines=[],unit=state.unit;for(let line of text.split('\n')){const u=line.match(/(?:unit|유닛)\s*(\d+)/i);if(u)unit=+u[1];const dates=[];for(const m of line.matchAll(/(?:(20\d{2})\s*[.년/\-]\s*)?(\d{1,2})\s*[.월/\-]\s*(\d{1,2})\s*일?/g)){const d=`${m[1]||year}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;if(validDate(d))dates.push(d)}if(dates.length)lines.push(`${unit}: ${dates.join(/[~～–]/.test(line)?' ~ ':', ')}`)}const merged={};for(const l of lines){const [u,...rest]=l.split(':');(merged[u]??=[]).push(rest.join(':').trim())}return Object.entries(merged).map(([u,v])=>`${u}: ${v.join(', ')}`).join('\n')}
$('upload').onchange=async()=>{const file=$('upload').files[0];if(!file)return;try{state.source=await compress(file);persist();$('sourceImage').src=state.source;$('sourceImage').hidden=false;$('ocrStatus').textContent='일정 이미지를 읽는 중입니다…';if(!window.Tesseract)throw Error('문자 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인하거나 유닛별 일정을 직접 입력해 주세요.');const worker=await Tesseract.createWorker('kor+eng');let text;try{text=(await worker.recognize(state.source)).data.text}finally{await worker.terminate()}state.draft=normalizeOCR(text)||`${state.unit}: `;persist();$('calendarText').value=state.draft;$('calendarError').textContent='자동 인식 결과입니다. 연도·유닛·날짜를 원본과 대조한 뒤 확인 및 등록을 눌러 주세요.';$('calendarModal').showModal();$('ocrStatus').textContent='이미지 보관 완료 · 인식 결과를 확인하고 등록해 주세요.'}catch(e){$('ocrStatus').textContent=e.message}};
if(state.source){$('sourceImage').src=state.source;$('sourceImage').hidden=false}roster();datesUI();
