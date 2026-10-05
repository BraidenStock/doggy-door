-- phpMyAdmin SQL Dump
-- version 5.1.1
-- https://www.phpmyadmin.net/
--
-- Host: student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com
-- Generation Time: Apr 24, 2026 at 08:17 AM
-- Server version: 8.0.42
-- PHP Version: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `BRAIDENSTOCK`
--

-- --------------------------------------------------------

--
-- Table structure for table `memes_table`
--

CREATE TABLE `memes_table` (
  `id` int NOT NULL,
  `meme_name` varchar(255) NOT NULL,
  `url` varchar(255) NOT NULL,
  `date_added` date NOT NULL,
  `rating` int DEFAULT '0',
  `is_favorite` tinyint(1) DEFAULT '0',
  `genre_id` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3;

--
-- Dumping data for table `memes_table`
--

INSERT INTO `memes_table` (`id`, `meme_name`, `url`, `date_added`, `rating`, `is_favorite`, `genre_id`) VALUES
(1, 'Drake Hotline Bling', 'https://example.com/drake', '2024-01-01', 8, 1, 1),
(2, 'Distracted Boyfriend', 'https://example.com/distracted', '2024-01-02', 9, 1, 2),
(3, 'This is Fine Dog', 'https://example.com/fine', '2024-01-03', 7, 0, 3),
(4, 'Squidward Window Stare', 'https://example.com/squidward', '2024-01-04', 6, 0, 7),
(5, 'Among Us Suspicion', 'https://example.com/amongus', '2024-01-05', 7, 1, 3),
(6, 'Michael Scott No', 'https://example.com/michael', '2024-01-06', 8, 1, 1),
(7, 'Sad SpongeBob', 'https://example.com/sad', '2024-01-07', 6, 0, 7),
(8, 'TikTok Dance Fail', 'https://example.com/tiktok', '2024-01-08', 5, 0, 8),
(9, 'Wholesome Doggo', 'https://example.com/doggo', '2024-01-09', 10, 1, 9),
(10, 'Dark Humor Skeleton', 'https://example.com/skeleton', '2024-01-10', 7, 0, 3),
(11, 'Old Vine Compilation', 'https://example.com/vine', '2024-01-11', 9, 1, 2),
(12, 'Pepe Mood', 'https://example.com/pepe', '2024-01-12', 8, 1, 1),
(13, 'Skibidi Rizzler', 'https://example.com/skibidi', '2024-02-01', 10, 1, 3),
(14, 'NPC Stare', 'https://example.com/npc', '2024-02-02', 6, 0, 1),
(15, 'Sigma Grindset', 'https://example.com/sigma', '2024-02-03', 9, 1, 2),
(16, 'Stonks Guy', 'https://example.com/stonks', '2024-02-04', 8, 1, 2),
(17, 'Expanding Brain', 'https://example.com/brain', '2024-02-05', 7, 0, 1),
(18, 'Woman Yelling Cat', 'https://example.com/cat', '2024-02-06', 9, 1, 7),
(19, 'Surprised Pikachu', 'https://example.com/pikachu', '2024-02-07', 8, 1, 8),
(20, 'This is the Way', 'https://example.com/mandalorian', '2024-02-08', 7, 0, 2);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `memes_table`
--
ALTER TABLE `memes_table`
  ADD PRIMARY KEY (`id`),
  ADD KEY `genre_id` (`genre_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `memes_table`
--
ALTER TABLE `memes_table`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `memes_table`
--
ALTER TABLE `memes_table`
  ADD CONSTRAINT `memes_table_ibfk_1` FOREIGN KEY (`genre_id`) REFERENCES `genres` (`genre_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
