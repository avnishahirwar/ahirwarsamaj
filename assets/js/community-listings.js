/* Public, consent-reviewed community listings for Ahirwar Samaj.
 * Reads only published event and directory rows exposed by Supabase RLS.
 * Uses textContent/createElement throughout; database content is never inserted as HTML.
 */
(() => {
  "use strict";
  const root = document.querySelector("[data-community-listings]");
  if (!root) return;

  const language = document.documentElement.lang === "hi" ? "hi" : "en";
  const kind = root.dataset.communityListings;
  const copy = language === "hi" ? {
    loading: "प्रकाशित जानकारी लोड हो रही है…",
    emptyEvents: "अभी कोई सत्यापित कार्यक्रम प्रकाशित नहीं है।",
    emptyDirectory: "अभी कोई सत्यापित सामुदायिक संस्था या संसाधन प्रकाशित नहीं है।",
    unavailable: "सूची लोड नहीं हो सकी। कृपया कुछ देर बाद पुनः प्रयास करें।",
    date: "तारीख",
    location: "स्थान",
    verified: "सत्यापित",
    visit: "वेबसाइट खोलें"
  } : {
    loading: "Loading published community listings…",
    emptyEvents: "No verified community events have been published yet.",
    emptyDirectory: "No verified community organisations or resources have been published yet.",
    unavailable: "Listings could not be loaded. Please try again later.",
    date: "Date",
    location: "Location",
    verified: "Verified",
    visit: "Visit website"
  };

  const node = (tag, value, className) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined && value !== null && String(value).trim()) {
      element.textContent = String(value);
    }
    return element;
  };

  function showMessage(message) {
    root.replaceChildren(node("p", message, "muted"));
  }

  function safeWebsite(value) {
    const raw = String(value || "").trim();
    if (!/^https?:\/\//i.test(raw)) return null;
    try {
      const url = new URL(raw);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(date);
    } catch {
      return date.toISOString();
    }
  }

  function renderEvent(item) {
    const card = node("article", undefined, "card listing-card");
    card.append(node("h2", item.title));
    if (item.summary) card.append(node("p", item.summary));
    const meta = node("div", undefined, "listing-meta muted");
    const when = formatDate(item.starts_at);
    if (when) meta.append(node("span", copy.date + ": " + when));
    if (item.location) meta.append(node("span", copy.location + ": " + item.location));
    if (meta.childNodes.length) card.append(meta);
    root.append(card);
  }

  function renderDirectory(item) {
    const card = node("article", undefined, "card listing-card");
    card.append(node("h2", item.name));
    if (item.category) card.append(node("p", item.category, "listing-category"));
    if (item.description) card.append(node("p", item.description));
    const location = [item.city, item.region, item.country].filter(Boolean).join(", ");
    if (location) card.append(node("p", copy.location + ": " + location, "muted"));
    if (item.verified) card.append(node("span", copy.verified, "listing-badge"));
    const website = safeWebsite(item.website);
    if (website) {
      const link = node("a", copy.visit);
      link.href = website;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
    }
    root.append(card);
  }

  async function load() {
    showMessage(copy.loading);
    const cfg = window.AHIRWAR_SUPABASE || {};
    if (!window.supabase || !cfg.url || !cfg.publishableKey) {
      showMessage(copy.unavailable);
      return;
    }

    try {
      const client = window.supabase.createClient(cfg.url, cfg.publishableKey);
      let query;
      if (kind === "events") {
        query = client.from("community_events")
          .select("id,title,summary,location,starts_at,language")
          .eq("published", true)
          .eq("language", language)
          .order("starts_at", { ascending: true, nullsFirst: false })
          .limit(50);
      } else if (kind === "directory") {
        query = client.from("community_directory")
          .select("id,name,category,country,region,city,website,description,verified")
          .eq("published", true)
          .order("name", { ascending: true })
          .limit(100);
      } else {
        return;
      }

      const { data, error } = await query;
      if (error) throw error;
      root.replaceChildren();
      if (!Array.isArray(data) || data.length === 0) {
        showMessage(kind === "events" ? copy.emptyEvents : copy.emptyDirectory);
        return;
      }
      data.forEach(kind === "events" ? renderEvent : renderDirectory);
    } catch {
      showMessage(copy.unavailable);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load, { once: true });
  } else {
    load();
  }
})();
