#!/usr/bin/env node
// THROWAWAY SPIKE — appends architect deep-dive sections to the real brief HTML.
// Does not modify the shipped plugin. Reads brief .md for data, wraps the real .html.
// Usage: node deep-report.mjs <brief-dir> <slug>
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [dir, slug] = process.argv.slice(2);
if (!dir || !slug) { console.error("usage: deep-report.mjs <brief-dir> <slug>"); process.exit(1); }
const md = readFileSync(resolve(dir, `${slug}-solution-brief.md`), "utf8");
const realHtml = readFileSync(resolve(dir, `${slug}-solution-brief.html`), "utf8");

// ---------- helpers ----------
const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const TOSRC = `<span class="tosrc">to&nbsp;source</span>`;

function diagram() {
  const m = md.match(/```architecture_diagram\s*([\s\S]*?)```/);
  if (!m) return {};
  try { return JSON.parse(m[1]); } catch { return {}; }
}
const D = diagram();
const title = (md.match(/^#\s+(.+)$/m) || [,"Solution"])[1].trim();

// collect all component tiles with their layer
function tiles() {
  const out = [];
  const push = (arr, layer, group) => (arr||[]).forEach(e => {
    const o = typeof e === "string" ? {name:e} : e;
    out.push({ ...o, layer, group });
  });
  push(D.ux?.components, "User Experience", "ux");
  push(D.process?.agents, "Process", "agent");
  push(D.process?.assistants, "Process", "assistant");
  push(D.process?.services, "Process", "service");
  push(D.process?.mcp, "Process", "mcp");
  push(D.foundation?.ai, "Foundation", "ai");
  push(D.foundation?.data, "Foundation", "data");
  push(D.platform?.components, "Platform", "platform");
  return out;
}
const T = tiles();

// ---------- Section 1: Build vs Reuse (three-layer IA: Reuse / Build / Experience) ----------
function buildVsReuse() {
  // Discovery Center link map from the "Existing SAP & Partner Capabilities" list.
  const capLinks = {};
  for (const m of md.matchAll(/^\s*\d+\.\s*\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gm)) {
    capLinks[m[1].trim().toLowerCase()] = m[2];
  }
  const linkFor = name => {
    const k = name.trim().toLowerCase();
    if (capLinks[k]) return capLinks[k];
    const hit = Object.keys(capLinks).find(c => c.includes(k) || k.includes(c));
    return hit ? capLinks[hit] : null;
  };

  // Classify tiles into the three layers.
  const isReuse = t => /reuse|extend/i.test(t.status||"");
  const isExperience = t => t.type === "joule" || (t.group === "ux");
  const reuse = T.filter(t => isReuse(t) && !isExperience(t));
  const experience = T.filter(isExperience);
  // Net-new engineering = custom agents + proposed MCP servers. Business services/APIs are
  // existing released interfaces being consumed, so they do NOT count as net-new build.
  const build = T.filter(t => !isReuse(t) && !isExperience(t) &&
    ((t.type === "custom") || t.group === "mcp" || (t.group==="agent" && /custom|proposed/i.test(t.status||""))));

  // Action verb — derived from existing status only; never invented (brief constraint #7).
  const actionOf = t => {
    const s = (t.status||"").toLowerCase();
    if (s.includes("extend")) return "Extend";
    if (s.includes("reuse")) return "Reuse";
    return null;
  };

  const sep = `<div class="row-sep"></div>`;

  // ⚠️ SPIKE PLACEHOLDER DATA — illustrative only, NOT grounded in brief/catalogue.
  // Exists so we can see the intended "what to change to adopt" layout. Replace with real
  // catalogue/data fields when the template + data are wired up.
  const SAMPLE_ADOPT = {
    "default": {
      role: null,
      adopt: ["Validate entitlement & availability in your landscape", "Configure the landscape connection and authorization", "Confirm the agent's scope matches this use case"],
      extend: {status: "conditional", text: "Extend only if a capability gap is confirmed after evaluation."}
    },
    "equipment insights agent": {
      role: "Surfaces asset-health signals and anomaly insight to feed the dispatch decision.",
      adopt: ["Validate entitlement for Asset Operations (AD.3.3)", "Connect it to the asset/equipment master and sensor-derived condition data", "Map its insight output to the Dispatch Optimization Agent's inputs"],
      extend: {status: "none", text: "Consumed as-is for asset-health insight."}
    },
    "maintenance request initiation agent": {
      role: "Initiates maintenance requests from a confirmed need.",
      adopt: ["Validate entitlement for Asset Operations (AD.3.3)", "Confirm the request types and routing match your maintenance process", "Wire it downstream of the dispatch/maintenance decision"],
      extend: {status: "conditional", text: "Extend request templates only if the process needs types not currently covered."}
    },
    "asset operations assistant": {
      role: "Domain Joule surface for asset-operations roles.",
      adopt: ["Validate entitlement for Autonomous SCM (AD.3)", "Enable it as the domain Joule surface for the dispatcher/planner", "Confirm it can invoke the custom dispatch agent"],
      extend: {status: "required", text: "Extend with a skill that triggers the custom Dispatch Optimization Agent."}
    }
  };
  const SAMPLE_BUILD = {
    "default": { caps: ["Core reasoning/logic for this responsibility"], output: "Prepared recommendation for human review." },
    "dispatch optimization agent": {
      caps: ["Ingest open work orders, technician skills, location, live traffic", "Constraint-based schedule optimization", "Explain the ranking so a dispatcher can judge it"],
      output: "A ranked, explained schedule proposal for dispatcher approval."
    },
    "field service mcp server": {
      caps: ["Expose work orders, technician skills and asset-health as governed MCP tools", "Enforce read scope and approval-gated writes", "Mediate between agents and field-service systems"],
      output: "A controlled tool surface; schedule commits only after explicit approval."
    }
  };
  const sampleAdopt = n => SAMPLE_ADOPT[n.trim().toLowerCase()] || SAMPLE_ADOPT.default;
  const sampleBuild = n => SAMPLE_BUILD[n.trim().toLowerCase()] || SAMPLE_BUILD.default;

  // Small inline SVGs (no new dependency). Status chip icons + per-component glyphs.
  const ICN = {
    check: `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4.8 8.2l2 2 4-4.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    warn:  `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.4v4.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="11.2" r=".9" fill="currentColor"/></svg>`,
    info:  `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.8" r=".9" fill="currentColor"/></svg>`,
    monitor:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4M6 10l2.5 2.5L11 8l2 3 2-2"/></svg>`,
    wrench:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6a3.5 3.5 0 0 0-4.6 4.3L4 16.7 7.3 20l6.4-6.4A3.5 3.5 0 0 0 18 9l-2 2-2-2 2-2a3.5 3.5 0 0 0-1-1z"/></svg>`,
    layers:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/></svg>`,
    agent:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="2.5"/><path d="M12 7V4M9 12h.01M15 12h.01M9 16h6"/></svg>`,
    server:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>`,
    chat:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-4 3v-3H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l1.8 4.9L18.6 10l-4.8 1.1L12 16l-1.8-4.9L5.4 10l4.8-1.1z"/></svg>`
  };
  // Pick a glyph by keyword rule (SPIKE: real version needs an icon field, not inference).
  const glyphFor = t => {
    const n = t.name.toLowerCase();
    if (/joule|assistant|chat|conversation/.test(n)) return ICN.chat;
    if (/fiori|app|ui|surface|experience/.test(n)) return ICN.monitor;
    if (/mcp|server|gateway|api/.test(n)) return ICN.server;
    if (/insight|monitor|equipment|analy|predict/.test(n)) return ICN.monitor;
    if (/maintenance|request|repair|order|dispatch|schedul/.test(n)) return ICN.wrench;
    if (/agent/.test(n)) return ICN.agent;
    if (/operations|platform|data/.test(n)) return ICN.layers;
    return ICN.agent;
  };

  const EXT = {
    none:        {label: "Not required", cls: "ext-none", icon: ICN.check},
    conditional: {label: "Conditional",  cls: "ext-cond", icon: ICN.warn},
    required:    {label: "Required",     cls: "ext-req",  icon: ICN.info}
  };

  const reuseRow = t => {
    const url = linkFor(t.name);
    const act = actionOf(t);
    const s = sampleAdopt(t.name);
    const ext = EXT[s.extend?.status] || null;
    return `<div class="rentry">
      <div class="rhead">
        <span class="ricon">${glyphFor(t)}</span>
        <div class="rhead-l">
          <div class="rtitle"><span class="entry-name">${esc(t.name)}</span>${act ? `<span class="action action-reuse">${esc(act)}</span>` : `<span class="tosrc">action to source</span>`}</div>
          <div class="rref">${esc(t.note || "")}</div>
        </div>
        <div class="rhead-r">${url ? `<a class="dc-link" href="${esc(url)}" target="_blank" rel="noopener">SAP Discovery Center <span class="xo">↗</span></a>` : `<span class="tosrc">link to source</span>`}</div>
      </div>
      <div class="detail">
        ${s.role ? `<div class="detail-row"><span class="dkey">Role</span><span class="dval">${esc(s.role)}</span></div>` : ""}
        <div class="detail-row"><span class="dkey">To adopt</span><span class="dval"><ol class="steps">${s.adopt.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></span></div>
        <div class="detail-row"><span class="dkey">Extension</span><span class="dval">${ext?`<span class="extchip ${ext.cls}">${ext.icon}${ext.label}</span> `:""}<span class="exttext">${esc(s.extend?.text||"")}</span></span></div>
      </div>
    </div>`;
  };

  const buildRow = t => {
    const s = sampleBuild(t.name);
    return `<div class="rentry">
      <div class="rhead">
        <span class="ricon ricon-build">${glyphFor(t)}</span>
        <div class="rhead-l">
          <div class="rtitle"><span class="entry-name">${esc(t.name)}</span><span class="action action-build">Build</span></div>
          <div class="rref">${esc(t.note || "")}</div>
        </div>
        <div class="rhead-r"></div>
      </div>
      <div class="detail">
        <div class="detail-row"><span class="dkey">Capabilities</span><span class="dval"><ol class="steps">${s.caps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></span></div>
        <div class="detail-row"><span class="dkey">Output</span><span class="dval">${esc(s.output)}</span></div>
      </div>
    </div>`;
  };

  const expRow = t => `<div class="rentry">
      <div class="rhead">
        <span class="ricon ricon-exp">${glyphFor(t)}</span>
        <div class="rhead-l">
          <div class="rtitle"><span class="entry-name">${esc(t.name)}</span><span class="action action-exp">Experience</span></div>
          <div class="rref">${esc(t.note || "")}</div>
        </div>
        <div class="rhead-r"></div>
      </div>
    </div>`;

  const block = (num, key, label, rows, hint, rowSep=sep) => `
    <section class="bvr-block bvr-${key}">
      <div class="bvr-head"><span class="bvr-num">${num}</span><span class="bvr-label">${label}</span><span class="bvr-count">${rows.length}</span></div>
      <p class="bvr-hint">${hint}</p>
      <div class="bvr-rows">${rows.length ? rows.join(rowSep) : '<div class="entry empty">None in this design.</div>'}</div>
    </section>`;

  return `
  <h2 id="build-reuse">Build vs. Reuse</h2>
  <p class="explain">Identify which capabilities already exist in SAP, what should be extended, and where net-new engineering is required.</p>
  <span class="sample-note">⚠ Adoption / capability detail below is sample placeholder data for this spike — not yet wired to real catalogue fields.</span>
  <div class="bvr-summary">
    <span><b>${reuse.length}</b> existing to reuse</span>
    <span><b>${build.length}</b> net-new to build</span>
    <span><b>${experience.length}</b> experience layer</span>
  </div>
  ${block("01","reuse","Reuse — existing SAP capabilities", reuse.map(reuseRow), "Already available in the SAP ecosystem — adopt or extend rather than rebuild. Each links to its SAP Discovery Center page to validate availability in your landscape.", `<div class="comp-sep"></div>`)}
  ${block("02","build","Build — net-new engineering", build.map(buildRow), "Functionality not covered by existing SAP capabilities — engineered specifically for this solution.", `<div class="comp-sep"></div>`)}
  ${block("03","exp","Experience — user interaction layer", experience.map(expRow), "How users engage with the solution. Not backend engineering — the surface through which people act.")}`;
}

// ---------- Section 2: Validation Checklist ----------
function checklist() {
  // strip markdown emphasis markers so items read as plain text
  const demd = s => s.replace(/\*\*(.+?)\*\*/g,"$1").replace(/(^|\s)\*(\S.*?\S)\*(?=\s|$)/g,"$1$2").replace(/\*\*/g,"");
  // Grounded normalization only: tidy casing/punctuation/whitespace. No invented wording.
  const polish = s => {
    let t = demd(s).replace(/\s+/g," ").trim();
    // "Needs source validation against X" -> "Verify X" (mechanical lead-in swap, same meaning)
    t = t.replace(/^needs source validation (against |for )?/i, "Verify ");
    t = t.replace(/\s*—\s*/g, " — ");            // normalize em-dash spacing
    if (t) t = t[0].toUpperCase() + t.slice(1);   // capitalize first letter
    t = t.replace(/[.;,]+$/,"");                   // drop trailing punctuation...
    return t + ".";                                // ...then one consistent period
  };
  // --- EXTRACTION (unchanged): open items + To-confirm + needs-source-validation ---
  const layers = ["User Experience Layer","Process Layer","Foundation Layer","Platform Layer"];
  const items = [];
  for (const L of layers) {
    const re = new RegExp(`###\\s+${L}[\\s\\S]*?(?=\\n###|\\n---|$)`);
    const block = (md.match(re)||[])[0] || "";
    const oi = block.match(/\*\*Open items:\*\*\s*(.+)/);
    if (oi) oi[1].split(/;/).map(s=>s.trim()).filter(Boolean).forEach(s=>items.push({layer:L.replace(" Layer",""), text:polish(s)}));
  }
  T.filter(t=>/to confirm/i.test(t.status||"")).forEach(t=>items.push({layer:t.layer, text:polish(`Confirm ${t.name}${t.note?` — ${t.note}`:""}`)}));
  (md.match(/Needs source validation[^.)]*/gi)||[]).forEach(s=>items.push({layer:"Cross-cutting", text:polish(s)}));

  const byLayer = {};
  items.forEach(i => { (byLayer[i.layer] ||= []); if(!byLayer[i.layer].includes(i.text)) byLayer[i.layer].push(i.text); });
  const total = Object.values(byLayer).reduce((n,xs)=>n+xs.length,0);

  // --- PRESENTATION map (fixed order, presentation-level subtitles + Lucide-style icons) ---
  const svg = p => `<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const CAT = {
    "User Experience": {sub:"Validate the user-facing capabilities and entitlements.", cls:"c-ux",
      icon: svg(`<path d="M16 19a4 4 0 0 0-8 0"/><circle cx="12" cy="9" r="3"/><path d="M5.5 18.5a3 3 0 0 1 4-2.5M18.5 18.5a3 3 0 0 0-4-2.5"/>`)},
    "Process": {sub:"Validate process integrations and orchestration needs.", cls:"c-proc",
      icon: svg(`<circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M12 7.2v3M10.3 12l-2.6 4M13.7 12l2.6 4"/>`)},
    "Foundation": {sub:"Validate data sources, models and AI foundation services.", cls:"c-fnd",
      icon: svg(`<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/>`)},
    "Platform": {sub:"Confirm the target runtime, identity and platform services.", cls:"c-plat",
      icon: svg(`<path d="M6.5 18a4 4 0 0 1-.5-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 0 1 18 18z"/>`)},
    "Cross-cutting": {sub:"Validate sources and key cross-solution dependencies.", cls:"c-cross",
      icon: svg(`<path d="M12 3l7 3v5c0 4-3 6.5-7 8-4-1.5-7-4-7-8V6z"/><path d="M9.2 11.8l2 2 3.6-4"/>`)},
  };
  const order = ["User Experience","Process","Foundation","Platform","Cross-cutting"];

  if (!total) {
    return `<h2 id="validation" class="vc-h2">Validation Checklist <span class="vc-badge">Before detailed design</span></h2>
      <p class="explain">No outstanding validation items identified.</p>`;
  }

  let gid = 0;
  const rows = order.filter(c=>byLayer[c]&&byLayer[c].length).map(cat => {
    const meta = CAT[cat];
    const tasks = byLayer[cat].map(txt => {
      const id = `vc-${++gid}`;
      return `<label class="vc-task" for="${id}"><input type="checkbox" id="${id}" class="vc-cb" data-cat="${esc(cat)}"><span class="vc-box" aria-hidden="true"></span><span class="vc-txt">${esc(txt)}</span></label>`;
    }).join("");
    return `<div class="vc-row ${meta.cls}">
      <div class="vc-cat">
        <span class="vc-icon">${meta.icon}</span>
        <div><div class="vc-cat-title">${esc(cat)}</div><div class="vc-cat-sub">${esc(meta.sub)}</div>
        <div class="vc-cat-count" data-cat-count="${esc(cat)}">0 of ${byLayer[cat].length} completed</div></div>
      </div>
      <div class="vc-tasks">${tasks}</div>
    </div>`;
  }).join("");

  return `
  <div class="vc-head">
    <div>
      <h2 id="validation" class="vc-h2">Validation Checklist <span class="vc-badge">Before detailed design</span></h2>
      <p class="explain">Confirm these open items and assumptions against your SAP landscape and the latest documentation before proceeding to detailed design.</p>
    </div>
    <div class="vc-summary">
      <div class="vc-sum-txt"><b>${total} items</b><span class="vc-sum-sep">|</span><span data-vc-done>0 of ${total} completed</span></div>
      <svg class="vc-ring" width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="#E5E7EB" stroke-width="4"/><circle class="vc-ring-fg" cx="22" cy="22" r="18" fill="none" stroke="#2876B8" stroke-width="4" stroke-linecap="round" stroke-dasharray="113.1" stroke-dashoffset="113.1" transform="rotate(-90 22 22)"/></svg>
    </div>
  </div>
  <div class="vc-done-banner" data-vc-banner hidden>✓ All validation items marked as addressed. This records your review — it does not auto-verify the architecture.</div>
  <div class="vc-container">${rows}</div>
  <script>(function(){
    var root=document.currentScript.closest('body')||document;
    var cbs=[].slice.call(root.querySelectorAll('.vc-cb'));
    var total=cbs.length, C=2*Math.PI*18;
    var ring=root.querySelector('.vc-ring-fg'), doneTxt=root.querySelector('[data-vc-done]'), banner=root.querySelector('[data-vc-banner]');
    var KEY='vc-'+location.pathname;
    var saved={}; try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
    function update(){
      var done=cbs.filter(function(c){return c.checked}).length;
      if(doneTxt) doneTxt.textContent=done+' of '+total+' completed';
      if(ring) ring.style.strokeDashoffset=(C*(1-(total?done/total:0))).toFixed(1);
      if(banner) banner.hidden = !(total&&done===total);
      // per-category counts
      var by={}; cbs.forEach(function(c){var k=c.getAttribute('data-cat'); by[k]=by[k]||{d:0,t:0}; by[k].t++; if(c.checked)by[k].d++;});
      Object.keys(by).forEach(function(k){var el=root.querySelector('[data-cat-count="'+k+'"]'); if(el)el.textContent=by[k].d+' of '+by[k].t+' completed';});
      var st={}; cbs.forEach(function(c){st[c.id]=c.checked}); try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
    }
    cbs.forEach(function(c){ if(saved[c.id])c.checked=true; c.addEventListener('change',update); });
    update();
  })();</script>`;
}

