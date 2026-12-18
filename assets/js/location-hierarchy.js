/* Free, on-demand worldwide administrative-area suggestions for Ahirwar Samaj.
 * Data: geoBoundaries Open API. Coverage and local naming vary by country.
 * Source: https://www.geoboundaries.org/api
 * Keep every field editable so users can enter missing or locally preferred names.
 */
(() => {
  "use strict";
  const API = "https://www.geoboundaries.org/api/current/gbOpen";
  const cache = new Map();
  const $ = (id) => document.getElementById(id);
  function localized(message) {
    if (document.documentElement.lang !== "hi") return message;
    const fixed = [
      ["Loading worldwide country list…","दुनिया भर के देशों की सूची लोड हो रही है…"],
      ["Country suggestions loaded. You can also type a country manually.","देशों के सुझाव लोड हो गए। आप देश का नाम स्वयं भी लिख सकते हैं।"],
      ["Country suggestions are temporarily unavailable. Manual entry is still available.","देशों के सुझाव फिलहाल उपलब्ध नहीं हैं। आप नाम स्वयं भी लिख सकते हैं।"],
      ["District-to-region links are unavailable in this country's boundary data. The district list remains unfiltered; you can type the exact district manually.","इस देश के सीमा-डेटा में जिले और राज्य/क्षेत्र का संबंध उपलब्ध नहीं है। जिला सूची फ़िल्टर नहीं हुई है; आप जिला स्वयं लिख सकते हैं।"],
      ["District suggestions are filtered for the selected region. You can type a missing district manually.","चयनित राज्य/क्षेत्र के अनुसार जिलों के सुझाव फ़िल्टर किए गए हैं। छूटा हुआ जिला स्वयं लिख सकते हैं।"],
      ["Choose a country suggestion or enter a country name. You can type missing regions manually.","देश का सुझाव चुनें या देश का नाम लिखें। छूटे हुए राज्य/क्षेत्र स्वयं लिख सकते हैं।"],
      ["Enter the country, state/province and district manually.","देश, राज्य/प्रांत और जिला स्वयं लिखें।"],
      ["You can type any missing place manually. Data: geoBoundaries Open.","छूटा हुआ स्थान स्वयं लिख सकते हैं। डेटा स्रोत: geoBoundaries Open."]
    ];
    for (const [source, target] of fixed) message = message.replace(source, target);
    if (/^Loading .+ administrative areas…$/.test(message)) return "चयनित देश के प्रशासनिक क्षेत्र लोड हो रहे हैं…";
    message = message.replace("No first-level list", "पहले स्तर की सूची उपलब्ध नहीं");
    message = message.replace("No second-level list", "दूसरे स्तर की सूची उपलब्ध नहीं");
    message = message.replace(/state \/ province \/ region/gi, "राज्य/प्रांत/क्षेत्र");
    message = message.replace(/district \/ county \/ local area/gi, "जिला/काउंटी/स्थानीय क्षेत्र");
    message = message.replace(/state/gi, "राज्य").replace(/province/gi, "प्रांत").replace(/region/gi, "क्षेत्र");
    message = message.replace(/district/gi, "जिला").replace(/county/gi, "काउंटी").replace(/local area/gi, "स्थानीय क्षेत्र");
    message = message.replace(/options/gi, "विकल्प");
    return message;
  }
  const clean = (value) => String(value || "").trim();
  const key = (value) => clean(value).toLocaleLowerCase().replace(/[.\\s]+/g, " ");
  const unique = (items) => [...new Set(items.map(clean).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  async function json(url) {
    if (!cache.has(url)) {
      cache.set(url, fetch(url, { headers: { Accept: "application/json" }, cache: "force-cache" })
        .then((response) => {
          if (!response.ok) throw new Error("Location data is not available for this area.");
          return response.json();
        }).catch((error) => {
          cache.delete(url);
          throw error;
        }));
    }
    return cache.get(url);
  }

  function entriesFor(data) {
    return Array.isArray(data) ? data : (data ? [data] : []);
  }

  function namesFromGeoJson(data) {
    const features = Array.isArray(data && data.features) ? data.features : [];
    return features.map((feature) => feature && feature.properties ? feature.properties : {});
  }

  function addOptions(list, values) {
    if (!list) return;
    list.replaceChildren(...unique(values).map((value) => {
      const option = document.createElement("option");
      option.value = value;
      return option;
    }));
  }

  function setStatus(elements, message) {
    elements.forEach((element) => {
      if (element) element.textContent = localized(message);
    });
  }

  async function getCatalog() {
    const data = await json(API + "/ALL/ADM0/");
    return entriesFor(data)
      .filter((item) => item && item.boundaryName && item.boundaryISO)
      .sort((a, b) => a.boundaryName.localeCompare(b.boundaryName));
  }

  async function getLevel(iso, level) {
    const metadata = entriesFor(await json(API + "/" + encodeURIComponent(iso) + "/" + level + "/"))[0];
    if (!metadata) return { metadata: null, properties: [] };
    const url = metadata.simplifiedGeometryGeoJSON || metadata.gjDownloadURL;
    if (!url) return { metadata, properties: [] };
    const geo = await json(url);
    return { metadata, properties: namesFromGeoJson(geo) };
  }

  function attach(form) {
    const country = form.querySelector('[data-location-level="country"]');
    const region = form.querySelector('[data-location-level="region"]');
    const district = form.querySelector('[data-location-level="district"]');
    if (!country) return;

    const countryList = $(country.getAttribute("list"));
    const regionList = region ? $(region.getAttribute("list")) : null;
    const districtList = district ? $(district.getAttribute("list")) : null;
    const status = form.querySelector("[data-location-status]");
    let catalog = null;
    let regionProperties = [];
    let districtProperties = [];

    async function loadCountryCatalog() {
      if (catalog) return catalog;
      setStatus([status], "Loading worldwide country list…");
      try {
        catalog = await getCatalog();
        addOptions(countryList, catalog.map((item) => item.boundaryName));
        setStatus([status], "Country suggestions loaded. You can also type a country manually.");
        return catalog;
      } catch (error) {
        setStatus([status], "Country suggestions are temporarily unavailable. Manual entry is still available.");
        return [];
      }
    }

    function selectedCountry() {
      if (!catalog) return null;
      const value = key(country.value);
      return catalog.find((item) => key(item.boundaryName) === value ||
        key(item.boundaryISO) === value) || null;
    }

    function refreshDistricts() {
      if (!districtList) return;
      const regionValue = key(region && region.value);
      let properties = districtProperties;
      let linkedToSelectedRegion = false;
      if (regionValue) {
        const selectedRegion = regionProperties.find((item) => {
          const name = item.shapeName || item.NAME_1 || item.name;
          return name && key(name) === regionValue;
        });
        const selectedRegionId = selectedRegion
          ? clean(selectedRegion.shapeID || selectedRegion.ADM1_ID || selectedRegion.source_ADM1_ID)
          : "";
        const matched = properties.filter((item) => {
          const parentName = item.ADM1_NAME || item.source_ADM1_NAME ||
            item.ADM1_NAME_1 || item.admin1Name || item.shapeParentName;
          const parentId = clean(item.ADM1_ID || item.source_ADM1_ID || item.shapeParent);
          return (parentName && key(parentName) === regionValue) ||
            (selectedRegionId && parentId && parentId === selectedRegionId);
        });
        if (matched.length) {
          properties = matched;
          linkedToSelectedRegion = true;
        }
      }
      const names = properties.map((item) => item.shapeName || item.NAME_2 || item.NAME_1 || item.name);
      addOptions(districtList, names);
      if (regionValue && districtProperties.length && !linkedToSelectedRegion) {
        setStatus([status], "District-to-region links are unavailable in this country's boundary data. The district list remains unfiltered; you can type the exact district manually.");
      } else if (regionValue && linkedToSelectedRegion) {
        setStatus([status], "District suggestions are filtered for the selected region. You can type a missing district manually.");
      }
    }

    async function loadAdministrativeAreas(clearValues) {
      if (clearValues) {
        if (region) region.value = "";
        if (district) district.value = "";
      }
      regionProperties = [];
      districtProperties = [];
      addOptions(regionList, []);
      addOptions(districtList, []);
      const catalogItems = await loadCountryCatalog();
      const selected = selectedCountry();
      if (!selected) {
        setStatus([status], catalogItems.length
          ? "Choose a country suggestion or enter a country name. You can type missing regions manually."
          : "Enter the country, state/province and district manually.");
        return;
      }

      setStatus([status], "Loading " + selected.boundaryName + " administrative areas…");
      const [one, two] = await Promise.all([
        getLevel(selected.boundaryISO, "ADM1").catch(() => ({ metadata: null, properties: [] })),
        getLevel(selected.boundaryISO, "ADM2").catch(() => ({ metadata: null, properties: [] }))
      ]);
      regionProperties = one.properties;
      districtProperties = two.properties;
      const regionNames = regionProperties.map((item) => item.shapeName || item.NAME_1 || item.name);
      addOptions(regionList, regionNames);
      refreshDistricts();
      const regionType = one.metadata && one.metadata.boundaryCanonical
        ? one.metadata.boundaryCanonical.toLowerCase()
        : "state / province / region";
      const districtType = two.metadata && two.metadata.boundaryCanonical
        ? two.metadata.boundaryCanonical.toLowerCase()
        : "district / county / local area";
      setStatus([status],
        (regionNames.length ? regionNames.length + " " + regionType + " options" : "No first-level list") +
        " · " + (districtProperties.length ? districtProperties.length + " " + districtType + " options" : "No second-level list") +
        ". You can type any missing place manually. Data: geoBoundaries Open.");
      if (region && region.value) refreshDistricts();
    }

    country.addEventListener("focus", loadCountryCatalog);
    country.addEventListener("change", () => loadAdministrativeAreas(true));
    country.addEventListener("blur", () => {
      if (country.value && !catalog) loadCountryCatalog();
    });
    if (region) region.addEventListener("change", refreshDistricts);
    if (region) region.addEventListener("input", refreshDistricts);

    if (clean(country.value)) {
      loadAdministrativeAreas(false);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("form, .searchBox").forEach(attach);
  });
})();
