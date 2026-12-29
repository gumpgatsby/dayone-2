# DayOne 2.0

个人生活与成长中枢，静态 PWA + Supabase Auth/Postgres/Storage。

## 配置

编辑 `config.js`：
- `SUPABASE_URL`：Supabase Project URL
- `SUPABASE_ANON_KEY`：Publishable key（或旧版 anon key）

不要填写或提交 `service_role` / `sb_secret`。

## GitHub Pages

仓库根目录发布即可。Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`。

## 当前功能

- 邮箱密码注册、登录、退出
- 首页数据总览
- 时间事件、任务、习惯、医学知识点、科研项目、恋爱回忆的新增/查看/删除
- 专注计时与云端保存
- 深浅主题切换
- PWA 安装基础支持

## 说明

完整模块版本包含任务状态管理、习惯每日打卡、专注统计、科研项目/日志/文献，以及恋爱回忆/地点/纪念日/约会灵感/计划/愿望清单。地图与照片上传、数据导出及更细致的分析可在后续迭代继续增强。所有写入均使用 Supabase 当前登录用户的 `user_id`，并依赖数据库 RLS。

## 完整模块升级

更新前先备份仓库。将升级包中的 `app.js`、`styles.css`、`sw.js`、`migration_full_modules.sql` 上传到仓库根目录；保留当前 `config.js`，不要替换 Supabase 连接配置。首次升级需在 Supabase SQL Editor 执行 `migration_full_modules.sql`。
