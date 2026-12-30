import {embedURL} from './media-player.js?v=421';
const norm=x=>String(x||'').trim().toLowerCase();
const valid=x=>!!embedURL(x);
const item=(url,label,season='')=>({url,label,season});
const clean=items=>items.filter(x=>valid(x.url));
const core=[['Full Matches','fullMatch','fullMatches'],['Highlights','highlights','highlights'],['Slideshows','slideshow','slideshows']];
export function library(data,season=''){
 const match=s=>!season||norm(s)===norm(season), games=data.games.filter(g=>match(g.season)), seasons=data.seasons.filter(s=>match(s.title));
 const groups=core.map(([label,key,sk])=>({label,items:clean([...games.slice().sort((a,b)=>String(a.season).localeCompare(String(b.season))||Number(a.gameNumber)-Number(b.gameNumber)).map(g=>item(g[key],`${g.season} — Game ${g.gameNumber} vs ${g.opponent}`,g.season)),...seasons.map(s=>item(s[sk],`${s.title} — Complete ${label} playlist`,s.title))])}));
 groups.push({label:'Game Awards',items:clean(data.gameAwards.map(a=>{const g=data.games.find(g=>g.id===a.gameId)||a.gameSnapshot||{};return match(g.season)?item(a.videoUrl||a.youtubeUrl||a.url,`${a.awardType} — ${g.season||''} Game ${g.gameNumber||''}`,g.season):null}).filter(Boolean))});
 groups.push({label:'Season Awards & Specials',items:clean(data.playlists.filter(p=>/season|special|best/i.test(p.title)&&! /full matches|highlights|slideshows/i.test(p.title)&&(!season||norm(p.season)===norm(season)||norm(p.title).includes(norm(season)))).map(p=>item(p.url,p.title,p.season||season)))});
 return groups.filter(g=>g.items.length);
}
export function collection(data,p,archive){
 const all=library(data), id=norm(p.id), title=norm(p.title);
 const group=all.find(g=>norm(g.label)===title);
 const own=clean([item(p.url,p.title,p.season||'')]);
 if(archive&&id==='archive')return [{label:'Complete Archive',items:own},...all].filter(g=>g.items.length);
 if(archive&&group)return [{label:group.label,items:[...own,...group.items]}];
 if(/of-the-game$/.test(id)){const awards=all.find(g=>g.label==='Game Awards');return [{label:p.title,items:[...own,...(awards?.items||[]).filter(x=>norm(x.label).startsWith(title))]}];}
 const related=clean((Array.isArray(p.videos)?p.videos:[]).map(v=>typeof v==='string'?item(v,p.title):item(v.url||v.videoUrl,v.title||v.label||p.title,v.season||'')));
 return [{label:p.title,items:[...own,...related]}].filter(g=>g.items.length);
}
