const API_BASE_URL = 'http://localhost:3000/api';

let currentUser = null;
let accessToken = null;
let refreshToken = null;
let tokenRefreshPromise = null;

let menuData = {
    breakfast: [],
    lunch: [],
    dinner: []
};

let selectedItems = {
    breakfast: [],
    lunch: [],
    dinner: []
};

let isDarkTheme = false;
let currentDate = null;

const DAILY_CALORIE_LIMIT = 2000;
let pendingHighCalorieDish = null;
let pendingHighCalorieTimePeriod = null;

document.addEventListener('DOMContentLoaded', function() {
    initDate();
    checkAuth();
    initEventListeners();
});

function initDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    currentDate = `${year}-${month}-${day}`;
    
    const dateElement = document.getElementById('current-date');
    const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekDay = weekDays[now.getDay()];
    
    dateElement.textContent = `${year}年${month}月${day}日 ${weekDay}`;
}

function checkAuth() {
    const savedTokens = localStorage.getItem('auth_tokens');
    if (savedTokens) {
        try {
            const tokens = JSON.parse(savedTokens);
            accessToken = tokens.accessToken;
            refreshToken = tokens.refreshToken;
            currentUser = tokens.user;
            validateToken();
        } catch (e) {
            showAuthModal();
        }
    } else {
        showAuthModal();
    }
}

async function validateToken() {
    try {
        await refreshTokenIfNeeded();
        const response = await apiRequest('/user/profile', { method: 'GET' });
        if (response) {
            currentUser = response;
            showApp();
            initApp();
        }
    } catch (error) {
        console.error('Token 验证失败:', error);
        clearAuth();
        showAuthModal();
    }
}

async function refreshTokenIfNeeded() {
    if (tokenRefreshPromise) {
        return tokenRefreshPromise;
    }

    if (!isTokenExpired(accessToken)) {
        return;
    }

    tokenRefreshPromise = refreshAccessToken();
    
    try {
        await tokenRefreshPromise;
    } finally {
        tokenRefreshPromise = null;
    }
}

function isTokenExpired(token) {
    if (!token) return true;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const exp = payload.exp * 1000;
        return Date.now() >= exp - 60000;
    } catch (e) {
        return true;
    }
}

async function refreshAccessToken() {
    if (!refreshToken) {
        throw new Error('No refresh token');
    }

    try {
        const response = await fetch(`${API_BASE_URL}/refresh-token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ refreshToken })
        });

        if (!response.ok) {
            throw new Error('Token refresh failed');
        }

        const data = await response.json();
        accessToken = data.tokens.accessToken;
        refreshToken = data.tokens.refreshToken;
        
        saveTokens(accessToken, refreshToken, currentUser);
    } catch (error) {
        console.error('Token 刷新失败:', error);
        clearAuth();
        showAuthModal();
        throw error;
    }
}

function saveTokens(access, refresh, user) {
    accessToken = access;
    refreshToken = refresh;
    currentUser = user;
    localStorage.setItem('auth_tokens', JSON.stringify({
        accessToken: access,
        refreshToken: refresh,
        user: user
    }));
}

function clearAuth() {
    currentUser = null;
    accessToken = null;
    refreshToken = null;
    localStorage.removeItem('auth_tokens');
}

async function apiRequest(endpoint, options = {}) {
    await refreshTokenIfNeeded();

    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        ...options,
        headers: {
            ...options.headers,
            'Authorization': `Bearer ${accessToken}`
        }
    };

    if (options.body && !options.headers?.['Content-Type']) {
        config.headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, config);

    if (response.status === 401) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.code === 'TOKEN_EXPIRED') {
            try {
                await refreshAccessToken();
                return apiRequest(endpoint, options);
            } catch (e) {
                clearAuth();
                showAuthModal();
                throw e;
            }
        } else {
            clearAuth();
            showAuthModal();
            throw new Error('Unauthorized');
        }
    }

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Request failed');
    }

    return response.json();
}

function showAuthModal() {
    document.getElementById('auth-modal').classList.add('active');
    document.getElementById('app-container').style.display = 'none';
}

function hideAuthModal() {
    document.getElementById('auth-modal').classList.remove('active');
}

function showApp() {
    document.getElementById('app-container').style.display = 'block';
    document.getElementById('welcome-text').textContent = `欢迎，${currentUser.username}`;
    
    const manageDishesBtn = document.getElementById('manage-dishes-btn');
    if (currentUser.role === 'admin') {
        manageDishesBtn.style.display = 'inline-block';
    } else {
        manageDishesBtn.style.display = 'none';
    }
}

let isLoginMode = true;

function switchAuthMode() {
    isLoginMode = !isLoginMode;
    const modalTitle = document.getElementById('modal-title');
    const authBtn = document.getElementById('auth-btn');
    const switchText = document.getElementById('switch-text');
    const switchBtn = document.getElementById('switch-btn');
    const errorMessage = document.getElementById('error-message');

    if (isLoginMode) {
        modalTitle.textContent = '登录';
        authBtn.textContent = '登录';
        switchText.textContent = '还没有账号？';
        switchBtn.textContent = '立即注册';
    } else {
        modalTitle.textContent = '注册';
        authBtn.textContent = '注册';
        switchText.textContent = '已有账号？';
        switchBtn.textContent = '立即登录';
    }

    errorMessage.textContent = '';
}

async function handleAuthSubmit(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('error-message');

    if (!username || !password) {
        errorMessage.textContent = '请输入用户名和密码';
        return;
    }

    const endpoint = isLoginMode ? '/login' : '/register';
    const authBtn = document.getElementById('auth-btn');
    const originalText = authBtn.textContent;
    
    authBtn.disabled = true;
    authBtn.textContent = isLoginMode ? '登录中...' : '注册中...';

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            errorMessage.textContent = data.error || (isLoginMode ? '登录失败' : '注册失败');
            return;
        }

        if (isLoginMode) {
            saveTokens(data.tokens.accessToken, data.tokens.refreshToken, data.user);
            hideAuthModal();
            showApp();
            initApp();
        } else {
            errorMessage.textContent = '';
            showToast('注册成功，请登录');
            switchAuthMode();
        }
    } catch (error) {
        console.error('认证失败:', error);
        errorMessage.textContent = '网络错误，请稍后重试';
    } finally {
        authBtn.disabled = false;
        authBtn.textContent = originalText;
    }
}

function handleLogout() {
    clearAuth();
    selectedItems = {
        breakfast: [],
        lunch: [],
        dinner: []
    };
    renderSelectedItems('breakfast');
    renderSelectedItems('lunch');
    renderSelectedItems('dinner');
    updateSummary();
    showAuthModal();
    showToast('已退出登录');
}

async function initApp() {
    initTheme();
    await loadDishes();
    await loadTodayPlans();
    renderMenu();
    updateSmartRecommend();
}

async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);

    await refreshTokenIfNeeded();

    const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`
        },
        body: formData
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || '图片上传失败');
    }

    return response.json();
}

