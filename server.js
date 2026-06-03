const http = require("http");
const fs = require("fs/promises");
const path = require("path");
const { URL } = require("url");

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const ROOT = __dirname;
const DATA_PATH = path.join(ROOT, "data", "asoul-data.json");
const VIDEO_CACHE_PATH = path.join(ROOT, "data", "bilibili-videos-cache.json");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

let cachedData = null;
let cachedAt = 0;
let cachedVideoData = null;
let cachedVideoAt = 0;

const sendJson = (res, status, body) => {
  const payload = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(payload);
};

const sendText = (res, status, text) => {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
};

const loadData = async () => {
  const stat = await fs.stat(DATA_PATH);
  if (!cachedData || stat.mtimeMs !== cachedAt) {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    cachedData = JSON.parse(raw);
    cachedAt = stat.mtimeMs;
  }
  return cachedData;
};

const loadVideoData = async () => {
  const stat = await fs.stat(VIDEO_CACHE_PATH);
  if (!cachedVideoData || stat.mtimeMs !== cachedVideoAt) {
    const raw = await fs.readFile(VIDEO_CACHE_PATH, "utf8");
    cachedVideoData = JSON.parse(raw);
    cachedVideoAt = stat.mtimeMs;
  }
  return cachedVideoData;
};

const buildVideoPayload = (videoData, memberId, limit) => {
  const requestedMembers =
    memberId && memberId !== "all"
      ? videoData.members.filter((member) => member.id === memberId)
      : videoData.members;
  const normalizedLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 60) : 24;
  const timelines = {};

  requestedMembers.forEach((member) => {
    timelines[member.id] = (videoData.timelines[member.id] || [])
      .slice()
      .sort((a, b) => b.created - a.created)
      .slice(0, normalizedLimit);
  });

  const all = Object.values(timelines)
    .flat()
    .sort((a, b) => b.created - a.created);

  return {
    generatedAt: videoData.generatedAt,
    source: videoData.source,
    note: videoData.note,
    members: requestedMembers,
    timelines,
    all,
    total: all.length,
    errors: videoData.errors || []
  };
};

const flattenForSearch = (data) => {
  const memberRows = data.members.map((member) => ({
    type: "member",
    title: `${member.name} / ${member.englishName}`,
    subtitle: member.role,
    detail: `${member.summary} ${member.status}`,
    href: "index.html#members",
    avatar: member.avatar,
    keywords: [member.name, member.englishName, member.role, member.status]
  }));

  const zhijiangRows = (data.zhijiangMembers || []).map((member) => ({
    type: "zhijiang",
    title: `${member.name} / ${member.englishName}`,
    subtitle: `${member.accountName} · ${member.role}`,
    detail: `${member.summary} ${member.status} ${member.sign}`,
    href: "index.html#zhijiang",
    avatar: member.avatar,
    keywords: [
      "枝江娱乐",
      "二期",
      "新人",
      member.name,
      member.englishName,
      member.accountName,
      member.role,
      member.status,
      member.sign
    ]
  }));

  const timelineRows = data.timeline.map((event) => ({
    type: "timeline",
    title: `${event.date} ${event.title}`,
    subtitle: `${event.year}`,
    detail: event.detail,
    href: "index.html#timeline",
    keywords: [String(event.year), event.date, event.title]
  }));

  const storyRows = data.stories.map((story) => ({
    type: "story",
    title: story.title,
    subtitle: `${story.year}`,
    detail: story.summary,
    href: "index.html#stories",
    keywords: story.keywords
  }));

  const songRows = (data.songs || []).map((song) => ({
    type: "song",
    title: song.title,
    subtitle: `${song.date} · ${song.type}`,
    detail: `${song.release} · ${song.artists.join(" / ")} · ${song.note}`,
    href: "songs.html",
    keywords: [String(song.year), song.date, song.title, song.type, song.release, ...song.artists]
  }));

  const sourceRows = data.sources.map((source) => ({
    type: "source",
    title: source.label,
    subtitle: "资料来源",
    detail: source.url,
    href: source.url,
    keywords: [source.label, source.url]
  }));

  return [...memberRows, ...zhijiangRows, ...timelineRows, ...storyRows, ...songRows, ...sourceRows];
};

