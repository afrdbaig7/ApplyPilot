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
    "earliest start date": "start-date",
    "start date": "start-date",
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

  const ATS_SELECTOR_MAPS = {
    greenhouse: {
      first_name: "given-name",
      last_name: "family-name",
      "job_application[first_name]": "given-name",
      "job_application[last_name]": "family-name",
      "job_application[email]": "email",
      "job_application[phone]": "tel",
      "job_application[location]": "address-level2",
      "job_application_location": "address-level2",
    },
    lever: {
      name: "name",
      email: "email",
      phone: "tel",
      org: "organization",
      "urls[LinkedIn]": "linkedin",
      "urls[Portfolio]": "url",
      "urls[GitHub]": "url",
      comments: "cover-letter",
    },
    ashby: {
      _systemfield_name: "name",
      _systemfield_email: "email",
      _systemfield_phone: "tel",
      _systemfield_location: "address-level2",
    },
    workday: {
      legalNameSection_firstName: "given-name",
      legalNameSection_lastName: "family-name",
      "phone-number": "tel",
      addressSection_city: "address-level2",
      email: "email",
    },
    smartrecruiters: {
      firstName: "given-name",
      lastName: "family-name",
      email: "email",
      phoneNumber: "tel",
      city: "address-level2",
    },
    workable: {
      firstname: "given-name",
      lastname: "family-name",
      email: "email",
      phone: "tel",
      address: "address-level2",
      company: "organization",
    },
  };

  const SENSITIVE_EEO_RE =
    /\b(gender|sex|race|ethnicity|veteran|disability|hispanic|latino|sexual orientation|pronouns|demographic)\b/i;

  function detectAtsAdapter(doc = document, loc = global.location) {
    const host = String(loc?.hostname || "").toLowerCase();
    if (host.includes("greenhouse.io") || doc.querySelector("#application_form[action*='greenhouse'], #job_application_first_name")) {
      return "greenhouse";
    }
    if (host.includes("lever.co") || doc.querySelector("form.application-form, input[name='urls[LinkedIn]']")) {
      return "lever";
    }
    if (host.includes("ashbyhq.com") || doc.querySelector("[name='_systemfield_name'], [name='_systemfield_email']")) {
      return "ashby";
    }
    if (host.includes("myworkdayjobs.com") || doc.querySelector("[data-automation-id^='legalNameSection'], [data-automation-id='jobPostingHeader']")) {
      return "workday";
    }
    if (host.includes("smartrecruiters.com") || doc.querySelector("[data-test='apply-form'], oc-form")) {
      return "smartrecruiters";
    }
    if (host.includes("workable.com") || doc.querySelector("[data-ui='application-form'], input[name='firstname'][name]")) {
      return "workable";
    }
    return "generic";
  }

  function detectWorkdayUnsupportedStep(doc) {
    const stepText = [
      doc.querySelector("[data-automation-id='progressBar']")?.textContent || "",
      doc.querySelector("h2, [data-automation-id='pageHeaderTitle']")?.textContent || "",
    ].join(" ");
    if (/my experience|application questions|voluntary disclosures|self identify|review/i.test(stepText)) {
      if (!doc.querySelector("[data-automation-id='legalNameSection_firstName'], [data-automation-id='email']")) {
        return "Workday step beyond 'My Information' — review and complete this step directly rather than guessing.";
      }
    }
    return "";
  }

  // Recursively walk document and any open Shadow DOM trees (Group B6).
  function collectControlsDeep(root, selector) {
    const out = [];
    const seen = new Set();

    function walk(node) {
      if (!node || !node.querySelectorAll) return;
      for (const el of node.querySelectorAll(selector)) {
        if (!seen.has(el)) {
          seen.add(el);
          out.push(el);
        }
      }
      for (const el of node.querySelectorAll("*")) {
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    }

    walk(root);
    return out;
  }

  function getRootDoc(doc) {
    return doc && typeof doc.querySelectorAll === "function" ? doc : document;
  }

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

  function mergeCustomAnswers(customAnswersText, answerBankRows) {
    const base = parseCustomAnswers(customAnswersText || "") || {};
    if (Array.isArray(answerBankRows)) {
      for (const row of answerBankRows) {
        if (!row?.question || !row?.answer) continue;
        const norm = normalize(row.question);
        if (!base[norm]) base[norm] = row.answer;
        const stripped = norm.replace(/\?+$/, "").trim();
        if (!base[stripped]) base[stripped] = row.answer;
      }
    }
    return base;
  }

  function getCaption(input, doc = document) {
    const cloned = input.labels?.[0]?.cloneNode(true);
    cloned?.querySelectorAll("input,textarea,select").forEach((control) => control.remove());
    const labelledBy = (input.getAttribute("aria-labelledby") || "")
      .split(/\s+/)
      .map((id) => doc.getElementById?.(id)?.textContent || "")
      .join(" ");
    const groupLegend = input.closest("fieldset")?.querySelector("legend")?.textContent || "";
    const rowLabel =
      !cloned?.textContent && !labelledBy
        ? input.closest("[data-automation-id],.application-question,.field,.form-field,[data-ui]")?.querySelector(
            "label,h3,h4,.label,[data-automation-id='formLabel']",
          )?.textContent || ""
        : "";
    return normalize(
      cloned?.textContent ||
        labelledBy ||
        input.getAttribute("aria-label") ||
        input.placeholder ||
        rowLabel ||
        groupLegend ||
        input.getAttribute("data-automation-id") ||
        input.name ||
        input.id,
    );
  }

  function resolveFieldValueWithSource(label, input, details, custom, adapterId) {
    const stripped = label.replace(/\?+$/, "").trim();
    const key = (input.autocomplete || "").split(" ").at(-1);
    const adapterMap = ATS_SELECTOR_MAPS[adapterId] || {};
    const automationId = input.getAttribute("data-automation-id") || "";
    const mappedByAttr = adapterMap[input.name] || adapterMap[input.id] || adapterMap[automationId] || "";

    if (SENSITIVE_EEO_RE.test(stripped) && !custom[label] && !custom[stripped]) {
      return { value: "", source: "" };
    }

    if (custom[label]) return { value: custom[label], source: "answer_bank" };
    if (custom[stripped]) return { value: custom[stripped], source: "answer_bank" };

    // Handle split given/family name gracefully when only full `name` is saved or vice-versa.
    const effectiveDetails = { ...details };
    if (!effectiveDetails["given-name"] && effectiveDetails.name) {
      effectiveDetails["given-name"] = String(effectiveDetails.name).trim().split(/\s+/)[0] || "";
    }
    if (!effectiveDetails["family-name"] && effectiveDetails.name) {
      const parts = String(effectiveDetails.name).trim().split(/\s+/);
      if (parts.length > 1) effectiveDetails["family-name"] = parts.slice(1).join(" ");
    }
    if (!effectiveDetails.name && (effectiveDetails["given-name"] || effectiveDetails["family-name"])) {
      effectiveDetails.name = [effectiveDetails["given-name"], effectiveDetails["family-name"]].filter(Boolean).join(" ");
    }

    const directKey =
      (mappedByAttr && effectiveDetails[mappedByAttr] ? mappedByAttr : "") ||
      (effectiveDetails[key] ? key : "") ||
      (FIELD_MAP[label] && effectiveDetails[FIELD_MAP[label]] ? FIELD_MAP[label] : "") ||
      (FIELD_MAP[stripped] && effectiveDetails[FIELD_MAP[stripped]] ? FIELD_MAP[stripped] : "") ||
      (effectiveDetails[label] ? label : "");

    if (directKey && typeof effectiveDetails[directKey] === "string") {
      return { value: effectiveDetails[directKey], source: "profile" };
    }
    if (/authorized to work|legally authorized|work authorization/.test(stripped) && effectiveDetails["work-auth"]) {
      return { value: effectiveDetails["work-auth"], source: "profile" };
    }
    if (/sponsor|visa/.test(stripped) && effectiveDetails["sponsorship"]) {
      return { value: effectiveDetails["sponsorship"], source: "profile" };
    }
    if (/notice period|when can you start|availability|start date/.test(stripped)) {
      if (effectiveDetails["start-date"] && /start date/.test(stripped)) {
        return { value: effectiveDetails["start-date"], source: "profile" };
      }
      if (effectiveDetails["notice-period"]) {
        return { value: effectiveDetails["notice-period"], source: "profile" };
      }
    }
    if (/current (?:ctc|salary|compensation)/.test(stripped) && effectiveDetails["current-ctc"]) {
      return { value: effectiveDetails["current-ctc"], source: "profile" };
    }
    if (/expected (?:ctc|salary|compensation)|desired salary/.test(stripped) && effectiveDetails["salary"]) {
      return { value: effectiveDetails["salary"], source: "profile" };
    }
    if (/relocat/.test(stripped) && effectiveDetails["relocate"]) {
      return { value: effectiveDetails["relocate"], source: "profile" };
    }
    if (/cover letter/.test(stripped) && effectiveDetails["cover-letter"]) {
      return { value: effectiveDetails["cover-letter"], source: "profile" };
    }
    if (["email", "tel", "url"].includes(input.type) && effectiveDetails[input.type]) {
      return { value: effectiveDetails[input.type], source: "profile" };
    }
    return { value: "", source: "" };
  }

  function resolveFieldValue(label, input, details, custom) {
    return resolveFieldValueWithSource(label, input, details, custom, detectAtsAdapter(document, global.location)).value;
  }

  function setNativeValue(element, value) {
    const proto =
      element.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : element.tagName === "TEXTAREA"
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) {
      setter.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    element.dispatchEvent(new Event("blur", { bubbles: true }));

    // Framework custom combobox / typeahead support (React-Select, Workday typeahead, ARIA listboxes).
    const isCombobox =
      element.getAttribute("role") === "combobox" || element.getAttribute("aria-haspopup") === "listbox";
    if (isCombobox) {
      const valueNorm = normalize(value);
      const listId = element.getAttribute("aria-controls") || element.getAttribute("aria-owns");
      const rootDoc = element.ownerDocument || document;
      const listbox = listId ? rootDoc.getElementById(listId) : rootDoc.querySelector('[role="listbox"]');
      if (listbox) {
        const option = [...listbox.querySelectorAll('[role="option"], li')].find((o) =>
          normalize(o.textContent).includes(valueNorm),
        );
        if (option) option.click();
      }
    }
  }

  function isElementVisible(el) {
    if (!el || el.disabled) return false;
    return el.getClientRects().length > 0;
  }

  function collectProposals(details, customAnswers, attachmentFile, options = {}) {
    const doc = getRootDoc(options.doc || document);
    const loc = options.location || global.location;
    const adapterId = options.adapterId || detectAtsAdapter(doc, loc);
    const custom = Array.isArray(options.answerBank)
      ? mergeCustomAnswers(customAnswers, options.answerBank)
      : typeof customAnswers === "string"
        ? parseCustomAnswers(customAnswers) || {}
        : customAnswers || {};

    const unsupportedStepNotice = adapterId === "workday" ? detectWorkdayUnsupportedStep(doc) : "";
    const proposals = [];
    const unansweredPrompts = [];

    if (!unsupportedStepNotice) {
      const controls = collectControlsDeep(doc, "input,textarea,select");
      for (let i = 0; i < controls.length; i++) {
        const input = controls[i];
        if (input.value || input.disabled || input.readOnly || !isElementVisible(input)) continue;
        if (
          input.tagName === "INPUT" &&
          !["text", "email", "tel", "url", "search", "number", "date", "password"].includes(input.type)
        ) {
          continue;
        }
        // Do not auto-populate password fields unless user explicitly supplied one in custom map.
        if (input.type === "password") continue;

        const label = getCaption(input, doc);
        if (!label || label === "answers") continue;

        const resolved = resolveFieldValueWithSource(label, input, details || {}, custom, adapterId);
        let value = resolved.value;

        if ((!value || typeof value !== "string") && input.tagName === "TEXTAREA") {
          unansweredPrompts.push({
            id: `prompt_${i}`,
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
              (o.value && normalize(o.text).includes(valueNorm)),
          );
          if (!option) continue;
          value = option.value;
        }

        proposals.push({
          id: `field_${proposals.length + 1}`,
          kind: "input",
          label,
          value,
          source: resolved.source || "profile",
          skip: false,
          element: input,
        });
      }

      // Radio groups across normal & shadow roots.
      const seenGroups = new Set();
      for (const radio of collectControlsDeep(doc, 'input[type="radio"]')) {
        if (radio.disabled || !isElementVisible(radio)) continue;
        const groupName = radio.name;
        const groupRoot = radio.closest("fieldset,[role='radiogroup'],.application-question,.field");
        const groupKey = groupName || groupRoot;
        if (groupKey && seenGroups.has(groupKey)) continue;

        const radios = groupName
          ? collectControlsDeep(doc, `input[type="radio"][name="${CSS.escape(groupName)}"]`)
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
            groupName,
        );
        const stripped = question.replace(/\?+$/, "").trim();
        if (SENSITIVE_EEO_RE.test(stripped) && !custom[question] && !custom[stripped]) {
          if (groupKey) seenGroups.add(groupKey);
          continue;
        }

        const targetValue =
          custom[question] ||
          custom[stripped] ||
          details?.[FIELD_MAP[stripped]] ||
          (/sponsor|visa/.test(stripped) ? details?.["sponsorship"] : "") ||
          (/authorized|work auth/.test(stripped) ? details?.["work-auth"] : "") ||
          (/relocat/.test(stripped) ? details?.["relocate"] : "");

        if (!targetValue) continue;
        const targetNorm = normalize(targetValue);
        const match = radios.find((r) => {
          const optionText = normalize(r.labels?.[0]?.textContent || r.closest("label")?.textContent || r.value);
          return optionText === targetNorm || optionText.startsWith(targetNorm) || normalize(r.value) === targetNorm;
        });
        if (match) {
          proposals.push({
            id: `radio_${proposals.length + 1}`,
            kind: "radio",
            label: question || groupName || "Option",
            value: targetValue,
            source: custom[question] || custom[stripped] ? "answer_bank" : "profile",
            skip: false,
            element: match,
          });
          if (groupKey) seenGroups.add(groupKey);
        }
      }
    }

    const fileCandidates = collectControlsDeep(doc, 'input[type="file"]').filter(
      (el) => !el.disabled && !el.files?.length,
    );
    const resumeInput =
      fileCandidates.find((el) =>
        /resume|curriculum vitae|\bcv\b/i.test(
          [
            el.name,
            el.id,
            el.getAttribute("data-automation-id"),
            el.getAttribute("aria-label"),
            el.labels?.[0]?.textContent,
            el.closest("label,fieldset,[role=group]")?.textContent,
          ].join(" "),
        ),
      ) ||
      (fileCandidates.length === 1 && (!fileCandidates[0].accept || /pdf|doc/i.test(fileCandidates[0].accept))
        ? fileCandidates[0]
        : null);

    return {
      adapterId,
      unsupportedStepNotice,
      proposals,
      unansweredPrompts,
      resumeInput: Boolean(resumeInput),
      resumeElement: resumeInput,
    };
  }

  function applyProposals(proposals, resumeElement, attachmentFile, approvedMap) {
    let count = 0;
    let resumeUploadBlocked = false;

    for (const p of proposals) {
      if (p.skip) continue;
      if (approvedMap && approvedMap[p.id] && approvedMap[p.id].skip) continue;
      const finalValue = approvedMap?.[p.id]?.value ?? p.value;
      if (!finalValue) continue;

      if (p.kind === "radio") {
        p.element.click();
        p.element.dispatchEvent(new Event("change", { bubbles: true }));
        count++;
      } else {
        setNativeValue(p.element, finalValue);
        count++;
      }
    }

    if (resumeElement && attachmentFile?.data) {
      try {
        const dt = new DataTransfer();
        const bytes = Uint8Array.from(atob(attachmentFile.data), (c) => c.charCodeAt(0));
        dt.items.add(new File([bytes], attachmentFile.name, { type: attachmentFile.type }));
        resumeElement.files = dt.files;
        resumeElement.dispatchEvent(new Event("input", { bubbles: true }));
        resumeElement.dispatchEvent(new Event("change", { bubbles: true }));
        if (!resumeElement.files?.length) {
          resumeUploadBlocked = true;
        } else {
          count++;
        }
      } catch {
        resumeUploadBlocked = true;
      }
    }

    return { count, resumeUploadBlocked };
  }

  function buildReviewPlan(details, customAnswers, attachmentFile, options = {}) {
    const doc = getRootDoc(options.doc || document);
    const loc = options.location || global.location;
    const plan = collectProposals(details, customAnswers, attachmentFile, options);
    const job = extractJobContext(doc, loc);

    return {
      adapterId: plan.adapterId,
      unsupportedStepNotice: plan.unsupportedStepNotice,
      job,
      proposals: plan.proposals.map(({ id, kind, label, value, source, skip }) => ({
        id,
        kind,
        label,
        value,
        source,
        skip,
      })),
      unansweredPrompts: plan.unansweredPrompts.map((p) => ({ id: p.id, question: p.question })),
      hasResumeInput: plan.resumeInput,
      resumeName: attachmentFile?.name || "",
    };
  }

  function fillApplicationPage(details, customAnswers, attachmentFile, options = {}) {
    const plan = collectProposals(details, customAnswers, attachmentFile, options);
    const approvedMap = options.approvedMap || null;
    const { count, resumeUploadBlocked } = applyProposals(
      plan.proposals,
      plan.resumeElement,
      attachmentFile,
      approvedMap,
    );
    return {
      count,
      unansweredPrompts: plan.unansweredPrompts,
      adapterId: plan.adapterId,
      unsupportedStepNotice: plan.unsupportedStepNotice,
      resumeUploadBlocked,
    };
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
      "start-date",
      "current-ctc",
      "salary",
      "relocate",
    ]);

    for (const input of collectControlsDeep(doc, "input")) {
      if (!["text", "email", "tel", "url", "number"].includes(input.type)) continue;
      if (!isElementVisible(input) || !input.value) continue;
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
        const jp = nodes.find(
          (n) => n && (n["@type"] === "JobPosting" || (Array.isArray(n["@type"]) && n["@type"].includes("JobPosting"))),
        );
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
    const workdayTitle = doc.querySelector('[data-automation-id="jobPostingHeader"]')?.textContent?.trim() || "";
    const smartTitle = doc.querySelector('[data-test="job-title"], .job-title')?.textContent?.trim() || "";
    const workableTitle = doc.querySelector('[data-ui="job-title"]')?.textContent?.trim() || "";
    const h1 = doc.querySelector("h1")?.textContent?.trim() || "";
    const metaTitle =
      doc.querySelector('meta[property="og:title"]')?.getAttribute("content")?.trim() || doc.title || "";
    const title =
      ld?.title || workdayTitle || smartTitle || workableTitle || h1 || metaTitle.split(/[-|·@]/)[0]?.trim() || "Open role";

    let company =
      ld?.company ||
      doc.querySelector('meta[property="og:site_name"]')?.getAttribute("content")?.trim() ||
      doc.querySelector('[data-qa="company-name"],.company-name,[data-automation-id="companyName"]')?.textContent?.trim() ||
      "";
    if (!company && loc?.hostname) {
      const hostParts = loc.hostname.replace(/^www\./, "").split(".");
      if (
        loc.hostname.includes("lever.co") ||
        loc.hostname.includes("greenhouse.io") ||
        loc.hostname.includes("ashbyhq.com") ||
        loc.hostname.includes("workable.com") ||
        loc.hostname.includes("smartrecruiters.com")
      ) {
        company = loc.pathname.split("/").filter(Boolean)[0] || hostParts[0];
      } else {
        company = hostParts[0];
      }
    }
    company = company ? company.charAt(0).toUpperCase() + company.slice(1) : "Employer";

    const mainEl =
      doc.querySelector(
        '[data-automation-id="jobPostingDescription"],[data-qa="job-description"],.posting-page,.content,#content,article,main,[role="main"]',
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
    mergeCustomAnswers,
    detectAtsAdapter,
    collectControlsDeep,
    buildReviewPlan,
    fillApplicationPage,
    learnContactFields,
    extractJobContext,
    setNativeValue,
  };
})(globalThis);
