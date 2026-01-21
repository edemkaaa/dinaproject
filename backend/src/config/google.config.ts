export const GOOGLE_CONFIG = {
  // ID основной Google таблицы
  SPREADSHEET_ID: '1Vr0LSPNeb2zKW6fJyt_K4p4ZwmWEIVzYVDfvPbmFqv8',

  // ID папки с документами
  DOCUMENTS_FOLDER_ID: '18GOuthqvVgVbGQqMAH6XyLEj7KtMItcC',

  // Названия листов
  SHEETS: {
    MAIN_DATA: 'Основные данные',
    REFERENCE: 'Справочник номенклатуры',
    MOVEMENT: 'Движение',
    MOVEMENT_CLIENT: 'Движение Клиентский (сохр.ежедневно)',
    AUTO_PICKUP: 'Автовывоз',
  },

  // Маппинг колонок "Основные данные" (0-indexed)
  MAIN_COLUMNS: {
    PA_NUMBER: 1,        // B - № ПА
    DATE: 2,             // C - Дата
    CLIENT: 3,           // D - Клиент
    CONSIGNEE: 4,        // E - Грузополучатель
    INVOICE_NUMBER: 5,   // F - № инвойса
    INVOICE_DATE: 6,     // G - Дата инвойса
    BL_NUMBER: 7,        // H - № коносамента
    SHIPMENT_DATE: 8,    // I - Дата отгрузки
    CONTAINER: 9,        // J - КТК (контейнер)
    GOODS_NAME: 10,      // K - Наименование товара
    CONTAINER_TYPE: 11,  // L - Вид контейнера
    SEAL_NUMBER: 12,     // M - Номер пломбы
    SELLER: 13,          // N - Продавец
    SHIPPER: 14,         // O - Грузоотправитель
    CONTRACT: 15,        // P - Контракт
    APPENDIX: 16,        // Q - Приложение
    COUNTRY: 17,         // R - Страна
    GOODS_REF: 18,       // S - Товар (справочник)
    ROUTE: 19,           // T - Маршрут
    TERMS: 20,           // U - Условия поставки
    WAREHOUSE: 21,       // V - Склад вывоза
    QUANTITY: 22,        // W - Штуки
    PACKAGES: 23,        // X - Грузовые места
    GROSS_WEIGHT: 24,    // Y - Вес брутто
    NET_WEIGHT: 25,      // Z - Вес нетто
    AMOUNT: 26,          // AA - Стоимость
    RAILWAY_STATION: 27, // AB - Ж/д станция
  },

  // Маппинг колонок "Движение" (0-indexed)
  MOVEMENT_COLUMNS: {
    CONTAINER: 0,          // A - КТК
    PA_NUMBER: 4,          // E - № ПА
    INVOICE: 6,            // G - Инвойс
    CONTAINER_NUMBER: 7,   // H - Номер контейнера
    GOODS: 8,              // I - Наименование товара
    ESTIMATED_DATE: 14,    // O - Расчетная дата прихода
    STATUS: 23,            // X - Статус
  },

  // Маппинг колонок "Автовывоз" (0-indexed)
  AUTOPICKUP_COLUMNS: {
    CONTAINER: 0,       // A - КТК
    LINK: 1,            // B - Ссылка
    CONSIGNEE_CODE: 2,  // C - Код грузополучателя
    DRIVER_INFO: 11,    // L - Информация о водителе
    CARRIER: 15,        // P - Перевозчик
  },

  // Коды грузополучателей
  CONSIGNEE_CODES: {
    'ЛР': 'Лига-Регион',
    'ЭТ': 'Этиз-композит',
    'БТ': 'Биоторг',
    'ЕЗ': 'ИП Зайцева',
    'СМ': 'Строительный мир',
  },
};
