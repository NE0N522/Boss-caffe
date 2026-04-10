'use strict';

const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

// Настройка цветов системной кнопки
tg.MainButton.setParams({
    text: 'ПОСМОТРЕТЬ ЗАКАЗ',
    color: '#229ed9',
    text_color: '#ffffff'
});

// Имитация базы данных (можешь вынести в отдельный fetch)
const menuData = {
    coffee: [
        { id: 1, title: "Капучино", price: 180, description: "Нежная молочная пенка", image: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=300" },
        { id: 2, title: "Американо", price: 150, description: "Классический черный кофе", image: "https://images.unsplash.com/photo-1551033406-611cf9a28f67?w=300" }
    ],
    tea: [
        { id: 3, title: "Зеленый чай", price: 140, description: "Свежий горный чай", image: "https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=300" }
    ],
    dessert: [
        { id: 4, title: "Чизкейк", price: 220, description: "Творожный десерт", image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=300" }
    ]
};

let cart = [];
let currentCategory = 'coffee';

const initApp = () => {
    // Приветствие
    const user = tg.initDataUnsafe?.user;
    if (user) {
        document.getElementById('user-greeting').innerHTML = `Привет, <b>${user.first_name}</b>! Что выберешь?`;
    }

    renderCategories();
    renderMenu('coffee');
};

// Рендер категорий
const renderCategories = () => {
    const container = document.getElementById('categories');
    const categories = [
        { key: 'coffee', name: '☕ Кофе' },
        { key: 'tea', name: '🫖 Чай' },
        { key: 'dessert', name: '🍰 Десерты' }
    ];

    container.innerHTML = categories.map(cat => `
        <div class="category-tab ${cat.key === currentCategory ? 'active' : ''}" 
             onclick="switchCategory('${cat.key}', this)">
            ${cat.name}
        </div>
    `).join('');
};

window.switchCategory = (key, el) => {
    currentCategory = key;
    document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    renderMenu(key);
};

// Рендер товаров
const renderMenu = (category) => {
    const container = document.getElementById('menu-list');
    const items = menuData[category] || [];

    container.innerHTML = items.map(item => {
        const cartItem = cart.find(i => i.id === item.id);
        const qty = cartItem ? cartItem.quantity : 0;

        return `
            <div class="menu-card">
                <img src="${item.image}" alt="${item.title}">
                <div class="p-3 flex flex-col flex-1">
                    <h4 class="font-bold text-sm mb-1">${item.title}</h4>
                    <p class="text-[10px] opacity-60 mb-3 flex-1">${item.description}</p>
                    <div class="flex justify-between items-center mt-auto">
                        <span class="font-bold text-sm text-[var(--tg-theme-button-color)]">${item.price} s</span>
                        <div class="flex items-center gap-2">
                            ${qty > 0 ? `
                                <button onclick="changeQty(${item.id}, -1)" class="w-7 h-7 bg-white/10 rounded-lg">-</button>
                                <span class="text-xs font-bold">${qty}</span>
                                <button onclick="changeQty(${item.id}, 1)" class="w-7 h-7 bg-[var(--tg-theme-button-color)] rounded-lg">+</button>
                            ` : `
                                <button onclick="changeQty(${item.id}, 1)" class="w-8 h-8 bg-[var(--tg-theme-button-color)] rounded-xl flex items-center justify-center">+</button>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
};

// Логика корзины
window.changeQty = (id, delta) => {
    const cartItem = cart.find(i => i.id === id);
    
    if (cartItem) {
        cartItem.quantity += delta;
        if (cartItem.quantity <= 0) {
            cart = cart.filter(i => i.id !== id);
        }
    } else if (delta > 0) {
        // Находим товар во всех категориях
        let product;
        Object.values(menuData).forEach(cat => {
            const found = cat.find(p => p.id === id);
            if (found) product = found;
        });
        cart.push({ ...product, quantity: 1 });
    }

    tg.HapticFeedback.impactOccurred('light'); // Вибрация при клике
    updateMainButton();
    renderMenu(currentCategory);
};

const updateMainButton = () => {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    if (cart.length > 0) {
        tg.MainButton.setText(`ОФОРМИТЬ ЗАКАЗ (${total} som)`).show();
    } else {
        tg.MainButton.hide();
    }
};

// Модальное окно
tg.onEvent('mainButtonClicked', () => {
    showOrderModal();
});

const showOrderModal = () => {
    const container = document.getElementById('modal-cart-items');
    let total = 0;

    container.innerHTML = cart.map(item => {
        const sum = item.price * item.quantity;
        total += sum;
        return `
            <div class="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                <div>
                    <div class="font-bold text-sm">${item.title}</div>
                    <div class="text-[10px] opacity-50">${item.price} x ${item.quantity}</div>
                </div>
                <div class="font-bold">${sum} som</div>
            </div>
        `;
    }).join('');

    document.getElementById('modal-total').innerText = `${total} som`;
    document.getElementById('order-modal').classList.remove('hidden');
    tg.MainButton.hide();
};

window.hideOrderModal = () => {
    document.getElementById('order-modal').classList.add('hidden');
    updateMainButton();
};

window.placeOrder = () => {
    tg.showConfirm("Подтвердить заказ?", (ok) => {
        if (ok) {
            tg.sendData(JSON.stringify(cart)); // Отправляет данные боту
            tg.close();
        }
    });
};

// Старт
document.addEventListener('DOMContentLoaded', initApp);
