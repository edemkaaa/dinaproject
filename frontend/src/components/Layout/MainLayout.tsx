import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Layout,
  Menu,
  Avatar,
  Dropdown,
  Typography,
  Tooltip,
  Divider,
} from 'antd';
import {
  DashboardOutlined,
  ContainerOutlined,
  SwapOutlined,
  FolderOutlined,
  BarChartOutlined,
  CarOutlined,
  SearchOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import GlobalSearch from '../GlobalSearch';
import NotificationDropdown from '../Notifications';

const { Header, Sider, Content, Footer } = Layout;
const { Text } = Typography;

const menuItems: MenuProps['items'] = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: 'Главная',
  },
  {
    key: '/shipments',
    icon: <ContainerOutlined />,
    label: 'Отгрузки',
  },
  {
    key: '/movement',
    icon: <SwapOutlined />,
    label: 'Движение КТК',
  },
  {
    key: '/documents',
    icon: <FolderOutlined />,
    label: 'Документы',
  },
  {
    key: '/statistics',
    icon: <BarChartOutlined />,
    label: 'Статистика',
  },
  {
    key: '/auto-pickup',
    icon: <CarOutlined />,
    label: 'Автовывоз',
  },
];

const userMenuItems: MenuProps['items'] = [
  {
    key: 'profile',
    icon: <UserOutlined />,
    label: 'Профиль',
  },
  {
    type: 'divider',
  },
  {
    key: 'logout',
    icon: <LogoutOutlined />,
    label: 'Выйти',
    danger: true,
  },
];

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Global keyboard shortcut for search (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleMenuClick: MenuProps['onClick'] = (e) => {
    navigate(e.key);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{
          background: '#fff',
          boxShadow: '2px 0 8px rgba(0, 0, 0, 0.05)',
        }}
        width={240}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : '0 24px',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <ContainerOutlined
            style={{ fontSize: 24, color: '#1677ff' }}
          />
          {!collapsed && (
            <Text
              strong
              style={{
                marginLeft: 12,
                fontSize: 18,
                color: '#1677ff',
                whiteSpace: 'nowrap',
              }}
            >
              Логистика
            </Text>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{
            border: 'none',
            marginTop: 8,
          }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {collapsed ? (
              <MenuUnfoldOutlined
                onClick={() => setCollapsed(false)}
                style={{ fontSize: 18, cursor: 'pointer' }}
              />
            ) : (
              <MenuFoldOutlined
                onClick={() => setCollapsed(true)}
                style={{ fontSize: 18, cursor: 'pointer' }}
              />
            )}

            <Tooltip title="Cmd+K / Ctrl+K">
              <div
                onClick={() => setSearchOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginLeft: 24,
                  padding: '8px 16px',
                  background: '#f5f5f5',
                  borderRadius: 8,
                  cursor: 'pointer',
                  width: 320,
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#e8e8e8';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#f5f5f5';
                }}
              >
                <SearchOutlined style={{ color: '#8c8c8c', marginRight: 8 }} />
                <Text type="secondary" style={{ flex: 1 }}>
                  Поиск по всему...
                </Text>
                <div
                  style={{
                    display: 'flex',
                    gap: 4,
                    marginLeft: 8,
                  }}
                >
                  <kbd
                    style={{
                      padding: '2px 6px',
                      background: '#fff',
                      border: '1px solid #d9d9d9',
                      borderRadius: 4,
                      fontSize: 11,
                      color: '#8c8c8c',
                    }}
                  >
                    ⌘
                  </kbd>
                  <kbd
                    style={{
                      padding: '2px 6px',
                      background: '#fff',
                      border: '1px solid #d9d9d9',
                      borderRadius: 4,
                      fontSize: 11,
                      color: '#8c8c8c',
                    }}
                  >
                    K
                  </kbd>
                </div>
              </div>
            </Tooltip>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NotificationDropdown />

            <Dropdown menu={{ items: userMenuItems }} trigger={['click']}>
              <Avatar
                size={36}
                icon={<UserOutlined />}
                style={{ backgroundColor: '#1677ff', cursor: 'pointer' }}
              />
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            margin: 24,
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>

        <Footer
          style={{
            background: '#fff',
            padding: '16px 24px',
            borderTop: '1px solid #f0f0f0',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <Text type="secondary" style={{ fontSize: 13 }}>
              © {new Date().getFullYear()} Логистика. Все права защищены.
            </Text>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Link to="/privacy-policy" style={{ fontSize: 13 }}>
                Политика конфиденциальности
              </Link>
              <Divider type="vertical" />
              <Text type="secondary" style={{ fontSize: 12 }}>
                Обработка персональных данных осуществляется в соответствии с ФЗ-152
              </Text>
            </div>
          </div>
        </Footer>
      </Layout>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Layout>
  );
}
