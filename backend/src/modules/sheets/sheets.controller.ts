import { Controller, Get, Query } from '@nestjs/common';
import { SheetsService } from './sheets.service';

@Controller('sheets')
export class SheetsController {
  constructor(private readonly sheetsService: SheetsService) {}

  @Get('shipments')
  async getShipments(
    @Query('search') search?: string,
    @Query('consignee') consignee?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    let data = await this.sheetsService.getMainData();

    // Фильтрация
    if (search) {
      const query = search.toLowerCase();
      data = data.filter(item =>
        item.container?.toLowerCase().includes(query) ||
        item.invoiceNumber?.toLowerCase().includes(query) ||
        item.paNumber?.toLowerCase().includes(query) ||
        item.goodsName?.toLowerCase().includes(query)
      );
    }

    if (consignee) {
      data = data.filter(item =>
        item.consignee?.toLowerCase().includes(consignee.toLowerCase())
      );
    }

    return {
      success: true,
      data,
      total: data.length,
    };
  }

  @Get('movement')
  async getMovement(@Query('container') container?: string) {
    let data = await this.sheetsService.getContainerMovement();

    if (container) {
      data = data.filter(item =>
        item.container?.toLowerCase().includes(container.toLowerCase())
      );
    }

    return {
      success: true,
      data,
      total: data.length,
    };
  }

  @Get('auto-pickup')
  async getAutoPickup(@Query('days') days?: string) {
    const data = await this.sheetsService.getAutoPickup();

    return {
      success: true,
      data,
      total: data.length,
    };
  }

  @Get('search')
  async search(@Query('q') query: string) {
    if (!query || query.length < 2) {
      return { success: false, message: 'Query must be at least 2 characters' };
    }

    const data = await this.sheetsService.search(query);

    return {
      success: true,
      data,
      total: data.length,
    };
  }

  @Get('consignees')
  async getConsignees() {
    const data = await this.sheetsService.getMainData();
    const consignees = [...new Set(data.map(item => item.consignee).filter(Boolean))];

    return {
      success: true,
      data: consignees.sort(),
    };
  }
}
