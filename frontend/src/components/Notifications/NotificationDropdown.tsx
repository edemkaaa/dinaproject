import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Popover,
  List,
  Typography,
  Button,
  Empty,
  Spin,
  Tag,
  Space,
} from 'antd';
import {
  BellOutlined,
  ContainerOutlined,
  CarOutlined,
  ClockCircleOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { api } from '../../api/client';
import type { Shipment, ContainerMovement, AutoPickup } from '../../types';
import './NotificationDropdown.css';

const { Text } = Typography;

interface Notification {
  id: string;
  type: 'new_shipment' | 'arriving_soon' | 'pickup_scheduled' | 'in_transit';
  title: string;
  description: string;
  time: string;
  read: boolean;
  icon: React.ReactNode;
  color: string;
  link?: string;
}

export default function NotificationDropdown() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      setLoading(true);

      const [shipmentsRes, movementRes, pickupRes] = await Promise.all([
        api.getShipments().catch(() => ({ data: { data: [] } })),
        api.getMovement().catch(() => ({ data: { data: [] } })),
        api.getAutoPickup().catch(() => ({ data: { data: [] } })),
      ]);

      const shipments: Shipment[] = shipmentsRes.data?.data || [];
      const movements: ContainerMovement[] = movementRes.data?.data || [];
      const pickups: AutoPickup[] = pickupRes.data?.data || [];

      const generatedNotifications: Notification[] = [];

      // Parse date in DD.MM.YYYY format
      const parseDate = (dateStr: string | undefined): Date | null => {
        if (!dateStr) return null;
        const parts = dateStr.split('.');
        if (parts.length === 3) {
          const [day, month, year] = parts;
          return new Date(+year, +month - 1, +day);
        }
        return new Date(dateStr);
      };

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const in3Days = new Date(today);
      in3Days.setDate(in3Days.getDate() + 3);

      const in7Days = new Date(today);
      in7Days.setDate(in7Days.getDate() + 7);

      const last7Days = new Date(today);
      last7Days.setDate(last7Days.getDate() - 7);

      // New shipments (last 7 days)
      const recentShipments = shipments.filter((s) => {
        const date = parseDate(s.shipmentDate);
        return date && date >= last7Days && date <= today;
      }).slice(0, 3);

      recentShipments.forEach((s) => {
        generatedNotifications.push({
          id: `shipment-${s.id}`,
          type: 'new_shipment',
          title: 'Новая отгрузка',
          description: `${s.container || 'КТК'} - ${s.goodsName || 'Товар'}`,
          time: s.shipmentDate || '',
          read: false,
          icon: <ContainerOutlined />,
          color: '#1677ff',
          link: `/shipments?search=${encodeURIComponent(s.container || s.invoiceNumber || '')}`,
        });
      });

      // Arriving soon (next 3 days)
      const arrivingSoon = movements.filter((m) => {
        const date = parseDate(m.estimatedDate);
        return date && date >= today && date <= in3Days;
      }).slice(0, 3);

      arrivingSoon.forEach((m) => {
        generatedNotifications.push({
          id: `arriving-${m.container}`,
          type: 'arriving_soon',
          title: 'Скоро прибытие',
          description: `${m.container} - ожидается ${m.estimatedDate}`,
          time: m.estimatedDate || '',
          read: false,
          icon: <ClockCircleOutlined />,
          color: '#faad14',
          link: `/movement?container=${encodeURIComponent(m.container || '')}`,
        });
      });

      // In transit
      const inTransit = movements.filter((m) =>
        m.status?.toLowerCase().includes('транзит') ||
        m.status?.toLowerCase().includes('пути')
      ).slice(0, 2);

      inTransit.forEach((m) => {
        generatedNotifications.push({
          id: `transit-${m.container}`,
          type: 'in_transit',
          title: 'В пути',
          description: `${m.container} - ${m.status}`,
          time: m.estimatedDate || '',
          read: false,
          icon: <WarningOutlined />,
          color: '#722ed1',
          link: `/movement?container=${encodeURIComponent(m.container || '')}`,
        });
      });

      // Scheduled pickups (next 7 days)
      const scheduledPickups = pickups.filter((p) => {
        const date = parseDate(p.pickupDate);
        return date && date >= today && date <= in7Days && p.driverInfo;
      }).slice(0, 3);

      scheduledPickups.forEach((p) => {
        generatedNotifications.push({
          id: `pickup-${p.container}`,
          type: 'pickup_scheduled',
          title: 'Запланирован вывоз',
          description: `${p.container} - ${p.pickupDate}`,
          time: p.pickupDate || '',
          read: false,
          icon: <CarOutlined />,
          color: '#52c41a',
          link: '/auto-pickup',
        });
      });

      // Sort by date (most recent first)
      generatedNotifications.sort((a, b) => {
        const dateA = parseDate(a.time);
        const dateB = parseDate(b.time);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      });

      setNotifications(generatedNotifications.slice(0, 10));
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    // Refresh every 5 minutes
    const interval = setInterval(loadNotifications, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleNotificationClick = (notification: Notification) => {
    if (notification.link) {
      navigate(notification.link);
      setOpen(false);
    }
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getTypeTag = (type: Notification['type']) => {
    switch (type) {
      case 'new_shipment':
        return <Tag color="blue">Отгрузка</Tag>;
      case 'arriving_soon':
        return <Tag color="orange">Прибытие</Tag>;
      case 'pickup_scheduled':
        return <Tag color="green">Вывоз</Tag>;
      case 'in_transit':
        return <Tag color="purple">В пути</Tag>;
      default:
        return null;
    }
  };

  const content = (
    <div className="notification-dropdown">
      <div className="notification-header">
        <Text strong>Уведомления</Text>
        {unreadCount > 0 && (
          <Button type="link" size="small" onClick={markAllAsRead}>
            Прочитать все
          </Button>
        )}
      </div>

      {loading ? (
        <div className="notification-loading">
          <Spin />
        </div>
      ) : notifications.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Нет уведомлений"
          className="notification-empty"
        />
      ) : (
        <List
          className="notification-list"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item
              className={`notification-item ${item.read ? 'read' : 'unread'}`}
              onClick={() => handleNotificationClick(item)}
            >
              <div className="notification-icon" style={{ color: item.color }}>
                {item.icon}
              </div>
              <div className="notification-content">
                <div className="notification-title">
                  <Space size={4}>
                    {getTypeTag(item.type)}
                    <Text strong style={{ fontSize: 13 }}>{item.title}</Text>
                  </Space>
                </div>
                <Text type="secondary" className="notification-description">
                  {item.description}
                </Text>
                <Text type="secondary" className="notification-time">
                  {item.time}
                </Text>
              </div>
              {!item.read && <div className="notification-unread-dot" />}
            </List.Item>
          )}
        />
      )}

      <div className="notification-footer">
        <Button type="link" onClick={() => { navigate('/dashboard'); setOpen(false); }}>
          Открыть панель управления
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      arrow={false}
      overlayClassName="notification-popover"
    >
      <Badge count={unreadCount} size="small" offset={[-2, 2]}>
        <BellOutlined
          style={{
            fontSize: 20,
            cursor: 'pointer',
            padding: 8,
            borderRadius: 8,
            transition: 'background 0.2s',
          }}
          className="notification-bell"
        />
      </Badge>
    </Popover>
  );
}
