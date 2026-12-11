const assetBase = new URL('.', document.currentScript.src);
// Frames follow the photos: each frame takes the shape of its first image,
// and the spread is laid out around the lead (portrait, square or landscape).
const frameSizes = window.workPlateSizes || {};
const shapeOf = r => r < 0.85 ? 'portrait' : r < 1.2 ? 'square' : 'landscape';
const clampRatio = (r, lo, hi) => Math.min(hi, Math.max(lo, r));
function fitImage(img) {
  const fig = img.closest('figure[data-slot]');
  if (!fig || !img.naturalWidth) return;
  const frame = parseFloat(fig.style.getPropertyValue('--ratio')) || 1;
  img.classList.toggle('off-shape', shapeOf(img.naturalWidth / img.naturalHeight) !== shapeOf(frame));
}
function arrange(project, figs) {
  const spread = project.querySelector('.spread');
  const lead = figs['01-process'] || figs['03-finished'] || figs['02-research'];
  if (!lead) return;
  const place = () => {
    const shape = shapeOf(lead._ratio || 2.35);
    spread.dataset.lead = shape;
    spread.dataset.leadAlbum = Object.keys(figs).find(k => figs[k] === lead);
    for (const [section, fig] of Object.entries(figs)) {
      const slot = fig === lead ? 'lead' : section === '02-research' ? 'small' : 'wide';
      const r = fig._ratio || (slot === 'small' ? 1 : 2);
      const ratio = r;  // no cropping: the frame is the photo's own shape
      fig.dataset.slot = slot;
      fig.style.setProperty('--ratio', ratio.toFixed(3));
      const img = fig.querySelector('img');
      if (img) fitImage(img);
    }
  };
  for (const fig of Object.values(figs)) {
    const size = frameSizes[fig._first];
    if (size) { fig._ratio = size[0] / size[1]; continue; }
    const probe = new Image();
    probe.onload = () => { fig._ratio = probe.naturalWidth / probe.naturalHeight; place(); };
    probe.src = new URL(fig._first, assetBase);
  }
  place();
}
const sections = ['01-process','02-research','03-finished'];
const labels = ['Process','Research plate','Finished work'];
function button(label, action, title) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.setAttribute('aria-label', title || label);
  control.addEventListener('click', action);
  return control;
}
function sequence(files, name, render) {
  const tray = document.createElement('span');
  tray.className = 'tray';
  let position = 0;
  const counter = document.createElement('span');
  counter.setAttribute('aria-live','polite');
  function show(index) {
    position = (index + files.length) % files.length;
    counter.textContent = (position + 1) + ' / ' + files.length;
    render(files[position],position);
  }
  if (files.length > 1) tray.append(button('←',()=>show(position-1),'Previous '+name),counter,button('→',()=>show(position+1),'Next '+name));
  show(0);
  return {tray, show};
}
for (const project of document.querySelectorAll('[data-project]')) {
  const slug = project.dataset.project;
  const name = project.querySelector('.project-title button span').textContent;
  const notes = project.querySelector('.notes');
  const toggle = project.querySelector('.project-title button');
  notes.inert = true;
  toggle.addEventListener('click',()=>{
    const opened = notes.inert;
    notes.inert = !opened;
    notes.setAttribute('aria-hidden',String(!opened));
    notes.parentElement.classList.toggle('reading',opened);
    toggle.setAttribute('aria-expanded', String(opened));
    toggle.querySelector('small').textContent = opened ? 'Close text −' : 'Project text +';
  });
  const rendered = document.createDocumentFragment();
  const figs = {};
  sections.forEach((section,i)=>{
    const files = window.workPlateImages[slug][section];
    if (!files.length) return;
    const fig = document.createElement('figure');
    figs[section] = fig; fig._first = files[0]; fig.dataset.album = section;
    const label = i === 0 ? project.dataset.opening : labels[i];
    const caption = document.createElement('figcaption');

    if (files.length) {
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.addEventListener('load', () => fitImage(image));
      const stage = document.createElement('button');
      stage.className = 'frame';
      stage.setAttribute('aria-label','Open '+name+' · '+label);
      let current = 0;
      function display(target,file,index) {
        target.src = new URL(file, assetBase);
        target.alt = name+' · '+label+' · '+file.split('/').pop().replace(/^\d+[-_]?/,'').replace(/\.[^.]+$/,'').replace(/-/g,' ');
      }
      const hint = document.createElement('span');
      hint.className = 'research-label';
      const descriptions = {
        'specimen-and-label':'Stone specimen and collection label','research-1':'Labelled pieces from the collection','research-2':'Specimen cards in the archive drawer','research-3':'Surface detail of a catalogued specimen',
        'development-2':'Lichen-covered stone in hand','development-3':'Suspension test in the studio','development-4':'Stone held in a knotted sling'
      };
      const labelFor = file => {
        const stem = file.split('/').pop().replace(/\.[^.]+$/,'').replace(/^\d+[-_]?/,'');
        if (descriptions[stem]) return descriptions[stem];
        if (/^(img|image|dsc|screenshot|photo|[0-9a-f]{8})/i.test(stem) || /\d{3,}/.test(stem)) return '';
        return stem.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
      };
      const gallery = sequence(files,label,(file,index)=>{
        current=index;
        display(image,file,index);
        hint.textContent = labelFor(file);
      });
      stage.append(image);
      stage.onclick = ()=>{
        const dialog = document.createElement('dialog');
        const heading = document.createElement('h2');
        heading.textContent = name;
        dialog.setAttribute('aria-label',heading.textContent);
        const header = document.createElement('header');
        header.append(heading,button('Close ×',()=>dialog.close()));
        const large = document.createElement('img');
        const detail = document.createElement('p');
        const viewer = sequence(files,label,(file,index)=>{
          display(large,file,index);
          detail.textContent = labelFor(file);
        });
        viewer.show(current);
        dialog.append(header,large,viewer.tray);
        if(i===1) dialog.append(detail);
        if(i===1 && project.querySelector('.research-copy')) dialog.append(project.querySelector('.research-copy').content.cloneNode(true));
        document.body.append(dialog);
        dialog.addEventListener('close',()=>{dialog.remove();stage.focus()},{once:true});
        dialog.showModal();
      };
      fig.append(stage);
      if(i===1) fig.append(hint);
      caption.append(gallery.tray);
    }
    if(files.length > 1) fig.append(caption);
    rendered.append(fig);
  });
  const pieces = window.workPlateImages[slug].pieces;
  if (pieces && pieces.length) {
    project.querySelector('.spread').classList.add('has-pieces');
    const row = document.createElement('div');
    row.className = 'pieces';
    row.style.setProperty('--pieces', pieces.length);
    for (const piece of pieces) {
      if (!piece.files.length) continue;
      const fig = document.createElement('figure');
      const stage = document.createElement('button');
      stage.className = 'frame';
      stage.setAttribute('aria-label','Open '+piece.name+' · images and text');
      const image = document.createElement('img');
      image.loading = 'lazy';
      stage.append(image);
      let current = 0;
      const show = (target,file,index)=>{
        target.src = new URL(file, assetBase);
        target.alt = name+' · '+piece.name+' · '+(index+1)+' of '+piece.files.length;
      };
      const gallery = sequence(piece.files,piece.name,(file,index)=>{current=index;show(image,file,index)});
      const open = ()=>{
        const dialog = document.createElement('dialog');
        dialog.className = 'piece-dialog';
        const heading = document.createElement('h2');
        heading.textContent = piece.name;
        const small = document.createElement('small');
        small.textContent = name;
        heading.prepend(small);
        dialog.setAttribute('aria-label',name+' · '+piece.name);
        const header = document.createElement('header');
        header.append(heading,button('Close ×',()=>dialog.close()));
        const large = document.createElement('img');
        const viewer = sequence(piece.files,piece.name,(file,index)=>show(large,file,index));
        viewer.show(current);
        const text = document.createElement('div');
        text.className = 'piece-text';
        const facts = document.createElement('dl');
        for (const [label,value] of [['Site',piece.place],['Materials',piece.materials],['Dimensions',piece.dimensions]]) {
          if (!value) continue;
          const dt = document.createElement('dt'); dt.textContent = label;
          const dd = document.createElement('dd'); dd.textContent = value;
          facts.append(dt,dd);
        }
        if (facts.children.length) text.append(facts);
        for (const para of piece.text) { const p = document.createElement('p'); p.textContent = para; text.append(p); }
        if (piece.credit) { const p = document.createElement('p'); p.className = 'credit'; p.textContent = piece.credit; text.append(p); }
        const pictures = document.createElement('div');
        pictures.className = 'piece-pictures';
        pictures.append(large,viewer.tray);
        dialog.append(header,pictures,text);
        document.body.append(dialog);
        dialog.addEventListener('close',()=>{dialog.remove();stage.focus()},{once:true});
        dialog.showModal();
      };
      stage.onclick = open;
      const caption = document.createElement('figcaption');
      const title = button(piece.name+' +',open,'Read about '+piece.name);
      title.className = 'piece-title';
      caption.append(title,gallery.tray);
      fig.append(stage,caption);
      row.append(fig);
    }
    rendered.append(row);
  }
  project.querySelector('.plate').replaceChildren(rendered);
  arrange(project, figs);
}
