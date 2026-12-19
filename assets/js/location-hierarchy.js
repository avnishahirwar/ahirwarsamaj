/* Dropdown-first global location and profile-choice controls.
 * Location reference data is bundled locally for reliable offline-ish loading.
 * Dataset attribution and ODbL license details: assets/data/README.md
 */
(() => {
  "use strict";
  const MANUAL = "__manual__";
  const scriptUrl = document.currentScript && document.currentScript.src;
  const dataUrl = name => new URL("../data/" + name, scriptUrl).toString();
  let dataPromise = null;
  const clean = value => String(value || "").trim();
  const norm = value => clean(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
  const DEVANAGARI = {
    "अ":"a","आ":"a","इ":"i","ई":"i","उ":"u","ऊ":"u","ऋ":"ri","ए":"e","ऐ":"ai","ओ":"o","औ":"au",
    "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"ng","च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"ny",
    "ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n","त":"t","थ":"th","द":"d","ध":"dh","न":"n",
    "प":"p","फ":"ph","ब":"b","भ":"bh","म":"m","य":"y","र":"r","ल":"l","व":"v",
    "श":"sh","ष":"sh","स":"s","ह":"h","ळ":"l","क़":"q","ख़":"kh","ग़":"gh","ज़":"z","ड़":"r","ढ़":"rh","फ़":"f",
    "ा":"a","ि":"i","ी":"i","ु":"u","ू":"u","ृ":"ri","े":"e","ै":"ai","ो":"o","ौ":"au",
    "ं":"n","ँ":"n","ः":"h","़":"","्":"","‌":"","‍":""
  };
  function romanize(value) {
    const chars = [...String(value || "").normalize("NFC")];
    let output = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === "्") continue;
      if (Object.prototype.hasOwnProperty.call(DEVANAGARI, ch)) {
        output += DEVANAGARI[ch];
        if (/^[\u0915-\u0939]$/.test(ch)) {
          const next = chars[i + 1];
          const isMatra = /^[\u093e-\u094c]$/.test(next || "");
          if (next !== "्" && !isMatra && (!next || /\s|[^\p{L}\p{N}]/u.test(next) || /^[\u0915-\u0939]$/.test(next))) output += "a";
        }
      } else output += ch;
    }
    return norm(output).replace(/\ba\b/g, "").replace(/([a-z])a(?=\s|$)/g, "$1");
  }
  function searchKeys(value) {
    const direct = norm(value);
    const phonetic = romanize(value);
    return [direct, phonetic].filter(Boolean);
  }
  function matchesSearch(option, query) {
    const keys = searchKeys(query);
    const haystack = option.dataset.searchText || norm(option.textContent + " " + option.value);
    const phoneticHaystack = option.dataset.phoneticSearchText || romanize(haystack);
    return !keys.length || keys.some(key => haystack.includes(key) || phoneticHaystack.includes(key));
  }
  const hi = () => document.documentElement.lang === "hi";
  const t = (en, hn) => hi() ? hn : en;
  const sort = values => values.sort((a, b) => a.label.localeCompare(b.label, hi() ? "hi" : "en"));

  async function loadData() {
    if (!dataPromise) {
      dataPromise = Promise.all(["countries.json", "states.json", "districts.json"].map(async file => {
        const response = await fetch(dataUrl(file), { headers: { Accept: "application/json" }, cache: "force-cache" });
        if (!response.ok) throw new Error("Could not load " + file);
        return response.json();
      })).then(([countries, states, districts]) => ({ countries, states, districts }))
        .catch(error => { dataPromise = null; throw error; });
    }
    return dataPromise;
  }

  function target(select, form) {
    const id = select && select.dataset.valueTarget;
    return id ? form.querySelector("#" + CSS.escape(id)) : select;
  }
  function manualInput(select, form) {
    return form.querySelector('[data-location-manual-for="' + select.id + '"]');
  }
  function setStatus(status, message) {
    if (!status) return;
    status.textContent = message + " " + t(
      "Location reference data: Countries States Cities Database (ODbL 1.0).",
      "स्थान संदर्भ डेटा: Countries States Cities Database (ODbL 1.0)।"
    );
  }
  function optionsFor(items) {
    return sort(items.map(item => ({
      value: clean(item.value),
      label: clean(item.label) || clean(item.value),
      aliases: (Array.isArray(item.aliases) ? item.aliases : []).map(clean).filter(Boolean)
    })).filter(item => item.value));
  }
  function refreshPicker(select) {
    const picker = select && select._locationPicker;
    if (!picker) return;
    const selected = [...select.options].find(option => option.value === select.value);
    picker.value.textContent = selected && selected.value !== "" ? selected.textContent : (select.dataset.placeholder || t("Choose an option", "विकल्प चुनें"));
    picker.value.classList.toggle("is-placeholder", !selected || selected.value === "");
    const query = picker.search.value;
    const options = [...select.options].filter(option => option.value !== "" && matchesSearch(option, query));
    picker.list.replaceChildren();
    if (!options.length) {
      const empty = document.createElement("div");
      empty.className = "location-picker-empty";
      empty.textContent = t("No matching options", "कोई मिलता-जुलता विकल्प नहीं");
      picker.list.append(empty);
    } else {
      options.forEach(option => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "location-picker-option";
        item.textContent = option.textContent;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", option.value === select.value ? "true" : "false");
        item.addEventListener("click", () => {
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          refreshPicker(select);
          picker.close();
        });
        picker.list.append(item);
      });
    }
  }
  function ensurePickerStyles() {
    if (document.getElementById("location-picker-styles")) return;
    const style = document.createElement("style");
    style.id = "location-picker-styles";
    style.textContent = `
      .location-picker{position:relative;width:100%;min-width:0}
      .location-picker-native{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
      .location-picker-trigger{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:48px;box-sizing:border-box;padding:11px 13px;border:1px solid #ddcfc5;border-radius:8px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer}
      .location-picker-trigger:focus-visible,.location-picker-search:focus-visible,.location-picker-option:focus-visible{outline:2px solid #287b43;outline-offset:2px}
      .location-picker-value.is-placeholder{color:#756b67}
      .location-picker-arrow{font-size:22px;line-height:1;flex:0 0 auto}
      .location-picker-panel{position:absolute;z-index:1000;top:calc(100% + 5px);left:0;right:0;height:min(360px,65vh);max-height:min(360px,65vh);box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #d8cec5;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(30,20,15,.18)}
      .location-picker-panel[hidden]{display:none}
      .location-picker-search{display:block;width:100%;flex:0 0 auto;box-sizing:border-box;min-height:44px;padding:10px 12px;border:1px solid #cfc4ba;border-radius:8px;background:#fff;color:#302629;font:inherit}
      .location-picker-list{flex:1 1 auto;overflow:auto;overscroll-behavior:contain;min-height:120px}
      .location-picker-option{display:block;width:100%;padding:11px 10px;border:0;border-radius:7px;background:#fff;color:#302629;font:inherit;text-align:left;cursor:pointer}
      .location-picker-option:hover,.location-picker-option[aria-selected="true"]{background:#f0f7ed}
      .location-picker-empty{padding:14px 10px;color:#756b67;font-size:13px}
      @media(max-width:600px){.location-picker-panel{position:fixed;left:12px;right:12px;top:auto;bottom:12px;height:min(58vh,440px);max-height:min(58vh,440px);padding:12px;border-radius:16px;box-shadow:0 18px 48px rgba(30,20,15,.28)}.location-picker-search{min-height:52px;font-size:16px}.location-picker-option{min-height:48px;padding:12px}.location-picker-trigger{min-height:52px}}
    `;
    document.head.append(style);
  }
  function buildPicker(select) {
    if (!select || select._locationPicker) return;
    ensurePickerStyles();
    const wrap = document.createElement("div");
    wrap.className = "location-picker";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "location-picker-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    const value = document.createElement("span");
    value.className = "location-picker-value";
    const arrow = document.createElement("span");
    arrow.className = "location-picker-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "⌄";
    trigger.append(value, arrow);
    const panel = document.createElement("div");
    panel.className = "location-picker-panel";
    panel.hidden = true;
    const search = document.createElement("input");
    search.type = "search";
    search.className = "location-picker-search";
    search.autocomplete = "off";
    search.spellcheck = false;
    search.setAttribute("aria-label", t("Search options", "विकल्प खोजें"));
    search.placeholder = t("Search here…", "यहाँ खोजें…");
    const list = document.createElement("div");
    list.className = "location-picker-list";
    list.setAttribute("role", "listbox");
    panel.append(search, list);
    wrap.append(trigger, panel);
    select.parentNode.insertBefore(wrap, select);
    select.classList.add("location-picker-native");
    select.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;
    const picker = {
      wrap, trigger, value, panel, search, list,
      close() {
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        wrap.classList.remove("is-open");
      },
      open() {
        panel.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        wrap.classList.add("is-open");
        search.value = "";
        refreshPicker(select);
        requestAnimationFrame(() => search.focus());
      }
    };
    select._locationPicker = picker;
    trigger.addEventListener("click", () => panel.hidden ? picker.open() : picker.close());
    search.addEventListener("input", () => refreshPicker(select));
    search.addEventListener("keydown", event => {
      if (event.key === "Escape") { picker.close(); trigger.focus(); }
      if (event.key === "Enter") {
        const first = list.querySelector("button");
        if (first) { event.preventDefault(); first.click(); }
      }
    });
    document.addEventListener("click", event => {
      if (!wrap.contains(event.target)) picker.close();
    });
    select.addEventListener("change", () => refreshPicker(select));
    refreshPicker(select);
  }
  function addOptions(select, items, allowManual = true) {
    if (!select) return;
    select._locationItems = optionsFor(items);
    if (select.tagName === "INPUT") {
      const listId = select.getAttribute("list");
      const list = listId ? document.getElementById(listId) : null;
      if (list) list.replaceChildren(...select._locationItems.map(item => {
        const option = document.createElement("option");
        option.value = item.value;
        option.label = item.label;
        option.dataset.searchText = [item.value, item.label, ...(item.aliases || [])].map(norm).join(" ");
        return option;
      }));
      return;
    }
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = select.dataset.placeholder || t("Choose an option", "विकल्प चुनें");
    const options = select._locationItems.map(item => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      const searchable = [item.value, item.label, ...(item.aliases || [])].filter(Boolean);
      option.dataset.searchText = searchable.map(norm).join(" ");
      option.dataset.phoneticSearchText = searchable.map(romanize).join(" ");
      return option;
    });
    const manual = document.createElement("option");
    manual.value = MANUAL;
    manual.textContent = select.dataset.manualLabel || t("Other — enter manually", "अन्य — स्वयं लिखें");
    const previousValue = select.value;
    select.replaceChildren(placeholder, ...options, ...(allowManual ? [manual] : []));
    if ([...select.options].some(option => option.value === previousValue)) select.value = previousValue;
    refreshPicker(select);
  }
  function addSearch(select) {
    // Native input+datalist fields on the homepages must not be wrapped by
    // the custom select picker (inputs do not expose select.options).
    if (select && select.tagName === "SELECT") buildPicker(select);
  }
  function showManual(select, form, enabled, value) {
    const input = manualInput(select, form);
    const hidden = target(select, form);
    if (input) {
      input.hidden = !enabled;
      if (enabled && value !== undefined) input.value = value;
    }
    if (hidden) hidden.value = enabled ? clean(input && input.value) : clean(select.value);
  }
  function restore(select, form, oldValue) {
    if (!select) return;
    if (select.tagName === "INPUT") {
      select.value = oldValue || "";
      showManual(select, form, false);
      return;
    }
    const match = [...select.options].find(option => option.value !== MANUAL && norm(option.value) === norm(oldValue));
    if (match && oldValue) {
      select.value = match.value;
      showManual(select, form, false);
    } else if (oldValue) {
      select.value = MANUAL;
      showManual(select, form, true, oldValue);
    } else {
      select.value = "";
      showManual(select, form, false);
    }
    refreshPicker(select);
  }

  function attachLocation(form, data) {
    const country = form.querySelector('[data-location-level="country"]');
    const region = form.querySelector('[data-location-level="region"]');
    const district = form.querySelector('[data-location-level="district"]');
    if (!country) return;
    const status = form.querySelector("[data-location-status]");
    const fields = [country, region, district].filter(Boolean);
    const previous = new Map(fields.map(field => [field.id, clean(target(field, form)?.value)]));
    let currentCountry = null;
    let currentRegion = null;

    fields.forEach(field => addSearch(field));
    const countryOptions = data.countries.map(item => ({
      value: item.name,
      label: (hi() && item.hi ? item.hi : item.name) + (item.emoji ? " " + item.emoji : ""),
      aliases: [item.name, item.native, item.hi, item.iso2, item.iso3]
    }));

    function countryFor(value) {
      return data.countries.find(item => norm(item.name) === norm(value) || norm(item.iso2) === norm(value) || norm(item.native) === norm(value) || norm(item.hi) === norm(value)) || null;
    }
    function regionFor(value) {
      if (!currentCountry) return null;
      return data.states.find(item => item.country_code === currentCountry.iso2 && norm(item.name) === norm(value)) || null;
    }
    function districtOptionsFor(countryRecord, regionRecord) {
      if (!countryRecord || !regionRecord) return [];
      const matches = data.districts.filter(item =>
        item.country_code === countryRecord.iso2 &&
        (Number(item.state_id) === Number(regionRecord.id) ||
          (item.state_code && regionRecord.iso3166_2 && item.state_code === regionRecord.iso3166_2.split("-").pop()))
      );
      const seen = new Set();
      return matches.filter(item => {
        const k = norm(item.name);
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      }).map(item => ({
        value: item.name,
        label: hi() && item.hi ? item.hi : item.name,
        aliases: [item.name, item.hi, item.state_code, item.type]
      }));
    }
    function clearChild(field) {
      if (!field) return;
      previous.set(field.id, "");
      const hidden = target(field, form);
      if (hidden) hidden.value = "";
      if (field._locationSearch) field._locationSearch.value = "";
      addOptions(field, [], false);
      field.value = "";
      showManual(field, form, false);
      refreshPicker(field);
    }
    function populateRegions(oldValue) {
      if (!region) return;
      const rows = currentCountry
        ? data.states.filter(item => item.country_code === currentCountry.iso2)
        : [];
      addOptions(region, rows.map(item => ({
        value: item.name,
        label: (hi() && item.hi ? item.hi : item.name),
        aliases: [item.name, item.hi, item.iso3166_2, item.country_name]
      })), Boolean(currentCountry));
      restore(region, form, oldValue || "");
      currentRegion = regionFor(target(region, form)?.value);
    }
    function populateDistricts(oldValue) {
      if (!district) return;
      const rows = districtOptionsFor(currentCountry, currentRegion);
      addOptions(district, rows, Boolean(currentCountry && currentRegion));
      restore(district, form, oldValue || "");
      if (status) {
        const message = rows.length
          ? t("Choose a district for the selected state/region.", "चुने गए राज्य/क्षेत्र के लिए जिला चुनें।")
          : t("No district list is published for this region yet; choose Other to enter it manually.", "इस क्षेत्र की जिला सूची उपलब्ध नहीं है; अन्य चुनकर स्वयं लिखें।");
        setStatus(status, message);
      }
    }

    addOptions(country, countryOptions);
    restore(country, form, previous.get(country.id));
    currentCountry = countryFor(target(country, form)?.value);
    populateRegions(previous.get(region?.id));
    populateDistricts(previous.get(district?.id));
    if (status && !district) setStatus(status, t("Choose a country and region from the lists.", "सूची से देश और राज्य/क्षेत्र चुनें।"));

    country.addEventListener(country.tagName === "INPUT" ? "change" : "change", () => {
      showManual(country, form, country.value === MANUAL);
      currentCountry = countryFor(target(country, form)?.value);
      currentRegion = null;
      clearChild(region);
      clearChild(district);
      populateRegions("");
      if (status) setStatus(status, currentCountry
        ? t("Select a state/region, then its district.", "राज्य/क्षेत्र चुनें, फिर जिला चुनें।")
        : t("Choose a country or enter it manually.", "देश चुनें या स्वयं लिखें।"));
    });
    const countryManual = manualInput(country, form);
    if (countryManual) countryManual.addEventListener("input", () => {
      const hidden = target(country, form);
      if (hidden) hidden.value = clean(countryManual.value);
      currentCountry = null;
      currentRegion = null;
      clearChild(region);
      clearChild(district);
    });

    if (region) {
      region.addEventListener("change", () => {
        showManual(region, form, region.value === MANUAL);
        currentRegion = regionFor(target(region, form)?.value);
        clearChild(district);
        populateDistricts("");
      });
      const regionManual = manualInput(region, form);
      if (regionManual) regionManual.addEventListener("input", () => {
        const hidden = target(region, form);
        if (hidden) hidden.value = clean(regionManual.value);
        currentRegion = null;
        clearChild(district);
        populateDistricts("");
      });
    }
    if (district) {
      district.addEventListener("change", () => showManual(district, form, district.value === MANUAL));
      const districtManual = manualInput(district, form);
      if (districtManual) districtManual.addEventListener("input", () => {
        const hidden = target(district, form);
        if (hidden) hidden.value = clean(districtManual.value);
      });
    }
  }

  function attachChoices(form) {
    form.querySelectorAll("[data-choice-target]").forEach(select => {
      const hidden = form.querySelector("#" + CSS.escape(select.dataset.choiceTarget));
      const manual = form.querySelector('[data-choice-manual-for="' + select.id + '"]');
      if (!hidden) return;
      const old = clean(hidden.value);
      const match = [...select.options].find(option => option.value && option.value !== MANUAL && norm(option.value) === norm(old));
      if (match) select.value = match.value;
      else if (old) {
        select.value = MANUAL;
        if (manual) { manual.hidden = false; manual.value = old; }
      }
      function sync() {
        const isManual = select.value === MANUAL;
        if (manual) manual.hidden = !isManual;
        hidden.value = isManual ? clean(manual && manual.value) : clean(select.value);
      }
      select.addEventListener("change", sync);
      if (manual) manual.addEventListener("input", sync);
      sync();
    });
  }

  function attachAgeRanges(form) {
    form.querySelectorAll("[data-age-range]").forEach(select => {
      const old = clean(select.value) || clean(new URLSearchParams(location.search).get(select.id));
      const first = document.createElement("option");
      first.value = "";
      first.textContent = select.dataset.placeholder || t("Any age", "कोई भी आयु");
      const options = [];
      for (let age = 18; age <= 100; age++) {
        const option = document.createElement("option");
        option.value = String(age);
        option.textContent = String(age);
        options.push(option);
      }
      select.replaceChildren(first, ...options);
      if (old) select.value = old;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("form, .searchBox").forEach(form => {
      attachChoices(form);
      attachAgeRanges(form);
    });
    loadData().then(data => {
      document.querySelectorAll("form, .searchBox").forEach(form => attachLocation(form, data));
    }).catch(() => {
      document.querySelectorAll("[data-location-status]").forEach(status => setStatus(status,
        t("Location lists could not be loaded. Please refresh or use manual entry.", "स्थान सूची लोड नहीं हुई। पेज रीफ्रेश करें या स्वयं लिखें।")
      ));
      document.querySelectorAll("[data-location-level]").forEach(select => {
        addOptions(select, []);
        select.value = MANUAL;
        const form = select.closest("form, .searchBox");
        if (form) showManual(select, form, true);
      });
    });
  });
})();
