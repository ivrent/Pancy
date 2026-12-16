/* Pancy learning prototype — local demo only. Real authentication and shared storage are intentionally deferred. */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = 'pancy_demo_v1';
const THEME_KEY = 'pancy_theme';
const seed = {
  version: 2,
  students: [],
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
    d.results = d.results||[]; d.reviews=d.reviews||{};
    return d;
  } catch { return structuredClone(seed); }
}
let data = loadData();
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{alert('مساحة التخزين في هذا المتصفح ممتلئة. صدّر نسخة احتياطية قبل متابعة الاستخدام.');return false}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function uid(prefix='id'){return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`}
function speak(text,rate=.9){if(!('speechSynthesis'in window)){alert('ميزة النطق غير متاحة في هذا المتصفح.');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;speechSynthesis.speak(u)}
function initTheme(){const t=localStorage.getItem(THEME_KEY)||'sage';document.documentElement.dataset.theme=t;$('#themeToggle')?.addEventListener('click',()=>{const n=document.documentElement.dataset.theme==='sage'?'lavender':'sage';document.documentElement.dataset.theme=n;localStorage.setItem(THEME_KEY,n)})}
function showView(v){$$('.view').forEach(x=>x.classList.add('hidden'));$('#view-'+v)?.classList.remove('hidden');$$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.view===v));if(v==='results')renderResults()}
function initTabs(){$$('.tab').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.go)))}
function initStudent(){if(!$('#wordList'))return;
  const name=localStorage.getItem('pancy_name')||'';
  if(name){$('#greeting').textContent=`أهلًا ${name}!`;$('#heroGreeting').textContent=`أهلًا ${name}!`;$('#studentName').value=name}
  $('#saveName').onclick=()=>{const n=$('#studentName').value.trim();if(!n)return;localStorage.setItem('pancy_name',n);$('#greeting').textContent=`أهلًا ${n}!`;$('#heroGreeting').textContent=`أهلًا ${n}!`};
  $('#wordSearch').addEventListener('input',renderWords);
  $('#wordCount').textContent=data.lessons.length;$('#doneCount').textContent=data.results.filter(r=>r.name===(name||'طالب/ة')).length;
  renderWords();initFlash();initQuiz();initLetters();initSpeechControls();
}
function renderWords(){const q=($('#wordSearch')?.value||'').trim().toLowerCase();const items=data.lessons.filter(x=>(`${x.word} ${x.meaning} ${x.title} ${x.example||''}`).toLowerCase().includes(q));$('#wordList').innerHTML=items.map(x=>`<article class="word-card"><small class="eyebrow">${esc(x.title)}</small><h3>${esc(x.word)}</h3><p class="meaning">${esc(x.meaning)}</p>${x.example?`<p class="example-line"><b>${esc(x.example)}</b><br>${esc(x.exampleMeaning||'')}</p>`:''}<button data-say="${esc(x.word)}">🔊 استمع للنطق</button></article>`).join('')||'<p>لا توجد مفردات مطابقة حتى الآن.</p>';
  $$('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say,selectedRate()));}
function selectedRate(){return Number($('#speechRate')?.value||.9)}
function initSpeechControls(){$('#speechRate')?.addEventListener('change',()=>{const t=$('#speechRateLabel');if(t)t.textContent=$('#speechRate').selectedOptions[0].textContent})}
let cardIndex=0,cardShown=false;
function dueCards(){const now=Date.now();return data.lessons.filter(w=>!data.reviews[w.id]||!data.reviews[w.id].dueAt||data.reviews[w.id].dueAt<=now)}
function initFlash(){if(!$('#flashWord'))return;let queue=dueCards();function paint(){if(!queue.length){$('#flashWord').textContent='أحسنت!';$('#flashMeaning').textContent='راجعت جميع البطاقات المتاحة حاليًا.';$('#flashMeaning').classList.remove('hidden');$('#cardCounter').textContent='اكتملت المراجعة';return}const x=queue[cardIndex%queue.length];$('#flashWord').textContent=x.word;$('#flashMeaning').textContent=x.meaning;$('#flashExample').textContent=x.example||'';$('#flashMeaning').classList.toggle('hidden',!cardShown);$('#flashExample').classList.toggle('hidden',!cardShown);$('#flipCard').textContent=cardShown?'إخفاء المعنى':'إظهار المعنى';$('#cardCounter').textContent=`بطاقة ${cardIndex+1} من ${queue.length}`}
  const flip=()=>{if(!queue.length)return;cardShown=!cardShown;paint()};$('#flipCard').onclick=flip;$('#flashcard').onclick=e=>{if(e.target.tagName!=='BUTTON')flip()};
  $('#nextCard').onclick=()=>{if(!queue.length)return;cardIndex=(cardIndex+1)%queue.length;cardShown=false;paint()};$('#prevCard').onclick=()=>{if(!queue.length)return;cardIndex=(cardIndex+queue.length-1)%queue.length;cardShown=false;paint()};
  $$('[data-level]').forEach(b=>b.onclick=()=>{if(!queue.length)return;const x=queue[cardIndex%queue.length];const intervals={again:0,hard:1,good:3,easy:7};data.reviews[x.id]={level:b.dataset.level,seenAt:Date.now(),dueAt:Date.now()+intervals[b.dataset.level]*86400000};save();const labels={again:'سنراجعها مرة أخرى قريبًا',hard:'سنراجعها غدًا',good:'موعد مراجعتها بعد 3 أيام',easy:'موعد مراجعتها بعد أسبوع'};$('#reviewFeedback').textContent=labels[b.dataset.level];queue=dueCards();cardIndex=0;cardShown=false;paint()});paint();}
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
function initLetters(){if(!$('#letterGrid'))return;const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');$('#letterGrid').innerHTML=letters.map(l=>`<button data-letter="${l}" aria-label="استمع إلى اسم الحرف ${l}">${l}</button>`).join('');$$('[data-letter]').forEach(b=>b.onclick=()=>speak(b.dataset.letter,.78));$$('[data-combo]').forEach(b=>b.onclick=()=>speak(b.dataset.combo,.78));}
function initTeacher(){if(!$('#studentForm'))return;
  $('#studentForm').onsubmit=e=>{e.preventDefault();const n=$('#newStudent').value.trim();if(!n)return;const id=nextStudentId();data.students.push({id,name:n,createdAt:Date.now()});save();$('#newStudent').value='';renderTeacher()};
  $('#lessonForm').onsubmit=e=>{e.preventDefault();const title=$('#lessonTitle').value.trim(),word=$('#lessonWord').value.trim(),meaning=$('#lessonMeaning').value.trim();if(!title||!word||!meaning)return;data.lessons.push({id:uid('word'),title,word,meaning,type:$('#lessonType')?.value||'word',example:$('#lessonExample')?.value.trim()||'',exampleMeaning:$('#lessonExampleMeaning')?.value.trim()||''});save();e.target.reset();renderTeacher()};
  $('#exportBackup')?.addEventListener('click',exportBackup);$('#importBackup')?.addEventListener('change',importBackup);renderTeacher();}
function nextStudentId(){let max=100;data.students.forEach(s=>{const m=String(s.id||'').match(/PN-(\d+)/);if(m)max=Math.max(max,Number(m[1]))});return`PN-${String(max+1).padStart(3,'0')}`}
function renderTeacher(){$('#teacherStudents').textContent=data.students.length;$('#teacherLessons').textContent=data.lessons.length;$('#teacherResults').textContent=data.results.length;
  $('#studentsList').innerHTML=data.students.map((s,i)=>`<div class="simple-item"><span><b>${esc(s.name)}</b><small class="small-note"> · ${esc(s.id)}</small></span><button class="secondary" data-delstudent="${i}">حذف</button></div>`).join('')||'<p class="muted">لم تتم إضافة طلاب بعد.</p>';
  $$('[data-delstudent]').forEach(b=>b.onclick=()=>{const s=data.students[+b.dataset.delstudent];if(!confirm(`حذف ${s.name} من القائمة التجريبية؟ لن تُحذف محاولاته السابقة.`))return;data.students.splice(+b.dataset.delstudent,1);save();renderTeacher()});
  $('#lessonsList').innerHTML=data.lessons.map((x,i)=>`<article class="word-card"><small class="eyebrow">${esc(x.title)}</small><h3>${esc(x.word)}</h3><p>${esc(x.meaning)}</p>${x.example?`<p class="example-line">${esc(x.example)}</p>`:''}<button data-dellesson="${i}">حذف المفردة</button></article>`).join('')||'<p class="muted">أضيفي أول مفردة للبدء.</p>';
  $$('[data-dellesson]').forEach(b=>b.onclick=()=>{if(!confirm('هل تريدين حذف هذه المفردة؟'))return;const removed=data.lessons.splice(+b.dataset.dellesson,1)[0];delete data.reviews[removed.id];save();renderTeacher()});renderResults();}
function renderResults(){if(!$('#resultsList'))return;$('#resultsList').innerHTML=data.results.map((r,i)=>`<article class="result-item"><div class="result-main"><b>${esc(r.name)}</b><div class="small-note">${esc(r.date)} · ${r.score}/${r.total}</div><span class="result-status">${r.approved?'معتمدة ✓':'بانتظار المراجعة'}</span></div><label class="note-label">ملاحظة المعلمة<textarea data-note="${i}" rows="2" placeholder="ملاحظة اختيارية للطالب/ة">${esc(r.teacherNote||'')}</textarea></label><button class="primary" data-approve="${i}" ${r.approved?'disabled':''}>${r.approved?'تم الاعتماد':'اعتماد النتيجة'}</button></article>`).join('')||'<p class="muted">لا توجد محاولات حتى الآن.</p>';
  $$('[data-note]').forEach(t=>t.onchange=()=>{data.results[+t.dataset.note].teacherNote=t.value;save()});$$('[data-approve]').forEach(b=>b.onclick=()=>{const r=data.results[+b.dataset.approve];r.approved=true;save();renderResults();$('#teacherResults').textContent=data.results.length});}
function exportBackup(){const payload={...data,exportedAt:new Date().toISOString(),product:'Pancy demo backup'};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`Pancy-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url)}
function importBackup(e){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const incoming=JSON.parse(reader.result);if(!incoming||!Array.isArray(incoming.students)||!Array.isArray(incoming.lessons)||!Array.isArray(incoming.results))throw new Error('invalid');if(!confirm('سيتم استبدال بيانات Pancy التجريبية الحالية بمحتوى النسخة الاحتياطية. هل تريدين المتابعة؟'))return;data={...structuredClone(seed),...incoming,reviews:incoming.reviews||{}};save();renderTeacher();alert('تم استيراد النسخة الاحتياطية في هذا المتصفح.')}catch{alert('تعذر قراءة النسخة الاحتياطية. اختاري ملف Pancy JSON صحيحًا.')}finally{e.target.value=''}};reader.readAsText(file)}
initTheme();initTabs();initStudent();initTeacher();
