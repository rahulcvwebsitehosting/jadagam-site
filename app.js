(() => {
  "use strict";
  const C=JadagamCalc;
  const form=document.getElementById("birth"), report=document.getElementById("report");
  const field=name=>form.elements.namedItem(name);
  const byId=id=>document.getElementById(id);
  const coords=byId("location-settings");
  const india="Asia/Kolkata";
  const cities=[
    ["Chennai, Tamil Nadu",13.0827,80.2707],["Coimbatore, Tamil Nadu",11.0168,76.9558],["Erode, Tamil Nadu",11.3410,77.7172],
    ["Madurai, Tamil Nadu",9.9252,78.1198],["Tiruchirappalli, Tamil Nadu",10.7905,78.7047],["Salem, Tamil Nadu",11.6643,78.1460],
    ["Tiruppur, Tamil Nadu",11.1085,77.3411],["Tirunelveli, Tamil Nadu",8.7139,77.7567],["Thanjavur, Tamil Nadu",10.7870,79.1378],
    ["Vellore, Tamil Nadu",12.9165,79.1325],["Hosur, Tamil Nadu",12.7409,77.8253],["Nagercoil, Tamil Nadu",8.1833,77.4119],
    ["Karur, Tamil Nadu",10.9601,78.0766],["Dindigul, Tamil Nadu",10.3673,77.9803],["Kanchipuram, Tamil Nadu",12.8342,79.7036],
    ["Kochi, Kerala",9.9312,76.2673],["Thiruvananthapuram, Kerala",8.5241,76.9366],["Kozhikode, Kerala",11.2588,75.7804],
    ["Thrissur, Kerala",10.5276,76.2144],["Palakkad, Kerala",10.7867,76.6548],["Kottayam, Kerala",9.5916,76.5222],
    ["Kannur, Kerala",11.8745,75.3704],["Alappuzha, Kerala",9.4981,76.3388],["Puducherry",11.9416,79.8083],
    ["Bengaluru, Karnataka",12.9716,77.5946],["Mysuru, Karnataka",12.2958,76.6394],["Hyderabad, Telangana",17.385,78.4867],
    ["Vijayawada, Andhra Pradesh",16.5062,80.648],["Tirupati, Andhra Pradesh",13.6288,79.4192],
    ["Mumbai, Maharashtra",19.076,72.8777],["Pune, Maharashtra",18.5204,73.8567],["New Delhi",28.6139,77.209],
    ["Kolkata, West Bengal",22.5726,88.3639],["Ahmedabad, Gujarat",23.0225,72.5714],
    ["Colombo, Sri Lanka",6.9271,79.8612,"Asia/Colombo"],["Singapore",1.3521,103.8198,"Asia/Singapore"],
    ["Kuala Lumpur, Malaysia",3.139,101.6869,"Asia/Kuala_Lumpur"],["Dubai, UAE",25.2048,55.2708,"Asia/Dubai"],
    ["London, United Kingdom",51.5072,-0.1276,"Europe/London"],["New York, USA",40.7128,-74.006,"America/New_York"],
    ["Toronto, Canada",43.6532,-79.3832,"America/Toronto"],["Sydney, Australia",-33.8688,151.2093,"Australia/Sydney"]
  ];
  const shippedCities=cities.map(([label,lat,lon,zone])=>{
    const timeZone=zone??india;
    const country=({"Asia/Colombo":"Sri Lanka","Asia/Singapore":"Singapore","Asia/Kuala_Lumpur":"Malaysia","Asia/Dubai":"United Arab Emirates","Europe/London":"United Kingdom","America/New_York":"United States of America","America/Toronto":"Canada","Australia/Sydney":"Australia"})[timeZone]??"India";
    return [label,lat,lon,timeZone,country];
  });
  const placeKey=value=>value.normalize("NFKC").toLowerCase()
    .replace(/[\u00c0-\u024f]/g,character=>character.normalize("NFD").replace(/\p{M}/gu,""))
    .replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
  const cityKey=([label,,,,country])=>placeKey(label.split(",")[0])+"|"+country;
  const tamilNaduCities=globalThis.JadagamTamilNadu.map(([label,lat,lon,aliases])=>[label,lat,lon,india,"India",aliases]);
  const tamilNaduKeys=new Set(tamilNaduCities.map(cityKey));
  const localKeys=new Set([...shippedCities,...tamilNaduCities].map(cityKey));
  const allCities=[...tamilNaduCities,...shippedCities.filter(city=>!tamilNaduKeys.has(cityKey(city))),
    ...JadagamCities.filter(city=>!localKeys.has(cityKey(city)))];
  const placeNames=new Map(allCities.map(city=>[city,[city[0].split(",")[0],city[0],...(city[5]??[])].map(placeKey)]));
  function suggestPlaces(query,country="") {
    const q=placeKey(query), ranked=[[],[],[]], words=q.split(" ");
    for(const city of allCities) {
      if(country&&city[4]!==country) continue;
      const names=placeNames.get(city);
      const rank=names.includes(q)?0:names.some(name=>name.startsWith(q))?1:
        words.every(word=>names.some(name=>name.includes(word)))?2:-1;
      if(rank>=0&&ranked[rank].length<9) ranked[rank].push(city);
    }
    return ranked.flat().slice(0,9);
  }
  function resolvePlace(query,country="") {
    const q=placeKey(query);
    const exact=allCities.filter(city=>(!country||city[4]===country)&&placeNames.get(city).includes(q));
    return exact.length===1?exact[0]:null;
  }
  globalThis.JadagamPlaces={suggest:suggestPlaces,resolve:resolvePlace};
  const countries=[...new Set(allCities.map(city=>city[4]))].sort();
  const placeInput=field("place"), cityMenu=byId("birth-cities"), placeStatus=byId("place-status");
  const pad=n=>String(n).padStart(2,"0");
  const range=(first,last)=>Array.from({length:last-first+1},(_,i)=>first+i);
  let selectedCity=null, visibleCities=[], activeCity=-1;
  const words={
    ta:{
      hero:"உங்கள் பிறப்பு ஜாதகம்",copy:"ராசி, நட்சத்திரம், கிரக நிலைகள் மற்றும் விம்சோத்தரி தசையைக் கணக்கிட பிறப்பு விவரங்களை உள்ளிடவும்.",
      form:"பிறப்பு விவரங்கள்",sample:"மாதிரி விவரம்",name:"பெயர்",gender:"பாலினம் (விருப்பம்)",date:"பிறந்த தேதி",time:"பிறந்த நேரம்",place:"பிறந்த இடம்",lat:"அட்சரேகை",lon:"தீர்க்கரேகை",zone:"IANA நேர மண்டலம்",language:"அறிக்கை மொழி",generate:"ஜாதகம் உருவாக்கு",coordinates:"ஆயத்தொலைவுகள் மற்றும் நேர மண்டலம்",help:"பட்டியலில் இருந்து ஊரைத் தேர்ந்தெடுக்கவும் அல்லது அதன் ஆயத்தொலைவுகளை உள்ளிடவும்.",privacy:"உங்கள் பிறப்பு விவரங்கள் இந்த உலாவியிலேயே இருக்கும்.",
      report:"பிறப்பு ஜாதகம்",edit:"திருத்து",print:"அச்சு / PDF",summary:"பஞ்சாங்கம்",charts:"ஜாதகக் கட்டங்கள்",positions:"கிரக நிலைகள்",dasha:"விம்சோத்தரி தசை",varga:"16 வகுப்புக் கட்டங்கள்",rules:"தோஷம் மற்றும் யோகம்",rasi:"ராசி",star:"நட்சத்திரம்",lagna:"லக்னம்",pada:"பாதம்",weekday:"வார நாள்",tithi:"திதி",yoga:"யோகம்",karana:"கரணம்",start:"தொடக்கம்",end:"முடிவு",sunrise:"சூரிய உதயம்",sunset:"சூரிய அஸ்தமனம்",ayan:"அயனாம்சம்",planet:"கிரகம்",longitude:"மொத்தப் பாகை",degree:"ராசிப் பாகை",lord:"ராசி அதிபதி",starLord:"நட்சத்திர அதிபதி",major:"மகாதசை",sub:"புக்தி",minor:"அந்தரம்",balance:"பிறப்பில் தசை இருப்பு",days:"நாட்கள்",nav:"நவாம்சம்",house:"பாவம்",yes:"உள்ளது",no:"இல்லை",format:"அமைப்பு",table:"வகுப்பு நிலைகள்",lagnam:"லக்னம்",moon:"சந்திரன்",venus:"சுக்கிரன்",mas:"செவ்வாய் தோஷம்",method:"கணக்கீட்டு முறை"
    },
    ml:{
      hero:"നിങ്ങളുടെ ജാതകം",copy:"രാശി, നക്ഷത്രം, ഗ്രഹനില, വിംശോത്തരി ദശ എന്നിവ കണക്കാക്കാൻ ജനന വിവരങ്ങൾ നൽകുക.",
      form:"ജനന വിവരങ്ങൾ",sample:"മാതൃക ഉപയോഗിക്കുക",name:"പേര്",gender:"ലിംഗം (ഐച്ഛികം)",date:"ജനന തീയതി",time:"ജനന സമയം",place:"ജനന സ്ഥലം",lat:"അക്ഷാംശം",lon:"രേഖാംശം",zone:"IANA സമയ മേഖല",language:"റിപ്പോർട്ട് ഭാഷ",generate:"ജാതകം തയ്യാറാക്കുക",coordinates:"ഭൂമിശാസ്ത്ര സ്ഥാനവും സമയ മേഖലയും",help:"പട്ടികയിൽ നിന്ന് സ്ഥലം തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ അതിന്റെ അക്ഷാംശവും രേഖാംശവും നൽകുക.",privacy:"ജനന വിവരങ്ങൾ ഈ ബ്രൗസറിൽ തന്നെ നിലനിൽക്കും.",
      report:"ജന്മ ജാതകം",edit:"തിരുത്തുക",print:"പ്രിന്റ് / PDF",summary:"പഞ്ചാംഗം",charts:"ഗ്രഹനില",positions:"ഗ്രഹ സ്ഥിതികൾ",dasha:"വിംശോത്തരി ദശ",varga:"16 വർഗ ചാർട്ടുകൾ",rules:"ദോഷവും യോഗവും",rasi:"രാശി",star:"നക്ഷത്രം",lagna:"ലഗ്നം",pada:"പാദം",weekday:"ആഴ്ചയിലെ ദിവസം",tithi:"തിഥി",yoga:"യോഗം",karana:"കരണം",start:"തുടക്കം",end:"അവസാനം",sunrise:"സൂര്യോദയം",sunset:"സൂര്യാസ്തമയം",ayan:"അയനാംശം",planet:"ഗ്രഹം",longitude:"ആകെ ഡിഗ്രി",degree:"രാശിയിലെ ഡിഗ്രി",lord:"രാശി അധിപൻ",starLord:"നക്ഷത്ര അധിപൻ",major:"മഹാദശ",sub:"അന്തർദശ",minor:"പ്രത്യന്തർദശ",balance:"ജനനത്തിലെ ദശാ ബാക്കി",days:"ദിവസം",nav:"നവാംശം",house:"ഭാവം",yes:"ഉണ്ട്",no:"ഇല്ല",format:"രീതി",table:"വർഗ നിലകൾ",lagnam:"ലഗ്നം",moon:"ചന്ദ്രൻ",venus:"ശുക്രൻ",mas:"ചൊവ്വാദോഷം",method:"കണക്കാക്കുന്ന രീതി"
    }
  };
  const en={
    hero:"Your Vedic birth chart",copy:"Enter your birth details to calculate your Rasi, Nakshatra, planetary positions and Vimshottari Dasha.",
    form:"Birth details",sample:"Try a sample",name:"Full name",gender:"Gender (optional)",date:"Birth date",time:"Birth time (local)",place:"Birthplace",lat:"Latitude",lon:"Longitude",zone:"IANA timezone",language:"Report language",generate:"Generate Jadagam",coordinates:"Coordinates and timezone",help:"Select a listed city, or enter a place and set its coordinates below.",privacy:"Your birth details stay in this browser.",
    report:"Birth Jadagam",edit:"Edit birth details",print:"Print / Save PDF",summary:"Panchang",charts:"Birth charts",positions:"Planetary positions",dasha:"Vimshottari Dasha",varga:"16 divisional charts",rules:"Dosha and Yogas",rasi:"Rasi",star:"Nakshatra",lagna:"Ascendant",pada:"Pada",weekday:"Weekday",tithi:"Tithi",yoga:"Yoga",karana:"Karana",start:"Start",end:"End",sunrise:"Sunrise",sunset:"Sunset",ayan:"Ayanamsa",planet:"Body",longitude:"Longitude",degree:"Degree in sign",lord:"Sign lord",starLord:"Nakshatra lord",major:"Mahadasha",sub:"Antardasha / Bhukti",minor:"Pratyantardasha",balance:"Dasha balance at birth",days:"days",nav:"Navamsa",house:"House",yes:"Present",no:"Absent",format:"Chart layout",table:"Divisional positions",lagnam:"Ascendant",moon:"Moon",venus:"Venus",mas:"Kuja / Sevvai Dosha",method:"Calculation settings"
  };
  const local={
    ta:{signs:"மேஷம் ரிஷபம் மிதுனம் கடகம் சிம்மம் கன்னி துலாம் விருச்சிகம் தனுசு மகரம் கும்பம் மீனம்",stars:"அஸ்வினி|பரணி|கார்த்திகை|ரோகிணி|மிருகசீரிடம்|திருவாதிரை|புனர்பூசம்|பூசம்|ஆயில்யம்|மகம்|பூரம்|உத்திரம்|அஸ்தம்|சித்திரை|சுவாதி|விசாகம்|அனுஷம்|கேட்டை|மூலம்|பூராடம்|உத்திராடம்|திருவோணம்|அவிட்டம்|சதயம்|பூரட்டாதி|உத்திரட்டாதி|ரேவதி",planets:"லக்னம் சூரியன் சந்திரன் புதன் சுக்கிரன் செவ்வாய் குரு சனி ராகு கேது"},
    ml:{signs:"മേടം ഇടവം മിഥുനം കർക്കടകം ചിങ്ങം കന്നി തുലാം വൃശ്ചികം ധനു മകരം കുംഭം മീനം",stars:"അശ്വതി|ഭരണി|കാർത്തിക|രോഹിണി|മകയിരം|തിരുവാതിര|പുണർതം|പൂയം|ആയില്യം|മകം|പൂരം|ഉത്രം|അത്തം|ചിത്തിര|ചോതി|വിശാഖം|അനിഴം|തൃക്കേട്ട|മൂലം|പൂരാടം|ഉത്രാടം|തിരുവോണം|അവിട്ടം|ചതയം|പൂരുരുട്ടാതി|ഉത്രട്ടാതി|രേവതി",planets:"ലഗ്നം സൂര്യൻ ചന്ദ്രൻ ബുധൻ ശുക്രൻ ചൊവ്വ ഗുരു ശനി രാഹു കേതു"}
  };
  const bodies="Ascendant Sun Moon Mercury Venus Mars Jupiter Saturn Rahu Ketu".split(" ");
  const short="As Su Mo Me Ve Ma Ju Sa Ra Ke".split(" ");
  const chartLabels={
    en:{hero:"South Indian Jathagam",script:"ஜாதகக் கட்டம்",scriptLang:"ta",style:"South Indian layout",short},
    ta:{hero:"பிறப்பு ஜாதகம்",script:"ஜாதகக் கட்டம்",scriptLang:"ta",style:"தென்னிந்திய முறை",short:"ல சூரி சந் புத சுக் செவ் குரு சனி ராகு கேது".split(" ")},
    ml:{hero:"ജന്മ ജാതകം",script:"ഗ്രഹനില",scriptLang:"ml",style:"ദക്ഷിണേന്ത്യൻ ശൈലി",short:"ല സൂ ച ബു ശു ചൊ ഗു ശ രാ കേ".split(" ")}
  };
  const tithis="Pratipada Dvitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dvadashi Trayodashi Chaturdashi".split(" ");
  const yogas="Vishkambha Priti Ayushman Saubhagya Shobhana Atiganda Sukarma Dhriti Shula Ganda Vriddhi Dhruva Vyaghata Harshana Vajra Siddhi Vyatipata Variyana Parigha Shiva Siddha Sadhya Shubha Shukla Brahma Indra Vaidhriti".split(" ");
  const karanas="Bava Balava Kaulava Taitila Gara Vanija Vishti".split(" ");
  const yogaRules={
    Raja:"This check looks for a same-sign conjunction between two distinct lords of an angular house and a trinal house.",
    Gajakesari:"Jupiter is in a whole-sign angle from the Moon.",
    Kemadruma:"The second and twelfth signs from the Moon contain none of Mercury, Venus, Mars, Jupiter or Saturn. This check uses the basic rule before cancellations.",
    Veshi:"At least one of Mercury, Venus, Mars, Jupiter or Saturn is in the second sign from the Sun.",
    Vaasi:"At least one of those five planets is in the twelfth sign from the Sun.",
    Ubhayachari:"Those five planets occupy both sides of the Sun by sign.",
    Grahan:"The Sun or Moon shares a sign with a lunar node."
  };
  const dashaThemes = {
    en:["Detachment and introspection","Relationships and the arts","Leadership and visibility","Home and emotional life","Initiative and competition","Ambition and unconventional pursuits","Learning and guidance","Duty and persistence","Study, trade and communication"],
    ta:["பற்று விடுதல், சுயசிந்தனை","உறவுகள், கலை","தலைமை, அங்கீகாரம்","குடும்பம், உணர்வுகள்","முயற்சி, போட்டி","லட்சியம், புதிய முயற்சிகள்","கல்வி, வழிகாட்டுதல்","கடமை, விடாமுயற்சி","படிப்பு, வணிகம், தொடர்பு"],
    ml:["വൈരാഗ്യം, ആത്മചിന്ത","ബന്ധങ്ങൾ, കല","നേതൃത്വം, അംഗീകാരം","കുടുംബം, വികാരങ്ങൾ","മുൻകൈ, മത്സരം","അഭിലാഷം, വേറിട്ട ശ്രമങ്ങൾ","പഠനം, മാർഗനിർദേശം","കടമ, സ്ഥിരോത്സാഹം","പഠനം, വ്യാപാരം, ആശയവിനിമയം"]
  };
  const analysisText={
    en:{button:"Analyze my Jathagam",title:"Jathagam analysis",intro:"Traditional Vedic astrology reading based on this chart. The dates are interpretation windows, not a prediction of when an event will happen.",activity:"What are you planning?",marriage:"Marriage",study:"Study and exams",career:"Career and new work",travel:"Travel",from:"Search from",refresh:"Find dates and times",based:"Location and timezone",periods:"Dasha windows · next 10 years",dates:"Favourable dates · next 30 days",none:"No windows passed these filters. Try another start date.",noPeriod:"No strong Dasha windows met these rules in the next 10 years.",timing:"Date and local time",why:"Why it appears",lord:"House lord",d1:"D1 seventh lord",d9:"D9 seventh lord",occupant:"occupies a relevant house",navOccupant:"occupies D9’s seventh house",support:"traditional supporting planet",rules:"Date checks use Tara Bala, Chandra Bala, Tithi and daylight outside Rahu Kalam. Marriage also filters Nakshatras. The birth city is used for local times. A wedding Muhurta normally considers both partners and the ceremony location.",countries:"Country",all:"All countries",search:"Search for a city",noCity:"No matches. Enter coordinates and a timezone below.",day:"Day",month:"Month",year:"Year",hour:"Hour",minute:"Minute",period:"AM / PM",tithi:"Tithi",tara:"Tara Bala",chandra:"Moon house"},
    ta:{button:"ஜாதகப் பலன் பார்க்க",title:"ஜாதகப் பலன்",intro:"பிறப்புக் கட்டத்தை அடிப்படையாகக் கொண்ட பாரம்பரிய ஜோதிட வாசிப்பு. இவை சாத்தியமான காலப் பரிந்துரைகள். நிகழ்வு நடக்கும் தேதிக்கான உத்தரவாதம் இல்லை.",activity:"எதற்கான நேரம் வேண்டும்?",marriage:"திருமணம்",study:"படிப்பு மற்றும் தேர்வுகள்",career:"வேலை மற்றும் புதிய முயற்சி",travel:"பயணம்",from:"தேடல் தொடங்கும் தேதி",refresh:"தேதி மற்றும் நேரம் காண்க",based:"இடம் மற்றும் நேர மண்டலம்",periods:"அடுத்த 10 ஆண்டுகளுக்கான தசா காலங்கள்",dates:"அடுத்த 30 நாட்களில் ஏற்ற நேரங்கள்",none:"இந்த விதிகளுக்கு ஏற்ற நேரம் கிடைக்கவில்லை. வேறு தேதியிலிருந்து தேடவும்.",noPeriod:"இந்த விதிகளின்படி அடுத்த 10 ஆண்டுகளில் வலுவான தசா காலம் கிடைக்கவில்லை.",timing:"தேதி மற்றும் உள்ளூர் நேரம்",why:"காரணம்",lord:"பாவ அதிபதி",d1:"ராசிக் கட்டத்தின் ஏழாம் அதிபதி",d9:"நவாம்சத்தின் ஏழாம் அதிபதி",occupant:"தொடர்புடைய பாவத்தில் உள்ளது",navOccupant:"நவாம்சத்தின் ஏழாம் பாவத்தில் உள்ளது",support:"பாரம்பரிய ஆதரவுக் கிரகம்",rules:"தாரா பலம், சந்திர பலம், திதி மற்றும் ராகு காலம் பார்க்கப்படுகின்றன. திருமணத்துக்கு நட்சத்திரமும் பார்க்கப்படுகிறது. நேரங்கள் பிறந்த ஊருக்கு உரியவை. திருமண முகூர்த்தத்துக்கு இருவரின் ஜாதகமும் நிகழும் இடமும் வழக்கமாகப் பார்க்கப்படும்.",countries:"நாடு",all:"எல்லா நாடுகளும்",search:"ஊரைத் தேடுங்கள்",noCity:"ஊர் கிடைக்கவில்லை. ஆயத்தொலைவுகளையும் நேர மண்டலத்தையும் உள்ளிடவும்.",day:"நாள்",month:"மாதம்",year:"ஆண்டு",hour:"மணி",minute:"நிமிடம்",period:"முற்பகல் / பிற்பகல்",tithi:"திதி",tara:"தாரா பலம்",chandra:"சந்திர பாவம்"},
    ml:{button:"ജാതക വിശകലനം കാണുക",title:"ജാതക വിശകലനം",intro:"ജനന ചാർട്ടിനെ അടിസ്ഥാനമാക്കിയുള്ള പരമ്പരാഗത ജ്യോതിഷ വായന. ഈ സമയങ്ങൾ സൂചനകൾ മാത്രമാണ്. സംഭവം നടക്കുമെന്നതിന് ഉറപ്പില്ല.",activity:"ഏതിനാണ് സമയം വേണ്ടത്?",marriage:"വിവാഹം",study:"പഠനവും പരീക്ഷയും",career:"ജോലിയും പുതിയ സംരംഭവും",travel:"യാത്ര",from:"തിരയൽ ആരംഭിക്കുന്ന തീയതി",refresh:"തീയതിയും സമയവും കണ്ടെത്തുക",based:"സ്ഥലവും സമയ മേഖലയും",periods:"അടുത്ത 10 വർഷത്തെ ദശാ കാലങ്ങൾ",dates:"അടുത്ത 30 ദിവസത്തെ അനുകൂല സമയങ്ങൾ",none:"ഈ നിബന്ധനകൾക്ക് ചേരുന്ന സമയം ലഭിച്ചില്ല. മറ്റൊരു തീയതി പരീക്ഷിക്കുക.",noPeriod:"ഈ നിയമങ്ങൾ പ്രകാരം അടുത്ത 10 വർഷത്തിൽ ശക്തമായ ദശാ കാലം കണ്ടെത്തിയില്ല.",timing:"തീയതിയും പ്രാദേശിക സമയവും",why:"കാരണം",lord:"ഭാവ അധിപൻ",d1:"രാശിയിലെ ഏഴാം ഭാവാധിപൻ",d9:"നവാംശത്തിലെ ഏഴാം ഭാവാധിപൻ",occupant:"ബന്ധപ്പെട്ട ഭാവത്തിൽ",navOccupant:"നവാംശത്തിലെ ഏഴാം ഭാവത്തിൽ",support:"പരമ്പരാഗത പിന്തുണയുള്ള ഗ്രഹം",rules:"താരാബലം, ചന്ദ്രബലം, തിഥി, രാഹുകാലം എന്നിവ പരിശോധിക്കുന്നു. വിവാഹത്തിന് നക്ഷത്രവും പരിഗണിക്കുന്നു. സമയങ്ങൾ ജനനസ്ഥലത്തെ അടിസ്ഥാനമാക്കുന്നു. വിവാഹ മുഹൂർത്തത്തിന് ഇരുവരുടെയും ജാതകവും ചടങ്ങിന്റെ സ്ഥലവും സാധാരണ പരിഗണിക്കാറുണ്ട്.",countries:"രാജ്യം",all:"എല്ലാ രാജ്യങ്ങളും",search:"സ്ഥലം തിരയുക",noCity:"സ്ഥലം കണ്ടെത്തിയില്ല. താഴെ അക്ഷാംശവും രേഖാംശവും സമയ മേഖലയും നൽകുക.",day:"ദിവസം",month:"മാസം",year:"വർഷം",hour:"മണിക്കൂർ",minute:"മിനിറ്റ്",period:"AM / PM",tithi:"തിഥി",tara:"താരാബലം",chandra:"ചന്ദ്ര ഭാവം"}
  };
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const degree=x=>{
    const minutes=Math.floor(x*60+1e-8);
    return Math.floor(minutes/60)+"° "+String(minutes%60).padStart(2,"0")+"′";
  };
  const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(x=>'<th scope="col">'+escape(x)+'</th>').join("")+'</tr></thead><tbody>'+
    rows.map(row=>"<tr>"+row.map(x=>"<td>"+escape(x)+"</td>").join("")+"</tr>").join("")+'</tbody></table></div>';
  function section(id,title,content) {
    return '<section id="'+id+'" class="section card"><h2>'+escape(title)+'</h2>'+content+'</section>';
  }
  const lifeText={
    en:{marriage:"Strongest marriage window",marriageNote:"This is the highest-scoring window in the next ten years under this chart’s D1 and D9 rules. An actual wedding date depends on both people and their plans.",family:"Children and family",fifth:"Fifth-house sign",fifthLord:"Fifth lord",jupiter:"Jupiter’s house",occupants:"Planets in the fifth house",inHouse:"House",unknown:"A Jathagam can describe traditional family themes. It cannot reliably predict how many children you’ll have.",now:"How does this period look?",until:"Until",strong:"Supportive in this reading",neutral:"No strong indication for this activity",noCurrent:"No active Dasha period in the calculated timeline.",planned:"Planning by date",planNote:"Use the activity and date below for shorter Panchangam windows. The current Dasha reading covers the broader period."},
    ta:{marriage:"திருமணத்திற்கான வலுவான காலம்",marriageNote:"அடுத்த பத்து ஆண்டுகளில் ராசி, நவாம்ச விதிகளின்படி அதிக மதிப்பெண் பெற்ற காலம் இது. திருமண நாள் இருவரின் முடிவைப் பொறுத்தது.",family:"குழந்தைகள் மற்றும் குடும்பம்",fifth:"ஐந்தாம் பாவ ராசி",fifthLord:"ஐந்தாம் அதிபதி",jupiter:"குரு இருக்கும் பாவம்",occupants:"ஐந்தாம் பாவக் கிரகங்கள்",inHouse:"பாவம்",unknown:"ஜாதகத்தின் மூலம் குடும்பம் பற்றிய பாரம்பரியக் கருத்துகளைப் பார்க்கலாம். எத்தனை குழந்தைகள் பிறக்கும் என்பதை நம்பகமாகக் கூற முடியாது.",now:"தற்போதைய காலம் எப்படி உள்ளது?",until:"வரை",strong:"இந்த வாசிப்பின்படி சாதகமான காலம்",neutral:"இந்தச் செயலுக்கு வலுவான அறிகுறி இல்லை",noCurrent:"கணக்கிட்ட கால வரிசையில் தற்போதைய தசை இல்லை.",planned:"நாள் பார்த்துத் திட்டமிடுதல்",planNote:"குறுகிய பஞ்சாங்க நேரங்களுக்கு கீழே செயலும் தேதியும் தேர்ந்தெடுக்கவும். தற்போதைய தசாப் பலன் நீண்ட காலத்தைக் குறிக்கிறது."},
    ml:{marriage:"വിവാഹത്തിന് കൂടുതൽ അനുകൂലമായി കാണുന്ന കാലം",marriageNote:"രാശി, നവാംശ നിയമങ്ങൾ അനുസരിച്ച് അടുത്ത പത്ത് വർഷത്തിലെ ഏറ്റവും ഉയർന്ന വിലയിരുത്തലുള്ള കാലമാണിത്. വിവാഹ തീയതി ഇരുവരുടെയും തീരുമാനത്തെ ആശ്രയിച്ചിരിക്കുന്നു.",family:"കുട്ടികളും കുടുംബവും",fifth:"അഞ്ചാം ഭാവത്തിലെ രാശി",fifthLord:"അഞ്ചാം ഭാവാധിപൻ",jupiter:"ഗുരുവിന്റെ ഭാവം",occupants:"അഞ്ചാം ഭാവത്തിലെ ഗ്രഹങ്ങൾ",inHouse:"ഭാവം",unknown:"ജാതകത്തിൽ കുടുംബത്തെക്കുറിച്ചുള്ള പരമ്പരാഗത സൂചനകൾ വായിക്കാം. കുട്ടികളുടെ എണ്ണം വിശ്വസനീയമായി പ്രവചിക്കാൻ കഴിയില്ല.",now:"ഇപ്പോഴത്തെ കാലം എങ്ങനെ?",until:"വരെ",strong:"ഈ വായനയിൽ അനുകൂലം",neutral:"ഈ കാര്യത്തിന് ശക്തമായ സൂചനയില്ല",noCurrent:"കണക്കാക്കിയ സമയക്രമത്തിൽ ഇപ്പോഴത്തെ ദശ ലഭ്യമല്ല.",planned:"തീയതി നോക്കി ആസൂത്രണം",planNote:"ചെറിയ പഞ്ചാംഗ സമയങ്ങൾക്കായി താഴെ കാര്യവും തീയതിയും തിരഞ്ഞെടുക്കുക. ഇപ്പോഴത്തെ ദശ കൂടുതൽ നീണ്ട കാലത്തെയാണ് സൂചിപ്പിക്കുന്നത്."}
  };
  const doshaText={
    en:{tamil:"Tamil · Lagna",expanded:"Expanded · Lagna, Moon and Venus",reference:"Counted from",position:"Mars house",exceptions:"Applied exceptions",present:"Present after exceptions",absent:"No triggering placement",cancelled:"Placement found · cancelled",ownSign:"Mars is in its own sign",exalted:"Mars is exalted",jupiterConjunct:"Jupiter and Mars share a sign",jupiterAspect:"Jupiter aspects Mars (5th, 7th or 9th by sign)",houseSign:"House and sign exception",marsSign:"Mars sign",method:"The Tamil result uses houses 2, 4, 7, 8 and 12 from Lagna. The expanded check also counts house 1 and checks the Moon and Venus. Both use the listed sign, house-and-sign and Jupiter exceptions. Other traditions may apply additional rules."},
    ta:{tamil:"தமிழ் முறை · லக்னம்",expanded:"விரிவான முறை · லக்னம், சந்திரன், சுக்கிரன்",reference:"எண்ணும் தொடக்கம்",position:"செவ்வாய் இருக்கும் பாவம்",exceptions:"பொருந்தும் விதிவிலக்குகள்",present:"விதிவிலக்குகளுக்குப் பிறகும் தோஷம் உள்ளது",absent:"தோஷ இடத்தில் செவ்வாய் இல்லை",cancelled:"தோஷ இடம் உள்ளது · விதிவிலக்கால் நீங்குகிறது",ownSign:"செவ்வாய் ஆட்சி ராசியில் உள்ளது",exalted:"செவ்வாய் உச்சம் பெற்றுள்ளது",jupiterConjunct:"குருவும் செவ்வாயும் ஒரே ராசியில் உள்ளன",jupiterAspect:"குருவின் 5, 7 அல்லது 9ஆம் பார்வை செவ்வாய் மீது உள்ளது",houseSign:"பாவம் மற்றும் ராசி விதிவிலக்கு",marsSign:"செவ்வாய் ராசி",method:"தமிழ் முறையில் லக்னத்திலிருந்து 2, 4, 7, 8, 12ஆம் இடங்கள் பார்க்கப்படும். விரிவான முறையில் 1ஆம் இடமும் சேரும். சந்திரன், சுக்கிரனிலிருந்தும் கணக்கிடப்படும். இரண்டு முறைகளிலும் இங்கு பட்டியலிட்ட விதிவிலக்குகள் பொருந்தும்."},
    ml:{tamil:"തമിഴ് രീതി · ലഗ്നം",expanded:"വിപുലമായ രീതി · ലഗ്നം, ചന്ദ്രൻ, ശുക്രൻ",reference:"എണ്ണം തുടങ്ങുന്ന സ്ഥാനം",position:"ചൊവ്വയുടെ ഭാവം",exceptions:"ബാധകമായ ഒഴിവുകൾ",present:"ഒഴിവുകൾ പരിഗണിച്ചിട്ടും ദോഷമുണ്ട്",absent:"ദോഷസ്ഥാനത്ത് ചൊവ്വയില്ല",cancelled:"ദോഷസ്ഥാനം കണ്ടെത്തി · ഒഴിവ് ബാധകം",ownSign:"ചൊവ്വ സ്വക്ഷേത്രത്തിലാണ്",exalted:"ചൊവ്വ ഉച്ചരാശിയിലാണ്",jupiterConjunct:"ഗുരുവും ചൊവ്വയും ഒരേ രാശിയിലാണ്",jupiterAspect:"ഗുരുവിന്റെ 5, 7 അല്ലെങ്കിൽ 9-ാം ദൃഷ്ടി ചൊവ്വയ്ക്കുണ്ട്",houseSign:"ഭാവവും രാശിയും അടിസ്ഥാനമാക്കിയ ഒഴിവ്",marsSign:"ചൊവ്വയുടെ രാശി",method:"തമിഴ് രീതിയിൽ ലഗ്നത്തിൽ നിന്ന് 2, 4, 7, 8, 12 ഭാവങ്ങൾ നോക്കുന്നു. വിപുലമായ രീതിയിൽ ഒന്നാം ഭാവവും ചന്ദ്രൻ, ശുക്രൻ എന്നിവയിൽ നിന്നുള്ള എണ്ണലും ഉൾപ്പെടുന്നു. രണ്ട് രീതികളിലും ഇവിടെ നൽകിയ ഒഴിവുകൾ ബാധകമാണ്."}
  };
  function applyLanguage(lang) {
    const w=words[lang]??en;
    const a=analysisText[lang];
    document.documentElement.lang=lang;
    document.querySelectorAll("[data-label]").forEach(e=>{e.textContent=w[e.dataset.label];});
    const ids={"hero-title":"hero","hero-copy":"copy","form-title":"form","coordinate-title":"coordinates","place-help":"help","generate":"generate","example":"sample","privacy":"privacy"};
    Object.entries(ids).forEach(([id,key])=>{byId(id).textContent=w[key];});
    const chartText=chartLabels[lang];
    byId("hero-title").textContent=chartText.hero;
    const script=byId("intro-script");
    script.textContent=chartText.script;
    script.lang=chartText.scriptLang;
    script.hidden=lang!=="en";
    byId("country-label").textContent=a.countries;
    field("country").options[0].text=a.all;
    placeInput.placeholder=a.search;
    for(const key of ["day","month","year","hour","minute","period"]) {
      field(key).setAttribute("aria-label",a[key]);
      field(key).options[0].text=a[key];
    }
    const months=new Intl.DateTimeFormat(lang,{month:"short",timeZone:"UTC"});
    for(let month=1;month<=12;month++) field("month").options[month].text=months.format(Date.UTC(2000,month-1,1));
    return w;
  }
  function fillOptions(key,values,label=String) {
    field(key).replaceChildren(new Option("", ""),...values.map(v=>new Option(label(v),String(v))));
  }
  function limitDays() {
    const selected=field("day").value;
    const year=Number(field("year").value)||2000, month=Number(field("month").value);
    fillOptions("day",range(1,month?new Date(Date.UTC(year,month,0)).getUTCDate():31),pad);
    field("day").options[0].text=analysisText[field("language").value].day;
    if ([...field("day").options].some(o=>o.value===selected)) field("day").value=selected;
  }
  fillOptions("country",countries);
  fillOptions("month",range(1,12));
  fillOptions("year",range(1901,2100).reverse());
  fillOptions("day",range(1,31),pad);
  fillOptions("hour",range(1,12),pad);
  fillOptions("minute",range(0,59),pad);
  fillOptions("period",["AM","PM"]);
  field("year").addEventListener("change",limitDays);
  field("month").addEventListener("change",limitDays);
  field("language").addEventListener("change",()=>applyLanguage(field("language").value));
  applyLanguage(field("language").value);

  function clearMatch() {
    selectedCity=null;
    for(const key of ["lat","lon","zone"]) field(key).value="";
    placeStatus.hidden=true;
  }
  function closeCities() {
    cityMenu.hidden=true;
    placeInput.setAttribute("aria-expanded","false");
    placeInput.removeAttribute("aria-activedescendant");
    activeCity=-1;
  }
  function selectCity(city) {
    selectedCity=city;
    const [label,lat,lon,zone]=city;
    placeInput.value=label;
    field("lat").value=lat;
    field("lon").value=lon;
    field("zone").value=zone;
    placeStatus.textContent=label+" · "+zone;
    placeStatus.hidden=false;
    coords.open=false;
    closeCities();
  }
  function showCities() {
    visibleCities=suggestPlaces(placeInput.value,field("country").value);
    activeCity=-1;
    placeInput.removeAttribute("aria-activedescendant");
    cityMenu.replaceChildren(...visibleCities.map((city,index)=>{
      const el=document.createElement("button");
      el.type="button"; el.textContent=city[0]; el.id="city-choice-"+index; el.tabIndex=-1;
      el.setAttribute("role","option"); el.setAttribute("aria-selected","false");
      el.addEventListener("pointerdown",event=>event.preventDefault());
      el.addEventListener("click",()=>selectCity(city));
      return el;
    }));
    if(!visibleCities.length) {
      const note=document.createElement("p");
      note.textContent=analysisText[field("language").value].noCity;
      cityMenu.append(note);
    }
    cityMenu.hidden=false;
    placeInput.setAttribute("aria-expanded","true");
  }
  placeInput.addEventListener("focus",showCities);
  placeInput.addEventListener("blur",closeCities);
  placeInput.addEventListener("input",()=>{
    clearMatch();
    showCities();
  });
  field("country").addEventListener("change",()=>{
    if(selectedCity&&field("country").value&&selectedCity[4]!==field("country").value) {
      placeInput.value="";
      clearMatch();
    }
    placeInput.focus();
  });
  placeInput.addEventListener("keydown",event=>{
    if(event.key==="Escape") {closeCities();return;}
    if(event.key==="Enter"&&!cityMenu.hidden&&activeCity>=0) {
      event.preventDefault();
      selectCity(visibleCities[activeCity]);
      return;
    }
    if(event.key!=="ArrowDown"&&event.key!=="ArrowUp") return;
    event.preventDefault();
    if(cityMenu.hidden) showCities();
    if(!visibleCities.length) return;
    activeCity=event.key==="ArrowDown"?Math.min(activeCity+1,visibleCities.length-1):Math.max(activeCity-1,0);
    [...cityMenu.children].forEach((item,i)=>item.setAttribute("aria-selected",String(i===activeCity)));
    const item=cityMenu.children[activeCity];
    placeInput.setAttribute("aria-activedescendant",item.id);
    item.scrollIntoView?.({block:"nearest"});
  });
  byId("example").addEventListener("click",()=>{
    field("person").value="Sample Person";
    field("gender").value="Male";
    field("year").value="2000";
    field("month").value="1";
    limitDays();
    field("day").value="15";
    field("hour").value="8";
    field("minute").value="30";
    field("period").value="AM";
    field("country").value="India";
    selectCity(shippedCities[0]);
    form.requestSubmit();
  });

  function render(input, result) {
    const {lang,zone,birth,place,person,gender,lat,lon,date,time}=input;
    const w=applyLanguage(lang), tr=local[lang], a=analysisText[lang], engine=JadagamAnalysis, life=lifeText[lang];
    const ds=doshaText[lang];
    const chartText=chartLabels[lang];
    const signs=tr?tr.signs.split(" "):C.signs, stars=tr?tr.stars.split("|"):C.stars;
    const planet=name=>tr?tr.planets.split(" ")[bodies.indexOf(name)]:name;
    const fmt=(options,value)=>new Intl.DateTimeFormat(lang==="en"?"en-GB":lang+"-IN",{timeZone:zone,...options}).format(value);
    const full=value=>fmt({dateStyle:"medium",timeStyle:"short"},value);
    const day=value=>fmt({dateStyle:"medium"},value);
    const st=value=>value ? fmt({timeStyle:"short"},value):"—";
    const sign=v=>Math.floor(v/30);
    const entries=Object.entries(result.bodies), asc=sign(result.bodies.Ascendant);
    const linkSections=[["charts",w.charts],["panchang",w.summary],["positions",w.positions],["dasha",w.dasha],["varga",w.varga],["rules",w.rules]];
    const actions='<div class="actions"><button type="button" id="analyze" class="analysis-launch" aria-controls="analysis-panel" aria-expanded="false">'+escape(a.button)+'</button><button type="button" id="edit">'+escape(w.edit)+'</button><button type="button" id="print">'+escape(w.print)+'</button><button type="button" data-porutham-role="bride">Use as bride</button><button type="button" data-porutham-role="groom">Use as groom</button></div>';
    const title='<header class="report-head"><div class="report-emblem" aria-hidden="true">✦</div>'+
      (lang==="en"?'<p class="report-script" lang="ta">ஜாதகக் கட்டம்</p>':'')+
      '<p class="report-kicker">'+escape(w.report+" · "+chartText.style)+'</p><h1 id="report-title" tabindex="-1">'+escape(person)+'</h1><div class="flourish" aria-hidden="true"><span>◆</span></div></header>';
    const facts=[[w.date,day(birth)],[w.time,st(birth)+" · "+zone],[w.place,place],[w.ayan,"Lahiri"]];
    if(gender) facts.push([w.gender.replace(/\s*\(.*\)$/,""),gender]);
    const nameplate='<dl class="birth-ledger">'+facts.map(([label,value])=>'<div><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>').join("")+'</dl>';
    const tiles='<dl class="tiles">'+[[w.rasi,signs[sign(result.bodies.Moon)]],[w.star,stars[result.star]+" · "+w.pada+" "+result.pada],[w.lagna,signs[asc]]].map(([label,value])=>'<div class="tile"><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>').join("")+'</dl>';
    const nav='<nav class="report-nav" aria-label="Report sections">'+linkSections.map(([id,label])=>'<a href="#'+id+'">'+escape(label)+'</a>').join("")+'</nav>';
    const t=result.tithi,k=result.karana;
    const tithi=t===14?"Purnima":t===29?"Amavasya":tithis[t%15];
    const karana=k===0?"Kimstughna":k>=57?["Shakuni","Chatushpada","Naga"][k-57]:karanas[(k-1)%7];
    const summary=section("panchang",w.summary,table([w.summary,date],[
      [w.weekday,fmt({weekday:"long"},birth)],[w.star,stars[result.star]+" · "+w.pada+" "+result.pada],
      [w.start,full(result.starStart)],[w.end,full(result.starEnd)],
      [w.tithi,tithi+" · "+(t<15?"Shukla Paksha":"Krishna Paksha")],[w.yoga,yogas[result.panchangYoga]],[w.karana,karana],
      [w.sunrise,st(result.sunrise)],[w.sunset,st(result.sunset)],[w.ayan,"Lahiri ≈ "+degree(result.offset)],
      [w.zone,zone],[w.coordinates,lat.toFixed(4)+", "+lon.toFixed(4)]
    ]));

    const matrix=[[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[3,1],[2,1],[1,1]];
    function chart(d,label) {
      const placements=entries.map(([body,value])=>[body,C.division(d,value)]);
      const rising=placements[0][1];
      const cells=matrix.map(([r,c],i)=>{
        const items=placements.filter(([,s])=>s===i).map(([p])=>'<abbr class="graha'+(p==="Ascendant"?' ascendant':'')+'" title="'+escape(planet(p))+'">'+escape(chartText.short[bodies.indexOf(p)])+'</abbr>').join("");
        return '<div class="chart-cell'+(i===rising?' lagna':'')+'" style="grid-area:'+r+'/'+c+'"><small>'+escape(signs[i])+'</small><div class="grahas">'+items+'</div></div>';
      }).join("");
      return '<div class="chart" role="group" aria-label="'+escape(label)+'">'+cells+'<div class="chart-center"><span class="chart-ornament" aria-hidden="true">✧</span><strong>'+escape(label)+'</strong><small>D'+d+'</small></div></div>';
    }
    const legend='<p class="chart-key">'+bodies.map((p,i)=>'<span><b>'+escape(chartText.short[i])+'</b> '+escape(planet(p))+'</span>').join("")+'</p>';
    const charts=section("charts",w.charts,'<div class="pair">'+chart(1,w.rasi)+chart(9,w.nav)+'</div>'+legend);
    const positions=section("positions",w.positions,table([w.planet,w.longitude,w.degree,w.rasi,w.house,w.lord,w.star,w.starLord],entries.map(([p,value])=>{
      const r=sign(value), n=Math.floor(value/C.ARC);
      return [planet(p),degree(value),degree(value%30),signs[r],C.house(r,asc),planet(C.lords[r]),stars[n],planet(C.order[n%9])];
    })));
    const rows=(periods)=>periods.map(({lord,start,end})=>[planet(C.order[lord]),day(start),day(end)]);
    function description({lord,start,end},label) {
      return '<summary>'+escape(label+" · "+planet(C.order[lord])+" · "+day(start)+" – "+day(end))+'</summary>';
    }
    const majors=result.major.map(period=>{
      const subs=C.periods(period.start,period.lord,period.end-period.start);
      const list=subs.map(sub=>'<details class="dash-period">'+description(sub,w.sub)+table([w.minor,w.start,w.end],rows(C.periods(sub.start,sub.lord,sub.end-sub.start)))+'</details>').join("");
      return '<details class="dash-period">'+description(period,w.major)+'<p class="muted">'+escape(dashaThemes[lang][period.lord])+'</p>'+table([w.sub,w.start,w.end],rows(subs))+list+'</details>';
    }).join("");
    const dasha=section("dasha",w.dasha,'<p>'+escape(w.balance+" · "+Math.round(result.remaining/C.DAY).toLocaleString(lang)+" "+w.days)+'</p>'+table([w.major,w.start,w.end],rows(result.major))+majors);
    function divisionRows(view){
      const selectedView=["sign","house","lord"].includes(view)?view:"sign";
      return C.vargas.map(([d,name])=>{
        const rising=C.division(d,result.bodies.Ascendant);
        return ["D"+d+" "+name,...entries.map(([,value])=>{
          const r=C.division(d,value);
          return selectedView==="house"?C.house(r,rising):selectedView==="lord"?planet(C.lords[r]):signs[r];
        })];
      });
    }
    const varga=section("varga",w.varga,'<details><summary>'+escape(w.charts)+'</summary><div class="chart-list">'+C.vargas.map(([d,n])=>chart(d,d===1?w.rasi:d===9?w.nav:n)).join("")+'</div>'+legend+'</details><label for="division-view">'+escape(w.table)+'</label><select id="division-view"><option value="sign">'+escape(w.rasi)+'</option><option value="house">'+escape(w.house)+'</option><option value="lord">'+escape(w.lord)+'</option></select><div id="division-table">'+table([w.table,...bodies.map(planet)],divisionRows("sign"))+'</div>');
    const sevvai=result.sevvai;
    const dosha='<h3>'+escape(w.mas)+'</h3><p><strong>'+escape(ds.tamil+" · "+ds[sevvai.tamil])+'</strong></p>'+
      '<p>'+escape(ds.expanded+" · "+ds[sevvai.expanded])+'</p><p class="muted">'+escape(ds.marsSign+" · "+signs[sevvai.mars])+'</p>'+
      table([ds.reference,ds.position,ds.tamil,ds.expanded,ds.exceptions],sevvai.rows.map(row=>[
        planet(row.reference),row.position,row.tamil===null?"—":ds[row.tamil],ds[row.expanded],row.exceptions.map(key=>ds[key]).join(" · ")||"—"
      ]))+'<p class="muted">'+escape(ds.method)+'</p>';
    const rule=section("rules",w.rules,dosha+'<ul class="rule-list">'+Object.entries(result.yogaFlags).map(([name,value])=>'<li><strong>'+escape(name+" · "+(value?w.yes:w.no))+'</strong><small lang="en">'+escape(yogaRules[name])+'</small></li>').join("")+'</ul><details><summary>'+escape(w.method)+'</summary><p class="muted" lang="en">Astronomy Engine supplies planetary positions. This report uses an approximate Lahiri offset, mean lunar nodes, whole-sign houses, Parashari divisions, and 365.25-day dasha years.</p><p><a href="https://lagnal.com/tamil/blog/sevvai-dosham">Tamil method</a> · <a href="https://www.drikpanchang.com/jyotisha/mangal-dosha/mangal-dosha-calculator.html?lang=en">Expanded house list</a> · <a href="https://raniastro.com/blog/doshas/chevvai-dosham">House and sign exceptions</a></p></details>');
    report.innerHTML=actions+'<article class="report-sheet">'+title+nameplate+tiles+nav+'<div id="analysis-panel" hidden></div>'+charts+summary+positions+dasha+varga+rule+'</article>';
    report.querySelectorAll("[data-porutham-role]").forEach(button=>button.addEventListener("click",()=>{
      document.dispatchEvent(new CustomEvent("jadagam:use-for-porutham",{detail:{role:button.dataset.poruthamRole,person,place,date,time,zone,gender}}));
    }));
    report.hidden=false;
    document.body.classList.add("has-report");
    document.dispatchEvent(new Event("jadagam:report"));
    byId("report-title").focus();
    window.scrollTo(0,0);
    byId("edit").addEventListener("click",()=>{
      report.hidden=true;
      document.body.classList.remove("has-report");
      document.dispatchEvent(new Event("jadagam:edit"));
      field("person").focus();
      window.scrollTo(0,0);
    });
    byId("print").addEventListener("click",()=>{
      const allCharts=byId("varga").querySelector("details");
      const wasOpen=allCharts.open;
      allCharts.open=true;
      try {window.print();}
      finally {allCharts.open=wasOpen;}
    });
    byId("division-view").addEventListener("change",e=>{
      byId("division-table").innerHTML=table([w.table,...bodies.map(planet)],divisionRows(e.target.value));
    });
    byId("analyze").addEventListener("click",()=>{
      const panel=byId("analysis-panel");
      panel.hidden=false;
      byId("analyze").setAttribute("aria-expanded","true");
      if(!panel.hasChildNodes()) {
        panel.innerHTML='<section class="section card analysis-result"><h2 id="analysis-title" tabindex="-1">'+escape(a.title)+'</h2><p class="muted">'+escape(a.intro)+'</p>'+
          '<div id="life-overview" class="life-overview"></div><h3>'+escape(life.planned)+'</h3><p class="muted">'+escape(life.planNote)+'</p>'+
          '<p class="location-confirm">'+escape(a.based+" · "+place+" · "+zone)+'</p>'+
          '<form class="fields" id="analysis-form"><label>'+escape(a.activity)+'<select id="activity">'+
          Object.keys(engine.activities).map(key=>'<option value="'+key+'">'+escape(a[key])+'</option>').join("")+
          '</select></label><label>'+escape(a.from)+'<input type="date" id="timing-date" required></label>'+
          '<div class="wide"><button type="submit">'+escape(a.refresh)+'</button></div></form><div id="reading" aria-live="polite"></div><div id="timing" aria-live="polite"></div><details><summary>'+escape(w.method)+'</summary><p class="muted">'+escape(a.rules)+'</p></details></section>';
        const today=engine.localDay(Date.now(),zone);
        byId("timing-date").value=today;
        const search=()=>{
          const activity=byId("activity").value, startDate=byId("timing-date").value;
          const clock=Date.now(), horizon=new Date(clock);
          horizon.setUTCFullYear(horizon.getUTCFullYear()+10);
          const adult=new Date(birth);
          adult.setUTCFullYear(adult.getUTCFullYear()+18);
          const from=activity==="marriage"?Math.max(clock,+adult):Math.max(clock,+birth);
          const reading=engine.periodWindows(result,activity,from,+horizon);
          const describe=(planetName,signals)=>signals.length?planet(planetName)+" · "+signals.map(([tag])=>a[tag]).join(", "):"";
          const marriagePeriod=activity==="marriage"?reading:engine.periodWindows(result,"marriage",Math.max(clock,+adult),+horizon);
          const best=marriagePeriod.strongest, current=engine.currentPeriod(result,activity,clock);
          const reasons=p=>[describe(p.planet,p.majorSignals),describe(p.subPlanet,p.subSignals)].filter(Boolean).join(" · ");
          const links={
            en:["Neither chart shows the Jupiter link checked here.","One chart shows Jupiter connected to the fifth house or its lord, a traditionally supportive family indicator.","Both charts show Jupiter connected to the fifth house or its lord, a repeated traditionally supportive family indicator."],
            ta:["இங்கு பார்க்கப்பட்ட குரு தொடர்பு இரு கட்டங்களிலும் இல்லை.","ஒரு கட்டத்தில் குரு ஐந்தாம் பாவம் அல்லது அதன் அதிபதியுடன் தொடர்பு கொண்டுள்ளது. இது பாரம்பரியமாக சாதகமான குடும்பச் சுட்டி.","இரு கட்டங்களிலும் குரு ஐந்தாம் பாவம் அல்லது அதன் அதிபதியுடன் தொடர்பு கொண்டுள்ளது. இது மீண்டும் தோன்றும் சாதகமான குடும்பச் சுட்டி."],
            ml:["ഇവിടെ പരിശോധിച്ച ഗുരു ബന്ധം രണ്ട് ചാർട്ടിലും കാണുന്നില്ല.","ഒരു ചാർട്ടിൽ ഗുരുവിന് അഞ്ചാം ഭാവമോ അതിന്റെ അധിപനുമായോ ബന്ധമുണ്ട്. ഇത് പരമ്പരാഗതമായി കുടുംബത്തിന് അനുകൂല സൂചനയാണ്.","രണ്ട് ചാർട്ടിലും ഗുരുവിന് അഞ്ചാം ഭാവമോ അതിന്റെ അധിപനുമായോ ബന്ധമുണ്ട്. ഇത് ആവർത്തിക്കുന്ന അനുകൂല കുടുംബസൂചനയാണ്."]
          };
          const family=engine.familyIndicators(result);
          const path=engine.relationshipThemes(result);
          const familyPeriods=engine.familyWindows(result,Math.max(clock,+adult),+horizon);
          const pathIndex=Number(path.romanceD1||path.romanceD9)+Number(path.familyD1)*2;
          const pathSummary={
            en:["No clear route under these rules","Romance indicators stand out","Family-involvement indicators stand out","Both romance and family-involvement indicators appear"],
            ta:["இந்த விதிகளில் தெளிவான அறிகுறி இல்லை","காதல் தொடர்பு அதிகம் தெரிகிறது","குடும்பப் பங்களிப்பு அதிகம் தெரிகிறது","காதல் மற்றும் குடும்பப் பங்களிப்பு இரண்டும் தெரிகின்றன"],
            ml:["ഈ നിയമങ്ങളിൽ വ്യക്തമായ സൂചനയില്ല","പ്രണയ സൂചനകൾ എടുത്തുനിൽക്കുന്നു","കുടുംബ പങ്കാളിത്തത്തിന്റെ സൂചനകൾ എടുത്തുനിൽക്കുന്നു","പ്രണയത്തിന്റെയും കുടുംബ പങ്കാളിത്തത്തിന്റെയും സൂചനകളുണ്ട്"]
          }[lang][pathIndex];
          const extras={
            en:{path:"Love or arranged marriage",romance:"Romance link",related:"Family involvement",name:"Symbolic spouse-name sound",nameNote:"This illustrative sound uses the seventh lord’s Nakshatra and pada. Nakshatra syllables are a naming tradition. A chart cannot establish a future spouse’s actual name or initial.",familyTime:"Family-related Dasha windows",familyNote:"These periods involve the D1 or D7 fifth lord. They describe themes of family life and do not forecast conception or a birth date.",birthNote:"A chart cannot establish how a couple will meet or choose to marry.",yes:"Link found",no:"No link under this rule"},
            ta:{path:"காதல் அல்லது ஏற்பாட்டுத் திருமணம்",romance:"காதல் தொடர்பு",related:"குடும்பத் தொடர்பு",name:"துணையின் பெயருக்கான குறியீட்டு ஒலி",nameNote:"ஏழாம் அதிபதியின் நட்சத்திரம் மற்றும் பாதம் அடிப்படையில் இந்த ஒலி காட்டப்படுகிறது. உண்மையான பெயரையோ முதல் எழுத்தையோ ஜாதகத்தால் உறுதிப்படுத்த முடியாது.",familyTime:"குடும்பம் சார்ந்த தசா காலங்கள்",familyNote:"இந்த காலங்கள் ராசி அல்லது சப்தாம்சத்தின் ஐந்தாம் அதிபதியுடன் தொடர்புடையவை. கர்ப்பம் அல்லது பிறப்புத் தேதியை இவை கணிப்பதில்லை.",birthNote:"திருமணம் எவ்வாறு அமையும் என்பதை ஜாதகத்தால் உறுதிப்படுத்த முடியாது.",yes:"தொடர்பு உள்ளது",no:"இந்த விதியில் தொடர்பு இல்லை"},
            ml:{path:"പ്രണയവിവാഹമോ കുടുംബം ആലോചിച്ചുള്ള വിവാഹമോ",romance:"പ്രണയ സൂചന",related:"കുടുംബ പങ്കാളിത്തം",name:"പങ്കാളിയുടെ പേരിനുള്ള പ്രതീകാത്മക ശബ്ദം",nameNote:"ഏഴാം ഭാവാധിപന്റെ നക്ഷത്രവും പാദവും ഉപയോഗിച്ചുള്ള ഒരു ഉദാഹരണമാണ് ഇത്. പങ്കാളിയുടെ യഥാർത്ഥ പേരോ ആദ്യ അക്ഷരമോ ജാതകം നിർണ്ണയിക്കില്ല.",familyTime:"കുടുംബവുമായി ബന്ധപ്പെട്ട ദശാകാലങ്ങൾ",familyNote:"രാശിയിലോ സപ്താംശത്തിലോ അഞ്ചാം ഭാവാധിപനുമായി ബന്ധപ്പെട്ട കാലങ്ങളാണിവ. ഗർഭധാരണ തീയതിയോ ജനന തീയതിയോ ഇവ പ്രവചിക്കുന്നില്ല.",birthNote:"വിവാഹം എങ്ങനെയാകും എന്ന് ജാതകത്തിൽ നിന്ന് ഉറപ്പിക്കാൻ കഴിയില്ല.",yes:"ബന്ധം കണ്ടെത്തി",no:"ഈ രീതിയിൽ ബന്ധം കണ്ടെത്തിയില്ല"}
          }[lang];
          const familyRows=family.map(p=>[
            p.division===1?"D1 · Rasi":"D7 · Saptamsa",signs[p.fifth],planet(p.lord)+" · "+life.inHouse+" "+p.lordHouse,
            p.jupiterHouse,p.occupants.map(planet).join(", ")||"—"
          ]);
          byId("life-overview").innerHTML=
            '<article class="life-card"><h3>'+escape(life.marriage)+'</h3><strong>'+escape(best?day(best.start)+" – "+day(best.end):a.noPeriod)+'</strong>'+
            (best?'<p>'+escape(planet(best.planet)+" / "+planet(best.subPlanet))+'</p><p class="muted">'+escape(reasons(best))+'</p>':'')+
            '<p><a href="#rules">'+escape(w.mas+" · "+ds.tamil+" · "+ds[sevvai.tamil])+'</a></p>'+
            '<p class="muted">'+escape(life.marriageNote)+'</p></article>'+
            '<article class="life-card"><h3>'+escape(life.now)+'</h3><strong>'+escape(current?a[activity]+" · "+(current.strong?life.strong:life.neutral):life.noCurrent)+'</strong>'+
            (current?'<p>'+escape(planet(current.planet)+" / "+planet(current.subPlanet)+" · "+life.until+" "+day(current.end))+'</p><p class="muted">'+escape(reasons(current))+'</p>':'')+'</article>'+
            '<article class="life-card"><h3>'+escape(extras.path)+'</h3><strong>'+escape(pathSummary)+'</strong><p>'+escape(extras.romance+" · D1: "+extras[path.romanceD1?"yes":"no"]+" · D9: "+extras[path.romanceD9?"yes":"no"])+'</p>'+
            '<p>'+escape(extras.related+" · D1: "+extras[path.familyD1?"yes":"no"])+'</p><p class="muted">'+escape(extras.birthNote)+'</p></article>'+
            '<article class="life-card"><h3>'+escape(extras.name)+'</h3><strong>'+escape(path.sound)+'</strong><p>'+escape(planet(path.lord)+" · "+stars[path.star]+" · "+w.pada+" "+path.pada)+'</p>'+
            '<p class="muted">'+escape(extras.nameNote)+'</p></article>'+
            '<article class="life-card life-family"><h3>'+escape(life.family)+'</h3><p>'+escape(links[lang][family.filter(p=>p.jupiterLink).length])+'</p><p class="muted">'+escape(life.unknown)+'</p>'+
            table([w.charts,life.fifth,life.fifthLord,life.jupiter,life.occupants],familyRows)+
            '<h3>'+escape(extras.familyTime)+'</h3><p class="muted">'+escape(extras.familyNote)+'</p>'+
            (familyPeriods.length?table([a.timing,w.major+" / "+w.sub],familyPeriods.map(p=>[day(p.start)+" – "+day(p.end),planet(p.planet)+" / "+planet(p.subPlanet)])):'<p>'+escape(a.noPeriod)+'</p>')+'</article>';
          const periodRows=reading.windows.map(p=>[
            day(p.start)+" – "+day(p.end),planet(p.planet)+" / "+planet(p.subPlanet),
            [describe(p.planet,p.majorSignals),describe(p.subPlanet,p.subSignals)].filter(Boolean).join(" · ")
          ]);
          const marriage=activity==="marriage"?'<p class="muted">'+escape(a.d1+" · "+planet(reading.seventhLord)+"   /   "+a.d9+" · "+planet(reading.navLord))+'</p>':"";
          byId("reading").innerHTML="<h3>"+escape(a.periods)+"</h3>"+marriage+(periodRows.length?table([a.timing,w.major+" / "+w.sub,a.why],periodRows):'<p class="muted">'+escape(a.noPeriod)+'</p>');
          try {
            const windows=engine.auspiciousWindows(result,activity,{lat,lon,zone},startDate,30,clock);
            const timingRows=windows.map(p=>{
              const n=p.tithi%15;
              const name=n===14?(p.tithi<15?"Purnima":"Amavasya"):tithis[n];
              return [day(p.start)+" · "+st(p.start)+" – "+st(p.end),stars[p.star],
                a.tithi+" "+name+" ("+(p.tithi<15?"Shukla":"Krishna")+") · "+a.tara+" "+p.tara+" · "+a.chandra+" "+p.moonHouse];
            });
            byId("timing").innerHTML="<h3>"+escape(a.dates)+"</h3>"+(timingRows.length?table([a.timing,w.star,a.why],timingRows):'<p class="muted">'+escape(a.none)+'</p>');
          } catch (error) {byId("timing").textContent=error.message;}
        };
        byId("analysis-form").addEventListener("submit",event=>{
          event.preventDefault();search();
        });
        byId("activity").addEventListener("change",search);
        search();
      }
      byId("analysis-title").focus();
      panel.scrollIntoView?.({block:"start"});
    });
  }

  form.addEventListener("submit",event=>{
    event.preventDefault();
    const error=byId("error");
    error.hidden=true;
    try {
      const person=field("person").value.trim();
      let place=field("place").value.trim();
      if (!person||!place) throw new Error("Enter a name and birthplace.");
      if(!selectedCity&&!field("lat").value&&!field("lon").value) {
        const city=resolvePlace(place,field("country").value);
        if(city) {
          selectCity(city);
          place=city[0];
        }
      }
      const lat=field("lat").valueAsNumber, lon=field("lon").valueAsNumber, zone=field("zone").value.trim();
      if(!Number.isFinite(lat)||!Number.isFinite(lon)||!zone) {
        coords.open=true;
        throw new Error("Select a city from the list, or enter its latitude, longitude and timezone.");
      }
      const date=field("year").value+"-"+pad(field("month").value)+"-"+pad(field("day").value);
      const time=pad(Number(field("hour").value)%12+(field("period").value==="PM"?12:0))+":"+pad(field("minute").value);
      const birth=C.utcBirth(date,time,zone);
      if(+birth>Date.now()) throw new Error("Enter a birth date and time in the past.");
      let dayStart;
      try {dayStart=C.utcBirth(date,"00:00",zone);}
      catch {dayStart=C.utcBirth(date,"12:00",zone);dayStart=new Date(+dayStart-12*3600000);}
      const result=C.calculate(birth,lat,lon,dayStart);
      render({person,place,date,time,birth,zone,lat,lon,gender:field("gender").value,lang:field("language").value},result);
    } catch (e) {
      error.textContent=e.message;
      error.hidden=false;
    }
  });
})();
