// Builds the incremental audit file from plan.json.
// Status starts as "pending"; update it only after a saved edit is reopened.
import { readFileSync, writeFileSync } from "node:fs";

const plan = JSON.parse(readFileSync("channel-audit/website-audit/plan.json", "utf8"));
const backup = JSON.parse(readFileSync("channel-audit/website-audit/public-backup.json", "utf8"));
const esc = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

const rows = plan.items
  .map(
    (p) =>
      `| ${p.id} | ${esc(p.title).slice(0, 80)} | ${esc(p.oldSites.join(", ")) || "none"} | none yet (${p.removedLines.length} promo line(s) planned, site invitation planned) | pending | ${esc(p.flagged.join("; ")) || "-"} |`,
  )
  .join("\n");

const out = `# Channel audit — Prayers With Promises

Snapshot ${backup.capturedAt}. Public data only; no account data or cookies are stored here.

## Channel profile

- Channel: https://www.youtube.com/channel/UCLYAvOLIC0vYV9mnIaqXLXQ
- Handle: @prayerswithpromises
- Public website links found in the captured public data: none.
- Planned: website link 1 = https://prayerswithpromises.com, plus a description that names the site.
- Status: pending sign-in.

## Counts

- Uploads in snapshot: ${plan.items.length}
- With an old promotion or no site link: ${plan.counts.needingChange}
- Flagged for review: ${plan.items.filter((p) => p.flagged.length).length}

## Per-upload audit

| Video ID | Title | Old website refs | Changes applied | Verification | Exceptions |
|---|---|---|---|---|---|
${rows}
`;

writeFileSync("channel-audit/website-audit/AUDIT.md", out);
console.log("wrote channel-audit/website-audit/AUDIT.md", plan.items.length, "rows");
