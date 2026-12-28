// Which city is being ridden. Chantilly is the default; Sari and Shahmirzad load their own maps from their own folders.
const qp=new URLSearchParams(location.search),K=['chantilly','sari','shahmirzad'];let c=qp.get('city');
if(!c)try{c=localStorage.getItem('cbscity')}catch{}
if(!c&&/^city:/.test(window.name))c=window.name.slice(5);
export const CITY=K.includes(c)?c:'chantilly';
// SARI switches on everything the Iranian cities share (cars, people, signs in Persian, km/h, Toman); SHAH is Shahmirzad alone.
export const SARI=CITY!=='chantilly',SHAH=CITY==='shahmirzad',F=p=>SARI?CITY+'/'+p:p;
export function choose(k){if(k===CITY)return;try{localStorage.setItem('cbscity',k)}catch{}window.name='city:'+k;const u=new URL(location.href);if(u.searchParams.has('city')){u.searchParams.set('city',k);location.replace(u)}else location.reload()}
