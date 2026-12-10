let dataLap=[];
const HADIR=['Hadir','Terlambat','Dinas'],JUDUL=['Nama','NIP','Tanggal','Jam Masuk','Jam Pulang','Kehadiran','Keterangan','Jam Lembur','Menit Lembur'];
const KAT=[['ok','Tepat waktu','--s-ok'],['late','Terlambat','--s-late'],['dinas','Dinas','--s-travel'],['izin','Sakit/Cuti/Izin','--s-info'],['absen','Tidak hadir','--s-bad'],['libur','Libur','--s-libur']];
const tglWIT=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jayapura'});
const geser=(t,n)=>{const d=new Date(t+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10)};
function kat(st){st=String(st||'');if(st==='Hadir')return'ok';if(st==='Terlambat')return'late';if(/Dinas/.test(st))return'dinas';if(/^(Sakit|Cuti|Izin)/.test(st))return'izin';if(/Libur/.test(st))return'libur';return'absen'}
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const jm=m=>+m?`${Math.floor(m/60)}j ${m%60}m`:'–';
const T={kol:2,arah:-1,hal:1},PER=10;

/* ---------- penyimpanan ringan di perangkat ---------- */
const LS={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}};
let logoData=LS.g('gf-logo');
$('instansi').value=LS.g('gf-instansi')||(window.BRAND&&BRAND.INSTANSI)||'';$('ttdNama').value=LS.g('gf-ttd-nama')||'';$('ttdNip').value=LS.g('gf-ttd-nip')||'';
$('instansi').oninput=()=>LS.s('gf-instansi',$('instansi').value);$('ttdNama').oninput=()=>LS.s('gf-ttd-nama',$('ttdNama').value);$('ttdNip').oninput=()=>LS.s('gf-ttd-nip',$('ttdNip').value);
function pratinjauLogo(){$('logoPrev').hidden=$('logoHapus').hidden=!logoData;if(logoData)$('logoPrev').src=logoData}
function kecilkan(f){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=no;r.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const k=Math.min(1,240/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL(f.type==='image/png'?'image/png':'image/jpeg',.9))};im.src=r.result};r.readAsDataURL(f)})}
function urlKeData(u){return new Promise(ok=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);try{ok(c.toDataURL(/\.png$/i.test(u)?'image/png':'image/jpeg',.9))}catch(e){ok(null)}};im.onerror=()=>ok(null);im.src=u})}
async function logoLaporan(){return logoData||(window.BRAND&&BRAND.LOGO?await urlKeData(BRAND.LOGO):null)}
function dimensi(u){return new Promise(ok=>{const im=new Image();im.onload=()=>ok([im.width,im.height]);im.onerror=()=>ok([1,1]);im.src=u})}
$('logo').onchange=async()=>{const f=$('logo').files[0];if(!f)return;try{logoData=await kecilkan(f);LS.s('gf-logo',logoData);pratinjauLogo()}catch(e){$('msg').textContent='Logo tidak bisa dibaca.'}};
$('logoHapus').onclick=()=>{logoData=null;LS.s('gf-logo',null);$('logo').value='';pratinjauLogo()};
pratinjauLogo();

