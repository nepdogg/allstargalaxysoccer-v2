export function embedURL(value){try{const u=new URL(value);const h=u.hostname.replace(/^(www\.|m\.)/,'');if(!['youtube.com','youtu.be','youtube-nocookie.com'].includes(h))return '';const id=h==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v')||u.pathname.match(/^\/(shorts|live|embed)\/([^/]+)/)?.[2];const list=u.searchParams.get('list');if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1&fs=1'+(list?'&list='+encodeURIComponent(list):'');if(list)return 'https://www.youtube.com/embed?listType=playlist&list='+encodeURIComponent(list)+'&autoplay=1&fs=1';}catch{}return ''}
let dialog, previousFocus, previousOverflow, ytPlayer;
let apiPromise;
function youtubeAPI(){if(window.YT?.Player)return Promise.resolve(window.YT);if(!apiPromise)apiPromise=new Promise((resolve,reject)=>{const old=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{old?.();resolve(window.YT)};const script=document.createElement("script");script.src="https://www.youtube.com/iframe_api";script.onerror=reject;document.head.append(script);});return apiPromise;}
function stopPlayer(){try{ytPlayer?.destroy()}catch{}ytPlayer=null;}
export function openMedia(url,title='Media Player',options={}) {
 const src=embedURL(url); if(!src)return false;
 if(!dialog){
  dialog=document.createElement('dialog');dialog.className='ag-player';dialog.setAttribute('aria-label','Media player');
  dialog.innerHTML='<header><button type="button" class="ag-back">← Return</button><strong></strong><a target="_blank" rel="noopener">Open on YouTube ↗</a><button type="button" class="ag-close" aria-label="Close player">×</button></header><nav class="ag-categories"></nav><div class="ag-body"><div class="ag-screen"></div><aside class="ag-library"></aside></div><footer class="ag-options" aria-label="Available videos"></footer>';
  document.body.append(dialog);
  dialog.querySelector('.ag-back').onclick=dialog.querySelector('.ag-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(dialog.open)return;stopPlayer();dialog.querySelector('.ag-screen').replaceChildren();dialog.querySelector('.ag-options').replaceChildren();document.body.style.overflow=previousOverflow||'';previousFocus?.focus({preventScroll:true});});
 }
 const show=(value,label,onEnd)=>{const embed=embedURL(value);if(!embed)return;dialog.querySelector('strong').textContent=[title,label].filter(Boolean).join(' — ');dialog.querySelector('a').href=value;stopPlayer();const frame=document.createElement('iframe');frame.src=embed+"&enablejsapi=1&origin="+encodeURIComponent(location.origin);frame.title=label||title;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;dialog.querySelector('.ag-screen').replaceChildren(frame);if(onEnd)youtubeAPI().then(YT=>{if(!frame.isConnected||!dialog.open)return;ytPlayer=new YT.Player(frame,{events:{onStateChange:e=>{if(e.data===0&&frame.isConnected&&dialog.open)onEnd(e.target);}}});}).catch(()=>{});for(const b of dialog.querySelectorAll('[data-video]'))b.setAttribute('aria-pressed',String(b.dataset.video===value));};
 dialog.querySelector('.ag-back').textContent=options.returnLabel||'← Return to Media';
 const footer=dialog.querySelector('.ag-options');footer.replaceChildren();
 const cats=dialog.querySelector(".ag-categories"),side=dialog.querySelector(".ag-library");cats.replaceChildren();side.replaceChildren();cats.hidden=side.hidden=!options.groups?.length;
 if(options.groups?.length){
 const groups=options.groups;let gi=options.groupIndex||0,filter="",index=0,queue=[];
 const button=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;};
 const select=(i)=>{if(!queue[i])return;index=i;const x=queue[i];show(x.url,x.label,player=>{if(new URL(x.url).searchParams.has("list")&&player.getPlaylistIndex()<(player.getPlaylist()||[]).length-1)return;if(queue[index+1])select(index+1);});renderList();};
 const renderList=()=>{side.replaceChildren();const heading=document.createElement("strong");heading.textContent="VIDEO LIBRARY";side.append(heading);const seasons=[...new Set(groups[gi].items.map(x=>x.season).filter(Boolean))];if(seasons.length>1){const picker=document.createElement("select");picker.setAttribute("aria-label","Filter by season");for(const s of ["",...seasons]){const o=document.createElement("option");o.value=s;o.textContent=s||"All seasons";picker.append(o);}picker.value=filter;picker.onchange=()=>{filter=picker.value;load();};side.append(picker);}const controls=document.createElement("div");const prev=button("← Previous",()=>select(index-1)),next=button("Next →",()=>select(index+1));prev.disabled=index===0;next.disabled=index>=queue.length-1;controls.append(prev,next);side.append(controls);queue.forEach((x,i)=>{const b=button(x.label,()=>select(i));b.setAttribute("aria-pressed",String(i===index));side.append(b);});};
 const load=()=>{queue=groups[gi].items.filter(x=>!filter||x.season===filter);for(const [i,b] of [...cats.children].entries())b.setAttribute("aria-pressed",String(i===gi));select(0);};
 groups.forEach((g,i)=>cats.append(button(g.label,()=>{gi=i;filter="";load();})));load();
 } else for(const item of options.items||[]){if(!embedURL(item.url))continue;const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.video=item.url;b.onclick=()=>show(item.url,item.label);footer.append(b);}
 if(options.shuffle){const b=document.createElement('button');b.type='button';b.className='ag-shuffle-again';b.textContent='✦ Shuffle Again';b.onclick=options.shuffle;footer.append(b);}
 footer.hidden=!footer.children.length;if(!options.groups?.length)show(url,options.items?.find(x=>x.url===url)?.label);
 if(!dialog.open){previousFocus=options.returnFocus||document.activeElement;previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();}return true;
}
