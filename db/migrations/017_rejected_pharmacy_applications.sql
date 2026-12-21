ALTER TABLE pharmacy_users
  MODIFY estado ENUM('pendiente', 'activa', 'suspendida', 'rechazada') NOT NULL DEFAULT 'pendiente';
