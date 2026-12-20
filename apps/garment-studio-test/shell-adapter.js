/* Direct, temporary personal-test route: shared VESA header, one menu owner.
   No auth guard: the preview is public; no customer or order data should be used. */
'use strict';
(function(){
  const get=id=>document.getElementById(id);
  const dialog=get('menuDialog'),menuTitle=get('menuTitle'),menuItems=get('menuItems');
  const closeDrawer=()=>{const header=document.querySelector('[data-vesa-workspace="garment-studio-test"]');if(header){header.dataset.menuOpen='false';header.querySelector('[data-vesa-mobile-menu]')?.setAttribute('aria-expanded','false')}};
  const jump=(id,focus)=>{const el=get(id);if(el){el.scrollIntoView({block:'start',behavior:'smooth'});if(focus)get(focus)?.focus({preventScroll:true})}};
  const action=(id)=>()=>get(id)?.click();
  const selectTab=(name)=>()=>{document.querySelector('[data-tab="'+name+'"]')?.click();jump('customizePanel')};
  const commands={
    Edit:[['Undo last change',action('undoBtn')],['Select design panel',()=>{selectTab('design')();jump('patternCard')}],['Add text',()=>{selectTab('design')();get('textBtn').click()}],['Upload artwork',()=>{selectTab('design')();get('uploadBtn').click()}]],
    View:[['3D + artwork panel',()=>{get('splitMode').click();jump('viewerCard')}],['3D only',()=>{get('singleMode').click();jump('viewerCard')}],['Reset 3D view',()=>{get('resetView').click();jump('viewerCard')}]],
    Tools:[['Product specifications',selectTab('spec')],['Sample RFQ requirements',selectTab('order')],['Artwork and colour',selectTab('design')]]
  };
  function openHelp(){closeDrawer();get('helpDialog').showModal()}
  function menu(name){
    closeDrawer();
    if(name==='Home'){jump('styleLibrary','search');return}
    if(name==='File'){get('exportDialog').showModal();return}
    if(name==='Help'){openHelp();return}
    const options=commands[name];if(!options)return;
    menuTitle.textContent=name;menuItems.replaceChildren();
    for(const [label,fn] of options){let b=document.createElement('button');b.type='button';b.className='export-option';b.textContent=label;b.onclick=()=>{dialog.close();fn()};menuItems.append(b)}
    dialog.showModal();
  }
  const session=window.VesaAuth?.session?.();
  const shell=new VesaWorkspaceShell.VesaWorkspaceShell({root:document.body,descriptor:{id:'garment-studio-test',name:'Garment Studio',route:'/apps/garment-studio-test/',userLabel:session?.name||'Test preview',userRole:session?.role||'',contentTarget:'#studioMain',savedState:'Saving…'},callbacks:{menu}});
  shell.mount();
  window.VESAStudioShell=shell;
  get('aboutPreview').onclick=openHelp;
})();