/* ---------- dashboard ---------- */
function kosongDash(){['kpi','papan','legend','donat','grafik','pager'].forEach(i=>$(i).replaceChildren());$('tbl').replaceChildren()}
async function muatLaporan(){
  if(!$('dari').value){$('sampai').value=tglWIT();$('dari').value=tglWIT().slice(0,8)+'01'}
  $('ringkas').textContent='Memuat…';kosongDash();dataLap=[];T.hal=1;
  const sesi=s;
  try{const d=await api({action:'laporan',token:s.token,dari:$('dari').value,sampai:$('sampai').value});if(s!==sesi)return;dataLap=d}catch(e){$('ringkas').textContent=e.message;return}
  gambarDash();
}
function legenda(box,daftar){box.replaceChildren(...daftar.filter(x=>x[2]>0||x[3]).map(([k,nm,n])=>{const sp=el('span');sp.style.setProperty('--c',`var(${KAT.find(a=>a[0]===k)[2]})`);sp.append(el('i'),document.createTextNode(nm+' '),el('b','tnum',String(n)));return sp}))}
function gambarDash(){
  if(!dataLap.length){$('ringkas').textContent='Tidak ada data pada rentang ini.';kosongDash();return}
  const tgls=[...new Set(dataLap.map(r=>r[2]))].sort(),tHari=tgls.includes(tglWIT())?tglWIT():tgls[tgls.length-1];
  const hari=dataLap.filter(r=>r[2]===tHari),cnt=k=>hari.filter(r=>kat(r[5])===k).length,hadir=hari.filter(r=>HADIR.includes(r[5])).length;
  $('ringkas').textContent=`${tHari===tglWIT()?'Hari ini':tHari} · ${hari.length} pegawai · ${dataLap.length} catatan pada periode`;
  /* KPI */
  $('kpi').replaceChildren(...[['k-all','Pegawai',hari.length,''],['k-ok','Hadir',hadir,hari.length?Math.round(100*hadir/hari.length)+'% dari pegawai':''],['k-late','Terlambat',cnt('late'),''],['k-travel','Dinas',cnt('dinas'),''],['k-info','Sakit/Cuti/Izin',cnt('izin'),''],['k-bad','Tidak hadir',cnt('absen'),'']]
    .map(([c,t,n,sub])=>{const k=el('div','kpi '+c);k.append(el('small','',t),el('b','',String(n)),el('span','',sub||' '));return k}));
  /* papan kehadiran (maks. 100 kotak) */
  $('papanJudul').textContent='Papan kehadiran · '+tHari;
  const urut=KAT.map(k=>k[0]),papan=hari.slice().sort((a,b)=>urut.indexOf(kat(a[5]))-urut.indexOf(kat(b[5]))||String(a[0]).localeCompare(String(b[0]),'id'));
  $('papan').replaceChildren(...papan.slice(0,100).map(r=>{const b=el('button','box '+kat(r[5]));b.type='button';b.title=b.ariaLabel=`${r[0]}: ${r[5]}`;
    b.onclick=()=>{$('cari').value=r[0];$('fSt').value='';T.hal=1;tabel();$('tbl').scrollIntoView({behavior:'smooth',block:'center'})};return b}));
  if(papan.length>100)$('papan').append(el('span','note','+'+(papan.length-100)+' lagi (lihat tabel)'));
  legenda($('legend'),KAT.map(([k,nm])=>[k,nm,cnt(k)]));
  /* donat komposisi periode */
  const tot={};dataLap.forEach(r=>{const k=kat(r[5]);tot[k]=(tot[k]||0)+1});
  const nl=dataLap.filter(r=>kat(r[5])!=='libur').length,hd=dataLap.filter(r=>HADIR.includes(r[5])).length;
  let a=0;const seg=KAT.filter(k=>tot[k[0]]).map(([k,nm,v])=>{const p=100*tot[k]/dataLap.length,s0=a;a+=p;return`var(${v}) ${s0}% ${a}%`});
  const ring=el('div','ring');ring.style.background=`conic-gradient(${seg.join(',')})`;ring.setAttribute('role','img');ring.setAttribute('aria-label','Komposisi status periode');
  const mid=el('b','',nl?Math.round(100*hd/nl)+'%':'–');mid.append(el('small','','hadir'));ring.append(mid);
  const lg=el('div','legend');legenda(lg,KAT.map(([k,nm])=>[k,nm,tot[k]||0]));
  $('donat').replaceChildren(ring,lg);
  /* tren harian */
  const per=tgls.map(t=>{const x=dataLap.filter(r=>r[2]===t),c={};x.forEach(r=>{const k=kat(r[5]);c[k]=(c[k]||0)+1});return{t,n:x.length,c}}),mx=Math.max(...per.map(p=>p.n));
  const tren=el('div','tren');tren.setAttribute('role','img');tren.setAttribute('aria-label','Tren kehadiran harian');
  per.forEach(p=>{const col=el('div','col');col.style.height=(100*p.n/mx)+'%';col.title=p.t+': '+KAT.filter(k=>p.c[k[0]]).map(k=>k[1]+' '+p.c[k[0]]).join(', ');
    KAT.forEach(([k])=>{if(p.c[k]){const i=el('i',k);i.style.flex=p.c[k]+' 1 0';col.append(i)}});tren.append(col)});
  const x=el('div','tren-x');[per[0].t,per[Math.floor((per.length-1)/2)].t,per[per.length-1].t].forEach(t=>x.append(el('span','',t)));
  const lg2=el('div','legend');legenda(lg2,KAT.map(([k,nm])=>[k,nm,tot[k]||0]));
  $('grafik').replaceChildren(tren,x,lg2);
  tabel();
}
/* ---------- tabel: cari, filter, urut, halaman ---------- */
const KOL=[['Nama',0],['NIP',1],['Tanggal',2],['Masuk',3],['Pulang',4],['Status',5],['Ket.',6],['Lembur',8]];
function tabel(){
  const q=$('cari').value.trim().toLowerCase(),f=$('fSt').value;
  const rows=dataLap.filter(r=>(!q||String(r[0]).toLowerCase().includes(q)||String(r[1]).toLowerCase().includes(q))&&(!f||kat(r[5])===f))
    .sort((a,b)=>{const x=a[T.kol],y=b[T.kol];return(T.kol===8?(+x||0)-(+y||0):String(x??'').localeCompare(String(y??''),'id',{numeric:true}))*T.arah});
  const hal=Math.max(1,Math.ceil(rows.length/PER));T.hal=Math.min(Math.max(1,T.hal),hal);
  const th=el('thead'),tr=el('tr');
  KOL.forEach(([nm,i])=>{const h=el('th','',nm+(T.kol===i?(T.arah>0?' ▲':' ▼'):''));h.tabIndex=0;if(T.kol===i)h.setAttribute('aria-sort',T.arah>0?'ascending':'descending');
    const ubah=()=>{T.arah=T.kol===i?-T.arah:1;T.kol=i;T.hal=1;tabel()};h.onclick=ubah;h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ubah()}};tr.append(h)});
  th.append(tr);const tb=el('tbody');
  if(!rows.length){const r=el('tr'),c=el('td','kosong','Tidak ada data yang cocok.');c.colSpan=KOL.length;r.append(c);tb.append(r)}
  rows.slice((T.hal-1)*PER,T.hal*PER).forEach(r=>{const x=el('tr');
    [r[0],r[1],r[2],r[3]||'–',r[4]||'–'].forEach(v=>x.append(el('td','',String(v))));
    const st=el('td'),b=el('span','badge '+kelas(r[5]),String(r[5]));st.append(b);x.append(st,el('td','',String(r[6]||'')),el('td','tnum',jm(r[8])));tb.append(x)});
  $('tbl').replaceChildren(th,tb);
  const p=$('pager'),a=(T.hal-1)*PER+1,z=Math.min(T.hal*PER,rows.length);
  const mk=(t,d)=>{const b=el('button','btn gh sm',t);b.type='button';b.disabled=T.hal+d<1||T.hal+d>hal;b.onclick=()=>{T.hal+=d;tabel()};return b};
  const nav=el('div','row');nav.append(mk('‹ Sebelumnya',-1),el('span','tnum',`Hal. ${T.hal} / ${hal}`),mk('Berikutnya ›',1));
  p.replaceChildren(el('span','tnum',rows.length?`${a}–${z} dari ${rows.length}`:'0 data'),nav);
}
$('cari').oninput=()=>{T.hal=1;tabel()};$('fSt').onchange=()=>{T.hal=1;tabel()};
/* ---------- rentang cepat ---------- */
function rentang(d,s2){$('dari').value=d;$('sampai').value=s2;muatLaporan()}
$('rHari').onclick=()=>rentang(tglWIT(),tglWIT());$('r7').onclick=()=>rentang(geser(tglWIT(),6),tglWIT());$('r30').onclick=()=>rentang(geser(tglWIT(),29),tglWIT());$('rBulan').onclick=()=>rentang(tglWIT().slice(0,8)+'01',tglWIT());
/* ---------- ekspor ---------- */
function pustaka(url){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${url}"]`))return ok();const e=document.createElement('script');e.src=url;e.onload=ok;e.onerror=()=>{e.remove();no(new Error('Gagal memuat pustaka. Cek internet.'))};document.head.append(e)})}
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const nama=()=>`Laporan_Absen_${$('dari').value}_${$('sampai').value}`;
const instansi=()=>$('instansi').value.trim()||(window.BRAND&&BRAND.INSTANSI)||'Nama Instansi';
const kepala=()=>`${instansi()} · Laporan Absensi ${$('dari').value} s.d. ${$('sampai').value}`;
const tglCetak=()=>new Date().toLocaleDateString('id-ID',{timeZone:'Asia/Jayapura',day:'numeric',month:'long',year:'numeric'});
function hitung(){const c={};dataLap.forEach(r=>{const k=kat(r[5]);c[k]=(c[k]||0)+1});return{c,orang:new Set(dataLap.map(r=>r[1])).size}}
async function excel(){
  await pustaka('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
  const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Detail'),rk=wb.addWorksheet('Rekap'),g=await logoLaporan();
  const jam=t=>t?(+t.slice(0,2)*60 + +t.slice(3,5))/1440:'';
  ws.addRow([kepala()]).font={bold:true,size:13};ws.addRow([]);ws.addRow([]);ws.addRow([...JUDUL,'Menit Kerja','Lama Kerja','Lama Lembur']).font={bold:true};
  if(g){const[w,h]=await dimensi(g);ws.addImage(wb.addImage({base64:g,extension:g.includes('image/png')?'png':'jpeg'}),{tl:{col:7,row:0},ext:{width:Math.min(120,60*w/h),height:60}})}
  dataLap.forEach(r=>{const x=ws.addRow([r[0],r[1],r[2],jam(r[3]),jam(r[4]),r[5],r[6],r[7],r[8]]),i=x.number;x.getCell(12).value={formula:`INT(I${i}/60)&" jam "&MOD(I${i},60)&" menit"`};x.getCell(4).numFmt=x.getCell(5).numFmt='hh:mm';
    x.getCell(10).value={formula:`IF(AND(ISNUMBER(D${i}),ISNUMBER(E${i})),ROUND((E${i}-D${i})*1440,0),"")`};
    x.getCell(11).value={formula:`IF(ISNUMBER(J${i}),INT(J${i}/60)&" jam "&MOD(J${i},60)&" menit","")`}});
  ws.columns.forEach(c=>c.width=18);ws.views=[{state:'frozen',ySplit:4}];ws.autoFilter=`A4:L${4+dataLap.length}`;
  const b=5+dataLap.length+1;ws.getCell(`A${b}`).value='Dicetak: '+tglCetak();ws.getCell(`A${b+1}`).value='Mengetahui,';ws.getCell(`A${b+4}`).value=$('ttdNama').value.trim()||'(................................)';ws.getCell(`A${b+5}`).value=$('ttdNip').value.trim()?'NIP. '+$('ttdNip').value.trim():'';
  const status=[...new Set(dataLap.map(r=>r[5]))],orang=new Map(dataLap.map(r=>[r[1],r[0]]));
  rk.addRow(['Nama','NIP',...status,'Menit Lembur']).font={bold:true};
  orang.forEach((nm,nip)=>{const x=rk.addRow([nm,nip]);status.forEach((st,k)=>x.getCell(k+3).value={formula:`COUNTIFS(Detail!$B:$B,$B${x.number},Detail!$F:$F,"${st}")`});x.getCell(status.length+3).value={formula:`SUMIFS(Detail!$I:$I,Detail!$B:$B,$B${x.number})`}});
  rk.columns.forEach(c=>c.width=18);
  unduh(new Blob([await wb.xlsx.writeBuffer()]),nama()+'.xlsx');
}
async function pdf(){
  await pustaka('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
  await pustaka('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js');
  const d=new jspdf.jsPDF({orientation:'landscape'}),g=await logoLaporan(),W=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight();let x0=14;
  if(g){const[w,h]=await dimensi(g),hh=14,ww=Math.min(40,hh*w/h);d.addImage(g,14,6,ww,hh);x0=14+ww+4}
  d.setFontSize(13);d.setFont(undefined,'bold');d.text(instansi(),x0,12);d.setFont(undefined,'normal');d.setFontSize(10);d.text(`Laporan Absensi ${$('dari').value} s.d. ${$('sampai').value}`,x0,18);
  const{c,orang}=hitung();d.setFontSize(9);
  d.text(`Pegawai: ${orang}  ·  Catatan: ${dataLap.length}  ·  `+KAT.map(([k,nm])=>`${nm}: ${c[k]||0}`).join('  ·  '),14,27);
  d.autoTable({startY:31,head:[JUDUL],body:dataLap,styles:{fontSize:8},headStyles:{fillColor:[37,103,189]},margin:{left:14,right:14,bottom:16}});
  let y=d.lastAutoTable.finalY+10;if(y+44>H-14){d.addPage();y=20}
  const X=W-14-70;d.setFontSize(10);d.text('Dicetak: '+tglCetak(),X,y);d.text('Mengetahui,',X,y+7);
  d.text($('ttdNama').value.trim()||'(................................)',X,y+32);d.text($('ttdNip').value.trim()?'NIP. '+$('ttdNip').value.trim():'NIP. ...........................',X,y+38);
  const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(8);d.text(`Halaman ${i} dari ${n}`,W/2,H-6,{align:'center'})}
  d.save(nama()+'.pdf');
}
async function ekspor(btn,fn){
  if(!dataLap.length){$('msg').textContent='Tampilkan data dulu.';return}
  btn.disabled=true;$('msg').textContent='Menyiapkan berkas…';
  try{await fn();$('msg').textContent='Berkas diunduh.'}catch(e){$('msg').textContent=e.message}finally{btn.disabled=false}
}
$('tampilkan').onclick=muatLaporan;
$('dari').onchange=$('sampai').onchange=()=>{dataLap=[];$('ringkas').textContent='Tekan Tampilkan.';kosongDash()};
$('xlsx').onclick=e=>ekspor(e.currentTarget,excel);$('pdf').onclick=e=>ekspor(e.currentTarget,pdf);
$('keluar').addEventListener('click',()=>{dataLap=[];$('ringkas').textContent='';kosongDash();$('cari').value='';$('fSt').value=''});
