-- One-time branding refresh for databases created from the older seed file.
-- Run this against the existing s3_technologies database, then restart the backend.

-- Restore the documented default admin identity and bcrypt hash of "admin123".
UPDATE `admins`
SET
  `email` = 'admin@s3przresearch.com',
  `password` = '$2b$10$d2nvkZ2kM2KYtyUMMT6E0.6t3cXo671syBtpbvEcRISnqEIJrtXA.',
  `role` = 'superadmin',
  `is_active` = 1
WHERE `email` IN ('admin@s3technologies.com', 'admin@s3przresearch.com') OR `id` = 1;

UPDATE `site_settings`
SET `setting_value` = CASE `setting_key`
  WHEN 'company_name' THEN 'S3-PRZ Research & Publications'
  WHEN 'company_tagline' THEN 'Research. Innovation. Publication.'
  WHEN 'contact_email' THEN 'info@s3przresearch.com'
  WHEN 'support_email' THEN 'support@s3przresearch.com'
  WHEN 'office_address' THEN '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001'
  WHEN 'upi_payee_name' THEN 'S3-PRZ'
  WHEN 'google_map_embed' THEN 'https://www.google.com/maps?q=Simmakkal%2C%20Madurai%2C%20Tamil%20Nadu&output=embed'
END
WHERE `setting_key` IN (
  'company_name', 'company_tagline', 'contact_email', 'support_email',
  'office_address', 'upi_payee_name', 'google_map_embed'
);

UPDATE `services`
SET `full_description` = REPLACE(
  `full_description`, 'division of S3 Technologies', 'division of S3-PRZ Research & Publications'
)
WHERE `slug` = 's3-development';

UPDATE `testimonials`
SET `comment` = REPLACE(`comment`, 'S3 Technologies', 'S3-PRZ')
WHERE `comment` LIKE '%S3 Technologies%';
