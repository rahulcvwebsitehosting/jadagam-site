(() => {
  "use strict";
  const C=JadagamCalc, DAY=C.DAY, MINUTE=60000;
  const activities={
    marriage:{houses:[7],support:["Venus","Jupiter"],stars:[3,4,9,11,12,14,16,20,25,26],tithis:[1,2,4,6,9,10,11,12]},
    study:{houses:[4,5,9],support:["Mercury","Jupiter"],stars:[0,4,6,7,12,14,21,26],tithis:[1,2,4,6,9,10,11,12]},
    career:{houses:[6,10,11],support:["Saturn","Mercury","Jupiter"],stars:[0,3,7,12,13,14,20,21,22,26],tithis:[1,2,4,5,6,9,10,11,12]},
    travel:{houses:[3,9,12],support:["Moon","Mercury","Jupiter"],stars:[0,4,6,7,12,14,16,21,22,26],tithis:[1,2,4,6,9,10,11,12]}
  };
  const sign = x=>Math.floor(x/30);
  const around = (x,n)=>(x+n)%n;
  const sounds=[
    "Chu Che Cho La","Li Lu Le Lo","A I U E","O Va Vi Vu","Ve Vo Ka Ki","Ku Gha Nga Cha","Ke Ko Ha Hi",
    "Hu He Ho Da","Di Du De Do","Ma Mi Mu Me","Mo Ta Ti Tu","Te To Pa Pi","Pu Sha Na Tha","Pe Po Ra Ri",
    "Ru Re Ro Ta","Ti Tu Te To","Na Ni Nu Ne","No Ya Yi Yu","Ye Yo Bha Bhi","Bhu Dha Pha Dha","Bhe Bho Ja Ji",
    "Ju Je Jo Khi","Ga Gi Gu Ge","Go Sa Si Su","Se So Da Di","Du Tha Jha Da","De Do Cha Chi"
  ].map(row=>row.split(" "));

  function relationshipThemes(chart) {
    const bodies=chart.bodies;
    const links=(division,house)=>{
      const rising=C.division(division,bodies.Ascendant);
      const target=(rising+6)%12, source=(rising+house-1)%12;
      const seventh=C.lords[target], other=C.lords[source];
      const a=C.division(division,bodies[seventh]), b=C.division(division,bodies[other]);
      return a===source||b===target||(seventh!==other&&a===b);
    };
    const lord=C.lords[(sign(bodies.Ascendant)+6)%12];
    const quarter=Math.min(107,Math.floor(bodies[lord]/(C.ARC/4)));
    return {romanceD1:links(1,5),romanceD9:links(9,5),familyD1:links(1,2)||links(1,4),
      lord,star:Math.floor(quarter/4),pada:quarter%4+1,sound:sounds[Math.floor(quarter/4)][quarter%4]};
  }

  function familyWindows(chart,from,to) {
    const [rasi,divisional]=familyIndicators(chart);
    const windows=[];
    for(const major of chart.major) {
      for(const sub of C.periods(major.start,major.lord,major.end-major.start)){
        const start=Math.max(from,sub.start),end=Math.min(to,sub.end);
        if(end<=start) continue;
        const planet=C.order[major.lord],subPlanet=C.order[sub.lord];
        const lords=new Set([rasi.lord,divisional.lord]);
        const involved=[...new Set([planet,subPlanet])].filter(p=>lords.has(p));
        if(!involved.length) continue;
        const score=involved.length*2+Number(lords.has(subPlanet))+Number([planet,subPlanet].includes("Jupiter"));
        windows.push({start,end,planet,subPlanet,score});
      }
    }
    return windows.sort((a,b)=>b.score-a.score||a.start-b.start).slice(0,3).sort((a,b)=>a.start-b.start);
  }

  function themes(chart,key) {
    const config=activities[key], bodies=chart.bodies, asc=sign(bodies.Ascendant);
    const navAsc=C.division(9,bodies.Ascendant);
    const seventhLord=C.lords[(asc+6)%12];
    const navLord=C.lords[(navAsc+6)%12];
    const relevantLords=config.houses.map(h=>C.lords[(asc+h-1)%12]);
    const signals=Object.fromEntries(C.order.map(body=>{
      const tags=[];
      if(key==="marriage" && body===seventhLord) tags.push(["d1",4]);
      if(key==="marriage" && body===navLord) tags.push(["d9",3]);
      if(key!=="marriage" && relevantLords.includes(body)) tags.push(["lord",3]);
      if(config.houses.includes(C.house(sign(bodies[body]),asc))) tags.push(["occupant",3]);
      if(key==="marriage" && C.house(C.division(9,bodies[body]),navAsc)===7) tags.push(["navOccupant",2]);
      if(config.support.includes(body)) tags.push(["support",1]);
      return [body,tags];
    }));
    return {signals,seventhLord,navLord};
  }

  function rankedPeriods(chart,key,from,to) {
    const {signals,seventhLord,navLord}=themes(chart,key);
    const rows=[];
    for(const major of chart.major) {
      const planet=C.order[major.lord];
      for(const sub of C.periods(major.start,major.lord,major.end-major.start)) {
        const subPlanet=C.order[sub.lord], start=Math.max(from,sub.start), end=Math.min(to,sub.end);
        if(end<=start) continue;
        const majorSignals=signals[planet], subSignals=signals[subPlanet];
        const score=majorSignals.reduce((sum,[,weight])=>sum+weight,0)+
          subSignals.reduce((sum,[,weight])=>sum+weight*2,0);
        const direct=[...majorSignals,...subSignals].some(([tag])=>tag!=="support");
        rows.push({planet,subPlanet,start,end,score,majorSignals,subSignals,strong:direct&&score>=5});
      }
    }
    return {seventhLord,navLord,rows};
  }
  function periodWindows(chart,key,from,to) {
    const {seventhLord,navLord,rows}=rankedPeriods(chart,key,from,to);
    const best=rows.filter(row=>row.strong).sort((a,b)=>b.score-a.score||a.start-b.start).slice(0,4);
    const strongest=best[0]??null;
    return {seventhLord,navLord,strongest,windows:best.sort((a,b)=>a.start-b.start)};
  }

  function currentPeriod(chart,key,now) {
    const major=chart.major.find(p=>p.start<=now&&now<p.end);
    if(!major) return null;
    return rankedPeriods(chart,key,now,major.end).rows[0]??null;
  }

  function familyIndicators(chart) {
    const bodies=chart.bodies;
    return [1,7].map(division=>{
      const asc=C.division(division,bodies.Ascendant);
      const fifth=(asc+4)%12;
      const lord=C.lords[fifth];
      const houseOf=body=>C.house(C.division(division,bodies[body]),asc);
      const jupiterSign=C.division(division,bodies.Jupiter);
      return {
        division,fifth,lord,lordHouse:houseOf(lord),jupiterHouse:houseOf("Jupiter"),
        jupiterLink:[1,5,7,9].includes(C.house(fifth,jupiterSign))||
          C.division(division,bodies[lord])===jupiterSign,
        occupants:Object.keys(bodies).filter(body=>body!=="Ascendant"&&houseOf(body)===5)
      };
    });
  }

  function localDay(value,zone) {
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(value);
    const date=Object.fromEntries(parts.map(p=>[p.type,p.value]));
    return date.year+"-"+date.month+"-"+date.day;
  }

  function auspiciousWindows(chart,key,location,firstDay,days=30,earliest=-Infinity) {
    const config=activities[key], observer=new Astronomy.Observer(location.lat,location.lon,0);
    const first=Date.parse(firstDay+"T00:00:00Z");
    if(!Number.isFinite(first)||new Date(first).toISOString().slice(0,10)!==firstDay)
      throw new Error("Enter a valid starting date.");
    const natalSign=sign(chart.bodies.Moon), windows=[];
    for(let index=0;index<days;index++) {
      const calendar=new Date(first+index*DAY);
      const date=calendar.toISOString().slice(0,10);
      let dayStart;
      try {dayStart=C.utcBirth(date,"00:00",location.zone);}
      catch {continue;}
      const rise=Astronomy.SearchRiseSet("Sun",observer,1,dayStart,0.95)?.date;
      const set=rise&&Astronomy.SearchRiseSet("Sun",observer,-1,rise,0.95)?.date;
      if(!rise||!set||localDay(set,location.zone)!==date) continue;
      const part=(set-rise)/8;
      const rahuStart=+rise+part*[7,1,6,4,5,3,2][calendar.getUTCDay()];
      const rahuEnd=rahuStart+part;
      const candidates=[];
      for(let start=+rise;start+30*MINUTE<=+set;start+=15*MINUTE) {
        const end=start+30*MINUTE;
        if(start<earliest) continue;
        if(start<rahuEnd&&end>rahuStart) continue;
        const before=C.skyAt(new Date(start)), after=C.skyAt(new Date(end));
        if(before.star!==after.star||before.tithi!==after.tithi||before.sign!==after.sign||before.karana!==after.karana) continue;
        const tara=around(before.star-chart.star,27)%9+1;
        const moonHouse=C.house(before.sign,natalSign);
        const tithi=before.tithi%15;
        if(![2,4,6,8,9].includes(tara)||![1,3,6,7,10,11].includes(moonHouse)||
          !config.tithis.includes(tithi)||(before.karana>=7&&before.karana<=56&&before.karana%7===0)) continue;
        const preferredStar=config.stars.includes(before.star);
        if(key==="marriage"&&!preferredStar) continue;
        // Prefer activity-specific stars, a waxing Moon and windows near local solar noon.
        const noon=(+rise+ +set)/2;
        const score=(preferredStar?3:0)+(before.tithi<15?2:0)+([2,8,9].includes(tara)?1:0);
        candidates.push({start,end,score,date,tara,moonHouse,star:before.star,tithi:before.tithi,dist:Math.abs((start+end)/2-noon)});
      }
      const best=candidates.sort((a,b)=>b.score-a.score||a.dist-b.dist||a.start-b.start)[0];
      if(best) windows.push(best);
    }
    return windows.sort((a,b)=>b.score-a.score||a.start-b.start).slice(0,6).sort((a,b)=>a.start-b.start);
  }
  globalThis.JadagamAnalysis={activities,periodWindows,currentPeriod,familyIndicators,familyWindows,relationshipThemes,auspiciousWindows,localDay};
})();
