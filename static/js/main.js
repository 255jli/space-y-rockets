let currentLanguage = 'en';

const translations = {
    en: {
        catalogEyebrow: '01 / FLEET',
        parodyNotice: 'Fictional parody; not affiliated with real aerospace companies. No real vehicles are sold, launched, or delivered; missions are simulated and demo payments are not processed.',
        catalogTitle: 'Choose a vehicle',
        availableVehicles: 'Choose from 19+ rockets! Pick yours!',
        selectVehicle: 'Select vehicle',
        missionTitle: 'Build your mission',
        selectedVehicle: 'Selected vehicle',
        noVehicle: 'Nothing selected yet',
        quantityLabel: 'Number of vehicles',
        quantityHint: 'Choose between 1 and 10.',
        quantityDecrease: 'Decrease quantity',
        quantityIncrease: 'Increase quantity',
        destinationLabel: 'Landing coordinates',
        mapHint: 'Click a point or use the arrow keys to move the target. Press Enter or Space to select its current position.',
        fuelConsent: 'I agree that my satellite may be used as fuel in an emergency.',
        coordinatesLabel: 'TARGET COORDINATES',
        noLocation: 'No destination selected',
        mapAria: 'World map. Select a destination.',
        launchSimulation: 'Start simulation',
        confirmDelivery: 'Confirm delivery location',
        paymentTitle: 'Demo payment',
        paymentNotice: 'This is a fictional simulation. No payment is processed. Keystrokes are replaced with preset text and are not saved.',
        amountDue: 'Amount due: 999.99+-0.01',
        cardNumberLabel: 'Card number (demo)',
        expiryLabel: 'Expiration date (demo)',
        cvcLabel: 'CVC',
        editDelivery: 'Edit delivery',
        payDemo: 'Pay',
        returnHome: 'Return',
        sceneAria: 'Cinematic flight simulation',
        loadingOrder: 'Loading your order',
        unloadingOrder: 'Unloading your order',
        rocketTypeLaunch: 'Launch vehicle for payload deployment and orbital transport missions.',
        rocketTypePlatform: 'Orbital platform for communications and navigation.',
        rocketTypeLander: 'Landing module designed for precise planetary surface operations.',
        rocketTypeResearch: 'Space platform for research and orbital missions.',
        latitude: 'LAT',
        longitude: 'LON',
        selectLocation: 'Please select a destination on the map.',
        selectRocket: 'Please select a vehicle first.',
        invalidQuantity: 'Choose a quantity between 1 and 10.',
        acceptFuelUse: 'Please agree to the emergency fuel-use condition.',
        sceneError: 'The 3D scene could not start. Please check WebGL support in your browser.'
    },
    ru: {
        catalogEyebrow: '01 / КАТАЛОГ',
        parodyNotice: 'Вымышленный пародийный проект, не связанный с реальными аэрокосмическими компаниями. Настоящие аппараты не продаются, не запускаются и не доставляются; полёты — симуляция, оплата не проводится.',
        catalogTitle: 'Выберите аппарат',
        availableVehicles: 'У нас выбор более чем 19+ ракет! Выбери свою!',
        selectVehicle: 'Выбрать аппарат',
        missionTitle: 'Собери свою доставку',
        selectedVehicle: 'Выбранный аппарат',
        noVehicle: 'Пока ничего не выбрано',
        quantityLabel: 'Количество аппаратов',
        quantityHint: 'Выберите от 1 до 10.',
        quantityDecrease: 'Уменьшить количество',
        quantityIncrease: 'Увеличить количество',
        destinationLabel: 'Координаты доставки',
        mapHint: 'Щёлкните по карте или перемещайте цель стрелками. Нажмите Enter или пробел, чтобы выбрать текущую точку.',
        fuelConsent: 'Согласен: при аварии мой спутник может быть использован как топливо.',
        coordinatesLabel: 'КООРДИНАТЫ ЦЕЛИ',
        noLocation: 'Место доставки не выбрано',
        mapAria: 'Карта мира. Выберите место доставки.',
        launchSimulation: 'Начать симуляцию',
        confirmDelivery: 'Подтвердить место доставки',
        paymentTitle: 'Демо-оплата',
        paymentNotice: 'Это шуточная симуляция: деньги не списываются. Нажатия клавиш заменяются готовыми словами и не сохраняются.',
        amountDue: 'Сумма к оплате: 999.99+-0.01',
        cardNumberLabel: 'Номер карты (демо)',
        expiryLabel: 'Срок действия (демо)',
        cvcLabel: 'CVC',
        editDelivery: 'Изменить доставку',
        payDemo: 'Оплатить',
        returnHome: 'Вернуться',
        sceneAria: 'Кинематографическая симуляция полёта',
        loadingOrder: 'Загружаем ваш заказ',
        unloadingOrder: 'Разгружаем ваш заказ',
        rocketTypeLaunch: 'Ракетная система для вывода полезной нагрузки и транспортных миссий.',
        rocketTypePlatform: 'Орбитальная платформа для связи и навигации.',
        rocketTypeLander: 'Посадочный модуль для точной работы у поверхности планеты.',
        rocketTypeResearch: 'Космическая платформа для исследовательских и орбитальных миссий.',
        latitude: 'ШИРОТА',
        longitude: 'ДОЛГОТА',
        selectLocation: 'Сначала выберите место доставки на карте.',
        selectRocket: 'Сначала выберите аппарат.',
        invalidQuantity: 'Укажите количество от 1 до 10.',
        acceptFuelUse: 'Подтвердите согласие на использование спутника как топлива при аварии.',
        sceneError: 'Не удалось запустить 3D-сцену. Проверьте поддержку WebGL в браузере.'
    },
    zh: {
        catalogEyebrow: '01 / 航天器',
        parodyNotice: '这是虚构的讽刺作品，与任何真实航天公司无关。我们不销售、发射或运送真实航天器；所有飞行均为模拟，演示付款不会实际扣款。',
        catalogTitle: '选择航天器',
        availableVehicles: '可选择超过19款火箭！选一款吧！',
        selectVehicle: '选择航天器',
        missionTitle: '构建你的任务',
        selectedVehicle: '已选航天器',
        noVehicle: '尚未选择航天器',
        quantityLabel: '航天器数量',
        quantityHint: '请选择 1 至 10 个。',
        quantityDecrease: '减少数量',
        quantityIncrease: '增加数量',
        destinationLabel: '投送坐标',
        mapHint: '点击地点或使用方向键移动目标，然后按 Enter 或空格选择当前位置。',
        fuelConsent: '我同意在发生紧急情况时将我的卫星用作燃料。',
        coordinatesLabel: '目标坐标',
        noLocation: '尚未选择目的地',
        mapAria: '世界地图。选择目的地。',
        launchSimulation: '开始模拟',
        confirmDelivery: '确认投送地点',
        paymentTitle: '模拟付款',
        paymentNotice: '这是虚构的模拟，不会扣款。按键会被预设文字替代，且不会保存。',
        amountDue: '应付金额：999.99+-0.01',
        cardNumberLabel: '卡号（模拟）',
        expiryLabel: '有效期（模拟）',
        cvcLabel: 'CVC',
        editDelivery: '修改投送信息',
        payDemo: '支付',
        returnHome: '返回',
        sceneAria: '电影感飞行模拟',
        loadingOrder: '正在装载您的订单',
        unloadingOrder: '正在卸载您的订单',
        rocketTypeLaunch: '用于有效载荷部署和轨道运输任务的运载火箭。',
        rocketTypePlatform: '用于通信和导航任务的轨道平台。',
        rocketTypeLander: '用于精准行星表面作业的着陆模块。',
        rocketTypeResearch: '用于科研和轨道任务的航天平台。',
        latitude: '纬度',
        longitude: '经度',
        selectLocation: '请先在地图上选择目的地。',
        selectRocket: '请先选择航天器。',
        invalidQuantity: '请输入 1 至 10 之间的数量。',
        acceptFuelUse: '请确认同意在紧急情况下将卫星用作燃料。',
        sceneError: '无法启动 3D 场景，请检查浏览器是否支持 WebGL。'
    }
};

