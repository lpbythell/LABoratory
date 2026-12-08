const assetBase = new URL('.', document.currentScript.src);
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
  sections.forEach((section,i)=>{
    const files = window.workPlateImages[slug][section];
    if (!files.length) return;
    const fig = document.createElement('figure');
    const label = i === 0 ? project.dataset.opening : (i===1?'Detail':'Additional views');
    const caption = document.createElement('figcaption');

    if (files.length) {
      const image = document.createElement('img');
      image.loading = 'lazy';
      const stage = document.createElement('button');
      stage.className = 'frame';
      stage.setAttribute('aria-label','Open '+name+' · '+label);
      let current = 0;
      function display(target,file,index) {
        target.onload = () => target.classList.toggle('portrait',target.naturalHeight > target.naturalWidth);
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
}
