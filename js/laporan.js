let dataLap=[];
const HADIR=['Hadir','Terlambat','Dinas'],JUDUL=['Nama','NIP','Tanggal','Jam Masuk','Jam Pulang','Kehadiran','Keterangan','Jam Lembur','Menit Lembur'];
const tglWIT=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jayapura'});
async function muatLaporan(){
  if(!$('dari').value){$('sampai').value=tglWIT();$('dari').value=tglWIT().slice(0,8)+'01'}
  $('ringkas').textContent='Memuat…';$('grafik').replaceChildren();dataLap=[];
  const sesi=s;
  try{const d=await api({action:'laporan',token:s.token,dari:$('dari').value,sampai:$('sampai').value});if(s!==sesi)return;dataLap=d}catch(e){$('ringkas').textContent=e.message;return}
  const hari=dataLap.filter(r=>r[2]===tglWIT()),n=f=>hari.filter(f).length;
  $('ringkas').textContent=`Hari ini: hadir ${n(r=>HADIR.includes(r[5]))}, terlambat ${n(r=>r[5]==='Terlambat')}, dinas ${n(r=>r[5]==='Dinas')}, tidak hadir/belum absen ${n(r=>!HADIR.includes(r[5]))}.`
    +(n(r=>r[5]==='Belum Absen')?' Belum absen: '+hari.filter(r=>r[5]==='Belum Absen').map(r=>r[0]).join(', '):'');
  [...new Set(dataLap.map(r=>r[2]))].forEach(t=>{
    const x=dataLap.filter(r=>r[2]===t),h=x.filter(r=>HADIR.includes(r[5])).length,el=document.createElement('div');
    el.style.margin='6px 0';el.textContent=`${t}: ${h}/${x.length} hadir`;
    const bar=document.createElement('div');bar.style.cssText=`height:8px;border-radius:8px;background:#0e9aaa;width:${100*h/x.length}%`;el.append(bar);$('grafik').append(el);
  });
}
function pustaka(url){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${url}"]`))return ok();const e=document.createElement('script');e.src=url;e.onload=ok;e.onerror=()=>{e.remove();no(new Error('Gagal memuat pustaka. Cek internet.'))};document.head.append(e)})}
function logo(){const f=$('logo').files[0];return f?new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)}):null}
function unduh(blob,nama){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const nama=()=>`Laporan_Absen_${$('dari').value}_${$('sampai').value}`;
const kepala=()=>`${$('instansi').value||'Nama Instansi'} · Laporan Absensi ${$('dari').value} s.d. ${$('sampai').value}`;
async function excel(){
  await pustaka('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js');
  const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Detail'),rk=wb.addWorksheet('Rekap'),g=await logo();
  const jam=t=>t?(+t.slice(0,2)*60 + +t.slice(3,5))/1440:'';
  ws.addRow([kepala()]);ws.addRow([]);ws.addRow([]);ws.addRow([...JUDUL,'Menit Kerja','Lama Kerja','Lama Lembur']).font={bold:true};
  if(g)ws.addImage(wb.addImage({base64:g,extension:g.includes('image/png')?'png':'jpeg'}),{tl:{col:7,row:0},ext:{width:90,height:45}});
  dataLap.forEach(r=>{const x=ws.addRow([r[0],r[1],r[2],jam(r[3]),jam(r[4]),r[5],r[6],r[7],r[8]]),i=x.number;x.getCell(12).value={formula:`INT(I${i}/60)&" jam "&MOD(I${i},60)&" menit"`};x.getCell(4).numFmt=x.getCell(5).numFmt='hh:mm';
    x.getCell(10).value={formula:`IF(AND(ISNUMBER(D${i}),ISNUMBER(E${i})),ROUND((E${i}-D${i})*1440,0),"")`};
    x.getCell(11).value={formula:`IF(ISNUMBER(J${i}),INT(J${i}/60)&" jam "&MOD(J${i},60)&" menit","")`}});
  ws.columns.forEach(c=>c.width=18);ws.views=[{state:'frozen',ySplit:4}];ws.autoFilter=`A4:L${4+dataLap.length}`;
  const status=[...new Set(dataLap.map(r=>r[5]))],orang=new Map(dataLap.map(r=>[r[1],r[0]]));
  rk.addRow(['Nama','NIP',...status,'Menit Lembur']).font={bold:true};
  orang.forEach((nm,nip)=>{const x=rk.addRow([nm,nip]);status.forEach((st,k)=>x.getCell(k+3).value={formula:`COUNTIFS(Detail!$B:$B,$B${x.number},Detail!$F:$F,"${st}")`});x.getCell(status.length+3).value={formula:`SUMIFS(Detail!$I:$I,Detail!$B:$B,$B${x.number})`}});
  rk.columns.forEach(c=>c.width=18);
  unduh(new Blob([await wb.xlsx.writeBuffer()]),nama()+'.xlsx');
}
async function pdf(){
  await pustaka('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js');
  await pustaka('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js');
  const d=new jspdf.jsPDF({orientation:'landscape'}),g=await logo();
  if(g)d.addImage(g,14,6,30,15);
  d.setFontSize(13);d.text(kepala(),g?50:14,15);
  d.autoTable({startY:26,head:[JUDUL],body:dataLap,styles:{fontSize:8}});
  d.save(nama()+'.pdf');
}
async function ekspor(btn,fn){
  if(!dataLap.length){$('msg').textContent='Tampilkan data dulu.';return}
  btn.disabled=true;$('msg').textContent='Menyiapkan berkas…';
  try{await fn();$('msg').textContent='Berkas diunduh.'}catch(e){$('msg').textContent=e.message}finally{btn.disabled=false}
}
$('tampilkan').onclick=muatLaporan;
$('dari').onchange=$('sampai').onchange=()=>{dataLap=[];$('ringkas').textContent='Tekan Tampilkan.';$('grafik').replaceChildren()};
$('xlsx').onclick=e=>ekspor(e.target,excel);$('pdf').onclick=e=>ekspor(e.target,pdf);
$('keluar').addEventListener('click',()=>{dataLap=[];$('ringkas').textContent='';$('grafik').replaceChildren()});