window.SpaceY = {
    getMessages: () => translations[currentLanguage] || translations.en
};

function setLanguage(language) {
    currentLanguage = translations[language] ? language : 'en';
    try {
        window.localStorage.setItem('spacey-language', currentLanguage);
    } catch (error) {
        console.warn('[SpaceY] Could not save the selected language', error);
    }
    const messages = translations[currentLanguage];
    document.documentElement.lang = currentLanguage === 'zh' ? 'zh-CN' : currentLanguage;

    document.querySelectorAll('[data-i18n]').forEach(element => {
        const value = messages[element.dataset.i18n];
        if (value !== undefined) element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(element => {
        const value = messages[element.dataset.i18nHtml];
        if (value !== undefined) element.innerHTML = value;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(element => {
        const value = messages[element.dataset.i18nAria];
        if (value !== undefined) element.setAttribute('aria-label', value);
    });
    document.querySelectorAll('[data-language]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.language === currentLanguage));
    });

    document.querySelectorAll('.rocket-description').forEach(description => {
        const id = Number(description.dataset.descriptionId);
        const key = id <= 20 ? 'rocketTypeLaunch'
            : id <= 23 ? 'rocketTypePlatform'
                : id === 35 ? 'rocketTypeLander'
                    : 'rocketTypeResearch';
        if (messages[key]) description.textContent = messages[key];
    });

    document.querySelectorAll('[data-select-rocket]').forEach(button => {
        if (messages.selectVehicle) {
            button.setAttribute('aria-label', `${messages.selectVehicle}: ${button.dataset.rocketName}`);
        }
    });

    const map = document.getElementById('worldMap');
    if (map && messages.mapAria) map.setAttribute('aria-label', messages.mapAria);

    document.dispatchEvent(new CustomEvent('spacey:language-change', { detail: messages }));
}

document.addEventListener('DOMContentLoaded', () => {
    const languageMenu = document.querySelector('.language-menu');
    const languageMenuTrigger = languageMenu?.querySelector('.language-menu-trigger');

    languageMenu?.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse') {
            languageMenuTrigger?.setAttribute('aria-expanded', 'true');
        }
    });

    languageMenu?.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') {
            languageMenuTrigger?.setAttribute('aria-expanded', 'false');
        }
    });

    languageMenuTrigger?.addEventListener('click', event => {
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            event.preventDefault();
            return;
        }
        const isOpen = languageMenu.classList.toggle('is-open');
        languageMenuTrigger.setAttribute('aria-expanded', String(isOpen));
    });

    languageMenu?.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            languageMenu.classList.remove('is-open');
            languageMenuTrigger?.setAttribute('aria-expanded', 'false');
            languageMenuTrigger?.focus();
        }
    });

    document.addEventListener('click', event => {
        if (languageMenu && !languageMenu.contains(event.target)) {
            languageMenu.classList.remove('is-open');
            languageMenuTrigger?.setAttribute('aria-expanded', 'false');
        }
    });

    document.querySelectorAll('[data-language]').forEach(button => {
        button.addEventListener('click', () => {
            setLanguage(button.dataset.language);
            languageMenu?.classList.remove('is-open');
            languageMenuTrigger?.setAttribute('aria-expanded', 'false');
        });
    });

    // Apply default language only if mission/order page has i18n nodes
    if (document.querySelector('[data-i18n], .rocket-description, #worldMap, .language-menu')) {
        let savedLanguage = 'en';
        try {
            savedLanguage = window.localStorage.getItem('spacey-language') || 'en';
        } catch (error) {
            console.warn('[SpaceY] Could not read the selected language', error);
        }
        setLanguage(savedLanguage);
    }
});
