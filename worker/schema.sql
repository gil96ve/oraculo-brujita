-- D1 schema for Oraculo Brujita
CREATE TABLE IF NOT EXISTS clientes_pagos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  contacto TEXT NOT NULL,
  referencia_pago TEXT,
  monto TEXT,
  codigo TEXT,
  estado TEXT DEFAULT 'pendiente',
  notas TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_clientes_pagos_contacto ON clientes_pagos(contacto);
CREATE INDEX IF NOT EXISTS idx_clientes_pagos_codigo ON clientes_pagos(codigo);
CREATE INDEX IF NOT EXISTS idx_clientes_pagos_created_at ON clientes_pagos(created_at);


CREATE TABLE IF NOT EXISTS lecturas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code_hash TEXT NOT NULL,
  pregunta TEXT NOT NULL,
  cartas TEXT NOT NULL,
  lectura TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_lecturas_code_hash ON lecturas(code_hash);
CREATE INDEX IF NOT EXISTS idx_lecturas_created_at ON lecturas(created_at);
