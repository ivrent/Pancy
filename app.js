/* Pancy learning prototype — local demo only. Real authentication and shared storage are intentionally deferred. */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = 'pancy_demo_v1';
const THEME_KEY = 'pancy_theme';
const seed = {
  version: 3,
  students: [],
  reviewAttempts: [],
  lessons: [
    {id:'w1',title:'Everyday English',word:'curious',meaning:'فضولي',type:'word',example:'I am curious about space.',exampleMeaning:'أنا فضولي بشأن الفضاء.'},
    {id:'w2',title:'Everyday English',word:'improve',meaning:'يطوّر / يتحسّن',type:'word',example:'I want to improve my English.',exampleMeaning:'أريد أن أطور لغتي الإنجليزية.'},
    {id:'w3',title:'Useful expressions',word:'by the way',meaning:'بالمناسبة',type:'expression',example:'By the way, how was your day?',exampleMeaning:'بالمناسبة، كيف كان يومك؟'},
    {id:'w4',title:'Useful expressions',word:'take your time',meaning:'خذ وقتك',type:'expression',example:'Take your time. There is no rush.',exampleMeaning:'خذ وقتك، لا داعي للاستعجال.'}
  ],
  results: [],
  reviews: {}
};
function loadData(){
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if(!saved || typeof saved !== 'object') return structuredClone(seed);
    const d = {...structuredClone(seed), ...saved};
    d.students = (d.students||[]).map((s,i)=>typeof s==='string'?{id:`PN-${String(101+i).padStart(3,'0')}`,name:s}:s);
    d.lessons = (d.lessons||[]).map((w,i)=>({...w,id:w.id||`legacy-word-${i}`,type:w.type||'word'}));
    d.results = d.results||[]; d.reviews=d.reviews||{}; d.reviewAttempts=d.reviewAttempts||[];
    return d;
  } catch { return structuredClone(seed); }
}
let data = loadData();
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{alert('مساحة التخزين في هذا المتصفح ممتلئة. صدّر نسخة احتياطية قبل متابعة الاستخدام.');return false}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function uid(prefix='id'){return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`}
let speechRequestId = 0;
function speakSentence(text,rate=1){
  // Dedicated sentence playback: set the selected voice before rate because
  // iOS Safari can reset utterance settings when the voice is assigned.
  if(!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)){alert('ميزة النطق غير متاحة في هذا المتصفح.');return}
  const phrase=String(text||'').trim(); if(!phrase)return;
  const synth=window.speechSynthesis;
  const requestId=++speechRequestId;
  const normalizedRate=Math.max(0.5,Math.min(1.5,Number(rate)||1));
  synth.cancel();
  const launch=()=>{
    if(requestId!==speechRequestId)return;
    const u=new SpeechSynthesisUtterance(phrase);
    u.lang='en-US';
    const voices=synth.getVoices();
    const voice=voices.find(v=>/^en-US/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));
    if(voice)u.voice=voice;
    u.pitch=1;
    u.rate=normalizedRate;
    synth.speak(u);
    // iOS Safari may leave the speech queue paused after cancel().
    if(synth.paused)synth.resume();
  };
  window.setTimeout(launch,180);
}

function speak(text,rate=1){
  if(!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)){alert('ميزة النطق غير متاحة في هذا المتصفح.');return}
  const phrase=String(text||'').trim(); if(!phrase)return;
  const synth=window.speechSynthesis;
  const requestId=++speechRequestId;
  // iOS Safari may ignore a new utterance immediately after cancel(); defer it briefly.
  synth.cancel();
  const normalizedRate=Math.max(0.5,Math.min(1.5,Number(rate)||1));
  const launch=()=>{
    if(requestId!==speechRequestId)return;
    const u=new SpeechSynthesisUtterance(phrase);
    u.lang='en-US';
    u.rate=normalizedRate;
    u.pitch=1;
    const voices=synth.getVoices();
    const voice=voices.find(v=>/^en-US/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));
    if(voice)u.voice=voice;
    synth.speak(u);
  };
  // Wait for Safari's speech queue to settle after cancellation.
  window.setTimeout(launch,120);
}

function initTheme(){const t=localStorage.getItem(THEME_KEY)||'sage';document.documentElement.dataset.theme=t;$('#themeToggle')?.addEventListener('click',()=>{const n=document.documentElement.dataset.theme==='sage'?'lavender':'sage';document.documentElement.dataset.theme=n;localStorage.setItem(THEME_KEY,n)})}
function showView(v){$$('.view').forEach(x=>x.classList.add('hidden'));$('#view-'+v)?.classList.remove('hidden');$$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.view===v));if(v==='results')renderResults();if(v==='myresults')renderStudentResults()}
function initTabs(){$$('.tab').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)))}
function initStudent(){if(!$('#wordList'))return;
  const name=localStorage.getItem('pancy_name')||'';
  if(name){$('#greeting').textContent=`أهلًا ${name}!`;$('#heroGreeting').textContent=`أهلًا ${name}!`;$('#studentName').value=name;registerStudentName(name)}
  $('#saveName').onclick=()=>{const n=$('#studentName').value.trim();if(!n)return;localStorage.setItem('pancy_name',n);registerStudentName(n);$('#greeting').textContent=`أهلًا ${n}!`;$('#heroGreeting').textContent=`أهلًا ${n}!`;renderStudentResults()};
  $('#wordSearch').addEventListener('input',renderWords);
  $('#wordCount').textContent=data.lessons.length;$('#doneCount').textContent=data.results.filter(r=>r.name===(name||'طالب/ة')).length;
  renderWords();initFlash();initQuiz();initLetters();initSpeechControls();renderStudentResults();
}
function renderWords(){const q=($('#wordSearch')?.value||'').trim().toLowerCase();const items=data.lessons.filter(x=>(`${x.word} ${x.meaning} ${x.title} ${x.example||''}`).toLowerCase().includes(q));$('#wordList').innerHTML=items.map(x=>`<article class="word-card"><small class="eyebrow">${esc(x.title)}</small><h3>${esc(x.word)}</h3><p class="meaning">${esc(x.meaning)}</p>${x.example?`<p class="example-line"><b>${esc(x.example)}</b><br>${esc(x.exampleMeaning||'')}</p>`:''}<div class="word-audio-controls"><button data-say-word="${esc(x.word)}">🔊 استمع للمفردة</button>${x.example?`<button data-say-sentence="${esc(x.id)}">🗣️ استمع للجملة</button>`:''}</div></article>`).join('')||'<p>لا توجد مفردات مطابقة حتى الآن.</p>';
  $$('[data-say-word]').forEach(b=>b.onclick=()=>speak(b.dataset.sayWord,selectedWordRate()));$$('[data-say-sentence]').forEach(b=>b.onclick=()=>{const item=data.lessons.find(x=>x.id===b.dataset.saySentence);if(item?.example)speakSentence(item.example,selectedWordRate())});}
function selectedWordRate(){return Number($('#wordSpeechRate')?.value||1)}
function selectedRate(){return Number($('#speechRate')?.value||.9)}
function initSpeechControls(){['#speechRate','#wordSpeechRate'].forEach(sel=>{const el=$(sel);if(!el)return;const update=()=>{const label=$(sel==='#speechRate'?'#speechRateLabel':'#wordSpeechRateLabel');if(label)label.textContent=el.selectedOptions[0]?.textContent||''};el.addEventListener('change',update);update()})}
let cardIndex=0,cardShown=false;
function dueCards(){const now=Date.now();return data.lessons.filter(w=>!data.reviews[w.id]||!data.reviews[w.id].dueAt||data.reviews[w.id].dueAt<=now)}
function initFlash(){
  if(!$('#flashWord'))return;
  // Keep a usable session deck even when every card has a future review date,
  // so learners can revisit cards manually after finishing the due queue.
  let queue=dueCards();
  if(!queue.length) queue=data.lessons.slice();
  cardIndex=0; cardShown=false;
  function paint(){
    if(!queue.length){
      $('#flashWord').textContent='لا توجد مفردات بعد';
      $('#flashMeaning').textContent='ستظهر البطاقات هنا عندما تضيف المعلمة مفردات.';
      $('#flashMeaning').classList.remove('hidden');
      $('#flashExample').classList.add('hidden');
      $('#cardCounter').textContent='لا توجد بطاقات';
      $('#prevCard').disabled=true; $('#nextCard').disabled=true;
      return;
    }
    const x=queue[cardIndex];
    $('#flashWord').textContent=x.word;
    $('#flashMeaning').textContent=x.meaning;
    $('#flashExample').textContent=x.example||'';
    $('#flashMeaning').classList.toggle('hidden',!cardShown);
    $('#flashExample').classList.toggle('hidden',!cardShown||!x.example);
    $('#flipCard').textContent=cardShown?'إخفاء المعنى':'إظهار المعنى';
    $('#cardCounter').textContent=`بطاقة ${cardIndex+1} من ${queue.length}`;
    $('#prevCard').disabled=false; $('#nextCard').disabled=false;
  }
  const flip=()=>{if(!queue.length)return;cardShown=!cardShown;paint()};
  $('#flipCard').onclick=flip;
  $('#flashcard').onclick=e=>{if(e.target.tagName!=='BUTTON')flip()};
  $('#nextCard').onclick=()=>{if(!queue.length)return;cardIndex=(cardIndex+1)%queue.length;cardShown=false;paint()};
  $('#prevCard').onclick=()=>{if(!queue.length)return;cardIndex=(cardIndex-1+queue.length)%queue.length;cardShown=false;paint()};
  $$('[data-level]').forEach(b=>b.onclick=()=>{
    if(!queue.length)return;
    const x=queue[cardIndex];
    const intervals={again:0,hard:1,good:3,easy:7};
    const studentName=localStorage.getItem('pancy_name')||'طالب/ة';
    const attempt={id:uid('review'),name:studentName,wordId:x.id,word:x.word,level:b.dataset.level,date:new Date().toLocaleDateString('ar-SA'),createdAt:Date.now()};
    data.reviewAttempts=data.reviewAttempts||[];data.reviewAttempts.push(attempt);
    const prior=data.reviews[x.id]||{};
    data.reviews[x.id]={...prior,level:b.dataset.level,seenAt:Date.now(),dueAt:Date.now()+intervals[b.dataset.level]*86400000,attempts:(prior.attempts||0)+1,lastName:studentName};
    save();
    const labels={again:'سنراجعها مرة أخرى قريبًا',hard:'سنراجعها غدًا',good:'موعد مراجعتها بعد 3 أيام',easy:'موعد مراجعتها بعد أسبوع'};
    $('#reviewFeedback').textContent=labels[b.dataset.level]+' · يمكنك استخدام «السابق» للعودة وتغيير التقييم، وستُحفظ كل محاولة.';
    cardIndex=(cardIndex+1)%queue.length;cardShown=false;paint();
  });
  paint();
}
const defaultQuestions=[{type:'meaning',q:'ما معنى curious؟',answer:'فضولي',choices:['فضولي','متعب','سريع','هادئ']},{type:'meaning',q:'اختر معنى improve',answer:'يطوّر / يتحسّن',choices:['ينسى','يطوّر / يتحسّن','يصل','يشرح']},{type:'meaning',q:'ما معنى by the way؟',answer:'بالمناسبة',choices:['على الفور','على أي حال','بالمناسبة','كل يوم']}];
let quizQuestions=[],qi=0,score=0,answered=false;
function buildQuestions(mode){const words=data.lessons;if(!words.length)return[];if(mode==='spelling')return words.map(w=>({type:'spelling',word:w.word,answer:w.word,prompt:`أكمل حروف العلة: ${w.word.replace(/[aeiou]/gi,'_')}`}));if(mode==='fill')return words.filter(w=>w.example).map(w=>({type:'fill',word:w.word,answer:w.word,prompt:w.example.replace(new RegExp(w.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'_____')}));return words.map((w,i)=>{const distractors=words.filter(x=>x.id!==w.id).map(x=>x.meaning);const choices=[w.meaning,...distractors].slice(0,4);while(choices.length<4)choices.push(['ممتاز','سريع','هادئ','مفيد'][choices.length]);return{type:'meaning',word:w.word,prompt:`ما معنى ${w.word}؟`,answer:w.meaning,choices:choices.sort(()=>Math.random()-.5)}})}
function initQuiz(){if(!$('#questionText'))return;const modeEl=$('#quizMode');function start(){quizQuestions=buildQuestions(modeEl?.value||'meaning');qi=0;score=0;if(!quizQuestions.length){$('#quizProgress').textContent='لا توجد أسئلة لهذا النوع بعد';$('#questionText').textContent='أضيفي أمثلة إلى المفردات من لوحة المعلمة لإنشاء هذا التدريب.';$('#answers').innerHTML='';$('#quizFeedback').textContent='';$('#nextQuestion').classList.add('hidden');return}paint()}
  function paint(){if(qi>=quizQuestions.length)return;answered=false;const q=quizQuestions[qi];$('#quizProgress').textContent=`سؤال ${qi+1} من ${quizQuestions.length}`;$('#questionText').textContent=q.prompt||q.q;$('#quizFeedback').textContent='';$('#nextQuestion').classList.add('hidden');
    if(q.type==='meaning'){const choices=q.choices||q.a;$('#answers').innerHTML=choices.map((a,i)=>`<button data-answer="${i}">${esc(a)}</button>`).join('');$$('[data-answer]').forEach(b=>b.onclick=()=>answer(b.textContent===q.answer))}
    else{$('#answers').innerHTML=`<input id="typedAnswer" class="quiz-input" autocomplete="off" placeholder="اكتب الإجابة هنا"><button id="checkTyped" class="primary">تحقق من الإجابة</button>`;$('#checkTyped').onclick=()=>answer($('#typedAnswer').value.trim().toLowerCase()===q.answer.toLowerCase())}
  }
  function answer(ok){if(answered)return;answered=true;if(ok)score++;$('#quizFeedback').textContent=ok?'إجابة صحيحة! ✿':'ليست صحيحة هذه المرة. راجع المفردة وحاول مجددًا.';$$('#answers button, #answers input').forEach(x=>x.disabled=true);$('#nextQuestion').classList.remove('hidden');$('#nextQuestion').textContent=qi===quizQuestions.length-1?'إنهاء الاختبار':'السؤال التالي'}
  $('#nextQuestion').onclick=()=>{if(qi<quizQuestions.length-1){qi++;paint()}else{const name=localStorage.getItem('pancy_name')||'طالب/ة';data.results.push({id:uid('result'),name,score,total:quizQuestions.length,approved:false,teacherNote:'',date:new Date().toLocaleDateString('ar-SA'),createdAt:Date.now()});save();$('#questionText').textContent='انتهت المحاولة!';$('#answers').innerHTML='';$('#quizFeedback').textContent='تم إرسال المحاولة للمراجعة. لن تظهر الدرجة هنا حتى تعتمدها المعلمة.';$('#quizProgress').textContent='اكتملت المحاولة';$('#nextQuestion').classList.add('hidden');$('#doneCount').textContent=data.results.filter(r=>r.name===name).length;}}
  modeEl?.addEventListener('change',start);start();}
function initLetters(){if(!$('#letterGrid'))return;
  const names={A:'the letter A',B:'bee',C:'see',D:'dee',E:'ee',F:'eff',G:'the letter G',H:'aitch',I:'eye',J:'jay',K:'kay',L:'ell',M:'em',N:'en',O:'oh',P:'pee',Q:'cue',R:'ar',S:'ess',T:'tee',U:'you',V:'vee',W:'double you',X:'ex',Y:'why',Z:'zee'};
  const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');$('#letterGrid').innerHTML=letters.map(l=>`<button data-letter="${l}" aria-label="استمع إلى اسم الحرف ${l}">${l}</button>`).join('');
  $$('[data-letter]').forEach(b=>b.onclick=()=>speak(names[b.dataset.letter]||b.dataset.letter.toLowerCase(),selectedRate()));
  const sounds={chair:'chuh, as in chair',ship:'shh, as in ship',think:'th, as in think',phone:'f, as in phone',moon:'oo, as in moon'};
  $$('[data-combo]').forEach(b=>b.onclick=()=>speak(sounds[b.dataset.combo]||b.dataset.combo,selectedRate()));
}
function initTeacher(){if(!$('#studentsList'))return;
  $('#lessonForm').onsubmit=e=>{e.preventDefault();const title=$('#lessonTitle').value.trim(),word=$('#lessonWord').value.trim(),meaning=$('#lessonMeaning').value.trim();if(!title||!word||!meaning)return;data.lessons.push({id:uid('word'),title,word,meaning,type:$('#lessonType')?.value||'word',example:$('#lessonExample')?.value.trim()||'',exampleMeaning:$('#lessonExampleMeaning')?.value.trim()||''});save();e.target.reset();renderTeacher()};
  $('#exportBackup')?.addEventListener('click',exportBackup);$('#importBackup')?.addEventListener('change',importBackup);renderTeacher();}
function nextStudentId(){let max=100;data.students.forEach(s=>{const m=String(s.id||'').match(/PN-(\d+)/);if(m)max=Math.max(max,Number(m[1]))});return`PN-${String(max+1).padStart(3,'0')}`}
function renderTeacher(){$('#teacherStudents').textContent=data.students.length;$('#teacherLessons').textContent=data.lessons.length;$('#teacherResults').textContent=data.results.length;
  $('#studentsList').innerHTML=data.students.map((s,i)=>`<div class="simple-item"><span><b>${esc(s.name)}</b><small class="small-note"> · ${esc(s.id||'تسجيل تجريبي')} · ${esc(new Date(s.createdAt||Date.now()).toLocaleDateString('ar-SA'))}</small></span></div>`).join('')||'<p class="muted">لم يسجل طلاب بعد من واجهة الطالب على هذا المتصفح.</p>';
  const reviewLog=data.reviewAttempts||[];
  $('#lessonsList').innerHTML=data.lessons.map((x,i)=>`<article class="word-card"><small class="eyebrow">${esc(x.title)}</small><h3>${esc(x.word)}</h3><p>${esc(x.meaning)}</p>${x.example?`<p class="example-line">${esc(x.example)}</p>`:''}<button data-dellesson="${i}">حذف المفردة</button></article>`).join('')||'<p class="muted">أضيفي أول مفردة للبدء.</p>';
  $$('[data-dellesson]').forEach(b=>b.onclick=()=>{if(!confirm('هل تريدين حذف هذه المفردة؟'))return;const removed=data.lessons.splice(+b.dataset.dellesson,1)[0];delete data.reviews[removed.id];save();renderTeacher()});renderResults();}
function compressImage(file,done){const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const max=720,scale=Math.min(1,max/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);done(canvas.toDataURL('image/jpeg',0.72))};img.onerror=()=>alert('تعذر فتح الصورة. جربي صورة أخرى.');img.src=reader.result};reader.onerror=()=>alert('تعذر قراءة الصورة.');reader.readAsDataURL(file)}
function renderResults(){if(!$('#resultsList'))return;const rh=$('#reviewHistory');if(rh){const logs=data.reviewAttempts||[];rh.innerHTML=logs.slice().reverse().map(a=>`<div class=\"simple-item\"><span><b>${esc(a.name)}</b><small class=\"small-note\"> · ${esc(a.word)} · ${esc(({again:'صعب جدًا',hard:'صعب',good:'جيد',easy:'سهل'})[a.level]||a.level)} · ${esc(a.date)}</small></span></div>`).join('')||'<p class=\"muted\">لا توجد محاولات مراجعة بعد.</p>';}$('#resultsList').innerHTML=data.results.map((r,i)=>`<article class="result-item"><div class="result-main"><b>${esc(r.name)}</b><div class="small-note">${esc(r.date)} · ${r.score}/${r.total} · المحاولة ${data.results.filter(x=>x.name===r.name).filter(x=>x.createdAt<=r.createdAt).length}</div><span class="result-status">${r.approved?'معتمدة ✓':'بانتظار المراجعة'}</span></div><label class="note-label">ملاحظة المعلمة<textarea data-note="${i}" rows="2" placeholder="ملاحظة اختيارية للطالب/ة">${esc(r.teacherNote||'')}</textarea></label><label class="note-label">صورة/رياكشن المعلمة<input type="file" accept="image/*" data-reaction="${i}"></label>${r.teacherImage?`<img src="${r.teacherImage}" alt="رياكشن المعلمة" style="max-width:130px;border-radius:14px">`:''}<button class="primary" data-approve="${i}" ${r.approved?'disabled':''}>${r.approved?'تم الاعتماد':'اعتماد النتيجة'}</button></article>`).join('')||'<p class="muted">لا توجد محاولات حتى الآن.</p>';
  $$('[data-note]').forEach(t=>t.oninput=()=>{data.results[+t.dataset.note].teacherNote=t.value;save()});
  $$('[data-reaction]').forEach(inp=>inp.onchange=()=>{const file=inp.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){alert('اختاري ملف صورة.');return}compressImage(file, dataUrl=>{data.results[+inp.dataset.reaction].teacherImage=dataUrl;save();renderResults()})});
  $$('[data-approve]').forEach(b=>b.onclick=()=>{const r=data.results[+b.dataset.approve];const note=$(`[data-note="${b.dataset.approve}"]`);if(note)r.teacherNote=note.value;r.approved=true;save();renderResults();$('#teacherResults').textContent=data.results.length});}
function registerStudentName(name){let s=data.students.find(x=>x.name.toLowerCase()===name.toLowerCase());if(!s){s={id:nextStudentId(),name,createdAt:Date.now()};data.students.push(s)}else{s.lastSeenAt=Date.now()}save()}
function renderStudentResults(){const el=$('#studentResults');if(!el)return;const name=localStorage.getItem('pancy_name')||'';const rows=data.results.filter(r=>r.name===name&&r.approved);el.innerHTML=rows.map(r=>`<article class="result-item"><b>${esc(r.date)} · ${r.score}/${r.total}</b><p>${esc(r.teacherNote||'لا توجد ملاحظة من المعلمة.')}</p>${r.teacherImage?`<img src="${r.teacherImage}" alt="رياكشن المعلمة" style="max-width:180px;border-radius:14px">`:''}</article>`).join('')||'<p class="muted">ستظهر نتائجك هنا بعد اعتمادها من المعلمة.</p>'}
function exportBackup(){const payload={...data,exportedAt:new Date().toISOString(),product:'Pancy demo backup'};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`Pancy-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url)}
function importBackup(e){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const incoming=JSON.parse(reader.result);if(!incoming||!Array.isArray(incoming.students)||!Array.isArray(incoming.lessons)||!Array.isArray(incoming.results))throw new Error('invalid');if(!confirm('سيتم استبدال بيانات Pancy التجريبية الحالية بمحتوى النسخة الاحتياطية. هل تريدين المتابعة؟'))return;data={...structuredClone(seed),...incoming,reviews:incoming.reviews||{},reviewAttempts:incoming.reviewAttempts||[]};save();renderTeacher();alert('تم استيراد النسخة الاحتياطية في هذا المتصفح.')}catch{alert('تعذر قراءة النسخة الاحتياطية. اختاري ملف Pancy JSON صحيحًا.')}finally{e.target.value=''}};reader.readAsText(file)}
window.addEventListener('storage',e=>{if(e.key===KEY){data=loadData();if($('#studentsList'))renderTeacher();if($('#studentResults')){renderStudentResults();$('#doneCount').textContent=data.results.filter(r=>r.name===(localStorage.getItem('pancy_name')||'')).length}}});
window.addEventListener('focus',()=>{data=loadData();if($('#studentResults'))renderStudentResults();if($('#studentsList'))renderTeacher()});
initTheme();initTabs();initStudent();initTeacher();
