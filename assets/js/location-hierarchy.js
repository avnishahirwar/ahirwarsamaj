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
  const norm = value => clean(value).toLocaleLowerCase().replace(/[.\\s]+/g, " ");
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
    return id ? form.querySelector("#" + CSS.escape(id)) : null;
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
      label: clean(item.label) || clean(item.value)
    })).filter(item => item.value));
  }
  function applySearch(select, query) {
    if (!select || !select._locationItems) return;
    const needle = norm(query);
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = select.dataset.placeholder || t("Choose an option", "विकल्प चुनें");
    const matches = select._locationItems.filter(item =>
      !needle || norm(item.label).includes(needle) || norm(item.value).includes(needle)
    );
    const options = matches.map(item => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      return option;
    });
    const manual = document.createElement("option");
    manual.value = MANUAL;
    manual.textContent = select.dataset.manualLabel || t("Other — enter manually", "अन्य — स्वयं लिखें");
    const previousValue = select.value;
    select.replaceChildren(placeholder, ...options, manual);
    if ([...select.options].some(option => option.value === previousValue)) select.value = previousValue;
  }
  function addOptions(select, items) {
    if (!select) return;
    select._locationItems = optionsFor(items);
    const search = select._locationSearch;
    applySearch(select, search ? search.value : "");
  }
  function addSearch(select, form) {
    if (!select || select._locationSearch) return;
    const input = document.createElement("input");
    input.type = "search";
    input.className = "location-search-input";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", t("Search location options", "स्थान विकल्प खोजें"));
    input.placeholder = t("⌕  Search country / region / district", "⌕  देश / राज्य / जिला खोजें");
    input.style.cssText = "display:block;width:100%;box-sizing:border-box;margin:0 0 8px;padding:10px 12px;border:1px solid #cfc4ba;border-radius:8px;background:#fff;font:inherit;min-height:44px";
    select.parentNode.insertBefore(input, select);
    select._locationSearch = input;
    input.addEventListener("input", () => applySearch(select, input.value));
    select.addEventListener("change", () => {
      if (input.value) {
        input.value = "";
        applySearch(select, "");
      }
    });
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

    fields.forEach(field => addSearch(field, form));
    const countryOptions = data.countries.map(item => ({
      value: item.name,
      label: (hi() && item.hi ? item.hi : item.name) + (item.emoji ? " " + item.emoji : "")
    }));

    function countryFor(value) {
      return data.countries.find(item => norm(item.name) === norm(value) || norm(item.iso2) === norm(value)) || null;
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
      }).map(item => ({ value: item.name, label: hi() && item.hi ? item.hi : item.name }));
    }
    function clearChild(field) {
      if (!field) return;
      previous.set(field.id, "");
      const hidden = target(field, form);
      if (hidden) hidden.value = "";
      if (field._locationSearch) field._locationSearch.value = "";
      addOptions(field, []);
      field.value = "";
      showManual(field, form, false);
    }
    function populateRegions(oldValue) {
      if (!region) return;
      const rows = currentCountry
        ? data.states.filter(item => item.country_code === currentCountry.iso2)
        : [];
      addOptions(region, rows.map(item => ({
        value: item.name,
        label: (hi() && item.hi ? item.hi : item.name)
      })));
      restore(region, form, oldValue || "");
      currentRegion = regionFor(target(region, form)?.value);
    }
    function populateDistricts(oldValue) {
      if (!district) return;
      const rows = districtOptionsFor(currentCountry, currentRegion);
      addOptions(district, rows);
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

    country.addEventListener("change", () => {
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
