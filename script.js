// 菜品数据
const menuData = {
    breakfast: [
        {
            id: 'b1',
            name: '皮蛋瘦肉粥',
            price: 12,
            calories: 180,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Chinese%20century%20egg%20and%20lean%20pork%20congee%20in%20a%20white%20bowl%20breakfast%20food%20photography&image_size=square'
        },
        {
            id: 'b2',
            name: '鲜肉小笼包',
            price: 18,
            calories: 220,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=steamed%20pork%20soup%20dumplings%20xiaolongbao%20in%20bamboo%20steamer%20breakfast%20food%20photography&image_size=square'
        },
        {
            id: 'b3',
            name: '鸡蛋煎饼',
            price: 8,
            calories: 250,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Chinese%20egg%20pancake%20jianbing%20breakfast%20food%20photography&image_size=square'
        },
        {
            id: 'b4',
            name: '豆浆油条套餐',
            price: 10,
            calories: 320,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=soybean%20milk%20with%20fried%20dough%20sticks%20youtiao%20Chinese%20breakfast%20food%20photography&image_size=square'
        },
        {
            id: 'b5',
            name: '三明治',
            price: 15,
            calories: 350,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=club%20sandwich%20with%20egg%20ham%20cheese%20vegetable%20breakfast%20food%20photography&image_size=square'
        },
        {
            id: 'b6',
            name: '牛奶燕麦',
            price: 12,
            calories: 280,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=oatmeal%20porridge%20with%20milk%20and%20berries%20healthy%20breakfast%20food%20photography&image_size=square'
        }
    ],
    lunch: [
        {
            id: 'l1',
            name: '宫保鸡丁',
            price: 28,
            calories: 450,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=kung%20pao%20chicken%20Chinese%20dish%20with%20peanuts%20chili%20lunch%20food%20photography&image_size=square'
        },
        {
            id: 'l2',
            name: '红烧排骨',
            price: 35,
            calories: 520,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=braised%20pork%20ribs%20in%20soy%20sauce%20Chinese%20cuisine%20lunch%20food%20photography&image_size=square'
        },
        {
            id: 'l3',
            name: '清炒时蔬',
            price: 18,
            calories: 120,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=stir%20fried%20seasonal%20green%20vegetables%20Chinese%20dish%20lunch%20food%20photography&image_size=square'
        },
        {
            id: 'l4',
            name: '番茄炒蛋',
            price: 16,
            calories: 180,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=tomato%20egg%20stir%20fry%20Chinese%20home%20cooking%20lunch%20food%20photography&image_size=square'
        },
        {
            id: 'l5',
            name: '麻婆豆腐',
            price: 22,
            calories: 320,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=mapo%20tofu%20spicy%20Sichuan%20Chinese%20dish%20lunch%20food%20photography&image_size=square'
        },
        {
            id: 'l6',
            name: '糖醋里脊',
            price: 30,
            calories: 480,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=sweet%20and%20sour%20pork%20loin%20Chinese%20dish%20lunch%20food%20photography&image_size=square'
        }
    ],
    dinner: [
        {
            id: 'd1',
            name: '清蒸鲈鱼',
            price: 42,
            calories: 280,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=steamed%20sea%20bass%20fish%20Chinese%20cuisine%20dinner%20food%20photography&image_size=square'
        },
        {
            id: 'd2',
            name: '蒜蓉西兰花',
            price: 16,
            calories: 100,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=broccoli%20with%20garlic%20sauce%20Chinese%20dish%20dinner%20food%20photography&image_size=square'
        },
        {
            id: 'd3',
            name: '可乐鸡翅',
            price: 28,
            calories: 380,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=coca%20cola%20braised%20chicken%20wings%20Chinese%20dish%20dinner%20food%20photography&image_size=square'
        },
        {
            id: 'd4',
            name: '蛋炒饭',
            price: 18,
            calories: 420,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=egg%20fried%20rice%20Chinese%20cuisine%20dinner%20food%20photography&image_size=square'
        },
        {
            id: 'd5',
            name: '香菇炖鸡',
            price: 35,
            calories: 320,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=mushroom%20chicken%20soup%20stew%20Chinese%20cuisine%20dinner%20food%20photography&image_size=square'
        },
        {
            id: 'd6',
            name: '凉拌黄瓜',
            price: 12,
            calories: 50,
            image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cold%20cucumber%20salad%20Chinese%20appetizer%20dinner%20food%20photography&image_size=square'
        }
    ]
};