async function loadDishes() {
    try {
        const dishes = await apiRequest('/dishes', { method: 'GET' });
        
        menuData = {
            breakfast: [],
            lunch: [],
            dinner: []
        };

        dishes.forEach(dish => {
            const mealType = dish.meal_type;
            const formattedDish = {
                id: dish.id,
                name: dish.name,
                price: parseFloat(dish.price),
                calories: parseInt(dish.calories),
                category: dish.category,
                icon: dish.icon,
                emoji: dish.icon,
                imageUrl: dish.image_url,
                mealType: mealType
            };
            
            if (menuData[mealType]) {
                menuData[mealType].push(formattedDish);
            }
        });
    } catch (error) {
        console.error('加载菜品失败:', error);
        showToast('加载菜品失败');
    }
}

async function loadTodayPlans() {
    try {
        const plans = await apiRequest(`/meal-plans?date=${currentDate}`, { method: 'GET' });
        
        selectedItems = {
            breakfast: [],
            lunch: [],
            dinner: []
        };

        if (plans && plans[currentDate]) {
            const todayPlans = plans[currentDate];
            
            ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
                if (todayPlans[mealType]) {
                    selectedItems[mealType] = todayPlans[mealType].map(plan => ({
                        id: plan.dishId,
                        name: plan.name,
                        price: parseFloat(plan.price),
                        calories: parseInt(plan.calories),
                        icon: plan.icon,
                        emoji: plan.icon,
                        quantity: parseInt(plan.quantity)
                    }));
                }
            });
        }

        renderSelectedItems('breakfast');
        renderSelectedItems('lunch');
        renderSelectedItems('dinner');
        updateSummary();
    } catch (error) {
        console.error('加载今日计划失败:', error);
    }
}

async function saveTodayPlans() {
    const allPlans = [];

    ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
        selectedItems[mealType].forEach(item => {
            allPlans.push({
                mealType: mealType,
                dishId: item.id,
                quantity: item.quantity
            });
        });
    });

    const saveBtn = document.getElementById('save-plan-btn');
    const originalText = saveBtn.textContent;
    
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中...';

    try {
        await apiRequest('/meal-plans', {
            method: 'POST',
            body: JSON.stringify({
                date: currentDate,
                mealPlans: allPlans
            })
        });

        showToast('今日计划已保存');
    } catch (error) {
        console.error('保存计划失败:', error);
        showToast('保存失败，请稍后重试');
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = originalText;
    }
}

async function loadHistory() {
    const historyList = document.getElementById('history-list');
    historyList.innerHTML = '<div class="empty-message">加载中...</div>';

    try {
        const history = await apiRequest('/meal-plans/history?limit=30', { method: 'GET' });
        
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-message">暂无历史记录</div>';
            return;
        }

        historyList.innerHTML = '';

        history.forEach(dayPlan => {
            const historyItem = document.createElement('div');
            historyItem.className = 'history-item';
            
            const dateStr = dayPlan.date;
            const [year, month, day] = dateStr.split('-');
            const formattedDate = `${year}年${parseInt(month)}月${parseInt(day)}日`;

            let historyContent = `
                <div class="history-date">${formattedDate}</div>
            `;

            const mealTypeNames = {
                breakfast: '早餐',
                lunch: '午餐',
                dinner: '晚餐'
            };

            const mealTypeIcons = {
                breakfast: '🌅',
                lunch: '☀️',
                dinner: '🌙'
            };

            ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
                const dishes = dayPlan.plans[mealType];
                if (dishes && dishes.length > 0) {
                    historyContent += `
                        <div class="history-meal-section">
                            <div class="history-meal-title">
                                ${mealTypeIcons[mealType]} ${mealTypeNames[mealType]}
                            </div>
                            <div class="history-dish-list">
                    `;

                    dishes.forEach(dish => {
                        historyContent += `
                            <div class="history-dish-item">
                                <span class="history-dish-icon">${dish.icon}</span>
                                <span class="history-dish-name">${dish.name}</span>
                                <span class="history-dish-quantity">x${dish.quantity}</span>
                            </div>
                        `;
                    });

                    historyContent += `
                            </div>
                        </div>
                    `;
                }
            });

            historyItem.innerHTML = historyContent;
            historyList.appendChild(historyItem);
        });
    } catch (error) {
        console.error('加载历史记录失败:', error);
        historyList.innerHTML = '<div class="empty-message">加载失败，请稍后重试</div>';
    }
}

