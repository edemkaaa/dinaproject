import { useState, useEffect } from 'react';
import {
  Card,
  Input,
  List,
  Typography,
  Space,
  Breadcrumb,
  Button,
  Empty,
  Spin,
  Row,
  Col,
  Tree,
  Select,
} from 'antd';
import {
  SearchOutlined,
  FolderOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
  FileWordOutlined,
  FileImageOutlined,
  EyeOutlined,
  HomeOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { api } from '../api/client';
import type { DriveFile, DriveFolder } from '../types';

const { Title, Text } = Typography;
const { Search } = Input;

const getFileIcon = (mimeType: string) => {
  if (mimeType.includes('pdf')) return <FilePdfOutlined style={{ color: '#ff4d4f', fontSize: 24 }} />;
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel'))
    return <FileExcelOutlined style={{ color: '#52c41a', fontSize: 24 }} />;
  if (mimeType.includes('document') || mimeType.includes('word'))
    return <FileWordOutlined style={{ color: '#1677ff', fontSize: 24 }} />;
  if (mimeType.includes('image'))
    return <FileImageOutlined style={{ color: '#722ed1', fontSize: 24 }} />;
  if (mimeType.includes('folder'))
    return <FolderOutlined style={{ color: '#faad14', fontSize: 24 }} />;
  return <FileOutlined style={{ color: '#8c8c8c', fontSize: 24 }} />;
};

const formatFileSize = (bytes: string) => {
  const size = parseInt(bytes);
  if (isNaN(size) || size === 0) return '-';
  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let fileSize = size;
  while (fileSize >= 1024 && unitIndex < units.length - 1) {
    fileSize /= 1024;
    unitIndex++;
  }
  return `${fileSize.toFixed(1)} ${units[unitIndex]}`;
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

type SortOption = 'name_asc' | 'name_desc' | 'date_asc' | 'date_desc' | 'size_asc' | 'size_desc';

const sortOptions = [
  { value: 'name_asc', label: 'Имя (А-Я)' },
  { value: 'name_desc', label: 'Имя (Я-А)' },
  { value: 'date_desc', label: 'Дата (новые)' },
  { value: 'date_asc', label: 'Дата (старые)' },
  { value: 'size_desc', label: 'Размер (большие)' },
  { value: 'size_asc', label: 'Размер (маленькие)' },
];

export default function Documents() {
  const [folder, setFolder] = useState<DriveFolder | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: string; name: string }[]>([]);

  // Sort files based on selected option
  const sortedFiles = [...files].sort((a, b) => {
    switch (sortBy) {
      case 'name_asc':
        return (a.name || '').localeCompare(b.name || '');
      case 'name_desc':
        return (b.name || '').localeCompare(a.name || '');
      case 'date_asc':
        return new Date(a.modifiedTime || 0).getTime() - new Date(b.modifiedTime || 0).getTime();
      case 'date_desc':
        return new Date(b.modifiedTime || 0).getTime() - new Date(a.modifiedTime || 0).getTime();
      case 'size_asc':
        return parseInt(a.size || '0') - parseInt(b.size || '0');
      case 'size_desc':
        return parseInt(b.size || '0') - parseInt(a.size || '0');
      default:
        return 0;
    }
  });

  useEffect(() => {
    loadFolder();
  }, []);

  const loadFolder = async (folderId?: string) => {
    try {
      setLoading(true);
      const response = await api.getFolderStructure(folderId);
      setFolder(response.data.data);
      setFiles(response.data.data.files);

      if (!folderId) {
        setBreadcrumbs([]);
      }
    } catch (err) {
      console.error('Error loading folder:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFolderClick = (folderId: string, folderName: string) => {
    setBreadcrumbs((prev) => [...prev, { id: folderId, name: folderName }]);
    loadFolder(folderId);
  };

  const handleBreadcrumbClick = (index: number) => {
    if (index === -1) {
      setBreadcrumbs([]);
      loadFolder();
    } else {
      const newBreadcrumbs = breadcrumbs.slice(0, index + 1);
      setBreadcrumbs(newBreadcrumbs);
      loadFolder(newBreadcrumbs[newBreadcrumbs.length - 1].id);
    }
  };

  const handleSearch = async (value: string) => {
    if (!value.trim()) {
      loadFolder();
      return;
    }

    try {
      setLoading(true);
      const response = await api.searchDocuments(value);
      setFiles(response.data.data);
      setFolder(null);
    } catch (err) {
      console.error('Error searching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileClick = (file: DriveFile) => {
    if (file.webViewLink) {
      window.open(file.webViewLink, '_blank');
    }
  };

  // Tree data for folder structure
  const treeData = folder?.subfolders.map((sf) => ({
    title: sf.name,
    key: sf.id,
    icon: <FolderOutlined style={{ color: '#faad14' }} />,
    children: sf.subfolders?.map((ssf) => ({
      title: ssf.name,
      key: ssf.id,
      icon: <FolderOutlined style={{ color: '#faad14' }} />,
    })),
  }));

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Документы
      </Title>

      <Row gutter={24}>
        {/* Folder Tree */}
        <Col xs={24} md={6}>
          <Card
            title="Папки"
            size="small"
            extra={
              <Button
                type="text"
                icon={<ReloadOutlined />}
                onClick={() => loadFolder()}
                size="small"
              />
            }
          >
            {treeData && treeData.length > 0 ? (
              <Tree
                showIcon
                defaultExpandAll
                treeData={treeData}
                onSelect={(_, info) => {
                  const node = info.node as any;
                  handleFolderClick(node.key, node.title);
                }}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Нет папок" />
            )}
          </Card>
        </Col>

        {/* Files List */}
        <Col xs={24} md={18}>
          <Card>
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <Row gutter={16} align="middle">
                <Col flex="auto">
                  <Search
                    placeholder="Поиск документов по имени..."
                    allowClear
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onSearch={handleSearch}
                    prefix={<SearchOutlined />}
                  />
                </Col>
                <Col>
                  <Select
                    value={sortBy}
                    onChange={(value) => setSortBy(value)}
                    options={sortOptions}
                    style={{ width: 160 }}
                    placeholder="Сортировка"
                  />
                </Col>
              </Row>

              {/* Breadcrumbs */}
              <Breadcrumb>
                <Breadcrumb.Item onClick={() => handleBreadcrumbClick(-1)}>
                  <a>
                    <HomeOutlined /> Документы
                  </a>
                </Breadcrumb.Item>
                {breadcrumbs.map((bc, index) => (
                  <Breadcrumb.Item key={bc.id} onClick={() => handleBreadcrumbClick(index)}>
                    <a>{bc.name}</a>
                  </Breadcrumb.Item>
                ))}
              </Breadcrumb>

              {loading ? (
                <div style={{ textAlign: 'center', padding: 50 }}>
                  <Spin size="large" />
                </div>
              ) : sortedFiles.length > 0 ? (
                <List
                  itemLayout="horizontal"
                  dataSource={sortedFiles}
                  renderItem={(file) => (
                    <List.Item
                      className="file-item"
                      onClick={() => handleFileClick(file)}
                      actions={[
                        <Button
                          key="view"
                          type="text"
                          icon={<EyeOutlined />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFileClick(file);
                          }}
                        />,
                      ]}
                    >
                      <List.Item.Meta
                        avatar={getFileIcon(file.mimeType)}
                        title={<Text>{file.name}</Text>}
                        description={
                          <Space split={<span style={{ color: '#d9d9d9' }}>|</span>}>
                            <Text type="secondary">{formatFileSize(file.size)}</Text>
                            <Text type="secondary">
                              Изменен: {formatDate(file.modifiedTime)}
                            </Text>
                          </Space>
                        }
                      />
                    </List.Item>
                  )}
                />
              ) : (
                <Empty description="Нет файлов в этой папке" />
              )}

              {/* Subfolders as cards */}
              {folder?.subfolders && folder.subfolders.length > 0 && (
                <>
                  <Title level={5}>Подпапки</Title>
                  <Row gutter={[16, 16]}>
                    {folder.subfolders.map((sf) => (
                      <Col xs={12} sm={8} md={6} key={sf.id}>
                        <Card
                          hoverable
                          size="small"
                          onClick={() => handleFolderClick(sf.id, sf.name)}
                          style={{ textAlign: 'center' }}
                        >
                          <FolderOutlined
                            style={{ fontSize: 32, color: '#faad14', display: 'block' }}
                          />
                          <Text ellipsis style={{ marginTop: 8, display: 'block' }}>
                            {sf.name}
                          </Text>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                </>
              )}
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
