-- ═══════════════════════════════════════════════════════════════
--  Vipin Tatad website — gallery uploads (MySQL)
--  Optional: the Node app creates this table on its first start.
--  To run by hand: cPanel → phpMyAdmin → select your database → SQL → paste → Go
-- ═══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS gallery_media (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  type        ENUM('image','video','youtube') NOT NULL,
  file        VARCHAR(255) NULL,          -- path inside uploads/ (image or video)
  poster      VARCHAR(255) NULL,          -- preview image for videos
  youtube_id  VARCHAR(20)  NULL,
  caption     VARCHAR(200) NOT NULL DEFAULT '',
  width       INT UNSIGNED NULL,
  height      INT UNSIGNED NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX gallery_media_created_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
