/* Global location selector using geoBoundaries public administrative metadata.
   Data are fetched only after a visitor opens a country field. No paid geocoding API.
   Country/ADM1/ADM2 coverage and labels vary by country; manual entry is always a fallback. */
(() => {
  'use strict';
  const API = 'https://www.geoboundaries.org/api/current/gbOpen';
  const memo = new Map();
  const hi = document.documentElement.lang.toLowerCase().startsWith('hi');
  const t = (en, hindi) => hi ? hindi : en;
  const fallbackStateLabel = t('State / province / region', 'राज्य / प्रांत / क्षेत्र');
  const fallbackDistrictLabel = t('District / county / local area', 'जिला / काउंटी / स्थानीय क्षेत्र');

  async function fetchJson(url) {
    if (memo.has(url)) return memo.get(url);
    const pending = fetch(url, {
      mode: 'cors',
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    }).then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).catch(error => {
      memo.delete(url);
      throw error;
    });
    memo.set(url, pending);
    return pending;
  }

  function oneMetadata(value) {
    if (Array.isArray(value)) return value[0] || null;
    return value && typeof value === 'object' ? value : null;
  }

  function normalName(properties) {
    const candidates = [
      properties.shapeName,
      properties.NAME_1,
      properties.NAME_2,
      properties.NAME,
      properties.name,
      properties.admin
    ];
    const value = candidates.find(item =>
      typeof item === 'string' && item.trim() && item.trim().toLowerCase() !== 'none'
    );
    return value ? value.trim() : '';
  }

  function normalFeatures(geojson, level) {
    if (!geojson || !Array.isArray(geojson.features)) return [];
    return geojson.features.map(feature => {
      const p = feature && feature.properties ? feature.properties : {};
      return {
        id: String(p.shapeID || p.shapeISO || ''),
        name: normalName(p),
        parentId: level === 2 ? String(p.ADM1_ID || '') : '',
        parentName: level === 2 ? String(p.ADM1_NAME || '') : ''
      };
    }).filter(item => item.id && item.name)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async function getLayer(iso3, level) {
    const url = API + '/' + encodeURIComponent(iso3) + '/ADM' + level + '/';
    const meta = oneMetadata(await fetchJson(url));
    if (!meta || !meta.simplifiedGeometryGeoJSON) {
      return { meta, items: [] };
    }
    const geojson = await fetchJson(meta.simplifiedGeometryGeoJSON);
    return { meta, items: normalFeatures(geojson, level) };
  }

  function setOptions(select, items, placeholder) {
    if (!select) return;
    select.replaceChildren();
    const first = document.createElement('option');
    first.value = '';
    first.textContent = placeholder;
    select.append(first);
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.name;
      option.dataset.name = item.name;
      select.append(option);
    });
  }

  function setManualVisible(input, visible, placeholder) {
    if (!input) return;
    input.hidden = !visible;
    input.disabled = !visible;
    if (!visible) input.value = '';
    if (placeholder) input.placeholder = placeholder;
  }

  function labelFor(meta, fallback) {
    const label = meta && typeof meta.boundaryCanonical === 'string'
      ? meta.boundaryCanonical.trim() : '';
    if (!label) return fallback;
    if (!hi) return label;
    const map = {
      states: 'राज्य',
      state: 'राज्य',
      provinces: 'प्रांत',
      province: 'प्रांत',
      regions: 'क्षेत्र',
      region: 'क्षेत्र',
      districts: 'जिले',
      district: 'जिला',
      counties: 'काउंटी',
      county: 'काउंटी',
      departments: 'विभाग',
      department: 'विभाग',
      governorates: 'गवर्नरेट',
      governorate: 'गवर्नरेट',
      municipalities: 'नगरपालिकाएँ',
      municipality: 'नगरपालिका',
      parishes: 'परगने',
      parish: 'परगना'
    };
    return map[label.toLowerCase()] || label;
  }

  async function bind(options) {
    const ids = Object.assign({
      country: 'country',
      state: 'stateRegion',
      district: 'admin2Region',
      countryManual: 'countryManual',
      stateManual: 'stateRegionManual',
      districtManual: 'admin2RegionManual',
      stateLabel: 'stateRegionLabel',
      districtLabel: 'admin2RegionLabel',
      status: 'locationStatus'
    }, options || {});
    const el = Object.fromEntries(Object.entries(ids).map(([key, id]) => [
      key, typeof id === 'string' ? document.getElementById(id) : id
    ]));
    const countrySelect = el.country;
    const stateSelect = el.state;
    const districtSelect = el.district;
    if (!countrySelect || !stateSelect || !districtSelect) {
      return { read: () => ({}) };
    }

    let selectedCountry = null;
    let selectedState = null;
    let selectedDistrict = null;
    const say = message => {
      if (el.status) el.status.textContent = message || '';
    };

    function resetState(placeholder) {
      selectedState = null;
      selectedDistrict = null;
      setOptions(stateSelect, [], placeholder || t('Choose a country first', 'पहले देश चुनें'));
      setOptions(districtSelect, [], t('Choose a state or region first', 'पहले राज्य या क्षेत्र चुनें'));
      stateSelect.disabled = true;
      districtSelect.disabled = true;
      setManualVisible(el.stateManual, false);
      setManualVisible(el.districtManual, false);
    }

    async function loadDistricts() {
      selectedDistrict = null;
      const stateOption = stateSelect.selectedOptions[0];
      selectedState = stateOption && stateOption.value
        ? { id: stateOption.value, name: stateOption.dataset.name || stateOption.textContent }
        : null;
      setOptions(districtSelect, [], t('Loading districts…', 'जिले लोड हो रहे हैं…'));
      districtSelect.disabled = true;
      setManualVisible(el.districtManual, false);
      if (!selectedCountry || !selectedState) {
        setOptions(districtSelect, [], t('Choose a state or region first', 'पहले राज्य या क्षेत्र चुनें'));
        return;
      }
      try {
        const layer = await getLayer(selectedCountry.iso3, 2);
        const linked = layer.items.filter(item =>
          item.parentId
            ? item.parentId === selectedState.id
            : item.parentName && item.parentName.toLocaleLowerCase() === selectedState.name.toLocaleLowerCase()
        );
        if (linked.length) {
          setOptions(districtSelect, linked, t('Choose ', 'चुनें ') + labelFor(layer.meta, fallbackDistrictLabel));
          districtSelect.disabled = false;
          if (el.districtLabel) el.districtLabel.textContent =
            labelFor(layer.meta, fallbackDistrictLabel);
          say(t(
            'Administrative names are provided by geoBoundaries; sources and reference years vary by country.',
            'प्रशासनिक स्थानों के नाम geoBoundaries से लिए गए हैं; स्रोत और संदर्भ-वर्ष देश के अनुसार बदलते हैं।'
          ));
        } else {
          setOptions(districtSelect, [], t('Not available for this region', 'इस क्षेत्र के लिए डेटा उपलब्ध नहीं'));
          setManualVisible(el.districtManual, true, t('Enter district / county / local area', 'जिला / काउंटी / स्थानीय क्षेत्र लिखें'));
          say(t(
            'Second-level data is not available or could not be linked to this region. Manual entry remains available.',
            'दूसरे स्तर का डेटा उपलब्ध नहीं है या इस क्षेत्र से जोड़ा नहीं जा सका। आप स्थान स्वयं लिख सकते हैं।'
          ));
        }
      } catch (error) {
        setOptions(districtSelect, [], t('Manual entry available', 'स्वयं लिख सकते हैं'));
        setManualVisible(el.districtManual, true, t('Enter district / county / local area', 'जिला / काउंटी / स्थानीय क्षेत्र लिखें'));
        say(t(
          'The location directory is temporarily unavailable. Manual entry remains available; profile saving is not blocked.',
          'स्थान सूची अभी उपलब्ध नहीं है। आप स्थान स्वयं लिख सकते हैं; प्रोफाइल सेव करने में बाधा नहीं होगी।'
        ));
      }
    }

    async function loadStates() {
      selectedState = null;
      selectedDistrict = null;
      const option = countrySelect.selectedOptions[0];
      selectedCountry = option && option.value
        ? { iso3: option.value, name: option.dataset.name || option.textContent }
        : null;
      resetState(t('Loading states / regions…', 'राज्य / क्षेत्र लोड हो रहे हैं…'));
      if (el.stateLabel) el.stateLabel.textContent = fallbackStateLabel;
      if (el.districtLabel) el.districtLabel.textContent = fallbackDistrictLabel;
      if (!selectedCountry) {
        resetState(t('Choose a country first', 'पहले देश चुनें'));
        return;
      }
      try {
        const layer = await getLayer(selectedCountry.iso3, 1);
        if (layer.items.length) {
          setOptions(stateSelect, layer.items, t('Choose ', 'चुनें ') + labelFor(layer.meta, fallbackStateLabel));
          stateSelect.disabled = false;
          if (el.stateLabel) el.stateLabel.textContent = labelFor(layer.meta, fallbackStateLabel);
          say(t(
            'Choose a state or region to load its districts or equivalent local areas.',
            'जिले या स्थानीय क्षेत्र देखने के लिए राज्य / क्षेत्र चुनें।'
          ));
        } else {
          setOptions(stateSelect, [], t('No first-level data in source', 'पहले स्तर का डेटा उपलब्ध नहीं'));
          setManualVisible(el.stateManual, true, fallbackStateLabel);
          setManualVisible(el.districtManual, true, fallbackDistrictLabel);
          say(t(
            'First-level data is not available for this country in the current source. Manual entry is available.',
            'इस देश के लिए स्रोत में पहले स्तर का डेटा नहीं है। आप स्थान स्वयं लिख सकते हैं।'
          ));
        }
      } catch (error) {
        setOptions(stateSelect, [], t('Manual entry available', 'स्वयं लिख सकते हैं'));
        setManualVisible(el.stateManual, true, fallbackStateLabel);
        setManualVisible(el.districtManual, true, fallbackDistrictLabel);
        say(t(
          'The location directory is temporarily unavailable. Manual entry remains available; profile saving is not blocked.',
          'स्थान सूची अभी उपलब्ध नहीं है। आप स्थान स्वयं लिख सकते हैं; प्रोफाइल सेव करने में बाधा नहीं होगी।'
        ));
      }
    }

    try {
      countrySelect.disabled = false;
      setOptions(countrySelect, [], t('Loading countries…', 'देश लोड हो रहे हैं…'));
      const countries = await fetchJson(API + '/ALL/ADM0/');
      if (!Array.isArray(countries)) throw new Error('Country list unavailable');
      const clean = countries.map(meta => ({
        id: String(meta.boundaryISO || ''),
        name: String(meta.boundaryName || ''),
        meta
      })).filter(item => item.id && item.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      setOptions(countrySelect, clean, t('Choose a country', 'देश चुनें'));
      const manualOption = document.createElement('option');
      manualOption.value = '__manual__';
      manualOption.textContent = t('Not listed? Enter manually', 'सूची में नहीं? स्वयं लिखें');
      countrySelect.append(manualOption);
      const params = new URLSearchParams(window.location.search);
      const requestedCountry = (params.get('country') || '').trim().toLocaleLowerCase();
      if (requestedCountry) {
        const match = clean.find(item => item.id.toLocaleLowerCase() === requestedCountry ||
          item.name.toLocaleLowerCase() === requestedCountry);
        if (match) {
          countrySelect.value = match.id;
          await loadStates();
        } else {
          setManualVisible(el.countryManual, true, t('Enter country', 'देश लिखें'));
          if (el.countryManual) el.countryManual.value = params.get('country') || '';
          say(t(
            'That country is not listed in the current geographic source. Manual entry is available.',
            'यह देश वर्तमान स्थान सूची में नहीं है। आप देश स्वयं लिख सकते हैं।'
          ));
        }
      }
      countrySelect.addEventListener('change', () => {
        if (countrySelect.value === '__manual__') {
          selectedCountry = null;
          resetState(t('Manual entry selected', 'स्वयं स्थान दर्ज करें'));
          setManualVisible(el.countryManual, true, t('Enter country', 'देश लिखें'));
          setManualVisible(el.stateManual, true, fallbackStateLabel);
          setManualVisible(el.districtManual, true, fallbackDistrictLabel);
          say(t('Enter the country, state or province, and district or local area manually.', 'देश, राज्य / प्रांत और जिला / स्थानीय क्षेत्र स्वयं लिखें।'));
          return;
        }
        setManualVisible(el.countryManual, false);
        loadStates();
      });
      stateSelect.addEventListener('change', loadDistricts);
    } catch (error) {
      setOptions(countrySelect, [], t('Manual entry available', 'स्वयं लिख सकते हैं'));
      countrySelect.disabled = true;
      setManualVisible(el.countryManual, true, t('Enter country', 'देश लिखें'));
      setManualVisible(el.stateManual, true, fallbackStateLabel);
      setManualVisible(el.districtManual, true, fallbackDistrictLabel);
      say(t(
        'The global location source could not be reached. You can still enter your location manually.',
        'वैश्विक स्थान सूची से कनेक्शन नहीं हो पाया। आप स्थान स्वयं लिख सकते हैं।'
      ));
    }

    return {
      read() {
        const c = countrySelect.selectedOptions[0];
        const s = stateSelect.selectedOptions[0];
        const d = districtSelect.selectedOptions[0];
        return {
          country: c && c.value && c.value !== '__manual__' ? (c.dataset.name || c.textContent) : (el.countryManual ? el.countryManual.value.trim() : ''),
          countryIso3: c && c.value && c.value !== '__manual__' ? c.value : null,
          stateRegion: s && s.value ? (s.dataset.name || s.textContent) : (el.stateManual ? el.stateManual.value.trim() : ''),
          admin1Code: s && s.value ? s.value : null,
          admin2Region: d && d.value ? (d.dataset.name || d.textContent) : (el.districtManual ? el.districtManual.value.trim() : ''),
          admin2Code: d && d.value ? d.value : null
        };
      }
    };
  }

  window.AhirwarGeography = { bind };
})();