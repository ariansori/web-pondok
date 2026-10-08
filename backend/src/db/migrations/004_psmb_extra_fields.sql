-- Menyimpan pilihan program dan catatan dari form pendaftaran PSMB.
-- Jalankan sekali. Jika kolom sudah ada, MySQL akan menolak dengan "Duplicate column" (aman diabaikan).
ALTER TABLE psmb_registrations
  ADD COLUMN program_tambahan VARCHAR(100) NULL AFTER alamat,
  ADD COLUMN catatan TEXT NULL AFTER program_tambahan;