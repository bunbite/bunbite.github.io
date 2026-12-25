import { API_URL, BACKEND } from '@/lib/backend';
import { asset } from '@/lib/asset';

/* Small scripts that have to run before anything is drawn or loaded. Everything else is in src/engine. */

// a link to the first version of the site on a file host: /menu.html is shown as /menu/
const cleanAddress = `(function(){var l=location,p=l.pathname;if(/\\.html$/.test(p))history.replaceState(null,'',p.replace(/index\\.html$/,'').replace(/\\.html$/,'/')+l.search+l.hash)})();`;

// the saved Veg / Non-Veg choice: the page never shows the wrong food first
const diet = `(function(){var d;try{d=localStorage.getItem('bb:diet');if(!d){d=(JSON.parse(localStorage.getItem('bb:build'))||{}).diet;if(d)localStorage.setItem('bb:diet',d)}}catch(e){}document.documentElement.dataset.diet=d==='veg'?'veg':'nonveg'})();`;

// a visitor without orders sees the empty plate on My Orders from the first moment (engine/pages/orders.js takes over)
const noOrders = `(function(){if(!/^\\/orders\\/?$/.test(location.pathname))return;try{if(!['bb:hasOrders','bb:orders','bb:token'].some(function(k){return localStorage.getItem(k)||sessionStorage.getItem(k)}))document.documentElement.classList.add('no-orders')}catch(e){}})();`;

// a script that did not arrive (weak connection): load the page again, twice at most, then show it without animation
const tryAgain = `addEventListener('error',function(e){var s=e.target,n=2;if(!s||s.tagName!=='SCRIPT'||!/_next\\/static\\//.test(s.src)||window.__again)return;window.__again=true;try{n=+sessionStorage.getItem('bb:again')||0;sessionStorage.setItem('bb:again',n+1)}catch(x){n=2}if(n<2)setTimeout(function(){location.reload()},300+n*900);else{window.__loadDone=true;document.body.dataset.loading='false';var l=document.getElementById('loader');if(l)l.style.display='none'}},true);`;

// the counter of the loading screen starts at once, before any library has loaded
const counter = `(function(){var p=0,el,bar;window.__fakeLoad=0;function step(){el=el||document.querySelector('.js-load-num');bar=bar||document.querySelector('.js-load-bar');p+=(88-p)*0.035;window.__fakeLoad=p;var v=Math.max(p,window.__realLoad||0);if(el)el.textContent=String(Math.round(v)).padStart(3,'0');if(bar)bar.style.transform='scaleX('+v/100+')';if(!window.__loadDone)requestAnimationFrame(step)}requestAnimationFrame(step)})();`;

// Back and Forward: this listener has to be there before the one of Next.js, so the page transition is asked first (core/transitions.js)
const backButton = `addEventListener('popstate',function(e){if(window.__back&&window.__back())e.stopImmediatePropagation()});`;

// the big first picture of a 3D page (engine/core/light.js puts it in place): asked for right away, so it is there when the page shows
const picture = (name) => asset(`img/3d/${name}.webp`);
const FIRST_PICTURE = {
  burgers: [picture('line_center')],
  customize: [picture('plate_classic')],
  ...Object.fromEntries(
    ['combos', 'kids', 'login', 'signup', 'contact', 'play', 'track'].map((page) => [
      page,
      [picture(`${page}_desk`), picture(`${page}_phone`)],
    ]),
  ),
};
const firstPicture = `(function(){var n=location.pathname.replace(/\\/$/,'').split('/').pop(),p=(${JSON.stringify(FIRST_PICTURE)})[n],has=function(k){try{return!!localStorage.getItem(k)}catch(e){}};if(!p||document.documentElement.dataset.diet==='veg'&&/burgers|customize|combos|kids|login/.test(n)||n==='customize'&&(/burger=/.test(location.search)||has('bb:build'))||n==='track'&&(/order=/.test(location.search)||has('bb:hasOrders')))return;var l=document.createElement('link');l.rel='preload';l.as='image';l.fetchPriority='high';l.href=innerWidth<=820||innerWidth/innerHeight<.8?p[p.length-1]:p[0];document.head.appendChild(l)})();`;

// live backend: the restaurant's own menu is asked for at once, so it is there before the page shows (services/api.js)
const catalog = `window.__catalog=fetch(${JSON.stringify(`${API_URL}/catalog`)}).then(function(r){if(!r.ok)throw new Error('menu '+r.status);return r.json()});window.__catalog.catch(function(){});`;

export default function HeadScripts() {
  const code = [
    cleanAddress,
    diet,
    firstPicture,
    noOrders,
    tryAgain,
    counter,
    backButton,
    BACKEND === 'live' && catalog,
  ]
    .filter(Boolean)
    .join('\n');
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
