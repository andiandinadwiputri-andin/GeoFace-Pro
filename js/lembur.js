const lama=m=>`${Math.floor(m/60)} jam ${m%60} menit`;
let jalanL=false;
function tombolL(teks,fn){const b=document.createElement('button');b.type='button';b.textContent=teks;b.onclick=fn;return b}
function gambarL(d){
  jalanL=d.some(x=>x.status==='Berjalan');$('lembur').textContent=jalanL?'Selesai lembur':'Mulai lembur';$('uraian').hidden=jalanL;
  isi('riwL',d.map(x=>`${x.mulai}${x.selesai?' s.d. '+x.selesai.slice(11)+', '+lama(x.menit):''}: ${x.status}`));
}
async function muatLembur(){if(!s)return;const sesi=s;try{const d=await api({action:'lembur',op:'status',token:s.token});if(s===sesi)gambarL(d)}catch(e){$('msg').textContent=e.message}}
$('lembur').onclick=e=>{
  if(!confirm($('lembur').textContent+' sekarang?'))return;
  jalankan(e.target,async()=>{
    const p=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,()=>no(new Error('Izinkan akses lokasi.')),{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
    const foto=await ambilFoto(p);
    gambarL(await api({action:'lembur',op:jalanL?'selesai':'mulai',uraian:$('uraian').value,foto,lat:p.coords.latitude,lon:p.coords.longitude,akurasi:p.coords.accuracy,token:s.token}));
    $('uraian').value='';
  });
};
async function antreanL(body){
  const el=$('antreL');el.textContent='Memuat…';
  try{
    const d=await api({action:'lembur',token:s.token,...body});el.textContent=d.length?'':'Tidak ada lembur menunggu.';
    d.forEach(x=>{const p=document.createElement('p');p.textContent=`${x.nama}: ${x.mulai} s.d. ${x.selesai}, ${lama(x.menit)}. ${x.uraian}`;el.append(p);
      [['Setujui','Disetujui'],['Tolak','Ditolak']].forEach(([t,putusan])=>el.append(tombolL(t,()=>confirm(t+' lembur '+x.nama+'?')&&antreanL({op:'putuskan',id:x.id,putusan}))))});
  }catch(e){el.textContent=e.message}
}
$('navAcc').addEventListener('click',()=>antreanL({op:'antrean'}));
$('keluar').addEventListener('click',()=>{$('riwL').replaceChildren();$('antreL').replaceChildren();$('uraian').value=''});
muatLembur();
