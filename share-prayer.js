const SHARE_TEXT='A prayer to carry with you today. Read today\u2019s full devotional here:';
const SHARE_URL='https://jewelcitychurchgombe.github.io/jewel-city-devotional/';
document.addEventListener('click',async ev=>{
  const btn=ev.target.closest('.share-prayer');if(!btn)return;
  ev.preventDefault();
  const date=btn.dataset.date,url='images/prayer-'+date+'.png';
  let blob=null;
  try{const r=await fetch(url);if(r.ok)blob=await r.blob();}catch(e){}
  if(blob){
    const f=new File([blob],'jewel-city-prayer-'+date+'.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){
      try{
        await navigator.share({files:[f],title:'Jewel City Daily Prayer',text:SHARE_TEXT,url:SHARE_URL});
        return;
      }catch(e){
        if(e&&e.name==='AbortError')return;
      }
    }
    openShareMenu(SHARE_TEXT,SHARE_URL);
  }else{
    openShareMenu('Read the Jewel City Daily Devotional',SHARE_URL);
  }
});
function openShareMenu(text,u){
  let m=document.getElementById('share-menu');if(m)m.remove();
  const enc=encodeURIComponent(text+' '+u);
  m=document.createElement('div');m.id='share-menu';
  m.innerHTML="<a href='https://wa.me/?text="+enc+"' target='_blank' rel='noopener'>WhatsApp</a>"
   +"<a href='https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(u)+"' target='_blank' rel='noopener'>Facebook</a>"
   +"<a href='https://twitter.com/intent/tweet?text="+enc+"' target='_blank' rel='noopener'>X</a>"
   +"<a href='https://t.me/share/url?url="+encodeURIComponent(u)+"&text="+encodeURIComponent(text)+"' target='_blank' rel='noopener'>Telegram</a>"
   +"<button type='button' class='copy-link'>Copy link</button>";
  document.body.appendChild(m);
  m.addEventListener('click',e2=>{
    if(e2.target.closest('.copy-link')){if(navigator.clipboard)navigator.clipboard.writeText(u);m.remove();return;}
    if(e2.target.closest('a'))m.remove();
  });
  requestAnimationFrame(()=>document.addEventListener('click',function h(e3){
    if(!m.contains(e3.target)){m.remove();document.removeEventListener('click',h);}
  }));
}
