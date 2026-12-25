/* Login modal: asks for a login in the middle of an order, without leaving the page.
     const user = await requireLogin({ line });     // null when the visitor closes it
   Log in and Create account live in the same card (same services and rules as /login / /signup).
   The waiting burger is shown beside the form, so it is clear nothing is lost. */
import { icon } from '@/engine/core/icon';
import { login, signup, currentUser, DEMO_LOGIN } from '@/services/shop';
import { item, money } from '@/data/menu';
import { gsap } from '@/engine/core/gsap';
import { shared } from '@/engine/core/shared';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  PHONE = /^[+(\d][\d\s().-]{7,17}$/;
const strong = (p) => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);
const RULES = {
  name: [(v) => v.length >= 2, 'Tell us your name.'],
  email: [(v) => EMAIL.test(v), 'Enter a valid email address.'],
  phone: [(v) => PHONE.test(v), 'Use a phone number like +1 (212) 555-0142.'],
  password: [
    (v, m) => (m === 'signup' ? strong(v) : !!v),
    (m) => (m === 'signup' ? 'At least 8 characters with upper & lower case and a number.' : 'Enter your password.'),
  ],
};
const FIELD =
  'w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-4 py-3 font-sans text-[16px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup';
const field = (
  n,
  label,
  type,
  auto,
  ph,
  only = '',
) => `<div class="js-f" ${only ? `data-only="${only}"` : ''}><label for="lm-${n}" class="mb-1.5 block font-mono text-[11px] tracking-[.16em] uppercase">${label}</label>
  <input id="lm-${n}" name="${n}" type="${type}" autocomplete="${auto}" placeholder="${ph}" class="${FIELD}" aria-describedby="lm-err-${n}"><p id="lm-err-${n}" class="min-h-[1.35em] pt-1 font-sans text-[12.5px] leading-tight text-ketchup" aria-live="polite"></p></div>`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

let root = null,
  mode = 'login',
  done = null,
  lastFocus = null;
const $ = (s) => root.querySelector(s);

