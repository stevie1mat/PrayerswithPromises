// Build the planned channel edits from the read-only public snapshot.
// Makes no network writes and no account access.
// Outputs channel-audit/website-audit/plan.json and CHECKLIST.md.
import { readFileSync, writeFileSync } from "node:fs";

const SITE = "https://prayerswithpromises.com";
const CHANNEL_ID = "UCLYAvOLIC0vYV9mnIaqXLXQ";
const backup = JSON.parse(readFileSync("channel-audit/website-audit/public-backup.json", "utf8"));
const discover = JSON.parse(readFileSync("src/discover.json", "utf8"));
const companion = new Map(
  (discover.channelSongs || []).filter((s) => s.videoId).map((s) => [s.videoId, s.slug]),
);

const OLD_DOMAINS = [/biblequizcompetition\.com/i, /phinstudio\.com/i, /thegospelwords\.com/i];
const INSTAGRAM = /instagram\.com/i;

function classify(item) {
  const d = item.description || "";
  const t = item.title || "";
  if (companion.has(item.id)) return "song-companion";
  if (/\bprayer\b/i.test(t) && !/song|lyrics/i.test(t)) return "prayer";
  if (/dailypicturebibleverses|daily video bible verse/i.test(d + " " + t)) return "daily-verse";
  if (/morning manna|message/i.test(t + " " + d.slice(0, 200))) return "message";
  if (/song|lyrics|status|devotional music/i.test(t)) return "song";
  return "other";
}

function destination(item, kind) {
  const slug = companion.get(item.id);
  if (kind === "song-companion" && slug) return { path: `/songs/${slug}`, label: "song companion" };
  if (kind === "song") return { path: "/songs", label: "hymn and song library" };
  if (kind === "prayer") return { path: "/prayers", label: "prayer library" };
  if (kind === "daily-verse") return { path: "/topics", label: "Bible verses by topic" };
  if (kind === "message") return { path: "/devotions", label: "devotions" };
  return { path: "/", label: "homepage" };
}

function invitation(item, kind) {
  const { path, label } = destination(item, kind);
  const url = `${SITE}${path}?utm_source=youtube&utm_medium=video_description&utm_campaign=site_link&utm_content=${item.id}`;
  const short = item.lengthSeconds > 0 && item.lengthSeconds <= 60;
  const lines = {
    "song-companion": `Pray this song with the full companion page and its Scripture at Prayers With Promises: ${url}`,
    song: `Find more Malayalam and Hindi Christian songs with lyrics at Prayers With Promises: ${url}`,
    prayer: `Find more prayers for hope, peace and strength at Prayers With Promises: ${url}`,
    "daily-verse": `Read the verse in context and find more Bible verses by topic at Prayers With Promises: ${url}`,
    message: `Read more devotions at Prayers With Promises: ${url}`,
    other: `Visit Prayers With Promises for prayers, songs and Scripture: ${url}`,
  };
  return { text: lines[kind] || lines.other, url, path, label, short };
}

function rewrite(item) {
  const original = item.description || "";
  const kind = classify(item);
  const inv = invitation(item, kind);
  const removed = [];
  const flags = [];
  const kept = [];

  const lines = original.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1] || "";

    if (OLD_DOMAINS.some((re) => re.test(line))) {
      // "The Gospel Words :" label directly above a removed website line stays only as a header.
      removed.push(line.trim());
      if (/thegospelwords|biblequizcompetition/i.test(next) && !next.trim()) i++;
      continue;
    }
    if (/follow us on instagram/i.test(line) && INSTAGRAM.test(next)) {
      if (!flags.some((f) => /Instagram/.test(f))) {
        flags.push(`Instagram link kept for review: ${next.trim()}`);
      }
      kept.push(line);
      continue;
    }
    if (INSTAGRAM.test(line)) {
      if (!flags.some((f) => /Instagram/.test(f))) {
        flags.push(`Instagram link kept for review: ${line.trim()}`);
      }
      kept.push(line);
      continue;
    }
    kept.push(line);
  }

  // Remove a bare label whose only content was a deleted website link.
  let text = kept
    .join("\n")
    .replace(/^(Daily Verse Of Encouragement|Daily Devotional)\n+(?=\n|$)/gim, (m) => "");
  text = text.replace(/The Gospel Words\s*:/gi, "Prayers With Promises:");
  text = text.replace(/The Gospel Words/gi, "Prayers With Promises");
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

  // Drop a now-empty footer label left behind by removed website lines.
  text = text.replace(/\n*Prayers With Promises:\s*$/i, "").trim();

  const alreadyLinked = /prayerswithpromises\.com/i.test(text);
  if (!alreadyLinked) {
    const hashIndex = text.search(/\n#\w/);
    if (hashIndex >= 0) {
      text = `${text.slice(0, hashIndex).trim()}\n\n${inv.text}\n\n${text.slice(hashIndex).trim()}`;
    } else {
      text = `${text}\n\n${inv.text}`;
    }
  } else if (!/utm_source=youtube/.test(text)) {
    flags.push("Description already names prayerswithpromises.com without campaign parameters; left unchanged.");
  }

  if (original.length > 4800) flags.push("Description near YouTube's 5000-character limit; check length before saving.");
  if (/original (audio|video)|orginal (audio|video)|source\s*:/i.test(original)) {
    flags.push("Contains a source or original-video credit; confirm it survives the edit.");
  }
  if (text.length > 5000) flags.push("Proposed text exceeds 5000 characters.");

  const oldRefs = [
    ...(original.match(/[a-z0-9-]+\.(com|org|net|in|co)(\/[^\s)]*)?/gi) || []),
    ...(original.match(/https?:\/\/[^\s)]+/g) || []),
  ];
  const oldSites = [...new Set(oldRefs.filter((u) => /biblequizcompetition|phinstudio|thegospelwords|instagram|cherrydove|blogspot|youtu\.be/i.test(u)))];

  return {
    id: item.id,
    title: item.title,
    kind,
    isShortLikely: item.lengthSeconds > 0 && item.lengthSeconds <= 60,
    lengthSeconds: item.lengthSeconds || null,
    oldRefs: [...new Set(oldRefs)],
    oldSites,
    removedLines: removed,
    flagged: flags,
    link: inv.url,
    destination: inv.path,
    linkOnProfileForShort: inv.short,
    changed: removed.length > 0 || !alreadyLinked || /the gospel words/i.test(original),
    before: original,
    after: text,
  };
}

