import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ClipboardList,
  Clock3,
  Component as ComponentsIcon,
  LayoutDashboard,
  Package,
  Settings2,
  ShoppingBag,
  UsersRound,
} from 'lucide-vue-next'
import type { Component } from 'vue'

interface MenuItem {
  key: string
  label: string
  labelEn: string
  icon: Component
}

export interface MenuPage extends MenuItem {
  path: string
  section?: string
  statusPreset?: string
}

export interface MenuBranch extends MenuItem {
  children: readonly MenuNode[]
  defaultOpen?: boolean
}

export type MenuNode = MenuBranch | MenuPage

export interface MenuGroup {
  key: string
  label: string
  labelEn: string
  nodes: readonly MenuNode[]
}

export const menuGroups: readonly MenuGroup[] = [
  {
    key: 'workspace',
    label: '工作空间',
    labelEn: 'Workspace',
    nodes: [
      { key: 'overview', label: '经营概览', labelEn: 'Dashboard', path: '/', icon: LayoutDashboard },
      {
        key: 'business',
        label: '业务管理',
        labelEn: 'Management',
        icon: BriefcaseBusiness,
        defaultOpen: true,
        children: [
          {
            key: 'order-center',
            label: '订单中心',
            labelEn: 'Order Center',
            icon: ClipboardList,
            defaultOpen: true,
            children: [
              { key: 'orders', label: '订单管理', labelEn: 'Orders', path: '/orders', icon: ShoppingBag },
              { key: 'orders-pending', label: '待处理订单', labelEn: 'Pending Orders', path: '/orders/pending', section: 'orders', statusPreset: '处理中', icon: Clock3 },
            ],
          },
          { key: 'products', label: '商品管理', labelEn: 'Products', path: '/products', icon: Package },
          { key: 'customers', label: '客户管理', labelEn: 'Customers', path: '/customers', icon: UsersRound },
        ],
      },
      { key: 'analytics', label: '数据分析', labelEn: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
    ],
  },
  {
    key: 'system',
    label: '系统',
    labelEn: 'System',
    nodes: [
      { key: 'components', label: '组件示例', labelEn: 'Component Examples', path: '/components', icon: ComponentsIcon },
      { key: 'settings', label: '系统设置', labelEn: 'Settings', path: '/settings', icon: Settings2 },
    ],
  },
]

const menuRoots = menuGroups.flatMap((group) => group.nodes)

function collectPages(nodes: readonly MenuNode[]): MenuPage[] {
  return nodes.flatMap((node) => 'children' in node ? collectPages(node.children) : [node])
}

export const navigation = collectPages(menuRoots)

export function menuContainsPath(node: MenuNode, path: string): boolean {
  return 'children' in node
    ? node.children.some((child) => menuContainsPath(child, path))
    : node.path === path
}

export function getMenuTrail(path: string): MenuNode[] {
  const trail: MenuNode[] = []
  let nodes: readonly MenuNode[] = menuRoots

  while (nodes.length) {
    const node = nodes.find((item) => menuContainsPath(item, path))
    if (!node) break
    trail.push(node)
    nodes = 'children' in node ? node.children : []
  }

  return trail
}
