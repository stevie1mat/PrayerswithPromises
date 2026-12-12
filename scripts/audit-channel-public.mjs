// Read-only public audit of the Prayers With Promises channel.
// Uses YouTube's public web data only. No API key, cookies or account access.
// Writes a public metadata snapshot; CHANNEL_AUDIT_OUTPUT can preserve an earlier backup.
import { writeFile, mkdir } from "node:fs/promises";

const CHANNEL = "UCLYAvOLIC0vYV9mnIaqXLXQ";
const CTX = {
  client: {
    clientName: "WEB",
    clientVersion: "2.20241126.01.00",
    hl: "en",
    gl: "US",
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function browse(body, tries = 4) {
  for (let a = 1; a <= tries; a++) {
    try {
      const r = await fetch(`https://www.youtube.com/youtubei/v1/browse`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ context: CTX, ...body }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (a === tries) throw e;
      await sleep(1500 * a);
    }
  }
}

function walk(node, fn) {
  if (!node || typeof node !== "object") return;
  fn(node);
  for (const v of Object.values(node)) {
    if (Array.isArray(v)) v.forEach((c) => walk(c, fn));
    else if (v && typeof v === "object") walk(v, fn);
  }
}

function tabsOf(json) {
  const tabs = [];
  walk(json, (n) => {
    const t = n.tabRenderer;
    if (t?.endpoint?.browseEndpoint?.params) {
      tabs.push({ title: t.title, params: t.endpoint.browseEndpoint.params });
    }
  });
  return tabs;
}

function pickVideo(item) {
  if (item.videoRenderer?.videoId) {
    const r = item.videoRenderer;
    return {
      id: r.videoId,
      title: (r.title?.runs?.map((x) => x.text).join("") || r.title?.simpleText || "").trim(),
      views: r.viewCountText?.simpleText || r.shortViewCountText?.simpleText || "",
      published: r.publishedTimeText?.simpleText || "",
      length: r.lengthText?.simpleText || "",
    };
  }
  const rawId = item.lockupViewModel?.contentId || "";
  if (/^(video:)?[A-Za-z0-9_-]{11}$/.test(rawId)) {
    const l = item.lockupViewModel;
    const meta = l.metadata?.lockupMetadataViewModel;
    const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows || [];
    const texts = rows.flatMap((row) => (row.metadataParts || []).map((p) => p.text?.content || ""));
    const badges =
      l.contentImage?.thumbnailViewModel?.overlays?.flatMap((o) =>
        (o.thumbnailOverlayBadgeViewModel?.thumbnailBadges || []).map(
          (b) => b.thumbnailBadgeViewModel?.text || "",
        ),
      ) || [];
    return {
      id: rawId.replace(/^video:/, ""),
      title: (meta?.title?.content || "").trim(),
      views: texts[0] || "",
      published: texts[1] || "",
      length: badges.filter(Boolean)[0] || "",
    };
  }
  return null;
}

function findToken(node) {
  let token = null;
  walk(node, (n) => {
    if (!token && n.continuationCommand?.token) token = n.continuationCommand.token;
  });
  return token;
}

async function collectTab(params, browseId = CHANNEL) {
  const found = new Map();
  let json = await browse({ browseId, params });
  for (let page = 0; page < 80; page++) {
    walk(json, (n) => {
      const v = pickVideo(n);
      if (v && v.id && v.title && !found.has(v.id)) found.set(v.id, v);
    });
    const token = findToken(json);
    if (!token) break;
    await sleep(350);
    json = await browse({ continuation: token });
  }
  return found;
}

async function details(id) {
  for (let a = 1; a <= 4; a++) {
    try {
      const r = await fetch(`https://www.youtube.com/youtubei/v1/player`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ context: CTX, videoId: id }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      return {
        metadataAvailable: Boolean(j.videoDetails),
        channelId: j.videoDetails?.channelId || "",
        description: j.videoDetails?.shortDescription || "",
        keywords: j.videoDetails?.keywords || [],
        category: j.microformat?.playerMicroformatRenderer?.category || "",
        lengthSeconds: Number(j.microformat?.playerMicroformatRenderer?.lengthSeconds || 0),
        publishDate: j.microformat?.playerMicroformatRenderer?.publishDate || "",
        playability: j.playabilityStatus?.status || "",
      };
    } catch (e) {
      if (a === 4) return { error: String(e), description: "", keywords: [] };
      await sleep(1200 * a);
    }
  }
}

function channelInfo(json) {
  let description = "";
  let links = [];
  walk(json, (n) => {
    if (!description && n.metadata?.channelMetadataRenderer?.description) {
      description = n.metadata.channelMetadataRenderer.description;
    }
    if (!description && n.channelMetadataRenderer?.description) {
      description = n.channelMetadataRenderer.description;
    }
  });
  walk(json, (n) => {
    const l = n.channelExternalLinkViewModel;
    if (l?.title?.content) {
      links.push({ title: l.title.content, link: l.link?.content || "" });
    }
  });
  return { description, links };
}

console.log("Reading channel tabs...");
const home = await browse({ browseId: CHANNEL });
const tabs = tabsOf(home);
console.log("tabs:", tabs.map((t) => t.title).join(", "));
const channel = channelInfo(home);

const byTitle = (name) => tabs.find((t) => (t.title || "").toLowerCase() === name)?.params;
const videoParams = byTitle("videos");
const shortParams = byTitle("shorts");

const videos = videoParams ? await collectTab(videoParams) : new Map();
console.log("videos tab:", videos.size);
const shorts = shortParams ? await collectTab(shortParams) : new Map();
console.log("shorts tab:", shorts.size);

const uploads = await collectTab(undefined, `VLUU${CHANNEL.slice(2)}`);
console.log("uploads playlist:", uploads.size);

const all = new Map([...uploads, ...videos, ...shorts]);
console.log("unique uploads:", all.size);

const path = process.env.CHANNEL_AUDIT_OUTPUT || "channel-audit/website-audit/public-backup.json";
const { dirname } = await import("node:path");
await mkdir(dirname(path), { recursive: true });
const out = [];
const pending = [...all.values()];
let cursor = 0;
const snapshot = () => ({capturedAt:new Date().toISOString(),channel:CHANNEL,source:"public YouTube web data (no account access; no API key)",channelDescription:channel.description,channelLinks:channel.links,counts:{videosTab:videos.size,shortsTab:shorts.size,uploadsPlaylist:uploads.size,total:all.size,captured:out.length},items:out});
// Each completed description is flushed so an interrupted audit remains reviewable.
const { appendFile } = await import("node:fs/promises");
const incremental = path.replace(/\.json$/, ".jsonl");
await writeFile(incremental, "");
await Promise.all(Array.from({length:4}, async()=>{
 while(cursor<pending.length){
  const v=pending[cursor++];
  const d=await details(v.id);
  const item={...v,...d,kind:shorts.has(v.id)&&!videos.has(v.id)?"short":"upload"};
  out.push(item);
  await appendFile(incremental,JSON.stringify(item)+"\n");
  if(out.length%25===0)console.log("descriptions:",out.length,"/",pending.length);
 }
}));
await writeFile(path,JSON.stringify(snapshot(),null,2)+"\n");
console.log("wrote",path);
