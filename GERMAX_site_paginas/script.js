// Transição horizontal entre páginas: acontece somente quando o visitante escolhe um link.
(() => {
  const pageOrder = ['index.html', 'seguros.html', 'sobre.html', 'contato.html'];
  const currentFile = location.pathname.split('/').pop() || 'index.html';
  const currentIndex = pageOrder.indexOf(currentFile);
  let navigationStarted = false;

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || navigationStarted || event.defaultPrevented) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;

    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    const destinationFile = destination.pathname.split('/').pop() || 'index.html';
    const destinationIndex = pageOrder.indexOf(destinationFile);
    if (destinationIndex < 0) return;

    // Ao selecionar a página em que já estamos, apenas volta ao início sem recarregar.
    if (destinationFile === currentFile) {
      event.preventDefault();
      if (!destination.hash) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    event.preventDefault();
    navigationStarted = true;
    const direction = destinationIndex > currentIndex ? 'forward' : 'backward';
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Fecha o menu móvel antes da transição.
    const mobileNav = document.querySelector('.nav');
    const menuButton = document.querySelector('.menu-toggle');
    mobileNav?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Abrir menu');
    if (menuButton) menuButton.textContent = '☰';

    if (prefersReducedMotion) {
      location.assign(destination.href);
      return;
    }

    try { sessionStorage.setItem('germax-page-transition-direction', direction); } catch (_) {}
    // A navegação começa sempre do topo, como uma nova tela de apresentação.
    window.scrollTo(0, 0);
    document.documentElement.classList.add('page-leave-' + direction);
    link.setAttribute('aria-busy', 'true');
    window.setTimeout(() => location.assign(destination.href), 440);
  });
})();

// Navegação comum a todas as páginas
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menuToggle.textContent = open ? '×' : '☰';
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded','false');
    menuToggle.setAttribute('aria-label','Abrir menu'); menuToggle.textContent='☰';
  }));
}
document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

// Carrossel da página inicial
const slides = [...document.querySelectorAll('.hero-slide')];
const dotsWrap = document.querySelector('.dots');
let activeSlide = 0, carouselTimer = null, paused = false;
function showSlide(index) {
  if (!slides.length) return;
  activeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide,i) => slide.classList.toggle('active', i === activeSlide));
  if (dotsWrap) [...dotsWrap.children].forEach((dot,i) => {
    dot.classList.toggle('active', i === activeSlide);
    dot.setAttribute('aria-current', i === activeSlide ? 'true' : 'false');
  });
}
function startCarousel(){ if (slides.length > 1) { clearInterval(carouselTimer); carouselTimer=setInterval(()=>{if(!paused)showSlide(activeSlide+1)},5500); } }
if (slides.length) {
  slides.forEach((_,i)=>{const dot=document.createElement('button');dot.className='dot';dot.type='button';dot.setAttribute('aria-label',`Mostrar imagem ${i+1}`);dot.addEventListener('click',()=>{showSlide(i);startCarousel()});dotsWrap?.append(dot)});
  document.querySelector('[data-carousel="prev"]')?.addEventListener('click',()=>{showSlide(activeSlide-1);startCarousel()});
  document.querySelector('[data-carousel="next"]')?.addEventListener('click',()=>{showSlide(activeSlide+1);startCarousel()});
  document.querySelector('[data-carousel="pause"]')?.addEventListener('click',e=>{paused=!paused;e.currentTarget.textContent=paused?'▶':'Ⅱ';e.currentTarget.setAttribute('aria-label',paused?'Retomar carrossel':'Pausar carrossel')});
  showSlide(0);startCarousel();
}

// Janelas com detalhes dos seguros
const modalWrap=document.querySelector('.modal-backdrop');
const modalBody=document.querySelector('.modal-body');
function closeModal(){modalWrap?.classList.remove('open');document.body.style.overflow=''}
function openInsurance(card){
  if(!modalWrap||!modalBody)return;
  const title=card.dataset.title, intro=card.dataset.intro, bullets=(card.dataset.details||'').split('|').filter(Boolean);
  modalBody.innerHTML=`<span class="eyebrow">Conheça melhor</span><h2>${title}</h2><p>${intro}</p><h3>O que pode ser avaliado</h3><ul class="detail-list">${bullets.map(x=>`<li>${x}</li>`).join('')}</ul><p class="form-note">As coberturas, limites, franquias, exclusões e condições dependem do produto disponível, da análise da seguradora e da proposta contratada.</p><div class="modal-assistant"><img src="assets/mascote-natal.png" alt="Mascote da GERMAX"><div><strong>Ficou com alguma dúvida?</strong><span>Nosso mascote e nossa equipe estão aqui para ajudar você a entender os próximos passos.</span><a href="contato.html?seguro=${encodeURIComponent(title)}">Continuar e pedir orientação ↗</a></div></div><a class="btn btn-dark" href="contato.html?seguro=${encodeURIComponent(title)}">Solicitar orientação <span aria-hidden="true">↗</span></a>`;
  modalWrap.classList.add('open');document.body.style.overflow='hidden';document.querySelector('.modal-close')?.focus();
}
document.querySelectorAll('.insurance-detail').forEach(btn=>btn.addEventListener('click',()=>openInsurance(btn.closest('[data-insurance]'))));
document.querySelector('.modal-close')?.addEventListener('click',closeModal);
modalWrap?.addEventListener('click',e=>{if(e.target===modalWrap)closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

// Formulário: os dados são montados localmente e enviados pelo WhatsApp após revisão do visitante.
const quoteForm=document.querySelector('#quote-form');
if(quoteForm){
  const params=new URLSearchParams(location.search);const preselected=params.get('seguro');if(preselected){const product=quoteForm.querySelector('[name="product"]');const normalized=({ 'Seguro Automóvel':'Automóvel','Seguro Motocicleta':'Motocicleta','Seguro de Vida':'Vida','Seguro Residencial':'Residencial','Seguro Empresarial':'Empresarial','Seguro Rural e Agronegócio':'Rural / Agronegócio','Seguro Viagem e outras soluções':'Viagem' })[preselected]||preselected;if(product)product.value=normalized}
  quoteForm.addEventListener('submit',e=>{
    e.preventDefault();if(!quoteForm.reportValidity())return;
    const d=new FormData(quoteForm);const message=[
      'Olá, GERMAX! Gostaria de solicitar uma cotação.', '',
      `Nome: ${d.get('name')}`,`WhatsApp: ${d.get('phone')}`,`E-mail: ${d.get('email')||'Não informado'}`,
      `Seguro de interesse: ${d.get('product')}`,`Cidade/UF: ${d.get('city')}`,`Mensagem: ${d.get('message')||'Não informada.'}`
    ].join('\n');
    const url='https://wa.me/5566984261760?text='+encodeURIComponent(message);
    const notice=document.querySelector('.notice');if(notice){notice.textContent='Sua mensagem está pronta. O WhatsApp será aberto para você revisar e enviar a solicitação.';notice.classList.add('show')}
    window.open(url,'_blank','noopener,noreferrer');
  });
}

// FAQ abre e fecha cada resposta
for (const item of document.querySelectorAll('.faq-item')) {
  const q=item.querySelector('.faq-question');q?.addEventListener('click',()=>{const open=item.classList.toggle('open');q.setAttribute('aria-expanded',String(open));q.querySelector('span:last-child').textContent=open?'−':'+'});
}

// Aparição suave dos blocos durante a rolagem
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el))}else document.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible'));

const backTop=document.querySelector('.back-top');window.addEventListener('scroll',()=>backTop?.classList.toggle('show',window.scrollY>500));backTop?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
