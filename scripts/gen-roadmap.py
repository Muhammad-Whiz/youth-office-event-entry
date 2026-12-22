# -*- coding: utf-8 -*-
"""Humanity OS — exact 380-task roadmap emitter. Produces MD + JSON with honest statuses."""
import importlib.util, json, sys, os
BASE = '/home/z/my-project/scripts'
def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
p1 = load('p1', f'{BASE}/gen-roadmap-p1.py'); p2 = load('p2', f'{BASE}/gen-roadmap-p2.py')
p3 = load('p3', f'{BASE}/gen-roadmap-p3.py'); p4 = load('p4', f'{BASE}/gen-roadmap-p4.py')

WS_META = [
 (1, "Research & humanitarian requirements", "Phase 0-1", p1.WS1, [
   "Study field-data collection ecosystem","Study health information systems","Study M&E platforms","Study protection case-management systems","Study ERP/CRM offerings for NGOs","Map humanitarian data standards","Study Sphere and CHS applicability","Study humanitarian data-protection guidance","Baseline data-sovereignty research","Offline-first precedent research","Disaster-feed landscape research","Security threat profile research","Technology compatibility spike plan","Research synthesis + traceability matrix v1"]),
 (2, "Product architecture & technical design", "Phase 0-1", p1.WS2, [
   "ADR: technology stack","ADR: hybrid sync model","ADR: database topology","ADR: identity and auth","ADR: interoperability by default","ADR: no-fabrication doctrine","ADR: sovereignty ladder","Master architecture document"]),
 (3, "Brand, design system & public website", "Phase 0-2", p1.WS3, []),
 (4, "Core platform & authentication", "Phase 1-2", p2.WS4, []),
 (5, "Database, cloud & synchronization", "Phase 1-2", p2.WS5, []),
 (6, "Field operations & beneficiary management", "Phase 2-3", p2.WS6, []),
 (7, "Finance, grants & supply chain", "Phase 2-4", p3.WS7, []),
 (8, "MEAL, GIS & disaster intelligence", "Phase 2-4", p3.WS8, []),
 (9, "Security, privacy & compliance", "Phase 1-4", p3.WS9, []),
 (10, "Interoperability, AI & developer ecosystem", "Phase 2-5", p4.WS10, []),
 (11, "Testing, performance & reliability", "Phase 1-3", p4.WS11, []),
 (12, "Deployment, documentation & audit", "Phase 0-5", p4.WS12, ["Portfolio deploy ops","Audit: Phase Zero deliverables","Phase Zero final report"]),
]

# workstream-3 titles completed by Phase Zero (website built + deployed)
WS3_DONE = ["Design tokens: palette","Design tokens: typography","Design tokens: spacing/borders/motion",
 "Public site scaffold","Hero and honest status presentation","Problem statement page section",
 "Vision and pillars section","Modules overview section","/platform architecture tour","/manifesto page",
 "/security page","/roadmap page","/access page (pricing intent)","/contact page","Responsive layout QA",
 "SEO + metadata + sitemap","Deployment pipeline for humaneos project","Name and domain lock-in"]

DATE = "2026-11-15"
tasks = []
n = 0
for ws_no, ws_name, phase, seeds, done_titles in WS_META:
    for (title, desc, deliv, deps, prio, cx, accept, test) in seeds:
        n += 1
        tid = f"HOS-{n:03d}"
        if ws_no <= 2:
            status = "Completed — Phase Zero deliverable" if title in done_titles else "Not started"
        elif ws_no == 3:
            status = "Completed — Phase Zero deliverable" if title in WS3_DONE or title in done_titles else "Not started"
        else:
            status = "Completed — Phase Zero deliverable" if title in done_titles else "Not started"
        tasks.append({"id": tid, "ws": ws_no, "workstream": ws_name, "phase": phase, "title": title,
            "description": desc, "deliverable": deliv, "dependencies": deps, "priority": prio,
            "complexity": cx, "acceptance": accept, "tests": test, "status": status})
assert n == 380, f"expected 380, got {n}"

os.makedirs('/home/z/my-project/docs/roadmap', exist_ok=True)
os.makedirs('/home/z/my-project/planning', exist_ok=True)
with open('/home/z/my-project/docs/roadmap/HUMANITY-OS-380-TASKS.json', 'w') as f:
    json.dump({"generated": DATE, "total": 380, "tasks": tasks}, f, indent=1)

counts = {}
for t in tasks: counts[t["status"]] = counts.get(t["status"], 0) + 1
hdr = f"""# HUMANITY-OS-380-TASK-MASTER-ROADMAP
**Generated {DATE} · Exactly 380 tasks · 12 workstreams · Source of truth: `docs/roadmap/HUMANITY-OS-380-TASKS.json`**

Every task carries: ID · title · description · deliverable · dependencies · priority · estimated complexity · acceptance criteria · test requirements · module/phase mapping · honest status.

Status counts: {json.dumps(counts)}
**Status policy:** "Completed — Phase Zero deliverable" is used ONLY where the named deliverable exists on disk or a live URL (research docs, ADRs, architecture baseline, public site + deployment, portfolio integration, this roadmap). Nothing is marked complete merely because it was documented in prose; design tasks whose deliverable docs do not yet exist remain "Not started".

| # | Workstream | Tasks | Phase |
|---|---|---:|---|
"""
rows = []
i = 0
for ws_no, ws_name, phase, seeds, _ in WS_META:
    rows.append(f"| {ws_no} | {ws_name} | {len(seeds)} | {phase} |")
rows.append(f"| — | **TOTAL** | **380** | — |")
body_md = hdr + "\n".join(rows) + "\n\n---\n"

for ws_no, ws_name, phase, seeds, _ in WS_META:
    seg = tasks_by = [t for t in tasks if t["ws"] == ws_no]
    body_md += f"\n## Workstream {ws_no} — {ws_name} ({len(seg)} tasks)\n\n"
    body_md += "| ID | Task | Description | Deliverable | Depends | Priority | Complexity | Acceptance | Tests | Status |\n|---|---|---|---|---|---|---|---|---|---|\n"
    for t in seg:
        def esc(s): return str(s).replace("|", "\\|")
        body_md += f"| {t['id']} | {esc(t['title'])} | {esc(t['description'])} | {esc(t['deliverable'])} | {esc(t['dependencies'])} | {t['priority']} | {t['complexity']} | {esc(t['acceptance'])} | {esc(t['tests'])} | {t['status']} |\n"

md_path = '/home/z/my-project/docs/roadmap/HUMANITY-OS-380-TASK-MASTER-ROADMAP.md'
open(md_path, 'w').write(body_md)
open('/home/z/my-project/planning/HUMANITY-OS-380-TASK-MASTER-ROADMAP.md', 'w').write(body_md)
print("tasks:", len(tasks))
print("statuses:", counts)
print("md bytes:", os.path.getsize(md_path))
