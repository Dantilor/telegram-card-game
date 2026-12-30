// Original abstract title cards. No third-party posters, portraits, logos or remote requests.
const colors=['141332 ff8962 fcebc5','172643 5ee5e0 e6e6ff','481743 ff73aa fff1ba','1f1948 9786ff ffdd74','242022 ed6344 ffd984','082f3b 87da8c fcf0ce','2a174d ff7681 eabaff','10265a 60a7ff ffd989'];
const cache=new Map();
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function covers(item){
  if(cache.has(item.id))return cache.get(item.id);
  const n=Number(item.id.slice(1)), r=n%37, x=90+(n*47)%120;
  const [ink,mid,light]=colors[(n*5+Math.floor(n/7))%colors.length].split(' ').map(c=>'#'+c);
  const series=(len,fn)=>Array.from({length:len},(_,i)=>fn(i)).join('');
  const circle=(cx,cy,rad,fill)=>`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${fill}"/>`;
  const sun=circle(x,145,73,light);
  const shapes=[
    ()=>sun+series(8,i=>`<path d="M-20 ${185+i*15}Q${x} ${75+i*26} 335 ${190+i*10}V340H-20" fill="${ink}" opacity=".28"/>`),
    ()=>`<g transform="rotate(${r-18} 150 145)">`+series(10,i=>`<rect x="${i*13+2}" y="${i*11+16}" width="${296-i*26}" height="${300-i*18}" rx="${125-i*11}" fill="${i%2?ink:light}" opacity=".84"/>`)+circle(150,185,20,mid)+'</g>',
    ()=>circle(x,133,91,ink)+circle(x-19,121,84,mid)+series(9,i=>`<ellipse cx="145" cy="153" rx="151" ry="${i*7+6}" fill="none" stroke="${light}" transform="rotate(${-16-r} 145 153)"/>`)+circle(78,215,16,light),
    ()=>sun+series(15,i=>`<rect x="${i*22-4}" y="${213-(i*41+n*73)%106}" width="25" height="230" fill="${ink}"/>`+series(3,j=>`<rect x="${i*22+3}" y="${223-(i*41+n*73)%106+j*13}" width="5" height="6" fill="${j===i%3?mid:light}"/>`)),
    ()=>circle(150,158,105,light)+series(11,i=>`<path d="M0 ${100+i*16} Q${x} ${i*12+215} 300 ${68+i*20}" stroke="${ink}" stroke-width="${i+1}" fill="none"/>`),
    ()=>series(22,i=>`<path d="M150 140L115 -90H150Z" fill="${light}" opacity=".62" transform="rotate(${i*360/22+r} 150 140)"/>`)+circle(150,140,67,ink)+circle(150,140,43,mid)+circle(150,140,13,light)
  ];
  let lines=[''],size=31;
  for(;size>=13;size--){
    lines=[''];
    for(let w of item.title.toUpperCase().split(' ')){
      if((lines.at(-1)+' '+w).trim().length>Math.floor(332/size)&&lines.at(-1))lines.push('');
      lines[lines.length-1]=(lines.at(-1)+' '+w).trim();
    }
    if(lines.length<=4&&lines.every(w=>w.length*size<350))break;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${ink}"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}"/></linearGradient></defs>
  <rect width="300" height="450" fill="url(#a)"/>${shapes[(n+Math.floor(n/8))%6]()}<rect y="195" height="96" width="300" fill="url(#b)"/><rect y="290" width="300" height="160" fill="${ink}"/>
  <g font-family="Arial, sans-serif" font-weight="bold" text-anchor="middle" fill="${light}">
  ${lines.map((l,i)=>`<text x="150" y="${343+size*.35+(i-(lines.length-1)/2)*size*1.12}" font-size="${size}">${escape(l)}</text>`).join('')}
  <text x="150" y="426" font-size="15" letter-spacing="3">${item.year}</text></g></svg>`;
  const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  cache.set(item.id,src);
  return src;
}
