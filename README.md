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


## 存储空间管理升级（v2）
新增「生活与记忆 → 存储管理」：
- 递归扫描当前账号在 `dayone-memories` 私有 Bucket 下的文件，统计文件数与实际字节数。
- 按照片大小排序，显示关联记忆和上传时间（若 Storage 返回该字段）。
- 支持删除单张照片，并同步更新 `memory_entries.photos`。
- 默认按 Supabase Free 1 GB 作为显示额度参考；可在页面修改参考额度，修改仅保存在当前设备，不会改变 Supabase 套餐或服务器限制。
- 此统计仅覆盖 DayOne 的 `dayone-memories` Bucket，不包含 Supabase 项目其他 Bucket、数据库、日志或备份占用。

升级时将本包文件覆盖到仓库根目录对应文件，保留 `config.js`。本次不需要额外 SQL 迁移。


## 账户与数据中心升级（v3）
新增侧边栏「账户与数据」：
- 账户安全：查看当前邮箱、账户创建/最近登录信息；验证当前密码后修改密码；验证当前密码后发起邮箱变更（需新邮箱确认）。
- 忘记密码：登录页发送 Supabase 密码重置邮件；打开邮件链接后设置新密码。
- 会话管理：退出当前设备沿用原有按钮；支持退出所有设备。Supabase 客户端不提供完整设备清单，因此不显示虚构的设备列表。
- 数据中心：显示当前已加载数据概览、重新同步、跳转照片存储管理。
- 完整备份：按分页重新读取当前用户的全部业务表，并尝试把 `dayone-memories` 私有 Bucket 中的照片一起打包为 ZIP。备份在浏览器本地生成，不包含密码、密钥或认证令牌。

### 升级步骤
1. 备份 GitHub 仓库当前版本。
2. 将升级包中的 `app.js`、`index.html`、`styles.css`、`sw.js` 覆盖仓库根目录对应文件。
3. **保留现有 `config.js`，不要覆盖、删除或重新填写 Supabase / 高德配置。**
4. 等待 GitHub Pages 部署后，关闭旧页面重新打开；如仍是旧版，清除该站点缓存或重新安装 PWA。
5. 进入「账户与数据」分别测试密码修改、邮箱变更入口、重置邮件和数据备份。建议先用少量数据测试 ZIP，再正式备份。

### 安全与限制
- 修改密码/邮箱需要当前密码重新验证；邮箱变更需按 Supabase 邮件确认流程完成。
- 「退出所有设备」会使其他设备的登录会话失效，重新使用时需要登录。
- 完整备份依赖浏览器可加载 JSZip CDN、可访问 Supabase Storage 签名链接及足够的设备内存。若照片很多，建议在电脑端备份；若浏览器下载照片失败，备份会明确显示失败，不会声称备份完整。
- 当前版本不提供浏览器端直接注销 Auth 账户。真正注销必须部署经过身份验证的 Supabase Edge Function，以服务端权限清理 Storage、业务数据并删除 Auth 用户；不能把 service_role 密钥放进 `config.js` 或前端代码。
- 存储空间管理继续沿用 v2 功能；额度只是前端参考值，实际限制以 Supabase 套餐为准。


### 启用真正的账户注销（必须完成服务端部署）
升级包提供 `supabase/functions/delete-account/index.ts`。如果暂时不打算配置 Edge Function，可以不启用注销操作；账户安全、密码/邮箱修改、数据备份不受影响。

1. 在 Supabase Dashboard → Edge Functions 创建 `delete-account` 函数，将该文件内容粘贴部署。
2. 在该函数的 Secrets / Environment Variables 中配置 `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`。最后一项只配置在 Supabase 服务端，绝不可复制到 GitHub 仓库、`config.js` 或浏览器。
3. 确认函数部署成功后，DayOne「账户与数据 → 数据中心」中的注销表单才可使用。
4. 注销前务必在「数据中心」下载 ZIP，并自行检查压缩包内 JSON 和照片文件。

函数会验证当前登录会话，只处理当前用户目录下的 `dayone-memories` 文件，按子表优先顺序清理 DayOne 已知业务表，再调用 Supabase Admin API 删除 Auth 用户。若你额外创建了未列入函数的自定义数据表，应先把它加入清理列表。注销是不可逆操作。


## v4 补充：存储入口与专注统计 UI
- 侧边栏新增「存储空间管理」快捷入口，点击直接进入生活与记忆的存储管理标签。
- 专注统计卡片改为等宽双列布局，避免移动端单位和数字被挤成竖排。
- 最近专注时长小于 1 分钟时按秒显示，不再统一四舍五入为 0 分钟。
- 保留 v3 账户中心、数据导出、生活记忆和私有照片存储逻辑。
