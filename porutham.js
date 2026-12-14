(() => {
  "use strict";
  const C=JadagamCalc;
  // Traditional classes in Ashwini–Revati order. See the method links in the report.
  const ganas=[0,1,2,1,0,1,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0];
  const animals="Horse Elephant Sheep Snake Snake Dog Cat Sheep Cat Rat Rat Cow Buffalo Tiger Buffalo Tiger Deer Deer Dog Monkey Mongoose Monkey Lion Horse Lion Cow Elephant".split(" ");
  const enemies=[["Snake","Mongoose"],["Elephant","Lion"],["Monkey","Sheep"],["Deer","Dog"],["Rat","Cat"],["Horse","Buffalo"],["Cow","Tiger"]];
  const vedha=[[0,17],[1,16],[2,15],[3,14],[4,13],[4,22],[13,22],[5,21],[6,20],[7,19],[8,18],[9,26],[10,25],[11,24],[12,23]];
  const vasya=[[4,7],[3,6],[5],[7,8],[9],[1,11],[9],[3,5],[11],[10],[11],[9]];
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
      row("Dina",count===1?"review":grade([2,4,6,8,9,11,13,15,17,18,20,22,24,26,27].includes(count)),
        count===1?"Shared star. Same-star exceptions vary by school.":"Inclusive star count: "+count),
      row("Gana",ganas[a]===ganas[b]?"match":Math.max(ganas[a],ganas[b])<2?"partial":"different",g[ganas[a]]+" / "+g[ganas[b]]),
      row("Mahendra",grade([4,7,10,13,16,19,22,25].includes(count)),"Inclusive star count: "+count),
      row("Stree Deergha",count>13?"match":count>=8?"partial":"different","Inclusive star count: "+count),
      row("Yoni",pair(animals[a],animals[b],enemies)?"different":animals[a]===animals[b]?"match":"partial",animals[a]+" / "+animals[b]),
      row("Rasi",[7,9,10,11].includes(distance)&&!pair(r1,r2,[[3,9],[4,10]])?"match":[1,3,5,12].includes(distance)?"partial":"different","Inclusive Moon-sign count: "+distance),
      row("Rasi Adhipathi",f1>=0&&f2>=0&&f1+f2>0?"match":f1+f2===0?"partial":"different",lord1+" / "+lord2),
      row("Vasya",grade(vasya[r1].includes(r2)),C.signs[r1]+" → "+C.signs[r2]),
      row("Rajju",grade(rajju(a)!==rajju(b)),groups[rajju(a)]+" / "+groups[rajju(b)]),
      row("Vedha",grade(!pair(a,b,vedha)),pair(a,b,vedha)?"Traditional Vedha pair":"No listed Vedha pair")
    ];
    return {r1,r2,result};
  }

  const form=document.getElementById("porutham-form");
  if(form) {
    const field=name=>form.elements.namedItem(name);
    const output=document.getElementById("porutham-result");
    for(const role of ["bride","groom"]) {
      C.stars.forEach((star,index)=>field(role+"Star").add(new Option(star,String(index))));
      for(let i=1;i<=4;i++) field(role+"Pada").add(new Option(String(i),String(i)));
    }
    form.addEventListener("input",()=>{output.hidden=true;});
    document.addEventListener("jadagam:use-for-porutham",event=>{
      const {role,star,pada}=event.detail;
      field(role+"Star").value=String(star);
      field(role+"Pada").value=String(pada);
      output.hidden=true;
      location.hash="porutham";
    });
    document.getElementById("porutham-sample").addEventListener("click",()=>{
      for(const [key,value] of Object.entries({brideStar:0,bridePada:3,groomStar:17,groomPada:2})) field(key).value=value;
      form.requestSubmit();
    });
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const get=role=>({star:Number(field(role+"Star").value),pada:Number(field(role+"Pada").value)});
      const {r1,r2,result}=compare(get("bride"),get("groom"));
      const statuses={match:"Match",partial:"Partial",different:"Does not match",review:"Review"};
      const matches=result.filter(row=>row.status==="match").length;
      const partial=result.filter(row=>row.status==="partial").length;
      const notes=result.filter(row=>["Rajju","Vedha"].includes(row.name)&&row.status==="different").map(row=>row.name);
      output.innerHTML='<h2 tabindex="-1">Porutham results</h2><p><strong>'+matches+' of 10 full matches</strong> · '+partial+' partial</p>'+
        '<p>Bride’s Rasi: '+C.signs[r1]+' · Groom’s Rasi: '+C.signs[r2]+'</p>'+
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
