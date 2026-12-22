-- ===================================================================
-- S3 TECHNOLOGIES - COMPLETE DATABASE SCHEMA & SEED DATA
-- Database Name: final_year_ecommerce
-- Designed for: XAMPP MySQL Server / phpMyAdmin
-- ===================================================================

CREATE DATABASE IF NOT EXISTS `final_year_ecommerce` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `final_year_ecommerce`;

SET FOREIGN_KEY_CHECKS = 0;

-- -------------------------------------------------------------------
-- 1. USERS TABLE (Students & General Users)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `college` VARCHAR(150) DEFAULT NULL,
  `department` VARCHAR(100) DEFAULT NULL,
  `graduation_year` INT DEFAULT NULL,
  `profile_image` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `reset_token` VARCHAR(255) DEFAULT NULL,
  `reset_token_expiry` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_email` (`email`),
  INDEX `idx_users_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 2. ADMINS TABLE
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `admins`;
CREATE TABLE `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('superadmin', 'admin') DEFAULT 'admin',
  `is_active` TINYINT(1) DEFAULT 1,
  `last_login` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 3. CATEGORIES TABLE (IEEE Project Categories)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `description` TEXT DEFAULT NULL,
  `icon` VARCHAR(100) DEFAULT 'Layers',
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 3b. DISCOUNTS TABLE (Admin-managed offers / campaigns)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `discounts`;
CREATE TABLE `discounts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `type` ENUM('percentage', 'fixed') NOT NULL DEFAULT 'percentage',
  `value` DECIMAL(10,2) NOT NULL,
  `scope` ENUM('all', 'projects', 'categories', 'combined') NOT NULL DEFAULT 'all',
  `project_ids` LONGTEXT NOT NULL DEFAULT '[]',
  `category_ids` LONGTEXT NOT NULL DEFAULT '[]',
  `domain_slugs` LONGTEXT NOT NULL DEFAULT '[]',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `priority` INT NOT NULL DEFAULT 0,
  `created_by` INT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`created_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  INDEX `idx_discounts_status` (`status`),
  INDEX `idx_discounts_dates` (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 4. PROJECTS TABLE (IEEE Projects Catalog)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `projects`;
CREATE TABLE `projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `project_code` VARCHAR(30) NOT NULL UNIQUE,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `category_id` INT NOT NULL,
  `domain_slug` VARCHAR(64) DEFAULT NULL COMMENT 'The single assigned domain slug (e.g. cyber-security)',
  `technology` VARCHAR(150) NOT NULL,
  `ieee_year` INT NOT NULL DEFAULT 2024,
  `price` DECIMAL(10,2) NOT NULL DEFAULT 1999.00,
  `original_price` DECIMAL(10,2) DEFAULT 3499.00,
  `short_description` TEXT NOT NULL,
  `abstract` LONGTEXT NOT NULL,
  `introduction` LONGTEXT DEFAULT NULL,
  `problem_statement` LONGTEXT DEFAULT NULL,
  `existing_system` LONGTEXT DEFAULT NULL,
  `proposed_system` LONGTEXT DEFAULT NULL,
  `modules` LONGTEXT DEFAULT NULL,
  `key_features` LONGTEXT DEFAULT NULL,
  `software_requirements` LONGTEXT DEFAULT NULL,
  `hardware_requirements` LONGTEXT DEFAULT NULL,
  `demo_video_url` VARCHAR(255) DEFAULT NULL,
  `base_paper_url` VARCHAR(255) DEFAULT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `is_featured` TINYINT(1) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `views_count` INT DEFAULT 0,
  `downloads_count` INT DEFAULT 0,
  `rating` DECIMAL(3,1) DEFAULT NULL COMMENT 'Average of approved reviews only',
  `reviews_count` INT DEFAULT 0 COMMENT 'Number of approved reviews only',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  INDEX `idx_projects_code` (`project_code`),
  INDEX `idx_projects_cat` (`category_id`),
  INDEX `idx_projects_domain` (`domain_slug`),
  INDEX `idx_projects_year` (`ieee_year`),
  INDEX `idx_projects_price` (`price`),
  INDEX `idx_projects_featured` (`is_featured`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 5. PROJECT FILES TABLE (Code, Base Paper, Documentation, Screenshots)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `project_files`;
CREATE TABLE `project_files` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `project_id` INT NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_type` ENUM('base_paper', 'source_code', 'documentation', 'screenshot', 'ppt') NOT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `file_size` VARCHAR(50) DEFAULT NULL,
  `is_public` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 6. SERVICES TABLE (S3 Development, S3 Academy, S3 Project Assistance)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `services`;
CREATE TABLE `services` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(150) NOT NULL,
  `slug` VARCHAR(150) NOT NULL UNIQUE,
  `tagline` VARCHAR(255) DEFAULT NULL,
  `short_description` TEXT NOT NULL,
  `full_description` LONGTEXT NOT NULL,
  `icon` VARCHAR(100) DEFAULT 'Briefcase',
  `features` LONGTEXT DEFAULT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 7. COURSES TABLE (S3 Academy Modules)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `courses`;
CREATE TABLE `courses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(150) NOT NULL,
  `slug` VARCHAR(150) NOT NULL UNIQUE,
  `category` ENUM('Job-Oriented Training', 'Software Training', 'Hardware Training', 'Programming Courses', 'Real-Time Project Training') NOT NULL,
  `duration` VARCHAR(100) NOT NULL,
  `mode` VARCHAR(100) DEFAULT 'Online / Classroom',
  `fees` DECIMAL(10,2) DEFAULT NULL,
  `short_description` TEXT NOT NULL,
  `description` LONGTEXT NOT NULL,
  `syllabus` LONGTEXT DEFAULT NULL,
  `prerequisites` VARCHAR(255) DEFAULT NULL,
  `career_outcomes` TEXT DEFAULT NULL,
  `is_popular` TINYINT(1) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 8. ORDERS TABLE
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `original_amount` DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'List price before the applied campaign',
  `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Immutable savings copied at checkout',
  `discount_id` INT DEFAULT NULL COMMENT 'Campaign id, kept for reporting only (no history rewrite)',
  `discount_name` VARCHAR(150) DEFAULT NULL,
  `discount_type` VARCHAR(20) DEFAULT NULL,
  `discount_value` DECIMAL(10,2) DEFAULT NULL,
  `discount_percent` DECIMAL(6,2) DEFAULT NULL,
  `status` ENUM('pending', 'verified', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE RESTRICT,
  INDEX `idx_orders_status` (`status`),
  INDEX `idx_orders_user` (`user_id`),
  INDEX `idx_orders_num` (`order_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 9. PAYMENTS TABLE (Google Pay / UPI verification)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `payments`;
CREATE TABLE `payments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `transaction_id` VARCHAR(100) NOT NULL UNIQUE,
  `payment_method` ENUM('Google Pay', 'PhonePe', 'Paytm', 'UPI QR', 'UPI ID') DEFAULT 'Google Pay',
  `screenshot_url` VARCHAR(255) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `payment_status` ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  `verified_by` INT DEFAULT NULL,
  `rejection_reason` TEXT DEFAULT NULL,
  `verified_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`verified_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  INDEX `idx_payments_txid` (`transaction_id`),
  INDEX `idx_payments_status` (`payment_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- INVOICES TABLE (one immutable paid invoice per verified order)
-- -------------------------------------------------------------------
-- Snapshots freeze the student, project, company and monetary details at
-- verification time. Existing installations get the same table through
-- backend/utils/migrate.js on server startup.
DROP TABLE IF EXISTS `invoices`;
CREATE TABLE `invoices` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `invoice_number` VARCHAR(50) NOT NULL,
  `order_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `order_number` VARCHAR(50) DEFAULT NULL,
  `order_date` DATETIME DEFAULT NULL,
  `invoice_date` DATETIME NOT NULL,
  `payment_verified_at` DATETIME DEFAULT NULL,
  `payment_status` VARCHAR(20) NOT NULL DEFAULT 'PAID',
  `payment_method` VARCHAR(100) DEFAULT NULL,
  `transaction_id` VARCHAR(100) DEFAULT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `discount` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `tax_name` VARCHAR(50) DEFAULT NULL,
  `tax_percent` DECIMAL(5,2) NOT NULL DEFAULT 0,
  `tax_amount` DECIMAL(10,2) NOT NULL DEFAULT 0,
  `total_amount` DECIMAL(10,2) NOT NULL,
  `billing_snapshot` LONGTEXT NOT NULL,
  `project_snapshot` LONGTEXT NOT NULL,
  `company_snapshot` LONGTEXT NOT NULL,
  `pdf_path` VARCHAR(500) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE RESTRICT,
  UNIQUE KEY `uniq_invoice_order` (`order_id`),
  UNIQUE KEY `uniq_invoice_number` (`invoice_number`),
  INDEX `idx_invoices_user` (`user_id`),
  INDEX `idx_invoices_date` (`invoice_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 10. TRAINING ENQUIRIES TABLE
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `training_enquiries`;
CREATE TABLE `training_enquiries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `college` VARCHAR(150) DEFAULT NULL,
  `course_id` INT DEFAULT NULL,
  `course_name` VARCHAR(150) DEFAULT NULL,
  `training_type` VARCHAR(100) DEFAULT NULL,
  `message` TEXT DEFAULT NULL,
  `status` ENUM('new', 'contacted', 'enrolled', 'closed') DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 11. CONTACT ENQUIRIES TABLE
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `contact_enquiries`;
CREATE TABLE `contact_enquiries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('new', 'replied', 'closed') DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 12. TESTIMONIALS TABLE
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `testimonials`;
CREATE TABLE `testimonials` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_name` VARCHAR(100) NOT NULL,
  `college` VARCHAR(150) NOT NULL,
  `course_or_project` VARCHAR(150) NOT NULL,
  `comment` TEXT NOT NULL,
  `rating` INT DEFAULT 5,
  `avatar_url` VARCHAR(255) DEFAULT NULL,
  `is_featured` TINYINT(1) DEFAULT 1,
  `is_approved` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 13. SITE SETTINGS TABLE (Configurable UPI, Contact, Hero, etc.)
-- -------------------------------------------------------------------
DROP TABLE IF EXISTS `site_settings`;
CREATE TABLE `site_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(100) NOT NULL UNIQUE,
  `setting_value` TEXT DEFAULT NULL,
  `setting_group` VARCHAR(50) DEFAULT 'general',
  `description` VARCHAR(255) DEFAULT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 14. WISHLIST TABLE (per-student saved projects)
-- -------------------------------------------------------------------
-- The UNIQUE key keeps saves idempotent: one student can save a project once.
-- Existing installations get the same table automatically via backend/utils/migrate.js.
DROP TABLE IF EXISTS `wishlist`;
CREATE TABLE `wishlist` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `uniq_wishlist_user_project` (`user_id`, `project_id`),
  INDEX `idx_wishlist_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 15. REVIEWS TABLE (student reviews with admin approval workflow)
-- -------------------------------------------------------------------
-- Every review starts as 'pending'. Only admin-approved reviews are exposed
-- through public APIs or counted in the project's cached rating summary.
-- The UNIQUE key allows exactly one review per student per project.
DROP TABLE IF EXISTS `reviews`;
CREATE TABLE `reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `rating` TINYINT NOT NULL,
  `feedback` TEXT NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `admin_note` TEXT DEFAULT NULL,
  `reviewed_by` INT DEFAULT NULL,
  `reviewed_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`reviewed_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL,
  UNIQUE KEY `uniq_review_user_project` (`user_id`, `project_id`),
  INDEX `idx_reviews_status` (`status`),
  INDEX `idx_reviews_project_status` (`project_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 16. SUPPORT CONVERSATIONS TABLE (verified purchasers only)
-- -------------------------------------------------------------------
-- Exactly one conversation per (student, project). `order_id` is the verified
-- purchase that unlocked it and is re-checked by the API on every message.
DROP TABLE IF EXISTS `support_messages`;
DROP TABLE IF EXISTS `support_conversations`;
CREATE TABLE `support_conversations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `project_id` INT NOT NULL,
  `order_id` INT NOT NULL,
  `status` ENUM('active', 'resolved') NOT NULL DEFAULT 'active',
  `last_message_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `uniq_support_student_project` (`student_id`, `project_id`),
  INDEX `idx_support_status` (`status`),
  INDEX `idx_support_last_message` (`last_message_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------------
-- 17. SUPPORT MESSAGES TABLE (complete append-only history)
-- -------------------------------------------------------------------
-- `is_read` refers to the recipient: admin reads student messages and the
-- student reads admin messages. System welcome messages start as read.
-- `attachment_path` is a relative path inside the private uploads/support
-- directory; downloads always pass through an authenticated API endpoint.
CREATE TABLE `support_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `conversation_id` INT NOT NULL,
  `sender_id` INT DEFAULT NULL,
  `sender_role` ENUM('student', 'admin', 'system') NOT NULL,
  `message_type` ENUM('text', 'image', 'file') NOT NULL DEFAULT 'text',
  `content` TEXT DEFAULT NULL,
  `attachment_name` VARCHAR(255) DEFAULT NULL,
  `attachment_path` VARCHAR(500) DEFAULT NULL,
  `attachment_mime` VARCHAR(150) DEFAULT NULL,
  `attachment_size` INT DEFAULT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `read_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`conversation_id`) REFERENCES `support_conversations` (`id`) ON DELETE CASCADE,
  INDEX `idx_support_messages_conversation` (`conversation_id`, `id`),
  INDEX `idx_support_messages_unread` (`conversation_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ===================================================================
-- SEED DATA INSERTION
-- ===================================================================

-- 1. Default Administrator (password: admin123 -> $2a$10$w00K0/O8n4rFszp7eJ9fEuUv8Xq15h0zG8J3P.4G7B3eE0f9M0uTq or bcrypt hash)
-- bcrypt hash for 'admin123': $2b$10$3zR14Qc5kU7U4l0u4P8Euu5JqJ2Lz5H.y7/Z8D7t6B6I2hU9jYhxe
-- We will also run a seed script to ensure proper bcrypt matches if needed
INSERT INTO `admins` (`id`, `name`, `email`, `password`, `role`) VALUES
-- bcrypt hash of "admin123" (10 rounds); regenerate with backend/utils/seed.js if changed.
(1, 'S3 Administrator', 'admin@s3przresearch.com', '$2b$10$d2nvkZ2kM2KYtyUMMT6E0.6t3cXo671syBtpbvEcRISnqEIJrtXA.', 'superadmin');

-- 2. Demo Student (password: student123 -> $2a$10$...)
INSERT INTO `users` (`id`, `name`, `email`, `password`, `phone`, `college`, `department`, `graduation_year`) VALUES
(1, 'Arun Kumar', 'student@example.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '9876543210', 'Anna University', 'Computer Science & Engineering', 2025);

-- 3. IEEE Categories
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `icon`, `display_order`) VALUES
(1, 'Java Projects', 'java-projects', 'Robust, scalable enterprise and distributed IEEE Java projects using Spring Boot, Hibernate, and Swing.', 'Coffee', 1),
(2, 'Python Projects', 'python-projects', 'Cutting-edge Python projects focusing on automation, data analysis, computer vision, and web frameworks.', 'Code', 2),
(3, 'AI & Machine Learning', 'ai-machine-learning', 'Advanced AI & ML implementations with predictive algorithms, NLP, scikit-learn, and TensorFlow.', 'Brain', 3),
(4, 'Deep Learning', 'deep-learning', 'Convolutional & Recurrent Neural Networks for medical imaging, OCR, voice recognition, and real-time vision.', 'Cpu', 4),
(5, 'IoT Projects', 'iot-projects', 'Smart connected systems using ESP32, Arduino, Raspberry Pi, MQTT, sensors, and cloud telemetry.', 'Wifi', 5),
(6, 'Android Projects', 'android-projects', 'Native and hybrid mobile apps built with Kotlin, Java, Flutter, Firebase, and REST API integration.', 'Smartphone', 6),
(7, 'Dotnet Projects', 'dotnet-projects', 'Enterprise web applications using ASP.NET Core, C#, Entity Framework, and SQL Server architecture.', 'Layers', 7),
(8, 'MATLAB Projects', 'matlab-projects', 'Image processing, signal analysis, simulation models, power systems, and biometric systems.', 'Binary', 8),
(9, 'VLSI Projects', 'vlsi-projects', 'Digital circuit designs, Verilog/VHDL simulations, FPGA implementations, and low-power architectures.', 'Microchip', 9),
(10, 'NS2 Projects', 'ns2-projects', 'Network simulations for MANETs, VANETs, WSN routing protocols, and QoS analysis.', 'Network', 10),
(11, 'PHP Projects', 'php-projects', 'Dynamic web applications, portals, and e-commerce platforms using PHP and MySQL.', 'Globe', 11),
(12, 'EEE Projects', 'eee-projects', 'Power electronics, smart grid, renewable energy converters, and motor speed control systems.', 'Zap', 12),
(13, 'Hardware Projects', 'hardware-projects', 'Embedded systems, microcontroller-based robotics, automation, and sensor-actuator designs.', 'Settings', 13),
(14, 'Mini Projects', 'mini-projects', 'Compact, focused projects designed for 2nd and 3rd year engineering and diploma students.', 'Compass', 14),
(15, 'NS3 Projects', 'ns3-projects', 'Network simulations using NS3 discrete-event simulator for 5G, IoT, vehicular and next-generation communication protocols.', 'Network', 15),
(16, 'Blockchain Technology', 'blockchain-technology', 'Distributed ledgers, smart contracts, decentralised applications, verifiable records and blockchain-based access control.', 'Layers', 16);

-- 4. Services
INSERT INTO `services` (`id`, `title`, `slug`, `tagline`, `short_description`, `full_description`, `icon`, `features`, `display_order`) VALUES
(1, 'S3 Development', 's3-development', 'End-to-End Enterprise Software & Digital Solutions', 
'Comprehensive web development, custom software systems, native & hybrid mobile applications crafted with industry-standard architectures.',
'S3 Development is the commercial software division of S3-PRZ Research & Publications. We build robust, scalable, high-performance web, cloud, and mobile solutions for startups, enterprises, and educational institutions. From concept to production deployment, our seasoned software engineers utilize modern frameworks like React, Node.js, Spring Boot, Python, and cloud infrastructure.',
'Code',
'["Website Development", "Custom Software Development", "Android & iOS Mobile Apps", "Web Application Development", "Cloud & DevOps Solutions", "UI/UX & Product Design", "API & Third-Party Integrations", "Database Architecture & Optimization"]', 1),

(2, 'S3 Academy', 's3-academy', 'Career-Defining Technology Training & Mentorship', 
'Job-oriented professional software training, hardware labs, programming masterclasses, and hands-on real-time corporate project experience.',
'S3 Academy bridges the gap between academic theory and high-paying IT careers. Our certified corporate trainers mentor students with industry-grade syllabi, live coding labs, mock technical interviews, and real-world project portfolios. We train in Full Stack Development, Data Science & AI, Embedded IoT, Cloud Computing, and Mobile App Engineering.',
'GraduationCap',
'["Job-Oriented Training Programs", "Full Stack Software Training", "Embedded & IoT Hardware Labs", "Programming Foundation Courses", "Real-Time Corporate Project Training", "Resume Building & Mock Technical Interviews", "100% Placement Assistance Support", "Industry-Recognized Certification"]', 2),

(3, 'S3 Project Assistance', 's3-project-assistance', 'Comprehensive Guidance for IEEE & Academic Final Year Projects', 
'End-to-end guidance, 100% executable source code, IEEE base papers, installation assistance, and viva voce preparation for engineering scholars.',
'S3 Project Assistance is South India\'s leading academic research and engineering project consultancy. We provide final-year B.E., B.Tech, M.E., M.Tech, MCA, and Diploma students with verified IEEE standard projects. Every project package includes complete source code, base paper, detailed documentation (synopsis, report, PPT), database scripts, setup video, and dedicated one-on-one technical guidance.',
'FolderGit2',
'["IEEE Final Year Projects (2024 - 2025)", "Application & Software Projects", "Academic & Research Projects", "Hardware & Embedded Mini Projects", "100% Guaranteed Execution Support", "Base Paper & IEEE Implementation", "Project Report, Synopsis & PPT", "Viva-Voce Questions & Defense Guidance"]', 3);

-- 5. Courses for S3 Academy
INSERT INTO `courses` (`id`, `title`, `slug`, `category`, `duration`, `mode`, `fees`, `short_description`, `description`, `syllabus`, `career_outcomes`, `is_popular`) VALUES
(1, 'Full Stack Java Developer Masterclass', 'full-stack-java-developer', 'Job-Oriented Training', '3 Months (Weekend / Weekday)', 'Hybrid (Online + Classroom)', 14999.00,
'Master Core Java, Spring Boot, Microservices, Hibernate, REST APIs, and React frontend with real-world deployments.',
'Become an enterprise-ready Java Full Stack Developer. You will gain deep expertise in object-oriented programming, Spring Boot microservices, security with JWT, database management with MySQL, and responsive frontends with React.',
'["Core Java & OOP Concepts", "Collections Framework & Multithreading", "Spring Boot & RESTful Microservices", "Spring Data JPA & Hibernate ORM", "MySQL & Relational Database Design", "React.js, Tailwind CSS & Vite", "Docker Containerization & Git CI/CD", "Capstone Real-World Project & Mock Interviews"]',
'Java Developer, Full Stack Engineer, Backend Specialist, Associate Software Consultant', 1),

(2, 'Python Data Science, AI & Machine Learning', 'python-data-science-ai-ml', 'Job-Oriented Training', '3 Months (Weekend / Weekday)', 'Hybrid (Online + Classroom)', 15999.00,
'End-to-end practical training in Python, NumPy, Pandas, Scikit-Learn, TensorFlow, Computer Vision, and Generative AI.',
'Dive into the future of technology. Learn how to clean and analyze big datasets, build predictive machine learning models, implement deep neural networks, and deploy intelligent AI applications to the cloud.',
'["Python Programming & Data Structures", "Data Analysis with NumPy & Pandas", "Data Visualization with Matplotlib & Seaborn", "Classical ML: Regression, Classification, Clustering", "Deep Learning with TensorFlow & Keras", "Computer Vision with OpenCV", "NLP & Introduction to LLMs", "Cloud Model Deployment with Streamlit & FastAPI"]',
'Data Scientist, Machine Learning Engineer, AI Analyst, Python Backend Developer', 1),

(3, 'Embedded Systems & IoT Hardware Engineering', 'embedded-systems-iot-hardware', 'Hardware Training', '2 Months (Intensive)', 'Classroom (Lab Based)', 12999.00,
'Hands-on embedded C programming, ARM Cortex, ESP32, Arduino, sensor interfacing, and cloud IoT connectivity.',
'Designed for ECE, EEE, and Mechatronics engineers seeking core hardware careers. Work directly on development boards, interface industrial sensors, handle serial protocols (I2C, SPI, UART), and send telemetry to AWS IoT and MQTT brokers.',
'["Microcontroller Architectures (8051, AVR, ARM)", "Embedded C Programming & Registers", "Sensor & Actuator Interfacing", "Communication Protocols: UART, SPI, I2C", "ESP32 & NodeMCU IoT Architecture", "MQTT Protocol & Cloud Dashboards", "PCB Schematic Basics & Soldering", "Real-Time Embedded Industry Project"]',
'Embedded Systems Engineer, IoT Firmware Developer, Hardware Design Assistant', 1),

(4, 'MERN Stack Web Development', 'mern-stack-web-development', 'Software Training', '2.5 Months', 'Online / Classroom', 13999.00,
'Build modern single-page applications and microservices using MongoDB, Express.js, React.js, and Node.js.',
'A complete roadmap to full-stack JavaScript. Learn asynchronous programming, component lifecycle, Redux state management, secure authentication, and payment gateway integration.',
'["HTML5, Modern CSS3 & Tailwind", "Modern JavaScript (ES6+)", "React.js Components, Hooks & Router", "Node.js Architecture & Express API Routing", "MongoDB & Mongoose Schema Design", "JWT Authentication & Security", "Payment Gateway Integration", "Production Deployment on Vercel & Railway"]',
'MERN Stack Developer, Frontend Developer, React Specialist, Node.js Backend Engineer', 1);

-- 6. Site Settings
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`, `description`) VALUES
('company_name', 'S3-PRZ Research & Publications', 'company', 'Official registered company name'),
('company_tagline', 'Research. Innovation. Publication.', 'company', 'Hero headline & slogan'),
('contact_phone', '97893-39435', 'contact', 'Primary support and enquiry telephone number'),
('contact_phone_alt', '+91 97893 39435', 'contact', 'Alternative phone number'),
('whatsapp_number', '919789339435', 'contact', 'WhatsApp chat direct link number'),
('contact_email', 'info@s3przresearch.com', 'contact', 'General enquiries email address'),
('support_email', 'support@s3przresearch.com', 'contact', 'Technical support and orders email'),
('office_address', '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001', 'contact', 'Headquarters physical office address'),
('upi_id', '9789339435@upi', 'payment', 'Company Google Pay / UPI ID for project transactions'),
('upi_number', '97893-39435', 'payment', 'Primary UPI registered mobile number'),
('upi_payee_name', 'S3-PRZ', 'payment', 'Merchant or Payee name displayed in UPI apps'),
('upi_qr_code_path', '', 'payment', 'Optional static QR code image file path'),
('google_map_embed', 'https://www.google.com/maps?q=Simmakkal%2C%20Madurai%2C%20Tamil%20Nadu&output=embed', 'contact', 'Google Maps iframe embed URL'),
('hero_badge', 'Empowering 5000+ Engineering Graduates Across India', 'home', 'Pill text above hero heading'),
('announcement_enabled', '1', 'announcement', 'Show or hide the public scrolling announcement bar'),
('announcement_text', 'ðŸš€ IEEE Projects 2026â€“2027 â€¢ Final Year Projects â€¢ Research & Publications â€¢ Guided Execution Support', 'announcement', 'Message displayed in the public scrolling announcement bar'),
('announcement_background', '#0f172a', 'announcement', 'Background colour of the announcement bar'),
('announcement_text_color', '#f8fafc', 'announcement', 'Text colour of the announcement bar'),
('announcement_font_size', '12', 'announcement', 'Announcement text size in pixels'),
('announcement_speed', '35', 'announcement', 'Seconds taken for one complete scroll (lower is faster)'),
('announcement_direction', 'ltr', 'announcement', 'Scroll direction: ltr or rtl'),
('invoice_company_name', 'S3PRZ â€“ Research & Publications', 'invoice', 'Company name printed on invoices'),
('invoice_company_logo', '/brand/s3prz-logo.png', 'invoice', 'Company logo path used on invoices'),
('invoice_company_website', 's3przresearch.com', 'invoice', 'Official website shown on invoices'),
('invoice_company_email', 'info@s3przresearch.com', 'invoice', 'Official email shown on invoices'),
('invoice_company_phone', '97893-39435', 'invoice', 'Official phone number shown on invoices'),
('invoice_company_address', '109, Vakkil New Street, Opposite Bus Stop, Simmakkal, Madurai, Tamil Nadu - 625001', 'invoice', 'Business address shown on invoices'),
('invoice_gst_number', '', 'invoice', 'Optional GST / registration number (leave blank if not applicable)'),
('invoice_footer_message', 'Thank you for choosing S3PRZ â€“ Research & Publications. We appreciate your purchase.', 'invoice', 'Thank-you message at the bottom of invoices'),
('invoice_number_prefix', 'INV', 'invoice', 'Prefix for sequential invoice numbers'),
('invoice_tax_enabled', '0', 'invoice', 'Set to 1 to include a tax line on new invoices'),
('invoice_tax_name', 'GST', 'invoice', 'Tax label used when tax is enabled'),
('invoice_tax_percent', '0', 'invoice', 'Inclusive tax percentage applied to new invoices');

-- 7. Testimonials
INSERT INTO `testimonials` (`student_name`, `college`, `course_or_project`, `comment`, `rating`, `is_featured`, `is_approved`) VALUES
('Vigneshwaran R.', 'PSG College of Technology, Coimbatore', 'AI Deep Learning Project (DL04)', 'S3-PRZ made my final year project submission completely stress-free! The source code was clean, and their engineer personally assisted me with the Anaconda and CUDA setup over AnyDesk. Scored an S grade!', 5, 1, 1),
('Kavitha Sundaram', 'SSN College of Engineering, Chennai', 'IoT Smart Agriculture (IOT02)', 'The hardware kit worked like a charm and the base paper implementation was 100% accurate to the IEEE 2024 specifications. The review panel was thoroughly impressed by the live dashboard.', 5, 1, 1),
('Rahul M.', 'St. Joseph\'s Institute of Technology', 'Java Cloud Security Project (JV01)', 'Quickest verification ever! I submitted my Google Pay UTR number and within 15 minutes my project code and report were ready to download in my dashboard. Excellent support.', 5, 1, 1),
('Divya Bharathi', 'Government College of Technology, Salem', 'Python Full Stack Course', 'The training program at S3 Academy helped me land my first software engineer job at a top product company. The trainers teach real-time concepts rather than just textbook theory.', 5, 1, 1);

-- 8. IEEE Projects (Comprehensive, realistic catalog across all key categories)
INSERT INTO `projects` (
  `id`, `project_code`, `title`, `slug`, `category_id`, `technology`, `ieee_year`, 
  `price`, `original_price`, `short_description`, `abstract`, `introduction`, 
  `problem_statement`, `existing_system`, `proposed_system`, `modules`, `key_features`, 
  `software_requirements`, `hardware_requirements`, `demo_video_url`, `base_paper_url`, `is_featured`, `is_active`
) VALUES
(
  1, 'JV01', 
  'Secure Cloud Data Storage with Deduplication and Attribute-Based Encryption', 
  'secure-cloud-data-storage-deduplication-abe', 
  1, 'Java / J2EE / Spring Boot / MySQL', 2024, 
  2499.00, 3999.00,
  'A high-security cloud architecture providing ciphertext deduplication combined with ciphertext-policy attribute-based encryption (CP-ABE).',
  'With the exponential proliferation of cloud storage services, sensitive client information is increasingly outsourced to untrusted cloud servers. To preserve client privacy while reducing storage redundancy, cloud service providers require effective deduplication techniques over encrypted data. This IEEE project presents a robust, provably secure framework that integrates Ciphertext-Policy Attribute-Based Encryption (CP-ABE) with hybrid proof of ownership. The system guarantees fine-grained access management, prevents unauthorized cloud server tampering, and achieves exceptional storage efficiency.',
  'Cloud computing has fundamentally altered how individuals and modern enterprises manage their digital information repositories. Outsourcing data to cloud service providers (CSPs) eliminates localized hardware capital investments, but introduces significant confidentiality challenges. Data encryption prior to outsourcing provides privacy, yet standard encryption schemes prevent cloud servers from identifying and purging redundant data blocks.',
  'Traditional encryption methods yield distinct ciphertexts for identical plaintext inputs when encrypted under different keys, thereby rendering standard storage deduplication useless. Previous attempts at convergent encryption are susceptible to brute-force dictionary attacks by malicious adversaries who possess partial knowledge of sensitive candidate files.',
  'Existing cloud storage paradigms either prioritize encryption without deduplication (resulting in massive storage overhead and bandwidth costs) or rely on naive convergent encryption that fails against known-plaintext dictionary exploits. Access revocation in existing systems requires complete re-encryption of all stored blocks.',
  'Our proposed framework establishes a dual-tier security mechanism. It introduces a decentralized Private Key Generator (PKG) alongside an attribute verification proxy. Users generate an authorization token derived from cryptographic file hashes while sensitive payloads are encrypted via CP-ABE. Access revocation is seamless, and deduplication occurs securely in both block and file-level granularities without exposing raw plaintext to the storage server.',
  '["User Authentication & Key Generation Module", "File Cryptographic Fingerprinting & Proof of Ownership", "Attribute-Based Policy Encryption Engine", "Cloud Deduplication & Storage Manager", "Secure File Retrieval & Decryption Terminal", "Admin Cloud Analytics & Audit Logging"]',
  '["Ciphertext-Policy Attribute-Based Encryption (CP-ABE)", "Client-side and Server-side Proof of Ownership (PoW)", "Dynamic User Attribute Revocation without Re-encryption", "Secure Multi-User File Sharing with Granular Permissions", "Deduplication ratio analytics dashboard"]',
  'Operating System: Windows 10/11 or Ubuntu Linux; JDK Version: Java 17 LTS or 11; Framework: Spring Boot 3.x; IDE: Eclipse / IntelliJ IDEA / NetBeans; Database: MySQL 8.0; Tools: Maven, Postman',
  'Processor: Intel Core i3 / i5 2.4 GHz or higher; RAM: Minimum 8 GB (16 GB recommended); Hard Disk: 20 GB free disk space',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_JV01_Secure_Cloud_Storage.pdf',
  1, 1
),
(
  2, 'PY01', 
  'AI-Powered Automated Brain Tumor Detection and Segmentation Using Hybrid CNN-ResNet', 
  'ai-automated-brain-tumor-detection-segmentation-cnn-resnet', 
  3, 'Python / TensorFlow / OpenCV / Flask', 2024, 
  2799.00, 4499.00,
  'Automated MRI brain scan segmentation and multi-class tumor classification (Glioma, Meningioma, Pituitary) using deep residual convolutional networks.',
  'Early and accurate identification of brain tumors is vital for neurological treatment planning and patient survival rates. Manual diagnosis from Magnetic Resonance Imaging (MRI) is laborious, subjective, and prone to human error. This project delivers an advanced deep learning framework combining a customized ResNet-50 backbone with U-Net segmentation. The model automatically isolates tumor boundaries and classifies scans into normal, glioma, meningioma, and pituitary tumor categories with an empirical accuracy of 98.4%.',
  'Brain neoplasms represent one of the most severe neurological health emergencies worldwide. Clinical radiologists rely heavily on T1-weighted, T2-weighted, and FLAIR MRI modalities to assess lesion morphology. Deep convolutional neural networks offer automated assistance to reduce clinical diagnostic latencies.',
  'Existing diagnostic workflows require exhaustive slice-by-slice manual delineation by expert neuroradiologists. Inter-observer variability often leads to inconsistent tumor grading, delaying critical surgical interventions.',
  'Traditional computer-aided diagnosis relies on handcrafted texture features (GLCM, Wavelet transforms) coupled with Support Vector Machines (SVM). These methods perform poorly across heterogeneous MRI scans with varying lighting conditions, motion artifacts, or low signal-to-noise ratios.',
  'We propose an end-to-end web-enabled clinical diagnostic tool. The model performs automated skull stripping, bilateral histogram equalization, data augmentation, and feeds sanitized scans into an integrated U-Net/ResNet-50 architecture. The web application allows doctors to upload MRI DICOM or PNG files and instantaneously receive visual tumor heatmaps, segmented masks, and percentage confidence scores.',
  '["Medical Image Preprocessing & Skull Stripping", "Deep Residual Feature Extraction (ResNet-50)", "Lesion Segmentation Mask Generation (U-Net)", "Multi-Class Tumor Classification Engine", "Interactive Clinical Web Dashboard (Flask/React)", "PDF Diagnostic Report Generator"]',
  '["98.4% Classification Accuracy on BraTS Dataset", "Real-time Grad-CAM Heatmap Visualization", "Multi-modal MRI Support (T1, T2, FLAIR)", "Automated Tumor Area and Volume Estimation", "Exportable Doctor-Ready Medical Reports"]',
  'Python: 3.10 or 3.11; Deep Learning: TensorFlow 2.15, Keras, PyTorch; Computer Vision: OpenCV, scikit-image; Web Framework: Flask / FastAPI; Frontend: React.js; Environment: Anaconda / Jupyter',
  'Processor: Intel Core i5/i7 (Quad Core); RAM: 16 GB; GPU: NVIDIA GTX 1650 or higher (or Google Colab / CUDA support); Storage: 25 GB SSD',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_PY01_Brain_Tumor_Detection.pdf',
  1, 1
),
(
  3, 'DL01', 
  'Deep Fake Video and Audio Synthesis Detection Using Spatiotemporal Attention Networks', 
  'deep-fake-video-audio-synthesis-detection-attention', 
  4, 'Python / PyTorch / Facenet / Librosa', 2024, 
  2999.00, 4999.00,
  'Dual-stream deep neural network detecting hyper-realistic facial reenactments and synthetic voice cloning in multimedia streams.',
  'The widespread accessibility of Generative Adversarial Networks (GANs) and diffusion models has made it simple to synthesize convincing fake videos and cloned audios, creating unprecedented threats to security, defamation, and digital evidence integrity. This research project presents a multimodal spatiotemporal attention architecture. The visual stream extracts facial micro-expression temporal inconsistencies via 3D CNNs and MesoNet, while the acoustic stream inspects spectral artifacts with Mel-frequency cepstral coefficients (MFCCs).',
  'Deepfake technologies have transitioned from academic curiosities into malicious tools for political disinformation, financial extortion, and identity theft. Traditional detection methods targeting simple eye-blinking anomalies have become obsolete as generative architectures continue to improve.',
  'Existing single-frame image classifiers fail to recognize temporal incoherencies between video frames. Furthermore, unimodal video-only detectors are completely blind to audio-visual desynchronization and vocal cloning.',
  'Standard video watermarking and shallow machine learning detectors cannot keep pace with state-of-the-art latent diffusion generators and style-transfer algorithms. High compression artifacts on social media platforms also render previous detectors ineffective.',
  'Our proposed system processes suspected media files through two synchronized pipelines: an optical facial tracker that isolates landmark jitter, eye gaze coherence, and boundary blending artifacts, and an acoustic analyzer that screens for missing vocal tract resonances. An attention-fusion layer weighs both modalities to deliver a decisive authenticity percentage.',
  '["Video Frame Decomposition & Face Landmark Tracking", "Temporal Inconsistency Feature Extraction (3D-CNN)", "Audio Extraction & Mel-Spectrogram Generation", "Dual-Stream Cross-Attention Fusion Network", "Forgery Localization & Segment Breakdown", "Media Authenticity Verification Console"]',
  '["Dual-stream visual and vocal verification", "Robust against H.264 video compression", "Frame-by-frame anomaly heatmap", "Trained on FaceForensics++ and Celeb-DF v2 datasets", "Instant REST API verification endpoint"]',
  'Python: 3.9/3.10; PyTorch: 2.1; Audio Processing: Librosa, SoundFile; Computer Vision: Dlib, MTCNN, OpenCV; Backend: FastAPI / Node.js',
  'Processor: 8-Core Intel Core i7 / AMD Ryzen 7; RAM: 16 GB; GPU: NVIDIA RTX 3060 6GB or Google Colab; Storage: 30 GB SSD',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_DL01_Deepfake_Detection.pdf',
  1, 1
),
(
  4, 'IOT01', 
  'Smart IoT-Based Precision Agriculture Monitoring with LoRaWAN and Soil Telemetry', 
  'smart-iot-precision-agriculture-lorawan-soil-telemetry', 
  5, 'ESP32 / LoRa / MQTT / Node.js / React', 2024, 
  2299.00, 3699.00,
  'Long-range agricultural sensor network monitoring soil moisture, NPK nutrients, ambient temperature, and automated solar irrigation valves.',
  'Water scarcity and improper chemical fertilizer usage severely impede sustainable agricultural yields. This IEEE IoT project develops a solar-powered precision farming telemetry node built upon the ESP32 microcontroller and LoRa long-range wireless protocol. Multi-sensor probes measure soil NPK (Nitrogen, Phosphorus, Potassium), moisture, pH, and ambient humidity, broadcasting data over 5 km to an edge gateway that regulates irrigation solenoid valves dynamically based on soil evapotranspiration formulas.',
  'Conventional farming relies on heuristic manual watering and empirical fertilizer schedules, resulting in massive groundwater depletion, soil degradation, and high utility overheads.',
  'Farmers lack affordable, real-time localized insights into micro-climate conditions across large acreage. Cellular networks (4G/5G) are often unavailable or cost-prohibitive in remote rural farmlands.',
  'Existing standalone GSM irrigation units only provide basic on/off SMS triggers without intelligent multi-sensor soil telemetry or predictive weather-aware scheduling algorithms.',
  'We implement an energy-autonomous LoRa sensor grid. Sensor nodes operate in deep-sleep cycles powered by lithium batteries and micro-solar panels. The central gateway consolidates sensor packets, triggers automated irrigation relay pumps, and syncs data to an interactive web dashboard with WhatsApp/SMS alert triggers.',
  '["ESP32 Firmware & Low-Power LoRa Protocol Stack", "Soil NPK & Multi-Depth Moisture Sensor Driver", "Solar Power Battery Management Telemetry", "Edge Gateway & MQTT Broker Relay", "Automated Solenoid Valve Actuator Controller", "Farmer Web Portal & Real-Time Alert Engine"]',
  '["5+ Kilometer Long-Range LoRa Wireless Range", "Solar-powered autonomous field sensor nodes", "Dynamic water conservation algorithm saves up to 45% water", "Live telemetry charts & threshold notifications", "Mobile-first responsive farmer interface"]',
  'Firmware: Arduino IDE / PlatformIO (C++); Backend: Node.js, Express, Mosquitto MQTT Broker; Database: MySQL; Frontend: React.js & Chart.js',
  'Hardware Kit: ESP32 DevKit V1, SX1278 LoRa Modules (433MHz/868MHz), Soil NPK Sensor, DHT22, 12V Solenoid Valve, 5V Relay, 5W Solar Panel',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_IOT01_Smart_Agriculture.pdf',
  1, 1
),
(
  5, 'AND01', 
  'AI-Enabled Women Safety and SOS Emergency Response Mobile Application', 
  'ai-women-safety-sos-emergency-response-app', 
  6, 'Android / Kotlin / Jetpack Compose / Firebase', 2024, 
  1999.00, 3299.00,
  'Emergency alert application featuring automated scream detection, shake-to-SOS trigger, live GPS beaconing, and discreet audio recording.',
  'Personal safety in urban environments remains a paramount concern. This modern Android mobile application combines passive acoustic sensor processing with background geo-tracking to empower users in distress. The app can be triggered overtly via an SOS button or covertly by shaking the phone three times, pressing the volume rocker rapidly, or through an on-device lightweight machine learning model that detects distress screaming even when the phone is locked inside a purse.',
  'Victims in critical distress situations frequently cannot unlock their smartphone, open an application, and dial emergency numbers in time.',
  'Existing panic button applications require active screen interaction and do not continue transmitting real-time coordinates once the phone display is turned off.',
  'Conventional emergency apps often fail when the device loses cellular data connectivity, lacking SMS fallback protocols with offline triangulation.',
  'Our application operates a persistent foreground Android background service with battery optimization. Upon alert activation, it silently captures front/back camera snapshots, records 30 seconds of high-fidelity ambient audio, broadcasts live GPS tracking URLs to trusted emergency contacts, and falls back to encrypted SMS beacons if mobile data is disabled.',
  '["Background Sensor Service & Triple Shake Detector", "TensorFlow Lite On-Device Scream Recognition", "Real-Time Google Maps Live Beaconing", "Covert Audio & Camera Snapshot Capture", "Emergency Contact SMS & WhatsApp Dispatcher", "Safe Route Navigation & Danger Zone Heatmaps"]',
  '["Operates even when screen is locked", "Automated SMS with exact Google Maps coordinates", "Audio-visual evidence cloud backup", "Nearby police station & hospital quick-dial", "Fake incoming call disguise feature"]',
  'Android Studio Hedgehog / Iguana; Language: Kotlin; UI Toolkit: Jetpack Compose; Architecture: MVVM + Coroutines; Cloud: Firebase Firestore & Storage; Maps: Google Maps SDK',
  'Android Smartphone running Android 8.0 (API 26) or higher with GPS, Accelerometer, and Microphone support.',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_AND01_Women_Safety_App.pdf',
  1, 1
),
(
  6, 'ML01', 
  'Credit Card Fraud Detection with Extreme Imbalanced Learning and Graph Neural Networks', 
  'credit-card-fraud-detection-graph-neural-networks', 
  3, 'Python / PyG / XGBoost / Streamlit', 2024, 
  2199.00, 3599.00,
  'High-throughput banking transaction fraud prevention leveraging SMOTE-ENN, XGBoost, and Graph Convolutional Networks (GCN).',
  'Electronic financial transactions generate billions of dollars in unauthorized fraudulent transactions annually. Machine learning classifiers face an extreme class imbalance hurdle where legitimate transactions outnumber fraudulent events by over 1000 to 1. This IEEE paper models financial transactions as dynamic bipartite graphs linking cardholders, merchant terminals, and geolocation nodes.',
  'Card-not-present fraud schemes have evolved to use bot networks, credential stuffing, and distributed micro-transactions that slip past conventional rule engines.',
  'Standard decision tree models suffer from high false positive rates, freezing legitimate customer accounts and damaging customer trust.',
  'Existing solutions treat transactions as isolated independent records, ignoring the relational web between stolen identity credentials and syndicated merchant collusions.',
  'We implement a Graph Neural Network (GNN) combined with cost-sensitive XGBoost and Adaptive Synthetic Sampling (ADASYN). The system extracts topological neighborhood embeddings to flag collaborative fraud rings in under 80 milliseconds per transaction.',
  '["Transaction Data Ingestion & Imbalanced Preprocessing", "Graph Construction (Cardholder-Merchant Edges)", "Graph Convolutional Network (GCN) Embeddings", "Ensemble XGBoost Classification Engine", "Real-Time Fraud Score Calculation", "Interactive Financial Analyst Dashboard"]',
  '["Sub-100ms Inference Latency", "99.2% Area Under ROC Curve (AUC-ROC)", "Handles 99.8% class imbalance gracefully", "Detailed feature importance explainability (SHAP values)", "Automated merchant blacklisting rules"]',
  'Python: 3.10; Graph ML: PyTorch Geometric (PyG), NetworkX; Tabular: XGBoost, LightGBM, Scikit-Learn; Dashboard: Streamlit / React',
  'Processor: Intel Core i5 / AMD Ryzen 5; RAM: 16 GB; Storage: 10 GB SSD space',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_ML01_Fraud_Detection.pdf',
  0, 1
),
(
  7, 'NET01', 
  'Decentralized Electronic Health Records (EHR) Sharing via Blockchain and Smart Contracts', 
  'decentralized-ehr-sharing-blockchain-smart-contracts', 
  7, 'ASP.NET Core / C# / Ethereum / Solidity', 2024, 
  2599.00, 4199.00,
  'Tamper-proof medical record exchange system guaranteeing patient consent sovereignty via Ethereum smart contracts and IPFS storage.',
  'Fragmented healthcare record silos prevent timely patient care during medical emergencies and expose sensitive diagnostic histories to ransomware and data breaches. This IEEE project designs an interoperable healthcare repository utilizing the Ethereum blockchain and InterPlanetary File System (IPFS). Built using an ASP.NET Core enterprise backend, the platform enables patients to grant time-limited cryptographic access to doctors and hospitals.',
  'Centralized hospital database servers present single points of failure vulnerable to malicious exfiltration and unauthorized insurance profiling.',
  'Patients lack sovereignty over their diagnostic records, facing bureaucratic hurdles when transferring histories between disparate medical centers.',
  'Previous electronic medical record systems fail to provide non-repudiable audit logs of who accessed which record and when.',
  'Our framework stores high-resolution medical imagery and diagnostic summaries on decentralized IPFS nodes. Smart contracts on the Ethereum blockchain maintain cryptographic hashes and role-based access control policies. Every query is logged immutably, and patients can revoke doctor permissions at any moment from their mobile portal.',
  '["Patient & Physician Identity Management", "Decentralized IPFS Medical Record Upload", "Solidity Smart Contract Permission Engine", "ASP.NET Core Web API Gateway", "Audit Trail & Cryptographic Verification", "Emergency Break-Glass Medical Access Protocol"]',
  '["Zero central server vulnerability", "End-to-end patient consent management", "IPFS decentralized encrypted storage", "Instant audit verification via Ethereum testnet", "FHIR-compliant medical record standards"]',
  '.NET SDK: .NET 8.0; Language: C#; Blockchain: Solidity, Truffle, Ganache; Web3: Nethereum; Frontend: React / Razor Pages; Database: SQL Server / SQLite',
  'Processor: Intel Core i5 2.5 GHz; RAM: 8 GB; Storage: 20 GB available disk space',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_NET01_Blockchain_EHR.pdf',
  0, 1
),
(
  8, 'MAT01', 
  'Early Diabetic Retinopathy Grading and Exudate Detection Using Morphological Wavelets', 
  'early-diabetic-retinopathy-grading-morphological-wavelets', 
  8, 'MATLAB / Image Processing Toolbox / GUI', 2024, 
  1999.00, 3199.00,
  'Automated retinal fundus image analysis identifying microaneurysms, hemorrhages, and hard exudates for early blindness prevention.',
  'Diabetic Retinopathy (DR) is the primary cause of preventable blindness among working-age adults globally. Early asymptomatic stages require periodic fundus screening which is challenging in developing regions with few ophthalmologists. This IEEE MATLAB project introduces an automated segmentation pipeline utilizing green-channel extraction, contrast-limited adaptive histogram equalization (CLAHE), and 2D Gabor wavelet filters to segment blood vessels and categorize DR severity into 5 clinical stages.',
  'Manual ophthalmoscopic examination requires extensive clinical expertise and is impractical for mass rural screening programs.',
  'Existing heuristic filters struggle with uneven illumination, optical disc glare, and low contrast between microaneurysms and retinal capillaries.',
  'Non-standardized grading leads to missed clinical windows before irreversible retinal detachment occurs.',
  'We implement a modular MATLAB GUI application. The system eliminates the optic disc using morphological opening, isolates the vascular network via matched filtering, extracts GLCM texture properties, and classifies fundus images via a multiclass Support Vector Machine (SVM) with 96.1% sensitivity.',
  '["Fundus Image Import & Preprocessing Module", "Optic Disc Localization and Masking", "Retinal Blood Vessel Segmentation (Gabor Wavelets)", "Lesion & Hard Exudate Extraction Engine", "Multi-Feature Vector Construction (GLCM/Morphology)", "5-Grade Clinical Severity Classifier & MATLAB GUI"]',
  '["Automated Optic Disc Removal", "High sensitivity in Microaneurysm detection", "Interactive user-friendly MATLAB GUI", "Tested on MESSIDOR and DRIVE benchmark datasets", "Exportable diagnostic summary and annotated fundus maps"]',
  'MATLAB: R2021a / R2022b or later; Toolboxes: Image Processing Toolbox, Statistics and Machine Learning Toolbox, Computer Vision Toolbox',
  'Processor: Intel Core i3 / i5; RAM: 8 GB; Screen Resolution: 1366x768 or higher; Storage: 10 GB disk space',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_MAT01_Diabetic_Retinopathy.pdf',
  0, 1
),
(
  9, 'CLOUD01', 
  'Cloud-Based File Storage and Management System', 
  'cloud-based-file-storage-and-management-system-cloud01', 
  1, 'Java / Spring Boot / AWS S3 SDK / MySQL / React / JWT', 2024, 
  2299.00, 3699.00,
  'A scalable, secure cloud storage platform featuring chunked uploads, deduplication, version history, role-based sharing and real-time activity auditing, built on Spring Boot and AWS S3.',
  'Organizations and academic institutions generate vast volumes of unstructured data that must be stored, shared and governed efficiently. Conventional on-premises file servers are constrained by fixed capacity, geographic access limits and weak collaboration controls. This project presents a cloud-native file storage and management system that leverages object storage (AWS S3), a Spring Boot REST API and a responsive React web client. Files are encrypted in transit and at rest, split into fixed-size chunks for efficient re-uploads, and deduplicated using SHA-256 content fingerprints. A fine-grained role-based access control layer governs upload, download, sharing and deletion operations, while a complete audit trail records every user action. The system supports version history, expiring public share links and storage analytics, delivering a cost-effective and secure alternative to legacy file servers.',
  'Cloud storage has become the backbone of modern data management, enabling users to access files from any device and location. However, generic consumer cloud drives lack the administrative controls, auditability and integration capabilities required by enterprises and research institutions. This project bridges that gap by implementing a purpose-built file storage and management platform with a clean separation between the storage layer, application layer and presentation layer.',
  'Existing file-sharing solutions either rely on physical servers with limited scalability and no remote collaboration, or on public cloud drives that offer minimal administrative oversight. Key challenges include uncontrolled duplicate storage consuming quotas, absence of file version recovery, weak access control over sensitive documents, and no traceability when files are modified or shared. A unified, secure and auditable cloud storage system is needed to address these gaps.',
  'Current approaches use network-attached storage (NAS) or consumer file-sharing services. NAS devices require capital expenditure, maintenance and on-site access. Consumer cloud drives provide convenience but lack role-based permissions, detailed audit logs and deduplication. In both cases, recovering an earlier version of a file or identifying who accessed a document is difficult or impossible.',
  'The proposed system is a three-tier cloud application. The frontend is a React single-page application. The backend is a stateless Spring Boot REST API handling authentication (JWT), file metadata, access policies and audit events. Object storage is delegated to AWS S3 (with a local MinIO fallback for development). Uploads are streamed in 5 MB chunks; each chunk is hashed with SHA-256 so identical content is stored only once. Files are versioned, and users can generate time-limited signed URLs for external sharing. An admin console exposes storage utilization dashboards and complete access logs.',
  '["User Authentication & Role Management (JWT, RBAC)", "Secure Chunked File Upload & Resumable Transfer", "Content Deduplication Engine (SHA-256 fingerprinting)", "Object Storage Abstraction Layer (AWS S3 / MinIO)", "File Versioning & Recovery Manager", "Share Link Generator with Expiry & Permissions", "Audit Logging & Storage Analytics Dashboard"]',
  '["Resumable multipart uploads with SHA-256 deduplication", "End-to-end TLS encryption and server-side encryption at rest", "Fine-grained role-based access control (Admin, Faculty, Student, Guest)", "File version history with one-click restore", "Expiring, password-protected public share links", "Real-time storage analytics and complete audit trail", "Responsive React UI with drag-and-drop upload"]',
  'Operating System: Windows 10/11 or Ubuntu 20.04+; Backend: Java 17 LTS, Spring Boot 3.2, Spring Security, Spring Data JPA; Storage: AWS SDK v2 / MinIO; Database: MySQL 8.0; Frontend: React 18, Vite, Tailwind CSS; Tools: IntelliJ IDEA / VS Code, Postman, Docker',
  'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB minimum (16 GB recommended); Storage: 20 GB free disk space; Network: Broadband internet connection for AWS S3 integration',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_CLOUD01_Cloud_File_Storage.pdf',
  1, 1
),
(
  10, 'DS01', 
  'Student Performance Prediction and Analysis Using Machine Learning', 
  'student-performance-prediction-and-analysis-using-machine-learning-ds01', 
  2, 'Python / Pandas / Scikit-learn / XGBoost / SHAP / Streamlit / MySQL', 2024, 
  2199.00, 3499.00,
  'An analytical dashboard that predicts student academic outcomes from attendance, assessment and demographic features using ensemble machine learning, with interpretable insights and early-risk alerts.',
  'Early identification of students at risk of academic failure enables timely intervention and improved retention rates. This project presents a data science pipeline that collects, cleans and analyses historical student records to build a predictive model of final-semester performance. Several supervised learning algorithmsâ€”linear regression, random forest, gradient boosting and XGBoostâ€”are trained and compared using cross-validation and standard regression metrics (MAE, RMSE, RÂ²). Feature engineering captures attendance percentage, internal assessment scores, study-hours estimates and prior-semester GPA. SHAP values provide model interpretability, allowing educators to understand which factors most influence performance. The result is deployed as an interactive Streamlit dashboard that generates risk scores, visualises trends and recommends targeted interventions.',
  'Educational institutions accumulate large volumes of student data, yet this information is rarely converted into actionable insight. Traditional monitoring relies on manually scanning marksheets after results are published, leaving little time for remedial action. Data science and machine learning enable a proactive approach by predicting performance before final examinations.',
  'Academic advisors currently lack an automated, objective method to flag students likely to underperform. Manual review is time-consuming, subjective and often too late. There is a need for a reliable predictive model that processes multidimensional student data and explains its reasoning in terms educators can trust.',
  'Institutions rely on spreadsheets and manual threshold rules (for example, flagging attendance below 75%). Such rules ignore interactions between variables and produce high false-alert rates. Simple average-based predictions fail to capture nonlinear relationships between study habits, prior performance and final outcomes.',
  'We propose an end-to-end analytical application. Raw records are ingested with Pandas, subjected to missing-value imputation and outlier treatment, and normalised. Categorical attributes are encoded and numeric features scaled. Four regression models are trained with k-fold cross-validation and tuned via grid search; the best-performing ensemble is selected. SHAP explainability is layered on top, and the final model is served through a Streamlit web dashboard. Educators can filter by department and semester, view predicted scores, and export a ranked list of at-risk students.',
  '["Student Data Ingestion & Privacy Handling", "Data Cleaning, Imputation & Outlier Treatment", "Exploratory Data Analysis & Visualisation", "Feature Engineering & Selection", "Multi-Model Training, Tuning & Cross-Validation", "Model Interpretability with SHAP Values", "Streamlit Prediction Dashboard & Risk Alert Export"]',
  '["Comparative evaluation of four regression algorithms with cross-validation", "SHAP-based explainability for every individual prediction", "Interactive filters by department, semester and demographic segment", "Automated early-risk classification with configurable thresholds", "Exportable CSV/PDF reports for academic counselors", "Clean, modular pipeline with reusable preprocessing components", "Deployable as a local web app or cloud-hosted Streamlit service"]',
  'Operating System: Windows 10/11, Ubuntu 20.04+ or macOS; Language: Python 3.10+; Libraries: Pandas, NumPy, Scikit-Learn, XGBoost, Matplotlib, Seaborn, SHAP; Dashboard: Streamlit; Database: MySQL / SQLite / CSV; IDE: Jupyter Notebook, VS Code or PyCharm',
  'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB (16 GB recommended for larger datasets); Storage: 10 GB free space; Internet: Required only for initial package installation',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_DS01_Student_Performance_Prediction.pdf',
  1, 1
),
(
  11, 'NS301',
  'Performance Analysis of Network Traffic Using NS3 Simulator',
  'performance-analysis-of-network-traffic-using-ns3-simulator-ns301',
  15, 'NS3 / C++ / Python / Linux', 2024,
  2199.00, 3499.00,
  'A network simulation project that analyzes network traffic, packet delivery ratio, throughput, latency, and packet loss using the NS3 network simulator.',
  'Evaluating the behaviour of a computer network under realistic traffic loads is essential before any physical deployment, yet building a laboratory testbed is expensive, difficult to reproduce and hard to scale. This project presents a complete discrete-event simulation and analysis framework built on the NS3 network simulator. Parameterised network topologies are described in C++, traffic sources generate constant-bit-rate and bursty UDP/TCP flows, and NS3 trace sinks capture per-packet events during each run. A Python analysis pipeline then processes the trace files to compute the key quality-of-service metrics: packet delivery ratio, aggregate and per-flow throughput, average and percentile end-to-end latency, jitter, and packet loss. Multiple scenarios varying node density, link bandwidth, queue size and routing protocol are executed and compared, with matplotlib graphs and a consolidated report generated automatically. The framework is reproducible, modular and extendable, making it suitable for academic research and final-year engineering projects in computer networking.',
  'Network traffic analysis measures how data flows through a network and quantifies the quality of service delivered to applications. Metrics such as packet delivery ratio, throughput, latency and packet loss determine whether a protocol or topology is fit for purpose. The NS3 discrete-event simulator allows these characteristics to be studied safely and repeatedly in software. This project builds such a simulation environment and pairs it with an automated analytics pipeline, so that different network designs can be compared using measured evidence rather than assumption.',
  'Physical network testbeds require costly hardware, occupy significant space and cannot easily reproduce identical conditions across experiments. Proprietary or closed simulators limit visibility into protocol internals and offer little control over low-level parameters. Manual analysis of raw trace files is slow and error-prone, and small changes in topology or traffic often invalidate earlier results. There is a need for an open, scriptable and repeatable simulation framework that generates traffic, captures packet-level events and automatically derives standard performance metrics for comparison.',
  'Traditionally, network performance is assessed either on physical laboratory equipment or with basic packet tools such as ping and iperf. Physical setups are constrained by fixed device counts and are expensive to scale, while simple tools provide only coarse measurements and cannot model routing behaviour or congestion under controlled failure conditions. Existing simulator scripts are frequently hard-coded to a single scenario and produce raw logs without a structured analysis step.',
  'The proposed system is a two-stage pipeline. In the simulation stage, C++ scenario scripts built on the NS3 API define nodes, channels, MAC and IP layers, routing protocols and application traffic patterns; trace helpers emit detailed per-packet logs in NS3 trace and PCAP formats. In the analysis stage, Python scripts parse these traces and compute packet delivery ratio, throughput, end-to-end delay, jitter and packet loss, aggregating results across repeated runs with configurable seeds. A scenario runner varies parameters such as node count, data rate and queue size, and a reporting module produces comparative tables and graphs. Objectives include: (1) model realistic network topologies in NS3, (2) generate controlled traffic and capture packet-level traces, (3) compute and visualise core QoS metrics, and (4) compare protocol and topology configurations objectively.',
  '["Network Topology & Node Configuration Module", "Traffic Generator & Application Layer (CBR / UDP / TCP)", "Routing & MAC Protocol Configuration Module", "Trace Capture & PCAP Logging Subsystem", "Performance Metrics Computation Engine (PDR, Throughput, Delay, Loss)", "Python Statistical Analysis & Graph Plotting", "Scenario Runner, Comparison & Report Generation"]',
  '["Packet Delivery Ratio (PDR) measurement across scenarios", "Aggregate and per-flow throughput / goodput analysis", "End-to-end delay and jitter profiling", "Packet loss quantification with queue-drop tracking", "Multiple topologies including LAN, MANET and mesh", "C++ NS3 scenario scripts with Python trace analytics", "Parameterised, repeatable runs with configurable random seeds", "Automated comparative graphs and consolidated reports"]',
  'Operating System: Ubuntu 20.04 / 22.04 LTS Linux (WSL2 supported on Windows); Simulator: NS-3.35 or NS-3.36; Languages: C++ (scenario and protocol scripts), Python 3.8+ (analysis with pandas, NumPy, matplotlib); Tools: CMake / waf build system, Gnuplot, Wireshark, Visual Studio Code, Git',
  'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB minimum (16 GB recommended for large topologies); Storage: 20 GB free disk space; Network: local machine or WSL2 environment for running NS3 simulations',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  '/uploads/papers/IEEE_2024_NS301_Network_Traffic_Analysis.pdf',
  1, 1
);

-- 8a. Explicit domain assignments. A project belongs to exactly one domain;
-- these are stored assignments, never derived from a title or keyword.
UPDATE `projects` SET `domain_slug` = CASE `project_code`
  WHEN 'JV01' THEN 'cyber-security'
  WHEN 'PY01' THEN 'ai-machine-learning'
  WHEN 'DL01' THEN 'deep-learning'
  WHEN 'IOT01' THEN 'iot-projects'
  WHEN 'AND01' THEN 'android-projects'
  WHEN 'ML01' THEN 'ai-machine-learning'
  WHEN 'NET01' THEN 'cyber-security'
  WHEN 'MAT01' THEN 'matlab-power'
  WHEN 'VLSI01' THEN 'vlsi-embedded'
  WHEN 'NS01' THEN 'networking'
  WHEN 'PHP01' THEN 'web-development'
  WHEN 'EEE01' THEN 'matlab-power'
  WHEN 'CLOUD01' THEN 'cloud-computing'
  WHEN 'DS01' THEN 'data-science'
  WHEN 'NS301' THEN 'networking'
  ELSE `domain_slug`
END;

-- Fallback for any project added without an explicit code assignment:
-- one category -> one domain only.
UPDATE `projects` p
LEFT JOIN `categories` c ON p.category_id = c.id
SET p.`domain_slug` = CASE c.`slug`
  WHEN 'ai-machine-learning' THEN 'ai-machine-learning'
  WHEN 'deep-learning' THEN 'deep-learning'
  WHEN 'iot-projects' THEN 'iot-projects'
  WHEN 'android-projects' THEN 'android-projects'
  WHEN 'java-projects' THEN 'web-development'
  WHEN 'python-projects' THEN 'web-development'
  WHEN 'dotnet-projects' THEN 'web-development'
  WHEN 'php-projects' THEN 'web-development'
  WHEN 'matlab-projects' THEN 'matlab-power'
  WHEN 'eee-projects' THEN 'matlab-power'
  WHEN 'vlsi-projects' THEN 'vlsi-embedded'
  WHEN 'hardware-projects' THEN 'vlsi-embedded'
  WHEN 'ns2-projects' THEN 'networking'
  WHEN 'ns3-projects' THEN 'networking'
  WHEN 'blockchain-technology' THEN 'blockchain-technology'
  ELSE NULL
END
WHERE p.`domain_slug` IS NULL OR p.`domain_slug` = '';

-- Archived catalogue records. The purchased MINI01 row and its Mini Projects
-- category are kept for order/payment/invoice history, but hidden publicly.
-- The four Blockchain Technology projects are seeded idempotently by
-- backend/utils/seedBlockchainProjects.js during migration/startup.
UPDATE `categories` SET `is_active` = 0 WHERE `id` = 14 AND `slug` = 'mini-projects';
UPDATE `projects` SET `is_active` = 0, `domain_slug` = NULL WHERE `project_code` = 'MINI01';

-- End of schema and initial seed data
