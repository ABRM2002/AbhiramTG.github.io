// triage-demo.js — "Triage this alert": a simulated walk through the SOAR playbook.
// Simulated sample data only. No network calls. Steps: ingest, normalise, enrich, classify, respond, notify, case.
// Uses the 4-tier notification logic: critical, clean file, containment, failed response.
// Keyboard operable; results are announced through an aria-live region. Reduced motion = instant.

const HASH = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";

const SCENARIOS = {
  brute: {
    alert: {
      source: "wazuh",
      agent: { name: "lab-win-01" },
      rule: { description: "Windows logon failure" },
      data: { win: { system: { eventID: "4625" }, eventdata: { ipAddress: "203.0.113.45", targetUserName: "svc-sample" } } },
    },
    ioc: { kind: "IP address", value: "203.0.113.45" },
    verdict: "malicious", label: "known-bad source (sample verdict)",
    response: null,
    tier: "critical", tierName: "CRITICAL",
    message: "[CRITICAL] Malicious source 203.0.113.45 behind repeated logon failures on lab-win-01.\nCase opened for analyst review.",
  },
  clean: {
    alert: {
      source: "wazuh",
      agent: { name: "lab-win-01" },
      rule: { description: "File added to the system" },
      syscheck: { path: "C:\\Users\\lab\\Downloads\\report.pdf", sha256_after: HASH },
    },
    ioc: { kind: "file hash", value: HASH.slice(0, 16) + "…" },
    verdict: "clean", label: "no malicious verdict (sample)",
    response: null,
    tier: "clean", tierName: "CLEAN FILE",
    message: "[CLEAN FILE] report.pdf on lab-win-01 checked: no malicious verdict.\nNo action needed.",
  },
  contain: {
    alert: {
      source: "wazuh",
      agent: { name: "lab-win-01" },
      rule: { description: "New process created" },
      data: { win: { system: { eventID: "4688" }, eventdata: { newProcessName: "C:\\Users\\lab\\AppData\\Local\\Temp\\update.exe", sha256: HASH } } },
    },
    ioc: { kind: "file hash", value: HASH.slice(0, 16) + "…" },
    verdict: "malicious", label: "malicious file (sample verdict)",
    response: { ok: true, text: "Containment action executed on lab-win-01 (simulated)" },
    tier: "containment", tierName: "CONTAINMENT",
    message: "[CONTAINMENT] update.exe on lab-win-01 flagged malicious and contained.\nCase updated with the action taken.",
  },
  failed: {
    alert: {
      source: "wazuh",
      agent: { name: "lab-win-01" },
      rule: { description: "Scheduled task created" },
      data: { win: { system: { eventID: "4698" }, eventdata: { taskName: "\\SampleUpdater", sha256: HASH } } },
    },
    ioc: { kind: "file hash", value: HASH.slice(0, 16) + "…" },
    verdict: "malicious", label: "malicious file (sample verdict)",
    response: { ok: false, text: "Containment did not complete: host unreachable (simulated)" },
    tier: "failed", tierName: "FAILED RESPONSE",
    message: "[FAILED RESPONSE] Containment on lab-win-01 did not complete.\nManual response needed.",
  },
};

const STEP_TITLES = ["Ingest alert", "Normalise", "Enrich", "Classify", "Respond", "Notify", "Open case"];

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function highlight(obj) {
  const raw = JSON.stringify(obj, null, 2).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return raw.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b-?\d+(\.\d+)?\b)/g, (m) => {
    const cls = /^"/.test(m) ? (/:$/.test(m) ? "tok-key" : "tok-str") : "tok-num";
    return `<span class="${cls}">${m}</span>`;
  });
}

function stepDetails(s) {
  const a = s.alert;
  const rule = a.rule.description;
  return [
    `Wazuh alert received: ${rule} on ${a.agent.name}`,
    `IOC extracted: ${s.ioc.kind} ${s.ioc.value}`,
    `Threat-intel lookup (simulated, no network call): ${s.verdict}`,
    `Classification: ${s.label}`,
    s.response ? s.response.text : "No automated action for this sample",
    `Tier: ${s.tierName}. Channels: Telegram bot and email`,
    "Case opened in DFIR-IRIS (simulated). Timeline entry added. Escalation path: L1 to L3",
  ];
}

function init() {
  const stepsEl = $("triage-steps");
  const jsonEl = $("triage-json");
  const resultEl = $("triage-result");
  const runBtn = $("triage-run");
  const resetBtn = $("triage-reset");
  if (!stepsEl || !jsonEl || !resultEl || !runBtn) return;
  let running = false;
  let runId = 0;

  const current = () => SCENARIOS[document.querySelector('input[name="scn"]:checked').value];

  function renderIdle() {
    runId++;
    running = false;
    runBtn.disabled = false;
    jsonEl.innerHTML = highlight(current().alert);
    stepsEl.innerHTML = "";
    STEP_TITLES.forEach((t, i) => {
      const li = document.createElement("li");
      li.className = "step";
      li.innerHTML = `<span class="n">${i + 1}</span><div><p class="t"></p><p class="d"></p></div>`;
      li.querySelector(".t").textContent = t;
      stepsEl.appendChild(li);
    });
    resultEl.textContent = "Pick a sample alert and press Run playbook.";
  }

  async function run() {
    if (running) return;
    running = true;
    runBtn.disabled = true;
    const my = ++runId;
    const s = current();
    const details = stepDetails(s);
    const items = [...stepsEl.children];
    items.forEach((li) => { li.className = "step"; li.querySelector(".d").textContent = ""; });
    resultEl.textContent = "Running playbook…";
    for (let i = 0; i < items.length; i++) {
      if (my !== runId) return;
      const li = items[i];
      const skipped = i === 4 && !s.response;
      li.classList.add(skipped ? "is-skipped" : "is-active");
      li.querySelector(".d").textContent = details[i];
      if (!reduced) await sleep(skipped ? 250 : 650);
      if (my !== runId) return;
      li.classList.remove("is-active");
      if (!skipped) li.classList.add("is-done");
      if (i === 4 && s.response && !s.response.ok) li.classList.add("is-failed");
    }
    const tier = document.createElement("span");
    tier.className = "tier";
    tier.dataset.tier = s.tier;
    tier.textContent = s.tierName;
    const msg = document.createElement("pre");
    msg.className = "msg";
    msg.textContent = s.message;
    const note = document.createElement("div");
    note.textContent = "Notification sent to the team (simulated). Simulated: sample data.";
    resultEl.replaceChildren(tier, note, msg);
    running = false;
    runBtn.disabled = false;
  }

  document.querySelectorAll('input[name="scn"]').forEach((r) => r.addEventListener("change", renderIdle));
  runBtn.addEventListener("click", run);
  resetBtn.addEventListener("click", renderIdle);
  renderIdle();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
