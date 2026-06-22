# 部署说明：Vercel First, Supabase Later

当前 v0.4 是一个纯静态网页工具，可以先部署到 Vercel，作为可访问的 hosted demo。

## 当前部署方式

当前版本不需要服务器、数据库或环境变量。

Vercel 设置：

- Framework Preset: `Other`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

## 本地检查

```bash
npm run build
npm run preview
```

然后打开：

```text
http://localhost:4173
```

## 用 Vercel CLI 部署

如果本机已经安装并登录 Vercel：

```bash
npm install -g vercel
vercel login
vercel
```

第一次部署时按提示选择：

- Set up and deploy: `Y`
- Framework: `Other`
- Build Command: `npm run build`
- Output Directory: `dist`

正式生产部署：

```bash
vercel --prod
```

## 用 GitHub + Vercel 部署

1. 把 `jujubit-social-listening-web` 推到 GitHub 仓库。
2. 打开 Vercel Dashboard。
3. Import Git Repository。
4. 选择该仓库。
5. 确认 build settings：
   - Build Command: `npm run build`
   - Output Directory: `dist`
6. Deploy。

## 当前限制

部署到 Vercel 后，网页所有人都能打开，但数据仍然存在每个人自己的浏览器 localStorage 中。

这意味着：

- 同事可以访问同一个网址。
- 但每个人看到的是自己的本地数据。
- 多人数据不会自动同步。
- 团队协作仍需要导出/导入 CSV。

## 后续 Supabase 路线

下一步接 Supabase 后，可以把 localStorage 升级为云端数据库。

建议表结构：

- `cases`
- `keyword_groups`
- `monitoring_targets`
- `research_briefs`
- `reports`
- `users`
- `teams`

建议优先级：

1. Supabase project setup
2. Database schema
3. Replace localStorage read/write
4. Add simple authentication
5. Add collector/owner fields
6. Add team workspace support
7. Keep CSV import/export as backup

