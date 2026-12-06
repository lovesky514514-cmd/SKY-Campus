(()=>{'use strict';const D=window.MUSEUM_DATA,$=id=>document.getElementById(id);let idx=0,yaw=0,pitch=0,fov=76*Math.PI/180,viewActive=false,drag=null,loadId=0,textureReady=false;const rad=Math.PI/180,hot=$('hotspots');let canvas=$('view');let gl,program,tex,locations;
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"></use></svg>';const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const sc=()=>D.scenes[idx],room=()=>D.rooms.find(x=>x.id===sc().room);const narration={
 plate09:'1997 年毕业季，从教室里的毕业设计答辩到离校送别，这组照片把视线从学科沿革转向了学生。',
 plate11:'2002 年，学校更名为长春理工大学。书内图 11 留下了揭牌仪式的现场。',
 plate14:'书稿收录了学校第一次党代会的影像。可以在档案中查看完整图版与采集出处。',
 plate15:'在建校六十周年庆祝大会上，2018 级新生也迎来了开学典礼。',
 plate17:'展墙上的照片来自王大珩教育与科技思想研讨会。',
 plate20:'从会场全景看向人群。图 20 和图 21 记录的是同一届新生的开学典礼。',
 plate23:'从光机学子到工程院院士，书稿第三节记述了姜会林的经历。眼前这张资料照刊于《校友通讯》。',
 plate34:'走进今天的校史馆，过去的建筑、书页与照片又成为展品。最后一张图记录了综合展厅的参观活动。'
};const announce=t=>$('status').textContent=t;
function initGL(){try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)return false;const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision highp float; uniform sampler2D img; uniform vec2 size; uniform vec3 forward,right,up; uniform float scale; void main(){vec2 q=(gl_FragCoord.xy/size)*2.-1.; vec3 d=normalize(forward+right*q.x*scale*size.x/size.y+up*q.y*scale); float u=atan(d.x,d.z)/6.28318530718+.5; float v=.5-asin(clamp(d.y,-1.,1.))/3.14159265359; vec2 uv=vec2(u,v); float seam=smoothstep(.001,.004,min(u,1.-u)); gl_FragColor=mix(texture2D(img,uv,-12.),texture2D(img,uv),seam);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);let a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);locations=Object.fromEntries(['size','forward','right','up','scale'].map(k=>[k,gl.getUniformLocation(program,k)]));return true}catch{gl=null;return false}}
const hasGL=initGL();let ctx2, pixels,tw,th;if(!hasGL){const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;ctx2=canvas.getContext("2d",{alpha:false});}const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);function basis(){let sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);return [[sy*cp,sp,cy*cp],[cy,0,-sy],[-sy*sp,cp,-cy*sp]]}function render(){if(!viewActive)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let [F,R,U]=basis(),scale=Math.tan(fov/2);if(hasGL&&textureReady){const dpr=Math.min(devicePixelRatio||1,1.5);let ww=Math.round(w*dpr),hh=Math.round(h*dpr);if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}gl.viewport(0,0,ww,hh);gl.uniform2f(locations.size,ww,hh);gl.uniform3fv(locations.forward,F);gl.uniform3fv(locations.right,R);gl.uniform3fv(locations.up,U);gl.uniform1f(locations.scale,scale);gl.drawArrays(gl.TRIANGLES,0,6)}else if(ctx2&&pixels){const k=Math.min(1,1000/w,700/h),ww=Math.round(w*k),hh=Math.round(h*k);if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}const out=ctx2.createImageData(ww,hh),dst=new Uint32Array(out.data.buffer);const a=w/h;for(let j=0;j<hh;j++){const qy=(1-2*(j+.5)/hh)*scale;for(let i=0;i<ww;i++){const qx=(2*(i+.5)/ww-1)*scale*a;const dx=F[0]+R[0]*qx+U[0]*qy,dy=F[1]+R[1]*qx+U[1]*qy,dz=F[2]+R[2]*qx+U[2]*qy;const u=(Math.atan2(dx,dz)/(2*Math.PI)+.5)*tw,v=(.5-Math.asin(Math.max(-1,Math.min(1,dy/Math.hypot(dx,dy,dz))))/Math.PI)*th;dst[j*ww+i]=pixels[Math.min(th-1,Math.max(0,v|0))*tw+((u|0)%tw+tw)%tw];}}ctx2.putImageData(out,0,0);}for(const b of hot.children){let p=sc().hotspots[b.dataset.id],v=p.map((n,i)=>n-sc().cam[i]),z=dot(v,F),x=dot(v,R)/z/scale/(w/h),y=dot(v,U)/z/scale;const off=b.dataset.occluded==='true'||z<=.1||Math.abs(x)>0.93||Math.abs(y)>0.77;b.toggleAttribute('data-out',off);if(!off){b.style.left=(x*.5+.5)*w+'px';b.style.top=(.5-y*.5)*h+'px';}}drawSpace(F,R,U,w,h);}
function setScene(i,reset=true,arrivedVia=''){talkId=null;ready=false;pauseLight();pendingRead=null;awaitingClose=false;const oldRoom=sc().room;idx=(i+D.scenes.length)%D.scenes.length;let s=sc(),r=room();if(reset){[yaw,pitch]=s.initial;fov=63*rad;} $('roomNo').textContent=r.no;$('roomTitle').textContent=r.title;$('period').textContent=r.period;$('station').textContent=`参观位置 ${idx%2+1}/2`;prepareSpace(s,oldRoom!==r.id||reset);hot.replaceChildren();for(let id of Object.keys(s.hotspots)){let b=document.createElement('button');b.className='hotspot';b.dataset.id=id;b.dataset.occluded=String(blockedPoint(s,s.hotspots[id]));b.setAttribute('aria-label',D.exhibits[id].title);b.innerHTML=`${icon(seen.has(id)?"check":"inspect")}<span>${esc(D.exhibits[id].title)}</span>`;b.classList.toggle('seen',seen.has(id));b.onclick=()=>showExhibit(id);hot.append(b);}let n=++loadId;let im=new Image();im.onload=()=>{if(n!==loadId)return;canvas.style.visibility='';$('hint').textContent='';const adjacent=new Image();adjacent.src=D.scenes.find(x=>x.id===s.links[0].to).image;if(hasGL){gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);if((im.width&(im.width-1))===0&&(im.height&(im.height-1))===0){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}textureReady=true;}else{const temp=document.createElement('canvas');tw=im.naturalWidth;th=im.naturalHeight;temp.width=tw;temp.height=th;const c=temp.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);pixels=new Uint32Array(c.getImageData(0,0,tw,th).data.buffer);}$('hint').classList.remove('dim');ready=true;saved.station=s.id;persist();render();announce(r.no+' '+s.label);if(route.status==='following'&&step>=2&&step<4&&arrivedVia)advance(4);else updateHelp();};im.onerror=()=>{if(n!==loadId)return;$('hint').textContent='全景未能载入，可从展品索引继续阅读';$('hint').classList.remove('dim');hot.replaceChildren();canvas.style.visibility='hidden'};im.src=s.image;render();}
function enter(){$('home').classList.remove('returning');$('opening').pause();try{localStorage.setItem('visited','1')}catch{};viewActive=true;$('home').hidden=true;$('museum').hidden=false;setScene(Math.max(0,D.scenes.findIndex(s=>s.id===saved.station)));canvas.focus();}function end(){persist();viewActive=false;ready=false;loadId++;pauseLight();cameraToken++;hideRail();document.body.classList.remove('premiere','immersed');$('immerse').setAttribute('aria-label','沉浸');$('immerse').querySelector('span').textContent='沉浸';$('museum').hidden=true;$('home').hidden=false;$('home').classList.add('returning');$('enter').focus({preventScroll:true})}
$('read').onclick=()=>window.openHistoryBook();try{if(!localStorage.getItem('visited'))document.body.classList.add('premiere')}catch{};function show(title,html,kind='index'){
 const dialog=$('drawer'),body=$('dialogBody'),wasOpen=dialog.open;
 if(!moving)cameraToken++;dialog.dataset.kind=kind;$('dialogTitle').textContent=title;body.innerHTML=html;
 pauseLight();if(!wasOpen)dialog.showModal();
 else if(!reduced())body.animate([{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:140,easing:'ease-out'});
 dialog.scrollTop=0
}
function sources(text){
 const ids=new Set();for(const match of text.matchAll(/\[([^\]]+)\]/g)){
  for(const part of match[1].split(/[；;、]/)){const number=part.trim().match(/^\d+/);if(number&&D.references[number[0]])ids.add(number[0])}
 }return Array.from(ids,id=>{const ref=D.references[id];return `<p class="bibliography">[${id}] ${esc(ref.title)} ${/^https?:/.test(ref.url)?`<a href="${esc(ref.url)}" target="_blank" rel="noopener">原始页面 ↗</a>`:''}</p>`}).join('');
}
function chapterReading(i){
 const r=D.rooms[i];show(r.title,r.sections.map((x,j)=>`${j===0||x.section!==r.sections[j-1].section?`<h3>${esc(x.section)}</h3>`:''}<p>${esc(x.text)}</p>`).join('')+'<div class="source">'+sources(r.sections.map(x=>x.text).join(''))+'</div>');
}
function showExhibit(id){
 pendingRead=id;
 cameraToken++;seen.add(id);save('seen',Array.from(seen));const marker=hot.querySelector('[data-id='+id+']');if(marker){marker.classList.add('seen');marker.querySelector('use').setAttribute('href','#i-check')};if(viewActive&&mode!=='off'&&route.status==='following'&&step===1)awaitingClose=true;const e=D.exhibits[id];
 const figure=e.image?`<figure><img src="${e.image}" alt="${esc(e.title)}"><figcaption>${esc(e.caption)} · ${esc(e.archive_id||'')}</figcaption></figure>`:'';
 show(e.title,figure+archiveCommentary(id)+`<article><p>${esc(e.text)}</p><div class="source">${esc(e.source)}　／　${esc(e.ref)} ${sources(e.text+' '+e.ref)} ${e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener">查阅来源</a>`:''}</div></article>`,e.image?(id==='portrait'||id==='plate23'?'portrait':'photo'):'document');
}
function mapPlan(r){
 const points=r.plan||[[-6,5],[6,5],[6,-5],[-6,-5]];
 return `<svg viewBox="-8 -7 16 14" aria-hidden="true"><polygon points="${points.map(([x,z])=>x+','+(-z)).join(' ')}"/><path d="M0 2.4 L1 -.4"/><circle cy="2.4" r=".55"/></svg>`;
}
function catalog(type){

 if(type==='room'){
  show('展馆地图','<div class="route">'+D.rooms.map((r,i)=>`<button data-room="${i}" aria-current="${r.id===sc().room}">${mapPlan(r)}<span><small>${r.no}　／　${r.period}</small><strong>${esc(r.title)}</strong></span></button>`).join('')+'</div>'+manualHelp('map'));
 }else{
  show('历史档案',`<nav class="archive-nav"><button data-compare>校园今昔</button><button data-people>科学家群像</button><button data-rights>史料来源与版权</button></nav>`+D.rooms.map(r=>`<details><summary>${r.no}　${r.title}　<small>${r.ids.length}</small></summary><div class="catalog"><button data-reading="${D.rooms.indexOf(r)}">阅读本章文献 →</button>${r.ids.map(id=>{const e=D.exhibits[id];return `<button data-exhibit="${id}">${e.image?`<img loading="lazy" src="${e.image}" alt="">`:''}<span>${esc(e.title)}</span></button>`}).join('')}</div></details>`).join('')+manualHelp('archive'));
 }
}
function chronology(restore){

 let year='',html='<p class="source">《文史再订本》附录一　校史大事记</p>';
 D.timeline.forEach((entry,i)=>{
  const group=entry.date.match(/^\d{4}/)?.[0]||entry.date;
  if(group!==year){year=group;html+='<h3 class="chron-year">'+esc(year)+'</h3>'}
  const match=entry.text.match(/\s*(\[[^\[\]]+\](?:\s*\[[^\[\]]+\])*)\s*$/);
  const event=match?entry.text.slice(0,match.index):entry.text;
  html+='<div class="chron-row"><button class="chron-event" data-room="'+entry.room+'"><span class="chron-date">'+esc(entry.date)+'</span><span>'+esc(event)+'</span></button>';
  if(match)html+='<button class="chron-cite" data-citation="'+i+'" aria-label="查看引文 '+esc(match[1])+'">'+esc(match[1])+'</button>';
  html+='</div>'
 });
 show('校史编年',manualHelp('chronology')+html,'chronology');
 if(restore){const btn=$('dialogBody').querySelector('[data-citation="'+restore.index+'"]');btn?.focus({preventScroll:true});$('drawer').scrollTop=restore.scroll}
}
let citationOrigin;
function returnCitation(){const origin=citationOrigin;citationOrigin=null;chronology(origin)}
function compare(){
 const plates=['gate','plate20'];show('校园今昔','<div class="comparison">'+plates.map((id,i)=>{const e=D.exhibits[id];return `<figure><img src="${e.image}" alt="${esc(e.title)}"><figcaption>${i?'2025 级开学典礼':'学院旧影 · 拍摄年代未详'}</figcaption><button data-exhibit="${id}">查看图版 ↗</button></figure>`}).join('')+'</div><p>两处校园影像并置阅读。旧校门的拍摄时间与机位未详。</p>');
}
$('dialogBody').addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-relearn')){setRoute('following');if(mode==='off')mode='minimal';advance(0);$('drawer').close();return}
 if(b.hasAttribute('data-citation')){const index=Number(b.dataset.citation),raw=b.textContent;citationOrigin={index,scroll:$('drawer').scrollTop};show('文献出处','<p>'+esc(raw)+'</p>'+sources(raw)+'<button data-cite-back>返回编年</button>','citation');$('dialogBody').querySelector('[data-cite-back]').focus();return}
 if(b.hasAttribute('data-cite-back')){returnCitation();return}

 if(b.dataset.reading!==undefined)return chapterReading(Number(b.dataset.reading));
 if(b.hasAttribute('data-rights'))return about();
 if(b.hasAttribute('data-compare'))return compare();
 if(b.hasAttribute('data-people')){show('科学家群像','<div class="catalog">'+D.rooms[9].ids.map(id=>`<button data-exhibit="${id}">${esc(D.exhibits[id].title)}</button>`).join('')+'</div>');return}
 if(b.dataset.room!==undefined){$('drawer').close();if(!viewActive)enter();setScene(Number(b.dataset.room)*2)}
 if(b.dataset.exhibit)showExhibit(b.dataset.exhibit);
});
function about(){
 const photos=Object.values(D.exhibits).filter(e=>e.image).map(e=>`<p>${esc(e.caption)}<br>${esc(e.archive_id)} · ${esc(e.source)} · ${esc(e.rights_status)} <a href="${esc(e.url)}" target="_blank" rel="noopener">原始来源</a></p>`).join('');
 const refs=sources(Object.keys(D.references).map(n=>'['+n+']').join(' '));
 show('史料来源与版权','<p>《光之来路》为学生自主开发的非营利性数字校史文化展示项目，旨在传播校史文化、传承学校历史与精神。本项目不代表学校官方立场。</p><p>项目所使用的历史照片、文献及相关史料均已尽可能标注来源，相关权利归原权利人所有。本项目的开源许可证仅适用于自主开发的软件代码，不构成对第三方史料的再授权。</p><p>如相关权利人对史料使用存在异议，请通过 GitHub Issues 联系项目维护者，我们将及时核查并妥善处理。</p><p><a href="https://github.com/lovesky514514-cmd/SKY-Campus/issues" target="_blank" rel="noopener">联系项目维护者</a></p><p>底本为《长春理工大学校史（1958—2026）》文史再订本，史料收录截至2026年12月4日。展厅为原创虚拟展陈。影像台账中的 pending 表示公开使用依据待确认。</p><details><summary>影像出处（34）</summary>'+photos+'</details><details><summary>参考文献（74）</summary>'+refs+'</details>');
}
let cameraToken=0;
function focus(id,exact=false){
 const token=++cameraToken,s=sc(),v=s.hotspots[id].map((n,i)=>n-s.cam[i]);
 const toYaw=Math.atan2(v[0],v[2]),toPitch=Math.atan2(exact?v[1]:(D.walls[s.room][0].h*.55)-s.cam[1],Math.hypot(v[0],v[2]));
 const fromYaw=yaw,fromPitch=pitch,fromFov=fov,angle=Math.atan2(Math.sin(toYaw-yaw),Math.cos(toYaw-yaw));
 const start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(now){if(token!==cameraToken)return;
  const t=reduced?1:Math.min(1,(now-start)/900),k=t*t*(3-2*t);
  yaw=fromYaw+angle*k;pitch=fromPitch+(toPitch-fromPitch)*k;fov=fromFov+(57*rad-fromFov)*k;
  render();if(t<1)requestAnimationFrame(frame);
 }frame(start);
}
let queued=false;function queueRender(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}}function turn(dx,dy){if(moving)return;if(allowed()&&route.status==='following'&&step===0){lookDistance+=Math.hypot(dx,dy)*.0038;if(lookDistance>=8*rad)advance(1)}cameraToken++;yaw-=dx*.0038;pitch=Math.max(-1.1,Math.min(1.1,pitch+dy*.0038));$('hint').classList.add('dim');queueRender()}
function zoom(delta){if(moving)return;cameraToken++;fov=Math.max(35*rad,Math.min(95*rad,fov+delta*rad));render()}canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?5:-5)},{passive:false});canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft')turn(40,0);if(e.key==='ArrowRight')turn(-40,0);if(e.key==='ArrowUp')turn(0,40);if(e.key==='ArrowDown')turn(0,-40);if(e.key==='+')zoom(-5);if(e.key==='-')zoom(5);};window.addEventListener('resize',render);
$('chronology').onclick=chronology;
const opening=$('opening');if(opening.dataset.src&&document.body.classList.contains('premiere')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 opening.src=opening.dataset.src;opening.onplaying=()=>opening.hidden=false;opening.onended=opening.onerror=()=>opening.hidden=true;opening.play().catch(()=>opening.hidden=true);
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function load(key,fallback){try{return JSON.parse(localStorage.getItem('sky4:'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('sky4:'+key,JSON.stringify(value))}catch{}}
const seen=new Set(load('seen',[])),rail=$('rail'),handle=$('railHandle');
let moving=false,tagTimer,awaitingClose=false,ready=false,windowPaused=false;
const copy=JSON.parse($('lightCopy').textContent),lamp=$('lesson');
$('skipHelp').textContent='跳过教学';
const validStep=n=>Number.isInteger(n)&&n>=0&&n<=4;
let saved={};
try{saved=JSON.parse(localStorage.getItem('sky:guide:v1'))||{}}catch{}
const oldStep=load('guide',0);
let step=validStep(saved.tutorialStep)?saved.tutorialStep:validStep(oldStep)?oldStep:0;
let mode=['full','minimal','off'].includes(saved.mode)?saved.mode:'full';
const introduced=new Set(Array.isArray(saved.introducedRooms)?saved.introducedRooms:[]);
let lookDistance=0,inputKind='desktop',idleTimer;
let flash=null,displayKey='',lastTarget=null,lastX=-999,lastY=-999,wallInk=[],placementAt=0;
const routes=JSON.parse($('routeData').textContent);
const route={status:saved.version>=2&&saved.route?.status==='paused'?'paused':'following',
 explained:new Set(saved.route?.explained||[]),read:new Set(saved.route?.read||(saved.version>=2?[]:[...seen])), skipped:new Set(saved.route?.skipped||[])};
if(saved.version!==2)for(const id of seen)route.read.add(id);
const galleryTalks=JSON.parse($('galleryTalks').textContent);
let talkId=null,talkPage=0,pendingRead=null;
function hideTalk(){$('voiceLabel').hidden=true;$('talkNext').hidden=true}
function speakAbout(id){
 if(talkId!==id){talkId=id;talkPage=0}
 const pages=galleryTalks[id];
 if(!pages){hideTalk();return null}
 $('voiceLabel').hidden=false;
 $('talkNext').hidden=talkPage===1&&step<4;
 $('talkNext').textContent=talkPage===0?'接着讲':'讲下一件';
 return pages[talkPage]
}
function archiveCommentary(id){
 const talk=galleryTalks[id];
 if(!talk&&!narration[id])return '';
 const paragraphs=[...(talk?talk.slice(0,2):[]),...(narration[id]?[narration[id]]:[])];
 const related=talk?.slice(2).map(ref=>'<button data-exhibit="'+ref+'">'+esc(D.exhibits[ref].title)+'</button>').join('')||'';
 return '<aside class="exhibit-voice"><small>小光讲解</small>'+paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')+(related?'<div class="talk-sources">讲解参照'+related+'</div>':'')+'</aside>'
}
$('talkNext').onclick=()=>{
 const id=talkId;if(!id||$('talkNext').hidden)return;
 if(talkPage===0)talkPage=1;
 else if(step===4){route.explained.add(id);persist();talkId=null}
 updateHelp()
};

const currentRoute=()=>routes.find(r=>r.roomId===sc().room);
function routeGoal(){
 const r=currentRoute();if(!r)return {};
 const remaining=r.stops.filter(s=>!route.read.has(s.exhibitId)&&!route.explained.has(s.exhibitId)&&!route.skipped.has(s.exhibitId));
 const stop=remaining.find(s=>s.stationId===sc().id)||remaining[0];
 if(!stop&&routes.every(x=>x.stops.every(t=>route.read.has(t.exhibitId)||route.explained.has(t.exhibitId)||route.skipped.has(t.exhibitId))))return {r,done:true};
 let destination=stop?.stationId||r.exit;
 if(stop&&destination===sc().id){
  const node=hot.querySelector('[data-id="'+stop.exhibitId+'"]');
  if(node?.dataset.occluded==='false')return {r,stop,node,point:sc().hotspots[stop.exhibitId]};
  destination=D.scenes.find(s=>s.room===r.roomId&&s.hotspots[stop.exhibitId]&&!blockedPoint(s,s.hotspots[stop.exhibitId]))?.id;
 }
 const queue=[[sc(),null]],visited=new Set([sc().id]);
 for(const [scene,first] of queue){
  for(const link of scene.links){
   if(visited.has(link.to))continue;
   const next=first||link;
   if(link.to===destination)return {r,stop,link:next,node:[...$('paths').children].find(b=>b.dataset.to===next.to)};
   visited.add(link.to);queue.push([D.scenes.find(s=>s.id===link.to),next])
  }
 }
 return {r,stop};
}
function edgeFor(point){
 const v=point.map((n,i)=>n-sc().cam[i]),[forward,right,up]=basis();
 const az=Math.atan2(dot(v,right),dot(v,forward)),el=Math.atan2(dot(v,up),Math.hypot(dot(v,right),dot(v,forward)));
 const horizontal=Math.abs(az)>Math.abs(el)*innerWidth/innerHeight||dot(v,forward)<0;
 const side=horizontal?(az>0?'right':'left'):(el>0?'up':'down'),edge=$('routeEdge');
 edge.dataset.side=side;edge.hidden=false;edge.setAttribute('aria-label',directions[side]);return side
}
const directions=Object.fromEntries(['left','right','up','down'].map(side=>[side,copy['route.look.'+side]]));
function renderRoute(){
 delete lamp.dataset.paused;
 const {r,stop,link,node,point,done}=routeGoal();
 const edge=$('routeEdge');edge.hidden=!(node&&point&&node.hasAttribute('data-out'));
 let target=node,action=copy['route.follow'],label=copy['route.map'],state='point';
 if(!node||!point||node.hasAttribute('data-out'))hideTalk();
 if(done){label=copy['route.complete'];action='';state='complete'}
 else if(link){label=link.kind==='exit'?copy['route.exit']:copy['route.move'];action=link.kind==='exit'?'去下一厅':'前往机位'}
 else if(node&&point){
  const title=D.exhibits[stop.exhibitId].title;
  if(node.hasAttribute('data-out')){const side=edgeFor(point);target=edge;label=directions[side]+' · '+title}
  else {label=speakAbout(stop.exhibitId);action='查看档案'}
 }else action='查看地图';
 $('routeGo').hidden=!action;$('routeGo').textContent=action;
 if(done&&!saved.finished){saved.finished=true;persist();flash={key:'route.complete',state:'complete',until:Date.now()+3600};schedule(flash.until)}
 if(done&&!flash){conceal();return}
 paint('route.current',state,target,label)
}
function setRoute(status){
 route.status=status;pendingRead=null;flash=null;
 if(status==='following'&&mode==='off')mode='minimal';
 persist();updateHelp()
}
function routeAction(action){
 if(action==='start'){setRoute('following');return}
 if(action==='pause'){setRoute('paused');return}
 if(action==='off'){mode='off';setRoute('paused');return}
 const g=routeGoal();
 if(action==='skip'&&g.stop){route.skipped.add(g.stop.exhibitId);persist();updateHelp();return}
 if(action==='go'){
  if(g.done)return;
  if(g.link)return travel(g.link);
  if(!g.node)return catalog('room');
  if(g.node.hasAttribute('data-out'))return focus(g.stop.exhibitId,true);
  return showExhibit(g.stop.exhibitId)
 }
}
function routePanel(){
 const options=route.status==='following'&&mode!=='off'?
 [...(step===4&&routeGoal().stop?[['skip','跳过这件展品']]:[]),['pause','暂时安静'],['off','关闭引导']]:
 [['start','继续带路'],...(mode==='off'?[]:[['off','关闭引导']])];
 show('小光','<div class="route-options">'+options.map(([a,t])=>'<button data-route="'+a+'">'+t+'</button>').join('')+'</div>','light-controls')
}
$('dialogBody').addEventListener('click',e=>{
 const action=e.target.closest('[data-route]')?.dataset.route;if(!action)return;
 $('drawer').close();
 routeAction(action)
});
$('routeGo').onclick=()=>step===1&&talkId?showExhibit(talkId):routeAction('go');$('routeEdge').onclick=()=>routeAction('go');
$('lightRecall').onclick=()=>routePanel();
function persist(){try{localStorage.setItem('sky:guide:v1',JSON.stringify({version:2,station:saved.station,finished:saved.finished===true,route:{status:route.status,explained:[...route.explained],read:[...route.read],skipped:[...route.skipped]},mode,tutorialStep:step,introducedRooms:[...introduced]}))}catch{}}
persist();
function allowed(){return viewActive&&ready&&!windowPaused&&mode!=='off'&&!moving&&!document.hidden&&!$('drawer').open&&!$('reader')?.open&&rail.inert&&!document.body.classList.contains('immersed')}
function conceal(){$('routeEdge').hidden=true;if(lastTarget)lastTarget.classList.remove('light-target');lamp.hidden=true;displayKey='';lastTarget=null;delete lamp.dataset.target;$('lightLive').textContent=''}
function pauseLight(){clearTimeout(idleTimer);flash=null;conceal()}
function schedule(at){clearTimeout(idleTimer);idleTimer=setTimeout(updateHelp,Math.max(10,at-Date.now()))}
function targetFor(){
 const spots=[...hot.querySelectorAll('button:not([data-out])[data-occluded="false"]')];
 const paths=[...$('paths').children];
 if(step===1||step===4){const found=spots.find(b=>!seen.has(b.dataset.id));if(found||step===1)return found||spots[0]}
 const kind=step===3?'exit':'station';
 const link=sc().links.find(l=>l.kind===kind)||sc().links[0];
 return paths.find(b=>b.dataset.to===link?.to)
}
function locate(target){
 const note=lamp.querySelector('.light-note'),orb=$('lightRecall');
 const nw=note.offsetWidth,nh=note.offsetHeight,ow=orb.offsetWidth,oh=orb.offsetHeight,gap=6;
 const vw=canvas.clientWidth,vh=canvas.clientHeight,pad=12;
 const rect=target?.getBoundingClientRect(),tx=rect?rect.left+rect.width/2:vw/2,ty=rect?rect.top+rect.height/2:vh-100;
 const obstacles=[...wallInk.map(([left,top,right,bottom])=>({left,top,right,bottom})),
  ...[...document.querySelectorAll('.top button,#railHandle,.hotspot:not([data-out]),#paths button,.room-tag.arrive,#routeEdge:not([hidden])')].map(e=>e.getBoundingClientRect())];
 let best,lowest=Infinity;
 for(const side of ['left','right','top','bottom']){
  const row=side==='left'||side==='right',w=row?ow+(nw?gap+nw:0):Math.max(nw,ow),h=row?Math.max(nh,oh):oh+(nh?gap+nh:0);
  const ox=row?(side==='left'?ow/2:w-ow/2):w/2,oy=row?h/2:side==='top'?oh/2:h-oh/2;
  const candidates=rect?[[rect.right+ow/2+8,ty],[rect.left-ow/2-8,ty],[tx,rect.bottom+oh/2+8],[tx,rect.top-oh/2-8]]:[];
  candidates.push([vw/2-w/2+ox,vh*.76-h/2+oy],[vw*.3-w/2+ox,vh*.82-h/2+oy],[vw*.7-w/2+ox,vh*.82-h/2+oy],[vw/2-w/2+ox,vh-h-pad+oy],[vw-pad-w+ox,vh-h-pad+oy],[pad+ox,vh-h-pad+oy],[pad+ox,68+oy],[vw-pad-w+ox,68+oy]);
  for(const [cx,cy] of candidates){
   const x=Math.max(pad,Math.min(vw-w-pad,cx-ox)),y=Math.max(pad,Math.min(vh-h-pad,cy-oy));
   const overlap=obstacles.reduce((sum,r)=>sum+Math.max(0,Math.min(x+w,r.right+4)-Math.max(x,r.left-4))*Math.max(0,Math.min(y+h,r.bottom+4)-Math.max(y,r.top-4)),0);
   const cost=overlap*100+Math.hypot(x+ox-tx,y+oy-ty)+(row?0:8)+(lastTarget===target&&lamp.dataset.side!==side?15:0);
   if(cost<lowest){best={x,y,side,cx:x+ox,cy:y+oy};lowest=cost}
  }
 }
 const {x,y,side,cx,cy}=best;lamp.dataset.side=side;
 lamp.style.setProperty('--bearing',Math.atan2(ty-cy,tx-cx)+'rad');
 if(target!==lastTarget){
  lastTarget?.classList.remove('light-target');target?.classList.add('light-target');
  if(target&&!reduced())lamp.querySelector('.light-body').animate([{transform:'translate(-4px,3px)'},{transform:'translate(-1px,-2px)',offset:.52},{transform:'none'}],{duration:420,easing:'ease-in-out'})
 }
 if(Math.abs(lastX-x)+Math.abs(lastY-y)>3||lamp.hidden){lamp.style.left=x+'px';lamp.style.top=y+'px';lastX=x;lastY=y}
 const id=target?.dataset.id||target?.dataset.to||'';
 lamp.dataset.target=id;lamp.style.setProperty('--gaze',target?(tx>cx?'2px':'-2px'):'0px');
 lastTarget=target
}
function paint(key,state,target,text){
 const message=text??copy[key]??'';
 if(displayKey!==key||$('lightText').textContent!==message){
  $('lightText').textContent=message;$('lightLive').textContent=message;displayKey=key
 }
 lamp.dataset.state=state;lamp.hidden=false;
 locate(target)
}
function updateHelp(){
 clearTimeout(idleTimer);
 if(!allowed()){pauseLight();return}
 if(flash||route.status==='paused'||step===4&&!introduced.has(sc().room)&&mode==='full'){$('routeGo').hidden=true;$('routeEdge').hidden=true}
 $('skipHelp').hidden=step===4||route.status==='paused';
 if(route.status==='paused'){hideTalk();lamp.dataset.paused='true';paint('quiet','neutral',null,'');return}
 delete lamp.dataset.paused;
 const now=Date.now();
 if(flash&&now>=flash.until)flash=null;
 if(step<4){
  const target=step?targetFor():null;
  const key=step===0?'tutorial.look.'+(inputKind==='desktop'&&matchMedia('(pointer:coarse)').matches?'touch':inputKind):step===1?(target?'tutorial.exhibit':'tutorial.exhibit.offscreen'):target?.dataset.offscreen==='true'?'tutorial.walk.turn':'tutorial.walk';
  let text=step===0&&sc().room==='intro'?'这间展厅从学院首任院长王大珩讲起。'+copy[key]:undefined;
  if(step===1&&target?.dataset.id&&galleryTalks[target.dataset.id]){
   text=speakAbout(target.dataset.id);$('routeGo').textContent='查看档案';$('routeGo').hidden=false;
   $('skipHelp').hidden=true
  }else{hideTalk();$('routeGo').hidden=true;$('skipHelp').hidden=false}
  paint(key,step===0?'welcome':'point',target,text);return
 }
 if(flash){hideTalk();paint(flash.key,flash.state,null);schedule(flash.until);return}
 if(!introduced.has(sc().room)&&mode==='full'){
  hideTalk();introduced.add(sc().room);persist();flash={key:'room.'+sc().room,state:'neutral',until:now+2400};
  paint(flash.key,'neutral',null);schedule(flash.until);return
 }
 renderRoute()
}
function idleHint(){if(step===4||lamp.hidden||step===0)updateHelp()}
function advance(n){
 step=n;lookDistance=0;flash=null;persist();updateHelp()
}
$('skipHelp').onclick=()=>{advance(4);announce(copy['tutorial.skip'])};
function dismissLight(){
 if(route.status==='paused')return;
 if(reduced()||lamp.hidden){setRoute('paused');return}
 const stamp=loadId;
 lamp.querySelector('.light-note').animate([{opacity:1},{opacity:0}],{duration:140}).finished.then(()=>{
  if(stamp===loadId&&allowed())setRoute('paused')
 })
}

$('museum').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!lamp.hidden&&rail.inert&&!$('drawer').open){dismissLight();return}
 if(e.key.startsWith('Arrow')){inputKind='keyboard';if(step===0)updateHelp()}idleHint()
},true);
$('museum').addEventListener('pointerdown',e=>{inputKind=e.pointerType==='touch'?'touch':'desktop';idleHint()},{capture:true});
$('museum').addEventListener('wheel',idleHint,{passive:true});
document.addEventListener('visibilitychange',()=>{updateHelp()});
window.addEventListener('blur',()=>{windowPaused=true;pauseLight()});
window.addEventListener('focus',()=>{windowPaused=false;updateHelp()});
function manualHelp(group){
 return '<details class="light-manual"><summary>'+esc(({home:'入馆方式'})[group]||copy['settings.help'])+'</summary>'+Object.entries(copy).filter(([k])=>k.startsWith(group+'.')).map(([,v])=>'<p>'+esc(v)+'</p>').join('')+'</details>'
}
function helpSettings(){
 const options=['full','minimal','off'].map(m=>'<label><input type="radio" name="guideMode" value="'+m+'" '+(m===mode?'checked':'')+'>'+copy['settings.'+m]+'</label>').join('');
 show('参观引导','<fieldset class="light-modes"><legend>小光</legend>'+options+'</fieldset><button class="light-restart" data-relearn>'+copy['settings.restart']+'</button>'+manualHelp('help'),'settings')
}
$('help').onclick=helpSettings;
$('dialogBody').addEventListener('change',e=>{if(e.target.name==='guideMode'){mode=e.target.value;route.status=mode==='off'?'paused':'following';persist();updateHelp()}});
$('drawer').addEventListener('close',()=>{if(pendingRead){route.read.add(pendingRead);persist()}pendingRead=null;if(awaitingClose){awaitingClose=false;advance(2)}else updateHelp()});
const mainTools=$('dialMain'),settingsTools=$('dialSettings');
function settingsPage(active){
 mainTools.hidden=active;settingsTools.hidden=!active;
 $('settings').setAttribute('aria-expanded',String(active));
}
// Choose once at opening. A turn or a hover must never move a control under the finger.
function positionTools(){
 const dock=handle.getBoundingClientRect(),radius=dock.width/2;
 const cx=dock.left+radius,cy=dock.top+radius;
 const pitch=Math.min(58,(innerWidth-dock.right-8)/5);
 const row=Array.from({length:5},(_,i)=>[(i+1)*pitch,0]);
 const upper=row.map(([x])=>[x-pitch,-60]);
 const fan=[[0,-150],[58,-139],[107,-107],[139,-58],[150,0]];
 const vertical=row.map((_,i)=>[0,-(i+1)*(dock.width+5)]);
 const candidates=innerWidth<=849?[row,upper,fan,vertical]:[fan,row,upper,vertical];
 const targets=[...document.querySelectorAll('#paths:not([hidden]) button,#paths:not([hidden]) .bearing small,.hotspot:not([data-out])')].map(el=>el.getBoundingClientRect());
 function conflicts(points){
  let score=0;
  for(const [dx,dy] of points){
   const x=cx+dx,y=cy+dy;
   if(x-radius<0||y-radius<0||x+radius>innerWidth||y+radius>innerHeight)score+=1000;
   for(const r of targets){
    const gap=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));
    score+=Math.max(0,radius+4-gap);
   }
  }
  return score
 }
 let points=candidates[0],best=conflicts(points);
 for(const candidate of candidates.slice(1)){
  if(!best)break;
  const score=conflicts(candidate);
  if(score<best){best=score;points=candidate}
 }
 points.forEach(([x,y],i)=>{rail.style.setProperty('--x'+(i+1),x+'px');rail.style.setProperty('--y'+(i+1),y+'px')});
 const path=points===fan?`M ${radius} ${radius-150} a150 150 0 0 1 150 150`:
  points.map(([x,y],i)=>(i?'L':'M')+(x+radius)+' '+(y+radius)).join(' ');
 rail.querySelector('.dial-track path').setAttribute('d',path)
}
function revealRail(){
 positionTools();settingsPage(false);rail.inert=false;
 rail.classList.add('open');pauseLight();handle.setAttribute('aria-expanded','true');
}
function hideRail(){
 const restore=rail.contains(document.activeElement);
 rail.classList.remove('open');rail.inert=true;handle.setAttribute('aria-expanded','false');
 if(restore)handle.focus({preventScroll:true});updateHelp();
}
$('settings').onclick=()=>{settingsPage(true);$('zoomOut').focus({preventScroll:true})};
rail.addEventListener('click',e=>{
 const action=e.target.closest('button');
 if(action&&action.id!=='settings')hideRail()
},true);
window.addEventListener('resize',()=>{if(!rail.inert)positionTools()});
let swiped=false;handle.onclick=()=>{if(swiped){swiped=false;return}rail.inert?revealRail():hideRail()};
handle.onkeydown=e=>{
 if(e.key==='ArrowUp'){e.preventDefault();revealRail();$('directory').focus()}
};
rail.onkeydown=e=>{
 const group=settingsTools.hidden?mainTools:settingsTools,items=[...group.querySelectorAll('button')];
 const direction={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
 if(direction){e.preventDefault();items[(items.indexOf(document.activeElement)+direction+items.length)%items.length].focus()}
};
$('museum').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!rail.inert){
  e.preventDefault();e.stopPropagation();
  if(!settingsTools.hidden){settingsPage(false);$('settings').focus()}else{hideRail();handle.focus()}
 }
});
document.addEventListener('pointerdown',e=>{
 if(!rail.inert&&!rail.contains(e.target)&&!handle.contains(e.target))hideRail()
},true);
let swipeY;
handle.onpointerdown=e=>{swiped=false;swipeY=e.clientY;handle.setPointerCapture(e.pointerId)};
handle.onpointermove=e=>{if(swipeY!==undefined&&swipeY-e.clientY>15){swipeY=undefined;swiped=true;revealRail()}};
handle.onpointerup=()=>swipeY=undefined;
// After an upward swipe some touch browsers suppress the next synthesized click.
let railTouch=null;
rail.addEventListener('touchstart',e=>{
 const button=e.target.closest('button'),touch=e.changedTouches[0];
 railTouch=button&&e.touches.length===1?{button,x:touch.clientX,y:touch.clientY}:null
},{passive:true});
rail.addEventListener('touchend',e=>{
 const touch=e.changedTouches[0],start=railTouch;railTouch=null;
 if(start&&e.target.closest('button')===start.button&&Math.hypot(touch.clientX-start.x,touch.clientY-start.y)<8){
  e.preventDefault();start.button.click()
 }
},{passive:false});
rail.addEventListener('touchcancel',()=>railTouch=null);
rail.onfocusout=e=>{
 if(e.relatedTarget&&!rail.contains(e.relatedTarget)&&e.relatedTarget!==handle)hideRail()
};
$('immerse').onclick=()=>{let active=document.body.classList.toggle('immersed');$('immerse').querySelector('span').textContent=active?'退出沉浸':'沉浸';$('immerse').setAttribute('aria-label',active?'退出沉浸':'沉浸');hideRail();canvas.focus();updateHelp()};
const touchPoints=new Map();let pinchDistance=0;
function distance(){const [a,b]=touchPoints.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 if(moving)return;hideRail();canvas.focus();canvas.setPointerCapture(e.pointerId);
 touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchPoints.size===2)pinchDistance=distance()
};
canvas.onpointermove=e=>{
 const prev=touchPoints.get(e.pointerId);if(!prev||moving)return;
 touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(touchPoints.size===2){const now=distance();if(now>1&&pinchDistance>1)zoom((fov/rad)*(pinchDistance/now-1));pinchDistance=now}
 else if(touchPoints.size===1)turn(e.clientX-prev.x,e.clientY-prev.y)
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touchPoints.delete(e.pointerId);
const ns='http://www.w3.org/2000/svg';
// Split a wall at sight lines through floor-plan corners, and keep intervals
// whose midpoint is visible. This also handles the inset corners in the L-shaped rooms.
function visibleIntervals(face,faces,cam){
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const eye=[cam[0],cam[2]],edge=sub(face.b,face.a),origin=sub(face.a,eye);
 if(cross(edge,sub(eye,face.a))>=0)return [];
 const cuts=[0,1];
 for(const other of faces){
  const ray=sub(other.a,eye),det=cross(ray,edge);
  if(Math.abs(det)<1e-8)continue;
  const u=cross(origin,ray)/det;
  if(u>0&&u<1)cuts.push(u)
 }
 cuts.sort((a,b)=>a-b);const intervals=[];
 for(let n=1;n<cuts.length;n++){
  const lo=cuts[n-1],hi=cuts[n];if(hi-lo<1e-6)continue;
  const u=(lo+hi)/2,ray=[origin[0]+edge[0]*u,origin[1]+edge[1]*u];
  const blocked=faces.some(other=>{
   if(other===face)return false;
   const e=sub(other.b,other.a),o=sub(other.a,eye),det=cross(ray,e);
   if(Math.abs(det)<1e-8)return false;
   const depth=cross(o,e)/det,along=cross(o,ray)/det;
   return depth>0&&depth<.99999&&along>0&&along<1
  });
  if(!blocked)intervals.push([lo,hi])
 }
 return intervals;
}
function blockedPoint(scene,point){
 const eye=[scene.cam[0],scene.cam[2]],ray=[point[0]-eye[0],point[2]-eye[1]];
 for(const face of D.walls[scene.room]){
  const side=[face.b[0]-face.a[0],face.b[1]-face.a[1]],offset=[face.a[0]-eye[0],face.a[1]-eye[1]];
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],den=cross(ray,side);
  if(Math.abs(den)<1e-8)continue;
  const depth=cross(offset,side)/den,along=cross(offset,ray)/den;
  if(depth>0&&depth<.99999&&along>=0&&along<=1)return true
 }
 return false
}
function prepareSpace(scene,entered){
 const layer=$('wallLayer');layer.replaceChildren();
 for(const face of D.walls[scene.room]){
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('width',face.width);svg.setAttribute('height',face.height);
  for(const l of face.lines){const t=document.createElementNS(ns,'text');t.textContent=l.text;
   for(const [key,v] of Object.entries({x:l.x,y:l.y,'font-size':l.size,fill:l.color,textLength:l.width,lengthAdjust:'spacingAndGlyphs'}))t.setAttribute(key,v);
   svg.append(t)}
  const intervals=visibleIntervals(face,D.walls[scene.room],scene.cam);
  if(!intervals.length)svg.style.visibility='hidden';
  else{
   const path=intervals.map(([lo,hi])=>`M ${lo*face.width} 0 H ${hi*face.width} V ${face.height} H ${lo*face.width} Z`).join(' ');
   svg.style.clipPath='path("'+path+'")'
  }
  layer.append(svg)
 }
 const paths=$('paths');paths.replaceChildren();paths.hidden=false;
 scene.links.forEach(link=>{const btn=document.createElement('button');btn.className='walk';btn.dataset.to=link.to;
  btn.setAttribute('aria-label',(link.kind==='exit'?'进入下一展厅':'前往'+link.label));btn.innerHTML='<b>'+icon('chevron')+'</b><svg class="floor-ink" aria-hidden="true"><polygon/></svg><small></small>';btn.querySelector('small').textContent=link.label;
  btn.onclick=()=>travel(link,btn.dataset.offscreen==='true');paths.append(btn)});
 const tag=document.querySelector('.room-tag');if(entered){tag.classList.add('arrive');clearTimeout(tagTimer);tagTimer=setTimeout(()=>tag.classList.remove('arrive'),2300)}
 idleHint();updateHelp();
}
function drawSpace(F,R,U,w,h){
 const s=sc(),k=h/(2*Math.tan(fov/2));
 function col(v){let z=dot(v,F);return [w*.5*z+k*dot(v,R),h*.5*z-k*dot(v,U),0,z]}
 const ink=[];
 D.walls[s.room].forEach((face,i)=>{
  const svg=$('wallLayer').children[i];if(!svg)return;
  const [ax,az]=face.a,[bx,bz]=face.b;
  const origin=[ax-s.cam[0],face.h-s.cam[1],az-s.cam[2]];
  const right=[(bx-ax)/face.width,0,(bz-az)/face.width],down=[0,-face.h/face.height,0];
  const m=[...col(right),...col(down),0,0,1,0,...col(origin)];
  svg.style.transform='matrix3d('+m.join(',')+')';
  if(svg.style.visibility!=='hidden'){
   for(const line of face.lines){
    const points=[[line.x,line.y-line.size],[line.x+line.width,line.y-line.size],[line.x,line.y+line.size*.2],[line.x+line.width,line.y+line.size*.2]].map(([u,v])=>{
     const depth=m[3]*u+m[7]*v+m[15];
     return depth>.12?[(m[0]*u+m[4]*v+m[12])/depth,(m[1]*u+m[5]*v+m[13])/depth]:null
    });
    if(points.every(Boolean))ink.push([Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))])
   }
  }
  svg.style.display=(bx-ax)*(s.cam[2]-az)-(bz-az)*(s.cam[0]-ax)>0?'none':'block'
 });
 // Keep the small wall marker below the actual projected line boxes even
 // at the far station and the widest field of view.
 for(const marker of hot.children){
  if(marker.hasAttribute('data-out'))continue;
  const x=parseFloat(marker.style.left);let y=parseFloat(marker.style.top);
  for(const rect of ink)if(x+13>rect[0]&&x-13<rect[2]&&y+13>rect[1]&&y-13<rect[3])y=rect[3]+15;
  marker.style.top=y+'px';if(y>h-28)marker.setAttribute('data-out','')
 }
 s.links.forEach((link,i)=>{
  const btn=$('paths').children[i];if(!btn)return;
  const v=link.point.map((n,j)=>n-s.cam[j]),[xx,yy,,z]=col(v);
  const x=xx/z,y=yy/z,off=z<=.01||x<38||x>w-38||y<65||y>h-63;
  btn.dataset.offscreen=String(off);btn.classList.toggle('bearing',off);
  const bearing=Math.atan2(dot(v,R),dot(v,F));const direction=Math.abs(bearing)>.65?(bearing>0?'→':'←'):(dot(v,U)<0?'↓':'↑');
  btn.querySelector('b').style.rotate=({ '→':90,'←':-90,'↓':180,'↑':0 }[direction])+'deg';
  btn.style.left=(off?(Math.abs(bearing)>.65?(bearing>0?w-40:40):w/2):x)+'px';
  btn.style.top=(off?(Math.abs(bearing)>.65?h*.61:(dot(v,U)<0?h-74:80)):y)+'px';
  const name=link.kind==='exit'?'出口 · '+D.rooms.find(r=>r.id===D.scenes.find(n=>n.id===link.to).room).title:link.label;
  btn.title=(off?'转向':'前往')+name;
  if(!off){
   const len=Math.hypot(v[0],v[2]),fx=v[0]/len,fz=v[2]/len;
   const corners=[[-.26,-.12],[0,.29],[.26,-.12],[.16,-.19],[0,.055],[-.16,-.19]];
   const projected=corners.map(([u,t])=>{const q=col([v[0]+fz*u+fx*t,v[1],v[2]-fx*u+fz*t]);return (q[0]/q[3]-x)+','+(q[1]/q[3]-y)});
   btn.querySelector('polygon').setAttribute('points',projected.join(' '));
  }
 });
 wallInk=ink;
 if(allowed()&&(route.status==='following'||step>0&&step<4)){
  if(Date.now()>=placementAt){placementAt=Date.now()+34;updateHelp()}else schedule(placementAt)
 }
}
function travel(link,turnOnly=false){
 if(moving)return;moving=true;const startScene=sc(),v=link.point.map((n,i)=>n-startScene.cam[i]);
 const angle=Math.atan2(v[0],v[2]),dy=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
 const y0=yaw,p0=pitch,f0=fov,look=Math.atan2(v[1],Math.hypot(v[0],v[2]));
 const duration=reduced()?0:turnOnly?340:680,start=performance.now(),token=++cameraToken;
 function frame(now){
  if(token!==cameraToken||sc()!==startScene||!viewActive){moving=false;return}
  const t=duration?Math.min(1,(now-start)/duration):1,rot=Math.min(1,t/(turnOnly?1:.62)),smooth=rot*rot*(3-2*rot);
  yaw=y0+dy*smooth;pitch=p0+((turnOnly?look:Math.max(-.22,look))-p0)*smooth;
  if(!turnOnly)fov=f0-(7*rad)*Math.max(0,(t-.62)/.38);
  render();if(t<1)return requestAnimationFrame(frame);
  moving=false;if(turnOnly){updateHelp();return}
  fov=f0;setScene(D.scenes.findIndex(s=>s.id===link.to),false,link.kind);

 }frame(start);
}

$('enter').onclick=enter;$('exit').onclick=end;const closeDrawer=()=>{if($('drawer').dataset.kind==='citation')return returnCitation();const dialog=$('drawer');if(reduced())return dialog.close();if(dialog.dataset.closing)return;dialog.dataset.closing='1';dialog.animate([{opacity:1},{opacity:0,transform:['photo','portrait'].includes(dialog.dataset.kind)?'translateY(4px)':'translateX(10px)'}],{duration:115}).finished.then(()=>{delete dialog.dataset.closing;dialog.close()})};$('closeDialog').onclick=closeDrawer;$('drawer').oncancel=e=>{e.preventDefault();closeDrawer()};$('directory').onclick=()=>catalog('room');$('archive').onclick=()=>catalog('archive');$('tour').onclick=()=>routePanel();$('zoomIn').onclick=()=>zoom(-8);$('zoomOut').onclick=()=>zoom(8);$('reset').onclick=()=>{cameraToken++;yaw=pitch=0;fov=63*rad;render()};$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>announce('浏览器不支持全屏'))};})();
