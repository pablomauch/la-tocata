/* La Tocata · portadas inventadas para el modo demo */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=mulberry32(1979),rnd=(a=0,b=1)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)];
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function grain(ctx,w,h,amt){const im=ctx.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){const n=(R()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n}ctx.putImageData(im,0,0)}
export const COVERS = [
  ['MAREA BAJA','Sal y cobre'],['LOS PRISMAS','Luz partida'],['NEÓN SUR','Avenida'],['ALTIPLANO','Viento blanco'],
  ['SATÉLITE','Órbita baja'],['HUMO AZUL','Madrugada'],['LA FUGA','Kilómetro cero'],['TERCIOPELO','Rojo lento'],
  ['VALPARAÍSO CLUB','Cerro arriba'],['COBRE','Fundición'],['OASIS DEL NORTE','Espejismo'],['FAROS','Señales'],
  ['NIEBLA','Puerto'],['LOS ANDES','Cumbre'],['ESTÁTICA','Frecuencia'],['PARAÍSO','Lado B']];
function coverAtlas(){
  const S=2048,n=4,s=S/n;const [c,x]=cv(S,S);
  const pals=[['#e8d5b0','#c2452d','#1f2a44'],['#0f1d2b','#f2b134','#ed553b'],['#f4efe6','#111','#d7263d'],['#1b4332','#95d5b2','#f6bd60'],['#22223b','#c9ada7','#f2e9e4'],['#3a0ca3','#f72585','#4cc9f0'],['#f6f0e4','#2b6cb0','#e53e3e'],['#2d0f12','#c1121f','#fdf0d5'],['#023047','#ffb703','#8ecae6'],['#3d2b1f','#d4a373','#faedcd'],['#fefae0','#bc6c25','#283618'],['#0b090a','#e5383b','#f5f3f4'],['#cad2c5','#52796f','#2f3e46'],['#fffcf2','#eb5e28','#252422'],['#14213d','#fca311','#e5e5e5'],['#ffd6e0','#7b2cbf','#10002b']];
  COVERS.forEach(([band,title],i)=>{const X=(i%n)*s,Y=Math.floor(i/n)*s,[a,b,d]=pals[i];x.save();x.translate(X,Y);x.beginPath();x.rect(0,0,s,s);x.clip();
    x.fillStyle=a;x.fillRect(0,0,s,s);const st=i%6;
    if(st===0){for(let k=9;k>0;k--){x.fillStyle=k%2?b:d;x.beginPath();x.arc(s*.5,s*.55,k*s*.055,0,7);x.fill()}}
    else if(st===1){x.save();x.translate(s/2,s/2);x.rotate(-.5);for(let k=-12;k<12;k++){x.fillStyle=k%3===0?d:b;x.fillRect(k*s*.06,-s,s*.03,s*2)}x.restore()}
    else if(st===2){const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,b);g.addColorStop(1,d);x.fillStyle=g;x.beginPath();x.arc(s*.5,s*.62,s*.3,Math.PI,0);x.fill();for(let k=0;k<8;k++){x.fillStyle=a;x.fillRect(0,s*.62-k*k*2.4,s,2+k*.8)}}
    else if(st===3){for(let k=0;k<7;k++)for(let m=0;m<7;m++){x.fillStyle=R()<.5?b:d;x.globalAlpha=rnd(.4,1);x.fillRect(s*.12+k*s*.11,s*.12+m*s*.11,s*.09,s*.09)}x.globalAlpha=1}
    else if(st===4){for(let k=0;k<40;k++){x.fillStyle=pick([b,d]);x.globalAlpha=rnd(.15,.6);x.beginPath();x.arc(rnd(0,s),rnd(0,s),rnd(10,90),0,7);x.fill()}x.globalAlpha=1}
    else{x.strokeStyle=b;x.lineWidth=5;for(let k=0;k<30;k++){x.beginPath();for(let t=0;t<=s;t+=8)x.lineTo(t,s*.25+k*10+Math.sin(t*.03+k*.35)*30);x.stroke()}x.fillStyle=d;x.fillRect(0,s*.78,s,s*.22)}
    x.fillStyle=st===5?a:d;x.font=`600 ${s*.085}px Oswald,Impact,sans-serif`;x.textBaseline='top';x.fillText(band,s*.07,s*.06,s*.86);
    x.font=`400 ${s*.05}px "DM Sans",sans-serif`;x.fillStyle=st===5?a:b;x.fillText(title,s*.07,s*.88,s*.8);
    x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=s*.05;x.beginPath();x.arc(s*.5,s*.5,s*.4,0,7);x.stroke();
    const vg=x.createRadialGradient(s/2,s/2,s*.3,s/2,s/2,s*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(40,25,10,.35)');x.fillStyle=vg;x.fillRect(0,0,s,s);
    x.restore()});
  grain(x,S,S,16);return c}
let ATLAS=null;

const TT=['Lado A','Medianoche','Vereda mojada','Neón','La última pieza','Ruta 68','Aguja y polvo','Tocata y fuga','Baile lento','Bis'];
let cache=null;
export function demoAlbums(tab){
  if(!cache){const A=coverAtlas();cache=COVERS.map(([band,title],i)=>{const [c,x]=cv(512,512);x.drawImage(A,(i%4)*512,Math.floor(i/4)*512,512,512,0,0,512,512);
    return{id:'demo'+i,kind:'demo',name:title,artist:band.charAt(0)+band.slice(1).toLowerCase(),img:c.toDataURL('image/jpeg',.86),year:String(1968+i*3)}})}
  return tab==='albums'?cache:tab==='playlists'?cache.slice(4).concat(cache.slice(0,4)).reverse():cache.filter((_,i)=>i%3===0)}
export function demoTracks(rec){const n=6+(rec.name.length%4),r=mulberry32(rec.name.length*977);return [...Array(n)].map((_,i)=>({n:i+1,name:TT[(i+rec.name.length)%TT.length],ms:Math.round((150+r()*130)*1000),uri:'demo:'+i}))}
