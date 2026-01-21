import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Input, Spin, Empty, Typography, Tag } from 'antd';
import {
  SearchOutlined,
  ContainerOutlined,
  FileOutlined,
  SwapOutlined,
  CarOutlined,
  EnterOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
} from '@ant-design/icons';
import { api } from '../../api/client';
import type { Shipment, ContainerMovement, DriveFile, AutoPickup } from '../../types';
import './GlobalSearch.css';

const { Text } = Typography;

interface SearchResult {
  id: string;
  type: 'shipment' | 'container' | 'document' | 'pickup';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  path: string;
  data: Shipment | ContainerMovement | DriveFile | AutoPickup;
}

interface GroupedResults {
  shipments: SearchResult[];
  containers: SearchResult[];
  documents: SearchResult[];
  pickups: SearchResult[];
}

interface GlobalSearchProps {
  open: boolean;
  onClose: () => void;
}

const categoryLabels = {
  shipments: 'Отгрузки',
  containers: 'Контейнеры',
  documents: 'Документы',
  pickups: 'Автовывоз',
};

const categoryIcons = {
  shipments: <ContainerOutlined />,
  containers: <SwapOutlined />,
  documents: <FileOutlined />,
  pickups: <CarOutlined />,
};

export default function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GroupedResults>({
    shipments: [],
    containers: [],
    documents: [],
    pickups: [],
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<any>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const allResults = [
    ...results.shipments,
    ...results.containers,
    ...results.documents,
    ...results.pickups,
  ];

  const search = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults({ shipments: [], containers: [], documents: [], pickups: [] });
      return;
    }

    setLoading(true);
    try {
      const [shipmentsRes, movementRes, documentsRes, pickupRes] = await Promise.all([
        api.getShipments({ search: searchQuery }).catch(() => ({ data: { data: [] } })),
        api.getMovement().catch(() => ({ data: { data: [] } })),
        api.searchDocuments(searchQuery).catch(() => ({ data: { data: [] } })),
        api.getAutoPickup().catch(() => ({ data: { data: [] } })),
      ]);

      const q = searchQuery.toLowerCase();

      // Process shipments
      const shipments: SearchResult[] = (shipmentsRes.data?.data || [])
        .slice(0, 5)
        .map((s: Shipment) => ({
          id: `shipment-${s.id}`,
          type: 'shipment' as const,
          title: s.invoiceNumber || s.paNumber || 'Без номера',
          subtitle: `${s.goodsName || 'Товар не указан'} • ${s.consignee || 'Получатель не указан'}`,
          icon: <ContainerOutlined style={{ color: '#1677ff' }} />,
          path: `/shipments?search=${encodeURIComponent(s.invoiceNumber || s.paNumber || '')}`,
          data: s,
        }));

      // Process containers from movement
      const containers: SearchResult[] = (movementRes.data?.data || [])
        .filter((c: ContainerMovement) =>
          c.container?.toLowerCase().includes(q) ||
          c.paNumber?.toLowerCase().includes(q) ||
          c.invoice?.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((c: ContainerMovement) => ({
          id: `container-${c.container}`,
          type: 'container' as const,
          title: c.container || 'Без номера',
          subtitle: `${c.status || 'Статус неизвестен'} • ${c.goodsName || ''}`,
          icon: <SwapOutlined style={{ color: '#52c41a' }} />,
          path: `/movement?container=${encodeURIComponent(c.container || '')}`,
          data: c,
        }));

      // Process documents
      const documents: SearchResult[] = (documentsRes.data?.data || [])
        .slice(0, 5)
        .map((d: DriveFile) => ({
          id: `document-${d.id}`,
          type: 'document' as const,
          title: d.name || 'Без названия',
          subtitle: `Изменён: ${d.modifiedTime ? new Date(d.modifiedTime).toLocaleDateString('ru-RU') : 'Неизвестно'}`,
          icon: <FileOutlined style={{ color: '#fa8c16' }} />,
          path: d.webViewLink || '/documents',
          data: d,
        }));

      // Process auto pickups
      const pickups: SearchResult[] = (pickupRes.data?.data || [])
        .filter((p: AutoPickup) =>
          p.container?.toLowerCase().includes(q) ||
          p.consigneeName?.toLowerCase().includes(q) ||
          p.carrier?.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((p: AutoPickup) => ({
          id: `pickup-${p.container}`,
          type: 'pickup' as const,
          title: p.container || 'Без номера',
          subtitle: `${p.consigneeName || ''} • ${p.pickupDate || ''}`,
          icon: <CarOutlined style={{ color: '#722ed1' }} />,
          path: `/auto-pickup?search=${encodeURIComponent(p.container || '')}`,
          data: p,
        }));

      setResults({ shipments, containers, documents, pickups });
      setSelectedIndex(0);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      search(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, search]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setQuery('');
      setResults({ shipments: [], containers: [], documents: [], pickups: [] });
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  // Scroll selected item into view
  useEffect(() => {
    const selectedElement = resultsRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    selectedElement?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, allResults.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (allResults[selectedIndex]) {
          handleSelect(allResults[selectedIndex]);
        }
        break;
      case 'Escape':
        onClose();
        break;
    }
  };

  const handleSelect = (result: SearchResult) => {
    if (result.type === 'document' && result.path.startsWith('http')) {
      window.open(result.path, '_blank');
    } else {
      navigate(result.path);
    }
    onClose();
  };

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim() || !text) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="search-highlight">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const renderCategory = (category: keyof GroupedResults, startIndex: number) => {
    const items = results[category];
    if (items.length === 0) return null;

    return (
      <div className="search-category" key={category}>
        <div className="search-category-header">
          {categoryIcons[category]}
          <span>{categoryLabels[category]}</span>
          <Tag>{items.length}</Tag>
        </div>
        {items.map((result, index) => {
          const globalIndex = startIndex + index;
          return (
            <div
              key={result.id}
              data-index={globalIndex}
              className={`search-result-item ${globalIndex === selectedIndex ? 'selected' : ''}`}
              onClick={() => handleSelect(result)}
              onMouseEnter={() => setSelectedIndex(globalIndex)}
            >
              <div className="search-result-icon">{result.icon}</div>
              <div className="search-result-content">
                <div className="search-result-title">
                  {highlightMatch(result.title, query)}
                </div>
                <div className="search-result-subtitle">
                  {highlightMatch(result.subtitle, query)}
                </div>
              </div>
              {globalIndex === selectedIndex && (
                <div className="search-result-action">
                  <EnterOutlined />
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  let currentIndex = 0;
  const categories: (keyof GroupedResults)[] = ['shipments', 'containers', 'documents', 'pickups'];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={640}
      className="global-search-modal"
      styles={{
        body: { padding: 0 },
        mask: { backgroundColor: 'rgba(0, 0, 0, 0.45)' },
      }}
    >
      <div className="global-search-container">
        <div className="global-search-input-wrapper">
          <SearchOutlined className="global-search-input-icon" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Поиск по отгрузкам, контейнерам, документам..."
            bordered={false}
            className="global-search-input"
          />
          <div className="global-search-shortcut">
            <kbd>ESC</kbd>
          </div>
        </div>

        <div className="global-search-results" ref={resultsRef}>
          {loading ? (
            <div className="global-search-loading">
              <Spin />
              <Text type="secondary">Поиск...</Text>
            </div>
          ) : allResults.length === 0 ? (
            query.trim() ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Ничего не найдено"
                className="global-search-empty"
              />
            ) : (
              <div className="global-search-hint">
                <Text type="secondary">Начните вводить для поиска</Text>
              </div>
            )
          ) : (
            categories.map((category) => {
              const startIndex = currentIndex;
              currentIndex += results[category].length;
              return renderCategory(category, startIndex);
            })
          )}
        </div>

        <div className="global-search-footer">
          <div className="global-search-footer-item">
            <ArrowUpOutlined />
            <ArrowDownOutlined />
            <span>навигация</span>
          </div>
          <div className="global-search-footer-item">
            <EnterOutlined />
            <span>открыть</span>
          </div>
          <div className="global-search-footer-item">
            <kbd>ESC</kbd>
            <span>закрыть</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
