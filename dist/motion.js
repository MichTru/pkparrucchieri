function activateMotion(root = document) {
  const reveals = [...root.querySelectorAll('[data-reveal]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: .12 });
    reveals.forEach(element => {
      if (element.getBoundingClientRect().top < innerHeight) return;
      element.classList.add('motion-ready');
      observer.observe(element);
    });
  }
  const top = root.querySelector('.back-top');
  if (top) {
    const updateTop = () => {
      if (!top.isConnected) {
        window.removeEventListener('scroll', updateTop);
        return;
      }
      top.classList.toggle('is-visible', window.scrollY > 420);
    };
    window.addEventListener('scroll', updateTop, { passive: true });
    updateTop();
    top.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
      const heading = root.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    });
  }
  const primary = root.querySelector('.campaign-actions .button');
  const sticky = root.querySelector('.mobile-book');
  if (primary && sticky && 'IntersectionObserver' in window) {
    const stickyObserver = new IntersectionObserver(() => {
      if (!primary.isConnected) {
        stickyObserver.disconnect();
        return;
      }
      sticky.classList.toggle('is-visible', primary.getBoundingClientRect().bottom < 0);
    });
    stickyObserver.observe(primary);
  }
  const filters = root.querySelector('.service-filters');
  if (filters) {
    filters.hidden = false;
    const carousel=root.querySelector('.explorer-list');
    function filter(category) {
      filters.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.filter===category)));
      root.querySelectorAll('[data-category]').forEach(item=>{item.hidden=category!=='all'&&item.dataset.category!==category;});
      carousel.scrollLeft=0;
    }
    filters.addEventListener('click',event=>{
      const button=event.target.closest('[data-filter]');
      if(button)filter(button.dataset.filter);
    });
    root.querySelectorAll('[data-start-filter]').forEach(link=>{
      link.addEventListener('click',()=>filter(link.dataset.startFilter));
    });
    const controls=root.querySelector('.explorer-carousel-controls');
    if(controls){
      controls.hidden=false;
      const previous=controls.querySelector('[data-slide="-1"]');
      const next=controls.querySelector('[data-slide="1"]');
      function update(){
        previous.disabled=carousel.scrollLeft<2;
        next.disabled=carousel.scrollLeft+carousel.clientWidth>=carousel.scrollWidth-2;
      }
      controls.addEventListener('click',event=>{
        const button=event.target.closest('[data-slide]');
        const card=carousel.querySelector('.explorer-item:not([hidden])');
        if(!button||!card)return;
        carousel.scrollBy({left:Number(button.dataset.slide)*(card.offsetWidth+12),behavior:reduced?'instant':'smooth'});
      });
      carousel.addEventListener('scroll',update,{passive:true});
      filters.addEventListener('click',update);
      root.querySelectorAll('[data-start-filter]').forEach(link=>link.addEventListener('click',update));
      if('ResizeObserver' in window)new ResizeObserver(update).observe(carousel);
      update();
    }
  }
  root.querySelector('.mobile-navigation')?.addEventListener('click', event => {
    if (event.target.closest('a')) event.currentTarget.open = false;
  });
  const rail = root.querySelector('.portfolio-window');
  if (!rail) return;
  const buttons = [...root.querySelectorAll('[data-photo]')];
  function updateButtons() {
    const selected = Math.round(rail.scrollLeft / rail.clientWidth);
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
    });
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    rail.scrollTo({ left: index * rail.clientWidth, behavior: reduced ? 'instant' : 'smooth' });
  }));
  rail.addEventListener('scroll', updateButtons, { passive: true });
}
activateMotion();
