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
// A tiled archive, like the Body page: slide mounts with an archive number, shuffled on every visit
function renderTiles(project, name, files, thumbs, numbers) {
  const frame = document.createElement('div');
  frame.className = 'tiles-frame';
  const grid = document.createElement('div');
  grid.className = 'tiles';
  const order = files.map((f, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const shown = order.map(i => files[i]);
  const label = i => (numbers && numbers[i]) || String(i + 1).padStart(3, '0');
  order.forEach((i, at) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.setAttribute('aria-label', name + ', ' + label(i) + '. Enlarge');
    const glass = document.createElement('span');
    glass.className = 'glass';
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.src = new URL((thumbs && thumbs[i]) || files[i], assetBase);
    glass.append(img);
    const no = document.createElement('span');
    no.className = 'no';
    no.textContent = label(i);
    tile.append(glass, no);
    tile.onclick = () => {
      const dialog = document.createElement('dialog');
      const heading = document.createElement('h2');
      heading.textContent = name;
      dialog.setAttribute('aria-label', name);
      const header = document.createElement('header');
      header.append(heading, button('Close ×', () => dialog.close()));
      const large = document.createElement('img');
      const detail = document.createElement('p');
      const viewer = sequence(shown, name, (f, k) => {
        large.src = new URL(f, assetBase);
        large.alt = name + ' ' + label(order[k]);
        detail.textContent = label(order[k]) + (window.mtsCaptions[f] ? ' · ' + window.mtsCaptions[f] : '');
      });
      viewer.show(at);
      dialog.append(header, large, viewer.tray, detail);
      dialog.addEventListener('keydown', ev => {
        if (ev.key === 'ArrowLeft') viewer.tray.querySelector('button')?.click();
        if (ev.key === 'ArrowRight') [...viewer.tray.querySelectorAll('button')].pop()?.click();
      });
      document.body.append(dialog);
      dialog.addEventListener('close', () => { dialog.remove(); tile.focus(); }, { once: true });
      dialog.showModal();
    };
    grid.append(tile);
  });
  frame.append(grid);
  project.querySelector('.plate').replaceChildren(frame);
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
  if (window.workPlateImages[slug].tiles) { renderTiles(project, name, window.workPlateImages[slug].tiles, window.workPlateImages[slug].thumbs, window.workPlateImages[slug].numbers); continue; }
  const rendered = document.createDocumentFragment();
  const figs = {};
  sections.forEach((section,i)=>{
    const files = window.workPlateImages[slug][section];
    if (!files.length) return;
    const fig = document.createElement('figure');
    figs[section] = fig; fig._first = files[0]; fig.dataset.album = section;
    const label = i === 0 ? project.dataset.opening : (i===1?'Detail':'Additional views');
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
        target.alt = name+' · '+label+' · '+window.mtsCaptions[file];
      }
      const hint = document.createElement('span');
      hint.className = 'research-label';
      const gallery = sequence(files,label,(file,index)=>{
        current=index;
        display(image,file,index);
        hint.textContent = window.mtsCaptions[file];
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
          detail.textContent = window.mtsCaptions[file];
        });
        viewer.show(current);
        dialog.append(header,large,viewer.tray);
        if(i===1) dialog.append(detail);
        if(i===1 && project.querySelector('.research-copy')) dialog.append(project.querySelector('.research-copy').content.cloneNode(true));
        document.body.append(dialog);
        dialog.addEventListener('close',()=>{dialog.remove();stage.focus()},{once:true});
        dialog.showModal();
      };
      fig.dataset.album=section; fig.append(stage);
      if(i===1) fig.append(hint);
      caption.append(gallery.tray);
    }
    if(files.length > 1) fig.append(caption);
    rendered.append(fig);
  });
  project.querySelector('.plate').replaceChildren(rendered);
  arrange(project, figs);
}
