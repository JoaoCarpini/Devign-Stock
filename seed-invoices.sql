-- Seed data para notas fiscais de teste

-- Janeiro 2026
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600001', '2026-01-05T10:30:00.000Z', 1250.50);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600002', '2026-01-12T14:15:00.000Z', 3780.00);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600003', '2026-01-20T09:45:00.000Z', 890.75);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600004', '2026-01-28T16:20:00.000Z', 2150.25);

-- Fevereiro 2026
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600005', '2026-02-03T11:00:00.000Z', 1560.00);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600006', '2026-02-10T13:30:00.000Z', 4200.50);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600007', '2026-02-18T15:45:00.000Z', 780.99);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600008', '2026-02-25T10:15:00.000Z', 3340.75);

-- Março 2026
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600009', '2026-03-05T09:20:00.000Z', 2890.00);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600010', '2026-03-12T14:50:00.000Z', 5120.50);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600011', '2026-03-22T11:30:00.000Z', 1450.25);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600012', '2026-03-29T16:00:00.000Z', 3670.00);

-- Abril 2026
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600013', '2026-04-08T10:45:00.000Z', 2200.75);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600014', '2026-04-15T13:15:00.000Z', 4890.50);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600015', '2026-04-23T15:30:00.000Z', 1680.00);

-- Maio 2026
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600016', '2026-05-06T11:20:00.000Z', 3120.25);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600017', '2026-05-14T14:40:00.000Z', 5640.00);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600018', '2026-05-20T09:50:00.000Z', 2345.75);

-- Junho 2026 (atual)
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600019', '2026-06-01T10:00:00.000Z', 1890.50);
INSERT INTO invoices (id, invoice_number, date, total) VALUES (hex(randomblob(16)), '2600020', '2026-06-03T15:25:00.000Z', 4320.00);
