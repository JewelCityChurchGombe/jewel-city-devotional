const SHARE_TEXT='A prayer to carry with you today. Read today\u2019s full devotional here:';
const SHARE_URL='https://jewelcitychurchgombe.github.io/jewel-city-devotional/';
document.addEventListener('click',async ev=>{
  let btn=null;
  try{btn=(ev.target&&ev.target.closest)?ev.target.closest('.share-prayer'):null;}catch(e){btn=null;}
  if(!btn)return;
  if(ev.cancelable)ev.preventDefault();
  const date=btn.getAttribute('data-date')||'',imgUrl='images/prayer-'+date+'.png';
  let blob=null;
  try{const r=await fetch(imgUrl);if(r.ok)blob=await r.blob();}catch(e){}
  if(blob){
    let shared=false;
    try{
      const f=new File([blob],'word-of-righteousness-prayer-'+date+'.png',{type:'image/png'});
      let can=false;
      try{can=!!(navigator.canShare&&navigator.canShare({files:[f]}));}catch(e){can=false;}
      if(can&&navigator.share){
        const p=navigator.share({files:[f],title:'Word of Righteousness Daily Prayer',text:SHARE_TEXT,url:SHARE_URL});
        const raced=await Promise.race([
          p.then(function(){return true;},function(err){return {err:err};}),
          new Promise(function(res){setTimeout(function(){res('stalled');},3000);})
        ]);
        if(raced===true){shared=true;}
        else if(raced&&raced.err&&raced.err.name==='AbortError'){return;}
      }
    }catch(e){
      if(e&&e.name==='AbortError')return;
    }
    if(shared)return;
  }
  openShareMenu(blob,SHARE_URL,imgUrl,date);
});
function openShareMenu(hasImage,u,imgUrl,date){
  let m=document.getElementById('share-menu');if(m)m.remove();
  const text=hasImage?SHARE_TEXT:('Read the Word of Righteousness Devotional. '+SHARE_TEXT);
  const enc=encodeURIComponent(text+' '+u);
  m=document.createElement('div');m.id='share-menu';
  let html="<a href='https://wa.me/?text="+enc+"' target='_blank' rel='noopener'>WhatsApp</a>"
   +"<a href='https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(u)+"' target='_blank' rel='noopener'>Facebook</a>"
   +"<a href='https://twitter.com/intent/tweet?text="+enc+"' target='_blank' rel='noopener'>X</a>"
   +"<a href='https://t.me/share/url?url="+encodeURIComponent(u)+"&text="+encodeURIComponent(text)+"' target='_blank' rel='noopener'>Telegram</a>";
  if(imgUrl)html+="<a href='"+imgUrl+"' target='_blank' rel='noopener'>Prayer image</a>";
  html+="<button type='button' class='copy-link'>Copy link</button>";
  m.innerHTML=html;
  document.body.appendChild(m);
  m.addEventListener('click',e2=>{
    if(e2.target.closest('.copy-link')){if(navigator.clipboard)navigator.clipboard.writeText(u);m.remove();return;}
    if(e2.target.closest('a'))m.remove();
  });
  requestAnimationFrame(()=>document.addEventListener('click',function h(e3){
    if(!m.contains(e3.target)){m.remove();document.removeEventListener('click',h);}
  }));
}
