# Shadcn Vue Admin

一个中英双语后台管理模板，使用 Vite、Vue 3、TypeScript、Vue Router 和 shadcn-vue。演示数据由前端提供，可以直接运行。

## 本地启动

Node.js 需要 20.19+ 或 22.12+。

```bash
npm ci
npm run dev
```

打开终端显示的地址。要用同一局域网中的 iPad 或手机查看，运行 `npm run dev -- --host 0.0.0.0`，然后在设备上打开终端显示的 Network 地址。

```bash
npm run typecheck  # 检查 TypeScript 和 Vue 模板
npm run build      # 检查并生成 dist/
npm run preview    # 预览构建结果
```

## 功能与布局

- 经营概览展示营收、订单量、活跃客户和转化率。支持切换 7、30、90 天周期，查看营收与流量图表及导出 CSV。
- 订单、商品和客户列表支持搜索、状态筛选、分页、新增和编辑。详情抽屉可以直接进入编辑，窄屏列表自动切换为卡片。
- 顶部支持全局搜索（Ctrl / ⌘ + K）和通知。系统设置可更改工作台名称、默认时区和通知偏好。
- 右上角「界面偏好」分为外观、布局、快捷键和通用。支持预设和自定义主题色、七种导航布局、侧栏宽度与折叠、顶栏、面包屑、工具位置、页脚、水印和页面动效。手机 H5 使用抽屉导航。
- 页面标签栏支持固定、刷新、最大化、拖拽排序、数量限制和刷新恢复。可配置关闭标签后的返回方式、滚轮、中键和标签样式。
- 可切换简体中文和 English。锁屏和退出适用于本地演示会话。生产构建提供 `version.json`，将其与静态站点一起发布即可检测新版构建。
- 「组件示例」可以试用表单控件、消息提示、确认弹窗、详情描述和分页。
- 业务记录、工作台设置和界面偏好保存在当前浏览器。界面偏好可单独恢复默认。

## 扩展位置

- `src/router.ts` 注册页面并定义导航。项目使用哈希路由，可由静态服务器托管。
- `src/views/` 包含概览、业务页面和组件示例。`src/data/appearance.ts` 管理界面偏好。
- `src/components/layout/` 放置导航、页面标签和偏好抽屉。`src/components/management/` 放置业务详情抽屉。
- `src/components/ui/` 放置 shadcn-vue 组件。`components.json` 定义 CLI 使用的目录与别名。
- `src/style.css` 定义全局主题、应用外壳和响应式布局。

本项目的布局、偏好和组件组织参考 Vben Admin。[偏好配置](https://doc.vben.pro/guide/essentials/settings.html) · [组件文档](https://doc.vben.pro/en/components/introduction.html)
