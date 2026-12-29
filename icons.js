const paths={
water:'M2 8q2.5 2.6 5 0t5 0 5 0 5 0M2 13q2.5 2.6 5 0t5 0 5 0 5 0M2 18q2.5 2.6 5 0t5 0 5 0 5 0',
community:'M5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0ZM2 20v-1a6.5 6.5 0 0 1 13 0v1m0-15a3.5 3.5 0 0 1 0 7m2 2c3 1 4.5 3 4.5 6',
freight:'M2 16V5h12v11H8m6-8h4l4 5v3h-2m-6 0h2m1-7v4h5M4 16H2m6 1a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M7 4.8l9 5',
aerial:'M3 18V6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 16l6-6 6 6 3-3 3 3M15 8h1v1h-1Z',
layout:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2V5ZM9 3v15M15 6v15',
day:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19',
dusk:'M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 2v4m-3-2 3 3 3-3M3 8l2 2m16-2-2 2',
night:'M20.7 14a9 9 0 0 1-10.9-11A9.2 9.2 0 1 0 20.7 14Z',
full:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',
layers:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
tag:'M3 4h9l9 9-8 8-10-10V4ZM7 8h1v1H7Z',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
home:'M3 11l9-8 9 8m-16-1v11h5v-7h4v7h5V10',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.7',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9c0-4 6-4 6 0 0 2-3 2-3 5M12 17v.3',
facade:'M3 3h18v18H3zM9 3v18m6-18v18M3 12h18',
orbit:'M2 9l10-5 10 5-10 5L2 9ZM3 14l9 5 9-5M12 1v2',
low:'M2 19h20M5 16V8h5v8m4 0V4h5v12M1 12h1m20-4h1',
walk:'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 12l3-4 4-1 3 4 4 1M12 7l-2 7 5 3 1 5M10 14l-2 5-3 3',
play:'M6 3l14 9-14 9V3Z',sound:'M4 9v6h4l5 4V5L8 9H4Zm12.5-.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',mute:'M4 9v6h4l5 4V5L8 9H4Zm13 1 5 5m0-5-5 5',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',pause:'M7 5v14M17 5v14',close:'M5 5l14 14M19 5 5 19'}
export function icon(k){return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(b=>{b.innerHTML=icon(b.dataset.i)+b.textContent;if(b.title)b.setAttribute('aria-label',b.title)})
