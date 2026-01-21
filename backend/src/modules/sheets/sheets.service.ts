import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, sheets_v4 } from 'googleapis';
import { GOOGLE_CONFIG } from '../../config/google.config';

export interface ShipmentData {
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

@Injectable()
export class SheetsService implements OnModuleInit {
  private sheets: sheets_v4.Sheets;
  private readonly logger = new Logger(SheetsService.name);

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    await this.initGoogleSheets();
  }

  private async initGoogleSheets() {
    try {
      const credentialsPath = this.configService.get<string>('GOOGLE_CREDENTIALS_PATH');

      if (credentialsPath) {
        const auth = new google.auth.GoogleAuth({
          keyFile: credentialsPath,
          scopes: [
            'https://www.googleapis.com/auth/spreadsheets.readonly',
            'https://www.googleapis.com/auth/drive.readonly',
          ],
        });

        this.sheets = google.sheets({ version: 'v4', auth });
        this.logger.log('Google Sheets API initialized successfully');
      } else {
        this.logger.warn('GOOGLE_CREDENTIALS_PATH not set - using mock data');
      }
    } catch (error) {
      this.logger.error('Failed to initialize Google Sheets API', error);
    }
  }

  // Получить все данные из "Основные данные"
  async getMainData(): Promise<ShipmentData[]> {
    if (!this.sheets) {
      return this.getMockMainData();
    }

    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
        range: `'${GOOGLE_CONFIG.SHEETS.MAIN_DATA}'!A3:AB`,
      });

      const rows = response.data.values || [];
      return rows.map((row, index) => this.mapRowToShipment(row, index + 3));
    } catch (error) {
      this.logger.error('Error fetching main data', error);
      return this.getMockMainData();
    }
  }

  // Получить движение контейнеров
  async getContainerMovement(): Promise<ContainerMovement[]> {
    if (!this.sheets) {
      return this.getMockMovementData();
    }

    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
        range: `'${GOOGLE_CONFIG.SHEETS.MOVEMENT}'!A2:X`,
      });

      const rows = response.data.values || [];
      const cols = GOOGLE_CONFIG.MOVEMENT_COLUMNS;

      return rows.map(row => ({
        container: row[cols.CONTAINER] || '',
        paNumber: row[cols.PA_NUMBER] || '',
        invoice: row[cols.INVOICE] || '',
        goodsName: row[cols.GOODS] || '',
        estimatedDate: row[cols.ESTIMATED_DATE] || '',
        status: row[cols.STATUS] || '',
      })).filter(item => item.container);
    } catch (error) {
      this.logger.error('Error fetching movement data', error);
      return this.getMockMovementData();
    }
  }

  // Получить данные автовывоза
  async getAutoPickup(): Promise<AutoPickup[]> {
    if (!this.sheets) {
      return this.getMockAutoPickupData();
    }

    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: GOOGLE_CONFIG.SPREADSHEET_ID,
        range: `'${GOOGLE_CONFIG.SHEETS.AUTO_PICKUP}'!A3:P`,
      });

      const rows = response.data.values || [];
      const cols = GOOGLE_CONFIG.AUTOPICKUP_COLUMNS;
      const codes = GOOGLE_CONFIG.CONSIGNEE_CODES;

      return rows.map(row => {
        const code = (row[cols.CONSIGNEE_CODE] || '').toUpperCase();
        return {
          container: row[cols.CONTAINER] || '',
          consigneeCode: code,
          consigneeName: codes[code] || code,
          driverInfo: row[cols.DRIVER_INFO] || '',
          carrier: row[cols.CARRIER] || '',
          pickupDate: '', // Будет рассчитываться из движения
        };
      }).filter(item => item.container);
    } catch (error) {
      this.logger.error('Error fetching auto pickup data', error);
      return this.getMockAutoPickupData();
    }
  }

  // Поиск по всем данным
  async search(query: string): Promise<ShipmentData[]> {
    const allData = await this.getMainData();
    const lowerQuery = query.toLowerCase();

    return allData.filter(item =>
      item.container?.toLowerCase().includes(lowerQuery) ||
      item.invoiceNumber?.toLowerCase().includes(lowerQuery) ||
      item.consignee?.toLowerCase().includes(lowerQuery) ||
      item.goodsName?.toLowerCase().includes(lowerQuery) ||
      item.paNumber?.toLowerCase().includes(lowerQuery)
    );
  }

  // Получить статистику по отгрузкам
  async getShipmentStats() {
    const data = await this.getMainData();
    const movement = await this.getContainerMovement();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Группировка по месяцам
    const byMonth: Record<string, number> = {};
    // Группировка по клиентам
    const byClient: Record<string, number> = {};
    // Группировка по маршрутам
    const byRoute: Record<string, number> = {};
    // Группировка по статусам
    const byStatus: Record<string, number> = {};

    data.forEach(item => {
      // По месяцам
      if (item.shipmentDate) {
        const date = this.parseDate(item.shipmentDate);
        if (date) {
          const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          byMonth[monthKey] = (byMonth[monthKey] || 0) + 1;
        }
      }

      // По клиентам
      if (item.consignee) {
        byClient[item.consignee] = (byClient[item.consignee] || 0) + 1;
      }

      // По маршрутам
      if (item.route) {
        byRoute[item.route] = (byRoute[item.route] || 0) + 1;
      }
    });

    // Статусы из движения
    movement.forEach(item => {
      if (item.status) {
        byStatus[item.status] = (byStatus[item.status] || 0) + 1;
      }
    });

    // Статистика по срокам доставки
    const deliveryStats = this.calculateDeliveryStats(data);

    return {
      total: data.length,
      totalContainers: movement.length,
      byMonth: Object.entries(byMonth)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, count]) => ({ month, count })),
      byClient: Object.entries(byClient)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([client, count]) => ({ client, count })),
      byRoute: Object.entries(byRoute)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([route, count]) => ({ route, count })),
      byStatus: Object.entries(byStatus)
        .map(([status, count]) => ({ status, count })),
      deliveryStats,
    };
  }

  private calculateDeliveryStats(data: ShipmentData[]) {
    const deliveryDays: number[] = [];

    data.forEach(item => {
      if (item.shipmentDate && item.invoiceDate) {
        const shipDate = this.parseDate(item.shipmentDate);
        const invoiceDate = this.parseDate(item.invoiceDate);

        if (shipDate && invoiceDate && shipDate > invoiceDate) {
          const days = Math.floor((shipDate.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24));
          if (days > 0 && days < 365) {
            deliveryDays.push(days);
          }
        }
      }
    });

    if (deliveryDays.length === 0) {
      return { min: 0, max: 0, avg: 0, under45: 0, between46_60: 0, over60: 0 };
    }

    const min = Math.min(...deliveryDays);
    const max = Math.max(...deliveryDays);
    const avg = Math.round(deliveryDays.reduce((a, b) => a + b, 0) / deliveryDays.length);

    const under45 = deliveryDays.filter(d => d <= 45).length;
    const between46_60 = deliveryDays.filter(d => d > 45 && d <= 60).length;
    const over60 = deliveryDays.filter(d => d > 60).length;

    return { min, max, avg, under45, between46_60, over60 };
  }

  private parseDate(dateStr: string): Date | null {
    if (!dateStr) return null;

    // Формат DD.MM.YYYY
    const match = dateStr.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
    if (match) {
      let year = parseInt(match[3]);
      if (year < 100) year += 2000;
      return new Date(year, parseInt(match[2]) - 1, parseInt(match[1]));
    }

    // Попытка стандартного парсинга
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  private mapRowToShipment(row: any[], rowIndex: number): ShipmentData {
    const cols = GOOGLE_CONFIG.MAIN_COLUMNS;
    return {
      id: rowIndex,
      paNumber: row[cols.PA_NUMBER] || '',
      date: row[cols.DATE] || '',
      client: row[cols.CLIENT] || '',
      consignee: row[cols.CONSIGNEE] || '',
      invoiceNumber: row[cols.INVOICE_NUMBER] || '',
      invoiceDate: row[cols.INVOICE_DATE] || '',
      blNumber: row[cols.BL_NUMBER] || '',
      shipmentDate: row[cols.SHIPMENT_DATE] || '',
      container: row[cols.CONTAINER] || '',
      goodsName: row[cols.GOODS_NAME] || '',
      containerType: row[cols.CONTAINER_TYPE] || '',
      sealNumber: row[cols.SEAL_NUMBER] || '',
      seller: row[cols.SELLER] || '',
      shipper: row[cols.SHIPPER] || '',
      contract: row[cols.CONTRACT] || '',
      appendix: row[cols.APPENDIX] || '',
      country: row[cols.COUNTRY] || '',
      route: row[cols.ROUTE] || '',
      terms: row[cols.TERMS] || '',
      warehouse: row[cols.WAREHOUSE] || '',
      quantity: this.parseNumber(row[cols.QUANTITY]),
      packages: this.parseNumber(row[cols.PACKAGES]),
      grossWeight: this.parseNumber(row[cols.GROSS_WEIGHT]),
      netWeight: this.parseNumber(row[cols.NET_WEIGHT]),
      amount: this.parseNumber(row[cols.AMOUNT]),
      railwayStation: row[cols.RAILWAY_STATION] || '',
    };
  }

  private parseNumber(value: any): number {
    if (!value) return 0;
    const num = parseFloat(String(value).replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  // Mock данные для тестирования без API ключа
  private getMockMainData(): ShipmentData[] {
    return [
      {
        id: 3,
        paNumber: 'ПА-2024-001',
        date: '15.01.2024',
        client: 'Лига-Регион',
        consignee: 'Лига-Регион',
        invoiceNumber: 'INV-2024-0001',
        invoiceDate: '10.01.2024',
        blNumber: 'BL123456789',
        shipmentDate: '20.01.2024',
        container: 'MSCU1234567',
        goodsName: 'Полипропилен гранулированный',
        containerType: '40HC',
        sealNumber: 'SEAL001',
        seller: 'China Plastics Co.',
        shipper: 'Shanghai Logistics',
        contract: 'CNT-2024-001',
        appendix: 'APP-001',
        country: 'Китай',
        route: 'Шанхай → Владивосток → Москва',
        terms: 'FOB Shanghai',
        warehouse: 'Склад Химки',
        quantity: 1000,
        packages: 40,
        grossWeight: 25000,
        netWeight: 24500,
        amount: 45000,
        railwayStation: 'Москва-Товарная',
      },
      {
        id: 4,
        paNumber: 'ПА-2024-002',
        date: '18.01.2024',
        client: 'Этиз-композит',
        consignee: 'Этиз-композит',
        invoiceNumber: 'INV-2024-0002',
        invoiceDate: '12.01.2024',
        blNumber: 'BL987654321',
        shipmentDate: '25.01.2024',
        container: 'TCLU7654321',
        goodsName: 'Стеклопластик листовой',
        containerType: '20DC',
        sealNumber: 'SEAL002',
        seller: 'Composite Materials Ltd.',
        shipper: 'Ningbo Freight',
        contract: 'CNT-2024-002',
        appendix: 'APP-002',
        country: 'Китай',
        route: 'Нинбо → Владивосток → Екатеринбург',
        terms: 'CIF Vladivostok',
        warehouse: 'Склад Екатеринбург',
        quantity: 500,
        packages: 25,
        grossWeight: 18000,
        netWeight: 17500,
        amount: 32000,
        railwayStation: 'Екатеринбург-Сортировочный',
      },
      {
        id: 5,
        paNumber: 'ПА-2024-003',
        date: '22.01.2024',
        client: 'Биоторг',
        consignee: 'Биоторг',
        invoiceNumber: 'INV-2024-0003',
        invoiceDate: '15.01.2024',
        blNumber: 'BL456789123',
        shipmentDate: '01.02.2024',
        container: 'CMAU9876543',
        goodsName: 'Удобрения органические',
        containerType: '40HC',
        sealNumber: 'SEAL003',
        seller: 'Bio Fertilizers Inc.',
        shipper: 'Qingdao Shipping',
        contract: 'CNT-2024-003',
        appendix: 'APP-003',
        country: 'Китай',
        route: 'Циндао → Новороссийск → Краснодар',
        terms: 'FOB Qingdao',
        warehouse: 'Склад Краснодар',
        quantity: 2000,
        packages: 80,
        grossWeight: 26000,
        netWeight: 25000,
        amount: 28000,
        railwayStation: 'Краснодар-1',
      },
    ];
  }

  private getMockMovementData(): ContainerMovement[] {
    return [
      {
        container: 'MSCU1234567',
        paNumber: 'ПА-2024-001',
        invoice: 'INV-2024-0001',
        goodsName: 'Полипропилен гранулированный',
        estimatedDate: 'план 25/01',
        status: 'В пути (ЖД)',
      },
      {
        container: 'TCLU7654321',
        paNumber: 'ПА-2024-002',
        invoice: 'INV-2024-0002',
        goodsName: 'Стеклопластик листовой',
        estimatedDate: 'план 28/01',
        status: 'На таможне',
      },
      {
        container: 'CMAU9876543',
        paNumber: 'ПА-2024-003',
        invoice: 'INV-2024-0003',
        goodsName: 'Удобрения органические',
        estimatedDate: 'план 05/02',
        status: 'Морской транзит',
      },
    ];
  }

  private getMockAutoPickupData(): AutoPickup[] {
    return [
      {
        container: 'MSCU1234567',
        consigneeCode: 'ЛР',
        consigneeName: 'Лига-Регион',
        driverInfo: 'Иванов И.И.\nА123BC77\nП/П 001',
        carrier: 'ТрансЛогистик',
        pickupDate: '26.01.2024',
      },
      {
        container: 'TCLU7654321',
        consigneeCode: 'ЭТ',
        consigneeName: 'Этиз-композит',
        driverInfo: 'Петров П.П.\nВ456АК96\nП/П 002',
        carrier: 'УралТранс',
        pickupDate: '29.01.2024',
      },
    ];
  }
}
