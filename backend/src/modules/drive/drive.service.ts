import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google, drive_v3 } from 'googleapis';
import { GOOGLE_CONFIG } from '../../config/google.config';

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

@Injectable()
export class DriveService implements OnModuleInit {
  private drive: drive_v3.Drive;
  private readonly logger = new Logger(DriveService.name);

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    await this.initGoogleDrive();
  }

  private async initGoogleDrive() {
    try {
      const credentialsPath = this.configService.get<string>('GOOGLE_CREDENTIALS_PATH');

      if (credentialsPath) {
        const auth = new google.auth.GoogleAuth({
          keyFile: credentialsPath,
          scopes: ['https://www.googleapis.com/auth/drive.readonly'],
        });

        this.drive = google.drive({ version: 'v3', auth });
        this.logger.log('Google Drive API initialized successfully');
      } else {
        this.logger.warn('GOOGLE_CREDENTIALS_PATH not set - using mock data');
      }
    } catch (error) {
      this.logger.error('Failed to initialize Google Drive API', error);
    }
  }

  // Получить список файлов из папки
  async getFiles(folderId?: string): Promise<DriveFile[]> {
    if (!this.drive) {
      return this.getMockFiles();
    }

    try {
      const targetFolderId = folderId || GOOGLE_CONFIG.DOCUMENTS_FOLDER_ID;

      const response = await this.drive.files.list({
        q: `'${targetFolderId}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink, iconLink, parents)',
        orderBy: 'modifiedTime desc',
        pageSize: 100,
      });

      return (response.data.files || []).map(file => ({
        id: file.id || '',
        name: file.name || '',
        mimeType: file.mimeType || '',
        size: file.size || '0',
        createdTime: file.createdTime || '',
        modifiedTime: file.modifiedTime || '',
        webViewLink: file.webViewLink || '',
        iconLink: file.iconLink || '',
        parents: file.parents || [],
      }));
    } catch (error) {
      this.logger.error('Error fetching files from Drive', error);
      return this.getMockFiles();
    }
  }

  // Поиск файлов по имени
  async searchFiles(query: string): Promise<DriveFile[]> {
    if (!this.drive) {
      const mockFiles = this.getMockFiles();
      return mockFiles.filter(f => f.name.toLowerCase().includes(query.toLowerCase()));
    }

    try {
      const response = await this.drive.files.list({
        q: `name contains '${query}' and trashed = false`,
        fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink, iconLink, parents)',
        orderBy: 'modifiedTime desc',
        pageSize: 50,
      });

      return (response.data.files || []).map(file => ({
        id: file.id || '',
        name: file.name || '',
        mimeType: file.mimeType || '',
        size: file.size || '0',
        createdTime: file.createdTime || '',
        modifiedTime: file.modifiedTime || '',
        webViewLink: file.webViewLink || '',
        iconLink: file.iconLink || '',
        parents: file.parents || [],
      }));
    } catch (error) {
      this.logger.error('Error searching files in Drive', error);
      return [];
    }
  }

  // Получить структуру папок
  async getFolderStructure(folderId?: string): Promise<DriveFolder> {
    if (!this.drive) {
      return this.getMockFolderStructure();
    }

    const targetFolderId = folderId || GOOGLE_CONFIG.DOCUMENTS_FOLDER_ID;

    try {
      // Получаем информацию о текущей папке
      const folderInfo = await this.drive.files.get({
        fileId: targetFolderId,
        fields: 'id, name',
      });

      // Получаем содержимое
      const response = await this.drive.files.list({
        q: `'${targetFolderId}' in parents and trashed = false`,
        fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink, iconLink, parents)',
        orderBy: 'name',
        pageSize: 100,
      });

      const files = response.data.files || [];
      const folders: DriveFile[] = [];
      const regularFiles: DriveFile[] = [];

      files.forEach(file => {
        const driveFile: DriveFile = {
          id: file.id || '',
          name: file.name || '',
          mimeType: file.mimeType || '',
          size: file.size || '0',
          createdTime: file.createdTime || '',
          modifiedTime: file.modifiedTime || '',
          webViewLink: file.webViewLink || '',
          iconLink: file.iconLink || '',
          parents: file.parents || [],
        };

        if (file.mimeType === 'application/vnd.google-apps.folder') {
          folders.push(driveFile);
        } else {
          regularFiles.push(driveFile);
        }
      });

      return {
        id: folderInfo.data.id || targetFolderId,
        name: folderInfo.data.name || 'Documents',
        files: regularFiles,
        subfolders: folders.map(f => ({
          id: f.id,
          name: f.name,
          files: [],
          subfolders: [],
        })),
      };
    } catch (error) {
      this.logger.error('Error getting folder structure', error);
      return this.getMockFolderStructure();
    }
  }

  // Получить ссылку на просмотр файла
  async getFileViewLink(fileId: string): Promise<string> {
    if (!this.drive) {
      return `https://drive.google.com/file/d/${fileId}/view`;
    }

    try {
      const response = await this.drive.files.get({
        fileId,
        fields: 'webViewLink',
      });

      return response.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
    } catch (error) {
      this.logger.error('Error getting file view link', error);
      return `https://drive.google.com/file/d/${fileId}/view`;
    }
  }

  // Mock данные
  private getMockFiles(): DriveFile[] {
    return [
      {
        id: 'mock-file-1',
        name: 'Инвойс INV-2024-0001.pdf',
        mimeType: 'application/pdf',
        size: '245678',
        createdTime: '2024-01-10T10:00:00.000Z',
        modifiedTime: '2024-01-10T10:00:00.000Z',
        webViewLink: 'https://drive.google.com/file/d/mock-file-1/view',
        iconLink: 'https://drive-thirdparty.googleusercontent.com/16/type/application/pdf',
        parents: ['mock-folder-1'],
      },
      {
        id: 'mock-file-2',
        name: 'Коносамент BL123456789.pdf',
        mimeType: 'application/pdf',
        size: '512345',
        createdTime: '2024-01-15T14:30:00.000Z',
        modifiedTime: '2024-01-15T14:30:00.000Z',
        webViewLink: 'https://drive.google.com/file/d/mock-file-2/view',
        iconLink: 'https://drive-thirdparty.googleusercontent.com/16/type/application/pdf',
        parents: ['mock-folder-2'],
      },
      {
        id: 'mock-file-3',
        name: 'Пакинг-лист ПА-2024-001.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: '78945',
        createdTime: '2024-01-12T09:15:00.000Z',
        modifiedTime: '2024-01-12T09:15:00.000Z',
        webViewLink: 'https://drive.google.com/file/d/mock-file-3/view',
        iconLink: 'https://drive-thirdparty.googleusercontent.com/16/type/application/vnd.ms-excel',
        parents: ['mock-folder-1'],
      },
      {
        id: 'mock-file-4',
        name: 'Транспортная накладная ТН-001.pdf',
        mimeType: 'application/pdf',
        size: '189456',
        createdTime: '2024-01-18T16:45:00.000Z',
        modifiedTime: '2024-01-18T16:45:00.000Z',
        webViewLink: 'https://drive.google.com/file/d/mock-file-4/view',
        iconLink: 'https://drive-thirdparty.googleusercontent.com/16/type/application/pdf',
        parents: ['mock-folder-3'],
      },
      {
        id: 'mock-file-5',
        name: 'Страховой сертификат СС-2024-001.pdf',
        mimeType: 'application/pdf',
        size: '156789',
        createdTime: '2024-01-20T11:20:00.000Z',
        modifiedTime: '2024-01-20T11:20:00.000Z',
        webViewLink: 'https://drive.google.com/file/d/mock-file-5/view',
        iconLink: 'https://drive-thirdparty.googleusercontent.com/16/type/application/pdf',
        parents: ['mock-folder-4'],
      },
    ];
  }

  private getMockFolderStructure(): DriveFolder {
    return {
      id: 'root',
      name: 'Документы',
      files: [],
      subfolders: [
        {
          id: 'mock-folder-1',
          name: 'Инвойсы и Пакинг-листы',
          files: this.getMockFiles().filter(f => f.parents.includes('mock-folder-1')),
          subfolders: [],
        },
        {
          id: 'mock-folder-2',
          name: 'Коносаменты',
          files: this.getMockFiles().filter(f => f.parents.includes('mock-folder-2')),
          subfolders: [],
        },
        {
          id: 'mock-folder-3',
          name: 'Транспортные накладные',
          files: this.getMockFiles().filter(f => f.parents.includes('mock-folder-3')),
          subfolders: [],
        },
        {
          id: 'mock-folder-4',
          name: 'Страховые документы',
          files: this.getMockFiles().filter(f => f.parents.includes('mock-folder-4')),
          subfolders: [],
        },
      ],
    };
  }
}
