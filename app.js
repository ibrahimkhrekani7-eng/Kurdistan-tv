import { db } from './firebase-config.js';
import { collection, onSnapshot, doc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const translations = {
    en: {
        searchPlaceholder: "Search channels...",
        settings: "Settings",
        language: "Language",
        theme: "Theme",
        adminInfo: "Developer Info",
        adminPanel: "Admin Panel",
        notifications: "Notifications",
        allChannels: "All Channels",
        sports: "Sports",
        movies: "Movies",
        kids: "Kids",
        news: "News",
        advertisement: "Advertisement",
        home: "Home",
        favorites: "Favorites",
        tvMode: "TV Mode"
    },
    ar: {
        searchPlaceholder: "البحث عن القنوات...",
        settings: "الإعدادات",
        language: "اللغة",
        theme: "المظهر",
        adminInfo: "معلومات المطور",
        adminPanel: "لوحة الإدارة",
        notifications: "الإشعارات",
        allChannels: "كل القنوات",
        sports: "رياضة",
        movies: "أفلام",
        kids: "أطفال",
        news: "أخبار",
        advertisement: "إعلان",
        home: "الرئيسية",
        favorites: "المفضلة",
        tvMode: "وضع التلفزيون"
    },
    ku: {
        searchPlaceholder: "گەڕان بۆ کەناڵەکان...",
        settings: "ڕێکخستنەکان",
        language: "زمان",
        theme: "ڕووکار",
        adminInfo: "زانیاری گەشەپێدەر",
        adminPanel: "پەنێڵی ئەدمین",
        notifications: "ئاگادارکردنەوەکان",
        allChannels: "هەموو کەناڵەکان",
        sports: "وەرزش",
        movies: "فیلم",
        kids: "منداڵان",
        news: "هەواڵ",
        advertisement: "ڕیکلام",
        home: "سەرەکی",
        favorites: "دڵخوازەکان",
        tvMode: "دۆخی تەلەفزیۆن"
    },
    fa: {
        searchPlaceholder: "جستجوی کانال ها...",
        settings: "تنظیمات",
        language: "زبان",
        theme: "پوسته",
        adminInfo: "اطلاعات توسعه دهنده",
        adminPanel: "پنل مدیریت",
        notifications: "اعلان ها",
        allChannels: "همه کانال ها",
        sports: "ورزشی",
        movies: "فیلم ها",
        kids: "کودکان",
        news: "اخبار",
        advertisement: "تبلیغات",
        home: "خانه",
        favorites: "علاقه مندی ها",
        tvMode: "حالت تلویزیون"
    },
    tr: {
        searchPlaceholder: "Kanal ara...",
        settings: "Ayarlar",
        language: "Dil",
        theme: "Tema",
        adminInfo: "Geliştirici Bilgisi",
        adminPanel: "Yönetici Paneli",
        notifications: "Bildirimler",
        allChannels: "Tüm Kanallar",
        sports: "Spor",
        movies: "Filmler",
        kids: "Çocuk",
        news: "Haberler",
        advertisement: "Reklam",
        home: "Ana Sayfa",
        favorites: "Favoriler",
        tvMode: "TV Modu"
    }
};

// Developer Info Configuration
const developerInfo = {
    name: "IPTV Master Admin",
    socials: [
        { icon: "twitter", link: "https://twitter.com" },
        { icon: "github", link: "https://github.com" },
        { icon: "linkedin", link: "https://linkedin.com" }
    ]
};

// State
let state = {
    channels: [],
    categories: [],
    slides: [],
    notifications: [],
    ads: { bannerUrl: '', link: '', active: false },
    favorites: JSON.parse(localStorage.getItem('iptv_favs')) || [],
    theme: localStorage.getItem('iptv_theme') || 'dark',
    language: localStorage.getItem('iptv_lang') || 'en',
    currentCategory: 'all',
    searchQuery: ''
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    initTheme();
    initLanguage();
    setupEventListeners();
    
    // Firebase Realtime Listeners
    onSnapshot(collection(db, 'channels'), (snapshot) => {
        state.channels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Add default favorites
        state.channels.forEach(c => {
            if (c.isFavorite && !state.favorites.includes(c.id)) {
                state.favorites.push(c.id);
            }
        });
        localStorage.setItem('iptv_favs', JSON.stringify(state.favorites));
        const activeTab = document.querySelector('.bottom-nav .active');
        renderChannels(activeTab && activeTab.getAttribute('data-tab') === 'favorites');
    }, (error) => {
        console.error("Error fetching channels:", error);
    });

    onSnapshot(collection(db, 'categories'), (snapshot) => {
        state.categories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderCategories();
    }, (error) => {
        console.error("Error fetching categories:", error);
    });

    onSnapshot(collection(db, 'slider'), (snapshot) => {
        state.slides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderSlider();
    }, (error) => {
        console.error("Error fetching slider:", error);
    });

    onSnapshot(collection(db, 'notifications'), (snapshot) => {
        state.notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.timestamp - a.timestamp);
        updateNotifBadge();
        if (!document.getElementById('notificationsPanel').classList.contains('hidden')) {
            renderNotifications();
        }
    }, (error) => {
        console.error("Error fetching notifications:", error);
    });

    onSnapshot(doc(db, 'settings', 'ads'), (docSnap) => {
        if (docSnap.exists()) {
            state.ads = docSnap.data();
            renderAds();
        }
    }, (error) => {
        console.error("Error fetching ads:", error);
    });

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => console.log('SW Reg Failed:', err));
    }
    
    renderDeveloperInfo();
});

