const header = document.querySelector("[data-header]");
const navLinks = [...document.querySelectorAll(".nav-links a")];
const officialMenu = document.querySelector(".official-menu");
const sections = navLinks
  .filter((link) => link.getAttribute("href")?.startsWith("#"))
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const apiApp = document.querySelector("[data-api-app]");
const apiStatus = document.querySelector("[data-api-status]");
const apiStats = document.querySelector("[data-api-stats]");
const apiSearch = document.querySelector("[data-api-search]");
const apiFilter = document.querySelector("[data-api-filter]");
const apiResults = document.querySelector("[data-api-results]");

const typeLabels = {
  member: "成员",
  zhijiang: "枝江新人",
  timeline: "时间线",
  story: "事件经过",
  song: "歌曲",
  source: "来源"
};

const apiState = {
  overview: null,
  members: [],
  zhijiangMembers: [],
  timeline: [],
  stories: [],
  songs: [],
  sources: []
};

const setHeaderState = () => {
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

const setActiveLink = () => {
  if (!sections.length) return;
  const current = sections.findLast((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= 140;
  });

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("is-active", href?.startsWith("#") && current && href === `#${current.id}`);
  });
};

setHeaderState();
setActiveLink();

window.addEventListener("scroll", () => {
  setHeaderState();
  setActiveLink();
});

document.addEventListener("click", (event) => {
  if (!officialMenu || officialMenu.contains(event.target)) return;
  officialMenu.open = false;
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && officialMenu) {
    officialMenu.open = false;
  }
});

officialMenu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    officialMenu.open = false;
  });
});

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const fetchJson = async (endpoint) => {
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`${endpoint} 返回 ${response.status}`);
  }
  return response.json();
};

const setApiStatus = (text, className) => {
  if (!apiStatus) return;
  apiStatus.textContent = text;
  apiStatus.className = `api-status ${className}`;
};

const buildRecords = () => {
  const memberRecords = apiState.members.map((member) => ({
    type: "member",
    title: `${member.name} / ${member.englishName}`,
    subtitle: member.role,
    detail: `${member.summary} 状态：${member.status}`,
    href: "index.html#members",
    avatar: member.avatar
  }));

  const zhijiangRecords = apiState.zhijiangMembers.map((member) => ({
    type: "zhijiang",
    title: `${member.name} / ${member.englishName}`,
    subtitle: `${member.accountName} · ${member.role}`,
    detail: `${member.summary} 账号签名：${member.sign}`,
    href: "index.html#zhijiang",
    avatar: member.avatar
  }));

  const timelineRecords = apiState.timeline.map((event) => ({
    type: "timeline",
    title: `${event.date} ${event.title}`,
    subtitle: `${event.year}`,
    detail: event.detail,
    href: "index.html#timeline"
  }));

  const storyRecords = apiState.stories.map((story) => ({
    type: "story",
    title: story.title,
    subtitle: `${story.year}`,
    detail: story.summary,
    href: "index.html#stories"
  }));

  const songRecords = apiState.songs.map((song) => ({
    type: "song",
    title: song.title,
    subtitle: `${song.date} · ${song.type}`,
    detail: `${song.release} · ${song.artists.join(" / ")} · ${song.note}`,
    href: "songs.html"
  }));

  const sourceRecords = apiState.sources.map((source) => ({
    type: "source",
    title: source.label,
    subtitle: "资料来源",
    detail: source.url,
    href: source.url
  }));

  return [...memberRecords, ...zhijiangRecords, ...storyRecords, ...songRecords, ...timelineRecords, ...sourceRecords];
};

const renderStats = () => {
  if (!apiStats) return;
  const stats = [
    { label: "成员资料", value: apiState.members.length },
    { label: "二期新人", value: apiState.zhijiangMembers.length },
    { label: "时间线事件", value: apiState.timeline.length },
    { label: "详细事件主线", value: apiState.stories.length },
    { label: "歌曲条目", value: apiState.songs.length },
    { label: "资料来源", value: apiState.sources.length }
  ];

  apiStats.innerHTML = stats
    .map(
      (item) => `
        <div class="api-stat">
          <strong>${escapeHtml(item.value)}</strong>
          <span>${escapeHtml(item.label)}</span>
        </div>
      `
    )
    .join("");
};

const renderResults = (records) => {
  if (!apiResults) return;
  if (!records.length) {
    apiResults.innerHTML = '<p class="api-empty">没有找到匹配资料，可以换一个关键词试试。</p>';
    return;
  }

  apiResults.innerHTML = records
    .map((record) => {
      const isExternal = /^https?:\/\//.test(record.href);
      const avatar = record.avatar
        ? `<img class="api-result-avatar" src="${escapeHtml(record.avatar)}" alt="${escapeHtml(record.title)}头像" />`
        : "";
      return `
        <article class="api-result">
          <span class="api-result-type">${escapeHtml(typeLabels[record.type] || record.type)}</span>
          <div class="api-result-body">
            <div class="api-result-heading${record.avatar ? " has-avatar" : ""}">
              ${avatar}
              <div>
                <h4>${escapeHtml(record.title)}</h4>
                <small>${escapeHtml(record.subtitle)}</small>
              </div>
            </div>
            <p>${escapeHtml(record.detail)}</p>
          </div>
          <a class="api-result-link" href="${escapeHtml(record.href)}" ${isExternal ? 'target="_blank" rel="noreferrer"' : ""}>
            查看
          </a>
        </article>
      `;
    })
    .join("");
};

const getFilteredRecords = () => {
  const filter = apiFilter?.value || "all";
  const records = buildRecords();
  return filter === "all" ? records : records.filter((record) => record.type === filter);
};

const updateApiResults = async () => {
  const query = apiSearch?.value.trim() || "";
  const filter = apiFilter?.value || "all";

  if (!query) {
    renderResults(getFilteredRecords());
    return;
  }

  try {
    const payload = await fetchJson(`/api/search?q=${encodeURIComponent(query)}`);
    const results =
      filter === "all" ? payload.results : payload.results.filter((record) => record.type === filter);
    renderResults(results);
  } catch (error) {
    apiResults.innerHTML = `<p class="api-empty">搜索暂时不可用：${escapeHtml(error.message)}</p>`;
  }
};

const debounce = (fn, wait = 220) => {
  let timer = 0;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), wait);
  };
};

const initApiLibrary = async () => {
  if (!apiApp) return;

  try {
    const [overview, members, zhijiangMembers, timeline, stories, songs, sources] = await Promise.all([
      fetchJson("/api/overview"),
      fetchJson("/api/members"),
      fetchJson("/api/zhijiang"),
      fetchJson("/api/timeline"),
      fetchJson("/api/stories"),
      fetchJson("/api/songs"),
      fetchJson("/api/sources")
    ]);

    apiState.overview = overview;
    apiState.members = members;
    apiState.zhijiangMembers = zhijiangMembers;
    apiState.timeline = timeline;
    apiState.stories = stories;
    apiState.songs = songs;
    apiState.sources = sources;

    setApiStatus(`资料索引已连接 · ${overview.updatedAt || "资料已载入"}`, "is-ready");
    renderStats();
    renderResults(getFilteredRecords());
  } catch (error) {
    setApiStatus("资料索引未连接", "is-error");
    apiResults.innerHTML = `<p class="api-empty">无法读取资料索引：${escapeHtml(error.message)}</p>`;
  }
};

apiSearch?.addEventListener("input", debounce(updateApiResults));
apiFilter?.addEventListener("change", updateApiResults);
initApiLibrary();
