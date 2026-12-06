(function (global) {
  function normalize(s) {
    return String(s ?? "")
      .trim()
      .toLowerCase()
      .replace(/[_*: -]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const FIELD_MAP = {
    "first name": "given-name",
    "given name": "given-name",
    "last name": "family-name",
    "family name": "family-name",
    surname: "family-name",
    "full name": "name",
    name: "name",
    email: "email",
    "e mail": "email",
    "email address": "email",
    phone: "tel",
    "phone number": "tel",
    mobile: "tel",
    "mobile number": "tel",
    city: "address-level2",
    location: "address-level2",
    "current location": "address-level2",
    "current company": "organization",
    "current employer": "organization",
    company: "organization",
    employer: "organization",
    "job title": "organization-title",
    "current title": "organization-title",
    role: "organization-title",
    linkedin: "linkedin",
    "linkedin url": "linkedin",
    "linkedin profile": "linkedin",
    portfolio: "url",
    "portfolio url": "url",
    website: "url",
    "website url": "url",
    github: "url",
    "work authorization": "work-auth",
    "authorized to work": "work-auth",
    "legally authorized": "work-auth",
    "visa sponsorship": "sponsorship",
    "require sponsorship": "sponsorship",
    sponsorship: "sponsorship",
    "notice period": "notice-period",
    "current ctc": "current-ctc",
    "current salary": "current-ctc",
    "current compensation": "current-ctc",
    "expected ctc": "salary",
    "expected salary": "salary",
    "expected compensation": "salary",
    "desired salary": "salary",
    "willing to relocate": "relocate",
    relocate: "relocate",
  };

  function parseCustomAnswers(raw) {
    const answers = {};
    for (const row of String(raw ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)) {
      const split = row.indexOf("=");
      if (split < 1) return null;
      const question = normalize(row.slice(0, split));
      const answer = row.slice(split + 1).trim();
      answers[question] = answer;
      answers[question.replace(/\?+$/, "").trim()] = answer;
    }
    return answers;
  }

  function getCaption(input, doc = document) {
    const cloned = input.labels?.[0]?.cloneNode(true);
    cloned?.querySelectorAll("input,textarea,select").forEach((control) => control.remove());
    const labelledBy = (input.getAttribute("aria-labelledby") || "")
      .split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent || "")
      .join(" ");
    const groupLegend = input.closest("fieldset")?.querySelector("legend")?.textContent || "";
    const rowLabel =
      !cloned?.textContent && !labelledBy
        ? input.closest("[data-automation-id],.application-question,.field,.form-field")?.querySelector("label,h3,h4,.label")
            ?.textContent || ""
        : "";
    return normalize(
      cloned?.textContent ||
        labelledBy ||
        input.getAttribute("aria-label") ||
        input.placeholder ||
        rowLabel ||
        groupLegend ||
        input.name ||
        input.id
    );
  }

  function resolveFieldValue(label, input, details, custom) {
    const stripped = label.replace(/\?+$/, "").trim();
    const key = (input.autocomplete || "").split(" ").at(-1);
    const direct =
      custom[label] ||
      custom[stripped] ||
      details[key] ||
      details[FIELD_MAP[label]] ||
      details[FIELD_MAP[stripped]] ||
      details[label];

    if (direct && typeof direct === "string") return direct;
    if (/authorized to work|legally authorized|work authorization/.test(stripped) && details["work-auth"]) {
      return details["work-auth"];
    }
    if (/sponsor|visa/.test(stripped) && details["sponsorship"]) return details["sponsorship"];
    if (/notice period|when can you start|availability/.test(stripped) && details["notice-period"]) {
      return details["notice-period"];
    }
    if (/current (?:ctc|salary|compensation)/.test(stripped) && details["current-ctc"]) {
      return details["current-ctc"];
    }
    if (/expected (?:ctc|salary|compensation)|desired salary/.test(stripped) && details["salary"]) {
      return details["salary"];
    }
    if (/relocat/.test(stripped) && details["relocate"]) return details["relocate"];
    if (/cover letter/.test(stripped) && details["cover-letter"]) return details["cover-letter"];
    if (["email", "tel", "url"].includes(input.type) && details[input.type]) return details[input.type];
    return "";
  }

  function setNativeValue(element, value) {
    const proto =
      element.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : element.tagName === "TEXTAREA"
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function fillRadioGroups(doc, details, custom) {
    let filled = 0;
    const seenGroups = new Set();
    for (const radio of doc.querySelectorAll('input[type="radio"]')) {
      if (radio.disabled || !radio.getClientRects().length) continue;
      const groupName = radio.name;
      const groupRoot = radio.closest("fieldset,[role='radiogroup'],.application-question,.field");
      const groupKey = groupName || groupRoot;
      if (groupKey && seenGroups.has(groupKey)) continue;

      const radios = groupName
        ? [...doc.querySelectorAll(`input[type="radio"][name="${CSS.escape(groupName)}"]`)]
        : groupRoot
          ? [...groupRoot.querySelectorAll('input[type="radio"]')]
          : [radio];
      if (radios.some((r) => r.checked)) {
        if (groupKey) seenGroups.add(groupKey);
        continue;
      }

      const question = normalize(
        groupRoot?.querySelector("legend,h3,h4,.label,label")?.textContent ||
          groupRoot?.getAttribute("aria-label") ||
          groupName
      );
      const stripped = question.replace(/\?+$/, "").trim();
      const targetValue =
        custom[question] ||
        custom[stripped] ||
        details[FIELD_MAP[stripped]] ||
        (/sponsor|visa/.test(stripped) ? details["sponsorship"] : "") ||
        (/authorized|work auth/.test(stripped) ? details["work-auth"] : "") ||
        (/relocat/.test(stripped) ? details["relocate"] : "");

      if (!targetValue) continue;
      const targetNorm = normalize(targetValue);
      const match = radios.find((r) => {
        const optionText = normalize(r.labels?.[0]?.textContent || r.closest("label")?.textContent || r.value);
        return optionText === targetNorm || optionText.startsWith(targetNorm) || normalize(r.value) === targetNorm;
      });
      if (match) {
        match.click();
        match.dispatchEvent(new Event("change", { bubbles: true }));
        filled++;
        if (groupKey) seenGroups.add(groupKey);
      }
    }
    return filled;
  }

  function fillApplicationPage(details, customAnswers, attachmentFile, options = {}) {
    const doc = options.doc || document;
    const custom = customAnswers || {};
    let count = 0;
    const unansweredPrompts = [];

    for (const input of doc.querySelectorAll("input,textarea,select")) {
      if (input.value || input.disabled || input.readOnly || !input.getClientRects().length) continue;
      if (
        input.tagName === "INPUT" &&
        !["text", "email", "tel", "url", "search", "number", "date"].includes(input.type)
      ) {
        continue;
      }

      const label = getCaption(input, doc);
      if (!label || label === "answers") continue;
      let value = resolveFieldValue(label, input, details, custom);

      if ((!value || typeof value !== "string") && input.tagName === "TEXTAREA") {
        unansweredPrompts.push({
          question:
            input.labels?.[0]?.textContent?.trim() ||
            input.getAttribute("aria-label") ||
            input.placeholder ||
            input.name ||
            "Open-ended question",
          element: input,
        });
        continue;
      }

      if (!value || typeof value !== "string") continue;

      if (input.tagName === "SELECT") {
        const valueNorm = normalize(value);
        const option = [...input.options].find(
          (o) =>
            normalize(o.text) === valueNorm ||
            o.value === value ||
            (o.value && normalize(o.text).includes(valueNorm))
        );
        if (!option) continue;
        value = option.value;
      }

      setNativeValue(input, value);
      count++;
    }

    count += fillRadioGroups(doc, details, custom);

    if (attachmentFile && attachmentFile.data) {
      const candidates = [...doc.querySelectorAll('input[type="file"]')].filter(
        (el) => !el.disabled && !el.files.length
      );
      const input =
        candidates.find((el) =>
          /resume|curriculum vitae|\bcv\b/i.test(
            [
              el.name,
              el.id,
              el.getAttribute("aria-label"),
              el.labels?.[0]?.textContent,
              el.closest("label,fieldset,[role=group]")?.textContent,
            ].join(" ")
          )
        ) ||
        (candidates.length === 1 && (!candidates[0].accept || /pdf|doc/i.test(candidates[0].accept))
          ? candidates[0]
          : null);

      if (input) {
        const dt = new DataTransfer();
        const bytes = Uint8Array.from(atob(attachmentFile.data), (c) => c.charCodeAt(0));
        dt.items.add(new File([bytes], attachmentFile.name, { type: attachmentFile.type }));
        input.files = dt.files;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
        count++;
      }
    }

    return { count, unansweredPrompts };
  }

  function learnContactFields(doc = document) {
    const found = {};
    const allowed = new Set([
      "given-name",
      "family-name",
      "name",
      "email",
      "tel",
      "address-level2",
      "organization",
      "organization-title",
      "linkedin",
      "url",
      "work-auth",
      "sponsorship",
      "notice-period",
      "current-ctc",
      "salary",
      "relocate",
    ]);

    for (const input of doc.querySelectorAll("input")) {
      if (!["text", "email", "tel", "url", "number"].includes(input.type)) continue;
      if (!input.getClientRects().length || !input.value) continue;
      const label = getCaption(input, doc).replace(/\?+$/, "").trim();
      const auto = (input.autocomplete || "").split(" ").at(-1);
      const key = allowed.has(auto)
        ? auto
        : FIELD_MAP[label] || (["email", "tel", "url"].includes(input.type) ? input.type : "");
      if (allowed.has(key) && !found[key]) found[key] = input.value;
    }
    return found;
  }

  function findJobPostingJsonLd(doc = document) {
    for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const raw = JSON.parse(script.textContent || "");
        const nodes = Array.isArray(raw) ? raw : Array.isArray(raw["@graph"]) ? raw["@graph"] : [raw];
        const jp = nodes.find((n) => n && (n["@type"] === "JobPosting" || (Array.isArray(n["@type"]) && n["@type"].includes("JobPosting"))));
        if (jp) {
          return {
            title: String(jp.title || "").trim(),
            company: String(jp.hiringOrganization?.name || "").trim(),
            description: String(jp.description || "")
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim(),
          };
        }
      } catch {
        // Ignore malformed JSON-LD blocks.
      }
    }
    return null;
  }

  function extractJobContext(doc = document, loc = global.location) {
    const ld = findJobPostingJsonLd(doc);
    const h1 = doc.querySelector("h1")?.textContent?.trim() || "";
    const metaTitle =
      doc.querySelector('meta[property="og:title"]')?.getAttribute("content")?.trim() || doc.title || "";
    const title = ld?.title || h1 || metaTitle.split(/[-|·@]/)[0]?.trim() || "Open role";

    let company =
      ld?.company ||
      doc.querySelector('meta[property="og:site_name"]')?.getAttribute("content")?.trim() ||
      doc.querySelector('[data-qa="company-name"],.company-name,.posting-categories .location')?.textContent?.trim() ||
      "";
    if (!company && loc?.hostname) {
      const hostParts = loc.hostname.replace(/^www\./, "").split(".");
      if (loc.hostname.includes("lever.co") || loc.hostname.includes("greenhouse.io") || loc.hostname.includes("ashbyhq.com")) {
        company = loc.pathname.split("/").filter(Boolean)[0] || hostParts[0];
      } else {
        company = hostParts[0];
      }
    }
    company = company ? company.charAt(0).toUpperCase() + company.slice(1) : "Employer";

    const mainEl =
      doc.querySelector(
        '[data-qa="job-description"],.posting-page,.content,#content,article,main,[role="main"]'
      ) || doc.body;
    const description = (
      ld?.description ||
      String(mainEl?.innerText || mainEl?.textContent || "").replace(/\s+\n/g, "\n").trim()
    ).slice(0, 12000);

    return {
      title: title.slice(0, 160),
      company: company.slice(0, 160),
      url: loc?.href || "",
      description,
    };
  }

  global.ApplyPilotAutofill = {
    normalize,
    parseCustomAnswers,
    fillApplicationPage,
    learnContactFields,
    extractJobContext,
    setNativeValue,
  };
})(globalThis);