function renderDeveloperInfo() {
    const devInfoContainer = document.querySelector('.dev-info');
    if (devInfoContainer) {
        let socialsHtml = '';
        developerInfo.socials.forEach(social => {
            socialsHtml += `<a href="${social.link}" target="_blank" style="color: inherit;"><i data-lucide="${social.icon}"></i></a>`;
        });
        
        devInfoContainer.innerHTML = `
            <p>${developerInfo.name}</p>
            <div class="social-links" style="display: flex; gap: 10px; margin-top: 10px;">
                ${socialsHtml}
            </div>
        `;
        lucide.createIcons();
    }
}

// Theme & Language
function initTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
}

function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('iptv_theme', state.theme);
    initTheme();
}

function initLanguage() {
    document.getElementById('languageSelect').value = state.language;
    applyTranslations();
    if (['ar', 'ku', 'fa'].includes(state.language)) {
        document.body.setAttribute('dir', 'rtl');
    } else {
        document.body.setAttribute('dir', 'ltr');
    }
}

function applyTranslations() {
    const langData = translations[state.language];
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (langData[key]) {
            if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
                el.placeholder = langData[key];
            } else {
                el.textContent = langData[key];
            }
        }
    });
}

function changeLanguage(lang) {
    state.language = lang;
    localStorage.setItem('iptv_lang', lang);
    initLanguage();
}

// Render Functions
function renderCategories() {
    const container = document.getElementById('categoriesList');
    container.innerHTML = `<button class="category-btn ${state.currentCategory === 'all' ? 'active' : ''}" data-category="all" data-i18n="allChannels">${translations[state.language].allChannels}</button>`;
    
    state.categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `category-btn ${state.currentCategory === cat.name ? 'active' : ''}`;
        btn.setAttribute('data-category', cat.name);
        btn.innerHTML = `<i data-lucide="${cat.icon}" style="width:16px; height:16px; margin-right:5px; display:inline-block; vertical-align:middle;"></i> ${cat.name}`;
        container.appendChild(btn);
    });
    lucide.createIcons();

    // Reattach listeners
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            state.currentCategory = e.currentTarget.getAttribute('data-category');
            
            // Switch to home tab if in favorites
            const homeTab = document.querySelector('[data-tab="home"]');
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            homeTab.classList.add('active');
            
            renderChannels();
        });
    });
}

function renderSlider() {
    const slider = document.getElementById('slider');
    slider.innerHTML = '';
    state.slides.forEach(slide => {
        const div = document.createElement('div');
        div.className = 'slide';
        div.style.backgroundImage = `url(${slide.imageUrl})`;
        if (slide.link) {
            div.style.cursor = 'pointer';
            div.onclick = () => window.open(slide.link, '_blank');
        }
        div.innerHTML = `<div class="slide-content"><h2>${slide.title}</h2></div>`;
        slider.appendChild(div);
    });

    // Auto slide
    if (!window.sliderInterval) {
        let currentSlide = 0;
        window.sliderInterval = setInterval(() => {
            if (state.slides.length === 0) return;
            currentSlide = (currentSlide + 1) % state.slides.length;
            slider.style.transform = `translateX(-${currentSlide * 100}%)`;
        }, 5000);
    }
}

function renderChannels(filterFavs = false) {
    const grid = document.getElementById('channelsGrid');
    grid.innerHTML = '';
    
    let filtered = state.channels;
    
    if (filterFavs) {
        filtered = filtered.filter(c => state.favorites.includes(c.id));
    } else if (state.currentCategory !== 'all') {
        filtered = filtered.filter(c => c.category === state.currentCategory);
    }

    if (state.searchQuery) {
        filtered = filtered.filter(c => c.name.toLowerCase().includes(state.searchQuery.toLowerCase()));
    }

    filtered.forEach(channel => {
        const isFav = state.favorites.includes(channel.id);
        const card = document.createElement('div');
        card.className = 'channel-card glass';
        card.innerHTML = `
            <button class="fav-btn ${isFav ? 'active' : ''}" data-id="${channel.id}">
                <i data-lucide="heart" style="${isFav ? 'fill: var(--gold);' : ''}"></i>
            </button>
            <img src="${channel.logoUrl}" alt="${channel.name}" class="channel-logo">
            <div class="channel-name">${channel.name}</div>
        `;
        
        card.addEventListener('click', (e) => {
            if (e.target.closest('.fav-btn')) return;
            openPlayer(channel);
        });
        
        grid.appendChild(card);
    });
    lucide.createIcons();

    // Setup Fav Buttons
    document.querySelectorAll('.fav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            toggleFavorite(id);
        });
    });
}

