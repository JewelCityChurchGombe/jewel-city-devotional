const SHARE_TEXT='A prayer to carry with you today. Read today\u2019s full devotional here:';
const SHARE_URL='https://jewelcitychurchgombe.github.io/jewel-city-devotional/';
const _prayerCache={};
function fetchPrayer(date){
  if(!date)return Promise.resolve(null);
  if(_prayerCache[date])return Promise.resolve(_prayerCache[date]);
  if(_prayerCache['pending-'+date])return _prayerCache['pending-'+date];
  const p=fetch('images/prayer-'+date+'.png',{cache:'no-cache'})
    .then(function(r){return r.ok?r.blob():null;})
    .then(function(b){if(b)_prayerCache[date]=b;delete _prayerCache['pending-'+date];return b;})
    .catch(function(){delete _prayerCache['pending-'+date];return null;});
  _prayerCache['pending-'+date]=p;
  return p;
}
function warmPrayer(){
  const btn=document.querySelector('.share-prayer');
  if(btn&&btn.getAttribute('data-date'))fetchPrayer(btn.getAttribute('data-date'));
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',warmPrayer);}else{warmPrayer();}

document.addEventListener('click',async ev=>{
  let btn=null;
  try{btn=(ev.target&&ev.target.closest)?ev.target.closest('.share-prayer'):null;}catch(e){btn=null;}
  if(!btn)return;
  if(ev.cancelable)ev.preventDefault();
  const date=btn.getAttribute('data-date')||'';
  const blob=await fetchPrayer(date);
  if(blob){
    try{
      const f=new File([blob],'word-of-righteousness-prayer-'+date+'.png',{type:'image/png'});
      let can=false;
      try{can=!!(navigator.canShare&&navigator.canShare({files:[f]}));}catch(e){can=false;}
      if(can&&navigator.share){
        await navigator.share({files:[f],title:'Word of Righteousness Daily Prayer',text:SHARE_TEXT,url:SHARE_URL});
        return;
      }
    }catch(e){
      if(e&&e.name==='AbortError')return;
    }
  }
  openShareMenu(blob,SHARE_URL,'images/prayer-'+date+'.png',date);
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
