const page = document.documentElement;
const language = document.querySelector('.language');
const viewer = document.querySelector('dialog');
const viewerImage = viewer.querySelector('.full');
const imageStage = viewer.querySelector('.image-stage');
const markings = viewer.querySelector('.markings');
const projection = document.querySelector('.safety .projection').cloneNode(true);
function showProjection(visible) {
  imageStage.classList.toggle('annotated', visible);
  if (visible) imageStage.append(projection);
  else projection.remove();
  markings.setAttribute('aria-pressed', String(visible));
}
markings.onclick = () => {
  showProjection(!projection.isConnected);
  caption.textContent = projection.isConnected ? viewerImage.alt :
    (isChinese() ? '水下操作面板仿真场景' : 'Underwater control panel simulation');
};
const strip = viewer.querySelector('.strip');
const caption = document.querySelector('#caption');
const thumbs = document.querySelectorAll('.thumb');
const navLinks = document.querySelectorAll('nav a');
const isChinese = () => page.lang === 'zh';

function switchLanguage(lang) {
  page.lang = lang === 'zh' ? 'zh' : 'en';
  const zh = isChinese();
  document.title = zh ? '王建文 | Jianwen Wang' : 'Jianwen Wang | 王建文';
  language.textContent = zh ? 'EN' : '中文';
  language.setAttribute('aria-label', zh ? 'Switch to English' : '切换到中文');
  document.querySelector('nav').setAttribute('aria-label', zh ? '主导航' : 'Main');
  document.querySelectorAll('.close').forEach(b => b.setAttribute('aria-label', zh ? '关闭' : 'Close'));
  for (const thumb of thumbs) {
    const image = thumb.querySelector('img');
    image.dataset.en ||= image.alt;
    image.alt = zh ? thumb.dataset.zh : image.dataset.en;
    const count = thumb.querySelectorAll('.more').length + 1;
    const label = count === 1 ? (zh ? '放大查看 ' : 'Enlarge ') :
      (zh ? '查看 ' + count + ' 张图片，' : 'View ' + count + ' images, ');
    thumb.setAttribute('aria-label', label + image.alt);
  }
}

let initialLanguage = 'en';
try { initialLanguage = localStorage.getItem('jw-language') || 'en'; } catch {}
switchLanguage(initialLanguage);
language.hidden = false;
language.onclick = () => {
  switchLanguage(isChinese() ? 'en' : 'zh');
  try { localStorage.setItem('jw-language', page.lang); } catch {}
};

function updateNav() {
  const target = location.hash || '#home';
  for (const link of navLinks) {
    if (link.hash === target) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', updateNav);
updateNav();

const toggles = document.querySelectorAll('[data-expand]');
for (const button of toggles) {
  button.hidden = false;
  button.onclick = () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    for (const item of toggles) {
      const active = item === button && open;
      document.getElementById(item.dataset.expand).hidden = !active;
      item.setAttribute('aria-expanded', String(active));
    }
    document.querySelector('[role="status"]').textContent = '';
  };
}
document.querySelector('.copy').onclick = async () => {
  const bib = document.querySelector('#citation pre');
  const status = document.querySelector('[role="status"]');
  try {
    await navigator.clipboard.writeText(bib.textContent);
    status.textContent = isChinese() ? '已复制' : 'Copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(bib);
    status.textContent = isChinese() ? '已选中，请手动复制' : 'Text selected. Use Copy.';
  }
};

let slides = [];
let current = 0;
function showSlide(index) {
  current = (index + slides.length) % slides.length;
  const slide = slides[current];
  viewerImage.src = slide.src;
  viewerImage.alt = caption.textContent = slide.alt;
  Array.from(strip.children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === current));
  });
}

for (const thumb of thumbs) {
  const extra = [...thumb.querySelectorAll('.more')];
  if (extra.length) {
    const badge = document.createElement('span');
    badge.className = 'image-count';
    badge.setAttribute('aria-hidden','true');
    badge.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5.7" y="2.2" width="12" height="12" rx="2"/><path d="M2 6.2v9.4a2.3 2.3 0 0 0 2.3 2.3h9.5"/></svg>';
    badge.append(String(extra.length + 1));
    thumb.append(badge);
  }
  thumb.onclick = event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const cover = thumb.querySelector('img');
    markings.hidden = !thumb.classList.contains('safety');
    showProjection(!markings.hidden);
    slides = [{src:cover.src,alt:cover.alt}, ...extra.map(item => ({
      src: item.dataset.file, alt: isChinese() ? item.dataset.zh : item.dataset.en
    }))];
    strip.replaceChildren();
    strip.hidden = slides.length === 1;
    if (!strip.hidden) slides.forEach((slide, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      const preview = new Image();
      preview.alt = slide.alt;
      preview.src = slide.src;
      item.append(preview);
      item.onclick = () => showSlide(i);
      strip.append(item);
    });
    showSlide(0);
    viewer.showModal();
  };
}
viewer.addEventListener('keydown',event => {
  if (slides.length < 2 || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
  event.preventDefault();
  showSlide(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (strip.contains(document.activeElement)) strip.children[current]?.focus();
});
let point = null;
viewerImage.addEventListener('touchstart', e => { point = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
viewerImage.addEventListener('touchend', e => {
  if (!point || e.touches.length) return;
  const dx = e.changedTouches[0].clientX - point.clientX;
  const dy = e.changedTouches[0].clientY - point.clientY;
  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.5) showSlide(current + (dx < 0 ? 1 : -1));
  point = null;
}, {passive:true});
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