// 状态管理
let selectedItems = {
    breakfast: [],
    lunch: [],
    dinner: []
};

let isDarkTheme = false;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initDate();
    initTheme();
    renderMenu();
    initEventListeners();
    updateSummary();
});

// 初始化日期显示
function initDate() {
    const dateElement = document.getElementById('current-date');
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const weekDay = weekDays[now.getDay()];
    
    dateElement.textContent = `${year}年${month}月${day}日 ${weekDay}`;
}

// 初始化主题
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

// 切换主题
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

// 更新主题按钮显示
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

// 渲染菜单
function renderMenu() {
    renderTimeSection('breakfast');
    renderTimeSection('lunch');
    renderTimeSection('dinner');
}

// 渲染单个时段的菜单
function renderTimeSection(timePeriod) {
    const dishesContainer = document.getElementById(`${timePeriod}-dishes`);
    const dishes = menuData[timePeriod];
    
    dishesContainer.innerHTML = '';
    
    dishes.forEach(dish => {
        const dishCard = createDishCard(dish, timePeriod);
        dishesContainer.appendChild(dishCard);
    });
}

// 创建菜品卡片
function createDishCard(dish, timePeriod) {
    const card = document.createElement('div');
    card.className = 'dish-card';
    card.dataset.dishId = dish.id;
    card.dataset.timePeriod = timePeriod;
    
    card.innerHTML = `
        <img src="${dish.image}" alt="${dish.name}" class="dish-image">
        <div class="dish-info">
            <h3 class="dish-name">${dish.name}</h3>
            <div class="dish-details">
                <span class="dish-price">¥${dish.price.toFixed(2)}</span>
                <span class="dish-calories">${dish.calories} kcal</span>
            </div>
        </div>
    `;
    
    card.addEventListener('click', function() {
        addToSelected(dish, timePeriod);
    });
    
    return card;
}

// 添加到已选清单
function addToSelected(dish, timePeriod) {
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
    saveToLocalStorage();
}

// 渲染已选清单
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

// 创建已选菜品项
function createSelectedItem(item, timePeriod) {
    const div = document.createElement('div');
    div.className = 'selected-item';
    div.dataset.dishId = item.id;
    
    div.innerHTML = `
        <div class="selected-item-info">
            <img src="${item.image}" alt="${item.name}" class="selected-item-image">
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

// 更新数量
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
        saveToLocalStorage();
    }
}

// 从已选清单移除
function removeFromSelected(dishId, timePeriod) {
    selectedItems[timePeriod] = selectedItems[timePeriod].filter(item => item.id !== dishId);
    renderSelectedItems(timePeriod);
    updateSummary();
    saveToLocalStorage();
}

// 更新摘要信息（总价和总热量）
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
}

// 保存到本地存储
function saveToLocalStorage() {
    localStorage.setItem('selectedItems', JSON.stringify(selectedItems));
}

// 从本地存储加载
function loadFromLocalStorage() {
    const saved = localStorage.getItem('selectedItems');
    if (saved) {
        try {
            selectedItems = JSON.parse(saved);
            renderSelectedItems('breakfast');
            renderSelectedItems('lunch');
            renderSelectedItems('dinner');
            updateSummary();
        } catch (e) {
            console.error('加载本地存储数据失败:', e);
        }
    }
}

// 初始化事件监听器
function initEventListeners() {
    const themeBtn = document.getElementById('theme-btn');
    themeBtn.addEventListener('click', toggleTheme);
    
    loadFromLocalStorage();
}
