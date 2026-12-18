/* Global location selector using geoBoundaries public administrative metadata.
   Data are loaded only when a country is selected; no paid geocoding API is used.
   Per-country sources, administrative labels and available levels can differ. */
(() => {
  'use strict';
  const API = 'https://www.geoboundaries.org/api/current/gbOpen';
  const memo = new Map();

  async function fetchJson(url) {
    if (memo.has(url)) return memo.get(url);
    const pending = fetch(url, {
      mode: 'cors',
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    }).then(response => {
      if (!response.ok) throw new Error('Location source returned HTTP ' + response.status);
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
    if (placeholder) input.placeholder = placeholder;
  }

  function labelFor(meta, fallback) {
    const label = meta && typeof meta.boundaryCanonical === 'string'
      ? meta.boundaryCanonical.trim() : '';
    return label || fallback;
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
      setOptions(stateSelect, [], placeholder || 'Choose a country first');
      setOptions(districtSelect, [], 'Choose a state or region first');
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
      setOptions(districtSelect, [], 'Loading local areas…');
      districtSelect.disabled = true;
      setManualVisible(el.districtManual, false);
      if (!selectedCountry || !selectedState) {
        setOptions(districtSelect, [], 'Choose a state or region first');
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
          setOptions(districtSelect, linked, 'Choose ' + labelFor(layer.meta, 'district / county'));
          districtSelect.disabled = false;
          if (el.districtLabel) el.districtLabel.textContent =
            labelFor(layer.meta, 'District / county / local area');
          say('Location names are supplied by geoBoundaries. Local source, year and administrative labels vary by country.');
        } else {
          setOptions(districtSelect, [], 'Not available for this region');
          setManualVisible(el.districtManual, true, 'Enter district / county / local area');
          say('The selected country or region has no linked second-level data in the current source. You can enter the local area manually.');
        }
      } catch (error) {
        setOptions(districtSelect, [], 'Manual entry available');
        setManualVisible(el.districtManual, true, 'Enter district / county / local area');
        say('The location directory is temporarily unavailable. Manual entry remains available; profile saving is not blocked.');
      }
    }

    async function loadStates() {
      selectedState = null;
      selectedDistrict = null;
      const option = countrySelect.selectedOptions[0];
      selectedCountry = option && option.value
        ? { iso3: option.value, name: option.dataset.name || option.textContent }
        : null;
      resetState('Loading states / regions…');
      if (el.stateLabel) el.stateLabel.textContent = 'State / province / region';
      if (el.districtLabel) el.districtLabel.textContent = 'District / county / local area';
      if (!selectedCountry) {
        resetState('Choose a country first');
        return;
      }
      try {
        const layer = await getLayer(selectedCountry.iso3, 1);
        if (layer.items.length) {
          setOptions(stateSelect, layer.items, 'Choose ' + labelFor(layer.meta, 'state / region'));
          stateSelect.disabled = false;
          if (el.stateLabel) el.stateLabel.textContent = labelFor(layer.meta, 'State / province / region');
          say('Choose a state or region to load its districts or equivalent local areas.');
        } else {
          setOptions(stateSelect, [], 'No first-level data in source');
          setManualVisible(el.stateManual, true, 'Enter state / province / region');
          setManualVisible(el.districtManual, true, 'Enter district / county / local area');
          say('First-level data is not available for this country in the current source. Manual location entry is available.');
        }
      } catch (error) {
        setOptions(stateSelect, [], 'Manual entry available');
        setManualVisible(el.stateManual, true, 'Enter state / province / region');
        setManualVisible(el.districtManual, true, 'Enter district / county / local area');
        say('The location directory is temporarily unavailable. Manual entry remains available; profile saving is not blocked.');
      }
    }

    try {
      setOptions(countrySelect, [], 'Loading countries…');
      const countries = await fetchJson(API + '/ALL/ADM0/');
      if (!Array.isArray(countries)) throw new Error('Country list is unavailable');
      const clean = countries.map(meta => ({
        id: String(meta.boundaryISO || ''),
        name: String(meta.boundaryName || ''),
        meta
      })).filter(item => item.id && item.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      setOptions(countrySelect, clean, 'Choose a country');
      const params = new URLSearchParams(window.location.search);
      const requestedCountry = (params.get('country') || '').trim().toLocaleLowerCase();
      if (requestedCountry) {
        const match = clean.find(item => item.id.toLocaleLowerCase() === requestedCountry ||
          item.name.toLocaleLowerCase() === requestedCountry);
        if (match) {
          countrySelect.value = match.id;
          await loadStates();
        } else {
          setManualVisible(el.countryManual, true, 'Enter country');
          if (el.countryManual) el.countryManual.value = params.get('country') || '';
          say('That country is not listed in the current geographic source. Manual entry is available.');
        }
      }
      countrySelect.addEventListener('change', loadStates);
      stateSelect.addEventListener('change', loadDistricts);
    } catch (error) {
      setOptions(countrySelect, [], 'Manual entry available');
      countrySelect.disabled = true;
      setManualVisible(el.countryManual, true, 'Enter country');
      setManualVisible(el.stateManual, true, 'Enter state / province / region');
      setManualVisible(el.districtManual, true, 'Enter district / county / local area');
      say('The global location source could not be reached. You can still enter your location manually.');
    }

    return {
      read() {
        const c = countrySelect.selectedOptions[0];
        const s = stateSelect.selectedOptions[0];
        const d = districtSelect.selectedOptions[0];
        return {
          country: c && c.value ? (c.dataset.name || c.textContent) : (el.countryManual ? el.countryManual.value.trim() : ''),
          countryIso3: c && c.value ? c.value : null,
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