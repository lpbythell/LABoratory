/* Two Rocks Talking About the Weather: the conversation, drawn from conversation.json.
   Each message is only marks of what the weather did to the speaker. Each listener keeps every mark:
   understood ones settle on the other stone's form, in its colours; misunderstood ones on its own form,
   or nowhere. Built by tools/two-rocks/two_rocks.py; see the working note in the vault. */
(() => {
// On the Two Rocks page: the full conversation in #conversation. On the Sculpture page: a small version
// under the Two Rocks photographs, replaying the years on a loop, linking to the full one.
const root = document.getElementById('conversation');
const spread = root ? null : document.querySelector('[data-project="two-rocks"] .spread');
if (!(root||spread) || document.documentElement.dataset.rocksReady) return;
document.documentElement.dataset.rocksReady = '1';
const base = new URL('.', document.currentScript.src);
// Outlines traced from Louis's photographs of the two stones. Pendle (Lancashire): the sandy boulder with
// Lecidea lithophila, orange with black fruiting dots. Valais (Swiss): the dark boulder with Rhizocarpon geographicum.
const SHAPE = [[[0.411,0.17],[0.3983,0.1748],[0.3874,0.1827],[0.3749,0.1879],[0.3631,0.195],[0.3562,0.2069],[0.3478,0.2164],[0.3365,0.2247],[0.3249,0.2323],[0.3142,0.242],[0.3064,0.2528],[0.2988,0.2644],[0.2898,0.2754],[0.2838,0.2876],[0.2774,0.2997],[0.2739,0.3129],[0.2719,0.3268],[0.2687,0.3402],[0.2674,0.3544],[0.2654,0.3683],[0.2649,0.3828],[0.2649,0.3975],[0.2649,0.4122],[0.2629,0.4261],[0.2649,0.44],[0.2679,0.4535],[0.2709,0.467],[0.2699,0.4813],[0.2689,0.4956],[0.2659,0.5091],[0.2649,0.5234],[0.264,0.5377],[0.2639,0.5524],[0.2678,0.5655],[0.2699,0.5788],[0.2699,0.5935],[0.2689,0.6078],[0.2679,0.6221],[0.2689,0.6364],[0.2696,0.6508],[0.2709,0.665],[0.2739,0.6785],[0.2783,0.6913],[0.2834,0.7034],[0.2889,0.7158],[0.2928,0.7289],[0.2967,0.742],[0.3025,0.7543],[0.3118,0.7646],[0.3197,0.7754],[0.3269,0.7866],[0.3362,0.7969],[0.3425,0.809],[0.3539,0.8166],[0.3664,0.8221],[0.3781,0.828],[0.392,0.83],[0.4061,0.8294],[0.4179,0.823],[0.4296,0.8171],[0.4427,0.8132],[0.4543,0.8056],[0.4647,0.7952],[0.4754,0.7855],[0.4851,0.7748],[0.4955,0.7644],[0.5017,0.7523],[0.5065,0.7395],[0.5105,0.7265],[0.5181,0.715],[0.5294,0.7067],[0.5377,0.6954],[0.5467,0.6844],[0.5552,0.6732],[0.564,0.6621],[0.5731,0.6512],[0.582,0.6402],[0.5913,0.6299],[0.6017,0.6195],[0.6124,0.6098],[0.624,0.6022],[0.6337,0.5915],[0.6416,0.5801],[0.6496,0.5686],[0.66,0.5582],[0.6676,0.5467],[0.678,0.5362],[0.6874,0.5254],[0.6974,0.5149],[0.7071,0.5042],[0.7161,0.4932],[0.7237,0.4816],[0.7298,0.4695],[0.7331,0.4561],[0.7352,0.4422],[0.7361,0.4287],[0.7361,0.414],[0.7371,0.3997],[0.7361,0.3854],[0.7331,0.3719],[0.7291,0.3588],[0.7222,0.347],[0.7155,0.336],[0.7114,0.3232],[0.7033,0.3119],[0.6928,0.3026],[0.6812,0.2951],[0.6699,0.2868],[0.6588,0.2796],[0.6466,0.2734],[0.6336,0.2694],[0.6209,0.2645],[0.6083,0.2595],[0.5952,0.2555],[0.5821,0.2515],[0.5702,0.2447],[0.5589,0.2364],[0.5477,0.2281],[0.5358,0.2212],[0.5252,0.2127],[0.5129,0.2068],[0.4995,0.2038],[0.4889,0.1952],[0.476,0.1909],[0.4643,0.1835],[0.4516,0.1787],[0.4384,0.175],[0.4253,0.171]],[[0.4453,0.17],[0.4323,0.1747],[0.4211,0.1816],[0.4096,0.19],[0.4009,0.2012],[0.3934,0.2142],[0.386,0.2271],[0.3786,0.2401],[0.3712,0.2531],[0.3638,0.2661],[0.3564,0.279],[0.349,0.292],[0.3429,0.3055],[0.3405,0.3202],[0.3381,0.335],[0.3356,0.3497],[0.3332,0.3645],[0.3308,0.3792],[0.3283,0.394],[0.3259,0.4087],[0.3235,0.4234],[0.321,0.4382],[0.3186,0.4529],[0.3162,0.4677],[0.3138,0.4824],[0.3113,0.4972],[0.3089,0.5119],[0.3065,0.5267],[0.304,0.5414],[0.3016,0.5562],[0.2992,0.5709],[0.2967,0.5857],[0.2967,0.6006],[0.3014,0.6127],[0.3024,0.6274],[0.3082,0.6412],[0.314,0.655],[0.3198,0.6687],[0.3256,0.6825],[0.3315,0.6962],[0.3385,0.7092],[0.3495,0.7186],[0.3557,0.731],[0.3608,0.7439],[0.3669,0.7563],[0.3752,0.7678],[0.3839,0.7784],[0.3976,0.7815],[0.4116,0.7838],[0.4249,0.7877],[0.4326,0.7987],[0.4446,0.8058],[0.4544,0.8159],[0.4687,0.8175],[0.4764,0.8283],[0.4907,0.8269],[0.5034,0.8237],[0.5183,0.8237],[0.5327,0.8252],[0.5447,0.83],[0.5572,0.8257],[0.5705,0.819],[0.5839,0.8123],[0.5973,0.8056],[0.609,0.7977],[0.6202,0.7909],[0.6295,0.7818],[0.6376,0.773],[0.6508,0.7699],[0.6564,0.7591],[0.6601,0.7466],[0.6679,0.7362],[0.672,0.7235],[0.672,0.7085],[0.6811,0.7018],[0.6861,0.6909],[0.6845,0.6766],[0.6845,0.6617],[0.6892,0.6496],[0.6892,0.6346],[0.6908,0.6203],[0.6915,0.6057],[0.6939,0.5926],[0.6924,0.5783],[0.6929,0.5636],[0.6939,0.5491],[0.6941,0.5342],[0.6958,0.52],[0.6986,0.5062],[0.6971,0.4919],[0.6971,0.477],[0.6986,0.4627],[0.6986,0.4477],[0.7002,0.4334],[0.7002,0.4185],[0.7033,0.4048],[0.7016,0.39],[0.6991,0.3753],[0.6965,0.3606],[0.694,0.3459],[0.6914,0.3311],[0.6877,0.317],[0.6804,0.3051],[0.6752,0.2932],[0.6681,0.2826],[0.6624,0.2714],[0.6548,0.2614],[0.6501,0.2484],[0.6419,0.2369],[0.6325,0.2258],[0.6219,0.2153],[0.6102,0.2075],[0.6017,0.1983],[0.5925,0.189],[0.5845,0.1783],[0.5722,0.1747],[0.5573,0.1747],[0.5443,0.17],[0.5391,0.1798],[0.5338,0.1903],[0.5213,0.194],[0.5098,0.2024],[0.4995,0.2091],[0.4846,0.2091],[0.4718,0.2059],[0.4644,0.1966],[0.4546,0.1905],[0.4546,0.1756]]];
const PAL = [{dot:'rgba(26,20,16,.42)',seep:'rgba(150,118,82,.32)',sun:'rgba(226,132,84,.7)',ice:'rgba(70,95,115,.34)'},
             {dot:'rgba(34,38,28,.4)',seep:'rgba(52,60,40,.3)',sun:'rgba(178,196,58,.7)',ice:'rgba(70,95,115,.34)'},
             {dot:'rgba(30,30,28,.22)',seep:'rgba(40,52,60,.16)',sun:'rgba(150,140,120,.2)',ice:'rgba(70,95,115,.2)'}];
function rng(seed){let s=(seed*2654435761)%2147483647||1;return()=>{s=(s*16807)%2147483647;return s/2147483647}}
const inside=(p,[x,y])=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[e,f]=p[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
const BOX=SHAPE.map(p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]);
function pointIn(k,r){const[x0,y0,x1,y1]=BOX[k];for(let n=0;n<40;n++){const q=[x0+r()*(x1-x0),y0+r()*(y1-y0)];if(inside(SHAPE[k],q))return q}return[.5,.5]}
let D=[];
function marks(i,r){const[s,sun,wet,frost,damp]=D[i];const m=[];
 const n=(v,k)=>{const x=v*k;return Math.floor(x)+(r()<x%1?1:0)};
 for(let j=0;j<n(wet,4);j++)m.push('dot');
 for(let j=0;j<n(damp*.5+wet*.5,1.4);j++)m.push('seep');
 for(let j=0;j<n(frost,2.5);j++)m.push('ice');
 for(let j=0;j<n(sun*.5+damp*.6,2.2);j++)m.push('sun');
 return m}
function draw(ctx,kind,x,y,S,r,fade,pal){ctx.beginPath();ctx.globalAlpha=fade;
 if(kind==='dot'){ctx.fillStyle=pal.dot;ctx.arc(x,y,S*(.0016+r()*.0026),0,7);ctx.fill();return}
 if(kind==='sun'){ctx.fillStyle=pal.sun;ctx.arc(x,y,S*(.0022+r()*.003),0,7);ctx.fill();return}
 if(kind==='seep'){ctx.strokeStyle=pal.seep;ctx.lineWidth=S*.0015;ctx.moveTo(x,y);let yy=y;for(let k=0;k<4;k++){yy+=S*(.006+r()*.008);ctx.lineTo(x+(r()-.5)*S*.008,yy)}ctx.stroke();return}
 ctx.strokeStyle=pal.ice;ctx.lineWidth=S*.0013;for(let b=0;b<3;b++){let xx=x,yy=y,a=r()*6.28;ctx.moveTo(xx,yy);for(let k=0;k<3;k++){a+=(r()-.5)*1.4;xx+=Math.cos(a)*S*.008;yy+=Math.sin(a)*S*.008;ctx.lineTo(xx,yy)}}ctx.stroke()}
function paint(cv,listener,upto){const ctx=cv.getContext('2d'),S=cv.width,other=1-listener;ctx.clearRect(0,0,S,S);
 for(let i=0;i<=upto;i++){if(D[i][0]!==other)continue;const r=rng(i+7),u=D[i][5];
  for(const kind of marks(i,r)){let q,pal;const roll=r();
   if(roll<u){q=pointIn(other,r);pal=PAL[other]}
   else if(roll<u+(1-u)*.75){q=pointIn(listener,r);pal=PAL[listener]}
   else{q=[.1+r()*.8,.1+r()*.8];pal=PAL[2]}
   draw(ctx,kind,q[0]*S,q[1]*S,S,r,Math.max(.12,Math.exp(-(upto-i)/(365*14))),pal)}}
 ctx.globalAlpha=1}
function recent(listener,upto){let t=0,n=0;for(let i=Math.max(0,upto-1095);i<=upto;i++)if(D[i][0]!==listener){t+=D[i][5];n++}return n?t/n:0}
const fmtDate=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
fetch(new URL('conversation.json',base)).then(r=>r.json()).then(data=>{
 D=data.days; const start=Date.parse(data.start+'T00:00:00Z');
 const dateOf=i=>new Date(start+i*864e5).toISOString().slice(0,10);
 if(spread){mini(dateOf);return}
 const cv=[root.querySelector('[data-listener="0"]'),root.querySelector('[data-listener="1"]')];
 const range=root.querySelector('input[type=range]'),when=root.querySelector('.talk-date');
 range.max=D.length-1;range.value=D.length-1;range.hidden=false;
 function show(){const i=+range.value;when.textContent=fmtDate(dateOf(i));
  for(const l of[0,1]){paint(cv[l],l,i);root.querySelector(`[data-understood="${l}"]`).textContent=Math.round(recent(l,i)*100)+'% comprehended over the last three years'}}
 range.addEventListener('input',show);show();
 const last=data.latest.at(-1);
 if(last){const box=root.querySelector('.talk-latest'),tile=box.querySelector('canvas'),ctx=tile.getContext('2d'),i=D.length-1,r=rng(i+7);
  for(const k of marks(i,r))draw(ctx,k,(.15+r()*.7)*tile.width,(.15+r()*.7)*tile.height,tile.width*3,r,1,PAL[last.sender]);
  ctx.globalAlpha=1;
  box.querySelector('.talk-who').textContent=`${data.names[last.sender]} to ${data.names[1-last.sender]}, ${fmtDate(last.date)}`;
  box.querySelector('.talk-weather').innerHTML=[['S',last.S],['W',last.W],['F',last.F],['H',last.H]].map(([k,v])=>`<span><i>${k}</i>${v??'–'}</span>`).join('');
  box.hidden=false}

}).catch(()=>{const n=root&&root.querySelector('.talk-note');if(n)n.textContent='The conversation could not be loaded just now.'});
function mini(dateOf){{
  const fig=document.createElement('figure');fig.className='talk-mini';
  fig.innerHTML='<div class="talk-mini-pair"><canvas width="360" height="360" aria-hidden="true"></canvas><canvas width="360" height="360" aria-hidden="true"></canvas></div><figcaption><a href="two-rocks.html#conversation">The conversation</a> · <span class="talk-mini-year"></span></figcaption>';
  spread.append(fig);
  const mc=[...fig.querySelectorAll('canvas')].map(c=>c.getContext('2d')),year=fig.querySelector('.talk-mini-year'),S=360;
  const dayMarks=(ctx,listener,i)=>{if(D[i][0]===listener)return;const other=1-listener,r=rng(i+7),u=D[i][5];
   for(const kind of marks(i,r)){let q,pal;const roll=r();
    if(roll<u){q=pointIn(other,r);pal=PAL[other]}else if(roll<u+(1-u)*.75){q=pointIn(listener,r);pal=PAL[listener]}else{q=[.1+r()*.8,.1+r()*.8];pal=PAL[2]}
    draw(ctx,kind,q[0]*S,q[1]*S,S,r,1,pal)}ctx.globalAlpha=1};
  const still=()=>{for(const l of[0,1])paint(mc[l].canvas,l,D.length-1);year.textContent=dateOf(D.length-1).slice(0,4)};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){still()}else{
   let i=0,hold=0,visible=true;const per=Math.ceil(D.length/(22*60));   // one pass through the years in about 22 seconds
   new IntersectionObserver(e=>{visible=e[0].isIntersecting}).observe(fig);
   const frame=()=>{requestAnimationFrame(frame);if(!visible||document.hidden)return;
    if(hold>0){hold--;if(!hold){for(const c of mc)c.clearRect(0,0,S,S);i=0}return}
    for(const c of mc){c.fillStyle='rgba(251,251,248,.006)';c.fillRect(0,0,S,S)}   // old marks weather away
    for(let k=0;k<per&&i<D.length;k++,i++)for(const l of[0,1])dayMarks(mc[l],l,i);
    year.textContent=dateOf(Math.min(i,D.length-1)).slice(0,4);
    if(i>=D.length)hold=240};
   requestAnimationFrame(frame)}}}
})();
