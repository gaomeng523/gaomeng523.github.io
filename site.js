'use strict';
const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function theme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  $('#theme').setAttribute('aria-pressed', String(dark));
  $('meta[name=theme-color]').content = dark ? '#151515' : '#f8f7f4';
}
theme(root.dataset.theme === 'dark');
$('#theme').onclick = () => {
  theme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('heartbeat-theme', root.dataset.theme); } catch {}
};

const nav = $('#nav');
function menu(show) {
  $('#menu').setAttribute('aria-expanded', String(show));
  nav.classList.toggle('open', show);
}
$('#menu').onclick = () => {
  const show = !nav.classList.contains('open');
  menu(show);
  if (show) nav.querySelector('a').focus({ preventScroll: true });
};
document.addEventListener('click', e => {
  if (!e.target.closest('#menu')) menu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.bar')) menu(false);
});
matchMedia('(max-width:780px)').addEventListener('change', () => menu(false));
const anchors = [...nav.querySelectorAll('a')];
const sections = anchors.map(a => $(a.hash));
function markSection() {
  let active = -1;
  sections.forEach((s, i) => {
    if (s.getBoundingClientRect().top <= Math.max(100, innerHeight * .28)) active = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = sections.length - 1;
  anchors.forEach((a, i) => {
    if (active === i) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('resize', markSection);
markSection();

const clock = new Intl.DateTimeFormat('zh-CN', {hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const tick = () => { $('#time').textContent = clock.format(new Date()); };
tick();
setInterval(tick, 1000);

// Hover moves the print layers at different speeds. Clicks leave a transient heart.
const hero = $('.hero'), plot = $('.plot'), paper = $('.paper');
function drift(x, y) {
  plot.style.setProperty('--x', x * 10 + 'px');
  plot.style.setProperty('--y', y * 9 + 'px');
  plot.style.setProperty('--turn', x * 5 + 'deg');
  paper.style.transform = 'translate(' + -x*13 + 'px,' + -y*11 + 'px)';
}
hero.addEventListener('pointermove', e => {
  if (motion.matches || e.pointerType !== 'mouse') return;
  const r = hero.getBoundingClientRect();
  drift((e.clientX-r.left)*2/r.width-1,(e.clientY-r.top)*2/r.height-1);
});
hero.addEventListener('pointerleave', () => drift(0,0));
function beat(x,y) {
  if (motion.matches) {
    $('.heart').animate([{opacity:.65},{opacity:1}],{duration:200});
    return;
  }
  plot.getAnimations().forEach(a => a.cancel());
  plot.animate([1,1.065,.98,1.035,1].map(n => ({scale:n})),{duration:670,easing:'ease-out'});
  const ripple = new Image();
  ripple.src = 'assets/heart.svg';
  ripple.className = 'ripple';
  ripple.alt = '';
  ripple.style.left = x + 'px';
  ripple.style.top = y + 'px';
  hero.append(ripple);
  ripple.animate([{scale:.2,opacity:.95},{scale:1.6,opacity:0}],{duration:940,easing:'ease-out'}).onfinish = () => ripple.remove();
}
hero.addEventListener('click', e => {
  if (e.target.closest('a') || !window.getSelection().isCollapsed) return;
  const r = hero.getBoundingClientRect(), h = plot.getBoundingClientRect();
  beat((e.detail ? e.clientX : h.x+h.width/2)-r.x,(e.detail ? e.clientY : h.y+h.height/2)-r.y);
});

let statusTimeout;
$('#copy').onclick = async () => {
  const email = $('#email');
  const status = $('#status');
  try {
    await navigator.clipboard.writeText(email.textContent);
    status.textContent = '邮箱已复制';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    status.textContent = '邮箱已选中，请手动复制';
  }
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => status.textContent='',3500);
};

// Visitor terminal. Commands only select predefined text or local UI actions.
const terminal = $('#terminal'), command = $('#command'), historyBox = $('.history');
function log(text, type='output') {
  const line = document.createElement('p');
  line.className = type;
  line.textContent = text;
  historyBox.append(line);
  if (historyBox.childElementCount > 150) historyBox.firstElementChild.remove();
  historyBox.scrollTop = historyBox.scrollHeight;
}
function openTerminal() {
  menu(false);
  terminal.showModal();
  command.focus();
}
const commands = new Map([
  ['help', () => 'whoami  关于我\nskills  技术栈\nsocial  联系方式\ndate    本地时间\ntheme   切换明暗\nsecret  彩蛋\nclear   清屏\nexit    关闭终端'],
  ['whoami', () => '笛卡尔的心跳 · 学 Java 后端，也在探索 AI 应用。'],
  ['skills', () => [...document.querySelectorAll('dd')].map(d => d.textContent).join('\n')],
  ['social', () => $('.connect a').href + '\n' + $('#email').textContent],
  ['date', () => new Date().toLocaleString('zh-CN')],
  ['theme', () => $('#theme').click()],
  ['secret', () => '流星，落花，萤火。\n你找到了旧主页藏在这里的那句话。♡'],
  ['clear', () => historyBox.replaceChildren()],
  ['exit', () => terminal.close()]
]);
function run(raw) {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return;
  log('$ ' + cmd,'input');
  const output = commands.has(cmd) ? commands.get(cmd)() : '没有这条命令。试试 help。';
  if (output) log(output);
}
log('欢迎来到我的小角落。输入 help 或点击下方命令。');
$('#consoleBtn').onclick = openTerminal;
$('#close').onclick = () => terminal.close();
terminal.addEventListener('click', e => {
  if (e.target !== terminal) return;
  const rect = terminal.getBoundingClientRect();
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) terminal.close();
});
$('#prompt').onsubmit = e => {
  e.preventDefault();
  run(command.value);
  command.value = '';
};
$('.examples').onclick = e => {
  if (e.target.matches('button')) run(e.target.textContent);
};
document.addEventListener('keydown', e => {
  if (e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    $('#menu').focus();
  }
  if (e.key === '`') {
    e.preventDefault();
    terminal.open ? terminal.close() : openTerminal();
  }
});
