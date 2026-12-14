(() => {
  "use strict";
  const A = Astronomy;
  const DAY = 86400000, YEAR = 365.25 * DAY, ARC = 360 / 27;
  const mod = (n, m = 360) => ((n % m) + m) % m;
  const rad = n => n * Math.PI / 180;
  const deg = n => n * 180 / Math.PI;
  const signs = ["Mesha","Vrishabha","Mithuna","Karka","Simha","Kanya","Tula","Vrischika","Dhanu","Makara","Kumbha","Meena"];
  const stars = "Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Mula|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishta|Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati".split("|");
  const lords = "Mars Venus Mercury Moon Sun Mercury Venus Mars Jupiter Saturn Saturn Jupiter".split(" ");
  const order = "Ketu Venus Sun Moon Mars Rahu Jupiter Saturn Mercury".split(" ");
  const years = [7,20,6,10,7,18,16,19,17];
  const vargas = [[1,"Rasi"],[2,"Hora"],[3,"Drekkana"],[4,"Chaturthamsa"],[7,"Saptamsa"],[9,"Navamsa"],[10,"Dasamsa"],[12,"Dwadasamsa"],[16,"Shodasamsa"],[20,"Vimsamsa"],[24,"Chaturvimsamsa"],[27,"Saptavimsamsa"],[30,"Trimsamsa"],[40,"Khavedamsa"],[45,"Akshavedamsa"],[60,"Shashtiamsa"]];

  function utcBirth(date, time, zone) {
    const wall = Date.parse(date + "T" + time + ":00Z");
    if (!Number.isFinite(wall) || date !== new Date(wall).toISOString().slice(0,10))
      throw new Error("Enter a valid birth date and time.");
    let fmt;
    try {
      fmt = new Intl.DateTimeFormat("en-GB", {timeZone:zone, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"});
    } catch {
      throw new Error("Enter a valid IANA timezone, for example Asia/Kolkata.");
    }
    const localEpoch = ms => {
      const x = Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type,p.value]));
      return Date.parse(x.year+"-"+x.month+"-"+x.day+"T"+x.hour+":"+x.minute+":"+x.second+"Z");
    };
    const offsets = new Set([-2,0,2].map(n => {
      const probe = wall + n * DAY;
      return localEpoch(probe) - probe;
    }));
    const candidates = [...offsets].map(o => wall-o).filter(ms => localEpoch(ms) === wall);
    if (candidates.length !== 1) throw new Error(candidates.length ? "This local time occurred twice because clocks changed. Use the corresponding UTC date and time with the Etc/UTC timezone and your actual birth coordinates." : "This local time did not occur because clocks changed.");
    return new Date(candidates[0]);
  }

  // Mean Lahiri near J2000, advanced with general precession in longitude.
  function ayan(date) {
    const t = A.MakeTime(date).tt / 36525;
    return 23.8530556 + (5028.796195*t + 1.1054348*t*t + 0.00007964*t*t*t)/3600;
  }
  const moonSid = date => mod(A.EclipticGeoMoon(date).lon - ayan(date));
  const sunSid = date => mod(A.Ecliptic(A.GeoVector("Sun",date,true)).elon - ayan(date));
  function skyAt(date) {
    const moon=moonSid(date), sun=sunSid(date), phase=mod(moon-sun);
    const star=Math.floor(moon/ARC);
    return {star,pada:Math.floor((moon-star*ARC)/(ARC/4))+1,sign:Math.floor(moon/30),tithi:Math.floor(phase/12),karana:Math.floor(phase/6)};
  }
  const house = (r,a) => mod(r-a,12)+1;
  function sevvaiDosha(bodies) {
    const sign = longitude => Math.floor(longitude/30);
    const mars = sign(bodies.Mars), jupiterHouse = house(mars,sign(bodies.Jupiter));
    const common = [];
    if ([0,7].includes(mars)) common.push("ownSign");
    if (mars===9) common.push("exalted");
    if (jupiterHouse===1) common.push("jupiterConjunct");
    if ([5,7,9].includes(jupiterHouse)) common.push("jupiterAspect");
    const houseExceptions = {2:[2,5],4:[0,7],7:[3,9],8:[8,11],12:[1,6]};
    const tamilHouses = [2,4,7,8,12];
    const rows = ["Ascendant","Moon","Venus"].map(reference=>{
      const position=house(mars,sign(bodies[reference]));
      const expandedHit=position===1||tamilHouses.includes(position);
      const tamilHit=reference==="Ascendant"&&tamilHouses.includes(position);
      const exceptions=expandedHit?[...common]:[];
      if (expandedHit&&houseExceptions[position]?.includes(mars)) exceptions.push("houseSign");
      const status=hit=>hit?(exceptions.length?"cancelled":"present"):"absent";
      return {reference,position,exceptions,expanded:status(expandedHit),tamil:reference==="Ascendant"?status(tamilHit):null};
    });
    const expanded=rows.some(row=>row.expanded==="present")?"present":
      rows.some(row=>row.expanded==="cancelled")?"cancelled":"absent";
    return {mars,rows,tamil:rows[0].tamil,expanded};
  }
  function division(d, lon) {
    const s = Math.floor(lon/30), x = lon % 30, part = Math.floor(x*d/30), even = s%2 === 1;
    const modality = s%3;
    switch(d) {
      case 1:return s;
      case 2:return (part===0) === even ? 3 : 4;
      case 3:return mod(s+4*part,12);
      case 4:return mod(s+3*part,12);
      case 7:return mod(s+(even?6:0)+part,12);
      case 9:return Math.floor(lon*9/30)%12;
      case 10:return mod(s+(even?8:0)+part,12);
      case 12:case 60:return mod(s+part,12);
      case 16:case 45:return mod(4*modality+part,12);
      case 20:return mod([0,8,4][modality]+part,12);
      case 24:return mod((even?3:4)+part,12);
      case 27:return mod(3*(s%4)+part,12);
      case 30: {
        const bounds = even?[5,12,20,25,30]:[5,10,18,25,30];
        return (even?[1,5,11,9,7]:[0,10,8,2,6])[bounds.findIndex(b=>x<b)];
      }
      case 40:return mod((even?6:0)+part,12);
    }
    throw new Error("Unsupported division");
  }

  function periods(start, first, duration = null) {
    return Array.from({length:9}, (_, index) => {
      const lord = (first+index)%9;
      const length = duration === null ? years[lord]*YEAR : duration*years[lord]/120;
      const row = {lord, start, end:start+length};
      start = row.end;
      return row;
    });
  }

  function boundary(birth, longitude, target, direction) {
    let lo=0, hi=2*DAY;
    for(let i=0;i<24;i++) {
      const mid=(lo+hi)/2;
      const angle=moonSid(new Date(+birth+direction*mid));
      const traveled=mod(direction*(angle-longitude));
      if(traveled<target) lo=mid; else hi=mid;
    }
    return +birth + direction*(lo+hi)/2;
  }

  function calculate(birth, lat, lon, dayStart) {
    const offset = ayan(birth), moon = moonSid(birth);
    const planets = Object.fromEntries(["Sun","Mercury","Venus","Mars","Jupiter","Saturn"].map(body =>
      [body,mod(A.Ecliptic(A.GeoVector(body,birth,true)).elon-offset)]));
    const t = A.MakeTime(birth).tt / 36525;
    const node = mod(125.0445479 - 1934.1362891*t + 0.0020754*t*t - offset);
    const obliquity = rad(23.4392911-0.0130042*t);
    const theta = rad(A.SiderealTime(birth)*15+lon);
    const asc = mod(deg(Math.atan2(Math.cos(theta),-Math.sin(theta)*Math.cos(obliquity)-Math.tan(rad(lat))*Math.sin(obliquity)))-offset);
    const bodies = {Ascendant:asc,Sun:planets.Sun,Moon:moon,Mercury:planets.Mercury,Venus:planets.Venus,Mars:planets.Mars,Jupiter:planets.Jupiter,Saturn:planets.Saturn,Rahu:node,Ketu:mod(node+180)};
    const sign = angle => Math.floor(angle/30);
    const star = Math.floor(moon/ARC), within=moon-star*ARC, first=star%9;
    const tithiAngle=mod(moon-bodies.Sun);
    const observer = new A.Observer(lat,lon,0);
    const sunEvent = direction => A.SearchRiseSet("Sun",observer,direction,dayStart,1)?.date ?? null;
    const fromMoon = body=>house(sign(bodies[body]),sign(moon));
    const fromSun = body=>house(sign(bodies[body]),sign(bodies.Sun));
    const personal = ["Mercury","Venus","Mars","Jupiter","Saturn"];
    const east = personal.some(p=>fromSun(p)===2), west=personal.some(p=>fromSun(p)===12);
    const angleLords = [0,3,6,9].map(n=>lords[mod(sign(asc)+n,12)]);
    const trineLords = [0,4,8].map(n=>lords[mod(sign(asc)+n,12)]);
    const yogaFlags = {
      Raja:angleLords.some(a=>trineLords.some(b=>a!==b && sign(bodies[a])===sign(bodies[b]))),
      Gajakesari:[1,4,7,10].includes(fromMoon("Jupiter")),
      Kemadruma:!personal.some(p=>[2,12].includes(fromMoon(p))),
      Veshi:east, Vaasi:west, Ubhayachari:east&&west,
      Grahan:[bodies.Sun,moon].some(v=>[node,bodies.Ketu].some(n=>sign(n)===sign(v)))
    };
    const remaining=(1-within/ARC)*years[first]*YEAR;
    return {bodies,offset,star,pada:Math.floor(within/(ARC/4))+1,
      tithi:Math.floor(tithiAngle/12), karana:Math.floor(tithiAngle/6),
      panchangYoga:Math.floor(mod(moon+bodies.Sun)/ARC),
      starStart:boundary(birth,moon,within,-1),starEnd:boundary(birth,moon,ARC-within,1),
      sunrise:sunEvent(1),sunset:sunEvent(-1),sevvai:sevvaiDosha(bodies),yogaFlags,remaining,
      major:periods(+birth-years[first]*YEAR+remaining,first)};
  }
  globalThis.JadagamCalc={utcBirth,calculate,division,periods,signs,stars,lords,order,years,vargas,house,skyAt,sevvaiDosha,DAY,ARC};
})();
