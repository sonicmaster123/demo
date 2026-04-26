const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'zhangxiang123',
    database: process.env.DB_NAME || 'meal_planner'
});

db.connect((err) => {
    if (err) {
        console.error('数据库连接失败:', err);
        return;
    }
    console.log('数据库连接成功');
    
    const checkRoleColumnSql = `
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'users' 
        AND COLUMN_NAME = 'role'
    `;
    
    db.query(checkRoleColumnSql, (err, results) => {
        if (err) {
            console.error('检查 role 字段失败:', err);
            return;
        }
        
        if (results.length === 0) {
            console.log('正在添加 role 字段到 users 表...');
            const addRoleColumnSql = `
                ALTER TABLE users 
                ADD COLUMN role ENUM('user', 'admin') NOT NULL DEFAULT 'user'
            `;
            db.query(addRoleColumnSql, (err) => {
                if (err) {
                    console.error('添加 role 字段失败:', err);
                    return;
                }
                console.log('role 字段添加成功');
                initAdminAccount();
            });
        } else {
            console.log('role 字段已存在');
            initAdminAccount();
        }
    });
});

function initAdminAccount() {
    const checkAdminSql = 'SELECT * FROM users WHERE username = ?';
    db.query(checkAdminSql, ['admin'], (err, results) => {
        if (err) {
            console.error('检查管理员账号失败:', err);
            return;
        }
        
        if (results.length === 0) {
            bcrypt.hash('admin123', 10, (err, hashedPassword) => {
                if (err) {
                    console.error('密码加密失败:', err);
                    return;
                }
                
                const insertAdminSql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
                db.query(insertAdminSql, ['admin', hashedPassword, 'admin'], (err, result) => {
                    if (err) {
                        console.error('创建管理员账号失败:', err);
                        return;
                    }
                    console.log('管理员账号创建成功: admin/admin123');
                });
            });
        } else {
            const existingAdmin = results[0];
            if (existingAdmin.role !== 'admin') {
                const updateAdminRoleSql = 'UPDATE users SET role = ? WHERE username = ?';
                db.query(updateAdminRoleSql, ['admin', 'admin'], (err) => {
                    if (err) {
                        console.error('更新管理员角色失败:', err);
                        return;
                    }
                    console.log('管理员账号角色已更新为 admin');
                });
            } else {
                console.log('管理员账号已存在且角色正确');
            }
        }
    });
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: '未提供认证令牌' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            if (err.name === 'TokenExpiredError') {
                return res.status(401).json({ error: '令牌已过期', code: 'TOKEN_EXPIRED' });
            }
            return res.status(403).json({ error: '无效的令牌' });
        }
        req.user = user;
        next();
    });
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
    }
    next();
};

const generateTokens = (user) => {
    const accessToken = jwt.sign(
        { id: user.id, username: user.username, role: user.role || 'user' },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
        { id: user.id, username: user.username, role: user.role || 'user' },
        JWT_SECRET,
        { expiresIn: JWT_REFRESH_EXPIRES_IN }
    );

    return { accessToken, refreshToken };
};

app.post('/api/register', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    const checkUserSql = 'SELECT * FROM users WHERE username = ?';
    db.query(checkUserSql, [username], (err, results) => {
        if (err) {
            console.error('查询用户失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        if (results.length > 0) {
            return res.status(409).json({ error: '用户名已存在' });
        }

        bcrypt.hash(password, 10, (err, hashedPassword) => {
            if (err) {
                console.error('密码加密失败:', err);
                return res.status(500).json({ error: '服务器错误' });
            }

            const insertUserSql = 'INSERT INTO users (username, password) VALUES (?, ?)';
            db.query(insertUserSql, [username, hashedPassword], (err, result) => {
                if (err) {
                    console.error('创建用户失败:', err);
                    return res.status(500).json({ error: '服务器错误' });
                }

                res.status(201).json({
                    message: '注册成功',
                    user: {
                        id: result.insertId,
                        username: username
                    }
                });
            });
        });
    });
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    if (username === 'admin' && password === 'admin123') {
        const adminUser = {
            id: 999,
            username: 'admin',
            role: 'admin'
        };
        
        const tokens = generateTokens(adminUser);
        
        return res.json({
            message: '登录成功',
            user: adminUser,
            tokens: {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken
            }
        });
    }

    const sql = 'SELECT * FROM users WHERE username = ?';
    db.query(sql, [username], (err, results) => {
        if (err) {
            console.error('查询用户失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        if (results.length === 0) {
            return res.status(401).json({ error: '用户名或密码错误' });
        }

        const user = results[0];

        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err) {
                console.error('密码验证失败:', err);
                return res.status(500).json({ error: '服务器错误' });
            }

            if (!isMatch) {
                return res.status(401).json({ error: '用户名或密码错误' });
            }

            const tokens = generateTokens(user);

            res.json({
                message: '登录成功',
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                },
                tokens: {
                    accessToken: tokens.accessToken,
                    refreshToken: tokens.refreshToken
                }
            });
        });
    });
});

app.post('/api/refresh-token', (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(400).json({ error: '未提供刷新令牌' });
    }

    jwt.verify(refreshToken, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: '无效的刷新令牌' });
        }

        const tokens = generateTokens(user);

        res.json({
            message: '令牌刷新成功',
            tokens: {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken
            }
        });
    });
});

app.get('/api/dishes', authenticateToken, (req, res) => {
    const sql = 'SELECT * FROM dishes';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('查询菜品失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        res.json(results);
    });
});

