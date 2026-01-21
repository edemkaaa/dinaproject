import { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Input,
  Tag,
  Typography,
  Space,
  Progress,
  Timeline,
  Row,
  Col,
  Statistic,
  Empty,
} from 'antd';
import {
  SearchOutlined,
  SwapOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  LoadingOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons';
import { api } from '../api/client';
import type { ContainerMovement } from '../types';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { Search } = Input;

const statusConfig: Record<string, { color: string; icon: React.ReactNode; progress: number }> = {
  'Морской транзит': { color: 'blue', icon: <SwapOutlined />, progress: 25 },
  'На таможне': { color: 'orange', icon: <ClockCircleOutlined />, progress: 50 },
  'В пути (ЖД)': { color: 'processing', icon: <LoadingOutlined />, progress: 75 },
  'Доставлен': { color: 'success', icon: <CheckCircleOutlined />, progress: 100 },
  'Ожидает вывоза': { color: 'purple', icon: <EnvironmentOutlined />, progress: 90 },
};

export default function Movement() {
  const [movement, setMovement] = useState<ContainerMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadMovement();
  }, []);

  const loadMovement = async (container?: string) => {
    try {
      setLoading(true);
      const response = await api.getMovement(container);
      setMovement(response.data.data);
    } catch (err) {
      console.error('Error loading movement:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    loadMovement(value);
  };

  // Group by status for summary
  const statusSummary = movement.reduce((acc, item) => {
    const status = item.status || 'Неизвестно';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Get unique values for filters
  const uniqueStatuses = [...new Set(movement.map((m) => m.status).filter(Boolean))];

  const columns: ColumnsType<ContainerMovement> = [
    {
      title: 'КТК',
      dataIndex: 'container',
      key: 'container',
      width: 150,
      sorter: (a, b) => (a.container || '').localeCompare(b.container || ''),
      render: (text) => <Text strong copyable>{text}</Text>,
    },
    {
      title: '№ ПА',
      dataIndex: 'paNumber',
      key: 'paNumber',
      width: 120,
      sorter: (a, b) => (a.paNumber || '').localeCompare(b.paNumber || ''),
    },
    {
      title: 'Инвойс',
      dataIndex: 'invoice',
      key: 'invoice',
      width: 150,
      sorter: (a, b) => (a.invoice || '').localeCompare(b.invoice || ''),
    },
    {
      title: 'Товар',
      dataIndex: 'goodsName',
      key: 'goodsName',
      ellipsis: true,
      sorter: (a, b) => (a.goodsName || '').localeCompare(b.goodsName || ''),
    },
    {
      title: 'Ожидаемая дата',
      dataIndex: 'estimatedDate',
      key: 'estimatedDate',
      width: 150,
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
        return parseDate(a.estimatedDate) - parseDate(b.estimatedDate);
      },
      defaultSortOrder: 'ascend',
      render: (text) => (
        <Space>
          <ClockCircleOutlined style={{ color: '#faad14' }} />
          {text}
        </Space>
      ),
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      width: 180,
      filters: uniqueStatuses.map((s) => ({ text: s, value: s })),
      onFilter: (value, record) => record.status === String(value),
      sorter: (a, b) => {
        const progressA = statusConfig[a.status]?.progress || 0;
        const progressB = statusConfig[b.status]?.progress || 0;
        return progressA - progressB;
      },
      render: (status) => {
        const config = statusConfig[status] || { color: 'default', icon: null, progress: 0 };
        return (
          <Space direction="vertical" size={4}>
            <Tag color={config.color} icon={config.icon}>
              {status}
            </Tag>
            <Progress
              percent={config.progress}
              size="small"
              showInfo={false}
              strokeColor={config.color === 'success' ? '#52c41a' : '#1677ff'}
            />
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Движение контейнеров
      </Title>

      {/* Status Summary */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {Object.entries(statusSummary).map(([status, count]) => {
          const config = statusConfig[status] || { color: 'default', icon: null };
          return (
            <Col xs={12} sm={8} md={6} lg={4} key={status}>
              <Card size="small">
                <Statistic
                  title={
                    <Tag color={config.color} style={{ marginBottom: 4 }}>
                      {status}
                    </Tag>
                  }
                  value={count}
                  prefix={config.icon}
                />
              </Card>
            </Col>
          );
        })}
      </Row>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Search
            placeholder="Поиск по номеру контейнера..."
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={handleSearch}
            style={{ width: 400 }}
            prefix={<SearchOutlined />}
          />
        </div>

        <Table
          dataSource={movement}
          columns={columns}
          rowKey="container"
          loading={loading}
          pagination={{
            pageSize: 15,
            showSizeChanger: true,
            showTotal: (total) => `Всего контейнеров: ${total}`,
          }}
          locale={{
            emptyText: <Empty description="Нет данных о движении" />,
          }}
          expandable={{
            expandedRowRender: (record) => (
              <Card size="small" style={{ margin: 0 }}>
                <Timeline
                  items={[
                    {
                      color: 'green',
                      children: 'Отгрузка от продавца',
                    },
                    {
                      color: 'blue',
                      children: 'Морской транзит',
                    },
                    {
                      color: record.status === 'На таможне' ? 'blue' : 'gray',
                      children: 'Таможенное оформление',
                    },
                    {
                      color: record.status === 'В пути (ЖД)' ? 'blue' : 'gray',
                      children: 'Железнодорожная доставка',
                    },
                    {
                      color: record.status === 'Доставлен' ? 'green' : 'gray',
                      children: `Доставка на склад: ${record.estimatedDate}`,
                    },
                  ]}
                />
              </Card>
            ),
          }}
        />
      </Card>
    </div>
  );
}