function showHistoryModal() {
    document.getElementById('history-modal').classList.add('active');
    loadHistory();
}

function hideHistoryModal() {
    document.getElementById('history-modal').classList.remove('active');
}

function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    const body = document.body;
    const themeBtn = document.getElementById('theme-btn');
    
    if (savedTheme === 'dark') {
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
        isDarkTheme = true;
        updateThemeButton(false);
    }
}

function toggleTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('theme-btn');
    
    if (isDarkTheme) {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
        isDarkTheme = false;
        localStorage.setItem('theme', 'light');
        updateThemeButton(false);
    } else {
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
        isDarkTheme = true;
        localStorage.setItem('theme', 'dark');
        updateThemeButton(true);
    }
}

function updateThemeButton(isDark) {
    const themeBtn = document.getElementById('theme-btn');
    const themeIcon = themeBtn.querySelector('.theme-icon');
    const themeText = themeBtn.querySelector('.theme-text');
    
    if (isDark) {
        themeIcon.textContent = '☀️';
        themeText.textContent = '浅色主题';
    } else {
        themeIcon.textContent = '🌙';
        themeText.textContent = '深色主题';
    }
}

function renderMenu() {
    renderTimeSection('breakfast');
    renderTimeSection('lunch');
    renderTimeSection('dinner');
}

function renderTimeSection(timePeriod) {
    const dishesContainer = document.getElementById(`${timePeriod}-dishes`);
    const dishes = menuData[timePeriod];
    
    dishesContainer.innerHTML = '';
    
    if (dishes.length === 0) {
        dishesContainer.innerHTML = '<div class="empty-message">暂无菜品</div>';
        return;
    }
    
    dishes.forEach(dish => {
        const dishCard = createDishCard(dish, timePeriod);
        dishesContainer.appendChild(dishCard);
    });
}

function createDishCard(dish, timePeriod) {
    const card = document.createElement('div');
    card.className = 'dish-card';
    card.dataset.dishId = dish.id;
    card.dataset.timePeriod = timePeriod;
    
    const imageContainer = document.createElement('div');
    imageContainer.className = 'dish-image-container';
    
    if (dish.imageUrl) {
        const img = document.createElement('img');
        img.className = 'dish-image';
        img.src = `${API_BASE_URL.replace('/api', '')}/${dish.imageUrl}`;
        img.alt = dish.name;
        img.onerror = function() {
            this.style.display = 'none';
            const fallback = document.createElement('span');
            fallback.className = 'dish-fallback-emoji';
            fallback.textContent = dish.emoji;
            imageContainer.appendChild(fallback);
        };
        imageContainer.appendChild(img);
    } else {
        const emojiSpan = document.createElement('span');
        emojiSpan.className = 'dish-emoji';
        emojiSpan.textContent = dish.emoji;
        imageContainer.appendChild(emojiSpan);
    }
    
    const infoDiv = document.createElement('div');
    infoDiv.className = 'dish-info';
    
    const walkMinutes = Math.ceil(dish.calories / 5);
    const runMinutes = Math.ceil(dish.calories / 10);
    
    const isLowCal = dish.calories < 200;
    const lowCalTag = isLowCal ? '<span class="low-cal-tag" style="margin-left: 8px;">🌱低卡</span>' : '';
    
    infoDiv.innerHTML = `
        <h3 class="dish-name" style="display: flex; align-items: center;">
            ${dish.name}
            ${lowCalTag}
        </h3>
        <div class="dish-details">
            <span class="dish-price">¥${dish.price.toFixed(2)}</span>
            <span class="dish-calories">${dish.calories} kcal</span>
        </div>
        <div class="dish-exercise-info">
            <span class="exercise-text">🔥 ${dish.calories} kcal ≈ 快走 ${walkMinutes} 分钟 / 跑步 ${runMinutes} 分钟</span>
        </div>
    `;
    
    card.appendChild(imageContainer);
    card.appendChild(infoDiv);
    
    if (currentUser && currentUser.role === 'admin') {
        const editBtn = document.createElement('button');
        editBtn.className = 'dish-edit-btn';
        editBtn.textContent = '编辑';
        editBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            showEditDishModal(dish);
        });
        card.appendChild(editBtn);
    }
    
    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('dish-edit-btn')) {
            addToSelected(dish, timePeriod);
        }
    });
    
    return card;
}

function addToSelected(dish, timePeriod) {
    if (dish.calories > 500) {
        pendingHighCalorieDish = dish;
        pendingHighCalorieTimePeriod = timePeriod;
        showHighCalorieModal(dish, timePeriod);
        return;
    }
    
    const existingItem = selectedItems[timePeriod].find(item => item.id === dish.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        selectedItems[timePeriod].push({
            ...dish,
            quantity: 1
        });
    }
    
    renderSelectedItems(timePeriod);
    updateSummary();
}

function getAlternativeDishes(originalDish, timePeriod, limit = 2) {
    const dishes = menuData[timePeriod] || [];
    
    const alternatives = dishes
        .filter(dish => dish.id !== originalDish.id && dish.calories < originalDish.calories)
        .sort((a, b) => a.calories - b.calories)
        .slice(0, limit);
    
    return alternatives;
}