// ---------- Section 3: Integration & Landscape ----------
function integration() {
  // Net-new only: custom agents + MCP servers. Reused/extended SAP agents are excluded
  // (pre-wired) even when the brief authored them as type:"custom" with a Reuse/Extend status.
  const isReuse = t => /reuse|extend/i.test(t.status||"");
  const netNew = T.filter(t => !isReuse(t) && ((t.group==="agent" && t.type==="custom") || t.group==="mcp"));
  if (!netNew.length) return "";
  const services = T.filter(t => t.group==="service").map(s=>s.name);
  const mcpNames = T.filter(t => t.group==="mcp").map(m=>m.name);

  // Inline icons reused from the glyph set via small SVGs.
  const I = {
    link:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l6-6M10.5 6.5l1.4-1.4a4 4 0 0 1 5.7 5.7l-1.4 1.4M13.5 17.5l-1.4 1.4a4 4 0 0 1-5.7-5.7l1.4-1.4"/></svg>`,
    lock:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`,
    layers:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/></svg>`,
    swap:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>`,
  };
  const TS = `<span class="to-src">TO SOURCE</span>`;

  // ⚠️ SPIKE PLACEHOLDER per-component integration spec. Real version needs per-component
  // data (APIs, auth flow, runtime, boundary); TO SOURCE marks what the brief genuinely leaves open.
  const apiList = services.length ? services.join(", ") : null;
  const SPEC = {
    "default": null,
    "dispatch optimization agent": {
      icon:"spark", desc:"Optimizes field-service schedules based on work orders, technician skills, location and live traffic.",
      mcp: mcpNames.join(", ") || null, apis: apiList, mcpVerb:"MCP",
      boundary:"Reads work orders, technician skills and location; proposes an optimized schedule. Schedule commits are approval-gated writes through the MCP server."
    },
    "field service mcp server": {
      icon:"server", desc:"Provides governed MCP tools over approved field-service data and operations.",
      mcp: "Exposes governed tools (e.g., Work Orders, Technician Skills, Asset Health)", apis: apiList, mcpVerb:"MCP",
      authNote:"delegated user context", authExtra:"confirm token flow and scope mapping.",
      boundary:"Provides approved, policy-governed access to read field-service data and perform operations. Write operations (e.g., schedule commits, request creation) are approval-gated."
    }
  };
  const specFor = n => SPEC[n.trim().toLowerCase()] || null;

  const svgGlyph = kind => kind==="server"
    ? `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>`
    : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l1.8 4.9L18.6 10l-4.8 1.1L12 16l-1.8-4.9L5.4 10l4.8-1.1z"/></svg>`;

  const specRow = (icon,label,valueHtml) => `
    <div class="il-row"><div class="il-rl"><span class="il-ic">${icon}</span><span class="il-lbl">${label}</span></div><div class="il-rv">${valueHtml}</div></div>`;

  const card = t => {
    const s = specFor(t.name);
    const callsHtml = s ? `
      <div class="il-call"><span class="il-tag">${s.mcpVerb||"MCP"}:</span> ${esc(s.mcp||"")||TS}</div>
      <div class="il-call"><span class="il-tag">APIs:</span> ${s.apis?esc(s.apis):TS}</div>` : TS;
    const authHtml = s
      ? `Principal propagation (${esc(s.authNote||"acts on behalf of the user")}) ${TS} ${esc(s.authExtra||"exact flow and authorization scopes.")}`
      : `${TS} confirm authentication flow and authorization scopes.`;
    const runtimeHtml = `SAP BTP (CF / Kyma) ${TS} <span class="il-note">confirm the target runtime.</span>`;
    const boundaryHtml = s ? esc(s.boundary) : TS;
    return `<div class="il-card">
      <div class="il-left">
        <span class="il-icon">${svgGlyph(s?s.icon:"spark")}</span>
        <div class="il-title">${esc(t.name)} <span class="il-badge">Custom</span></div>
        <div class="il-desc">${s?esc(s.desc):esc(t.note||"")}</div>
      </div>
      <div class="il-right">
        ${specRow(I.link,"Calls",callsHtml)}
        ${specRow(I.lock,"Auth",authHtml)}
        ${specRow(I.layers,"Runtime",runtimeHtml)}
        ${specRow(I.swap,"Boundary",boundaryHtml)}
      </div>
    </div>`;
  };

  return `
  <h2 id="integration" class="vc-h2">Integration &amp; Landscape</h2>
  <p class="explain">How each custom component connects to the SAP landscape — the MCP tools it uses, business APIs, authentication, runtime and key integration boundaries.</p>
  <div class="il-banner"><span class="il-binfo">ⓘ</span><span><b>Focus:</b> Net-new components in this solution (custom agents and MCP server). Reused SAP agents are not listed, as they are pre-existing SAP capabilities.</span></div>
  <div class="il-cards">${netNew.map(card).join("")}</div>`;
}

// ---------- Section 4: Component Responsibility ----------
function responsibility() {
  // Both reused AND custom agents/assistants (accountability matters for reused too).
  const actors = T.filter(t => t.group==="agent" || t.group==="assistant");
  if (!actors.length) return "";
  const TS = `<span class="to-src">TO SOURCE</span>`;

  const gl = {
    activity:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5 6 4-13 2.5 7H21"/></svg>`,
    wrench:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6a3.5 3.5 0 0 0-4.6 4.3L4 16.7 7.3 20l6.4-6.4A3.5 3.5 0 0 0 18 9l-2 2-2-2 2-2a3.5 3.5 0 0 0-1-1z"/></svg>`,
    spark:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l1.8 4.9L18.6 10l-4.8 1.1L12 16l-1.8-4.9L5.4 10l4.8-1.1z"/></svg>`,
    layers:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/></svg>`,
    db:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="7" ry="2.6"/><path d="M5 5.5v13c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-13M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/></svg>`,
    shield:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4-3 6.5-7 8-4-1.5-7-4-7-8V6z"/><path d="M9.2 11.8l2 2 3.6-4"/></svg>`,
    users:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 18a4 4 0 0 0-8 0"/><circle cx="12" cy="9" r="2.6"/><path d="M4.5 17a3 3 0 0 1 4-2.4M19.5 17a3 3 0 0 0-4-2.4"/></svg>`,
  };

  // ⚠️ SPIKE PLACEHOLDER governance map. Real version needs per-component inputs/boundary/
  // checkpoint/autonomy fields. TO SOURCE marks genuinely unresolved specifics.
  const GOV = {
    "equipment insights agent": {icon:"activity", autonomy:"Reason",
      inputs:"Asset telemetry, equipment condition data, asset master and maintenance history.",
      boundary:"Must not create or update maintenance orders, postings or approvals autonomously.",
      check:"Maintenance planner or dispatcher reviews insights and decides on follow-up actions (e.g., create a maintenance request)."},
    "maintenance request initiation agent": {icon:"wrench", autonomy:"Propose",
      inputs:"Maintenance need (e.g., from insights, alerts or inspection), asset context and relevant operational data.",
      boundary:"Must not post or release the maintenance request autonomously.",
      check:"Planner or authorized user reviews and releases the maintenance request."},
    "dispatch optimization agent": {icon:"spark", autonomy:"Propose",
      inputs:"Work orders, technician skills and availability, technician location and live traffic.",
      boundary:"Must not commit schedules or assign work autonomously. Schedule commits require explicit approval and are executed through the governed integration layer.",
      check:"Dispatcher reviews the proposed assignments and approves or rejects the schedule."},
    "asset operations assistant": {icon:"layers", autonomy:"Reason",
      inputs:"User queries, asset and maintenance context, and operational data.",
      boundary:"Must not perform business postings, approvals or other controlled transactions autonomously.",
      check:"Human reviews the AI-provided recommendations and takes the final business action (e.g., approve, release or execute)."},
  };
  const govFor = n => GOV[n.trim().toLowerCase()] || null;

  const field = (icon,label,valueHtml,cls="") => `
    <div class="cr-field ${cls}"><div class="cr-fl"><span class="cr-fic">${icon}</span><span class="cr-flbl">${label}</span></div><div class="cr-fv">${valueHtml}</div></div>`;

  const card = a => {
    const reused = /reuse|extend/i.test(a.status||"");
    const g = govFor(a.name);
    const badge = reused ? `<span class="cr-badge cr-reuse">Reuse</span>` : `<span class="cr-badge cr-custom">Custom</span>`;
    const autonomy = g?.autonomy ? `<span class="cr-aut">${esc(g.autonomy)}</span>` : "";
    const icon = gl[g?.icon] || gl.spark;
    const boundary = g?.boundary ? esc(g.boundary) : `Must not post, commit or approve controlled business actions autonomously — these stay deterministic and auditable. ${TS} <span class="il-note">component-specific scope.</span>`;
    return `<div class="cr-card">
      <div class="cr-left">
        <span class="cr-icon">${icon}</span>
        <div class="cr-title">${esc(a.name)}</div>
        <div class="cr-badges">${badge}${autonomy}</div>
        <div class="cr-desc">${esc(a.note||"")}</div>
      </div>
      <div class="cr-right">
        ${field(gl.db,"Inputs", g?esc(g.inputs):`${TS} <span class="il-note">confirm exact input data and source systems.</span>`)}
        ${field(gl.shield,"Deterministic Boundary", boundary, "cr-boundary")}
        ${field(gl.users,"Human Checkpoint", g?esc(g.check):`Human review and approval required. ${TS} <span class="il-note">confirm responsible role.</span>`, "cr-check")}
      </div>
    </div>`;
  };

  return `
  <h2 id="responsibility" class="vc-h2">Component Responsibilities</h2>
  <p class="explain">Understand what each agent owns, what it must <i>not</i> do, and where human oversight remains.</p>
  <div class="cr-principle"><span class="cr-pic">${gl.shield}</span><span class="cr-plbl">Governance principle</span><span class="cr-psep"></span><span>Agents reason and recommend. Humans approve and commit. Deterministic controls enforce the boundary.</span></div>
  <div class="cr-cards">${actors.map(card).join("")}</div>`;
}

// ---------- Section 5: Progression detail ----------
function progression() {
  const TS = `<span class="to-src">TO SOURCE</span>`;
  const gl = {
    user:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/></svg>`,
    flow:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M12 7.2v3M10.3 12l-2.6 4M13.7 12l2.6 4"/></svg>`,
    layers:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/></svg>`,
    cloud:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 18a4 4 0 0 1-.5-8 5 5 0 0 1 9.6-1.4A3.5 3.5 0 0 1 18 18z"/></svg>`,
    spark:`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/></svg>`,
    dep:`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/></svg>`,
    target:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/></svg>`,
  };
  const LAYER = {
    ux:{name:"User Experience", icon:gl.user, desc:"User access, interaction and agent experiences."},
    process:{name:"Process", icon:gl.flow, desc:"Business process orchestration and agent coordination."},
    foundation:{name:"Foundation", icon:gl.layers, desc:"AI models, data, knowledge and intelligence capabilities."},
    platform:{name:"Platform", icon:gl.cloud, desc:"Runtime, integration, security and platform services."},
  };

  // ⚠️ SPIKE PLACEHOLDER adds/enables/gap text, keyed by layer+step. Captions + step numbers
  // below come from the REAL progression data (same as the Overview), never invented.
  const EXTRA = {
    "ux": {
      1:{adds:"Baseline AI assistance in existing applications.", enables:"Existing SAP FSM/APM entitlement and standard AI features."},
      3:{adds:"Agent-led support in the user workflow (e.g., identify, recommend, prepare).", enables:"Joule entitlement, custom agents, and governed integration (Agent Gateway / MCP)."},
      5:{adds:"A unified, end-to-end Joule experience across the maintenance lifecycle.", enables:"Expanded agent orchestration, broader data coverage and enterprise roll-out."},
      gap:{rec:"Enable Joule, build the dispatch and maintenance agents, and establish the governed integration layer.", ns:"Extend agent coverage (e.g., prediction and debrief), and scale across more assets and business scenarios."}
    },
    "process": {
      1:{adds:"AI assistance in existing maintenance and dispatch processes.", enables:"Current FSM/APM processes and standard AI capabilities."},
      3:{adds:"Agent coordination for what-needs-attention (e.g., optimize, prepare, recommend).", enables:"Custom agents, process integration and governed execution (MCP / Agent Gateway)."},
      4:{adds:"Cross-agent coordination across the full maintenance operation.", enables:"Integration with SAP asset/SCM agents, expanded process coverage and policy controls."},
      gap:{rec:"Build and integrate the custom agents into the planner's workflow.", ns:"Add coordination with SAP asset/SCM agents and extend across additional maintenance process areas."}
    },
  };

  const stage = (kind, step, caption, extra) => {
    const meta = {
      today:{lbl:"Today", badge:"Current", cls:"pg-today"},
      rec:{lbl:"Recommended", badge:"★ Recommended", cls:"pg-rec"},
      ns:{lbl:"North Star", badge:"◆ North Star", cls:"pg-ns"},
    }[kind];
    const adds = extra?.adds, enables = extra?.enables;
    return `<div class="pg-stage ${meta.cls}">
      <div class="pg-sh"><span class="pg-num">${esc(String(step))}</span><span class="pg-stitle">Step ${esc(String(step))} — ${meta.lbl}</span><span class="pg-badge">${meta.badge}</span></div>
      <div class="pg-cap">${esc(caption)}</div>
      <div class="pg-xr"><span class="pg-xic">${gl.spark}</span><div><div class="pg-xlbl">What it adds</div><div class="pg-xtxt">${adds?esc(adds):TS}</div></div></div>
      <div class="pg-xr"><span class="pg-xic">${gl.dep}</span><div><div class="pg-xlbl">What enables it</div><div class="pg-xtxt">${enables?esc(enables):TS}</div></div></div>
    </div>`;
  };
  const arrow = `<div class="pg-arrow">→</div>`;

  const layerKeys = [["ux",D.ux],["process",D.process],["foundation",D.foundation],["platform",D.platform]];
  const blocks = layerKeys.map(([key,obj])=>{
    const p = obj?.progression; if (!p || !p.captions) return "";   // meaningful ladders only
    const L = LAYER[key]; const caps = p.captions; const ex = EXTRA[key] || {};
    const cap = n => caps[n] || caps[String(n)] || "";
    const stages = [
      p.today!==undefined ? stage("today", p.today, cap(p.today), ex[p.today]) : "",
      p.recommended!==undefined ? stage("rec", p.recommended, cap(p.recommended), ex[p.recommended]) : "",
      p.target!==undefined ? stage("ns", p.target, cap(p.target), ex[p.target]) : "",
    ].filter(Boolean);
    const gap = ex.gap ? `
      <div class="pg-gap"><div class="pg-gap-l"><span class="pg-gic">${gl.target}</span><span class="pg-glbl">Gap analysis</span></div>
      <div class="pg-gap-r">
        <div><b>To reach the recommended step:</b> ${esc(ex.gap.rec)}</div>
        <div><b>To reach the North Star:</b> ${esc(ex.gap.ns)}</div>
      </div></div>` : `<div class="pg-gap"><div class="pg-gap-l"><span class="pg-gic">${gl.target}</span><span class="pg-glbl">Gap analysis</span></div><div class="pg-gap-r">${TS} describe what enables each step for this layer.</div></div>`;
    return `<div class="pg-block">
      <div class="pg-body">
        <div class="pg-ident"><span class="pg-licon">${L.icon}</span><div class="pg-lname">${esc(L.name)}</div><div class="pg-ldesc">${esc(L.desc)}</div></div>
        <div class="pg-track">${stages.join(arrow)}</div>
      </div>
      ${gap}
    </div>`;
  }).join("");
  if (!blocks.trim()) return "";
  return `
  <h2 id="progression" class="vc-h2">Progression Detail</h2>
  <p class="explain">The maturity journey per architecture layer — where we are today, the recommended next step, and the North Star, with what each step adds and what enables it.</p>
  <div class="pg-blocks">${blocks}</div>`;
}

// ---------- assemble appended block ----------
const deep = `
<style>
  .deep-wrap{max-width:1100px;margin:0 auto;padding:48px 24px 96px;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1D2939;background:#F5F6F7}
  .deep-wrap h2{font-size:26px;margin:52px 0 8px;padding-top:12px;border-top:1px solid #e3e8ee}
  .deep-wrap h2 .sub,.deep-wrap h2 .muted{font-size:13px;font-weight:400;color:#64748b}
  .deep-wrap h3{font-size:16px;margin:20px 0 8px;color:#0a3d62}
  .deep-wrap .headline{font-size:17px;background:#eef6ff;border:1px solid #cfe4fb;padding:12px 16px;border-radius:8px}
  .deep-wrap .explain{font-size:14px;color:#667085;max-width:760px;margin:6px 0 16px}
  /* Build vs Reuse — SAP-neutral, three-layer */
  .deep-wrap .bvr-summary{display:flex;gap:28px;font-size:13px;color:#667085;margin:0 0 28px;padding-bottom:16px;border-bottom:1px solid #E5E7EB}
  .deep-wrap .bvr-summary b{color:#1D2939;font-size:15px}
  .deep-wrap .bvr-block{margin:0 0 26px;border-left:2px solid transparent;padding-left:14px}
  .deep-wrap .bvr-reuse{border-left-color:rgba(24,134,90,.45)}
  .deep-wrap .bvr-build{border-left-color:rgba(40,118,184,.45)}
  .deep-wrap .bvr-exp{border-left-color:rgba(128,100,162,.45)}
  .deep-wrap .bvr-head{display:flex;align-items:center;gap:10px}
  .deep-wrap .bvr-num{font-size:12px;font-weight:600;letter-spacing:.08em;color:#98A2B3}
  .deep-wrap .bvr-label{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#1D2939}
  .deep-wrap .bvr-count{margin-left:auto;font-size:12px;color:#98A2B3}
  .deep-wrap .bvr-hint{font-size:13px;color:#667085;margin:6px 0 10px;max-width:720px}
  .deep-wrap .bvr-rows{background:#fff;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden}
  /* compact reuse entry */
  .deep-wrap .rentry{padding:18px 22px 16px}
  .deep-wrap .comp-sep{height:1px;background:#EEF0F2}
  .deep-wrap .rhead{display:grid;grid-template-columns:auto 1fr auto;align-items:start;gap:14px}
  .deep-wrap .ricon{width:38px;height:38px;border-radius:9px;background:#eef6f1;color:#18865A;display:flex;align-items:center;justify-content:center}
  .deep-wrap .ricon-build{background:#eaf2fa;color:#2876B8}
  .deep-wrap .ricon-exp{background:#f1edf7;color:#8064A2}
  .deep-wrap .rtitle{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .deep-wrap .entry-name{font-size:17px;font-weight:700;color:#1D2939;line-height:1.2}
  .deep-wrap .rref{font-size:13px;color:#667085;margin-top:3px}
  .deep-wrap .rhead-r{padding-top:3px}
  .deep-wrap .dc-link{font-size:13px;color:#2876B8;text-decoration:none;white-space:nowrap;font-weight:500}.deep-wrap .dc-link:hover{text-decoration:underline}
  .deep-wrap .dc-link .xo{font-size:11px}
  /* detail: label column with vertical rule */
  .deep-wrap .detail{margin-top:12px;padding-left:52px}
  .deep-wrap .detail-row{display:grid;grid-template-columns:120px 1fr;gap:0;margin:0;align-items:start}
  .deep-wrap .detail-row+.detail-row{margin-top:10px}
  .deep-wrap .dkey{color:#98A2B3;text-transform:uppercase;font-size:11px;letter-spacing:.05em;font-weight:600;padding:2px 16px 2px 0}
  .deep-wrap .dval{color:#344054;font-size:14px;line-height:1.5;border-left:1px solid #E5E7EB;padding-left:18px}
  /* circular numbered steps */
  .deep-wrap ol.steps{list-style:none;margin:0;padding:0;counter-reset:s}
  .deep-wrap ol.steps li{counter-increment:s;position:relative;padding:3px 0 3px 30px;color:#344054}
  .deep-wrap ol.steps li:before{content:counter(s);position:absolute;left:0;top:3px;width:19px;height:19px;border-radius:50%;background:#F2F4F6;color:#667085;font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center}
  .deep-wrap ul.steps{list-style:none;margin:0;padding-left:18px}.deep-wrap ul.steps li{position:relative;padding:2px 0}.deep-wrap ul.steps li:before{content:"→";position:absolute;left:-18px;color:#98A2B3}
  /* extension chips with leading icon */
  .deep-wrap .extchip{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;padding:2px 9px;border-radius:5px;margin-right:8px;vertical-align:baseline}
  .deep-wrap .extchip svg{display:block}
  .deep-wrap .ext-none{color:#18865A;background:#e7f4ee}
  .deep-wrap .ext-cond{color:#b4590d;background:#fdf0e3}
  .deep-wrap .ext-req{color:#2876B8;background:#e7f0f9}
  .deep-wrap .exttext{color:#344054}
  .deep-wrap .action{font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;padding:2px 8px;border-radius:5px}
  .deep-wrap .action-reuse{color:#18865A;background:#e7f4ee}
  .deep-wrap .action-build{color:#2876B8;background:#e7f0f9}
  .deep-wrap .action-exp{color:#8064A2;background:#f0ecf6}
  /* build/experience entries keep the simpler row */
  .deep-wrap .entry{display:flex;gap:20px;align-items:flex-start;padding:16px 22px}
  .deep-wrap .entry-main{flex:1;min-width:0}
  .deep-wrap .entry-meta{font-size:13px;color:#667085;margin-top:3px;line-height:1.45}
  .deep-wrap .entry-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px;white-space:nowrap}
  .deep-wrap .entry .detail{padding-left:0;margin-top:10px}
  .deep-wrap .entry.empty{color:#98A2B3;font-style:italic;font-size:13px}
  .deep-wrap .sample-note{font-size:11px;color:#b4590d;background:#fff6ed;border:1px solid #f3d6b8;border-radius:4px;padding:3px 8px;display:inline-block;margin-bottom:10px}
  @media(max-width:640px){.deep-wrap .rhead{grid-template-columns:auto 1fr}.deep-wrap .rhead-r{grid-column:1/-1;padding-left:52px}.deep-wrap .detail{padding-left:0}.deep-wrap .detail-row{grid-template-columns:1fr}.deep-wrap .dval{border-left:none;padding-left:0;margin-top:2px}.deep-wrap .entry{flex-direction:column;gap:8px}.deep-wrap .entry-side{align-items:flex-start}}
  .deep-wrap ul{list-style:none;padding:0;margin:0}.deep-wrap ul li{padding:8px 0;border-bottom:1px dashed #e3e8ee}
  .deep-wrap .note{font-size:13px;color:#5b6775;margin-top:3px}
  .deep-wrap .chip{font-size:11px;background:#eef2f7;color:#475569;padding:2px 7px;border-radius:10px;margin-left:6px}
  .deep-wrap .chip.reuse{background:#dcfae6;color:#157347}.deep-wrap .chip.build{background:#fde9d6;color:#b4590d}
  .deep-wrap .empty{color:#94a3b8;font-style:italic}
  .deep-wrap table{width:100%;border-collapse:collapse;margin-top:10px;font-size:13px}
  .deep-wrap th,.deep-wrap td{border:1px solid #e3e8ee;padding:9px 11px;text-align:left;vertical-align:top}
  .deep-wrap th{background:#f6f8fb;color:#334155}
  .deep-wrap .checks li{list-style:none}.deep-wrap .checks input{margin-right:8px}
  /* Validation Checklist redesign */
  .deep-wrap .vc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;flex-wrap:wrap}
  .deep-wrap .vc-h2{font-size:28px;font-weight:700;margin:0;border-top:none;padding-top:0;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  /* consistent separation between deep sections */
  .deep-wrap .vc-head,.deep-wrap h2#build-reuse,.deep-wrap h2#integration,.deep-wrap h2#responsibility,.deep-wrap h2#progression{margin-top:48px;padding-top:40px;border-top:1px solid #E5E7EB}
  .deep-wrap .vc-head{margin-top:48px}
  .deep-wrap h2#build-reuse{border-top:none;padding-top:0;margin-top:8px}
  .deep-wrap .vc-badge{font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#2876B8;background:#eaf2fb;padding:4px 9px;border-radius:5px}
  .deep-wrap .vc-summary{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #E5E7EB;border-radius:10px;padding:12px 16px}
  .deep-wrap .vc-sum-txt{display:flex;align-items:center;gap:10px;font-size:13px;color:#667085}
  .deep-wrap .vc-sum-txt b{color:#1D2939;font-size:14px}
  .deep-wrap .vc-sum-sep{color:#D0D5DD}
  .deep-wrap .vc-ring-fg{transition:stroke-dashoffset .35s ease}
  .deep-wrap .vc-done-banner{margin:14px 0 0;background:#e7f4ee;border:1px solid #bfe6cb;color:#157347;font-size:13px;padding:9px 14px;border-radius:8px}
  .deep-wrap .vc-container{margin-top:18px;background:#fff;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden}
  .deep-wrap .vc-row{display:grid;grid-template-columns:31% 1fr;gap:0}
  .deep-wrap .vc-row + .vc-row{border-top:1px solid #EAECF0}
  .deep-wrap .vc-cat{display:flex;gap:14px;padding:22px 22px 22px 20px;border-right:1px solid #EAECF0}
  .deep-wrap .vc-icon{flex:0 0 auto;width:54px;height:54px;border-radius:12px;display:flex;align-items:center;justify-content:center}
  .deep-wrap .c-ux .vc-icon{background:#F3EEFF;color:#6941C6}
  .deep-wrap .c-proc .vc-icon{background:#EAF6EF;color:#18865A}
  .deep-wrap .c-fnd .vc-icon{background:#FFF4E5;color:#B76E00}
  .deep-wrap .c-plat .vc-icon{background:#EAF2FF;color:#2563EB}
  .deep-wrap .c-cross .vc-icon{background:#F3EEFF;color:#6941C6}
  .deep-wrap .vc-cat-title{font-size:20px;font-weight:700;color:#1D2939;line-height:1.2}
  .deep-wrap .vc-cat-sub{font-size:14px;color:#667085;margin-top:4px;line-height:1.4}
  .deep-wrap .vc-cat-count{font-size:12px;color:#98A2B3;margin-top:8px}
  .deep-wrap .vc-tasks{padding:16px 24px 16px 20px;display:flex;flex-direction:column;gap:2px;justify-content:center}
  .deep-wrap .vc-task{display:flex;align-items:flex-start;gap:13px;cursor:pointer;font-size:15px;font-weight:400;color:#344054;line-height:1.5;padding:9px 10px 9px 8px;border-radius:7px;transition:background .12s}
  .deep-wrap .vc-task:hover{background:#F7F8FA}
  .deep-wrap .vc-cb{position:absolute;opacity:0;width:0;height:0}
  .deep-wrap .vc-box{flex:0 0 auto;width:20px;height:20px;margin-top:1px;border:1.5px solid #C9D0D8;border-radius:5px;background:#fff;position:relative;transition:all .15s}
  .deep-wrap .vc-cb:checked + .vc-box{background:#2876B8;border-color:#2876B8}
  .deep-wrap .vc-cb:checked + .vc-box:after{content:"";position:absolute;left:6px;top:2.5px;width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(42deg)}
  .deep-wrap .vc-cb:focus-visible + .vc-box{outline:2px solid #2876B8;outline-offset:2px}
  .deep-wrap .vc-cb:checked ~ .vc-txt{color:#98A2B3}
  .deep-wrap .vc-txt{flex:1;padding-top:.5px}
  @media(max-width:720px){.deep-wrap .vc-row{grid-template-columns:1fr}.deep-wrap .vc-cat{border-right:none;border-bottom:1px solid #EAECF0;padding-bottom:16px}.deep-wrap .vc-head{flex-direction:column}}
  /* Integration & Landscape — stacked component cards */
  .deep-wrap .il-banner{display:flex;gap:10px;align-items:flex-start;background:#EDF5FF;border:1px solid #D5E7FA;color:#344054;border-radius:8px;padding:12px 16px;font-size:14px;margin:4px 0 16px}
  .deep-wrap .il-binfo{color:#2876B8;font-size:15px;line-height:1.4}
  .deep-wrap .il-cards{display:flex;flex-direction:column;gap:16px}
  .deep-wrap .il-card{display:grid;grid-template-columns:29% 1fr;background:#fff;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden}
  .deep-wrap .il-left{padding:20px 22px;border-right:1px solid #EAECF0}
  .deep-wrap .il-icon{display:inline-flex;width:50px;height:50px;border-radius:12px;background:#EAF2FF;color:#2563EB;align-items:center;justify-content:center;margin-bottom:12px}
  .deep-wrap .il-title{font-size:19px;font-weight:600;color:#1D2939;line-height:1.25}
  .deep-wrap .il-badge{display:inline-block;font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:#2563EB;background:#EAF2FF;padding:2px 8px;border-radius:5px;vertical-align:middle;margin-left:4px}
  .deep-wrap .il-desc{font-size:14px;color:#667085;line-height:1.5;margin-top:8px}
  .deep-wrap .il-right{padding:6px 22px}
  .deep-wrap .il-row{display:grid;grid-template-columns:140px 1fr;gap:16px;padding:14px 0;align-items:start}
  .deep-wrap .il-row+.il-row{border-top:1px solid #F0F2F4}
  .deep-wrap .il-rl{display:flex;align-items:center;gap:8px;color:#667085}
  .deep-wrap .il-ic{display:inline-flex;color:#98A2B3}
  .deep-wrap .il-lbl{font-size:13px;font-weight:600;color:#475467}
  .deep-wrap .il-rv{font-size:14px;color:#344054;line-height:1.55}
  .deep-wrap .il-call{margin:1px 0}
  .deep-wrap .il-tag{display:inline-block;min-width:38px;font-size:11px;font-weight:700;color:#2876B8;background:#eaf2fb;padding:1px 6px;border-radius:4px;margin-right:6px}
  .deep-wrap .il-note{color:#667085}
  .deep-wrap .to-src{display:inline-block;font-size:11px;font-weight:600;color:#946C00;background:#FFF4D6;border:1px solid #F4E1A0;padding:1px 7px;border-radius:4px;margin:0 2px}
  @media(max-width:720px){.deep-wrap .il-card{grid-template-columns:1fr}.deep-wrap .il-left{border-right:none;border-bottom:1px solid #EAECF0}.deep-wrap .il-row{grid-template-columns:1fr;gap:4px}}
  /* Component Responsibilities */
  .deep-wrap .cr-principle{display:flex;align-items:center;gap:14px;background:#EDF5FF;border:1px solid #D5E7FA;border-radius:10px;padding:13px 18px;font-size:14px;color:#344054;margin:4px 0 16px}
  .deep-wrap .cr-pic{display:inline-flex;color:#2876B8}
  .deep-wrap .cr-plbl{font-weight:700;color:#1D2939}
  .deep-wrap .cr-psep{width:1px;align-self:stretch;background:#CBDCEF}
  .deep-wrap .cr-cards{display:flex;flex-direction:column;gap:16px}
  .deep-wrap .cr-card{display:grid;grid-template-columns:32% 1fr;background:#fff;border:1px solid #E5E7EB;border-radius:12px;overflow:hidden}
  .deep-wrap .cr-left{padding:20px 22px;border-right:1px solid #EAECF0}
  .deep-wrap .cr-icon{display:inline-flex;width:46px;height:46px;border-radius:11px;background:#EAF2FF;color:#2563EB;align-items:center;justify-content:center;margin-bottom:11px}
  .deep-wrap .cr-title{font-size:19px;font-weight:600;color:#1D2939;line-height:1.25}
  .deep-wrap .cr-badges{display:flex;gap:8px;margin:8px 0 10px;flex-wrap:wrap}
  .deep-wrap .cr-badge{font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;padding:2px 9px;border-radius:5px}
  .deep-wrap .cr-reuse{color:#18865A;background:#EAF6EF}
  .deep-wrap .cr-custom{color:#2876B8;background:#EAF2FF}
  .deep-wrap .cr-aut{font-size:11px;font-weight:600;color:#475467;background:#EEF1F4;padding:2px 9px;border-radius:5px}
  .deep-wrap .cr-desc{font-size:14px;color:#667085;line-height:1.5}
  .deep-wrap .cr-right{padding:14px 18px;display:flex;flex-direction:column;gap:8px;justify-content:center}
  .deep-wrap .cr-field{display:grid;grid-template-columns:180px 1fr;gap:14px;align-items:start;padding:10px 12px;border-radius:8px}
  .deep-wrap .cr-fl{display:flex;align-items:center;gap:8px}
  .deep-wrap .cr-fic{display:inline-flex;color:#98A2B3}
  .deep-wrap .cr-flbl{font-size:13px;font-weight:600;color:#475467}
  .deep-wrap .cr-fv{font-size:14px;color:#344054;line-height:1.55}
  .deep-wrap .cr-boundary{background:#FFF8EC}.deep-wrap .cr-boundary .cr-fic,.deep-wrap .cr-boundary .cr-flbl{color:#946C00}
  .deep-wrap .cr-check{background:#F0FAF4}.deep-wrap .cr-check .cr-fic,.deep-wrap .cr-check .cr-flbl{color:#18865A}
  @media(max-width:720px){.deep-wrap .cr-card{grid-template-columns:1fr}.deep-wrap .cr-left{border-right:none;border-bottom:1px solid #EAECF0}.deep-wrap .cr-field{grid-template-columns:1fr;gap:4px}}
  /* Progression Detail */
  .deep-wrap .pg-blocks{display:flex;flex-direction:column;gap:20px}
  .deep-wrap .pg-block{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:20px 22px}
  .deep-wrap .pg-body{display:grid;grid-template-columns:16% 1fr;gap:18px;align-items:start}
  .deep-wrap .pg-ident{padding-right:6px}
  .deep-wrap .pg-licon{display:inline-flex;width:46px;height:46px;border-radius:11px;background:#F2EEFB;color:#6941C6;align-items:center;justify-content:center;margin-bottom:10px}
  .deep-wrap .pg-lname{font-size:19px;font-weight:600;color:#1D2939;line-height:1.2}
  .deep-wrap .pg-ldesc{font-size:13px;color:#667085;margin-top:6px;line-height:1.45}
  .deep-wrap .pg-track{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:stretch;gap:0}
  .deep-wrap .pg-stage{border:1px solid #E5E7EB;border-radius:10px;padding:14px 15px}
  .deep-wrap .pg-today{background:#F8FAFC}
  .deep-wrap .pg-rec{background:#F0F6FF;border-color:#BFDBFE}
  .deep-wrap .pg-ns{background:#F0F9F4;border-color:#CDEBD8}
  .deep-wrap .pg-sh{display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap}
  .deep-wrap .pg-num{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#fff;background:#98A2B3;flex:0 0 auto}
  .deep-wrap .pg-rec .pg-num{background:#2876B8}
  .deep-wrap .pg-ns .pg-num{background:#18865A}
  .deep-wrap .pg-stitle{font-size:14px;font-weight:600;color:#1D2939}
  .deep-wrap .pg-badge{margin-left:auto;font-size:11px;font-weight:600;color:#667085;background:#EDEFF2;padding:2px 8px;border-radius:5px}
  .deep-wrap .pg-rec .pg-badge{color:#2876B8;background:#E3EEFB}
  .deep-wrap .pg-ns .pg-badge{color:#18865A;background:#E3F3EA}
  .deep-wrap .pg-cap{font-size:14px;font-weight:500;color:#1D2939;line-height:1.5;margin-bottom:12px}
  .deep-wrap .pg-xr{display:flex;gap:9px;margin-top:9px}
  .deep-wrap .pg-xic{color:#98A2B3;margin-top:2px;flex:0 0 auto}
  .deep-wrap .pg-xlbl{font-size:11px;font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:#667085}
  .deep-wrap .pg-xtxt{font-size:13px;color:#344054;line-height:1.5;margin-top:1px}
  .deep-wrap .pg-arrow{display:flex;align-items:center;justify-content:center;color:#2876B8;font-size:18px;padding:0 8px}
  .deep-wrap .pg-gap{display:grid;grid-template-columns:16% 1fr;gap:18px;align-items:start;margin-top:16px;background:#F0F6FF;border:1px solid #D7E7FA;border-radius:10px;padding:14px 18px}
  .deep-wrap .pg-gap-l{display:flex;align-items:center;gap:8px;color:#2876B8}
  .deep-wrap .pg-gic{display:inline-flex}
  .deep-wrap .pg-glbl{font-size:13px;font-weight:700;color:#1D2939}
  .deep-wrap .pg-gap-r{font-size:13px;color:#344054;line-height:1.6}
  .deep-wrap .pg-gap-r b{color:#2876B8}
  @media(max-width:860px){.deep-wrap .pg-body,.deep-wrap .pg-gap{grid-template-columns:1fr}.deep-wrap .pg-track{grid-template-columns:1fr}.deep-wrap .pg-arrow{transform:rotate(90deg);padding:4px 0}}
  .deep-wrap .tosrc{background:#fff3cd;color:#8a6d00;font-size:11px;padding:1px 6px;border-radius:4px;border:1px solid #f0e0a0}
  .deep-wrap .muted{color:#64748b;font-size:13px}
  .ladder{padding-left:18px}.ladder li{border:none;padding:6px 0}
  .progblock{border:1px solid #e3e8ee;border-radius:10px;padding:12px 16px;margin:12px 0}
</style>
<div class="deep-wrap">
  ${buildVsReuse()}
  ${checklist()}
  ${integration()}
  ${responsibility()}
  ${progression()}
</div>`;

// inject before </body>
const out = realHtml.replace(/<\/body>/i, deep + "\n</body>");
const outPath = resolve(dir, `${slug}-deep-report.html`);
writeFileSync(outPath, out);
console.log("wrote", outPath, `(${(out.length/1024).toFixed(0)} KB)`);
