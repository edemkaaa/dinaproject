# Логистическая платформа

Веб-приложение для визуализации и управления логистическими данными из Google Sheets.

## Технологии

- **Backend**: NestJS + TypeScript + Google APIs
- **Frontend**: React + TypeScript + Ant Design + Recharts
- **Данные**: Google Sheets API (только чтение)
- **Документы**: Google Drive API

## Структура проекта

```
logistics-platform/
├── backend/                 # NestJS API сервер
│   ├── src/
│   │   ├── config/         # Конфигурация Google API
│   │   ├── modules/
│   │   │   ├── auth/       # Google OAuth авторизация
│   │   │   ├── sheets/     # Работа с Google Sheets
│   │   │   ├── drive/      # Работа с Google Drive
│   │   │   └── statistics/ # Статистика и аналитика
│   │   └── main.ts
│   └── package.json
│
├── frontend/               # React приложение
│   ├── src/
│   │   ├── api/           # API клиент
│   │   ├── components/    # React компоненты
│   │   ├── pages/         # Страницы приложения
│   │   ├── types/         # TypeScript типы
│   │   └── styles/        # CSS стили
│   └── package.json
│
└── README.md
```

## Быстрый старт

### 1. Установка зависимостей

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Настройка Google API (важно!)

#### Шаг 1: Создайте проект в Google Cloud Console

1. Перейдите на [console.cloud.google.com](https://console.cloud.google.com)
2. Создайте новый проект или выберите существующий
3. Включите APIs:
   - Google Sheets API
   - Google Drive API

#### Шаг 2: Создайте Service Account

1. В меню выберите **APIs & Services** → **Credentials**
2. Нажмите **Create Credentials** → **Service Account**
3. Заполните имя (например: `logistics-reader`)
4. Нажмите **Create and Continue**
5. Пропустите роли и нажмите **Done**
6. Найдите созданный Service Account и откройте его
7. Перейдите на вкладку **Keys**
8. Нажмите **Add Key** → **Create new key** → **JSON**
9. Скачайте JSON файл

#### Шаг 3: Настройте доступ к таблице

1. Откройте вашу Google Таблицу
2. Нажмите **Поделиться**
3. Добавьте email вашего Service Account (он указан в JSON файле, поле `client_email`)
4. Дайте права **Читатель** (Viewer)

#### Шаг 4: Настройте проект

```bash
# Создайте папку для ключей
mkdir -p backend/credentials

# Переместите скачанный JSON файл
mv ~/Downloads/your-key-file.json backend/credentials/service-account.json

# Создайте .env файл
cp backend/.env.example backend/.env
```

Отредактируйте `backend/.env`:

```env
PORT=4000
FRONTEND_URL=http://localhost:3000
SESSION_SECRET=your-random-secret-key-here

# Путь к JSON ключу Service Account
GOOGLE_CREDENTIALS_PATH=./credentials/service-account.json
```

### 3. Запуск проекта

```bash
# Терминал 1 - Backend
cd backend
npm run start:dev

# Терминал 2 - Frontend
cd frontend
npm run dev
```

Откройте браузер: http://localhost:3000

## Функционал

### Главная (Dashboard)
- Общая статистика по отгрузкам
- Графики по клиентам и статусам
- Контейнеры в пути
- Сроки доставки

### Отгрузки
- Таблица всех отгрузок
- Поиск по КТК, инвойсу, товару
- Фильтр по грузополучателю
- Детальная информация

### Движение КТК
- Статусы контейнеров
- Timeline доставки
- Ожидаемые даты прибытия

### Документы
- Просмотр файлов из Google Drive
- Навигация по папкам
- Поиск документов

### Статистика
- Интерактивные графики
- Отгрузки по месяцам
- Статистика по клиентам
- Анализ сроков доставки
- Популярные маршруты

### Автовывоз
- График вывоза контейнеров
- Информация о водителях
- Ближайшие даты вывоза

## API Endpoints

### Sheets
- `GET /api/sheets/shipments` - Все отгрузки
- `GET /api/sheets/movement` - Движение контейнеров
- `GET /api/sheets/auto-pickup` - Автовывоз
- `GET /api/sheets/search?q=` - Поиск
- `GET /api/sheets/consignees` - Список грузополучателей

### Documents
- `GET /api/documents` - Файлы из папки
- `GET /api/documents/search?q=` - Поиск файлов
- `GET /api/documents/folders` - Структура папок

### Statistics
- `GET /api/statistics/dashboard` - Данные для дашборда
- `GET /api/statistics` - Общая статистика
- `GET /api/statistics/by-client` - По клиентам
- `GET /api/statistics/by-route` - По маршрутам

## Режим разработки без Google API

Если Google API ещё не настроен, приложение работает с mock-данными.
Это позволяет разрабатывать и тестировать UI без реальных данных.

## Конфигурация Google Sheets

ID таблицы и названия листов настраиваются в файле:
`backend/src/config/google.config.ts`

```typescript
export const GOOGLE_CONFIG = {
  SPREADSHEET_ID: '1Vr0LSPNeb2zKW6fJyt_K4p4ZwmWEIVzYVDfvPbmFqv8',
  SHEETS: {
    MAIN_DATA: 'Основные данные',
    MOVEMENT: 'Движение',
    AUTO_PICKUP: 'Автовывоз',
    // ...
  },
  // ...
};
```

## Troubleshooting

### Ошибка "The caller does not have permission"
- Убедитесь, что Service Account добавлен в таблицу с правами Viewer
- Проверьте путь к JSON файлу в .env

### Данные не загружаются
- Проверьте, что APIs включены в Google Cloud Console
- Проверьте названия листов в конфигурации

### CORS ошибки
- Убедитесь, что FRONTEND_URL в .env совпадает с адресом frontend
