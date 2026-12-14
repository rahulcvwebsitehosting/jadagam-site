(() => {
  "use strict";
  const C=JadagamCalc;
  // Traditional classes in Ashwini–Revati order. See the method links in the report.
  const ganas=[0,1,2,1,0,1,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0];
  const animals="Horse Elephant Sheep Snake Snake Dog Cat Sheep Cat Rat Rat Cow Buffalo Tiger Buffalo Tiger Deer Deer Dog Monkey Cow Monkey Lion Horse Lion Cow Elephant".split(" ");
  const enemies=[["Monkey","Sheep"],["Deer","Elephant"],["Horse","Buffalo"],["Cow","Tiger"],["Rat","Cat"],["Snake","Rat"],["Dog","Deer"]];
  const vedha=[[0,17],[1,16],[2,15],[3,14],[4,13],[4,22],[13,22],[5,21],[6,20],[7,19],[8,18],[9,26],[10,25],[11,24],[12,23]];
  const vasya=[[4,7],[3,4],[5],[7,8],[6],[2,11],[9],[3,5],[11],[10,0],[0],[9]];
  const friendship={
    Sun:[["Moon","Mars","Jupiter"],["Venus","Saturn"]],
    Moon:[["Sun","Mercury"],[]],
    Mars:[["Sun","Moon","Jupiter"],["Mercury"]],
    Mercury:[["Sun","Venus"],["Moon"]],
    Jupiter:[["Sun","Moon","Mars"],["Mercury","Venus"]],
    Venus:[["Mercury","Saturn"],["Sun","Moon"]],
    Saturn:[["Mercury","Venus"],["Sun","Moon","Mars"]]
  };
  const pair=(a,b,list)=>list.some(([x,y])=>(a===x&&b===y)||(a===y&&b===x));
  const rajju=star=>Math.min(star%9,8-star%9);
  const rasi=({star,pada})=>Math.floor((star*4+pada-1)/9);
  const grade=(yes)=>yes?"match":"different";
  const ordinal=(n,m,size)=>(m-n+size)%size+1;
  function dina(bride,groom,distance) {
    const first=bride.star, second=groom.star, pada=groom.pada, sameRasi=rasi(bride)===rasi(groom);
    if(distance===1) {
      if(!sameRasi) return ["review","Shared star spans two signs. Classical pada-order passages differ."];
      const status=[3,5,9,12,15,21,25,26].includes(first)?"match":
        [1,8,14,17,18,22,23,24].includes(first)?"different":"partial";
      return [status,"Shared star · Kalaprakasika’s same-star classification"];
    }
    if(pair(first,second,[[5,11],[10,16],[13,7],[6,12]]))
      return ["review","Named favourable pair intersects the separate 22nd-star rule."];
    if(distance===22||ordinal(second,first,27)===22)
      return ["different","22nd-star exception in one direction"];
    if(distance===27) return [sameRasi?"partial":"different","27th-star exception"+(sameRasi?" · shared Rasi softens it":"")];
    if(distance===9) return ["review","9th step · no explicit verdict in the marriage chapter"];
    if(distance<9) return [grade([2,4,6,8].includes(distance)),"First-round inclusive count: "+distance];
    const excludedPada={12:1,14:4,16:3}[distance];
    if(excludedPada===pada) return ["different","Second-round exception · count "+distance+", pada "+pada];
    return ["match","Inclusive star count: "+distance+" · groom’s pada: "+pada];
  }

  function compare(bride,groom) {
    for(const p of [bride,groom]) {
      if(!Number.isInteger(p.star)||p.star<0||p.star>26||!Number.isInteger(p.pada)||p.pada<1||p.pada>4)
        throw Error("Select both birth stars and their padas.");
    }
    const a=bride.star,b=groom.star,r1=rasi(bride),r2=rasi(groom),count=ordinal(a,b,27),distance=ordinal(r1,r2,12);
    const lord1=C.lords[r1],lord2=C.lords[r2];
    const attitude=(x,y)=>x===y||friendship[x][0].includes(y)?1:friendship[x][1].includes(y)?-1:0;
    const f1=attitude(lord1,lord2),f2=attitude(lord2,lord1);
    const groups=["Feet","Thigh","Navel","Neck","Head"];
    const g=["Deva","Manushya","Rakshasa"];
    const row=(name,status,reason)=>({name,status,reason});
    const result=[
      row("Dina",...dina(bride,groom,count)),
      row("Gana",ganas[a]===ganas[b]?"match":Math.max(ganas[a],ganas[b])<2?"partial":"different",g[ganas[a]]+" / "+g[ganas[b]]),
      row("Mahendra",grade([4,7,10,13,16,19,22,25].includes(count)),"Inclusive star count: "+count),
      row("Stree Deergha",count>13?"match":count>=8?"partial":"different","Inclusive star count: "+count),
      row("Yoni",pair(animals[a],animals[b],enemies)?"different":animals[a]===animals[b]?"match":"partial",animals[a]+" / "+animals[b]),
      row("Rasi",[7,9,10,11].includes(distance)&&!pair(r1,r2,[[3,9],[4,10]])?"match":[1,3,5,12].includes(distance)?"partial":"different","Inclusive Moon-sign count: "+distance),
      row("Rasi Adhipathi",f1>=0&&f2>=0&&f1+f2>0?"match":f1+f2===0?"partial":"different",lord1+" / "+lord2),
      row("Vasya",r1===r2?"review":grade(vasya[r1].includes(r2)||vasya[r2].includes(r1)),C.signs[r1]+" / "+C.signs[r2]),
      row("Rajju",grade(rajju(a)!==rajju(b)),groups[rajju(a)]+" / "+groups[rajju(b)]),
      row("Vedha",grade(!pair(a,b,vedha)),pair(a,b,vedha)?"Traditional Vedha pair":"No listed Vedha pair")
    ];
    return {r1,r2,result};
  }

  const form=document.getElementById("porutham-form");
  if(form) {
    const field=name=>form.elements.namedItem(name);
    const output=document.getElementById("porutham-result");
    const error=document.getElementById("porutham-error");
    const importedPlaces=new Map();
    const escape=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
    const writePerson=(role,info)=>{
      for(const [key,value] of Object.entries(info)) field(role+key).value=value;
    };
    for(const role of ["bride","groom"]) {
      const place=field(role+"Place");
      const suggestions=document.getElementById(role+"-places");
      const update=()=>{
        const query=place.value.trim();
        suggestions.replaceChildren(...(query.length>=2?JadagamPlaces.suggest(query):[])
          .map(([label])=>new Option(label,label)));
      };
      place.addEventListener("input",()=>{importedPlaces.delete(role);update();});
      place.addEventListener("focus",update);
    }
    form.addEventListener("input",()=>{output.hidden=true;error.hidden=true;});
    document.addEventListener("jadagam:use-for-porutham",event=>{
      const {role,person,place,date,time,zone,gender}=event.detail;
      writePerson(role,{Name:person,Place:place,Date:date,Time:time,Gender:["Female","Male"].includes(gender)?gender:role==="bride"?"Female":"Male"});
      importedPlaces.set(role,{place,zone});
      output.hidden=true;
      error.hidden=true;
      location.hash="porutham";
    });
    document.getElementById("porutham-sample").addEventListener("click",()=>{
      importedPlaces.clear();
      writePerson("bride",{Name:"Sample Priya",Gender:"Female",Date:"2000-01-15",Time:"08:30",Place:"Chennai, Tamil Nadu"});
      writePerson("groom",{Name:"Sample Arjun",Gender:"Male",Date:"1999-08-19",Time:"14:20",Place:"Viluppuram, Tamil Nadu"});
      form.requestSubmit();
    });
    function readPerson(role,label) {
      const name=field(role+"Name").value.trim();
      const place=field(role+"Place").value.trim();
      const gender=field(role+"Gender").value;
      const date=field(role+"Date").value,time=field(role+"Time").value;
      const imported=importedPlaces.get(role);
      const city=JadagamPlaces.resolve(place);
      const zone=imported?.place===place?imported.zone:city?.[3];
      if(!name) throw Error(label+": enter a name.");
      if(!zone) throw Error(label+": select the exact birthplace from the suggestions, including its district or state if needed.");
      let birth;
      try { birth=C.utcBirth(date,time,zone); }
      catch(e) {throw Error(label+": "+e.message);}
      if(+birth>Date.now()) throw Error(label+": enter a birth date and time in the past.");
      return {name,gender,place:city?.[0]??place,date,time,...C.skyAt(birth)};
    }
    form.addEventListener("submit",event=>{
      event.preventDefault();
      output.hidden=true;
      error.hidden=true;
      let bride,groom;
      try {
        const first=readPerson("bride","Person 1"),second=readPerson("groom","Person 2");
        if(first.gender===second.gender) throw Error("This traditional rule set uses one Female and one Male entry. Either person can be entered first.");
        [bride,groom]=first.gender==="Female"?[first,second]:[second,first];
      } catch(e) {
        error.textContent=e.message;
        error.hidden=false;
        return;
      }
      const {result}=compare(bride,groom);
      const statuses={match:"Match",partial:"Partial",different:"Does not match",review:"Review"};
      const matches=result.filter(row=>row.status==="match").length;
      const partial=result.filter(row=>row.status==="partial").length;
      const notes=result.filter(row=>["Rajju","Vedha"].includes(row.name)&&row.status==="different").map(row=>row.name);
      const profile=(p,role)=>'<div class="life-card"><h3>'+role+' · '+escape(p.name)+'</h3><p>'+escape(p.date+" · "+p.time+" · "+p.place)+'</p><p>'+escape(C.stars[p.star]+" · Pada "+p.pada+" · "+C.signs[p.sign])+'</p></div>';
      output.innerHTML='<h2 tabindex="-1">Porutham results</h2><div class="life-overview">'+profile(bride,"Bride")+profile(groom,"Groom")+'</div>'+
        '<p><strong>'+matches+' of 10 full matches</strong> · '+partial+' partial</p>'+
        (notes.length?'<p class="location-confirm">Traditional review points: '+notes.join(", ")+'</p>':'')+
        '<div class="scroll"><table><thead><tr><th>Porutham</th><th>Result</th><th>Rule evidence</th></tr></thead><tbody>'+
        result.map(r=>'<tr><th scope="row">'+r.name+'</th><td>'+statuses[r.status]+'</td><td>'+r.reason+'</td></tr>').join("")+
        '</tbody></table></div><p class="muted">The count summarizes these ten checks. A relationship decision also depends on both people and their circumstances.</p>';
      output.hidden=false;
      output.querySelector("h2").focus();
    });
  }
  globalThis.JadagamPorutham={compare};
})();
