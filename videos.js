const videoStatus = document.querySelector("[data-video-status]");
const videoTotal = document.querySelector("[data-video-total]");
const videoJumps = document.querySelector("[data-video-jumps]");
const videoSections = document.querySelector("[data-video-sections]");
const videoSearch = document.querySelector("[data-video-search]");

const videoState = {
  payload: null,
  query: ""
};

const memberLabels = {
  ava: "向晚",
  bella: "贝拉",
  carol: "珈乐",
  diana: "嘉然",
  eileen: "乃琳"
};

const setVideoStatus = (text) => {
  if (videoStatus) videoStatus.textContent = text;
};

const formatNumber = (value) => {
  const number = Number(value) || 0;
  if (number >= 10000) return `${(number / 10000).toFixed(number >= 100000 ? 0 : 1)}万`;
  return String(number);
};

const formatDate = (date) => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" });
};

const matchesQuery = (video, query) => {
  if (!query) return true;
  const haystack = [video.title, video.description, video.bvid, video.memberName, video.displayName, video.author]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
};

const renderJumps = (members) => {
  if (!videoJumps) return;
  videoJumps.innerHTML = members
    .map(
      (member) => `
        <a class="member-jump ${member.color || ""}" href="#videos-${member.id}">
          <span>${escapeHtml(member.name)}</span>
          <small>${escapeHtml(member.displayName)}</small>
        </a>
      `
    )
    .join("");
};

const renderVideoCard = (video) => `
  <article class="video-card">
    <a class="video-cover" href="${escapeHtml(video.url)}" target="_blank" rel="noreferrer" aria-label="打开 ${escapeHtml(
      video.title
    )}">
      <img src="${escapeHtml(video.pic)}" alt="" loading="lazy" referrerpolicy="no-referrer" />
      <span>${escapeHtml(video.length || "")}</span>
    </a>
    <div class="video-info">
      <time datetime="${escapeHtml(video.date)}">${escapeHtml(formatDate(video.date))}</time>
      <h3>${escapeHtml(video.title)}</h3>
      <p>${escapeHtml(video.description || "暂无简介。")}</p>
      <div class="video-meta">
        <span>BV：${escapeHtml(video.bvid)}</span>
        <span>播放 ${escapeHtml(formatNumber(video.play))}</span>
        <span>弹幕 ${escapeHtml(formatNumber(video.danmaku))}</span>
      </div>
      <a class="video-link" href="${escapeHtml(video.url)}" target="_blank" rel="noreferrer">看视频</a>
    </div>
  </article>
`;

const renderSections = () => {
  if (!videoSections || !videoState.payload) return;
  const { members, timelines } = videoState.payload;
  const query = videoState.query.trim();

  const html = members
    .map((member) => {
      const videos = (timelines[member.id] || []).filter((video) => matchesQuery(video, query));
      return `
        <section class="member-video-section ${member.color || ""}" id="videos-${member.id}">
          <div class="member-video-head">
            <div>
              <p class="eyebrow">${escapeHtml(member.englishName)} / ${escapeHtml(member.displayName)}</p>
              <h2>${escapeHtml(member.name)}的视频时间线</h2>
            </div>
            <a href="https://space.bilibili.com/${escapeHtml(member.mid)}" target="_blank" rel="noreferrer">
              B站主页
            </a>
          </div>
          ${
            videos.length
              ? `<div class="video-timeline-list">${videos.map(renderVideoCard).join("")}</div>`
              : `<p class="api-empty">当前关键词下没有匹配视频。可以清空搜索，或直接进入成员 B站主页查看。</p>`
          }
        </section>
      `;
    })
    .join("");

  videoSections.innerHTML = html;
};

const loadVideos = async () => {
  try {
    const response = await fetch("/api/bilibili/videos?member=all&limit=24");
    if (!response.ok) throw new Error(`接口返回 ${response.status}`);
    const payload = await response.json();
    videoState.payload = payload;
    setVideoStatus(`视频资料已载入 · 缓存 ${formatDate(payload.generatedAt)}`);
    if (videoTotal) videoTotal.textContent = payload.total;
    renderJumps(payload.members);
    renderSections();
  } catch (error) {
    setVideoStatus("视频资料暂时不可用");
    if (videoTotal) videoTotal.textContent = "0";
    if (videoSections) {
      videoSections.innerHTML = `<p class="api-empty">无法读取视频时间线：${escapeHtml(error.message)}</p>`;
    }
  }
};

const debounceVideo = (fn, wait = 180) => {
  let timer = 0;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), wait);
  };
};

videoSearch?.addEventListener(
  "input",
  debounceVideo(() => {
    videoState.query = videoSearch.value;
    renderSections();
  })
);

loadVideos();
