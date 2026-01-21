import { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Statistic,
  Table,
  Spin,
  Tag,
  Segmented,
} from 'antd';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { api } from '../api/client';

const { Title, Text } = Typography;

const COLORS = ['#1677ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96'];

export default function Statistics() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [byClient, setByClient] = useState<any[]>([]);
  const [byRoute, setByRoute] = useState<any[]>([]);
  const [chartType, setChartType] = useState<string>('bar');

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      setLoading(true);
      const [statsRes, clientRes, routeRes] = await Promise.all([
        api.getStatistics(),
        api.getByClient(),
        api.getByRoute(),
      ]);

      setStats(statsRes.data.data);
      setByClient(clientRes.data.data);
      setByRoute(routeRes.data.data);
    } catch (err) {
      console.error('Error loading statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>Загрузка статистики...</div>
      </div>
    );
  }

  const deliveryBreakdown = [
    { name: 'До 45 дней', value: stats?.deliveryStats?.under45 || 0, color: '#52c41a' },
    { name: '46-60 дней', value: stats?.deliveryStats?.between46_60 || 0, color: '#faad14' },
    { name: '60+ дней', value: stats?.deliveryStats?.over60 || 0, color: '#f5222d' },
  ];

  const clientColumns = [
    {
      title: 'Клиент',
      dataIndex: 'client',
      key: 'client',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: 'Отгрузок',
      dataIndex: 'count',
      key: 'count',
      sorter: (a: any, b: any) => a.count - b.count,
      render: (count: number) => <Tag color="blue">{count}</Tag>,
    },
    {
      title: 'Сумма (USD)',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      sorter: (a: any, b: any) => a.totalAmount - b.totalAmount,
      render: (amount: number) => amount?.toLocaleString() || 0,
    },
    {
      title: 'Контейнеров',
      dataIndex: 'containers',
      key: 'containers',
      render: (containers: string[]) => containers?.length || 0,
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Статистика
      </Title>

      {/* Summary Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic title="Всего отгрузок" value={stats?.total || 0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Мин. срок доставки"
              value={stats?.deliveryStats?.min || 0}
              suffix="дн."
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Средн. срок доставки"
              value={stats?.deliveryStats?.avg || 0}
              suffix="дн."
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="dashboard-stat-card">
            <Statistic
              title="Макс. срок доставки"
              value={stats?.deliveryStats?.max || 0}
              suffix="дн."
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        {/* Monthly Chart */}
        <Col xs={24} lg={16}>
          <Card
            title="Отгрузки по месяцам"
            extra={
              <Segmented
                options={[
                  { label: 'Столбцы', value: 'bar' },
                  { label: 'Линия', value: 'line' },
                  { label: 'Область', value: 'area' },
                ]}
                value={chartType}
                onChange={(value) => setChartType(value as string)}
              />
            }
          >
            <ResponsiveContainer width="100%" height={350}>
              {chartType === 'bar' ? (
                <BarChart data={stats?.byMonth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Отгрузок" fill="#1677ff" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : chartType === 'line' ? (
                <LineChart data={stats?.byMonth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Отгрузок"
                    stroke="#1677ff"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              ) : (
                <AreaChart data={stats?.byMonth || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Отгрузок"
                    stroke="#1677ff"
                    fill="#1677ff"
                    fillOpacity={0.3}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Delivery Times Pie */}
        <Col xs={24} lg={8}>
          <Card title="Сроки доставки (градация)">
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={deliveryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {deliveryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Routes Chart */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="Популярные маршруты">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={byRoute.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="route" type="category" width={200} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Контейнеров" fill="#722ed1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Распределение по клиентам">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={byClient.slice(0, 6)}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="count"
                  nameKey="client"
                  label={({ client, count }) => `${client}: ${count}`}
                >
                  {byClient.slice(0, 6).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Client Table */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col span={24}>
          <Card title="Детализация по клиентам">
            <Table
              dataSource={byClient}
              columns={clientColumns}
              rowKey="client"
              pagination={{ pageSize: 10 }}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
