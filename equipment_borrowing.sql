-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Dec 29, 2026 at 07:03 AM
-- Server version: 8.4.7
-- PHP Version: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `equipment_borrowing`
--

-- --------------------------------------------------------

--
-- Table structure for table `borrowings`
--

DROP TABLE IF EXISTS `borrowings`;
CREATE TABLE IF NOT EXISTS `borrowings` (
  `borrowing_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `equipment_id` int NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `borrow_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` datetime NOT NULL,
  `return_date` datetime DEFAULT NULL,
  `status` enum('Borrowed','Returned','Overdue') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Borrowed',
  `purpose` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`borrowing_id`),
  KEY `idx_borrowings_user` (`user_id`),
  KEY `idx_borrowings_equipment` (`equipment_id`),
  KEY `idx_borrowings_status_due` (`status`,`due_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `equipment`
--

DROP TABLE IF EXISTS `equipment`;
CREATE TABLE IF NOT EXISTS `equipment` (
  `equipment_id` int NOT NULL AUTO_INCREMENT,
  `equipment_name` varchar(120) COLLATE utf8mb4_general_ci NOT NULL,
  `category` varchar(80) COLLATE utf8mb4_general_ci NOT NULL,
  `description` text COLLATE utf8mb4_general_ci,
  `quantity` int NOT NULL DEFAULT '1',
  `available_quantity` int NOT NULL DEFAULT '1',
  `condition_status` enum('Good','Fair','Needs Repair','Unavailable') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Good',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`equipment_id`),
  KEY `idx_equipment_category` (`category`),
  KEY `idx_equipment_condition` (`condition_status`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `equipment`
--

INSERT INTO `equipment` (`equipment_id`, `equipment_name`, `category`, `description`, `quantity`, `available_quantity`, `condition_status`, `created_at`) VALUES
(1, 'Epson EB-X06 Projector', 'Projectors & AV', '3600 lumens projector with HDMI & VGA cables.', 3, 3, 'Good', '2026-12-29 07:03:18'),
(2, 'Dell Latitude 5420 Laptop', 'Laptops & Computing', 'Core i5, 16GB RAM, 512GB SSD with charger.', 2, 2, 'Good', '2026-12-29 07:03:18'),
(3, 'Canon EOS M50 Camera Kit', 'Cameras & Media', 'Mirrorless camera with 15-45mm lens.', 1, 1, 'Fair', '2026-12-29 07:03:18'),
(4, 'Cisco 2960 Lab Switch', 'Networking & Lab', '24-port managed switch; ports 1-4 intermittent.', 2, 2, 'Needs Repair', '2026-12-29 07:03:18'),
(5, 'HDMI to USB-C Adapter Hub', 'Accessories & Cables', 'Multi-port adapter with 4K HDMI.', 5, 5, 'Good', '2026-12-29 07:03:18'),
(6, 'Behringer Portable PA Speaker', 'Projectors & AV', 'Reserved for campus assembly.', 1, 1, 'Unavailable', '2026-12-29 07:03:18');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `school_id` varchar(40) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_general_ci NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_general_ci NOT NULL,
  `year_level` varchar(40) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '3rd Year',
  `course` varchar(80) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'BSIT',
  `password_hash` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `role` enum('student','faculty') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'student',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_school_id` (`school_id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `borrowings`
--
ALTER TABLE `borrowings`
  ADD CONSTRAINT `fk_borrowings_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipment` (`equipment_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_borrowings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