function build() {
  root = document.createElement('div');
  root.id = 'login-modal';
  root.className = 'fixed inset-0 z-[74] hidden';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'lm-title');
  root.innerHTML = `
  <div class="lm-backdrop absolute inset-0 bg-ink/65 backdrop-blur-[5px]"></div>
  <div class="absolute inset-0 overflow-y-auto overscroll-contain" data-lenis-prevent>
    <div class="lm-wrap flex min-h-full items-center justify-center p-4 max-[480px]:items-end max-[480px]:p-0">
      <div class="lm-card relative grid w-[min(880px,100%)] grid-cols-[.82fr_1fr] overflow-hidden rounded-[32px] bg-paper text-ink shadow-[0_40px_90px_-30px_rgba(0,0,0,.7)] max-md:grid-cols-1 max-[480px]:rounded-b-none">
        <div class="relative flex flex-col justify-between gap-8 overflow-hidden bg-ketchup p-[clamp(22px,3vw,36px)] text-paper max-md:gap-3 max-md:py-5">
          <div class="sunburst pointer-events-none absolute -inset-[45%] opacity-[.09]" aria-hidden="true"></div>
          <div class="relative"><p class="mb-3 font-mono text-[11px] tracking-[.16em] text-mustard uppercase max-md:mb-1">Your burger is safe</p>
            <p class="font-display text-[clamp(48px,5vw,76px)] leading-[.84] uppercase max-md:text-[40px]">Hold that <span class="whitespace-nowrap">burger<span class="text-mustard">.</span></span></p></div>
          <div class="relative border-t-2 border-paper/25 pt-4 max-md:pt-3">
            <div class="flex items-end justify-between gap-4"><b class="js-lm-name font-display text-[30px] leading-[.9] font-normal uppercase max-md:text-[24px]"></b><span class="js-lm-price font-display text-[34px] leading-[.85] max-md:text-[28px]"></span></div>
            <p class="js-lm-notes mt-2 font-sans text-[15px] leading-snug text-paper/85 max-md:line-clamp-2 max-md:text-[14px]"></p>
          </div>
        </div>
        <div class="p-[clamp(22px,3vw,36px)] max-md:pt-5">
          <h2 id="lm-title" class="font-display text-[clamp(40px,3.6vw,54px)] leading-[.9] uppercase"></h2>
          <p class="js-lm-sub mt-1.5 mb-5 font-sans text-[15px] leading-snug text-ink/70 max-md:mb-4"></p>
          <form class="grid gap-1" novalidate>
            ${field('name', 'Full name', 'text', 'name', 'Your name', 'signup')}
            ${field('email', 'Email', 'email', 'email', 'you@example.com')}
            ${field('phone', 'Phone', 'tel', 'tel', '+1 (212) 555-0142', 'signup')}
            ${field('password', 'Password', 'password', 'current-password', 'Your password')}
            <button type="submit" class="btn-red h-13 w-full justify-center text-[15px] disabled:opacity-70"><span></span> ${icon('arrow_forward')}</button>
          </form>
          <div class="mt-3 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-ink/20 px-4 py-2.5 font-mono text-[11px] leading-snug" data-only="login">
            <span>Demo account<br><b>${DEMO_LOGIN.email}</b></span><button type="button" class="js-lm-demo shrink-0 rounded-full bg-ink px-3 py-2 font-sans text-[12px] font-semibold tracking-[.06em] text-paper uppercase hover:bg-ketchup">Fill in</button>
          </div>
          <p class="mt-4 font-sans text-[15px]"><span class="js-lm-ask"></span> <button type="button" class="js-lm-switch font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup"></button></p>
        </div>
        <button type="button" class="js-lm-close absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-ink text-paper transition-transform duration-300 hover:rotate-90" aria-label="Close and go back to your burger">${icon('close', 'size-[21px]')}</button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(root);
  const form = $('form');
  $('.js-lm-close').addEventListener('click', () => close(null));
  root.addEventListener('pointerdown', (e) => {
    if (e.target.matches('.lm-wrap')) close(null);
  });
  $('.js-lm-switch').addEventListener('click', () => setMode(mode === 'login' ? 'signup' : 'login', true));
  $('.js-lm-demo').addEventListener('click', () => {
    form.elements.email.value = DEMO_LOGIN.email;
    form.elements.password.value = DEMO_LOGIN.password;
    setErr('email');
    setErr('password');
  });
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true' && ok(e.target.name)) setErr(e.target.name);
  });
  form.addEventListener('submit', submit);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close(null);
    }
    if (e.key !== 'Tab') return; // keep the keyboard inside the dialog
    const f = [...root.querySelectorAll('button, input')].filter((x) => x.offsetParent && !x.disabled),
      a = document.activeElement;
    if (e.shiftKey && a === f[0]) {
      e.preventDefault();
      f.at(-1).focus();
    } else if (!e.shiftKey && a === f.at(-1)) {
      e.preventDefault();
      f[0].focus();
    }
  });
}
const names = () => (mode === 'signup' ? ['name', 'email', 'phone', 'password'] : ['email', 'password']);
const val = (n) => {
  const v = $('form').elements[n].value;
  return n === 'password' ? v : v.trim();
};
const ok = (n) => RULES[n][0](val(n), mode);
function setErr(n, msg = '') {
  $(`#lm-err-${n}`).textContent = msg;
  $('form').elements[n].setAttribute('aria-invalid', String(!!msg));
}

