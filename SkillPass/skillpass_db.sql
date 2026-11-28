-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 28, 2026 at 11:36 AM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `skillpass_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `academic_programs`
--

CREATE TABLE `academic_programs` (
  `id` varchar(36) NOT NULL,
  `code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `question_bank_category` int(11) NOT NULL,
  `difficulty` enum('easy','medium','hard') DEFAULT NULL,
  `question_count` smallint(6) NOT NULL DEFAULT 10,
  `time_limit_minutes` smallint(6) NOT NULL DEFAULT 30,
  `passing_score` decimal(5,2) NOT NULL DEFAULT 60.00,
  `is_active` tinyint(4) NOT NULL DEFAULT 1,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `academic_programs`
--

INSERT INTO `academic_programs` (`id`, `code`, `name`, `description`, `question_bank_category`, `difficulty`, `question_count`, `time_limit_minutes`, `passing_score`, `is_active`, `created_at`, `updated_at`) VALUES
('088c07e8-da56-4828-be65-a19fef95166f', 'CS-101', 'Computer Science Placement', 'Introductory computing competency assessment.', 18, 'medium', 10, 20, 70.00, 1, '2026-11-28 18:25:48.801', '2026-11-28 18:25:48.801'),
('9bc664c5-a0b2-46f3-ae56-fa6bc173717f', 'MATH-101', 'Mathematics Placement', 'Foundational mathematics competency assessment.', 19, 'medium', 10, 25, 70.00, 1, '2026-11-28 18:25:48.804', '2026-11-28 18:25:48.804'),
('cd1b24ab-248f-4887-8f44-91f8dd5eb4ab', 'GEN-101', 'General Knowledge Placement', 'Broad general knowledge placement exam.', 9, 'easy', 10, 20, 60.00, 1, '2026-11-28 18:25:48.795', '2026-11-28 18:25:48.795'),
('f654f5e1-c0e6-4ce7-99a0-fdd3cbc96b65', 'SCI-101', 'Science and Nature Placement', 'Foundational science and nature competency.', 17, 'medium', 10, 20, 60.00, 1, '2026-11-28 18:25:48.799', '2026-11-28 18:25:48.799');

-- --------------------------------------------------------

--
-- Table structure for table `exam_results`
--

CREATE TABLE `exam_results` (
  `id` varchar(36) NOT NULL,
  `exam_session_id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `total_questions` smallint(6) NOT NULL,
  `answered_questions` smallint(6) NOT NULL,
  `correct_answers` smallint(6) NOT NULL,
  `score_percentage` decimal(5,2) NOT NULL,
  `passing_score` decimal(5,2) NOT NULL,
  `qualification_status` enum('qualified','notQualified','practiceOnly') NOT NULL,
  `evaluator_id` varchar(36) DEFAULT NULL,
  `evaluator_remarks` text DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `exam_sessions`
--

CREATE TABLE `exam_sessions` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `academic_program_id` varchar(36) NOT NULL,
  `mode` enum('practice','official') NOT NULL,
  `status` enum('inProgress','completed') NOT NULL DEFAULT 'inProgress',
  `total_questions` smallint(6) NOT NULL,
  `started_at` datetime(3) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `completed_at` datetime(3) DEFAULT NULL,
  `open_official_key` varchar(80) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `question_logs`
--

CREATE TABLE `question_logs` (
  `id` varchar(36) NOT NULL,
  `exam_session_id` varchar(36) NOT NULL,
  `question_index` smallint(6) NOT NULL,
  `question_text` text NOT NULL,
  `category` varchar(150) DEFAULT NULL,
  `difficulty` varchar(10) DEFAULT NULL,
  `correct_answer` text NOT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`options`)),
  `selected_answer` text DEFAULT NULL,
  `is_correct` tinyint(4) DEFAULT NULL,
  `answered_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `role` enum('Applicant','Evaluator','Admin') NOT NULL DEFAULT 'Applicant',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `email`, `password_hash`, `first_name`, `last_name`, `role`, `created_at`, `updated_at`) VALUES
('23fe1433-d182-4636-8f0b-5bf443486f76', 'student@test.com', '$2a$10$F4rfnVNn6n80erHiK6WxpewzqvXjAxbvXgLPvk7m4wbbWzZvaQHMW', 'Juan', 'Dela Cruz', 'Applicant', '2026-11-28 18:33:14.744', '2026-11-28 18:33:14.744'),
('641edf16-e3d9-4b19-9ba3-cf4ecf71da5c', 'admin@skillpass.local', '$2a$10$1bBK2jiw2V1nSnh1zS.Ar.k7UK3ATpGP.yR0aqfGUiIylEdSL4t2.', 'System', 'Administrator', 'Admin', '2026-11-28 18:25:48.781', '2026-11-28 18:25:48.781');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `academic_programs`
--
ALTER TABLE `academic_programs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `IDX_58b2947ae0bcccee61b20b31b0` (`code`),
  ADD UNIQUE KEY `IDX_4a92a6f0d9dc4267af3b711105` (`name`);

--
-- Indexes for table `exam_results`
--
ALTER TABLE `exam_results`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `REL_798f0c3effb3e327265f6b9187` (`exam_session_id`),
  ADD KEY `FK_295d66c4982926c06f4e35fb634` (`user_id`),
  ADD KEY `FK_98ddbadd68d698c69eea8531d85` (`evaluator_id`);

--
-- Indexes for table `exam_sessions`
--
ALTER TABLE `exam_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `IDX_24886b2dd61fd70c342b55dd61` (`open_official_key`),
  ADD KEY `FK_22e93aaa289f8acd821f5cd070f` (`user_id`),
  ADD KEY `FK_98c5ba68b27899efc8bcfae506c` (`academic_program_id`);

--
-- Indexes for table `question_logs`
--
ALTER TABLE `question_logs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_question_logs_session_index` (`exam_session_id`,`question_index`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `IDX_97672ac88f789774dd47f7c8be` (`email`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `exam_results`
--
ALTER TABLE `exam_results`
  ADD CONSTRAINT `FK_295d66c4982926c06f4e35fb634` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON UPDATE NO ACTION,
  ADD CONSTRAINT `FK_798f0c3effb3e327265f6b91877` FOREIGN KEY (`exam_session_id`) REFERENCES `exam_sessions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  ADD CONSTRAINT `FK_98ddbadd68d698c69eea8531d85` FOREIGN KEY (`evaluator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE NO ACTION;

--
-- Constraints for table `exam_sessions`
--
ALTER TABLE `exam_sessions`
  ADD CONSTRAINT `FK_22e93aaa289f8acd821f5cd070f` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON UPDATE NO ACTION,
  ADD CONSTRAINT `FK_98c5ba68b27899efc8bcfae506c` FOREIGN KEY (`academic_program_id`) REFERENCES `academic_programs` (`id`) ON UPDATE NO ACTION;

--
-- Constraints for table `question_logs`
--
ALTER TABLE `question_logs`
  ADD CONSTRAINT `FK_2c591cefde95981da7206ee58b9` FOREIGN KEY (`exam_session_id`) REFERENCES `exam_sessions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