const plan = backup.items.map(rewrite);

const byKind = {};
for (const p of plan) byKind[p.kind] = (byKind[p.kind] || 0) + 1;

writeFileSync(
  "channel-audit/website-audit/plan.json",
  JSON.stringify(
    {
      plannedAt: new Date().toISOString(),
      channel: CHANNEL_ID,
      site: SITE,
      note: "Plan only. No Studio change has been applied.",
      counts: {
        total: plan.length,
        needingChange: plan.filter((p) => p.changed).length,
        noChange: plan.filter((p) => !p.changed).length,
        byKind,
      },
      profilePlan: {
        links: [{ title: "Prayers With Promises", url: SITE, position: 1 }],
        description:
          "Prayers With Promises shares Malayalam Christian songs with lyrics, Hindi Christian devotional songs, and short Christian prayers for worship and reflection.\n\nSing along with Malayalam and Manglish lyrics, explore devotional songs, and pray with us through moments of hope, peace, gratitude, and trust in God.\n\nRead the prayers, sing the songs, and read Scripture with us at https://prayerswithpromises.com.\n\nBrowse our Malayalam song, Hindi song, and prayer playlists. Subscribe to Prayers With Promises for more Christian songs and prayers.",
      },
      items: plan,
    },
    null,
    2,
  ) + "\n",
);

const esc = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const rows = plan
  .map(
    (p) =>
      `| ${p.id} | ${esc(p.title).slice(0, 90)} | ${p.kind}${p.isShortLikely ? " (short)" : ""} | ${esc(p.oldSites.join(", ")) || "none"} | ${p.removedLines.length ? `remove ${p.removedLines.length} promo line(s)` : "no promo line"}${p.changed ? "; add site invitation" : ""} | pending | ${p.flagged.length ? "review" : "-"} |`,
  )
  .join("\n");

writeFileSync(
  "channel-audit/website-audit/CHECKLIST.md",
  `# Channel edit checklist — Prayers With Promises

Prepared ${new Date().toISOString()} from public YouTube data only.
No Studio edit has been applied yet. Backup: \`public-backup.json\`.

Total uploads in snapshot: **${plan.length}**. Needing a change: **${plan.filter((p) => p.changed).length}**.
Items by kind: ${Object.entries(byKind).map(([k, v]) => `${k} ${v}`).join(", ")}.

## Channel profile

1. Set website link 1 to \`${SITE}\` (title "Prayers With Promises").
2. Replace the channel description with the copy in \`plan.json\` → \`profilePlan.description\`, so it names the site.
3. Keep the handle \`@prayerswithpromises\`.

## Upload defaults

- Description: one natural invitation to ${SITE}, plus the existing song/prayer text. No generic title, no tag dump.
- Keep the current default visibility and language; do not add new default tags.

## Shorts

YouTube does not make description URLs clickable on Shorts. For Shorts, the invitation stays in the text and the real clickable path is the channel-profile website link and the related long-form video.

## Per-upload plan

| Video ID | Title | Kind | Old website refs | Planned change | Applied | Verified | Notes |
|---|---|---|---|---|---|---|---|
${rows}

## Rules applied

- Remove promo lines for biblequizcompetition.com, phinstudio.com and thegospelwords.com.
- Keep lyrics, timestamps, artist and song credits, original-video credits, and source article links.
- Flag, do not remove, Instagram links and any credit whose status is unclear.
- Add one short website invitation, before the hashtags, to a matching page.
`,
);

console.log(JSON.stringify({
  total: plan.length,
  needingChange: plan.filter((p) => p.changed).length,
  byKind,
  flagged: plan.filter((p) => p.flagged.length).length,
}, null, 2));
