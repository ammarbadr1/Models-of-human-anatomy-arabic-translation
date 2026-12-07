import * as THREE from 'three';
import {OrbitControls} from './lib/jsm/controls/OrbitControls.js';
import {GLTFLoader} from './lib/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from './lib/jsm/loaders/DRACOLoader.js';
import {UNITS,LAYERS} from './data.js';
import {arName,clean,side} from './ar.js';
{
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FILE_AR={skeleton:"الهيكل العظمي",joints:"المفاصل",muscles:"العضلات",heart:"القلب",vessels:"الأوعية الدموية",lymph:"الجهاز اللمفاوي",respiratory:"الجهاز التنفسي",digestive:"الجهاز الهضمي",urinary:"الجهاز البولي",brain:"الدماغ",nerves:"الجهاز العصبي",senses:"الحواس",endocrine:"الغدد الصماء"};
const HIDE_DEFAULT=new Set(["meninges"]);
// ---------- curriculum UI ----------
const tabs=$('#tabs'), list=$('#lessons');
tabs.innerHTML=UNITS.map((u,i)=>`<a href="#unit-${i+1}" data-u="${i}"><b>${i+1}</b> ${esc(u.t)}</a>`).join('');
let cur={u:0,l:0};
function renderUnit(ui){
  const u=UNITS[ui];
  tabs.querySelectorAll('a').forEach((a,i)=>a.classList.toggle('on',i===ui));
  list.innerHTML=`<header class="uhead"><span>الوحدة ${ui+1}</span><h2>${esc(u.t)}</h2><p>السؤال المحوري: ${esc(u.q)}</p></header>`+
   u.lessons.map((l,i)=>`<article class="card" data-l="${i}"><div class="num">${ui+1}.${i+1}</div><div><h3>${esc(l.t)}</h3>
   <p><em>الهدف:</em> ${esc(l.o)}</p><p><em>النشاط على الموديل:</em> ${esc(l.a)}</p><p class="ask"><em>سؤال للتفكير:</em> ${esc(l.k)}</p>
   <button class="open" data-l="${i}">اعرض على الموديل: ${esc(l.m.filter(x=>x[1]==='show').map(x=>FILE_AR[x[0]]).join(' + '))}</button></div></article>`).join('');
}
list.addEventListener('click',e=>{const b=e.target.closest('.card');if(b) openLesson(cur.u,+b.dataset.l)});
function fromHash(){const m=location.hash.match(/^#unit-(\d)$/);const u=m?Math.min(UNITS.length,Math.max(1,+m[1]))-1:0;if(u!==cur.u||!list.children.length){cur.u=u;renderUnit(u);openLesson(u,0)}}
window.addEventListener('hashchange',fromHash);
// ---------- viewer ----------
const box=$('#viewer'), cv=$('#cv');
let renderer; try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){renderUnit(0);const st=document.querySelector('#status');st.textContent='هذا الجهاز أو المتصفح لا يدعم العرض ثلاثي الأبعاد (WebGL). جرّب متصفح Chrome أو Edge حديثًا.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.localClippingEnabled=false;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(35,1,0.01,100);
scene.add(new THREE.HemisphereLight(0xffffff,0x6b5b4b,1.6)); const key=new THREE.DirectionalLight(0xffffff,1.8); key.position.set(0.5,1,1.5); camera.add(key); scene.add(camera);
const controls=new OrbitControls(camera,cv); controls.enableDamping=true;
const draco=new DRACOLoader().setDecoderPath('./lib/draco/').setDecoderConfig({type:'js'});
const loader=new GLTFLoader().setDRACOLoader(draco);
const cache={}, ghostMat=new THREE.MeshStandardMaterial({color:0xbfb6a6,transparent:true,opacity:.13,depthWrite:false});
const hiMat=new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0x664400}), okMat=new THREE.MeshStandardMaterial({color:0x2fbf71,emissive:0x0a3a1f}), badMat=new THREE.MeshStandardMaterial({color:0xe5484d,emissive:0x400a0a});
const plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
function resize(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(box);
(function loop(){requestAnimationFrame(loop);controls.update();renderer.render(scene,camera)})();
const status=$('#status');
function prog(f,got,total){status.textContent=`جارٍ تحميل ${FILE_AR[f]}… ${(got/1048576).toFixed(1)} م.ب`+(total?` من ${(total/1048576).toFixed(1)}`:'')}
function load(f){
  if(cache[f]) return cache[f];
  return cache[f]=(async()=>{
    const r=await fetch(`./models/${f}.json`); if(!r.ok) throw new Error(r.status);
    const total=+r.headers.get('Content-Length')||0, rd=r.body.getReader(), parts=[]; let got=0;
    for(;;){const {done,value}=await rd.read(); if(done)break; parts.push(value); got+=value.length; prog(f,got,total)}
    const j=JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
    const bin=Uint8Array.from(atob(j.data),c=>c.charCodeAt(0));
    status.textContent=`جارٍ تجهيز ${FILE_AR[f]}…`;
    const g=await new Promise((res,rej)=>loader.parse(bin.buffer,'./',res,rej));
    const meshes=[], J=g.parser.json; g.scene.traverse(o=>{if(o.isMesh){let as=g.parser.associations.get(o);if(!as||as.nodes===undefined)as=g.parser.associations.get(o.parent);if(as&&as.nodes!==undefined&&J.nodes[as.nodes])o.name=J.nodes[as.nodes].name;o.userData.layer=o.userData.layer||o.parent?.userData?.layer;o.userData.base=o.material;o.userData.file=f;
      if(o.userData.layer==='pleura'||/^(Cornea|Vitreous body|Anterior chamber)/.test(o.name)){o.material=o.userData.base=o.material.clone();o.material.transparent=true;o.material.opacity=.25;o.material.depthWrite=false}
      o.material.side=THREE.DoubleSide; meshes.push(o)}});
    return {root:g.scene,meshes};
  })().catch(e=>{delete cache[f];throw e});
}
let shown=[], layerState={}, ghostFiles=new Set(), focus=new Set(), selected=null, quiz=null, score={ok:0,n:0};
async function openLesson(ui,li){
  cur={u:ui,l:li}; const L=UNITS[ui].lessons[li];
  list.querySelectorAll('.card').forEach((c,i)=>c.classList.toggle('on',i===li));
  $('#vtitle').textContent=`${ui+1}.${li+1} ${L.t}`; status.hidden=false; endQuiz(); pick(null);
  let parts;
  try{ parts=await Promise.all(L.m.map(([f])=>load(f))); }catch(e){status.textContent='تعذر تحميل الموديل. أعد تحميل الصفحة.';return}
  if(cur.u!==ui||cur.l!==li) return;
  shown.forEach(p=>scene.remove(p.root)); shown=parts; ghostFiles=new Set(L.m.filter(x=>x[1]==='ghost').map(x=>x[0]));
  focus=new Set(L.focus||[]); layerState={};
  parts.forEach((p,i)=>{scene.add(p.root);const f=L.m[i][0];
    const hasFocus=p.meshes.some(m=>focus.has(m.userData.layer));
    for(const m of p.meshes){const ly=m.userData.layer;
      if(!(ly in layerState)) layerState[ly]={on:!HIDE_DEFAULT.has(ly),ghost:ghostFiles.has(f)||(hasFocus&&!focus.has(ly)),file:f}}});
  apply(); buildChips(); frame(); setCut(L.cut||'none'); status.hidden=true;
}
function apply(){
  for(const p of shown) for(const m of p.meshes){const s=layerState[m.userData.layer];m.visible=s.on;
    m.material=m===selected?hiMat:(s.ghost?ghostMat:m.userData.base); m.renderOrder=s.ghost?2:0;
    if(quiz&&quiz.flash&&quiz.flash.m===m) m.material=quiz.flash.mat;}
}
function buildChips(){
  const byFile={}; for(const[ly,s] of Object.entries(layerState)){(byFile[s.file]??=[]).push(ly)}
  $('#chips').innerHTML=Object.entries(byFile).map(([f,lys])=>ghostFiles.has(f)
    ?`<button class="chip ${layerState[lys[0]].on?'on':''}" data-f="${f}"><i style="background:#cfc6b6"></i>${FILE_AR[f]} (شفاف)</button>`
    :lys.map(ly=>{const m=shown.flatMap(p=>p.meshes).find(m=>m.userData.layer===ly);const c='#'+m.userData.base.color.getHexString(THREE.SRGBColorSpace);
      return `<button class="chip ${layerState[ly].on?'on':''} ${layerState[ly].ghost?'gh':''}" data-ly="${ly}"><i style="background:${c}"></i>${esc(LAYERS[ly]||ly)}</button>`}).join('')).join('');
}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;
  if(b.dataset.f){const on=!b.classList.contains('on');for(const s of Object.values(layerState)) if(s.file===b.dataset.f) s.on=on}
  else{const s=layerState[b.dataset.ly]; if(s.ghost&&s.on){s.ghost=false}else s.on=!s.on}
  apply(); buildChips()});