const searchData = (data, query) => {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  return flattenForSearch(data)
    .map((item) => {
      const title = item.title.toLowerCase();
      const haystack = [item.title, item.subtitle, item.detail, ...(item.keywords || [])].join(" ").toLowerCase();
      let score = haystack.includes(normalized) ? normalized.length / Math.max(haystack.length, 1) : 0;
      if (score && title.includes(normalized)) score += 1;
      if (score && (item.type === "member" || item.type === "zhijiang")) score += 0.35;
      if (score && item.type !== "source") score += 0.2;
      return { ...item, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
};

const routeApi = async (req, res, url) => {
  const data = await loadData();
  const route = url.pathname;

  if (route === "/api/health") {
    sendJson(res, 200, {
      ok: true,
      service: "asoul-promo-api",
      updatedAt: data.updatedAt,
      endpoints: [
        "/api/overview",
        "/api/members",
        "/api/zhijiang",
        "/api/timeline",
        "/api/stories",
        "/api/songs",
        "/api/sources",
        "/api/search?q=嘉然",
        "/api/bilibili/members",
        "/api/bilibili/videos?member=all"
      ]
    });
    return true;
  }

  if (route === "/api/overview") {
    sendJson(res, 200, { ...data.overview, updatedAt: data.updatedAt });
    return true;
  }

  if (route === "/api/members") {
    sendJson(res, 200, data.members);
    return true;
  }

  if (route === "/api/zhijiang") {
    sendJson(res, 200, data.zhijiangMembers || []);
    return true;
  }

  if (route === "/api/timeline") {
    const year = url.searchParams.get("year");
    const timeline = year ? data.timeline.filter((event) => String(event.year) === year) : data.timeline;
    sendJson(res, 200, timeline);
    return true;
  }

  if (route === "/api/stories") {
    sendJson(res, 200, data.stories);
    return true;
  }

  if (route === "/api/songs") {
    const year = url.searchParams.get("year");
    const type = url.searchParams.get("type");
    let songs = data.songs || [];
    if (year) songs = songs.filter((song) => String(song.year) === year);
    if (type && type !== "all") songs = songs.filter((song) => song.type === type);
    sendJson(res, 200, songs.slice().sort((a, b) => a.date.localeCompare(b.date)));
    return true;
  }

  if (route === "/api/sources") {
    sendJson(res, 200, data.sources);
    return true;
  }

  if (route === "/api/search") {
    const query = url.searchParams.get("q") || "";
    sendJson(res, 200, { query, results: searchData(data, query) });
    return true;
  }

  if (route === "/api/bilibili/members") {
    const videoData = await loadVideoData();
    sendJson(res, 200, videoData.members);
    return true;
  }

  if (route === "/api/bilibili/videos") {
    const videoData = await loadVideoData();
    const memberId = url.searchParams.get("member") || "all";
    const limit = Number(url.searchParams.get("limit") || 24);
    sendJson(res, 200, buildVideoPayload(videoData, memberId, limit));
    return true;
  }

  sendJson(res, 404, { error: "API endpoint not found" });
  return true;
};

const serveStatic = async (req, res, url) => {
  const requestedPath = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const resolvedPath = path.normalize(path.join(ROOT, requestedPath));

  if (!resolvedPath.startsWith(ROOT)) {
    sendText(res, 403, "Forbidden");
    return;
  }

  try {
    const stat = await fs.stat(resolvedPath);
    const filePath = stat.isDirectory() ? path.join(resolvedPath, "index.html") : resolvedPath;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || "application/octet-stream";
    const body = await fs.readFile(filePath);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store"
    });
    res.end(body);
  } catch (error) {
    if (error.code === "ENOENT") {
      sendText(res, 404, "Not found");
      return;
    }
    throw error;
  }
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
    if (url.pathname.startsWith("/api/")) {
      await routeApi(req, res, url);
      return;
    }
    await serveStatic(req, res, url);
  } catch (error) {
    sendJson(res, 500, { error: "Internal server error", detail: error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`A-SOUL full-stack site running at http://${HOST}:${PORT}/`);
});
