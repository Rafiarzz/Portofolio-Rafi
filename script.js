const reveals = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{ if(entry.isIntersecting){ entry.target.classList.add("visible"); observer.unobserve(entry.target); }});
},{threshold:.12});
reveals.forEach(el=>observer.observe(el));

const nav = document.querySelector(".nav");
window.addEventListener("scroll",()=>{
  nav.style.boxShadow = window.scrollY > 30 ? "0 10px 35px rgba(0,0,0,.18)" : "none";
});

const menu = document.querySelector(".menu-toggle");
const links = document.querySelector(".nav nav");
menu?.addEventListener("click",()=>{
  const open = links.classList.toggle("is-open");
  menu.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener("click",()=>{
    if(window.innerWidth <= 900){
      links.classList.remove("is-open");
      menu?.setAttribute("aria-expanded", "false");
    }
  });
});

window.addEventListener("resize",()=>{
  if(window.innerWidth > 900){
    links.classList.remove("is-open");
    menu?.setAttribute("aria-expanded", "false");
  }
});