function visibleBox(useFocus){const b=new THREE.Box3();for(const p of shown){p.root.updateMatrixWorld(true);for(const m of p.meshes){const s=layerState[m.userData.layer];
  if(!s.on||(useFocus?!focus.has(m.userData.layer):s.ghost)) continue; b.expandByObject(m)}} return b}
function frame(){let b=visibleBox(focus.size>0); if(b.isEmpty()) b=visibleBox(false); if(b.isEmpty())return;
  const c=b.getCenter(new THREE.Vector3()), r=b.getSize(new THREE.Vector3()).length()/2;
  const d=r/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*0.95; controls.target.copy(c); camera.position.set(c.x,c.y+r*0.05,c.z+d);
  camera.near=d/100; camera.far=d*10; camera.updateProjectionMatrix(); controls.update(); window.__bbox=[c,r]}
$('#reset').onclick=frame;
// cut
const cutSel=$('#cut'), cutR=$('#cutpos');
function setCut(ax){cutSel.value=ax; if(ax==='none'){renderer.clippingPlanes=[];cutR.hidden=true;return}
  const n={x:[-1,0,0],y:[0,-1,0],z:[0,0,-1]}[ax]; plane.normal.set(...n); cutR.hidden=false; cutR.value=50; updCut(); renderer.clippingPlanes=[plane]}
