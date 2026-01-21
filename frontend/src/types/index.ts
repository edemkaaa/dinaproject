export interface Shipment {
  id: number;
  paNumber: string;
  date: string;
  client: string;
  consignee: string;
  invoiceNumber: string;
  invoiceDate: string;
  blNumber: string;
  shipmentDate: string;
  container: string;
  goodsName: string;
  containerType: string;
  sealNumber: string;
  seller: string;
  shipper: string;
  contract: string;
  appendix: string;
  country: string;
  route: string;
  terms: string;
  warehouse: string;
  quantity: number;
  packages: number;
  grossWeight: number;
  netWeight: number;
  amount: number;
  railwayStation: string;
}

export interface ContainerMovement {
  container: string;
  paNumber: string;
  invoice: string;
  goodsName: string;
  estimatedDate: string;
  status: string;
}

export interface AutoPickup {
  container: string;
  consigneeCode: string;
  consigneeName: string;
  driverInfo: string;
  carrier: string;
  pickupDate: string;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size: string;
  createdTime: string;
  modifiedTime: string;
  webViewLink: string;
  iconLink: string;
  parents: string[];
}

export interface DriveFolder {
  id: string;
  name: string;
  files: DriveFile[];
  subfolders: DriveFolder[];
}

export interface DashboardData {
  summary: {
    totalShipments: number;
    totalContainers: number;
    inTransit: number;
    upcomingPickups: number;
  };
  recentShipments: Shipment[];
  inTransitContainers: ContainerMovement[];
  upcomingPickups: AutoPickup[];
  byClient: Array<{ client: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
  deliveryStats: {
    min: number;
    max: number;
    avg: number;
    under45: number;
    between46_60: number;
    over60: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  total?: number;
  message?: string;
}
