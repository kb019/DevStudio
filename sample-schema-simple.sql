-- ========================================
-- Simple Blog Database Schema
-- A minimal schema for quick testing
-- ========================================

-- Authors table
CREATE TABLE authors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  bio TEXT,
  avatar_url VARCHAR(500),
  website VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- Posts table
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  author_id INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  content TEXT NOT NULL,
  excerpt TEXT,
  featured_image VARCHAR(500),
  status VARCHAR(20) DEFAULT 'draft',
  published_at TIMESTAMP,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
);

-- Comments table
CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  post_id INTEGER NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- Tags table
CREATE TABLE tags (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  slug VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Post Tags (Many-to-Many relationship)
CREATE TABLE post_tags (
  post_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (post_id, tag_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_published ON posts(published_at);
CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_comments_approved ON comments(is_approved);

-- ========================================
-- EXAMPLE QUERIES
-- ========================================

-- SELECT: Get all published posts with author info
-- SELECT p.title, p.excerpt, p.published_at, a.name as author_name
-- FROM posts p
-- JOIN authors a ON p.author_id = a.id
-- WHERE p.status = 'published'
-- ORDER BY p.published_at DESC;

-- JOIN: Posts with their tags
-- SELECT p.title, t.name as tag_name
-- FROM posts p
-- JOIN post_tags pt ON p.id = pt.post_id
-- JOIN tags t ON pt.tag_id = t.id
-- WHERE p.status = 'published';

-- COUNT: Posts per author
-- SELECT a.name, COUNT(p.id) as post_count
-- FROM authors a
-- LEFT JOIN posts p ON a.id = p.author_id
-- GROUP BY a.id, a.name
-- ORDER BY post_count DESC;

-- INSERT: Add new post
-- INSERT INTO posts (author_id, title, slug, content, status)
-- VALUES (1, 'My First Post', 'my-first-post', 'This is the content...', 'published');

-- UPDATE: Publish a draft post
-- UPDATE posts
-- SET status = 'published', published_at = CURRENT_TIMESTAMP
-- WHERE id = 1;

-- DELETE: Remove old drafts
-- DELETE FROM posts
-- WHERE status = 'draft' 
--   AND created_at < CURRENT_DATE - INTERVAL '30 days';

-- ========================================
-- AI QUERY PROMPTS TO TRY:
-- ========================================
-- 1. "Show me the most popular posts by view count"
-- 2. "Get all authors with their total post count and latest post"
-- 3. "Find posts that have more than 5 comments"
-- 4. "List all tags and how many posts use each tag"
-- 5. "Get published posts from the last 7 days with their comment count"
