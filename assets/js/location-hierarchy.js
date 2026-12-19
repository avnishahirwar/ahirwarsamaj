/* Dropdown-first global location and profile-choice controls for Ahirwar Samaj.
 * Country/state/district source: geoBoundaries Open API. Coverage and names vary by country.
 * Manual fallback remains available for missing or locally preferred values.
 */
(() => {
  "use strict";
  const API = "https://www.geoboundaries.org/api/current/gbOpen";
  const cache = new Map(), MANUAL = "__manual__";
  const clean = value => String(value || "").trim();
  const key = value => clean(value).toLocaleLowerCase().replace(/[.\\s]+/g," ");
  const unique = items => [...new Set(items.map(clean).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const hi = () => document.documentElement.lang === "hi";
  const t = (en,hn) => hi() ? hn : en;

  async function json(url) {
    if (!cache.has(url)) cache.set(url,fetch(url,{headers:{Accept:"application/json"},cache:"force-cache"})
      .then(r=>{if(!r.ok)throw new Error("Location data unavailable");return r.json();})
      .catch(e=>{cache.delete(url);throw e;}));
    return cache.get(url);
  }
  const entries = data => Array.isArray(data) ? data : data ? [data] : [];
  const props = data => Array.isArray(data && data.features) ? data.features.map(f=>f && f.properties ? f.properties : {}) : [];

  function addOptions(select,values) {
    if(!select)return;
    const placeholder=document.createElement("option");
    placeholder.value=""; placeholder.textContent=select.dataset.placeholder || t("Choose an option","विकल्प चुनें");
    const options=unique(values).map(value=>{const o=document.createElement("option");o.value=value;o.textContent=value;return o;});
    const manual=document.createElement("option");
    manual.value=MANUAL;manual.textContent=select.dataset.manualLabel || t("Other — enter manually","अन्य — स्वयं लिखें");
    select.replaceChildren(placeholder,...options,manual);
  }
  function target(select,form){return form.querySelector("#"+CSS.escape(select.dataset.valueTarget));}
  function manualInput(select,form){return form.querySelector('[data-location-manual-for="'+select.id+'"]');}
  function showManual(select,form,on,value) {
    const input=manualInput(select,form), hidden=target(select,form);
    if(input){input.hidden=!on;if(on&&value!==undefined)input.value=value;}
    if(hidden)hidden.value=on?clean(input&&input.value):clean(select.value);
  }
  function restore(select,form,oldValue,options) {
    if(!select)return;
    const found=options.find(v=>key(v)===key(oldValue));
    if(found){select.value=found;showManual(select,form,false);}
    else if(oldValue){select.value=MANUAL;showManual(select,form,true,oldValue);}
    else{select.value="";showManual(select,form,false);}
  }
  async function catalogData() {
    return entries(await json(API+"/ALL/ADM0/")).filter(x=>x&&x.boundaryName&&x.boundaryISO).sort((a,b)=>a.boundaryName.localeCompare(b.boundaryName));
  }
  async function levelData(iso,level) {
    const meta=entries(await json(API+"/"+encodeURIComponent(iso)+"/"+level+"/"))[0];
    if(!meta)return {metadata:null,properties:[]};
    const url=meta.simplifiedGeometryGeoJSON||meta.gjDownloadURL;
    return {metadata:meta,properties:url?props(await json(url)):[]};
  }

  function attachLocation(form) {
    const country=form.querySelector('[data-location-level="country"]');
    const region=form.querySelector('[data-location-level="region"]');
    const district=form.querySelector('[data-location-level="district"]');
    if(!country)return;
    const fields=[country,region,district].filter(Boolean);
    const values=new Map(fields.map(el=>[el.id,clean(target(el,form)?.value)]));
    const status=form.querySelector("[data-location-status]");
    let catalog=null,regionProps=[],districtProps=[];

    async function loadCountries() {
      if(catalog)return catalog;
      if(status)status.textContent=t("Loading country list…","देशों की सूची लोड हो रही है…");
      try{
        catalog=await catalogData();
        addOptions(country,catalog.map(x=>x.boundaryName));
        restore(country,form,values.get(country.id),catalog.map(x=>x.boundaryName));
        if(status)status.textContent=t("Choose a country. Missing locations can be entered manually.","देश चुनें। सूची में न मिलने वाला स्थान स्वयं भी लिख सकते हैं।");
      }catch(error){
        catalog=[];
        addOptions(country,[]);
        restore(country,form,values.get(country.id),[]);
        if(status)status.textContent=t("Country list unavailable; choose Other to enter it manually.","देशों की सूची उपलब्ध नहीं; स्वयं लिखने के लिए अन्य चुनें।");
      }
      return catalog;
    }
    function selectedCountry() {
      if(!catalog||!country.value||country.value===MANUAL)return null;
      return catalog.find(x=>key(x.boundaryName)===key(country.value)||key(x.boundaryISO)===key(country.value))||null;
    }
    function refreshDistricts() {
      if(!district)return;
      const regionValue=clean(target(region,form)?.value);
      const regionManual=region&&region.value===MANUAL;
      let list=districtProps,linked=false;
      if(regionValue&&!regionManual){
        const selected=regionProps.find(x=>{const n=x.shapeName||x.NAME_1||x.name;return n&&key(n)===key(regionValue);});
        const selectedId=selected?clean(selected.shapeID||selected.ADM1_ID||selected.source_ADM1_ID):"";
        const matched=list.filter(x=>{
          const parent=x.ADM1_NAME||x.source_ADM1_NAME||x.ADM1_NAME_1||x.admin1Name||x.shapeParentName;
          const parentId=clean(x.ADM1_ID||x.source_ADM1_ID||x.shapeParent);
          return (parent&&key(parent)===key(regionValue))||(selectedId&&parentId&&parentId===selectedId);
        });
        if(matched.length){list=matched;linked=true;}
      }
      const names=list.map(x=>x.shapeName||x.NAME_2||x.NAME_1||x.name);
      const old=values.get(district.id)||clean(target(district,form)?.value);
      addOptions(district,names);
      restore(district,form,old,names);
      if(status&&regionValue&&districtProps.length&&!linked&&!regionManual)status.textContent=t("District-to-region links are unavailable for this country; use Other for manual entry.","इस देश में जिला-राज्य संबंध उपलब्ध नहीं; स्वयं लिखने के लिए अन्य चुनें।");
      else if(status&&regionValue&&linked)status.textContent=t("District options are filtered for the selected region.","चुने गए राज्य/क्षेत्र के अनुसार जिले दिखाए गए हैं।");
    }
    async function loadAreas(clear) {
      if(clear){
        for(const field of [region,district].filter(Boolean)){
          values.set(field.id,"");target(field,form).value="";addOptions(field,[]);field.value="";showManual(field,form,false);
        }
      }
      regionProps=[];districtProps=[];
      if(region)addOptions(region,[]);
      if(district)addOptions(district,[]);
      await loadCountries();
      const selected=selectedCountry();
      if(!selected){if(status)status.textContent=t("Choose a country or use the manual-entry option.","देश चुनें या स्वयं लिखने का विकल्प चुनें।");return;}
      if(status)status.textContent=t("Loading states and districts…","राज्य और जिले लोड हो रहे हैं…");
      const [one,two]=await Promise.all([
        levelData(selected.boundaryISO,"ADM1").catch(()=>({metadata:null,properties:[]})),
        levelData(selected.boundaryISO,"ADM2").catch(()=>({metadata:null,properties:[]}))
      ]);
      regionProps=one.properties;districtProps=two.properties;
      const names=regionProps.map(x=>x.shapeName||x.NAME_1||x.name);
      addOptions(region,names);
      if(region)restore(region,form,values.get(region.id),names);
      refreshDistricts();
      if(status)status.textContent=names.length||districtProps.length
        ?t("Select a state/region, then its district. Choose Other if an option is missing.","राज्य/क्षेत्र चुनें, फिर जिला चुनें। विकल्प न मिले तो अन्य चुनें।")
        :t("Administrative lists are unavailable for this country; manual entry remains available.","इस देश की प्रशासनिक सूची उपलब्ध नहीं; स्थान स्वयं लिख सकते हैं।");
    }

    country.addEventListener("focus",loadCountries);
    country.addEventListener("change",()=>{
      showManual(country,form,country.value===MANUAL);
      values.set(country.id,clean(target(country,form).value));
      loadAreas(true);
    });
    const cm=manualInput(country,form);
    if(cm)cm.addEventListener("input",()=>{
      target(country,form).value=clean(cm.value);values.set(country.id,clean(cm.value));
      for(const field of [region,district].filter(Boolean)){target(field,form).value="";values.set(field.id,"");addOptions(field,[]);field.value="";showManual(field,form,false);}
    });
    if(region){
      region.addEventListener("change",()=>{
        showManual(region,form,region.value===MANUAL);
        values.set(region.id,clean(target(region,form).value));
        if(district){target(district,form).value="";values.set(district.id,"");}
        refreshDistricts();
      });
      const rm=manualInput(region,form);
      if(rm)rm.addEventListener("input",()=>{
        target(region,form).value=clean(rm.value);values.set(region.id,clean(rm.value));
        if(district){target(district,form).value="";values.set(district.id,"");}
        refreshDistricts();
      });
    }
    if(district){
      district.addEventListener("change",()=>{
        showManual(district,form,district.value===MANUAL);
        values.set(district.id,clean(target(district,form).value));
      });
      const dm=manualInput(district,form);
      if(dm)dm.addEventListener("input",()=>{
        target(district,form).value=clean(dm.value);values.set(district.id,clean(dm.value));
      });
    }
    loadCountries().then(()=>{if(values.get(country.id))loadAreas(false);});
  }

  function attachChoices(form) {
    form.querySelectorAll("[data-choice-target]").forEach(select=>{
      const hidden=form.querySelector("#"+CSS.escape(select.dataset.choiceTarget));
      const manual=form.querySelector('[data-choice-manual-for="'+select.id+'"]');
      if(!hidden)return;
      const old=clean(hidden.value);
      const options=[...select.options].filter(o=>o.value&&o.value!==MANUAL);
      const found=options.find(o=>key(o.value)===key(old));
      if(found)select.value=found.value;
      else if(old){select.value=MANUAL;if(manual){manual.hidden=false;manual.value=old;}}
      function sync(){
        const isManual=select.value===MANUAL;
        if(manual)manual.hidden=!isManual;
        hidden.value=isManual?clean(manual&&manual.value):clean(select.value);
      }
      select.addEventListener("change",sync);
      if(manual)manual.addEventListener("input",sync);
      sync();
    });
  }
  function attachAgeRanges(form) {
    form.querySelectorAll("[data-age-range]").forEach(select=>{
      const old=clean(select.value)||clean(new URLSearchParams(location.search).get(select.id)),first=document.createElement("option");
      first.value="";first.textContent=select.dataset.placeholder||t("Any age","कोई भी आयु");
      const options=[];
      for(let age=18;age<=100;age++){const o=document.createElement("option");o.value=String(age);o.textContent=String(age);options.push(o);}
      select.replaceChildren(first,...options);
      if(old)select.value=old;
    });
  }
  document.addEventListener("DOMContentLoaded",()=>{
    document.querySelectorAll("form, .searchBox").forEach(form=>{attachLocation(form);attachChoices(form);attachAgeRanges(form);});
  });
})();