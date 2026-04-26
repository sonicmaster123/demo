-- 创建数据库
CREATE DATABASE IF NOT EXISTS meal_planner DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE meal_planner;

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 添加 role 字段（如果表已存在）
ALTER TABLE users ADD COLUMN IF NOT EXISTS role ENUM('user', 'admin') DEFAULT 'user';

-- 创建菜品表
CREATE TABLE IF NOT EXISTS dishes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    calories INT NOT NULL,
    category VARCHAR(50) NOT NULL,
    icon VARCHAR(10) NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner') NOT NULL,
    image_url VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 为已存在的 dishes 表添加 image_url 字段
ALTER TABLE dishes ADD COLUMN IF NOT EXISTS image_url VARCHAR(255) NULL;

-- 创建膳食计划表
CREATE TABLE IF NOT EXISTS meal_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    meal_type ENUM('breakfast', 'lunch', 'dinner') NOT NULL,
    dish_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE,
    UNIQUE KEY unique_meal_plan (user_id, date, meal_type, dish_id)
);

-- 插入初始菜品数据
-- 早餐菜品
INSERT INTO dishes (name, price, calories, category, icon, meal_type) VALUES
('皮蛋瘦肉粥', 12.00, 180, '粥类', '🥣', 'breakfast'),
('鲜肉小笼包', 18.00, 220, '面食', '🥟', 'breakfast'),
('鸡蛋煎饼', 8.00, 250, '煎饼', '🥞', 'breakfast'),
('豆浆油条套餐', 10.00, 320, '传统', '🥛', 'breakfast'),
('三明治', 15.00, 350, '西式', '🥪', 'breakfast'),
('牛奶燕麦', 12.00, 280, '营养', '🥣', 'breakfast');

-- 午餐菜品
INSERT INTO dishes (name, price, calories, category, icon, meal_type) VALUES
('宫保鸡丁', 28.00, 450, '川菜', '🍗', 'lunch'),
('红烧排骨', 35.00, 520, '家常菜', '🍖', 'lunch'),
('清炒时蔬', 18.00, 120, '素菜', '🥬', 'lunch'),
('番茄炒蛋', 16.00, 180, '家常菜', '🍳', 'lunch'),
('麻婆豆腐', 22.00, 320, '川菜', '🌶️', 'lunch'),
('糖醋里脊', 30.00, 480, '家常菜', '🍯', 'lunch');

-- 晚餐菜品
INSERT INTO dishes (name, price, calories, category, icon, meal_type) VALUES
('清蒸鲈鱼', 42.00, 280, '海鲜', '🐟', 'dinner'),
('蒜蓉西兰花', 16.00, 100, '素菜', '🥦', 'dinner'),
('可乐鸡翅', 28.00, 380, '家常菜', '🍗', 'dinner'),
('蛋炒饭', 18.00, 420, '主食', '🍚', 'dinner'),
('香菇炖鸡', 35.00, 320, '家常菜', '🍄', 'dinner'),
('凉拌黄瓜', 12.00, 50, '凉菜', '🥒', 'dinner');