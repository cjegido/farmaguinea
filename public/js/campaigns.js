(() => {
  const toggle=document.getElementById('audience-exclude');
  const note=document.getElementById('exclude-result');
  function exclusion(change) {
    try {
      const key='fg_audience_excluded';
      let off=localStorage.getItem(key)==='1';
      if(change){
        if(off) localStorage.removeItem(key);
        else localStorage.setItem(key,'1');
        sessionStorage.removeItem('fg_tab_activity_v1');
        off=!off;
      }
      toggle.textContent=off?'Volver a incluir este navegador':'Excluir este navegador';
      note.textContent=off?'Pruebas excluidas.':'Las visitas sin iniciar sesión pueden contabilizarse.';
    } catch { note.textContent='No se pudo acceder al almacenamiento del navegador.'; }
  }
  exclusion(false);
  toggle.addEventListener('click',()=>exclusion(true));
  const source=document.getElementById('campaign-source');
  const name=document.getElementById('campaign-name');
  const output=document.getElementById('campaign-url');
  const status=document.getElementById('copy-result');
  function update(){
    const url=new URL(name.value==='captacion'?'/registro':'/', 'https://farmaguinea.com');
    url.searchParams.set('utm_source',source.value);
    url.searchParams.set('utm_campaign',name.value);
    output.value=url.href;
    status.textContent='';
  }
  source.addEventListener('change',update);
  name.addEventListener('change',update);
  update();
  document.getElementById('copy-campaign').addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText(output.value); status.textContent=' Enlace copiado.';}
    catch {output.select();status.textContent=' Copia el texto seleccionado.';}
  });
})();