function showHighCalorieModal(dish, timePeriod) {
    const modal = document.getElementById('high-calorie-modal');
    const highCalorieInfo = document.getElementById('high-calorie-info');
    const recommendAlternatives = document.getElementById('recommend-alternatives');
    
    if (!modal || !highCalorieInfo || !recommendAlternatives) return;
    
    highCalorieInfo.innerHTML = `
        <div class="high-cal-dish-item">
            <span class="high-cal-dish-icon">${dish.emoji}</span>
            <div class="high-cal-dish-details">
                <div class="high-cal-dish-name">${dish.name}</div>
                <div class="high-cal-dish-calories">${dish.calories} kcal</div>
            </div>
        </div>
        <div class="high-cal-warning-text">
            这道菜热量较高（>500 kcal），建议选择更低热量的替代品。
            如果仍然添加，请注意控制今日总热量摄入。
        </div>
    `;
    
    const alternatives = getAlternativeDishes(dish, timePeriod);
    
    if (alternatives.length > 0) {
        recommendAlternatives.innerHTML = `
            <div class="alternatives-title">
                <span>🥗</span>
                <span>推荐更低热量的替代品</span>
            </div>
            <div class="alternatives-list" id="alternatives-list">
                ${alternatives.map(alt => `
                    <div class="alternative-dish-card" data-dish-id="${alt.id}">
                        <span class="alternative-dish-icon">${alt.emoji}</span>
                        <div class="alternative-dish-info">
                            <div class="alternative-dish-name">${alt.name}</div>
                            <div class="alternative-dish-meta">
                                <span class="alternative-dish-calories">${alt.calories} kcal</span>
                                <span class="calorie-diff">（比原菜品少 ${dish.calories - alt.calories} kcal）</span>
                                ${alt.calories < 200 ? '<span class="low-cal-tag">🌱低卡</span>' : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        const alternativesList = recommendAlternatives.querySelector('#alternatives-list');
        if (alternativesList) {
            alternativesList.querySelectorAll('.alternative-dish-card').forEach(card => {
                card.addEventListener('click', function() {
                    const dishId = parseInt(this.dataset.dishId);
                    const selectedAlternative = alternatives.find(alt => alt.id === dishId);
                    
                    if (selectedAlternative) {
                        hideHighCalorieModal();
                        addToSelectedDirectly(selectedAlternative, timePeriod);
                        showToast(`已添加替代菜品：${selectedAlternative.name}`);
                    }
                });
            });
        }
    } else {
        recommendAlternatives.innerHTML = `
            <div class="alternatives-title">
                <span>ℹ️</span>
                <span>暂无更低热量的替代品</span>
            </div>
        `;
    }
    
    modal.classList.add('active');
}

function hideHighCalorieModal() {
    const modal = document.getElementById('high-calorie-modal');
    if (modal) {
        modal.classList.remove('active');
    }
    pendingHighCalorieDish = null;
    pendingHighCalorieTimePeriod = null;
}

function addToSelectedDirectly(dish, timePeriod) {
    const existingItem = selectedItems[timePeriod].find(item => item.id === dish.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        selectedItems[timePeriod].push({
            ...dish,
            quantity: 1
        });
    }
    
    renderSelectedItems(timePeriod);
    updateSummary();
}

function handleStillAdd() {
    if (pendingHighCalorieDish && pendingHighCalorieTimePeriod) {
        addToSelectedDirectly(pendingHighCalorieDish, pendingHighCalorieTimePeriod);
        showToast(`已添加：${pendingHighCalorieDish.name}`);
    }
    hideHighCalorieModal();
}

function renderSelectedItems(timePeriod) {
    const selectedContainer = document.getElementById(`${timePeriod}-selected`);
    const items = selectedItems[timePeriod];
    
    if (items.length === 0) {
        selectedContainer.innerHTML = '<div class="empty-message">暂无已选菜品</div>';
        return;
    }
    
    selectedContainer.innerHTML = '';
    
    items.forEach(item => {
        const selectedItem = createSelectedItem(item, timePeriod);
        selectedContainer.appendChild(selectedItem);
    });
}

function createSelectedItem(item, timePeriod) {
    const div = document.createElement('div');
    div.className = 'selected-item';
    div.dataset.dishId = item.id;
    
    div.innerHTML = `
        <div class="selected-item-info">
            <div class="selected-item-emoji-container">
                <span class="selected-item-emoji">${item.emoji}</span>
            </div>
            <div class="selected-item-details">
                <span class="selected-item-name">${item.name}</span>
                <span class="selected-item-meta">${item.calories} kcal</span>
            </div>
            <span class="selected-item-price">¥${(item.price * item.quantity).toFixed(2)}</span>
        </div>
        <div class="selected-item-controls">
            <div class="quantity-control">
                <button class="quantity-btn decrease-btn" data-action="decrease">-</button>
                <span class="quantity-display">${item.quantity}</span>
                <button class="quantity-btn increase-btn" data-action="increase">+</button>
            </div>
            <button class="delete-btn" data-action="delete">🗑️</button>
        </div>
    `;
    
    const decreaseBtn = div.querySelector('.decrease-btn');
    const increaseBtn = div.querySelector('.increase-btn');
    const deleteBtn = div.querySelector('.delete-btn');
    
    decreaseBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        updateQuantity(item.id, timePeriod, -1);
    });
    
    increaseBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        updateQuantity(item.id, timePeriod, 1);
    });
    
    deleteBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        removeFromSelected(item.id, timePeriod);
    });
    
    return div;
}

