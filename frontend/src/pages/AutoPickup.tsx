import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Tag,
  Typography,
  Space,
  Empty,
  Row,
  Col,
  Statistic,
  Timeline,
  Avatar,
  Badge,
} from 'antd';
import {
  CarOutlined,
  UserOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { api } from '../api/client';
import type { AutoPickup as AutoPickupType } from '../types';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text, Paragraph } = Typography;

const consigneeColors: Record<string, string> = {
  'Лига-Регион': 'blue',
  'Этиз-композит': 'green',
  'Биоторг': 'orange',
  'ИП Зайцева': 'purple',
  'Строительный мир': 'cyan',
};

export default function AutoPickup() {
  const [pickups, setPickups] = useState<AutoPickupType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPickups();
  }, []);

  const loadPickups = async () => {
    try {
      setLoading(true);
      const response = await api.getAutoPickup();
      setPickups(response.data.data);
    } catch (err) {
      console.error('Error loading pickups:', err);
    } finally {
      setLoading(false);
    }
  };

  // Parse driver info
  const parseDriverInfo = (info: string) => {
    if (!info) return { name: '-', vehicle: '-', trailer: '-' };
    const lines = info.split('\n').map((l) => l.trim()).filter(Boolean);
    return {
      name: lines[0] || '-',
      vehicle: lines[1] || '-',
      trailer: lines[2] || '-',
    };
  };

  // Group by consignee
  const byConsignee = pickups.reduce((acc, pickup) => {
    const name = pickup.consigneeName || 'Другое';
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Get unique values for filters
  const uniqueConsigneeNames = [...new Set(pickups.map((p) => p.consigneeName).filter(Boolean))];
  const uniqueCarriers = [...new Set(pickups.map((p) => p.carrier).filter(Boolean))];

  const columns: ColumnsType<AutoPickupType> = [
    {
      title: 'КТК',
      dataIndex: 'container',
      key: 'container',
      width: 150,
      sorter: (a, b) => (a.container || '').localeCompare(b.container || ''),
      render: (text) => <Text strong copyable>{text}</Text>,
    },
    {
      title: 'Грузополучатель',
      dataIndex: 'consigneeName',
      key: 'consigneeName',
      width: 160,
      sorter: (a, b) => (a.consigneeName || '').localeCompare(b.consigneeName || ''),
      filters: uniqueConsigneeNames.map((n) => ({ text: n, value: n })),
      onFilter: (value, record) => record.consigneeName === String(value),
      filterSearch: true,
      render: (name, record) => (
        <Space>
          <Tag color={consigneeColors[name] || 'default'}>{record.consigneeCode}</Tag>
          <Text>{name}</Text>
        </Space>
      ),
    },
    {
      title: 'Водитель',
      dataIndex: 'driverInfo',
      key: 'driver',
      width: 200,
      sorter: (a, b) => {
        const driverA = parseDriverInfo(a.driverInfo).name;
        const driverB = parseDriverInfo(b.driverInfo).name;
        return driverA.localeCompare(driverB);
      },
      render: (info) => {
        const driver = parseDriverInfo(info);
        return (
          <Space direction="vertical" size={0}>
            <Text>
              <UserOutlined style={{ marginRight: 4 }} />
              {driver.name}
            </Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              <CarOutlined style={{ marginRight: 4 }} />
              {driver.vehicle}
            </Text>
          </Space>
        );
      },
    },
    {
      title: 'Перевозчик',
      dataIndex: 'carrier',
      key: 'carrier',
      ellipsis: true,
      sorter: (a, b) => (a.carrier || '').localeCompare(b.carrier || ''),
      filters: uniqueCarriers.slice(0, 15).map((c) => ({ text: c, value: c })),
      onFilter: (value, record) => record.carrier === String(value),
      filterSearch: true,
    },
    {
      title: 'Дата вывоза',
      dataIndex: 'pickupDate',
      key: 'pickupDate',
      width: 130,
      sorter: (a, b) => {
        // Parse DD.MM.YYYY format
        const parseDate = (dateStr: string | undefined) => {
          if (!dateStr) return 0;
          const parts = dateStr.split('.');
          if (parts.length === 3) {
            const [day, month, year] = parts;
            return new Date(+year, +month - 1, +day).getTime();
          }
          return new Date(dateStr).getTime() || 0;
        };
        return parseDate(a.pickupDate) - parseDate(b.pickupDate);
      },
      defaultSortOrder: 'ascend',
      render: (date) => (
        <Space>
          <CalendarOutlined style={{ color: '#1677ff' }} />
          {date || 'Не назначена'}
        </Space>
      ),
    },
    {
      title: 'Статус',
      key: 'status',
      width: 120,
      filters: [
        { text: 'Назначен', value: 'assigned' },
        { text: 'Ожидает', value: 'waiting' },
      ],
      onFilter: (value, record) => {
        const hasDriver = !!(record.driverInfo && record.driverInfo.trim());
        return String(value) === 'assigned' ? hasDriver : !hasDriver;
      },
      sorter: (a, b) => {
        const hasDriverA = a.driverInfo && a.driverInfo.trim() ? 1 : 0;
        const hasDriverB = b.driverInfo && b.driverInfo.trim() ? 1 : 0;
        return hasDriverA - hasDriverB;
      },
      render: (_, record) => {
        const hasDriver = record.driverInfo && record.driverInfo.trim();
        return hasDriver ? (
          <Badge status="success" text="Назначен" />
        ) : (
          <Badge status="warning" text="Ожидает" />
        );
      },
    },
  ];

  // Upcoming pickups (those with dates)
  const upcomingPickups = pickups.filter((p) => p.pickupDate).slice(0, 5);

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Автовывоз
      </Title>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Всего к вывозу"
              value={pickups.length}
              prefix={<CarOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        {Object.entries(byConsignee).slice(0, 3).map(([name, count]) => (
          <Col xs={24} sm={12} lg={6} key={name}>
            <Card>
              <Statistic
                title={name}
                value={count}
                prefix={
                  <Avatar
                    size="small"
                    style={{ backgroundColor: consigneeColors[name] || '#8c8c8c' }}
                  >
                    {name[0]}
                  </Avatar>
                }
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        {/* Timeline of upcoming */}
        <Col xs={24} lg={8}>
          <Card title="Ближайшие вывозы">
            {upcomingPickups.length > 0 ? (
              <Timeline
                items={upcomingPickups.map((pickup) => {
                  const driver = parseDriverInfo(pickup.driverInfo);
                  return {
                    color: consigneeColors[pickup.consigneeName] || 'gray',
                    children: (
                      <div>
                        <Text strong>{pickup.container}</Text>
                        <br />
                        <Text type="secondary">
                          <CalendarOutlined /> {pickup.pickupDate}
                        </Text>
                        <br />
                        <Text type="secondary">
                          <UserOutlined /> {driver.name}
                        </Text>
                        <br />
                        <Tag color={consigneeColors[pickup.consigneeName] || 'default'}>
                          {pickup.consigneeName}
                        </Tag>
                      </div>
                    ),
                  };
                })}
              />
            ) : (
              <Empty description="Нет запланированных вывозов" />
            )}
          </Card>
        </Col>

        {/* Main Table */}
        <Col xs={24} lg={16}>
          <Card>
            <Table
              dataSource={pickups}
              columns={columns}
              rowKey="container"
              loading={loading}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Всего: ${total}`,
              }}
              locale={{
                emptyText: <Empty description="Нет данных автовывоза" />,
              }}
              expandable={{
                expandedRowRender: (record) => {
                  const driver = parseDriverInfo(record.driverInfo);
                  return (
                    <Card size="small" style={{ margin: 0 }}>
                      <Row gutter={24}>
                        <Col span={8}>
                          <Text type="secondary">Водитель:</Text>
                          <Paragraph strong style={{ marginBottom: 0 }}>
                            {driver.name}
                          </Paragraph>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Транспорт:</Text>
                          <Paragraph strong style={{ marginBottom: 0 }}>
                            {driver.vehicle}
                          </Paragraph>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Прицеп:</Text>
                          <Paragraph strong style={{ marginBottom: 0 }}>
                            {driver.trailer}
                          </Paragraph>
                        </Col>
                      </Row>
                    </Card>
                  );
                },
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
