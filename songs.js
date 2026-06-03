const songStatus = document.querySelector("[data-song-status]");
const songTotal = document.querySelector("[data-song-total]");
const songTimeline = document.querySelector("[data-song-timeline]");
const songSearch = document.querySelector("[data-song-search]");
const songType = document.querySelector("[data-song-type]");

const songState = {
  songs: [],
  query: "",
  type: "all"
};

const setSongStatus = (text) => {
  if (songStatus) songStatus.textContent = text;
};

const formatSongDate = (value) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" });
};

const songMatches = (song) => {
  const query = songState.query.trim().toLowerCase();
  if (songState.type !== "all" && song.type !== songState.type) return false;
  if (!query) return true;
  const haystack = [song.title, song.type, song.release, song.note, song.date, song.year, ...song.artists]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
};

const groupByYear = (songs) =>
  songs.reduce((groups, song) => {
    groups[song.year] ||= [];
    groups[song.year].push(song);
    return groups;
  }, {});

const renderTypeOptions = () => {
  if (!songType) return;
  const types = [...new Set(songState.songs.map((song) => song.type))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  songType.innerHTML = [
    '<option value="all">全部类型</option>',
    ...types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`)
  ].join("");
};

const renderSong = (song) => `
  <article class="song-card">
    <div class="song-date">
      <time datetime="${escapeHtml(song.date)}">${escapeHtml(formatSongDate(song.date))}</time>
      <span>${escapeHtml(song.type)}</span>
    </div>
    <div class="song-body">
      <h3>${escapeHtml(song.title)}</h3>
      <p>${escapeHtml(song.note)}</p>
      <div class="song-meta">
        <span>${escapeHtml(song.release)}</span>
        <span>演唱：${escapeHtml(song.artists.join(" / "))}</span>
      </div>
      <a class="song-search-link" href="https://search.bilibili.com/all?keyword=${encodeURIComponent(
        `A-SOUL ${song.title}`
      )}" target="_blank" rel="noreferrer">B站搜索</a>
    </div>
  </article>
`;

const renderSongs = () => {
  if (!songTimeline) return;
  const filtered = songState.songs.filter(songMatches);
  if (!filtered.length) {
    songTimeline.innerHTML = '<p class="api-empty">没有匹配到歌曲，可以换一个关键词或类型。</p>';
    return;
  }

  const groups = groupByYear(filtered);
  const years = Object.keys(groups).sort((a, b) => Number(a) - Number(b));

  songTimeline.innerHTML = years
    .map(
      (year) => `
        <section class="song-year-block">
          <div class="song-year">${escapeHtml(year)}</div>
          <div class="song-year-list">
            ${groups[year].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, "zh-CN")).map(renderSong).join("")}
          </div>
        </section>
      `
    )
    .join("");
};

const loadSongs = async () => {
  try {
    const response = await fetch("/api/songs");
    if (!response.ok) throw new Error(`接口返回 ${response.status}`);
    songState.songs = await response.json();
    setSongStatus("歌曲资料已载入");
    if (songTotal) songTotal.textContent = songState.songs.length;
    renderTypeOptions();
    renderSongs();
  } catch (error) {
    setSongStatus("歌曲资料暂时不可用");
    if (songTotal) songTotal.textContent = "0";
    if (songTimeline) {
      songTimeline.innerHTML = `<p class="api-empty">无法读取歌曲时间线：${escapeHtml(error.message)}</p>`;
    }
  }
};

const debounceSong = (fn, wait = 180) => {
  let timer = 0;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), wait);
  };
};

songSearch?.addEventListener(
  "input",
  debounceSong(() => {
    songState.query = songSearch.value;
    renderSongs();
  })
);

songType?.addEventListener("change", () => {
  songState.type = songType.value;
  renderSongs();
});

loadSongs();