function updateQuantity(dishId, timePeriod, change) {
    const item = selectedItems[timePeriod].find(i => i.id === dishId);
    
    if (item) {
        item.quantity += change;
        
        if (item.quantity <= 0) {
            removeFromSelected(dishId, timePeriod);
            return;
        }
        
        renderSelectedItems(timePeriod);
        updateSummary();
    }
}

function removeFromSelected(dishId, timePeriod) {
    selectedItems[timePeriod] = selectedItems[timePeriod].filter(item => item.id !== dishId);
    renderSelectedItems(timePeriod);
    updateSummary();
}

function updateSummary() {
    let totalPrice = 0;
    let totalCalories = 0;
    
    const allItems = [...selectedItems.breakfast, ...selectedItems.lunch, ...selectedItems.dinner];
    
    allItems.forEach(item => {
        totalPrice += item.price * item.quantity;
        totalCalories += item.calories * item.quantity;
    });
    
    document.getElementById('total-price').textContent = `¥${totalPrice.toFixed(2)}`;
    document.getElementById('total-calories').textContent = `${totalCalories} kcal`;
    
    updateCaloriesProgress(totalCalories);
}

function updateCaloriesProgress(currentCalories) {
    const caloriesText = document.getElementById('calories-text');
    const caloriesProgress = document.getElementById('calories-progress');
    
    if (!caloriesText || !caloriesProgress) return;
    
    caloriesText.textContent = `${currentCalories} / ${DAILY_CALORIE_LIMIT} kcal`;
    
    const percentage = Math.min((currentCalories / DAILY_CALORIE_LIMIT) * 100, 100);
    
    caloriesProgress.style.width = `${percentage}%`;
    
    caloriesProgress.classList.remove('green', 'orange', 'red');
    
    if (percentage < 80) {
        caloriesProgress.classList.add('green');
    } else if (percentage <= 100) {
        caloriesProgress.classList.add('orange');
    } else {
        caloriesProgress.classList.add('red');
        caloriesProgress.style.width = '100%';
    }
}

function getCurrentMealTime() {
    const hour = new Date().getHours();
    
    if (hour >= 6 && hour < 9) {
        return 'breakfast';
    } else if (hour >= 11 && hour < 14) {
        return 'lunch';
    } else if (hour >= 17 && hour < 20) {
        return 'dinner';
    } else {
        if (hour < 6) {
            return 'breakfast';
        } else if (hour >= 20) {
            return 'dinner';
        } else {
            return 'lunch';
        }
    }
}

function getMealTimeName(mealType) {
    const names = {
        breakfast: '早餐',
        lunch: '午餐',
        dinner: '晚餐'
    };
    return names[mealType] || '早餐';
}

function getLowCalDishes(mealType, maxCalories = 200, limit = 3) {
    const dishes = menuData[mealType] || [];
    
    const lowCalDishes = dishes
        .filter(dish => dish.calories < maxCalories)
        .sort((a, b) => a.calories - b.calories)
        .slice(0, limit);
    
    return lowCalDishes;
}

function updateSmartRecommend() {
    const currentMealTime = getCurrentMealTime();
    const currentMealTitle = document.getElementById('current-meal-title');
    const recommendDishes = document.getElementById('recommend-dishes');
    const addAllBtn = document.getElementById('add-all-btn');
    
    if (!currentMealTitle || !recommendDishes || !addAllBtn) return;
    
    currentMealTitle.textContent = `当前时段：${getMealTimeName(currentMealTime)}`;
    
    const lowCalDishes = getLowCalDishes(currentMealTime);
    
    if (lowCalDishes.length === 0) {
        recommendDishes.innerHTML = '<div class="empty-message">暂无低卡推荐菜品</div>';
        addAllBtn.style.display = 'none';
        return;
    }
    
    addAllBtn.style.display = 'block';
    
    recommendDishes.innerHTML = '';
    
    lowCalDishes.forEach(dish => {
        const dishCard = createRecommendDishCard(dish, currentMealTime);
        recommendDishes.appendChild(dishCard);
    });
    
    addAllBtn.onclick = function() {
        lowCalDishes.forEach(dish => {
            addToSelected(dish, currentMealTime);
        });
        showToast(`已添加${lowCalDishes.length}个低卡菜品`);
    };
}

function createRecommendDishCard(dish, timePeriod) {
    const card = document.createElement('div');
    card.className = 'recommend-dish-card';
    
    card.innerHTML = `
        <span class="recommend-dish-icon">${dish.emoji}</span>
        <div class="recommend-dish-info">
            <div class="recommend-dish-name">${dish.name}</div>
            <div class="recommend-dish-meta">
                <span class="recommend-dish-calories">${dish.calories} kcal</span>
                <span class="low-cal-tag">🌱低卡</span>
            </div>
        </div>
    `;
    
    card.addEventListener('click', function() {
        addToSelected(dish, timePeriod);
        showToast(`已添加 ${dish.name}`);
    });
    
    return card;
}

let toastTimeout = null;