function setMode(m, animate) {
  mode = m;
  const s = m === 'signup';
  root.querySelectorAll('[data-only]').forEach((el) => {
    el.hidden = el.dataset.only !== m;
    el.classList.toggle('!hidden', el.hidden);
  });
  $('#lm-title').textContent = s ? 'Join & order' : 'Log in to order';
  $('.js-lm-sub').textContent = s
    ? 'One minute, then straight back to your burger.'
    : 'Then we carry on with the burger you just built.';
  $('form [type=submit] span').textContent = s ? 'Create account & continue' : 'Log in & continue';
  $('.js-lm-ask').textContent = s ? 'Already a member?' : 'New to BUNBITE?';
  $('.js-lm-switch').textContent = s ? 'Log in' : 'Create an account';
  $('form').elements.password.autocomplete = s ? 'new-password' : 'current-password';
  $('form').elements.password.placeholder = s ? '8+ characters' : 'Your password';
  Object.keys(RULES).forEach((n) => setErr(n));
  if (animate) {
    gsap.fromTo(
      root.querySelectorAll('form > *'),
      { y: 14, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.04, ease: 'power3.out' },
    );
    $('form').elements[s ? 'name' : 'email'].focus();
  }
}

async function submit(e) {
  e.preventDefault();
  const bad = names().filter((n) => !ok(n));
  names().forEach((n) => {
    const m = RULES[n][1];
    setErr(n, bad.includes(n) ? (typeof m === 'function' ? m(mode) : m) : '');
  });
  if (bad.length) {
    shake();
    $('form').elements[bad[0]].focus();
    return;
  }
  const btn = $('form [type=submit]'),
    label = btn.querySelector('span'),
    before = label.textContent;
  btn.disabled = true;
  label.textContent = mode === 'signup' ? 'Setting your table…' : 'Checking…';
  try {
    const data = Object.fromEntries(names().map((n) => [n, val(n)]));
    const u = mode === 'signup' ? await signup(data) : await login({ ...data, remember: true });
    label.textContent = `Hi ${u.name.split(' ')[0]}, back to your burger`;
    setTimeout(() => close(currentUser()), 650);
  } catch (err) {
    btn.disabled = false;
    label.textContent = before;
    setErr(err.field || 'password', err.message || 'Something went wrong. Please try again.');
    shake();
  }
}
const shake = () => gsap.fromTo($('.lm-card'), { x: -9 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.25)' });

/** open the modal; resolves with the user, or null when it is closed */
export function requireLogin({ line } = {}) {
  if (currentUser()) return Promise.resolve(currentUser());
  if (!root) build();
  if (done) return Promise.resolve(null); // already open
  const b = line?.custom || (line && item(line.id));
  $('.js-lm-name').textContent = b?.name || 'Your burger';
  $('.js-lm-price').textContent = b ? money(b.price) : '';
  $('.js-lm-notes').innerHTML = b ? esc((b.notes || b.extras || []).join(' · ')) : '';
  setMode('login');
  const btn = $('form [type=submit]');
  btn.disabled = false;
  lastFocus = document.activeElement;
  root.classList.remove('hidden');
  shared.lenis?.stop();
  document.documentElement.style.overflow = 'hidden';
  gsap
    .timeline()
    .fromTo($('.lm-backdrop'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 })
    .fromTo(
      $('.lm-card'),
      { y: 70, autoAlpha: 0, rotation: -1.2 },
      { y: 0, autoAlpha: 1, rotation: 0, duration: 0.65, ease: 'expo.out', clearProps: 'transform' },
      0.05,
    )
    .fromTo(
      root.querySelectorAll('form > *, #lm-title, .js-lm-sub'),
      { y: 18, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.04, ease: 'power3.out' },
      0.2,
    );
  $('form').elements.email.focus({ preventScroll: true });
  return new Promise((res) => {
    done = res;
  });
}
function close(user) {
  if (!done) return;
  const res = done;
  done = null;
  gsap
    .timeline({ onComplete: () => root.classList.add('hidden') })
    .to($('.lm-card'), { y: 40, autoAlpha: 0, duration: 0.28, ease: 'power2.in' })
    .to($('.lm-backdrop'), { autoAlpha: 0, duration: 0.25 }, 0.08);
  // the bag may be open underneath: it keeps the page locked itself
  if (document.getElementById('bag').classList.contains('hidden')) {
    document.documentElement.style.overflow = '';
    shared.lenis?.start();
  }
  lastFocus?.focus?.({ preventScroll: true });
  $('form').elements.password.value = '';
  res(user);
}
