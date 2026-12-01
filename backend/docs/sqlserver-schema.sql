-- =====================================================================
-- Battery Stock Manager — Skema SQL Server (T-SQL)
-- =====================================================================
-- Cara pakai:
--   1. Buat database (atau ganti nama di bawah):
--        CREATE DATABASE battery_stock;
--   2. Jalankan file ini di database tersebut (SSMS / sqlcmd /
--      Azure Data Studio).
--   3. Untuk akun admin demo, JANGAN jalankan INSERT users di bawah
--      apa adanya — hash password harus dibuat lewat PHP:
--        php -r "echo password_hash('demo1234', PASSWORD_DEFAULT), PHP_EOL;"
--      lalu masukkan hash hasil perintah itu ke kolom password.
--      (Atau lebih mudah: jalankan seeder CI4 `php spark db:seed UserSeeder`.)
--
-- Nama produk sengaja generik (jenis + spesifikasi), BUKAN merek
-- dagang milik perusahaan mana pun.
-- =====================================================================

USE [battery_stock];
GO

-- ---------------------------------------------------------------------
-- Tabel: users
-- ---------------------------------------------------------------------
CREATE TABLE [dbo].[users] (
    [id]         INT IDENTITY(1,1) NOT NULL,
    [name]       NVARCHAR(100) NOT NULL,
    [email]      NVARCHAR(150) NOT NULL,
    [password]   NVARCHAR(255) NOT NULL,
    [role]       NVARCHAR(20)  NOT NULL CONSTRAINT [DF_users_role] DEFAULT ('admin'),
    [created_at] DATETIME2(0)  NULL,
    [updated_at] DATETIME2(0)  NULL,
    CONSTRAINT [PK_users] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_users_email] UNIQUE NONCLUSTERED ([email] ASC)
);
GO

-- ---------------------------------------------------------------------
-- Tabel: products
-- ---------------------------------------------------------------------
CREATE TABLE [dbo].[products] (
    [id]          INT IDENTITY(1,1) NOT NULL,
    [sku]         NVARCHAR(30)  NOT NULL,
    [name]        NVARCHAR(150) NOT NULL,
    [category]    NVARCHAR(20)  NOT NULL, -- Basah | Kering | Hybrid
    [voltage]     DECIMAL(5,2)  NOT NULL CONSTRAINT [DF_products_voltage] DEFAULT (12),
    [capacity_ah] DECIMAL(8,2)  NOT NULL CONSTRAINT [DF_products_capacity_ah] DEFAULT (0),
    [price]       DECIMAL(12,2) NOT NULL CONSTRAINT [DF_products_price] DEFAULT (0),
    [stock]       INT           NOT NULL CONSTRAINT [DF_products_stock] DEFAULT (0),
    [min_stock]   INT           NOT NULL CONSTRAINT [DF_products_min_stock] DEFAULT (0),
    [created_at]  DATETIME2(0)  NULL,
    [updated_at]  DATETIME2(0)  NULL,
    CONSTRAINT [PK_products] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_products_sku] UNIQUE NONCLUSTERED ([sku] ASC)
);
GO

CREATE NONCLUSTERED INDEX [IX_products_category] ON [dbo].[products] ([category] ASC);
GO

-- ---------------------------------------------------------------------
-- Tabel: stock_transactions
-- ---------------------------------------------------------------------
CREATE TABLE [dbo].[stock_transactions] (
    [id]         INT IDENTITY(1,1) NOT NULL,
    [product_id] INT NOT NULL,
    [type]       NVARCHAR(10) NOT NULL, -- in = masuk, out = keluar
    [qty]        INT NOT NULL,
    [note]       NVARCHAR(MAX) NULL,
    [user_id]    INT NULL,
    [created_at] DATETIME2(0) NULL,
    CONSTRAINT [PK_stock_transactions] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [FK_stock_transactions_product] FOREIGN KEY ([product_id])
        REFERENCES [dbo].[products] ([id]) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT [FK_stock_transactions_user] FOREIGN KEY ([user_id])
        REFERENCES [dbo].[users] ([id]) ON DELETE SET NULL ON UPDATE CASCADE
);
GO

CREATE NONCLUSTERED INDEX [IX_stock_transactions_product_id] ON [dbo].[stock_transactions] ([product_id] ASC);
GO

-- ---------------------------------------------------------------------
-- Tabel: production_orders
-- ---------------------------------------------------------------------
CREATE TABLE [dbo].[production_orders] (
    [id]          INT IDENTITY(1,1) NOT NULL,
    [order_no]    NVARCHAR(30) NOT NULL,
    [product_id]  INT NOT NULL,
    [qty]         INT NOT NULL,
    [status]      NVARCHAR(20) NOT NULL CONSTRAINT [DF_production_orders_status] DEFAULT ('PENDING'), -- PENDING | ON_PROCESS | DONE
    [started_at]  DATETIME2(0) NULL,
    [finished_at] DATETIME2(0) NULL,
    [created_at]  DATETIME2(0) NULL,
    [updated_at]  DATETIME2(0) NULL,
    CONSTRAINT [PK_production_orders] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_production_orders_order_no] UNIQUE NONCLUSTERED ([order_no] ASC),
    CONSTRAINT [FK_production_orders_product] FOREIGN KEY ([product_id])
        REFERENCES [dbo].[products] ([id]) ON DELETE CASCADE ON UPDATE CASCADE
);
GO

