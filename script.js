// 菜品数据 - 使用可靠的 Unsplash 图片源 + emoji 备选
const menuData = {
    breakfast: [
        {
            id: 'b1',
            name: '皮蛋瘦肉粥',
            price: 12,
            calories: 180,
            image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=300&h=300&fit=crop',
            emoji: '🥣'
        },
        {
            id: 'b2',
            name: '鲜肉小笼包',
            price: 18,
            calories: 220,
            image: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=300&h=300&fit=crop',
            emoji: '🥟'
        },
        {
            id: 'b3',
            name: '鸡蛋煎饼',
            price: 8,
            calories: 250,
            image: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=300&h=300&fit=crop',
            emoji: '🥞'
        },
        {
            id: 'b4',
            name: '豆浆油条套餐',
            price: 10,
            calories: 320,
            image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=300&h=300&fit=crop',
            emoji: '🍞'
        },
        {
            id: 'b5',
            name: '三明治',
            price: 15,
            calories: 350,
            image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=300&h=300&fit=crop',
            emoji: '🥪'
        },
        {
            id: 'b6',
            name: '牛奶燕麦',
            price: 12,
            calories: 280,
            image: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=300&h=300&fit=crop',
            emoji: '🥛'
        }
    ],
    lunch: [
        {
            id: 'l1',
            name: '宫保鸡丁',
            price: 28,
            calories: 450,
            image: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=300&h=300&fit=crop',
            emoji: '🍗'
        },
        {
            id: 'l2',
            name: '红烧排骨',
            price: 35,
            calories: 520,
            image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=300&h=300&fit=crop',
            emoji: '🍖'
        },
        {
            id: 'l3',
            name: '清炒时蔬',
            price: 18,
            calories: 120,
            image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&h=300&fit=crop',
            emoji: '🥬'
        },
        {
            id: 'l4',
            name: '番茄炒蛋',
            price: 16,
            calories: 180,
            image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=300&h=300&fit=crop',
            emoji: '🍅'
        },
        {
            id: 'l5',
            name: '麻婆豆腐',
            price: 22,
            calories: 320,
            image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=300&h=300&fit=crop',
            emoji: '🧈'
        },
        {
            id: 'l6',
            name: '糖醋里脊',
            price: 30,
            calories: 480,
            image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=300&h=300&fit=crop',
            emoji: '🍯'
        }
    ],
    dinner: [
        {
            id: 'd1',
            name: '清蒸鲈鱼',
            price: 42,
            calories: 280,
            image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=300&h=300&fit=crop',
            emoji: '🐟'
        },
        {
            id: 'd2',
            name: '蒜蓉西兰花',
            price: 16,
            calories: 100,
            image: 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=300&h=300&fit=crop',
            emoji: '🥦'
        },
        {
            id: 'd3',
            name: '可乐鸡翅',
            price: 28,
            calories: 380,
            image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=300&h=300&fit=crop',
            emoji: '🍗'
        },
        {
            id: 'd4',
            name: '蛋炒饭',
            price: 18,
            calories: 420,
            image: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=300&h=300&fit=crop',
            emoji: '🍚'
        },
        {
            id: 'd5',
            name: '香菇炖鸡',
            price: 35,
            calories: 320,
            image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=300&h=300&fit=crop',
            emoji: '🍄'
        },
        {
            id: 'd6',
            name: '凉拌黄瓜',
            price: 12,
            calories: 50,
            image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=300&h=300&fit=crop',
            emoji: '🥒'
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

// 图片加载失败时的处理函数
function handleImageError(img, dish) {
    const parent = img.parentElement;
    img.style.display = 'none';
    
    const emojiContainer = document.createElement('div');
    emojiContainer.className = 'dish-emoji';
    emojiContainer.textContent = dish.emoji || '🍽️';
    parent.insertBefore(emojiContainer, img);
}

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
    
    const imageContainer = document.createElement('div');
    imageContainer.className = 'dish-image-container';
    
    const img = document.createElement('img');
    img.src = dish.image;
    img.alt = dish.name;
    img.className = 'dish-image';
    img.dataset.emoji = dish.emoji || '🍽️';
    
    img.onerror = function() {
        handleImageError(img, dish);
    };
    
    imageContainer.appendChild(img);
    
    const infoDiv = document.createElement('div');
    infoDiv.className = 'dish-info';
    infoDiv.innerHTML = `
        <h3 class="dish-name">${dish.name}</h3>
        <div class="dish-details">
            <span class="dish-price">¥${dish.price.toFixed(2)}</span>
            <span class="dish-calories">${dish.calories} kcal</span>
        </div>
    `;
    
    card.appendChild(imageContainer);
    card.appendChild(infoDiv);
    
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
    
    const imageContainer = document.createElement('div');
    imageContainer.className = 'selected-item-image-container';
    
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.name;
    img.className = 'selected-item-image';
    img.dataset.emoji = item.emoji || '🍽️';
    
    img.onerror = function() {
        img.style.display = 'none';
        const emojiContainer = document.createElement('div');
        emojiContainer.className = 'selected-item-emoji';
        emojiContainer.textContent = item.emoji || '🍽️';
        imageContainer.insertBefore(emojiContainer, img);
    };
    
    imageContainer.appendChild(img);
    
    div.innerHTML = `
        <div class="selected-item-info">
            <div class="selected-item-image-container">
                <img src="${item.image}" alt="${item.name}" class="selected-item-image" 
                     onerror="this.style.display='none'; 
                              const emoji = document.createElement('div');
                              emoji.className='selected-item-emoji';
                              emoji.textContent='${item.emoji || '🍽️'}';
                              this.parentElement.insertBefore(emoji, this);">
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
