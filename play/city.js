// Which city is being ridden. Chantilly is the default; Sari loads its own map from the sari/ folder.
const qp=new URLSearchParams(location.search);let c=qp.get('city');
if(!c)try{c=localStorage.getItem('cbscity')}catch{}
if(!c&&/^city:/.test(window.name))c=window.name.slice(5);
export const SARI=c==='sari',F=p=>SARI?'sari/'+p:p;
export function choose(k){if((k==='sari')===SARI)return;try{localStorage.setItem('cbscity',k)}catch{}window.name='city:'+k;const u=new URL(location.href);if(u.searchParams.has('city')){u.searchParams.set('city',k);location.replace(u)}else location.reload()}