function renderAds() {
    const adSection = document.getElementById('adsSection');
    if (state.ads.active && state.ads.bannerUrl) {
        adSection.style.display = 'flex';
        adSection.style.backgroundImage = `url(${state.ads.bannerUrl})`;
        adSection.innerHTML = '';
        adSection.onclick = () => window.open(state.ads.link, '_blank');
    } else {
        adSection.style.display = 'none';
    }
}

function renderNotifications() {
    const list = document.getElementById('notificationsList');
    list.innerHTML = '';
    if (state.notifications.length === 0) {
        list.innerHTML = '<p class="text-muted text-center">No notifications</p>';
        return;
    }
    
    state.notifications.forEach(n => {
        const div = document.createElement('div');
        div.className = 'notif-item';
        div.innerHTML = `
            <h4>${n.title}</h4>
            <p class="text-muted" style="font-size: 0.85rem; margin-top: 5px;">${n.message}</p>
            <div class="notif-time">${new Date(n.timestamp).toLocaleString()}</div>
        `;
        list.appendChild(div);
    });
}

function updateNotifBadge() {
    const badge = document.getElementById('notifBadge');
    badge.textContent = state.notifications.length;
    badge.style.display = state.notifications.length > 0 ? 'block' : 'none';
}

function toggleFavorite(id) {
    if (state.favorites.includes(id)) {
        state.favorites = state.favorites.filter(fId => fId !== id);
    } else {
        state.favorites.push(id);
    }
    localStorage.setItem('iptv_favs', JSON.stringify(state.favorites));
    
    // Re-render based on current tab
    const activeTab = document.querySelector('.bottom-nav .active').getAttribute('data-tab');
    renderChannels(activeTab === 'favorites');
}

// Player Logic
let hls = null;
function openPlayer(channel) {
    const modal = document.getElementById('tvModeModal');
    const video = document.getElementById('videoPlayer');
    document.getElementById('playerTitle').textContent = channel.name;
    
    modal.classList.remove('hidden');
    
    if (Hls.isSupported()) {
        if (hls) hls.destroy();
        hls = new Hls();
        hls.loadSource(channel.streamUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, function() {
            video.play().catch(e => console.log("Auto-play prevented"));
        });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = channel.streamUrl;
        video.addEventListener('loadedmetadata', function() {
            video.play().catch(e => console.log("Auto-play prevented"));
        });
    }
}

function closePlayer() {
    const modal = document.getElementById('tvModeModal');
    const video = document.getElementById('videoPlayer');
    modal.classList.add('hidden');
    video.pause();
    video.src = '';
    if (hls) {
        hls.destroy();
        hls = null;
    }
    if (document.fullscreenElement) {
        document.exitFullscreen();
    }
}

// Event Listeners
function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const activeTab = document.querySelector('.bottom-nav .active').getAttribute('data-tab');
        renderChannels(activeTab === 'favorites');
    });

    // Bottom Nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            const tab = e.currentTarget.getAttribute('data-tab');
            
            if (tab === 'tvmode') {
                if (state.channels.length > 0) {
                    openPlayer(state.channels[0]); // Open first channel in TV mode
                }
                return;
            }
            
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            if (tab === 'favorites') {
                renderChannels(true);
            } else {
                renderChannels(false);
            }
        });
    });

    // Panels
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsPanel = document.getElementById('settingsPanel');
    const notifBtn = document.getElementById('notificationBtn');
    const notifPanel = document.getElementById('notificationsPanel');

    settingsBtn.addEventListener('click', () => {
        settingsPanel.classList.toggle('hidden');
        notifPanel.classList.add('hidden');
    });

    notifBtn.addEventListener('click', () => {
        notifPanel.classList.toggle('hidden');
        settingsPanel.classList.add('hidden');
        renderNotifications();
    });

    // Close panels when clicking outside
    document.addEventListener('click', (e) => {
        if (!settingsBtn.contains(e.target) && !settingsPanel.contains(e.target)) {
            settingsPanel.classList.add('hidden');
        }
        if (!notifBtn.contains(e.target) && !notifPanel.contains(e.target)) {
            notifPanel.classList.add('hidden');
        }
    });

    // Settings Actions
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    document.getElementById('languageSelect').addEventListener('change', (e) => changeLanguage(e.target.value));

    // Player Actions
    document.getElementById('closePlayerBtn').addEventListener('click', closePlayer);
    document.getElementById('fullscreenBtn').addEventListener('click', () => {
        const videoContainer = document.querySelector('.video-container');
        if (!document.fullscreenElement) {
            videoContainer.requestFullscreen().catch(err => {
                console.log(`Error attempting to enable full-screen mode: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    });
}