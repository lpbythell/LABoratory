/* Body page: editorial cards (click to flip for details), specimen slides
   (random order, click to enlarge in place, flip for details), studio pictures. */
(function(){
  var data=window.bodyImages||{editorial:[],tiles:[],picks:[]};
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FLIP_ICON='<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M4 7.5h10.5l-2.6-2.6M16 12.5H5.5l2.6 2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function backHTML(head,item){
    var rows=(item.details||[]).map(function(d){return '<dt>'+esc(d[0])+'</dt><dd>'+esc(d[1])+'</dd>';}).join('');
    return '<span class="back-head">'+head+'</span>'+(item.title?'<strong class="back-title">'+esc(item.title)+'</strong>':'')+
      (rows?'<dl>'+rows+'</dl>':'')+(item.text?'<p class="back-text">'+esc(item.text).replace(/\n\s*\n/g,'</p><p class="back-text">').replace(/\*(.+?)\*/g,'<em>$1</em>')+'</p>':'')+
      (!rows&&!item.text?'<span class="back-empty">Details to come</span>':'');
  }

  /* Viewer for the studio pictures */
  function view(list,i){
    var d=document.createElement('dialog');d.className='viewer';
    d.innerHTML='<header><span class="count"></span><span class="tray"><button type="button" aria-label="Previous">←</button><button type="button" aria-label="Next">→</button><button type="button" aria-label="Close">×</button></span></header><img alt="">';
    var img=d.querySelector('img'),count=d.querySelector('.count'),b=d.querySelectorAll('button');
    function show(n){i=(n+list.length)%list.length;img.src=list[i].src;count.textContent=(i+1)+' / '+list.length;}
    b[0].onclick=function(){show(i-1)};b[1].onclick=function(){show(i+1)};b[2].onclick=function(){d.close()};
    d.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1);});
    d.addEventListener('click',function(e){if(e.target===d)d.close();});
    d.addEventListener('close',function(){d.remove()});
    document.body.appendChild(d);show(i);d.showModal();
  }

  /* 1. Editorial: each picture is a card; click turns it over */
  var band=document.querySelector('.band');
  if(band){
    data.editorial.forEach(function(p,i){
      var card=document.createElement('div');card.className='ed';card.style.aspectRatio=p.w+'/'+p.h;
      card.innerHTML='<div class="card"><button type="button" class="face front" aria-label="'+esc((p.title||'Image')+'. Show details')+'"><img alt="" decoding="async" width="'+p.w+'" height="'+p.h+'"><span class="turn">'+FLIP_ICON+'</span></button>'+
        '<button type="button" class="face back" aria-label="Show picture">'+backHTML(String(i+1).padStart(2,'0'),p)+'</button></div>';
      var im=card.querySelector('img');im.loading=i<4?'eager':'lazy';im.src=p.src;
      card.querySelector('.front').onclick=function(){card.classList.add('flipped');card.querySelector('.back').focus({preventScroll:true});};
      card.querySelector('.back').onclick=function(){card.classList.remove('flipped');card.querySelector('.front').focus({preventScroll:true});};
      band.appendChild(card);
    });
    var t=document.querySelectorAll('.band-tray button');
    function step(dir){band.scrollBy({left:dir*band.clientWidth*.8,behavior:reduce?'auto':'smooth'});}
    t[0].onclick=function(){step(-1)};t[1].onclick=function(){step(1)};
  }

  /* 3. Specimen slides */
  var grid=document.querySelector('.slides'),frame=document.querySelector('.slides-frame');
  if(grid){
    var slides=[],open=null;
    function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var im=e.target.querySelector('img');im.src=im.dataset.src;io.unobserve(e.target);}})},{root:frame,rootMargin:'300px 0px'}):null;
    data.tiles.forEach(function(tile,n){
      var no=String(n+1).padStart(3,'0');
      var s=document.createElement('div');s.className='slide';
      s.innerHTML='<div class="card"><button type="button" class="face front" aria-label="Specimen '+no+'. Enlarge" aria-pressed="false"><span class="glass"><img alt="" decoding="async"></span><span class="no">'+no+'</span></button>'+
        '<div class="face back" aria-hidden="true">'+backHTML(no,tile)+'</div></div>'+
        '<button type="button" class="turn" aria-label="Show details for specimen '+no+'">'+FLIP_ICON+'</button>';
      var im=s.querySelector('img');im.dataset.src=tile.src;im.onload=function(){im.classList.add('in')};
      var front=s.querySelector('.front'),back=s.querySelector('.back'),turn=s.querySelector('.turn');
      front.onclick=function(){toggle(s)};
      back.onclick=function(){flipSlide(s,false)};
      turn.onclick=function(){flipSlide(s,!s.classList.contains('flipped'))};
      slides.push(s);
      if(io)io.observe(s);else im.src=im.dataset.src;
    });
    function flipSlide(s,on){
      s.classList.toggle('flipped',on);
      s.querySelector('.back').setAttribute('aria-hidden',String(!on));
      s.querySelector('.turn').setAttribute('aria-label',on?'Show picture':'Show details');
    }
    function lay(){
      var cs=getComputedStyle(grid),cols=+cs.getPropertyValue('--cols')||10,gap=parseFloat(cs.columnGap)||10;
      var col=(grid.clientWidth-gap*(cols-1))/cols;
      grid.style.setProperty('--row',(col*1.18).toFixed(2)+'px');
      grid.style.setProperty('--span',cols>=10?4:3);
    }
    function render(){shuffle(slides).forEach(function(s){grid.appendChild(s)});}
    function flip(change){
      if(reduce){change();return;}
      var before=new Map();slides.forEach(function(s){before.set(s,s.getBoundingClientRect())});
      change();
      slides.forEach(function(s){
        var a=before.get(s),b=s.getBoundingClientRect();
        if(!b.width)return;
        var dx=a.left-b.left,dy=a.top-b.top,sx=a.width/b.width,sy=a.height/b.height;
        if(Math.abs(dx)<1&&Math.abs(dy)<1&&Math.abs(sx-1)<.01)return;
        s.animate([{transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')'},{transformOrigin:'0 0',transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'});
      });
    }
    function close(s){s.classList.remove('open');flipSlide(s,false);s.querySelector('.front').setAttribute('aria-pressed','false');}
    function toggle(s){
      flip(function(){
        if(open&&open!==s)close(open);
        if(s.classList.contains('open')){close(s);open=null;}
        else{s.classList.add('open');s.querySelector('.front').setAttribute('aria-pressed','true');open=s;}
      });
      if(open){
        var im=s.querySelector('img');if(!im.src)im.src=im.dataset.src;
        var fr=frame.getBoundingClientRect(),r=s.getBoundingClientRect();
        if(r.top<fr.top||r.bottom>fr.bottom)frame.scrollBy({top:r.top-fr.top-24,behavior:reduce?'auto':'smooth'});
      }
    }
    document.addEventListener('keydown',function(e){
      if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
      if(open){if(open.classList.contains('flipped'))flipSlide(open,false);else toggle(open);}
      document.querySelectorAll('.ed.flipped').forEach(function(c){c.classList.remove('flipped')});
    });
    var reshuffle=document.querySelector('[data-shuffle]');
    if(reshuffle)reshuffle.onclick=function(){flip(function(){if(open){close(open);open=null;}render();});frame.scrollTo({top:0});};
    lay();render();
    var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(lay,80)});
    var count=document.querySelector('[data-count]');if(count)count.textContent=data.tiles.length+' images';
  }

  /* 4. Studio pictures: no details, click to view large */
  var studio=document.querySelector('.studio');
  if(studio){
    data.picks.forEach(function(p,i){
      var btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label','Open studio picture '+(i+1));
      var im=new Image();im.alt='';im.loading='lazy';im.decoding='async';im.src=p.src;im.width=p.w;im.height=p.h;
      btn.appendChild(im);btn.onclick=function(){view(data.picks,i)};studio.appendChild(btn);
    });
  }
})();
