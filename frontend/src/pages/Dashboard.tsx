import { useState, useEffect } from 'react';
import {
  Row,
  Col,
  Card,
  Statistic,
  Table,
  Tag,
  Typography,
  Spin,
  Alert,
} from 'antd';
import {
  ContainerOutlined,
  SwapOutlined,
  CarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { api } from '../api/client';
import type { DashboardData } from '../types';

const { Title, Text } = Typography;

const COLORS = ['#1677ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2'];

const statusColors: Record<string, string> = {
  'В пути (ЖД)': 'processing',
  'На таможне': 'warning',
  'Морской транзит': 'blue',
  'Доставлен': 'success',
  'Ожидает вывоза': 'orange',
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await api.getDashboard();
      setData(response.data.data);
    } catch (err) {
      setError('Не удалось загрузить данные');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>Загрузка данных...</div>
      </div>
    );
  }

  if (error) {
    return <Alert message={error} type="error" showIcon />;
  }

  if (!data) {
    return null;
  }

  const movementColumns = [
    {
      title: 'КТК',
      dataIndex: 'container',
      key: 'container',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: 'Товар',
      dataIndex: 'goodsName',
      key: 'goodsName',
      ellipsis: true,
    },
    {
      title: 'Дата прибытия',
      dataIndex: 'estimatedDate',
      key: 'estimatedDate',
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusColors[status] || 'default'}>{status}</Tag>
      ),
    },
  ];

  const shipmentColumns = [
    {
      title: '№ ПА',
      dataIndex: 'paNumber',
      key: 'paNumber',
    },
    {
      title: 'Грузополучатель',
      dataIndex: 'consignee',
      key: 'consignee',
    },
    {
      title: 'КТК',
      dataIndex: 'container',
      key: 'container',
    },
    {
      title: 'Дата',
      dataIndex: 'shipmentDate',
      key: 'shipmentDate',
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Панель управления
      </Title>

      {/* Statistics Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Всего отгрузок"
              value={data.summary.totalShipments}
              prefix={<ContainerOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Контейнеров"
              value={data.summary.totalContainers}
              prefix={<SwapOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="В пути"
              value={data.summary.inTransit}
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Ближайший вывоз"
              value={data.summary.upcomingPickups}
              prefix={<CarOutlined style={{ color: '#722ed1' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Отгрузки по клиентам" className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.byClient}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ client, count }) => `${client}: ${count}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                  nameKey="client"
                >
                  {data.byClient.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Статусы контейнеров" className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.byStatus}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#1677ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Delivery Stats */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={8}>
          <Card title="Сроки доставки">
            <Row gutter={16}>
              <Col span={8}>
                <Statistic
                  title="Мин."
                  value={data.deliveryStats.min}
                  suffix="дн."
                  valueStyle={{ color: '#52c41a', fontSize: 20 }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="Средн."
                  value={data.deliveryStats.avg}
                  suffix="дн."
                  valueStyle={{ color: '#1677ff', fontSize: 20 }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="Макс."
                  value={data.deliveryStats.max}
                  suffix="дн."
                  valueStyle={{ color: '#faad14', fontSize: 20 }}
                />
              </Col>
            </Row>
            <div style={{ marginTop: 16 }}>
              <Text type="secondary">До 45 дней: </Text>
              <Tag color="green">{data.deliveryStats.under45}</Tag>
              <Text type="secondary">46-60 дней: </Text>
              <Tag color="orange">{data.deliveryStats.between46_60}</Tag>
              <Text type="secondary">60+ дней: </Text>
              <Tag color="red">{data.deliveryStats.over60}</Tag>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card title="Контейнеры в пути">
            <Table
              dataSource={data.inTransitContainers}
              columns={movementColumns}
              rowKey="container"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Shipments */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col span={24}>
          <Card title="Последние отгрузки">
            <Table
              dataSource={data.recentShipments}
              columns={shipmentColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