function showToast(message) {
    const toast = document.getElementById('success-toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    toast.classList.add('active');
    
    if (toastTimeout) {
        clearTimeout(toastTimeout);
    }
    
    toastTimeout = setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

function showAddDishModal() {
    document.getElementById('add-dish-modal').classList.add('active');
    initEmojiPicker();
    initImageUpload();
}

function hideAddDishModal() {
    document.getElementById('add-dish-modal').classList.remove('active');
    resetAddDishForm();
}

function resetAddDishForm() {
    document.getElementById('add-dish-form').reset();
    document.getElementById('dish-icon').value = '🍗';
    document.getElementById('dish-image-url').value = '';
    document.getElementById('add-dish-error').textContent = '';
    
    const emojiOptions = document.querySelectorAll('.emoji-option');
    emojiOptions.forEach(option => {
        option.classList.remove('selected');
        if (option.dataset.emoji === '🍗') {
            option.classList.add('selected');
        }
    });
    
    const imagePreview = document.getElementById('image-preview');
    const imagePlaceholder = document.getElementById('image-placeholder');
    const previewImg = document.getElementById('preview-img');
    
    if (imagePreview) {
        imagePreview.style.display = 'none';
    }
    if (imagePlaceholder) {
        imagePlaceholder.style.display = 'flex';
    }
    if (previewImg) {
        previewImg.src = '';
    }
}

function initEmojiPicker() {
    const emojiOptions = document.querySelectorAll('.emoji-option');
    const dishIconInput = document.getElementById('dish-icon');
    
    emojiOptions.forEach(option => {
        option.addEventListener('click', function() {
            emojiOptions.forEach(opt => opt.classList.remove('selected'));
            this.classList.add('selected');
            dishIconInput.value = this.dataset.emoji;
        });
    });
}

function initImageUpload() {
    const imageUploadArea = document.getElementById('image-upload-area');
    const dishImage = document.getElementById('dish-image');
    const imagePreview = document.getElementById('image-preview');
    const imagePlaceholder = document.getElementById('image-placeholder');
    const previewImg = document.getElementById('preview-img');
    const removeImageBtn = document.getElementById('remove-image-btn');
    
    if (!imageUploadArea || !dishImage) return;
    
    imageUploadArea.addEventListener('click', function(e) {
        if (e.target !== removeImageBtn) {
            dishImage.click();
        }
    });
    
    dishImage.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            handleImagePreview(file);
        }
    });
    
    imageUploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.classList.add('drag-over');
    });
    
    imageUploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
    });
    
    imageUploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                dishImage.files = files;
                handleImagePreview(file);
            }
        }
    });
    
    if (removeImageBtn) {
        removeImageBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            resetImagePreview();
        });
    }
    
    function handleImagePreview(file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            if (previewImg) {
                previewImg.src = e.target.result;
            }
            if (imagePreview) {
                imagePreview.style.display = 'block';
            }
            if (imagePlaceholder) {
                imagePlaceholder.style.display = 'none';
            }
        };
        reader.readAsDataURL(file);
    }
    
    function resetImagePreview() {
        dishImage.value = '';
        document.getElementById('dish-image-url').value = '';
        if (imagePreview) {
            imagePreview.style.display = 'none';
        }
        if (imagePlaceholder) {
            imagePlaceholder.style.display = 'flex';
        }
        if (previewImg) {
            previewImg.src = '';
        }
    }
}

async function handleAddDishSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('dish-name').value.trim();
    const price = parseFloat(document.getElementById('dish-price').value);
    const calories = parseInt(document.getElementById('dish-calories').value);
    const category = document.getElementById('dish-category').value.trim();
    const mealType = document.getElementById('dish-meal-type').value;
    const icon = document.getElementById('dish-icon').value;
    const imageFile = document.getElementById('dish-image').files[0];
    const imageUrlInput = document.getElementById('dish-image-url');
    
    const errorMessage = document.getElementById('add-dish-error');
    const addDishBtn = document.getElementById('add-dish-btn');
    const originalText = addDishBtn.textContent;
    
    if (!name || isNaN(price) || isNaN(calories) || !category || !mealType || !icon) {
        errorMessage.textContent = '请填写所有必填字段';
        return;
    }
    
    addDishBtn.disabled = true;
    addDishBtn.textContent = '添加中...';
    
    try {
        let uploadedImageUrl = imageUrlInput.value || null;
        
        if (imageFile) {
            const maxSize = 2 * 1024 * 1024;
            if (imageFile.size > maxSize) {
                throw new Error('图片大小不能超过 2MB');
            }
            
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
            if (!allowedTypes.includes(imageFile.type)) {
                throw new Error('只支持 JPG/PNG 格式的图片');
            }
            
            const uploadResult = await uploadImage(imageFile);
            uploadedImageUrl = uploadResult.imageUrl;
        }
        
        const response = await apiRequest('/dishes', {
            method: 'POST',
            body: JSON.stringify({
                name,
                price,
                calories,
                category,
                mealType,
                icon,
                imageUrl: uploadedImageUrl
            })
        });
        
        showToast('菜品添加成功');
        hideAddDishModal();
        
        await loadDishes();
        renderMenu();
        
    } catch (error) {
        console.error('添加菜品失败:', error);
        errorMessage.textContent = error.message || '添加失败，请稍后重试';
    } finally {
        addDishBtn.disabled = false;
        addDishBtn.textContent = originalText;
    }
}