CREATE NONCLUSTERED INDEX [IX_production_orders_product_id] ON [dbo].[production_orders] ([product_id] ASC);
CREATE NONCLUSTERED INDEX [IX_production_orders_status] ON [dbo].[production_orders] ([status] ASC);
GO

-- =====================================================================
-- Data contoh (seed)
-- =====================================================================

-- Akun admin demo — JALANKAN HANYA SETELAH MENGGANTI <HASH_BCRYPT> dengan
-- hash hasil: php -r "echo password_hash('demo1234', PASSWORD_DEFAULT), PHP_EOL;"
-- Email: admin@demo.local | Password: demo1234 (AKUN DEMO — ganti di luar demo)
-- INSERT INTO [dbo].[users] ([name], [email], [password], [role], [created_at], [updated_at])
-- VALUES (N'Admin Demo', N'admin@demo.local', N'<HASH_BCRYPT>', N'admin', SYSDATETIME(), SYSDATETIME());
-- GO

INSERT INTO [dbo].[products] ([sku], [name], [category], [voltage], [capacity_ah], [price], [stock], [min_stock], [created_at], [updated_at]) VALUES
(N'AKB-NS40-32',   N'Aki Basah NS40 12V 32Ah',   N'Basah',  12,  32, 485000,  24, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-NS40Z-35',  N'Aki Basah NS40Z 12V 35Ah',  N'Basah',  12,  35, 520000,  18, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-N50-50',    N'Aki Basah N50 12V 50Ah',    N'Basah',  12,  50, 685000,  12,  8, SYSDATETIME(), SYSDATETIME()),
(N'AKB-N70-65',    N'Aki Basah N70 12V 65Ah',    N'Basah',  12,  65, 845000,   8,  8, SYSDATETIME(), SYSDATETIME()),
(N'AKB-N100-100',  N'Aki Basah N100 12V 100Ah',  N'Basah',  12, 100, 1250000,  5,  5, SYSDATETIME(), SYSDATETIME()),
(N'AKB-K45-45',    N'Aki Kering 12V 45Ah',       N'Kering', 12,  45, 725000,  30, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-K60-60',    N'Aki Kering 12V 60Ah',       N'Kering', 12,  60, 895000,  15, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-K70-70',    N'Aki Kering 12V 70Ah',       N'Kering', 12,  70, 975000,   3, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-H60-45',    N'Aki Hybrid NS60 12V 45Ah',  N'Hybrid', 12,  45, 640000,  20, 10, SYSDATETIME(), SYSDATETIME()),
(N'AKB-K35-35',    N'Aki Kering 12V 35Ah',       N'Kering', 12,  35, 595000,   9, 10, SYSDATETIME(), SYSDATETIME());
GO

INSERT INTO [dbo].[stock_transactions] ([product_id], [type], [qty], [note], [user_id], [created_at]) VALUES
(1, N'in',  20, N'Terima dari lini produksi',   1, DATEADD(DAY, -6, SYSDATETIME())),
(6, N'in',  25, N'Terima dari lini produksi',   1, DATEADD(DAY, -6, SYSDATETIME())),
(2, N'out',  5, N'Pengiriman ke distributor',  1, DATEADD(DAY, -5, SYSDATETIME())),
(8, N'out', 12, N'Pengiriman ke distributor',  1, DATEADD(DAY, -4, SYSDATETIME())),
(3, N'in',  10, N'Terima dari lini produksi',   1, DATEADD(DAY, -3, SYSDATETIME())),
(1, N'out',  8, N'Pengiriman ke distributor',  1, DATEADD(DAY, -2, SYSDATETIME())),
(9, N'in',  15, N'Terima dari lini produksi',   1, DATEADD(DAY, -1, SYSDATETIME())),
(5, N'out',  3, N'Pengiriman ke distributor',  1, DATEADD(DAY, -1, SYSDATETIME()));
GO

INSERT INTO [dbo].[production_orders] ([order_no], [product_id], [qty], [status], [started_at], [finished_at], [created_at], [updated_at]) VALUES
(N'PO-' + FORMAT(GETDATE(), 'yyyyMMdd') + N'-0001', 1, 50, N'DONE',       DATEADD(DAY, -5, SYSDATETIME()), DATEADD(DAY, -4, SYSDATETIME()), DATEADD(DAY, -5, SYSDATETIME()), DATEADD(DAY, -4, SYSDATETIME())),
(N'PO-' + FORMAT(GETDATE(), 'yyyyMMdd') + N'-0002', 6, 40, N'ON_PROCESS', DATEADD(DAY, -1, SYSDATETIME()), NULL,                              DATEADD(DAY, -1, SYSDATETIME()), DATEADD(DAY, -1, SYSDATETIME())),
(N'PO-' + FORMAT(GETDATE(), 'yyyyMMdd') + N'-0003', 3, 30, N'PENDING',    NULL,                              NULL,                              SYSDATETIME(),                      SYSDATETIME()),
(N'PO-' + FORMAT(GETDATE(), 'yyyyMMdd') + N'-0004', 8, 25, N'PENDING',    NULL,                              NULL,                              SYSDATETIME(),                      SYSDATETIME());
GO
