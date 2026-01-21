import { Controller, Get, Query, Param } from '@nestjs/common';
import { DriveService } from './drive.service';

@Controller('documents')
export class DriveController {
  constructor(private readonly driveService: DriveService) {}

  @Get()
  async getFiles(@Query('folderId') folderId?: string) {
    const files = await this.driveService.getFiles(folderId);

    return {
      success: true,
      data: files,
      total: files.length,
    };
  }

  @Get('search')
  async searchFiles(@Query('q') query: string) {
    if (!query || query.length < 2) {
      return { success: false, message: 'Query must be at least 2 characters' };
    }

    const files = await this.driveService.searchFiles(query);

    return {
      success: true,
      data: files,
      total: files.length,
    };
  }

  @Get('folders')
  async getFolderStructure(@Query('folderId') folderId?: string) {
    const structure = await this.driveService.getFolderStructure(folderId);

    return {
      success: true,
      data: structure,
    };
  }

  @Get(':fileId/view')
  async getFileViewLink(@Param('fileId') fileId: string) {
    const link = await this.driveService.getFileViewLink(fileId);

    return {
      success: true,
      data: { viewLink: link },
    };
  }
}
