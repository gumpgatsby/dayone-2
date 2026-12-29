# DayOne v8：专属图标与登录界面统一

## 本次改动
- 新增 180×180 Apple Touch Icon，供 iPhone/iPad 添加到主屏幕使用。
- 新增 192×192、512×512 PNG PWA 图标，并配置 maskable 图标。
- 更新 SVG 浏览器 favicon。
- 更新 manifest 的名称、主题色、背景色与图标声明。
- 登录页改为星空花园 + 奶油色登录卡片的温暖视觉，保留原有登录、注册、忘记密码、密码恢复表单 ID 和 Supabase 调用逻辑。
- 登录页适配窄屏手机、平板和桌面；加入减少动态效果偏好支持。
- 更新 Service Worker 缓存版本及预缓存资源。

## 上传
将本包中的以下文件/目录上传到 GitHub 仓库根目录并覆盖：
- `index.html`
- `styles.css`
- `sw.js`
- `manifest.webmanifest`
- `assets/`（包含 icon.svg、icon-192.png、icon-512.png、apple-touch-icon.png）

**不要覆盖 `app.js` 和 `config.js`。** 本次未修改业务逻辑，也不需要执行 SQL。

## iPhone/iPad 重新添加图标
1. 等 GitHub Pages 部署完成。
2. 在 Safari 打开 DayOne 网站，先刷新一次。
3. 如果主屏幕已有旧 DayOne 图标，先长按移除旧图标（选择从主屏幕移除，不是删除网站数据）。
4. Safari 分享 → 添加到主屏幕。
5. 添加后如仍显示旧图标，关闭 Safari/PWA 后重新打开；必要时清理该网站缓存后再添加。

## 验证
本次仅做静态文件检查、JSON 解析、ZIP 完整性检查与原有 Supabase 登录代码保留核对；没有真实登录或 iPhone/iPad 真机测试。
