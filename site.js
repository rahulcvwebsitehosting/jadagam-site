(() => {
  "use strict";
  const el=id=>document.getElementById(id);
  const pages={home:el("home"),calculator:el("entry"),report:el("report"),porutham:el("porutham"),guide:el("guide")};
  const sections=new Set(["charts","panchang","positions","dasha","varga","rules"]);
  const names={home:"South Indian Jathagam",calculator:"Jathagam Calculator",report:"Jathagam Report",porutham:"Thirumana Porutham",guide:"Jathagam Guide"};
  let hasReport=false;
  function route(focus=false) {
    const hash=location.hash.slice(1), section=sections.has(hash);
    const page=section?"report":Object.hasOwn(pages,hash)?hash:"home";
    for(const [name,view] of Object.entries(pages)) view.hidden=name!==page||(page==="report"&&!hasReport);
    const empty=el("report-empty");
    empty.hidden=page!=="report"||hasReport;
    document.body.classList.toggle("has-report",page==="report"&&hasReport);
    for(const link of document.querySelectorAll(".site-nav a")) {
      if((link.hash||"#home")==="#"+page) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    document.title=names[page]+" | Jadagam";
    const view=empty.hidden?pages[page]:empty;
    if(section&&hasReport) el(hash).scrollIntoView?.({block:"start"});
    else if(focus) {
      view.querySelector("h1")?.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  function navigate(hash) {
    if(location.hash!==hash) history.pushState(null,"",hash);
    route(true);
  }
  window.addEventListener("hashchange",()=>route(true));
  document.addEventListener("jadagam:report",()=>{hasReport=true;navigate("#report");});
  document.addEventListener("jadagam:edit",()=>navigate("#calculator"));
  for(const id of ["home-sample","report-sample"]) el(id).addEventListener("click",()=>{
    navigate("#calculator");
    el("example").click();
  });
  route();
})();
