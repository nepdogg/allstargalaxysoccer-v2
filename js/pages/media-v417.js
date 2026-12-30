import {openMedia,embedURL} from '../media-player.js?v=419';
const root=document.querySelector('#page-content');
function assetPath(v){v=String(v||'');return /^(https?:|data:|blob:|assets\/)/i.test(v)?v:v.startsWith('generated/')?'assets/images/'+v:'assets/'+v;}
  const esc = (v='') => String(v).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const pngOnlyPath = (value='') => {
    const path = String(value || '').trim();
    if (!path) return '';
    // Admin Preview Website embeds unpublished images as data/blob URLs.
    // They must pass through unchanged instead of being rewritten as .png paths.
    if (/^(data:image\/|blob:|https?:)/i.test(path)) return path;
    const match = path.match(/^([^?#]*)([?#].*)?$/);
    const base = match ? match[1] : path;
    const suffix = match && match[2] ? match[2] : '';
    if (/\.(png)$/i.test(base)) return base.replace(/\.png$/i, '.png') + suffix;
    if (/\.(jpe?g|webp|gif|avif)$/i.test(base)) return base.replace(/\.(jpe?g|webp|gif|avif)$/i, '.png') + suffix;
    return /\.[a-z0-9]+$/i.test(base) ? base + suffix : `${base}.png${suffix}`;
  };
  const versionedAsset = (value='',version='') => {
    const path=assetPath(pngOnlyPath(value));
    if(!path || /^(data:image\/|blob:)/i.test(path))return path;
    if(/[?&]v=/.test(path) || !version)return path;
    return `${path}${path.includes('?')?'&':'?'}v=${encodeURIComponent(version)}`;
  };
  const firstValue = (...values) => values.find(value => String(value || '').trim()) || '';
  const itemImage = (item={}) => pngOnlyPath(firstValue(
    item.image, item.imagePath, item.photo, item.thumbnail, item.flyer,
    item.poster, item.graphic, item.cardImage
  ));
  const firstItemImage = (items=[]) => {
    const source = Array.isArray(items) ? items : [];
    const preferred = source.find(item => isVisible(item) && itemImage(item));
    const fallback = source.find(item => itemImage(item));
    return itemImage(preferred || fallback || {});
  };
  const isVisible = item => item && !['hidden','draft','inactive','archived','retired'].includes(String(item.status||'published').toLowerCase());
  const sortItems = items => [...items].filter(isVisible).sort((a,b)=>(a.order||0)-(b.order||0));
  const seasonRank = value => {
    const text=String(value||'').trim();
    const year=Number((text.match(/\b(19|20)\d{2}\b/)||[])[0])||0;
    const name=text.toLowerCase();
    const part=name.includes('winter')?1:name.includes('spring')?2:name.includes('summer')?3:name.includes('fall')||name.includes('autumn')?4:0;
    return year*10+part;
  };
  const sortLatestGames = items => [...(items||[])].filter(isVisible).filter(g=>g.group==='latest').sort((a,b)=>{
    const seasonDiff=seasonRank(b.season)-seasonRank(a.season);
    if(seasonDiff)return seasonDiff;
    const dateA=Date.parse(a.date||'')||0,dateB=Date.parse(b.date||'')||0;
    if(dateA&&dateB&&dateA!==dateB)return dateA-dateB;
    const gameDiff=(Number(a.gameNumber)||9999)-(Number(b.gameNumber)||9999);
    if(gameDiff)return gameDiff;
    return (Number(a.order)||9999)-(Number(b.order)||9999);
  });
  const linkAttrs = url => url && url !== '#' ? `href="${esc(url)}" target="_blank" rel="noopener"` : 'href="#" class="generated-disabled" aria-disabled="true"';
  function colorFor(data, category) { return data.colors?.[category] || data.colors?.archive || '#f5c542'; }
  function applyGraphicAssets(data){const a=data.assets||{},root=document.documentElement;const set=(n,v)=>{if(v)root.style.setProperty(n,`url("${pngOnlyPath(v)}")`);};set('--home-carousel-background',a.homeCarouselBackground);set('--team-carousel-background',a.teamCarouselBackground);set('--media-carousel-background',a.mediaCarouselBackground);set('--season-carousel-background',a.seasonCarouselBackground);}
  function iconFor(category='archive') {
    const icons={
      goals:'⚽', saves:'✋', assists:'➤', plays:'★', shorts:'S', best:'★',
      archive:'✦', core:'▶', fullMatches:'▶', highlights:'▣', slideshows:'▧'
    };
    return icons[category] || '▶';
  }
  function actionRows(items=[]) {
    return `<div class="generated-action-list">${items.map(item=>{
      const active=item.url && item.url !== '#';
      return `<div class="generated-action-row ${active?'':'is-pending'}" style="--row-accent:${item.color}">
        <span class="generated-action-icon">${item.icon}</span>
        <span class="generated-action-copy"><strong>${esc(item.label)}</strong></span>
      </div>`;
    }).join('')}</div>`;
  }
  function mediaArt(data, title, category, customImage='') {
    const color=colorFor(data,category);
    const length=String(title||'').trim().length;
    const sizeClass=length>28?' is-very-long-title':(length>18?' is-long-title':'');
    return `<div class="generated-playlist-art${sizeClass}" style="--card-accent:${color}">
      <div class="generated-playlist-image" style="background-image:url('${esc(versionedAsset(customImage || data.assets.playlistCardBackground || data.assets.mediaBackground || 'generated/media-card-background.png',data.version))}')"></div>
      <div class="generated-playlist-footer">
        <span class="generated-playlist-footer-icon">${iconFor(category)}</span>
        <span class="generated-playlist-footer-title">${esc(title)}</span>
      </div>
    </div>`;
  }
  function splitGameResult(value){
    const raw=String(value||'').trim();
    if(!raw) return {label:'',score:''};
    const match=raw.match(/^\s*(W|L|D|WIN|LOSS|DRAW)\s*(?:\(([^)]+)\)|[-–—:]?\s*(\d+\s*[-–—]\s*\d+))?\s*$/i);
    if(match){
      const token=match[1].toUpperCase();
      const labels={W:'WIN',L:'LOSS',D:'DRAW',WIN:'WIN',LOSS:'LOSS',DRAW:'DRAW'};
      return {label:labels[token]||token,score:String(match[2]||match[3]||'').trim()};
    }
    return {label:raw,score:''};
  }
  function gameMediaCount(data,g){
    const awards=(data.gameAwards||[]).filter(a=>a && a.status!=='hidden' && String(a.gameId||'')===String(g.id||''));
    const awardTypes=['Goal of the Game','Save of the Game','Assist of the Game','Play of the Game','Player of the Game'];
    const core=[g.fullMatch,g.highlights,g.slideshow].filter(v=>v&&v!=='#').length;
    const awardCount=awardTypes.filter(name=>awards.some(a=>String(a.awardType||'').toLowerCase()===name.toLowerCase() && (a.videoUrl||a.youtubeUrl||a.url))).length;
    return core+awardCount;
  }
  function gameCard(data,g){
    const title=`${g.season || ''} — Game ${String(g.gameNumber||'').padStart(2,'0')}`;
    const result=g.result||'';
    const resultParts=splitGameResult(result);
    const mediaBlue='#20bfff';
    const awards=(data.gameAwards||[]).filter(a=>a && a.status!=='hidden' && String(a.gameId||'')===String(g.id||''));
    const awardUrl=(name)=>{const target=String(name||'').toLowerCase();const match=awards.find(a=>String(a.awardType||'').toLowerCase()===target);return match?.videoUrl||match?.youtubeUrl||match?.url||'';};
    const mediaCount=gameMediaCount(data,g);
    return `<a href="#" class="media-slide media-game-slide generated-game-card simplified-game-card" aria-label="Open ${esc(title)} — ${mediaCount} videos available" data-game-title="${esc(title)}" data-game-opponent="Allstar Galaxy vs ${esc(g.opponent||'Coming Soon')}" data-game-result="${esc(result)}" data-full="${esc(g.fullMatch||'')}" data-highlights="${esc(g.highlights||'')}" data-slideshow="${esc(g.slideshow||'')}" data-goal="${esc(awardUrl('Goal of the Game'))}" data-save="${esc(awardUrl('Save of the Game'))}" data-assist="${esc(awardUrl('Assist of the Game'))}" data-play="${esc(awardUrl('Play of the Game'))}" data-player="${esc(awardUrl('Player of the Game'))}" data-media-count="${mediaCount}">
      <div class="generated-wide-card generated-game-layout" style="--card-accent:${mediaBlue}">
        <section class="generated-wide-visual" style="background-image:url('${esc(versionedAsset(g.cardImage || data.assets.gameCardBackground || data.assets.mediaBackground || 'generated/media-card-background.png',data.version))}')">
          ${g.cardLabel?`<span class="generated-game-label-badge label-${esc(g.cardLabel)}">${esc(({new:'NEW GAME',latest:'LATEST GAME','current-season':'CURRENT SEASON','last-season':'LAST SEASON'}[g.cardLabel]||g.cardLabel).toUpperCase())}</span>`:''}
          <span class="generated-media-indicator" aria-hidden="true"><b>▶</b><em>${mediaCount}</em><small>VIDEOS</small></span>
        </section>
        <section class="generated-wide-actions">${actionRows([{label:'FULL MATCH',icon:'▶',url:g.fullMatch,color:mediaBlue},{label:'HIGHLIGHTS',icon:'▣',url:g.highlights,color:mediaBlue},{label:'SLIDESHOWS',icon:'▧',url:g.slideshow,color:mediaBlue}])}</section>
        <footer class="generated-card-footer generated-game-footer">
          <div class="generated-game-meta-block"><span>${esc(g.season||'UPCOMING SEASON')}</span><strong>GAME ${String(g.gameNumber||'').padStart(2,'0')}</strong></div>
          <div class="generated-game-matchup-block"><strong>ALLSTAR GALAXY</strong><span>VS ${esc(g.opponent||'COMING SOON')}</span></div>
          <div class="generated-game-result-block">${resultParts.label?`<strong>${esc(resultParts.label)}</strong>`:''}${resultParts.score?`<em>${esc(resultParts.score)}</em>`:''}</div>
        </footer>
      </div></a>`;
  }
  function seasonCard(data,s){
    const mediaBlue='#20bfff';
    const rows=[
      {label:'FULL MATCHES',icon:'▶',url:s.fullMatches,color:mediaBlue},
      {label:'HIGHLIGHTS',icon:'▣',url:s.highlights,color:mediaBlue},
      {label:'SLIDESHOWS',icon:'▧',url:s.slideshows,color:mediaBlue}
    ];
    return `<a href="#" class="media-slide season-archive-slide media-game-slide generated-season-card" aria-label="Open ${esc(s.title)} archive" data-game-title="${esc(s.title)} Season Archive" data-game-opponent="Full Matches • Highlights • Slideshows" data-game-result="${esc(s.subtitle||'Season Archive')}" data-full="${esc(s.fullMatches||'')}" data-highlights="${esc(s.highlights||'')}" data-slideshow="${esc(s.slideshows||'')}" data-full-label="▶ Full Matches" data-highlights-label="▣ Highlights" data-slideshow-label="▧ Slideshows">
      <div class="generated-wide-card generated-season-layout" style="--card-accent:${mediaBlue}">
        <section class="generated-wide-visual generated-season-visual" style="background-image:url('${esc(versionedAsset(s.cardImage || data.assets.seasonCardBackground || data.assets.mediaBackground || 'generated/media-card-background.png',data.version))}')"></section>
        <section class="generated-wide-actions">${actionRows(rows)}</section>
        <footer class="generated-card-footer generated-season-footer">${esc(s.title)}</footer>
      </div></a>`;
  }
  function playlistCard(data,p,theme='gold'){
    const accent=theme==='blue'?'#20bfff':'#f5c542';
    const original=data.colors?.[p.category];
    const themed={...data,colors:{...(data.colors||{}),[p.category]:accent,archive:accent}};
    return `<a class="media-slide generated-playlist-card theme-${theme}" ${linkAttrs(p.url)} aria-label="Open ${esc(p.title)} playlist">${mediaArt(themed,p.title,p.category,p.cardImage)}</a>`;
  }


(() => {
  const esc=(v='')=>String(v).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
  const visible=x=>x&&x.status!=='hidden';
  const awardInfo=type=>{
    const key=String(type||'player').toLowerCase().replace(/[^a-z]+/g,'-');
    const map={
      'player-of-the-game':{title:'PLAYER OF THE GAME',icon:'🏆',accent:'#f5c542'},
      'goal-of-the-game':{title:'GOAL OF THE GAME',icon:'⚽',accent:'#ff3b3b'},
      'save-of-the-game':{title:'SAVE OF THE GAME',icon:'✋',accent:'#20bfff'},
      'assist-of-the-game':{title:'ASSIST OF THE GAME',icon:'➤',accent:'#39d675'},
      'play-of-the-game':{title:'PLAY OF THE GAME',icon:'★',accent:'#b45cff'}
    };
    return map[key]||{title:String(type||'GAME AWARD').toUpperCase(),icon:'🏆',accent:'#f5c542'};
  };
  const gameTitle=g=>`${g?.season||'SEASON'} · GAME ${String(g?.gameNumber||'').padStart(2,'0')}`;
  function resolve(data,award){
    const games=data?.games||[], players=data?.players||[];
    const game=games.find(g=>g.id===award.gameId)||games.find(g=>String(g.season)===String(award.season)&&String(g.gameNumber)===String(award.gameNumber))||{};
    const player=players.find(p=>p.id===award.playerId)||players.find(p=>String(p.name).toLowerCase()===String(award.playerName||'').toLowerCase())||{};
    return {game:{...game,...award.gameSnapshot},player:{...player,...award.playerSnapshot}};
  }
  function assetUrl(value,prefix=''){
    const src=String(value||'').trim();
    if(!src||/^(?:https?:|data:|blob:|\/\/|\/)/i.test(src))return src;
    if(src.startsWith('../'))return src;
    return assetPath(src);
  }
  function card(data,award,{preview=false,assetPrefix=''}={}){
    const {game,player}=resolve(data,award), info=awardInfo(award.awardType||award.type);
    const first=player.firstName||String(player.name||'PLAYER').trim().split(/\s+/)[0]||'PLAYER';
    const last=player.lastName||String(player.name||'').trim().split(/\s+/).slice(1).join(' ')||first;
    const photo=assetUrl(player.photo||player.image||award.playerPhoto||data?.assets?.playerSilhouette||data?.assets?.playerPlaceholder||data?.assets?.logo||'generated/allstar-galaxy-logo.png',assetPrefix);
    const opponent=game.opponent||award.opponent||'OPPONENT';
    const href=String(award.videoUrl||award.url||'').trim();
    const tag=preview?'div':'a';
    const attrs=preview?'':` href="#" data-game-title="${esc(gameTitle(game)+' · '+info.title)}" data-game-opponent="${esc('Allstar Galaxy vs '+opponent)}" data-game-result="${esc(game.result||'')}" data-full="${esc(game.fullMatch||'')}" data-highlights="${esc(game.highlights||'')}" data-slideshow="${esc(game.slideshow||'')}" data-award="${esc(href)}" data-award-label="${esc('🏆 '+info.title+' Video')}"`;
    return `<${tag}${attrs} class="game-award-slide media-slide media-game-slide${href?'':' is-pending'}" style="--award-accent:${info.accent}" aria-label="${esc(info.title)} — ${esc(first+' '+last)}">
      <article class="game-award-card">
        <header class="game-award-header"><span class="game-award-icon">${info.icon}</span><strong>${esc(info.title)}</strong></header>
        <div class="game-award-body">
          <div class="game-award-photo"><img src="${esc(photo)}" alt="${esc(first+' '+last)}" loading="lazy"></div>
          <div class="game-award-copy">
            <h3><span>${esc(first)}</span>${esc(last)}</h3>
            <p class="game-award-player-meta">#${esc(player.number||'—')} · ${esc(player.position||'PLAYER')}</p>
            <p class="game-award-game-meta">${esc(gameTitle(game))}</p>
            <p class="game-award-match">ALLSTAR GALAXY<br>VS ${esc(opponent)}</p>
            ${game.result?`<p class="game-award-result">${esc(game.result)}</p>`:''}
            ${href?'<span class="game-award-watch">WATCH AWARD VIDEO ▶</span>':'<span class="game-award-watch is-pending">VIDEO COMING SOON</span>'}
          </div>
        </div>
      </article>
    </${tag}>`;
  }
  function render(data,awards,options={}){
    return [...(awards||[])].filter(visible).sort((a,b)=>(Number(a.order)||9999)-(Number(b.order)||9999)).map(a=>card(data,a,options)).join('');
  }
  window.ASGGameAwards={card,render,resolve,awardInfo};
})();

async function init(){
const r=await fetch("data/master-content.json",{cache:"no-store"});if(!r.ok)throw Error("Content unavailable");const data=await r.json();data.assets||={};for(const k of ["games","seasons","playlists","gameAwards"])data[k]=(data[k]||[]).filter(isVisible);
root.innerHTML="<div class=\"media-legacy media-archive-main\"><section class=\"media-archive-section media-latest-games-section\" id=\"latest-games\">\n<div class=\"media-section-heading\">\n<img alt=\"Latest Games \u2014 Allstar Galaxy\" class=\"media-section-title-graphic\" src=\"assets/images/titles/section-titles/homepage-latest-games-title.png\"/>\n<p>The newest Allstar Galaxy games. Open any card to choose from every available game video.</p>\n</div>\n<div aria-label=\"Latest Allstar Galaxy games carousel\" class=\"carousel media-games-carousel media-latest-games-carousel\">\n<div class=\"carousel-track\" data-generated-source=\"games\"></div>\n<button aria-label=\"Previous game\" class=\"carousel-button prev\">\u2039</button>\n<button aria-label=\"Next game\" class=\"carousel-button next\">\u203a</button>\n<div aria-label=\"Latest games slide navigation\" class=\"carousel-dots\"></div>\n</div>\n<button class=\"legacy-top\" type=\"button\">\u2191 Back to Top</button></section><section class=\"media-archive-section game-awards-section\" id=\"game-awards\">\n<div class=\"media-section-heading game-awards-heading\">\n<img alt=\"Game Awards \u2014 Allstar Galaxy\" class=\"media-section-title-graphic game-awards-title-graphic\" src=\"assets/images/titles/section-titles/media-game-awards-title.png\"/>\n<p>Celebrate the standout player, goal, save, assist, and play from every Allstar Galaxy game.</p>\n</div>\n<div aria-label=\"Allstar Galaxy game awards carousel\" class=\"carousel media-game-awards-carousel game-awards-carousel\">\n<div class=\"carousel-track\" data-generated-source=\"game-awards\"></div>\n<button aria-label=\"Previous game award\" class=\"carousel-button prev\">\u2039</button>\n<button aria-label=\"Next game award\" class=\"carousel-button next\">\u203a</button>\n<div aria-label=\"Game awards slide navigation\" class=\"carousel-dots\"></div>\n</div>\n<button class=\"legacy-top\" type=\"button\">\u2191 Back to Top</button></section><section class=\"media-archive-section\" id=\"game-archive\">\n<div class=\"media-section-heading\">\n<img alt=\"Game Archive \u2014 Allstar Galaxy\" class=\"media-section-title-graphic\" src=\"assets/images/titles/section-titles/media-game-archive-title.png\"/>\n<p>Browse season archives. Click a season card to open Full Matches, Highlights, and Slideshows playlists.</p>\n</div>\n<div aria-label=\"Allstar Galaxy season archive carousel\" class=\"carousel media-season-carousel\">\n<div class=\"carousel-track\" data-generated-source=\"seasons\"></div>\n<button aria-label=\"Previous season\" class=\"carousel-button prev\">\u2039</button>\n<button aria-label=\"Next season\" class=\"carousel-button next\">\u203a</button>\n<div aria-label=\"Season archive slide navigation\" class=\"carousel-dots\"></div>\n</div>\n<button class=\"legacy-top\" type=\"button\">\u2191 Back to Top</button></section><section class=\"media-archive-section\" id=\"best-of-galaxy\"><div class=\"media-section-heading\"><img alt=\"Best of Allstar Galaxy\" class=\"media-section-title-graphic\" src=\"assets/images/titles/section-titles/homepage-bestof-title.png\"/><p>Featured goals, saves, assists, plays, awards, and standout moments from the Allstar Galaxy archive.</p></div><div aria-label=\"Best of Allstar Galaxy carousel\" class=\"carousel media-playlist-carousel\"><div class=\"carousel-track\" data-generated-source=\"media-best\"></div><button aria-label=\"Previous\" class=\"carousel-button prev\">\u2039</button><button aria-label=\"Next\" class=\"carousel-button next\">\u203a</button><div aria-label=\"Carousel slide navigation\" class=\"carousel-dots\"></div></div><button class=\"legacy-top\" type=\"button\">\u2191 Back to Top</button></section><section class=\"media-archive-section\" id=\"galaxy-archive\"><div class=\"media-section-heading\"><img alt=\"Galaxy Archive\" class=\"media-section-title-graphic\" src=\"assets/images/titles/section-titles/media-media-center-title.png\"/><p>Browse the complete Allstar Galaxy playlist archive, including full matches, highlights, slideshows, shorts, and season collections.</p></div><div aria-label=\"Galaxy Archive carousel\" class=\"carousel media-playlist-carousel\"><div class=\"carousel-track\" data-generated-source=\"galaxy-archive\"></div><button aria-label=\"Previous\" class=\"carousel-button prev\">\u2039</button><button aria-label=\"Next\" class=\"carousel-button next\">\u203a</button><div aria-label=\"Carousel slide navigation\" class=\"carousel-dots\"></div></div><button class=\"legacy-top\" type=\"button\">\u2191 Back to Top</button></section></div>";
const sources={games:sortLatestGames(data.games).map(g=>gameCard(data,g)), 'game-awards':[window.ASGGameAwards.render(data,data.gameAwards)], seasons:sortItems(data.seasons).map(s=>seasonCard(data,s)), 'media-best':sortItems(data.playlists).filter(p=>p.locations?.includes('home-best')).map(p=>playlistCard(data,p,'blue')), 'galaxy-archive':sortItems(data.playlists).filter(p=>p.locations?.includes('media-archive')&&!p.locations?.includes('home-best')).map(p=>playlistCard(data,p,'blue'))};
root.querySelectorAll('[data-generated-source]').forEach(el=>{el.innerHTML=sources[el.dataset.generatedSource].join('')||'<p>No published items yet.</p>';});
    root.querySelectorAll(".carousel").forEach((carousel) => {
        const track = carousel.querySelector(".carousel-track");
        const slides = Array.from(carousel.querySelectorAll(".media-slide, .team-slide, .team-card-slide, .media-game-slide, .season-archive-slide"));
        const previousButton = carousel.querySelector(".prev");
        const nextButton = carousel.querySelector(".next");
        const dotsContainer = carousel.querySelector(".carousel-dots");
        const isHomepagePlaylist = carousel.classList.contains("homepage-media-carousel");
        const isTeamRoster = carousel.classList.contains("team-roster-carousel");
        const isMediaShowcase = carousel.classList.contains("media-games-carousel") || carousel.classList.contains("media-season-carousel") || carousel.classList.contains("media-playlist-carousel") || carousel.classList.contains("media-game-awards-carousel");
        const isShowcaseCarousel = isHomepagePlaylist || isTeamRoster || isMediaShowcase;

        if (!track || slides.length === 0) {
            return;
        }

        let currentIndex = carousel.classList.contains("team-roster-carousel") ? 4 : 0;
        let autoPlayTimer;
        let autoPlayHasStarted = false;

        if (dotsContainer) {
            dotsContainer.innerHTML = "";

            slides.forEach((_, slideIndex) => {
                const dot = document.createElement("button");
                dot.className = "carousel-dot";
                dot.type = "button";
                dot.setAttribute("aria-label", `Go to slide ${slideIndex + 1}`);
                if (slideIndex === 0) {
                    dot.classList.add("active");
                }
                dotsContainer.appendChild(dot);
            });
        }

        const dots = Array.from(carousel.querySelectorAll(".carousel-dot"));

        function updateCarousel() {
            const targetSlide = slides[currentIndex];

            slides.forEach((slide, slideIndex) => {
                const distance = Math.abs(slideIndex - currentIndex);
                const wrappedDistance = Math.min(distance, slides.length - distance);
                slide.classList.toggle("is-active", slideIndex === currentIndex);
                slide.classList.toggle("is-neighbor", wrappedDistance === 1);
            });

            if (isTeamRoster) {
                // Team roster uses absolute positioning so the cards never drift outside the page.
                track.style.setProperty('transform', 'none', 'important');

                slides.forEach((slide, slideIndex) => {
                    let offset = slideIndex - currentIndex;
                    if (offset > slides.length / 2) offset -= slides.length;
                    if (offset < -slides.length / 2) offset += slides.length;

                    const absOffset = Math.abs(offset);
                    slide.style.setProperty('--roster-offset', offset);
                    slide.classList.toggle('is-distance-2', absOffset === 2);
                    slide.classList.toggle('is-distance-3', absOffset === 3);
                    slide.classList.toggle('is-distance-4', absOffset >= 4);
                    slide.classList.toggle('is-hidden-card', absOffset > 4);
                });
            } else if (isHomepagePlaylist) {
                // Homepage playlist showcase uses absolute positioning so the
                // featured card is always exactly centered in the carousel frame.
                track.style.setProperty('transform', 'none', 'important');

                slides.forEach((slide, slideIndex) => {
                    let offset = slideIndex - currentIndex;
                    if (offset > slides.length / 2) offset -= slides.length;
                    if (offset < -slides.length / 2) offset += slides.length;

                    const absOffset = Math.abs(offset);
                    slide.style.setProperty('--home-offset', offset);
                    slide.classList.toggle('is-distance-2', absOffset === 2);
                    slide.classList.toggle('is-hidden-home', absOffset > 2);
                });
            } else if (isMediaShowcase) {
                // Media page carousels use the same centered showcase behavior
                // as the homepage carousel so the active card stays locked in
                // the middle of each frame.
                track.style.setProperty('transform', 'none', 'important');

                slides.forEach((slide, slideIndex) => {
                    let offset = slideIndex - currentIndex;
                    if (offset > slides.length / 2) offset -= slides.length;
                    if (offset < -slides.length / 2) offset += slides.length;

                    const absOffset = Math.abs(offset);
                    slide.style.setProperty('--media-offset', offset);
                    slide.classList.toggle('is-distance-2', absOffset === 2);
                    slide.classList.toggle('is-hidden-media', absOffset > 2);
                });
            } else if (isShowcaseCarousel) {
                const carouselCenter = carousel.clientWidth / 2;
                const slideCenter = targetSlide.offsetLeft + (targetSlide.offsetWidth / 2);
                const nextTranslateX = carouselCenter - slideCenter;

                track.style.setProperty('transform', `translateX(${nextTranslateX}px)`, 'important');
            } else {
                const slideLeft = targetSlide ? targetSlide.offsetLeft : 0;
                track.style.setProperty('transform', `translateX(-${slideLeft}px)`, 'important');
            }

            dots.forEach((dot, dotIndex) => {
                dot.classList.toggle("active", dotIndex === currentIndex);
            });
        }

        function nextSlide() {
            currentIndex = (currentIndex + 1) % slides.length;
            updateCarousel();
        }

        function previousSlide() {
            currentIndex = (currentIndex - 1 + slides.length) % slides.length;
            updateCarousel();
        }

        function getCarouselInterval() {
            if (carousel.classList.contains("media-games-carousel")) return 6500;
            if (carousel.classList.contains("media-game-awards-carousel")) return 7500;
            if (carousel.classList.contains("media-season-carousel")) return 9000;
            if (carousel.classList.contains("media-playlist-carousel")) return 12000;
            return isShowcaseCarousel ? 6500 : 4500;
        }

        function getInitialDelay() {
            if (carousel.classList.contains("media-season-carousel")) return 3000;
            if (carousel.classList.contains("media-game-awards-carousel")) return 1500;
            if (carousel.classList.contains("media-playlist-carousel")) return 6000;
            return 0;
        }

        function startAutoPlay(forceNoDelay = false) {
            stopAutoPlay();
            const interval = getCarouselInterval();
            const delay = (!autoPlayHasStarted && !forceNoDelay) ? getInitialDelay() : 0;
            autoPlayHasStarted = true;

            if (delay > 0) {
                autoPlayTimer = setTimeout(() => {
                    nextSlide();
                    autoPlayTimer = setInterval(nextSlide, interval);
                }, delay);
            } else {
                autoPlayTimer = setInterval(nextSlide, interval);
            }
        }

        function stopAutoPlay() {
            if (autoPlayTimer) {
                clearTimeout(autoPlayTimer);
                clearInterval(autoPlayTimer);
            }
        }

        carousel.querySelectorAll(".playlist-pending").forEach((pendingLink) => {
            pendingLink.addEventListener("click", (event) => event.preventDefault());
        });

        previousButton?.addEventListener("click", () => {
            previousSlide();
            startAutoPlay(true);
        });

        nextButton?.addEventListener("click", () => {
            nextSlide();
            startAutoPlay(true);
        });

        dots.forEach((dot, dotIndex) => {
            dot.addEventListener("click", () => {
                currentIndex = dotIndex;
                updateCarousel();
                startAutoPlay(true);
            });
        });

        let touchStartX = null;
        carousel.addEventListener("touchstart", (event) => {
            touchStartX = event.touches[0].clientX;
        }, { passive: true });

        carousel.addEventListener("touchend", (event) => {
            if (touchStartX === null) return;
            const touchEndX = event.changedTouches[0].clientX;
            const swipeDistance = touchStartX - touchEndX;
            if (Math.abs(swipeDistance) > 45) {
                swipeDistance > 0 ? nextSlide() : previousSlide();
                startAutoPlay(true);
            }
            touchStartX = null;
        });

        window.addEventListener("resize", updateCarousel);
        carousel.addEventListener("mouseenter", stopAutoPlay);
        carousel.addEventListener("mouseleave", startAutoPlay);

        updateCarousel();
        if(slides.length>1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) startAutoPlay();
        new ResizeObserver(updateCarousel).observe(carousel);
    });


const modal=document.createElement('dialog');modal.className='legacy-dialog';modal.innerHTML='<button type="button" class="legacy-close" aria-label="Close">×</button><h2></h2><p></p><div class="legacy-video"></div><div class="legacy-actions"></div>';document.body.append(modal);let opener;
modal.querySelector('.legacy-close').onclick=()=>modal.close();modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});modal.addEventListener('close',()=>{modal.querySelector('.legacy-video').replaceChildren();if(!document.querySelector(".ag-player[open]"))opener?.focus({preventScroll:true})});
root.addEventListener('click',e=>{if(e.target.closest('.legacy-top')){window.scrollTo({top:0,behavior:'smooth'});return;}const a=e.target.closest('[data-game-title]');if(!a){const card=e.target.closest('.generated-playlist-card');if(card&&embedURL(card.href)){e.preventDefault();const items=[...card.closest('.carousel-track').querySelectorAll('.generated-playlist-card')].filter(x=>embedURL(x.href)).map(x=>({url:x.href,label:(x.getAttribute('aria-label')||'Playlist').replace(/^Open /,'').replace(/ playlist$/,'')}));openMedia(card.href,'Media Collection',{items});}return;}e.preventDefault();opener=a;modal.querySelector('h2').textContent=a.dataset.gameTitle;modal.querySelector('p').textContent=[a.dataset.gameOpponent,a.dataset.gameResult].filter(Boolean).join(' • ');const actions=modal.querySelector('.legacy-actions');actions.replaceChildren();const season=a.classList.contains('generated-season-card');for(const [key,label] of [['full',season?'Full Matches':'Full Match'],['highlights','Highlights'],['slideshow',season?'Slideshows':'Slideshow'],['award','Watch Award Video'],['goal','Goal of the Game'],['save','Save of the Game'],['assist','Assist of the Game'],['play','Play of the Game'],['player','Player of the Game']]){const value=a.dataset[key];if(!value||value==='#')continue;let u;try{u=new URL(value);if(!['https:','http:'].includes(u.protocol))continue;}catch{continue;}const link=document.createElement('a');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;actions.append(link);if(embedURL(u.href)){link.addEventListener('click',ev=>{ev.preventDefault();const items=[...actions.querySelectorAll('a')].map(x=>({url:x.href,label:x.textContent}));const title=[a.dataset.gameTitle,a.dataset.gameOpponent,a.dataset.gameResult].filter(Boolean).join(' • ');modal.close();openMedia(u.href,title,{items,returnLabel:'← Return to Media'});});}}if(!actions.children.length)actions.textContent='Media coming soon.';modal.showModal();const row=e.target.closest('.generated-game-card .generated-action-row');if(row){const index=[...row.parentElement.children].indexOf(row);const label=['Full Match','Highlights','Slideshow'][index];[...actions.querySelectorAll('a')].find(link=>link.textContent===label)?.click();}});
const aliases={'best-of':'best-of-galaxy','complete-archive':'galaxy-archive','seasons':'game-archive'};
function jump(behavior='smooth') { const hash=location.hash.slice(1); const section=document.getElementById(aliases[hash]||hash); if(!section)return; const header=document.querySelector('.site-frame'); const offset=header?header.offsetHeight+Math.max(0,parseFloat(getComputedStyle(header).top)||0):0; const heading=section.querySelector('.media-section-heading')||section; window.scrollTo({top:window.scrollY+heading.getBoundingClientRect().top-offset-16,behavior}); }
window.addEventListener('hashchange',()=>jump());
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const u=new URL(a.href,location.href);if(u.pathname===location.pathname&&u.hash&&document.getElementById(aliases[u.hash.slice(1)]||u.hash.slice(1))){e.preventDefault();if(location.hash!==u.hash)history.pushState(null,'',u.hash);jump();}});
window.addEventListener('popstate',()=>jump());
if(location.hash){window.addEventListener('ag-frame-ready',()=>jump('instant'),{once:true});requestAnimationFrame(()=>requestAnimationFrame(()=>jump('instant')));if(document.readyState!=='complete')window.addEventListener('load',()=>jump('instant'),{once:true});}
// Match the archive frame while reserving enough room for taller cards.
const archive=root.querySelector('.media-season-carousel');
const targets=[...root.querySelectorAll('.media-games-carousel,.media-game-awards-carousel')];
function alignFrames(){if(!archive)return;for(const frame of targets){const card=frame.querySelector('.is-active');const height=Math.max(archive.offsetHeight,(card?.offsetHeight||0)+100);frame.style.setProperty('--v417-height',height+'px');}}
const observer=new ResizeObserver(alignFrames);if(archive)observer.observe(archive);for(const frame of targets)for(const card of frame.querySelectorAll('.media-slide'))observer.observe(card);alignFrames();
}
init().catch(e=>{console.error(e);root.textContent='Unable to load Media Center. Please refresh.';});
