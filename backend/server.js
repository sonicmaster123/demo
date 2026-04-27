const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const frontendDir = path.join(__dirname, '..');
app.use(express.static(frontendDir));
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const timestamp = Date.now();
        const originalName = path.basename(file.originalname, path.extname(file.originalname));
        const ext = path.extname(file.originalname);
        const safeOriginalName = originalName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_');
        cb(null, `${timestamp}_${safeOriginalName}${ext}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('只支持 JPG/PNG 格式的图片'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'zhangxiang123',
    database: process.env.DB_NAME || 'meal_planner',
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 0,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('数据库连接失败:', err);
        return;
    }
    console.log('数据库连接成功');
    initAdminAccount();
    connection.release();
});

db.on('connection', (connection) => {
    console.log('新的数据库连接已建立');
});

db.on('acquire', (connection) => {
    console.log('数据库连接已获取');
});

db.on('release', (connection) => {
    console.log('数据库连接已释放');
});

db.on('error', (err) => {
    console.error('数据库连接池错误:', err);
});

async function initAdminAccount() {
    const adminUsername = 'admin';
    const adminPassword = 'admin123';
    
    const checkSql = 'SELECT * FROM users WHERE username = ?';
    db.query(checkSql, [adminUsername], async (err, results) => {
        if (err) {
            console.error('检查管理员账号失败:', err);
            return;
        }
        
        if (results.length === 0) {
            try {
                const hashedPassword = await bcrypt.hash(adminPassword, 10);
                const insertSql = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';
                db.query(insertSql, [adminUsername, hashedPassword, 'admin'], (err, result) => {
                    if (err) {
                        console.error('创建管理员账号失败:', err);
                        return;
                    }
                    console.log('管理员账号创建成功: admin/admin123');
                });
            } catch (err) {
                console.error('密码加密失败:', err);
            }
        } else {
            console.log('管理员账号已存在');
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
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
    }
    next();
};

const generateTokens = (user) => {
    const accessToken = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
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
                    role: user.role || 'user'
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

app.post('/api/upload', authenticateToken, requireAdmin, (req, res) => {
    const uploadSingle = upload.single('image');
    
    uploadSingle(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ error: '图片大小不能超过 2MB' });
            }
            return res.status(400).json({ error: '文件上传失败: ' + err.message });
        } else if (err) {
            return res.status(400).json({ error: err.message });
        }

        if (!req.file) {
            return res.status(400).json({ error: '请选择要上传的图片' });
        }

        const imageUrl = `uploads/${req.file.filename}`;
        res.json({
            message: '图片上传成功',
            imageUrl: imageUrl,
            filename: req.file.filename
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
    const { name, price, calories, category, mealType, icon, imageUrl } = req.body;

    if (!name || !price || !calories || !category || !mealType || !icon) {
        return res.status(400).json({ error: '所有字段都是必填的' });
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner'];
    if (!validMealTypes.includes(mealType)) {
        return res.status(400).json({ error: '无效的餐食类型' });
    }

    const sql = `
        INSERT INTO dishes (name, price, calories, category, meal_type, icon, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [name, price, calories, category, mealType, icon, imageUrl || null], (err, result) => {
        if (err) {
            console.error('添加菜品失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        res.status(201).json({
            message: '菜品添加成功',
            dish: {
                id: result.insertId,
                name,
                price,
                calories,
                category,
                meal_type: mealType,
                icon,
                image_url: imageUrl || null
            }
        });
    });
});

app.put('/api/dishes/:id', authenticateToken, requireAdmin, (req, res) => {
    const { id } = req.params;
    const { name, price, calories, category, mealType, icon, imageUrl, removeImage } = req.body;

    if (!name || !price || !calories || !category || !mealType || !icon) {
        return res.status(400).json({ error: '所有字段都是必填的' });
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner'];
    if (!validMealTypes.includes(mealType)) {
        return res.status(400).json({ error: '无效的餐食类型' });
    }

    const checkSql = 'SELECT * FROM dishes WHERE id = ?';
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            console.error('查询菜品失败:', err);
            return res.status(500).json({ error: '服务器错误' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: '菜品不存在' });
        }

        const oldImageUrl = results[0].image_url;
        let newImageUrl = oldImageUrl;
        let shouldUpdateImage = false;
        let shouldDeleteOldImage = false;

        if (imageUrl) {
            newImageUrl = imageUrl;
            shouldUpdateImage = true;
            if (oldImageUrl) {
                shouldDeleteOldImage = true;
            }
        } else if (removeImage) {
            newImageUrl = null;
            shouldUpdateImage = true;
            if (oldImageUrl) {
                shouldDeleteOldImage = true;
            }
        }

        let updateSql = `
            UPDATE dishes 
            SET name = ?, price = ?, calories = ?, category = ?, meal_type = ?, icon = ?
        `;

        const params = [name, price, calories, category, mealType, icon];

        if (shouldUpdateImage) {
            updateSql += ', image_url = ?';
            params.push(newImageUrl);
        }

        updateSql += ' WHERE id = ?';
        params.push(id);

        db.query(updateSql, params, (err, result) => {
            if (err) {
                console.error('更新菜品失败:', err);
                return res.status(500).json({ error: '服务器错误' });
            }

            if (shouldDeleteOldImage && oldImageUrl) {
                const oldImagePath = path.join(__dirname, oldImageUrl);
                fs.unlink(oldImagePath, (unlinkErr) => {
                    if (unlinkErr) {
                        console.error('删除旧图片失败:', unlinkErr);
                    } else {
                        console.log('旧图片已删除:', oldImagePath);
                    }
                });
            }

            res.json({
                message: '菜品更新成功',
                dish: {
                    id: parseInt(id),
                    name,
                    price,
                    calories,
                    category,
                    meal_type: mealType,
                    icon,
                    image_url: newImageUrl
                }
            });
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

    const sql = 'SELECT id, username FROM users WHERE id = ?';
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