function updCut(){let b=focus.size?visibleBox(true):visibleBox(false); if(b.isEmpty()) b=visibleBox(false); if(b.isEmpty())return; const ax=cutSel.value, i={x:'x',y:'y',z:'z'}[ax];
  const v=b.min[i]+(b.max[i]-b.min[i])*cutR.value/100; plane.constant=v}
cutSel.onchange=()=>setCut(cutSel.value); cutR.oninput=updCut;
// picking
const ray=new THREE.Raycaster(), ptr=new THREE.Vector2(); let down=null;
cv.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
cv.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const r=cv.getBoundingClientRect(); ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(ptr,camera);
  const targets=shown.flatMap(p=>p.meshes).filter(m=>m.visible&&!layerState[m.userData.layer].ghost);
  const hit=ray.intersectObjects(targets,false).find(h=>!renderer.clippingPlanes.length||plane.distanceToPoint(h.point)>=0);
  if(quiz) return answer(hit?.object); pick(hit?hit.object:null)});
function label(m){const a=arName(m.name), s=side(m.name);return{a:a?(a+(s&&!/الأيمن|الأيسر|اليمنى|اليسرى/.test(a)?' (الجهة '+(s==='الأيسر'?'اليسرى':'اليمنى')+')':'')):'',en:clean(m.name)+(s?(s==='الأيسر'?' (left)':' (right)'):'')}}
function pick(m){selected=m; apply(); const info=$('#info');
  if(!m){info.innerHTML='اضغط على أي جزء من الموديل لمعرفة اسمه.';return}
  const L=label(m); info.innerHTML=`<b>${esc(L.a||'لم يُترجم بعد')}</b><span dir="ltr">${esc(L.en)}</span><small>${esc(LAYERS[m.userData.layer]||'')}</small>`}
// quiz
const qb=$('#quiz');
qb.onclick=()=>quiz?endQuiz():startQuiz();
function startQuiz(){pick(null);quiz={};score={ok:0,n:0};qb.textContent='إنهاء الاختبار';next()}
function next(){const c=shown.flatMap(p=>p.meshes).filter(m=>m.visible&&!layerState[m.userData.layer].ghost&&label(m).a);
  if(!c.length){$('#info').textContent='لا توجد أجزاء مترجمة ظاهرة لهذا الاختبار.';return endQuiz(true)}
  quiz.t=c[Math.random()*c.length|0]; $('#info').innerHTML=`<b>أين: ${esc(label(quiz.t).a)}؟</b><small>النتيجة ${score.ok} من ${score.n}</small>`}
function answer(m){if(!m)return; score.n++; const ok=label(m).a===label(quiz.t).a; if(ok)score.ok++;
  quiz.flash={m:quiz.t,mat:ok?okMat:okMat}; if(!ok){quiz.flash2=m} apply(); if(!ok){m.material=badMat}
  $('#info').innerHTML=`<b>${ok?'إجابة صحيحة':'ليست هذه، الصحيح باللون الأخضر'}</b><small>النتيجة ${score.ok} من ${score.n}</small>`;
  setTimeout(()=>{if(!quiz)return;quiz.flash=null;apply();next()},1400)}
function endQuiz(keep){if(quiz){quiz=null;qb.textContent='اختبرني';apply();if(!keep)pick(null)}}
fromHash();
}