app.post('/api/dishes', authenticateToken, requireAdmin, (req, res) => {
    const { name, price, calories, category, icon, mealType } = req.body;

    if (!name || !price || !calories || !category || !icon || !mealType) {
        return res.status(400).json({ error: '所有字段都是必填的' });
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner'];
    if (!validMealTypes.includes(mealType)) {
        return res.status(400).json({ error: '无效的餐食类型' });
    }

    const sql = 'INSERT INTO dishes (name, price, calories, category, icon, meal_type) VALUES (?, ?, ?, ?, ?, ?)';
    db.query(sql, [name, parseFloat(price), parseInt(calories), category, icon, mealType], (err, result) => {
        if (err) {
            console.error('添加菜品失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        res.status(201).json({
            message: '菜品添加成功',
            dish: {
                id: result.insertId,
                name,
                price: parseFloat(price),
                calories: parseInt(calories),
                category,
                icon,
                meal_type: mealType
            }
        });
    });
});

app.get('/api/dishes/:mealType', authenticateToken, (req, res) => {
    const { mealType } = req.params;
    const validMealTypes = ['breakfast', 'lunch', 'dinner'];

    if (!validMealTypes.includes(mealType)) {
        return res.status(400).json({ error: '无效的餐食类型' });
    }

    const sql = 'SELECT * FROM dishes WHERE meal_type = ?';
    db.query(sql, [mealType], (err, results) => {
        if (err) {
            console.error('查询菜品失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        res.json(results);
    });
});

app.post('/api/meal-plans', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { date, mealPlans } = req.body;

    if (!date || !mealPlans) {
        return res.status(400).json({ error: '日期和膳食计划不能为空' });
    }

    const deleteSql = 'DELETE FROM meal_plans WHERE user_id = ? AND date = ?';
    db.query(deleteSql, [userId, date], (err, result) => {
        if (err) {
            console.error('删除旧计划失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        if (mealPlans.length === 0) {
            return res.json({
                message: '膳食计划已保存',
                date: date,
                mealPlans: []
            });
        }

        const values = mealPlans.map(plan => [
            userId,
            date,
            plan.mealType,
            plan.dishId,
            plan.quantity
        ]);

        const insertSql = 'INSERT INTO meal_plans (user_id, date, meal_type, dish_id, quantity) VALUES ?';
        db.query(insertSql, [values], (err, result) => {
            if (err) {
                console.error('插入计划失败:', err);
                return res.status(500).json({ error: '服务器错误' });
            }

            res.json({
                message: '膳食计划已保存',
                date: date,
                mealPlans: mealPlans
            });
        });
    });
});

app.get('/api/meal-plans', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { date } = req.query;

    let sql = `
        SELECT 
            mp.id,
            mp.user_id,
            mp.date,
            mp.meal_type,
            mp.dish_id,
            mp.quantity,
            d.name,
            d.price,
            d.calories,
            d.icon,
            d.category
        FROM meal_plans mp
        JOIN dishes d ON mp.dish_id = d.id
        WHERE mp.user_id = ?
    `;

    const params = [userId];

    if (date) {
        sql += ' AND mp.date = ?';
        params.push(date);
    }

    sql += ' ORDER BY mp.date DESC, FIELD(mp.meal_type, "breakfast", "lunch", "dinner")';

    db.query(sql, params, (err, results) => {
        if (err) {
            console.error('查询计划失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        const groupedPlans = {};
        
        results.forEach(plan => {
            const planDate = plan.date;
            if (!groupedPlans[planDate]) {
                groupedPlans[planDate] = {
                    breakfast: [],
                    lunch: [],
                    dinner: []
                };
            }
            
            const formattedPlan = {
                id: plan.id,
                dishId: plan.dish_id,
                name: plan.name,
                price: plan.price,
                calories: plan.calories,
                icon: plan.icon,
                category: plan.category,
                mealType: plan.meal_type,
                quantity: plan.quantity
            };
            
            groupedPlans[planDate][plan.meal_type].push(formattedPlan);
        });

        res.json(groupedPlans);
    });
});

app.get('/api/meal-plans/history', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { limit = 30 } = req.query;

    const sql = `
        SELECT 
            mp.id,
            mp.user_id,
            mp.date,
            mp.meal_type,
            mp.dish_id,
            mp.quantity,
            d.name,
            d.price,
            d.calories,
            d.icon,
            d.category
        FROM meal_plans mp
        JOIN dishes d ON mp.dish_id = d.id
        WHERE mp.user_id = ?
        ORDER BY mp.date DESC, FIELD(mp.meal_type, "breakfast", "lunch", "dinner")
        LIMIT ?
    `;

    db.query(sql, [userId, parseInt(limit)], (err, results) => {
        if (err) {
            console.error('查询历史计划失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        const groupedPlans = {};
        
        results.forEach(plan => {
            const planDate = plan.date;
            if (!groupedPlans[planDate]) {
                groupedPlans[planDate] = {
                    breakfast: [],
                    lunch: [],
                    dinner: []
                };
            }
            
            const formattedPlan = {
                id: plan.id,
                dishId: plan.dish_id,
                name: plan.name,
                price: plan.price,
                calories: plan.calories,
                icon: plan.icon,
                category: plan.category,
                mealType: plan.meal_type,
                quantity: plan.quantity
            };
            
            groupedPlans[planDate][plan.meal_type].push(formattedPlan);
        });

        const historyList = Object.entries(groupedPlans).map(([date, plans]) => ({
            date,
            plans
        }));

        res.json(historyList);
    });
});

app.get('/api/user/profile', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const username = req.user.username;
    const role = req.user.role;

    if (userId === 999 && username === 'admin') {
        return res.json({
            id: 999,
            username: 'admin',
            role: 'admin'
        });
    }

    const sql = 'SELECT id, username, role FROM users WHERE id = ?';
    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error('查询用户信息失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }

        res.json(results[0]);
    });
});

app.listen(port, () => {
    console.log(`服务器运行在 http://localhost:${port}`);
});