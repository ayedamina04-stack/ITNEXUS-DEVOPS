-- Schéma MySQL de ITNEXUS TN (optionnel).
-- Par défaut, Sequelize crée ces tables automatiquement (DB_SYNC=true dans .env).
-- Utilisez ce fichier si vous préférez créer la base à la main (et mettez DB_SYNC=false).

CREATE DATABASE IF NOT EXISTS itnexus_tn CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE itnexus_tn;

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  age INT NULL,
  phone VARCHAR(20) NULL,
  address VARCHAR(200) NULL,
  role ENUM('user','admin','author') NOT NULL DEFAULT 'user',
  bio VARCHAR(500) NOT NULL DEFAULT '',
  isActive TINYINT(1) NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
) ENGINE=InnoDB;

CREATE TABLE articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  titre VARCHAR(200) NOT NULL,
  contenu LONGTEXT NOT NULL,
  resume VARCHAR(500) NOT NULL DEFAULT '',
  urlImage VARCHAR(500) NOT NULL DEFAULT '',
  urlSource VARCHAR(500) NOT NULL DEFAULT '',
  auteurId INT UNSIGNED NOT NULL,
  categorie ENUM('Intelligence artificielle','Programmation','Cybersécurité','Développement web','Data Science','Réseaux','Innovation','Autre') NOT NULL DEFAULT 'Autre',
  statut ENUM('brouillon','publie') NOT NULL DEFAULT 'brouillon',
  datepub DATETIME NULL,
  vues INT UNSIGNED NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL,
  INDEX idx_articles_statut_datepub (statut, datepub),
  INDEX idx_articles_categorie_statut (categorie, statut),
  INDEX idx_articles_auteur (auteurId, createdAt),
  FULLTEXT INDEX ft_articles (titre, contenu, resume),
  FOREIGN KEY (auteurId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE article_likes (
  articleId INT UNSIGNED NOT NULL,
  userId INT UNSIGNED NOT NULL,
  PRIMARY KEY (articleId, userId),
  FOREIGN KEY (articleId) REFERENCES articles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE article_favoris (
  articleId INT UNSIGNED NOT NULL,
  userId INT UNSIGNED NOT NULL,
  PRIMARY KEY (articleId, userId),
  FOREIGN KEY (articleId) REFERENCES articles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE article_commentaires (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  contenu VARCHAR(1000) NOT NULL,
  articleId INT UNSIGNED NOT NULL,
  auteurId INT UNSIGNED NOT NULL,
  createdAt DATETIME NOT NULL,
  FOREIGN KEY (articleId) REFERENCES articles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (auteurId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evenements (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  imageUrl VARCHAR(500) NOT NULL DEFAULT '',
  location VARCHAR(200) NOT NULL,
  city VARCHAR(100) NOT NULL DEFAULT '',
  category ENUM('Conférence','Workshop','Hackathon','Formation','Networking','Compétition','Autre') NOT NULL DEFAULT 'Autre',
  type ENUM('Présentiel','En ligne','Hybride') NOT NULL DEFAULT 'Présentiel',
  startDate DATETIME NOT NULL,
  endDate DATETIME NOT NULL,
  registrationDeadline DATETIME NOT NULL,
  capacity INT UNSIGNED NOT NULL,
  authorId INT UNSIGNED NOT NULL,
  status ENUM('brouillon','publie') NOT NULL DEFAULT 'brouillon',
  views INT UNSIGNED NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL,
  INDEX idx_evenements_status_start (status, startDate),
  INDEX idx_evenements_city_category (city, category),
  INDEX idx_evenements_author (authorId, createdAt),
  FULLTEXT INDEX ft_evenements (title, description),
  FOREIGN KEY (authorId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evenement_likes (
  evenementId INT UNSIGNED NOT NULL,
  userId INT UNSIGNED NOT NULL,
  PRIMARY KEY (evenementId, userId),
  FOREIGN KEY (evenementId) REFERENCES evenements(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evenement_favoris (
  evenementId INT UNSIGNED NOT NULL,
  userId INT UNSIGNED NOT NULL,
  PRIMARY KEY (evenementId, userId),
  FOREIGN KEY (evenementId) REFERENCES evenements(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE evenement_commentaires (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  contenu VARCHAR(1000) NOT NULL,
  evenementId INT UNSIGNED NOT NULL,
  auteurId INT UNSIGNED NOT NULL,
  createdAt DATETIME NOT NULL,
  FOREIGN KEY (evenementId) REFERENCES evenements(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (auteurId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE inscriptions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  evenementId INT UNSIGNED NOT NULL,
  utilisateurId INT UNSIGNED NOT NULL,
  createdAt DATETIME NOT NULL,
  UNIQUE KEY uq_inscription (evenementId, utilisateurId),
  FOREIGN KEY (evenementId) REFERENCES evenements(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (utilisateurId) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;
