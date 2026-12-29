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

当前版本是第一阶段可运行底座。习惯打卡、知识点复习算法、科研日志/文献的独立管理、恋爱地点地图与照片上传、数据导出及更细致的统计将在后续迭代补齐。所有写入均使用 Supabase 当前登录用户的 `user_id`，并依赖数据库 RLS。
