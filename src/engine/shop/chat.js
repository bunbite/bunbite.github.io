/* The chat with the rider: a round button in the corner of the tracking page, only while the order is being made or on its way.
   mountChat(container, order, () => watcher) -> { update(chat, state), stop() }. The messages come in with the order's own updates (services.watchOrder). */
import { icon } from '@/engine/core/icon';
import { sendChat } from '@/services/shop';
import { CAT } from '@/data/catalog';
import { esc } from '@/engine/shop/allergy';
import { gsap } from '@/engine/core/gsap';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const time = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function mountChat(container, order, watcher) {
  const root = document.createElement('div');
  root.className = 'rider-chat';
  root.hidden = true;
  const name = esc(order.rider?.name || 'your rider');
  let open = false,
    seen = Number(sessionStorage.getItem(`bb:chat:${order.id}`)) || 0,
    sig = '',
    list = [],
    busy = false,
    first = true,
    dead = false;
  const title = document.title;
  root.innerHTML = `<section class="chat-box" role="dialog" aria-label="Chat with ${name}" hidden>
      <header class="flex items-center gap-3 bg-ink px-4 py-3 text-paper"><span class="grid size-10 place-items-center rounded-full bg-ketchup font-display text-[22px]">${name[0]}</span><div class="min-w-0 flex-1"><b class="block font-sans text-[16px] leading-tight font-semibold">${name}</b><span class="js-chat-sub block font-sans text-[13px] opacity-75"></span></div><button type="button" class="js-chat-close grid size-10 place-items-center rounded-full hover:bg-paper/15" aria-label="Close the chat">${icon('close', 'size-5')}</button></header>
      <ol class="js-chat-list flex flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 py-4" data-lenis-prevent aria-live="polite"></ol>
      <div class="js-chat-quick flex gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">${CAT.chat.quick.map((q) => `<button type="button" class="chip chip-s shrink-0" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <form class="flex gap-2 border-t-2 border-ink/10 p-3" novalidate><input class="field h-11 min-w-0 flex-1 py-0" maxlength="300" placeholder="Write to ${name}" aria-label="Your message" autocomplete="off" enterkeyhint="send"><button class="grid size-11 shrink-0 place-items-center rounded-full bg-ketchup text-paper hover:bg-ink" aria-label="Send">${icon('send', 'size-5')}</button></form>
      <p class="js-chat-err px-4 pb-3 font-sans text-[13px] text-ketchup empty:hidden" role="alert"></p></section>
    <button type="button" class="chat-btn" aria-expanded="false"><span class="relative">${icon('chat', 'size-6')}<i class="js-chat-n absolute -top-2.5 -right-3 grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 font-sans text-[12px] font-bold not-italic text-ink" hidden></i></span><span class="chat-word">Message ${name}</span></button>
    <button type="button" class="chat-peek" hidden></button>`;
  document.body.append(root);
  const q = (s) => root.querySelector(s),
    box = q('.chat-box'),
    btn = q('.chat-btn'),
    peek = q('.chat-peek');
  let peekT = 0;
  const mark = () => {
    seen = list.length;
    sessionStorage.setItem(`bb:chat:${order.id}`, String(seen));
  };
  const paint = () => {
    const now = Date.now(),
      show = list.filter((m) => m.at <= now),
      s = `${show.length}/${open}/${list.length}`;
    if (s === sig) return;
    const more = show.length > Number(sig.split('/')[0] || 0);
    sig = s;
    q('.js-chat-list').innerHTML =
      `<li class="mx-auto max-w-[30ch] pb-1 text-center font-sans text-[13px] leading-snug text-ink/65">Ask ${name} anything about this delivery. The chat closes when your order arrives.</li>${show.map((m) => `<li class="msg" data-from="${m.from === 'customer' ? 'me' : 'rider'}"><p>${esc(m.text)}</p><time>${m.from === 'auto' ? 'Automatic answer · ' : ''}${time(m.at)}</time></li>`).join('')}${list.length > show.length ? '<li class="msg" data-from="rider" aria-label="Typing"><p class="flex gap-1 py-1"><i class="live-dot block size-2 rounded-full bg-current"></i><i class="live-dot block size-2 rounded-full bg-current [animation-delay:.2s]"></i><i class="live-dot block size-2 rounded-full bg-current [animation-delay:.4s]"></i></p></li>' : ''}`;
    if (open) {
      const l = q('.js-chat-list');
      l.scrollTop = l.scrollHeight;
      if (show.length === list.length) mark();
    }
    const fresh = show.slice(seen).filter((m) => m.from !== 'customer'),
      n = q('.js-chat-n');
    n.hidden = open || !fresh.length;
    n.textContent = fresh.length;
    document.title = !open && fresh.length ? `(${fresh.length}) New message` : title;
    // the rider answered while the chat is closed: a short look at the message
    if (!open && more && !first && fresh.length) {
      const m = fresh.at(-1);
      peek.innerHTML = `<b class="block font-semibold">${name}</b>${esc(m.text)}`;
      peek.hidden = false;
      clearTimeout(peekT);
      peekT = setTimeout(() => {
        peek.hidden = true;
      }, 7000);
      if (!REDUCED) {
        gsap.fromTo(peek, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'back.out(1.6)' });
        gsap.fromTo(btn, { scale: 1.12 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.2, .4)' });
      }
      navigator.vibrate?.(60);
    }
    first = false;
  };
  const set = (on) => {
    open = on;
    box.hidden = !on;
    btn.hidden = on;
    peek.hidden = true;
    btn.setAttribute('aria-expanded', String(on));
    if (on) {
      mark();
      q('input').focus({ preventScroll: true });
      if (!REDUCED) gsap.fromTo(box, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'expo.out' });
    } else btn.focus({ preventScroll: true });
    sig = '';
    paint();
  };
  const send = async (text) => {
    if (!text.trim() || busy) return;
    busy = true;
    q('.js-chat-err').textContent = '';
    try {
      const c = await sendChat(order, text);
      list = c.messages;
      watcher()?.setChat(c);
      q('input').value = '';
      sig = '';
      paint();
    } catch (e) {
      q('.js-chat-err').textContent = e.message;
    } finally {
      busy = false;
    }
  };
  root.addEventListener('click', (e) => {
    const x = e.target.closest('[data-q]');
    if (x) send(x.dataset.q);
    else if (e.target.closest('.js-chat-close')) set(false);
    else if (e.target.closest('.chat-btn, .chat-peek')) set(true);
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    send(q('input').value);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      e.stopPropagation();
      set(false);
    }
  });
  return {
    update(c, st) {
      if (dead) return;
      const on = !!c?.open && ['preparing', 'out'].includes(st.status);
      if (root.hidden === on) {
        root.hidden = !on;
        document.documentElement.classList.toggle('has-chat', on);
        if (on && !REDUCED) gsap.from(btn, { scale: 0, duration: 0.6, ease: 'back.out(1.8)' });
        if (!on) document.title = title;
      }
      if (!on) return;
      if (c.messages.length >= list.length) list = c.messages;
      q('.js-chat-sub').textContent =
        st.status === 'out'
          ? order.near
            ? 'Nearly at your door'
            : `On the way, about ${st.etaMinutes} min`
          : 'Picks up your order soon';
      paint();
    },
    stop() {
      dead = true;
      clearTimeout(peekT);
      root.remove();
      document.documentElement.classList.remove('has-chat');
      document.title = title;
    },
  };
}
