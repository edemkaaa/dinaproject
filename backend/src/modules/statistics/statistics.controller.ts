import { Controller, Get, Query } from '@nestjs/common';
import { SheetsService } from '../sheets/sheets.service';

@Controller('statistics')
export class StatisticsController {
  constructor(private readonly sheetsService: SheetsService) {}

  @Get()
  async getStatistics(
    @Query('period') period?: string, // month, quarter, year
    @Query('year') year?: string,
    @Query('consignee') consignee?: string,
  ) {
    const stats = await this.sheetsService.getShipmentStats();

    return {
      success: true,
      data: stats,
    };
  }

  @Get('dashboard')
  async getDashboard() {
    const [shipments, movement, autoPickup] = await Promise.all([
      this.sheetsService.getMainData(),
      this.sheetsService.getContainerMovement(),
      this.sheetsService.getAutoPickup(),
    ]);

    const stats = await this.sheetsService.getShipmentStats();

    // Последние 5 отгрузок
    const recentShipments = shipments
      .slice(-5)
      .reverse();

    // Контейнеры в пути
    const inTransit = movement.filter(m =>
      m.status?.toLowerCase().includes('пути') ||
      m.status?.toLowerCase().includes('транзит')
    );

    // Ближайший автовывоз
    const upcomingPickups = autoPickup.slice(0, 5);

    return {
      success: true,
      data: {
        summary: {
          totalShipments: shipments.length,
          totalContainers: movement.length,
          inTransit: inTransit.length,
          upcomingPickups: upcomingPickups.length,
        },
        recentShipments,
        inTransitContainers: inTransit.slice(0, 10),
        upcomingPickups,
        byClient: stats.byClient,
        byStatus: stats.byStatus,
        deliveryStats: stats.deliveryStats,
      },
    };
  }

  @Get('by-client')
  async getByClient(@Query('client') client?: string) {
    const shipments = await this.sheetsService.getMainData();

    const byClient: Record<string, { count: number; totalAmount: number; containers: string[] }> = {};

    shipments.forEach(item => {
      const clientName = item.consignee || 'Неизвестно';
      if (!byClient[clientName]) {
        byClient[clientName] = { count: 0, totalAmount: 0, containers: [] };
      }
      byClient[clientName].count++;
      byClient[clientName].totalAmount += item.amount || 0;
      if (item.container) {
        byClient[clientName].containers.push(item.container);
      }
    });

    let result = Object.entries(byClient).map(([name, data]) => ({
      client: name,
      ...data,
    }));

    if (client) {
      result = result.filter(r => r.client.toLowerCase().includes(client.toLowerCase()));
    }

    return {
      success: true,
      data: result.sort((a, b) => b.count - a.count),
    };
  }

  @Get('by-route')
  async getByRoute() {
    const shipments = await this.sheetsService.getMainData();

    const byRoute: Record<string, number> = {};

    shipments.forEach(item => {
      if (item.route) {
        byRoute[item.route] = (byRoute[item.route] || 0) + 1;
      }
    });

    const result = Object.entries(byRoute)
      .map(([route, count]) => ({ route, count }))
      .sort((a, b) => b.count - a.count);

    return {
      success: true,
      data: result,
    };
  }

  @Get('delivery-times')
  async getDeliveryTimes(@Query('consignee') consignee?: string) {
    const stats = await this.sheetsService.getShipmentStats();

    return {
      success: true,
      data: {
        deliveryStats: stats.deliveryStats,
        breakdown: {
          under45Days: stats.deliveryStats.under45,
          between46_60Days: stats.deliveryStats.between46_60,
          over60Days: stats.deliveryStats.over60,
        },
      },
    };
  }
}
