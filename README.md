# A-SOUL 宣传网站

这是一个非官方粉丝向 A-SOUL 宣传网站，包含前端页面和本地 Node.js 后端 API。

首页包含 A-SOUL 经典成员介绍、枝江娱乐二期新人板块、2020-2025 时间线、详细事件经过；搜索页可单独检索成员、枝江新人、事件、歌曲与资料来源。

## 运行方式

D 盘导出版默认目录：

```text
D:\ASOUL_Promo_Site_20260603_054429
```

最方便的启动方式是在目录里双击：

```text
start-backend.bat
```

也可以在本目录打开 PowerShell，执行：

```powershell
.\start-backend.ps1
```

手动启动方式：

```powershell
node server.js
```

或：

```powershell
npm start
```

然后访问：

```text
http://127.0.0.1:8787/index.html
```

资料搜索页：

```text
http://127.0.0.1:8787/search.html
```

成员视频发布时间线页面：

```text
http://127.0.0.1:8787/videos.html
```

歌曲发布时间线页面：

```text
http://127.0.0.1:8787/songs.html
```

后端链接教程：

```text
http://127.0.0.1:8787/backend-guide.html
```

停止服务：

```powershell
.\stop-backend.ps1
```

如果服务是在当前窗口里启动的，也可以按 `Ctrl+C` 停止。

如果系统里的 `node` 命令不可用，也可以使用 Codex 运行环境里的 Node.js，或安装 Node.js 后再执行。

## API

- `/api/health`
- `/api/overview`
- `/api/members`
- `/api/zhijiang`
- `/api/timeline`
- `/api/stories`
- `/api/songs`
- `/api/sources`
- `/api/search?q=嘉然`
- `/api/bilibili/members`
- `/api/bilibili/videos?member=all&limit=24`

## 目录说明

- `index.html`：前端页面
- `styles.css`：页面样式
- `script.js`：前端交互和 API 调用
- `server.js`：本地后端服务
- `data/asoul-data.json`：成员、枝江娱乐二期新人、时间线、事件经过、歌曲和来源数据
- `data/bilibili-videos-cache.json`：五位成员 B站主页视频时间线缓存
- `search.html`：独立资料搜索页
- `backend-guide.html`：后端链接教程
- `songs.html` / `songs.js`：歌曲发布时间线页面
- `videos.html` / `videos.js`：成员视频发布时间线页面
- `assets/`：宣传主图等资源
