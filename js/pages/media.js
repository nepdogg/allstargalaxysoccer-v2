/* V4.14 — isolated Media Center. Published master content only. */
const root = document.querySelector('#page-content');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const published = x => !['hidden','inactive','draft','archived','retired'].includes(String(x.status || 'published').toLowerCase());
const url = v => {try {const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}};
const asset = v => v && !/^(https?:|assets\/)/i.test(v) ? 'assets/'+v.replace(/^images\//,'images/').replace(/^generated\//,'images/generated/') : v;
const fallback='assets/images/generated/media-card-background.png';
const thumb = v => {try{const u=new URL(v);const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');return /^[\w-]{11}$/.test(id||'')?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':'';}catch{return '';}};
const link = (label,v) => url(v)?`<a href="${esc(url(v))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:`<span class="mc-unavailable">${esc(label)} · Coming soon</span>`;
const dialogs=[];
const card = (title,subtitle,image,links,kind='playlist',meta={}) => {
 const id=dialogs.push({title,subtitle,image,links})-1;
 const count=(links.match(/<a /g)||[]).length;
 const visual=`<div class="mc-image"><img loading="lazy" src="${esc(image||fallback)}" alt="">${kind==='game'?`<span class="mc-count">▶ ${count} VIDEOS</span>`:''}</div>`;
 const footer=kind==='game'?`<div class="mc-game-footer"><div>${esc(meta.season)}<strong>GAME ${esc(String(meta.number).padStart(2,'0'))}</strong></div><div><strong>ALLSTAR GALAXY</strong>VS ${esc(meta.opponent)}</div><div><strong>${esc(meta.result||'—')}</strong></div></div>`:`<div class="mc-title"><strong>${esc(title)}</strong>${kind==='award'?`<small>${esc(subtitle)}</small>`:''}</div>`;
 return `<button type="button" class="mc-card mc-${kind}" data-dialog="${id}" aria-label="Open ${esc(title)}">${visual}${kind==='season'?'<div class="mc-season-actions">▶ FULL MATCHES　 ▣ HIGHLIGHTS　 ▧ SLIDESHOWS</div>':''}${footer}</button>`;
};
const order = (a,b)=>(Number(a.order)||0)-(Number(b.order)||0);
const seasonRank = s => {const m=String(s).match(/(\d{4})/);return (m?Number(m[1])*10:0)+({winter:1,spring:2,summer:3,fall:4,autumn:4}[String(s).split(' ')[0].toLowerCase()]||0);};
function rail(id,title,graphic,items){return `<section class="mc-section" id="${id}"><h2><img src="assets/images/titles/section-titles/${graphic}" alt="${esc(title)}"></h2><div class="mc-controls"><button type="button" data-step="-1" aria-label="Previous ${esc(title)}">‹</button><span class="mc-position" aria-live="polite">${items.length} items</span><button type="button" data-step="1" aria-label="Next ${esc(title)}">›</button></div><div class="mc-track" tabindex="0" aria-label="${esc(title)} carousel">${items.join('')||'<p class="mc-empty">No published items yet.</p>'}</div></section>`;}
async function init(){
 const response=await fetch('data/master-content.json',{cache:'no-store'});if(!response.ok)throw Error('Content unavailable');const d=await response.json();
 const games=(d.games||[]).filter(published).sort((a,b)=>seasonRank(b.season)-seasonRank(a.season)||Number(b.gameNumber||0)-Number(a.gameNumber||0)||order(b,a));
 const latest=games.filter(g=>g.group==='latest');
 const playlists=(d.playlists||[]).filter(published).sort(order);
 const seasons=(d.seasons||[]).filter(published).sort((a,b)=>seasonRank(b.title)-seasonRank(a.title)||order(a,b));
 const awards=(d.gameAwards||[]).filter(published).sort(order);
 const playlistCard=p=>card(p.title,p.description,asset(p.cardImage),link('Watch collection',p.url));
 root.innerHTML=rail('latest-games','Latest Games','media-latest-games-title.png',latest.map(g=>card('Allstar Galaxy vs '+g.opponent,`${g.season} • Game ${g.gameNumber} • ${g.result||''}`,asset(g.cardImage)||thumb(g.fullMatch)||fallback,link('Full Match',g.fullMatch)+link('Highlights',g.highlights)+link('Slideshow',g.slideshow)+awards.filter(a=>a.gameId===g.id).map(a=>link(a.awardType,a.videoUrl)).join(''),'game',{season:g.season,number:g.gameNumber,opponent:g.opponent,result:g.result})))+
 rail('game-awards','Game Awards','media-game-awards-title.png',awards.map(a=>card(a.awardType,[a.playerSnapshot?.name,a.gameSnapshot?.opponent?'vs '+a.gameSnapshot.opponent:''].filter(Boolean).join(' • '),thumb(a.videoUrl),link('Watch award',a.videoUrl),'award')))+
 rail('game-archive','Game Archive','media-game-archive-title.png',seasons.map(s=>card(s.title,s.league||s.subtitle,asset(s.cardImage),link('Full Matches',s.fullMatches)+link('Highlights',s.highlights)+link('Slideshows',s.slideshows),'season')))+
 rail('best-of','Best Of Galaxy','homepage-bestof-title.png',playlists.filter(p=>p.locations?.includes('home-best')).map(playlistCard))+
 rail('complete-archive','Complete Archive','media-media-center-title.png',playlists.filter(p=>p.locations?.some(x=>['media-archive','season-archive','latest-season-playlists'].includes(x))).map(playlistCard));
 root.querySelectorAll('.mc-image img').forEach(img=>img.addEventListener('error',()=>{if(!img.src.endsWith(fallback))img.src=fallback;},{once:true}));
 const modal=document.createElement('dialog');modal.className='mc-modal';modal.innerHTML='<div class="mc-modal-inner"><button class="mc-close" aria-label="Close">×</button><div class="mc-modal-content"></div></div>';document.body.append(modal);
 let opener;modal.querySelector('.mc-close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});modal.addEventListener('close',()=>opener?.focus());
 root.addEventListener('click',e=>{const button=e.target.closest('[data-dialog]');if(!button)return;const d=dialogs[Number(button.dataset.dialog)];opener=button;modal.querySelector('.mc-modal-content').innerHTML=`<h2>${esc(d.title)}</h2><p>${esc(d.subtitle)}</p><div class="mc-links">${d.links}</div>`;modal.showModal();});
 root.querySelectorAll('.mc-section').forEach(section=>{const track=section.querySelector('.mc-track'),buttons=[...section.querySelectorAll('button[data-step]')],cards=[...track.querySelectorAll('.mc-card')],position=section.querySelector('.mc-position');let index=0;const update=()=>{const width=track.clientWidth;const center=track.scrollLeft+width/2;index=cards.reduce((best,c,i)=>Math.abs(c.offsetLeft+c.offsetWidth/2-center)<Math.abs(cards[best].offsetLeft+cards[best].offsetWidth/2-center)?i:best,0);position.textContent=cards.length?`${index+1} / ${cards.length}`:'0 items';buttons.forEach(b=>b.disabled=cards.length<2);};const go=i=>{if(!cards.length)return;const c=cards[(i+cards.length)%cards.length];track.scrollTo({left:c.offsetLeft+c.offsetWidth/2-track.clientWidth/2,behavior:'smooth'});};buttons.forEach(b=>b.addEventListener('click',()=>go(index+Number(b.dataset.step))));track.addEventListener('scroll',update,{passive:true});track.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1));}});new ResizeObserver(update).observe(track);update();});
 const aliases={'best-of-galaxy':'best-of','galaxy-archive':'complete-archive'};const hash=location.hash.slice(1);if(hash)document.getElementById(aliases[hash]||hash)?.scrollIntoView();
}
init().catch(()=>{root.innerHTML='<section class="placeholder-panel"><h1>Media Center</h1><p>Unable to load media. Please refresh or open the site through GitHub Pages.</p></section>';});
