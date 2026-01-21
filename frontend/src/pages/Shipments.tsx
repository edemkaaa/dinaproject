import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Card,
  Table,
  Input,
  Select,
  Row,
  Col,
  Tag,
  Typography,
  Button,
  Drawer,
  Descriptions,
  Empty,
} from 'antd';
import {
  SearchOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { api } from '../api/client';
import type { Shipment } from '../types';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { Search } = Input;

export default function Shipments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [consignees, setConsignees] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    consignee: '',
  });

  useEffect(() => {
    loadConsignees();
    loadShipments();
  }, []);

  useEffect(() => {
    const searchFromUrl = searchParams.get('search');
    if (searchFromUrl) {
      setFilters((prev) => ({ ...prev, search: searchFromUrl }));
      loadShipments({ search: searchFromUrl });
    }
  }, [searchParams]);

  const loadConsignees = async () => {
    try {
      const response = await api.getConsignees();
      setConsignees(response.data.data);
    } catch (err) {
      console.error('Error loading consignees:', err);
    }
  };

  const loadShipments = async (params?: { search?: string; consignee?: string }) => {
    try {
      setLoading(true);
      const searchParams = {
        search: params?.search || filters.search,
        consignee: params?.consignee || filters.consignee,
      };
      const response = await api.getShipments(searchParams);
      setShipments(response.data.data);
    } catch (err) {
      console.error('Error loading shipments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value }));
    setSearchParams(value ? { search: value } : {});
    loadShipments({ search: value });
  };

  const handleConsigneeChange = (value: string) => {
    setFilters((prev) => ({ ...prev, consignee: value }));
    loadShipments({ consignee: value });
  };

  const handleViewDetails = (record: Shipment) => {
    setSelectedShipment(record);
    setDrawerOpen(true);
  };

  // Get unique values for filters
  const uniqueConsignees = [...new Set(shipments.map((s) => s.consignee).filter(Boolean))];
  const uniqueContainerTypes = [...new Set(shipments.map((s) => s.containerType).filter(Boolean))];
  const uniqueRoutes = [...new Set(shipments.map((s) => s.route).filter(Boolean))];

  const columns: ColumnsType<Shipment> = [
    {
      title: '№ ПА',
      dataIndex: 'paNumber',
      key: 'paNumber',
      width: 120,
      sorter: (a, b) => (a.paNumber || '').localeCompare(b.paNumber || ''),
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Грузополучатель',
      dataIndex: 'consignee',
      key: 'consignee',
      width: 180,
      ellipsis: true,
      sorter: (a, b) => (a.consignee || '').localeCompare(b.consignee || ''),
      filters: uniqueConsignees.map((c) => ({ text: c, value: c })),
      onFilter: (value, record) => record.consignee === String(value),
      filterSearch: true,
    },
    {
      title: '№ Инвойса',
      dataIndex: 'invoiceNumber',
      key: 'invoiceNumber',
      width: 150,
      sorter: (a, b) => (a.invoiceNumber || '').localeCompare(b.invoiceNumber || ''),
    },
    {
      title: 'КТК',
      dataIndex: 'container',
      key: 'container',
      width: 140,
      sorter: (a, b) => (a.container || '').localeCompare(b.container || ''),
      render: (text) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: 'Товар',
      dataIndex: 'goodsName',
      key: 'goodsName',
      ellipsis: true,
      sorter: (a, b) => (a.goodsName || '').localeCompare(b.goodsName || ''),
    },
    {
      title: 'Тип',
      dataIndex: 'containerType',
      key: 'containerType',
      width: 80,
      filters: uniqueContainerTypes.map((t) => ({ text: t, value: t })),
      onFilter: (value, record) => record.containerType === String(value),
      render: (text) => <Tag>{text}</Tag>,
    },
    {
      title: 'Дата отгрузки',
      dataIndex: 'shipmentDate',
      key: 'shipmentDate',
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
        return parseDate(a.shipmentDate) - parseDate(b.shipmentDate);
      },
      defaultSortOrder: 'descend',
    },
    {
      title: 'Маршрут',
      dataIndex: 'route',
      key: 'route',
      width: 200,
      ellipsis: true,
      filters: uniqueRoutes.slice(0, 20).map((r) => ({ text: r, value: r })),
      onFilter: (value, record) => record.route === String(value),
      filterSearch: true,
    },
    {
      title: '',
      key: 'actions',
      width: 50,
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => handleViewDetails(record)}
        />
      ),
    },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Отгрузки
      </Title>

      <Card>
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col xs={24} md={12} lg={8}>
            <Search
              placeholder="Поиск по КТК, инвойсу, товару..."
              allowClear
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              onSearch={handleSearch}
              prefix={<SearchOutlined />}
            />
          </Col>
          <Col xs={24} md={8} lg={6}>
            <Select
              placeholder="Грузополучатель"
              allowClear
              style={{ width: '100%' }}
              value={filters.consignee || undefined}
              onChange={handleConsigneeChange}
              options={consignees.map((c) => ({ label: c, value: c }))}
            />
          </Col>
          <Col xs={24} md={4} lg={2}>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => loadShipments()}
            >
              Обновить
            </Button>
          </Col>
        </Row>

        <Table
          dataSource={shipments}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 15,
            showSizeChanger: true,
            showTotal: (total) => `Всего: ${total}`,
          }}
          scroll={{ x: 1200 }}
          locale={{
            emptyText: <Empty description="Нет данных" />,
          }}
        />
      </Card>

      {/* Detail Drawer */}
      <Drawer
        title="Детали отгрузки"
        placement="right"
        width={600}
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
      >
        {selectedShipment && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="№ ПА">{selectedShipment.paNumber}</Descriptions.Item>
            <Descriptions.Item label="Грузополучатель">{selectedShipment.consignee}</Descriptions.Item>
            <Descriptions.Item label="№ Инвойса">{selectedShipment.invoiceNumber}</Descriptions.Item>
            <Descriptions.Item label="Дата инвойса">{selectedShipment.invoiceDate}</Descriptions.Item>
            <Descriptions.Item label="№ Коносамента">{selectedShipment.blNumber}</Descriptions.Item>
            <Descriptions.Item label="Дата отгрузки">{selectedShipment.shipmentDate}</Descriptions.Item>
            <Descriptions.Item label="КТК">
              <Tag color="blue">{selectedShipment.container}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Тип контейнера">{selectedShipment.containerType}</Descriptions.Item>
            <Descriptions.Item label="Товар">{selectedShipment.goodsName}</Descriptions.Item>
            <Descriptions.Item label="Продавец">{selectedShipment.seller}</Descriptions.Item>
            <Descriptions.Item label="Грузоотправитель">{selectedShipment.shipper}</Descriptions.Item>
            <Descriptions.Item label="Страна">{selectedShipment.country}</Descriptions.Item>
            <Descriptions.Item label="Маршрут">{selectedShipment.route}</Descriptions.Item>
            <Descriptions.Item label="Условия поставки">{selectedShipment.terms}</Descriptions.Item>
            <Descriptions.Item label="Склад">{selectedShipment.warehouse}</Descriptions.Item>
            <Descriptions.Item label="Ж/д станция">{selectedShipment.railwayStation}</Descriptions.Item>
            <Descriptions.Item label="Контракт">{selectedShipment.contract}</Descriptions.Item>
            <Descriptions.Item label="Приложение">{selectedShipment.appendix}</Descriptions.Item>
            <Descriptions.Item label="Кол-во (шт)">{selectedShipment.quantity}</Descriptions.Item>
            <Descriptions.Item label="Груз. места">{selectedShipment.packages}</Descriptions.Item>
            <Descriptions.Item label="Вес брутто">{selectedShipment.grossWeight} кг</Descriptions.Item>
            <Descriptions.Item label="Вес нетто">{selectedShipment.netWeight} кг</Descriptions.Item>
            <Descriptions.Item label="Стоимость">
              {selectedShipment.amount?.toLocaleString()} USD
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
