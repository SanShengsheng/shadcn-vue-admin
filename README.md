# Shadcn Vue Admin

Shadcn Vue Admin 是一个基于 Vue 3、TypeScript、Vite 和 shadcn-vue 的中英双语后台管理模板。项目内置经营报表、业务数据和组件示例，安装依赖即可体验。

当前版本为 `0.1.0`。[查看版本说明](CHANGELOG.md)

## 界面预览

### 经营概览

![浅色主题下的经营指标、营收趋势、流量来源和最近订单](docs/screenshots/dashboard.png)

### 订单管理与三级菜单

![深色主题下展开的业务管理和订单中心，以及订单列表、状态筛选和分页](docs/screenshots/orders-dark.png)

### 界面偏好

![偏好抽屉中的七种导航布局和侧边栏设置](docs/screenshots/preferences.png)

### 移动端

![手机上的待处理订单，列表以卡片展示](docs/screenshots/mobile-orders.png)

## 快速开始

需要 Node.js 20.19 或更高的 20.x 版本，或 Node.js 22.12 及以上版本。在项目目录中运行以下命令。

```bash
npm ci
npm run dev
```

打开 Vite 在终端中显示的本地地址。要从同一局域网中的手机或平板体验，运行 `npm run dev -- --host 0.0.0.0`，然后打开终端显示的 Network 地址。

## 模板功能

- **经营概览与数据分析**展示营收、订单量、活跃客户和转化率。可切换最近 7、30 或 90 天，查看营收趋势、流量来源和最近订单，并从经营概览导出 CSV。
- **业务管理**提供订单、待处理订单、商品和客户页面。订单、商品和客户列表支持关键词搜索、状态筛选、分页、新增与编辑。可从详情抽屉进入编辑，列表在窄屏会切换为卡片。待处理订单仅展示处理中的订单。
- **导航与标签页**提供多级菜单和面包屑。桌面支持侧边导航、双列导航、顶部导航、顶部通栏加侧边导航、顶部混合导航、双列混合导航和内容全屏。移动端使用抽屉导航。页面标签支持固定、拖拽排序、最大化、刷新和恢复上次会话中的标签。
- **界面偏好**包含外观、布局、快捷键与通用设置。可切换浅色、深色或跟随系统，自定义主题色、圆角和字号，其中字号会同步应用到多级菜单。侧栏、顶栏、页脚、工具位置、水印、过渡效果也可调整。偏好支持复制和恢复默认。
- **语言与全局工具**支持简体中文和 English。顶部工具提供全局搜索、通知和其他可配置入口。系统设置可更改工作台名称、时区和通知偏好。
- **组件示例**提供表单、选择器、开关、状态标签、消息提示、确认弹窗、详情描述和分页的可交互用法。

### 快速体验

1. 在「经营概览」切换统计周期，查看图表后点击「导出报表」。
2. 展开「业务管理 → 订单中心」，在「待处理订单」中打开一条记录的详情。
3. 点击右上角界面偏好图标，切换导航布局或字号。也可以用 `Ctrl + K` 搜索页面或记录，macOS 使用 `⌘ + K`。

## 类型检查、构建和部署

```bash
npm run typecheck  # 检查 TypeScript 和 Vue 模板
npm run build      # 检查并构建到 dist/
npm run preview    # 本地预览生产构建
```

部署时将 `dist/` 的全部内容上传到静态托管服务。项目采用哈希路由，页面间跳转由前端处理。若使用版本更新提示，请随产物一起发布 `dist/version.json`。

## 数据与会话

订单、商品、客户和报表使用演示数据。业务记录的编辑、工作台设置、语言和界面偏好保存在当前浏览器，标签页也可配置为刷新后恢复。经营报表使用预置数据，与本地记录编辑分别维护。

锁屏和退出用于演示浏览器会话交互。实际项目接入时，请接上自己的登录、权限控制和数据接口。

## 项目结构

| 位置 | 用途 |
| --- | --- |
| [`src/router.ts`](src/router.ts) 与 [`src/data/navigation.ts`](src/data/navigation.ts) | 配置路由和多级菜单 |
| [`src/views/`](src/views/) | 经营概览、管理页面、数据分析、系统设置和组件示例 |
| [`src/data/`](src/data/) | 演示数据、语言及偏好配置 |
| [`src/components/layout/`](src/components/layout/) | 导航、标签栏、界面偏好和工作台布局 |
| [`src/components/management/`](src/components/management/) | 业务详情组件 |
| [`src/components/ui/`](src/components/ui/) 与 [`components.json`](components.json) | 共用组件和 shadcn-vue CLI 配置 |
| [`src/style.css`](src/style.css)、[`src/style-layout.css`](src/style-layout.css) 与 [`src/style-preferences.css`](src/style-preferences.css) | 全局样式、布局和偏好设置所使用的样式 |

## 参考项目

布局、偏好和组件组织参考 Vben Admin。[偏好配置](https://doc.vben.pro/guide/essentials/settings.html) · [组件文档](https://doc.vben.pro/en/components/introduction.html)
