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


## 生活与记忆升级（v1）

新增「生活与记忆」页面，包含：
- 人生宇宙入口
- 个人记忆时间轴与多照片上传
- 私有 Supabase Storage 照片存储（短期签名 URL）
- 年度人生热力图
- 每日情绪天气
- 基于现有记录的年度人生报告（可打印为 PDF）

### 升级步骤
1. 在 Supabase Dashboard → SQL Editor 执行 `migration_life_memories.sql`。
2. 将本升级包中的项目文件覆盖到 GitHub 仓库对应文件，但保留原有 `config.js`，不要覆盖或删除。
3. 确认 GitHub Pages 部署完成后，关闭并重新打开 DayOne；如旧缓存未刷新，可退出后重新进入或刷新页面。
4. 登录后进入「生活与记忆」→「记忆相册」，先创建一条文字记忆，再选择照片上传。
5. 同一账号在 iPhone 和 iPad 登录后，照片通过云端 Storage 同步。

### 照片规则
- 私有 Bucket：`dayone-memories`
- 每条记忆最多选择 10 张照片
- 单张照片最大 15 MB
- 支持 JPEG、PNG、WebP、HEIC/HEIF（实际浏览器解码能力依设备而异）
- 照片通过 1 小时有效的 Signed URL 显示，不使用公开 URL
- 删除记忆时同时删除关联照片

注意：本次升级不修改 `config.js`，不创建共享账号或共享空间。
