/* The board and endpaper are binding elements. Numbered plates are the Word export. */
(()=>{
 const root=document.createElement('dialog');root.id='reader';root.setAttribute('aria-label','校史电子书');document.body.append(root);
 const icon=k=>'<svg aria-hidden="true" class="icon"><use href="#i-'+k+'"/></svg>';
 root.innerHTML=`<header class="book-head"><button data-act="close">${icon('back')}返回展览</button><h2>长春理工大学校史</h2><button data-act="shelf" aria-expanded="false">${icon('inspect')}检索</button></header>
 <main class="reading-table"><div class="volume"><div class="book-block"><div class="bound-book"></div></div><nav class="edge-tabs" aria-label="书侧索引"><button data-group="chapter">篇章</button><button data-group="appendix">附录</button><button data-group="marks">书签</button></nav><button class="ribbon" data-act="mark" title="添加或移除本页书签" aria-label="添加或移除本页书签"></button></div><div class="flat-page" hidden></div></main>
 <aside class="book-shelf" hidden><div class="shelf-title"><h3>书内检索</h3><button data-act="dismiss" aria-label="关闭索引">${icon('close')}</button></div><label class="search-field">${icon('inspect')}<input type="search" placeholder="检索人名、年份或词句" aria-label="检索全书"></label><div class="book-results"></div><div class="book-toc"></div><div class="book-marks"></div></aside>
 <footer class="book-foot"><button data-act="cover">合上封面</button><div class="folio-controls"><button data-act="prev" aria-label="上一页">${icon('back')}</button><label><input class="folio" type="number" min="1" max="51" aria-label="跳转页码"> / 51</label><button data-act="next" aria-label="下一页">${icon('right')}</button></div><div><button data-act="zoom">放大</button><button data-act="refs">引文</button><button data-act="return" hidden>返回引文</button></div></footer><div class="ref-list" hidden></div>`;
 const q=s=>root.querySelector(s),desk=q('.reading-table'),shelf=q('.book-shelf'),refs=q('.ref-list');
 const help=document.createElement('details');help.className='light-manual';
 const summary=document.createElement('summary');summary.textContent='阅读帮助';help.append(summary);
 for(const [key,value] of Object.entries(JSON.parse(document.getElementById('lightCopy').textContent))){
  if(key.startsWith('book.')){const line=document.createElement('p');line.textContent=value;help.append(line)}
 }
 shelf.append(help);
 const wide=()=>matchMedia('(min-width:850px)').matches,quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 let book,flip,leaves=[],page=0,engineIndex=0,zoom=1,history=[],marks=[],pending,group='';
 function get(k,v){try{return JSON.parse(localStorage.getItem('history4:'+k))??v}catch{return v}}
 function save(k,v){try{localStorage.setItem('history4:'+k,JSON.stringify(v))}catch{}}
 function button(label,act,num){const b=document.createElement('button');b.textContent=label;b.dataset.act=act;b.dataset.num=num;return b}
 function dismiss(){shelf.hidden=true;refs.hidden=true;q('[data-act=shelf]').setAttribute('aria-expanded','false');group=''}
 function nearby(index){
  for(let i=Math.max(1,index-2);i<=Math.min(51,index+3);i++){
   const img=leaves[i].querySelector('img');if(!img.hasAttribute('src'))img.src=book.pages[i-1].image
  }
 }
 function updateFlat(){
  const flat=q('.flat-page');flat.hidden=zoom===1;root.classList.toggle('flat',zoom!==1);
  if(zoom===1){flat.replaceChildren();return}
  const img=new Image();img.alt='原书第 '+(page+1)+' 页';img.src=book.pages[page].image;flat.replaceChildren(img);flat.scrollTo(0,0)
 }
 function status(index,focusPage){
  engineIndex=index;nearby(index);const board=index===0||index>=53;
  page=focusPage??Math.max(0,Math.min(50,index-1));
  if(!board){save('position',page);save('opened',true)}
  root.dataset.board=index===0?'front':index>=53?'back':'open';
  const t=page/50;root.style.setProperty('--left-stack',(1+6*t)+'px');root.style.setProperty('--right-stack',(7-6*t)+'px');
  q('.folio').value=page+1;q('[data-act=prev]').disabled=index===0;q('[data-act=next]').disabled=index>=53;
  q('[data-act=cover]').textContent=board?'开卷':'合上封面';q('[data-act=zoom]').disabled=board;q('[data-act=refs]').disabled=board;
  q('.ribbon').hidden=board;q('.ribbon').classList.toggle('marked',marks.includes(page));q('.ribbon').setAttribute('aria-pressed',String(marks.includes(page)));
  q('[data-act=return]').hidden=!history.length;refs.hidden=true;updateFlat()
 }
 let jumpTicket=0;
 async function jump(n){
  const ticket=++jumpTicket;root.setAttribute('aria-busy','true');
  n=Math.max(0,Math.min(50,Math.floor(Number(n)||0)));save('position',n);save('opened',true);nearby(n+1);await Promise.all(leaves.slice(Math.max(1,n),Math.min(52,n+3)).map(leaf=>leaf.querySelector("img").decode().catch(()=>{})));if(ticket!==jumpTicket||!root.open)return;flip.turnToPage(n+1);status(flip.getCurrentPageIndex(),n);dismiss();root.removeAttribute('aria-busy')
 }
 function turn(dir){
  ++jumpTicket;root.removeAttribute('aria-busy');
  if(zoom!==1){jump(page+dir);return}
  if(quiet()){dir>0?flip.turnToNextPage():flip.turnToPrevPage();return}
  dir>0?flip.flipNext('bottom'):flip.flipPrev('bottom')
 }
 function mount(){
  const host=q('.bound-book');
  for(let i=0;i<54;i++){
   const leaf=document.createElement('div');leaf.className='leaf';
   if(i===0||i===53){leaf.classList.add('cloth');leaf.dataset.density='hard';leaf.innerHTML=i===0?
    '<div class="foil"><small>长春理工大学</small><h1>校史</h1><p>1958 — 2026</p><span>文史再订本</span></div><div class="cover-tooling" aria-hidden="true"></div>':'<div class="back-stamp">长春理工大学校史</div>'}
   else if(i===52){leaf.classList.add('endpaper')}
   else{const img=new Image();img.alt='原书第 '+i+' 页';img.draggable=false;leaf.append(img)}
   leaves.push(leaf);host.append(leaf)
  }
  const start=get('opened',false)||get('position',0)>0?Math.min(51,get('position',0)+1):0;
  nearby(start);
  flip=new St.PageFlip(host,{width:413,height:583,size:'stretch',minWidth:245,maxWidth:760,minHeight:180,maxHeight:1080,autoSize:false,usePortrait:true,showCover:true,startPage:start,flippingTime:680,maxShadowOpacity:.32,drawShadow:true,showPageCorners:true,mobileScrollSupport:false,swipeDistance:36});
  flip.on('flip',e=>status(e.data));flip.on('changeState',e=>{root.dataset.motion=e.data});
  flip.on('init',()=>status(flip.getCurrentPageIndex(),Math.max(0,start-1)));flip.loadFromHTML(leaves);status(start)
 }
 function find(){
  const word=q('[type=search]').value.trim(),wrap=q('.book-results');wrap.replaceChildren();if(!word)return;
  book.pages.forEach((v,i)=>{const pos=v.text.indexOf(word);if(pos>=0)wrap.append(button('第 '+(i+1)+' 页　'+v.text.slice(Math.max(0,pos-6),pos+word.length+12).replace(/[\x00-\x1f]/g,' '),'jump',i))});
  if(!wrap.children.length)wrap.textContent='未找到匹配页'
 }
 function panel(key){
  if(group===key&&!shelf.hidden){dismiss();return}
  group=key;shelf.hidden=false;refs.hidden=true;q('[data-act=shelf]').setAttribute('aria-expanded',String(key==='search'));
  q('.shelf-title h3').textContent={search:'书内检索',chapter:'篇章书签',appendix:'附录与出处',marks:'我的书签'}[key];
  q('.search-field').hidden=q('.book-results').hidden=key!=='search';const toc=q('.book-toc'),own=q('.book-marks');toc.replaceChildren();own.replaceChildren();
  if(key==='search'){q('[type=search]').focus();find()}
  if(key==='chapter'||key==='appendix')for(const [title,n] of book.headings){if((/^(附录|参考文献|影像出处)/.test(title))===(key==='appendix'))toc.append(button(title,'jump',n))}
  if(key==='marks'){own.append(button(marks.includes(page)?'移除本页书签':'收藏当前页','mark',page));for(const n of marks)own.append(button('第 '+(n+1)+' 页','jump',n))}
 }
 function closeReader(){
  if(root.dataset.closing)return;
  ++jumpTicket;root.removeAttribute('aria-busy');
  if(quiet()){root.close();return}
  root.dataset.closing='1';
  root.animate([{opacity:1},{opacity:0}],{duration:130,easing:'ease-out'}).finished.then(()=>{delete root.dataset.closing;root.close()})
 }
 root.oncancel=e=>{e.preventDefault();closeReader()};
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;if(b.dataset.group){panel(b.dataset.group);return}
  switch(b.dataset.act){
   case 'close':closeReader();break;case 'dismiss':dismiss();break;case 'shelf':panel('search');break;
   case 'jump':jump(+b.dataset.num);break;
   case 'mark':marks=marks.includes(page)?marks.filter(n=>n!==page):[...marks,page].sort((a,b)=>a-b);save('marks',marks);status(engineIndex,page);if(group==='marks'){group='';panel('marks')}break;
   case 'prev':turn(-1);break;case 'next':turn(1);break;
   case 'cover':zoom=1;updateFlat();if(engineIndex===0)turn(1);else if(engineIndex>=53)turn(-1);else{flip.turnToPage(1);turn(-1)}break;
   case 'zoom':zoom=zoom===1?1.65:1;b.textContent=zoom===1?'放大':'返回翻书';updateFlat();break;
   case 'refs':{
    if(!refs.hidden){refs.hidden=true;break}dismiss();refs.replaceChildren();const ids=new Set();
    const first=zoom===1?Math.max(0,engineIndex-1):page;
    for(const pg of book.pages.slice(first,first+(wide()&&zoom===1?2:1)))for(const m of pg.text.matchAll(/\[([^\]]{1,100})\]/g))for(const t of m[1].split(/[；;、]/)){const id=t.trim().match(/^\d+/)?.[0];if(id&&book.refs[id]!==undefined)ids.add(id)}
    for(const id of ids)refs.append(button('文献 ['+id+']','ref',book.refs[id]));
    if(!ids.size)refs.textContent='此页没有编号引文。';refs.hidden=false;break}
   case 'ref':history.push(page);jump(+b.dataset.num);break;case 'return':jump(history.pop());break;
  }
 };
 q('[type=search]').oninput=find;q('.folio').onchange=e=>jump(+e.target.value-1);
 root.onkeydown=e=>{if(e.target.matches('input'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}};
 let engineReady;
 function loadEngine(){
  if(window.St?.PageFlip)return Promise.resolve();
  if(!engineReady)engineReady=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='vendor/page-flip-2.0.7.js';
   script.onload=resolve;script.onerror=()=>{engineReady=null;script.remove();reject(new Error('翻页组件加载失败'))};
   document.head.append(script)
  });
  return engineReady
 }
 window.openHistoryBook=async()=>{
  try{await loadEngine()}catch{document.getElementById('status').textContent='翻页组件加载失败，请重试';return}
  if(root.open)return;
  if(!book){const embedded=document.getElementById('bookPayload');
   if(embedded)book=JSON.parse(embedded.textContent);else{pending??=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='book/index.js';s.onload=()=>ok(window.HISTORY_BOOK);s.onerror=()=>{pending=null;fail(Error('电子书索引加载失败'))};document.head.append(s)});try{book=await pending}catch{document.getElementById('status').textContent='电子书索引加载失败，请重试';return}}}
  if(root.open)return;marks=get('marks',[]);dismiss();zoom=1;history=[];root.showModal();if(!flip)mount();else{const focus=page;flip.update();status(flip.getCurrentPageIndex(),focus)}
 };
})();
