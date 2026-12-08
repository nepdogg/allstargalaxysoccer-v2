/* V4.13 — isolated Media Center. Published master content only. */
const root = document.querySelector('#page-content');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const published = x => !['hidden','inactive','draft','archived','retired'].includes(String(x.status || 'published').toLowerCase());
const url = v => {try {const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}};
const asset = v => v && !/^(https?:|assets\/)/i.test(v) ? 'assets/'+v : v;
const fallback='assets/images/generated/media-card-background.png';
const thumb = v => {try{const u=new URL(v);const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');return /^[\w-]{11}$/.test(id||'')?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':'';}catch{return '';}};
const link = (label,v) => url(v)?`<a href="${esc(url(v))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:`<span class="mc-unavailable">${esc(label)} · Coming soon</span>`;
const card = (title,subtitle,image,links) => `<article class="mc-card"><div class="mc-image"><img loading="lazy" src="${esc(image||fallback)}" alt=""></div><div class="mc-info"><h3>${esc(title)}</h3><p>${esc(subtitle)}</p><div class="mc-links">${links}</div></div></article>`;
const order = (a,b)=>(Number(a.order)||0)-(Number(b.order)||0);
const seasonRank = s => {const m=String(s).match(/(\d{4})/);return (m?Number(m[1])*10:0)+({winter:1,spring:2,summer:3,fall:4,autumn:4}[String(s).split(' ')[0].toLowerCase()]||0);};
function rail(id,title,graphic,items){return `<section class="mc-section" id="${id}"><h2><img src="assets/images/titles/section-titles/${graphic}" alt="${esc(title)}"></h2><div class="mc-controls"><button type="button" data-step="-1" aria-label="Previous ${esc(title)}">‹</button><span class="mc-position" aria-live="polite">${items.length} items</span><button type="button" data-step="1" aria-label="Next ${esc(title)}">›</button></div><div class="mc-track" tabindex="0" aria-label="${esc(title)} carousel">${items.join('')||'<p class="mc-empty">No published items yet.</p>'}</div></section>`;}
async function init(){
 const response=await fetch('data/master-content.json',{cache:'no-store'});if(!response.ok)throw Error('Content unavailable');const d=await response.json();
 const games=(d.games||[]).filter(published).sort((a,b)=>seasonRank(b.season)-seasonRank(a.season)||Number(b.gameNumber||0)-Number(a.gameNumber||0)||order(b,a));
 const latest=games.filter(g=>g.group==='latest'&&g.season===games.find(x=>x.group==='latest')?.season);
 const playlists=(d.playlists||[]).filter(published).sort(order);
 const seasons=(d.seasons||[]).filter(published).sort((a,b)=>seasonRank(b.title)-seasonRank(a.title)||order(a,b));
 const awards=(d.gameAwards||[]).filter(published).sort(order);
 const playlistCard=p=>card(p.title,p.description,asset(p.cardImage),link('Watch collection',p.url));
 root.innerHTML=rail('latest-games','Latest Games','media-latest-games-title.png',latest.map(g=>card('Allstar Galaxy vs '+g.opponent,`${g.season} • Game ${g.gameNumber} • ${g.result||''}`,asset(g.cardImage)||thumb(g.fullMatch),link('Full Match',g.fullMatch)+link('Highlights',g.highlights)+link('Slideshow',g.slideshow))))+
 rail('game-awards','Game Awards','media-game-awards-title.png',awards.map(a=>card(a.awardType,[a.playerSnapshot?.name,a.gameSnapshot?.opponent?'vs '+a.gameSnapshot.opponent:''].filter(Boolean).join(' • '),thumb(a.videoUrl),link('Watch award',a.videoUrl))))+
 rail('game-archive','Game Archive','media-game-archive-title.png',seasons.map(s=>card(s.title,s.league||s.subtitle,asset(s.cardImage),link('Full Matches',s.fullMatches)+link('Highlights',s.highlights)+link('Slideshows',s.slideshows))))+
 rail('best-of','Best Of Galaxy','homepage-bestof-title.png',playlists.filter(p=>p.locations?.includes('home-best')).map(playlistCard))+
 rail('complete-archive','Complete Archive','media-media-center-title.png',playlists.filter(p=>p.locations?.some(x=>['media-archive','season-archive','latest-season-playlists'].includes(x))).map(playlistCard));
 root.querySelectorAll('.mc-image img').forEach(img=>img.addEventListener('error',()=>{if(!img.src.endsWith(fallback))img.src=fallback;},{once:true}));
 root.querySelectorAll('.mc-section').forEach(section=>{const track=section.querySelector('.mc-track'),buttons=[...section.querySelectorAll('button[data-step]')],cards=[...track.querySelectorAll('.mc-card')],position=section.querySelector('.mc-position');const update=()=>{const max=track.scrollWidth-track.clientWidth;buttons[0].disabled=track.scrollLeft<2;buttons[1].disabled=track.scrollLeft>=max-2;const first=cards.findIndex(c=>c.offsetLeft+c.offsetWidth>track.scrollLeft+2);position.textContent=cards.length?`${Math.max(1,first+1)} / ${cards.length}`:'0 items';};buttons.forEach(b=>b.addEventListener('click',()=>{const step=(cards[1]?.offsetLeft-cards[0]?.offsetLeft)||track.clientWidth;track.scrollBy({left:Number(b.dataset.step)*step,behavior:'smooth'});}));track.addEventListener('scroll',update,{passive:true});new ResizeObserver(update).observe(track);update();});
 const aliases={'best-of-galaxy':'best-of','galaxy-archive':'complete-archive'};const hash=location.hash.slice(1);if(hash)document.getElementById(aliases[hash]||hash)?.scrollIntoView();
}
init().catch(()=>{root.innerHTML='<section class="placeholder-panel"><h1>Media Center</h1><p>Unable to load media. Please refresh or open the site through GitHub Pages.</p></section>';});
