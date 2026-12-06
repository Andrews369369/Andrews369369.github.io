/* Quiet motion: masked line reveals for headings, fade-up on scroll, number counters. */
(function(){
const D=document,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
D.documentElement.classList.add('js');
D.querySelectorAll('[data-lines]').forEach(h=>{
  const walk=(node,acc)=>{[...node.childNodes].forEach(c=>{
    if(c.nodeType===3){c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){acc.push(D.createTextNode(' '));return}
      const o=D.createElement('span');o.className='w';const i=D.createElement('span');i.textContent=w;o.append(i);acc.push(o)})}
    else if(c.nodeType===1&&c.tagName==='BR')acc.push(c.cloneNode());
    else if(c.nodeType===1){const k=c.cloneNode(false);const sub=[];walk(c,sub);sub.forEach(s=>k.append(s));acc.push(k)}})};
  const out=[];walk(h,out);h.textContent='';out.forEach(n=>h.append(n));
  h.querySelectorAll('.w>span').forEach((s,i)=>s.style.transitionDelay=(RM?0:i*45)+'ms');
  requestAnimationFrame(()=>requestAnimationFrame(()=>h.classList.add('on')));
});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
D.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=((el.dataset.d||0)*1)+'ms';io.observe(el)});
const co=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;co.unobserve(e.target);const el=e.target,m=el.dataset.count.match(/^([^\d-]*)([\d.,]+)(.*)$/);if(!m)return;
  const n=parseFloat(m[2].replace(/,/g,'')),dec=(m[2].split('.')[1]||'').length,t0=performance.now(),dur=RM?0:1100;
  (function f(t){const k=dur?Math.min(1,(t-t0)/dur):1,e2=1-Math.pow(1-k,3);el.textContent=m[1]+(n*e2).toLocaleString('en',{minimumFractionDigits:dec,maximumFractionDigits:dec})+m[3];if(k<1)requestAnimationFrame(f)})(t0)}),{threshold:.4});
window.countUp=r=>(r||D).querySelectorAll('[data-count]').forEach(el=>co.observe(el));countUp();
})();
