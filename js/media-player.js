export function embedURL(value){try{const u=new URL(value);const h=u.hostname.replace(/^(www\.|m\.)/,'');if(!['youtube.com','youtu.be','youtube-nocookie.com'].includes(h))return '';const id=h==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v')||u.pathname.match(/^\/(shorts|live|embed)\/([^/]+)/)?.[2];const list=u.searchParams.get('list');if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1&fs=1'+(list?'&list='+encodeURIComponent(list):'');if(list)return 'https://www.youtube.com/embed?listType=playlist&list='+encodeURIComponent(list)+'&autoplay=1&fs=1';}catch{}return ''}
let dialog, previousFocus, previousOverflow;
export function openMedia(url,title='Media Player',options={}) {
 const src=embedURL(url); if(!src)return false;
 if(!dialog){
  dialog=document.createElement('dialog');dialog.className='ag-player';dialog.setAttribute('aria-label','Media player');
  dialog.innerHTML='<header><button type="button" class="ag-back">← Return</button><strong></strong><a target="_blank" rel="noopener">Open on YouTube ↗</a><button type="button" class="ag-close" aria-label="Close player">×</button></header><div class="ag-screen"></div><footer class="ag-options" aria-label="Available videos"></footer>';
  document.body.append(dialog);
  dialog.querySelector('.ag-back').onclick=dialog.querySelector('.ag-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(dialog.open)return;dialog.querySelector('.ag-screen').replaceChildren();dialog.querySelector('.ag-options').replaceChildren();document.body.style.overflow=previousOverflow||'';previousFocus?.focus({preventScroll:true});});
 }
 const show=(value,label)=>{const embed=embedURL(value);if(!embed)return;dialog.querySelector('strong').textContent=[title,label].filter(Boolean).join(' — ');dialog.querySelector('a').href=value;const frame=document.createElement('iframe');frame.src=embed;frame.title=label||title;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;dialog.querySelector('.ag-screen').replaceChildren(frame);for(const b of dialog.querySelectorAll('[data-video]'))b.setAttribute('aria-pressed',String(b.dataset.video===value));};
 dialog.querySelector('.ag-back').textContent=options.returnLabel||'← Return to Media';
 const footer=dialog.querySelector('.ag-options');footer.replaceChildren();
 for(const item of options.items||[]){if(!embedURL(item.url))continue;const b=document.createElement('button');b.type='button';b.textContent=item.label;b.dataset.video=item.url;b.onclick=()=>show(item.url,item.label);footer.append(b);}
 if(options.shuffle){const b=document.createElement('button');b.type='button';b.className='ag-shuffle-again';b.textContent='✦ Shuffle Again';b.onclick=options.shuffle;footer.append(b);}
 footer.hidden=!footer.children.length;show(url,options.items?.find(x=>x.url===url)?.label);
 if(!dialog.open){previousFocus=document.activeElement;previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();}return true;
}