function initEventListeners() {
    const themeBtn = document.getElementById('theme-btn');
    if (themeBtn) {
        themeBtn.addEventListener('click', toggleTheme);
    }

    const authForm = document.getElementById('auth-form');
    if (authForm) {
        authForm.addEventListener('submit', handleAuthSubmit);
    }

    const switchBtn = document.getElementById('switch-btn');
    if (switchBtn) {
        switchBtn.addEventListener('click', switchAuthMode);
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    const savePlanBtn = document.getElementById('save-plan-btn');
    if (savePlanBtn) {
        savePlanBtn.addEventListener('click', saveTodayPlans);
    }

    const viewHistoryBtn = document.getElementById('view-history-btn');
    if (viewHistoryBtn) {
        viewHistoryBtn.addEventListener('click', showHistoryModal);
    }

    const closeHistoryBtn = document.getElementById('close-history-btn');
    if (closeHistoryBtn) {
        closeHistoryBtn.addEventListener('click', hideHistoryModal);
    }

    const historyModal = document.getElementById('history-modal');
    if (historyModal) {
        historyModal.addEventListener('click', function(e) {
            if (e.target === historyModal) {
                hideHistoryModal();
            }
        });
    }

    const manageDishesBtn = document.getElementById('manage-dishes-btn');
    if (manageDishesBtn) {
        manageDishesBtn.addEventListener('click', showAddDishModal);
    }

    const closeAddDishBtn = document.getElementById('close-add-dish-btn');
    if (closeAddDishBtn) {
        closeAddDishBtn.addEventListener('click', hideAddDishModal);
    }

    const addDishForm = document.getElementById('add-dish-form');
    if (addDishForm) {
        addDishForm.addEventListener('submit', handleAddDishSubmit);
    }

    const addDishModal = document.getElementById('add-dish-modal');
    if (addDishModal) {
        addDishModal.addEventListener('click', function(e) {
            if (e.target === addDishModal) {
                hideAddDishModal();
            }
        });
    }

    const closeEditDishBtn = document.getElementById('close-edit-dish-btn');
    if (closeEditDishBtn) {
        closeEditDishBtn.addEventListener('click', hideEditDishModal);
    }

    const editDishForm = document.getElementById('edit-dish-form');
    if (editDishForm) {
        editDishForm.addEventListener('submit', handleEditDishSubmit);
    }

    const editDishModal = document.getElementById('edit-dish-modal');
    if (editDishModal) {
        editDishModal.addEventListener('click', function(e) {
            if (e.target === editDishModal) {
                hideEditDishModal();
            }
        });
    }

    const closeHighCalorieBtn = document.getElementById('close-high-calorie-btn');
    if (closeHighCalorieBtn) {
        closeHighCalorieBtn.addEventListener('click', hideHighCalorieModal);
    }

    const stillAddBtn = document.getElementById('still-add-btn');
    if (stillAddBtn) {
        stillAddBtn.addEventListener('click', handleStillAdd);
    }

    const cancelAddBtn = document.getElementById('cancel-add-btn');
    if (cancelAddBtn) {
        cancelAddBtn.addEventListener('click', hideHighCalorieModal);
    }

    const highCalorieModal = document.getElementById('high-calorie-modal');
    if (highCalorieModal) {
        highCalorieModal.addEventListener('click', function(e) {
            if (e.target === highCalorieModal) {
                hideHighCalorieModal();
            }
        });
    }
}

let editingDishId = null;

function showEditDishModal(dish) {
    editingDishId = dish.id;
    document.getElementById('edit-dish-id').value = dish.id;
    document.getElementById('edit-dish-name').value = dish.name;
    document.getElementById('edit-dish-price').value = dish.price;
    document.getElementById('edit-dish-calories').value = dish.calories;
    document.getElementById('edit-dish-category').value = dish.category;
    document.getElementById('edit-dish-meal-type').value = dish.mealType || dish.meal_type || 'breakfast';
    document.getElementById('edit-dish-icon').value = dish.icon || '🍗';
    document.getElementById('edit-dish-image-url').value = dish.imageUrl || '';
    document.getElementById('edit-remove-image-flag').value = 'false';

    const emojiOptions = document.querySelectorAll('#edit-emoji-picker .emoji-option');
    emojiOptions.forEach(option => {
        option.classList.remove('selected');
        if (option.dataset.emoji === (dish.icon || '🍗')) {
            option.classList.add('selected');
        }
    });

    const imagePreview = document.getElementById('edit-image-preview');
    const imagePlaceholder = document.getElementById('edit-image-placeholder');
    const previewImg = document.getElementById('edit-preview-img');
    const removeImageBtn = document.getElementById('edit-remove-image-btn');

    if (dish.imageUrl) {
        previewImg.src = `${API_BASE_URL.replace('/api', '')}/${dish.imageUrl}`;
        imagePreview.style.display = 'block';
        imagePlaceholder.style.display = 'none';
        if (removeImageBtn) {
            removeImageBtn.style.display = 'flex';
        }
    } else {
        imagePreview.style.display = 'none';
        imagePlaceholder.style.display = 'flex';
        previewImg.src = '';
        if (removeImageBtn) {
            removeImageBtn.style.display = 'none';
        }
    }

    initEditEmojiPicker();
    initEditImageUpload();

    document.getElementById('edit-dish-error').textContent = '';
    document.getElementById('edit-dish-modal').classList.add('active');
}

function hideEditDishModal() {
    document.getElementById('edit-dish-modal').classList.remove('active');
    editingDishId = null;
    document.getElementById('edit-dish-form').reset();
}

function initEditEmojiPicker() {
    const emojiOptions = document.querySelectorAll('#edit-emoji-picker .emoji-option');
    const dishIconInput = document.getElementById('edit-dish-icon');
    
    emojiOptions.forEach(option => {
        option.removeEventListener('click', handleEditEmojiClick);
        option.addEventListener('click', handleEditEmojiClick);
    });

    function handleEditEmojiClick() {
        emojiOptions.forEach(opt => opt.classList.remove('selected'));
        this.classList.add('selected');
        dishIconInput.value = this.dataset.emoji;
    }
}

function initEditImageUpload() {
    const imageUploadArea = document.getElementById('edit-image-upload-area');
    const dishImage = document.getElementById('edit-dish-image');
    const imagePreview = document.getElementById('edit-image-preview');
    const imagePlaceholder = document.getElementById('edit-image-placeholder');
    const previewImg = document.getElementById('edit-preview-img');
    const removeImageBtn = document.getElementById('edit-remove-image-btn');
    
    if (!imageUploadArea || !dishImage) return;
    
    imageUploadArea.removeEventListener('click', handleEditImageAreaClick);
    imageUploadArea.addEventListener('click', handleEditImageAreaClick);
    
    dishImage.removeEventListener('change', handleEditImageChange);
    dishImage.addEventListener('change', handleEditImageChange);
    
    imageUploadArea.removeEventListener('dragover', handleEditImageDragOver);
    imageUploadArea.addEventListener('dragover', handleEditImageDragOver);
    
    imageUploadArea.removeEventListener('dragleave', handleEditImageDragLeave);
    imageUploadArea.addEventListener('dragleave', handleEditImageDragLeave);
    
    imageUploadArea.removeEventListener('drop', handleEditImageDrop);
    imageUploadArea.addEventListener('drop', handleEditImageDrop);
    
    if (removeImageBtn) {
        removeImageBtn.removeEventListener('click', handleEditRemoveImage);
        removeImageBtn.addEventListener('click', handleEditRemoveImage);
    }
    
    function handleEditImageAreaClick(e) {
        if (e.target !== removeImageBtn) {
            dishImage.click();
        }
    }
    
    function handleEditImageChange(e) {
        const file = e.target.files[0];
        if (file) {
            handleEditImagePreview(file);
        }
    }
    
    function handleEditImageDragOver(e) {
        e.preventDefault();
        this.classList.add('drag-over');
    }
    
    function handleEditImageDragLeave(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
    }
    
    function handleEditImageDrop(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                dishImage.files = files;
                handleEditImagePreview(file);
            }
        }
    }
    
    function handleEditRemoveImage(e) {
        e.stopPropagation();
        resetEditImagePreview();
    }
    
    function handleEditImagePreview(file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            if (previewImg) {
                previewImg.src = e.target.result;
            }
            if (imagePreview) {
                imagePreview.style.display = 'block';
            }
            if (imagePlaceholder) {
                imagePlaceholder.style.display = 'none';
            }
        };
        reader.readAsDataURL(file);
    }
    
    function resetEditImagePreview() {
        dishImage.value = '';
        document.getElementById('edit-dish-image-url').value = '';
        document.getElementById('edit-remove-image-flag').value = 'true';
        if (imagePreview) {
            imagePreview.style.display = 'none';
        }
        if (imagePlaceholder) {
            imagePlaceholder.style.display = 'flex';
        }
        if (previewImg) {
            previewImg.src = '';
        }
        if (removeImageBtn) {
            removeImageBtn.style.display = 'none';
        }
    }
}

async function handleEditDishSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('edit-dish-id').value;
    const name = document.getElementById('edit-dish-name').value.trim();
    const price = parseFloat(document.getElementById('edit-dish-price').value);
    const calories = parseInt(document.getElementById('edit-dish-calories').value);
    const category = document.getElementById('edit-dish-category').value.trim();
    const mealType = document.getElementById('edit-dish-meal-type').value;
    const icon = document.getElementById('edit-dish-icon').value;
    const imageFile = document.getElementById('edit-dish-image').files[0];
    const imageUrlInput = document.getElementById('edit-dish-image-url');
    const removeImageFlag = document.getElementById('edit-remove-image-flag').value === 'true';
    
    const errorMessage = document.getElementById('edit-dish-error');
    const editDishBtn = document.getElementById('edit-dish-btn');
    const originalText = editDishBtn.textContent;
    
    if (!name || isNaN(price) || isNaN(calories) || !category || !mealType || !icon) {
        errorMessage.textContent = '请填写所有必填字段';
        return;
    }
    
    editDishBtn.disabled = true;
    editDishBtn.textContent = '保存中...';
    
    try {
        let uploadedImageUrl = imageUrlInput.value || null;
        
        if (imageFile) {
            const maxSize = 2 * 1024 * 1024;
            if (imageFile.size > maxSize) {
                throw new Error('图片大小不能超过 2MB');
            }
            
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
            if (!allowedTypes.includes(imageFile.type)) {
                throw new Error('只支持 JPG/PNG 格式的图片');
            }
            
            const uploadResult = await uploadImage(imageFile);
            uploadedImageUrl = uploadResult.imageUrl;
        }
        
        const requestBody = {
            name,
            price,
            calories,
            category,
            mealType,
            icon
        };
        
        if (uploadedImageUrl) {
            requestBody.imageUrl = uploadedImageUrl;
        }
        
        if (removeImageFlag && !uploadedImageUrl) {
            requestBody.removeImage = true;
        }
        
        const response = await apiRequest(`/dishes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(requestBody)
        });
        
        showToast('菜品更新成功');
        hideEditDishModal();
        
        await loadDishes();
        renderMenu();
        
    } catch (error) {
        console.error('更新菜品失败:', error);
        errorMessage.textContent = error.message || '更新失败，请稍后重试';
    } finally {
        editDishBtn.disabled = false;
        editDishBtn.textContent = originalText;
    }
}