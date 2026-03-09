import { db, auth } from './firebase-config.js';
import { collection, onSnapshot, doc, setDoc, addDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

let adminState = {
    channels: [],
    categories: [],
    slides: [],
    notifications: [],
    ads: { bannerUrl: '', link: '', active: false }
};

document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    
    // Auth Listener
    onAuthStateChanged(auth, (user) => {
        if (user) {
            document.getElementById('loginSection').classList.add('hidden');
            document.getElementById('adminLayout').classList.remove('hidden');
            initAdmin();
        } else {
            document.getElementById('loginSection').classList.remove('hidden');
            document.getElementById('adminLayout').classList.add('hidden');
        }
    });

    document.getElementById('loginBtn').addEventListener('click', async () => {
        const email = document.getElementById('loginEmail').value;
        const pass = document.getElementById('loginPassword').value;
        try {
            await signInWithEmailAndPassword(auth, email, pass);
        } catch (error) {
            const errEl = document.getElementById('loginError');
            errEl.textContent = error.message;
            errEl.classList.remove('hidden');
        }
    });
    
    // Add logout button to sidebar
    const logoutBtn = document.createElement('a');
    logoutBtn.href = "#";
    logoutBtn.className = "nav-link";
    logoutBtn.innerHTML = '<i data-lucide="log-out"></i> Logout';
    logoutBtn.addEventListener('click', () => signOut(auth));
    document.querySelector('.sidebar-nav').appendChild(logoutBtn);
});

function initAdmin() {
    setupAdminNav();
    setupAdminForms();
    
    // Listeners
    onSnapshot(collection(db, 'channels'), (snapshot) => {
        adminState.channels = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderAdminChannels();
        updateDashboardStats();
    }, (error) => {
        console.error("Error fetching admin channels:", error);
    });

    onSnapshot(collection(db, 'categories'), (snapshot) => {
        adminState.categories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderAdminCategories();
        updateDashboardStats();
        updateCategorySelects();
    }, (error) => {
        console.error("Error fetching admin categories:", error);
    });

    onSnapshot(collection(db, 'slider'), (snapshot) => {
        adminState.slides = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderAdminSlides();
    }, (error) => {
        console.error("Error fetching admin slider:", error);
    });

    onSnapshot(collection(db, 'notifications'), (snapshot) => {
        adminState.notifications = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.timestamp - a.timestamp);
        renderAdminNotifs();
        updateDashboardStats();
    }, (error) => {
        console.error("Error fetching admin notifications:", error);
    });

    onSnapshot(doc(db, 'settings', 'ads'), (docSnap) => {
        if (docSnap.exists()) {
            adminState.ads = docSnap.data();
            document.getElementById('adBannerUrl').value = adminState.ads.bannerUrl || '';
            document.getElementById('adLinkUrl').value = adminState.ads.link || '';
            document.getElementById('adStatus').value = adminState.ads.active ? 'true' : 'false';
        }
    }, (error) => {
        console.error("Error fetching admin ads:", error);
    });
}

function setupAdminNav() {
    document.querySelectorAll('.nav-link[data-target]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = e.currentTarget.getAttribute('data-target');
            
            // Update active link
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            // Update active section
            document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
            document.getElementById(`${target}View`).classList.add('active');
        });
    });
}

function updateDashboardStats() {
    document.getElementById('statTotalChannels').textContent = adminState.channels.length;
    document.getElementById('statTotalCategories').textContent = adminState.categories.length;
    document.getElementById('statTotalNotifs').textContent = adminState.notifications.length;
}

function updateCategorySelects() {
    const select = document.getElementById('channelCategory');
    select.innerHTML = '';
    adminState.categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.name;
        option.textContent = cat.name;
        select.appendChild(option);
    });
}

// Categories Management
function renderAdminCategories() {
    const tbody = document.getElementById('categoriesTableBody');
    tbody.innerHTML = '';
    
    adminState.categories.forEach(cat => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><i data-lucide="${cat.icon}"></i></td>
            <td>${cat.name}</td>
            <td>
                <div class="action-btns">
                    <button class="icon-btn edit-category-btn" data-id="${cat.id}"><i data-lucide="edit"></i></button>
                    <button class="icon-btn delete-category-btn" data-id="${cat.id}" style="color: var(--danger);"><i data-lucide="trash-2"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();

    document.querySelectorAll('.edit-category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => editCategory(e.currentTarget.getAttribute('data-id')));
    });
    document.querySelectorAll('.delete-category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => deleteCategory(e.currentTarget.getAttribute('data-id')));
    });
}

// Channels Management
function renderAdminChannels() {
    const tbody = document.getElementById('channelsTableBody');
    tbody.innerHTML = '';
    
    adminState.channels.forEach(channel => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><img src="${channel.logoUrl}" alt="logo"></td>
            <td>${channel.name}</td>
            <td style="text-transform: capitalize;">${channel.category}</td>
            <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${channel.streamUrl}</td>
            <td>
                <div class="action-btns">
                    <button class="icon-btn edit-channel-btn" data-id="${channel.id}"><i data-lucide="edit"></i></button>
                    <button class="icon-btn delete-channel-btn" data-id="${channel.id}" style="color: var(--danger);"><i data-lucide="trash-2"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    lucide.createIcons();

    document.querySelectorAll('.edit-channel-btn').forEach(btn => {
        btn.addEventListener('click', (e) => editChannel(e.currentTarget.getAttribute('data-id')));
    });
    document.querySelectorAll('.delete-channel-btn').forEach(btn => {
        btn.addEventListener('click', (e) => deleteChannel(e.currentTarget.getAttribute('data-id')));
    });
}

function setupAdminForms() {
    // Category Modal
    const catModal = document.getElementById('categoryModal');
    document.getElementById('addCategoryBtn').addEventListener('click', () => {
        document.getElementById('categoryId').value = '';
        document.getElementById('categoryName').value = '';
        document.getElementById('categoryIcon').value = '';
        document.getElementById('categoryModalTitle').textContent = 'Add Category';
        catModal.classList.remove('hidden');
    });

    document.getElementById('saveCategoryBtn').addEventListener('click', async () => {
        const id = document.getElementById('categoryId').value;
        const name = document.getElementById('categoryName').value;
        const icon = document.getElementById('categoryIcon').value;

        if (!name || !icon) {
            alert('Please fill all fields');
            return;
        }

        try {
            if (id) {
                await setDoc(doc(db, 'categories', id), { name, icon });
            } else {
                await addDoc(collection(db, 'categories'), { name, icon });
            }
            catModal.classList.add('hidden');
        } catch (error) {
            alert('Error saving category: ' + error.message);
        }
    });

    // Channel Modal
    const channelModal = document.getElementById('channelModal');
    document.getElementById('addChannelBtn').addEventListener('click', () => {
        if (adminState.categories.length === 0) {
            alert('Please add a category first');
            return;
        }
        document.getElementById('channelId').value = '';
        document.getElementById('channelName').value = '';
        document.getElementById('channelLogoUrl').value = '';
        document.getElementById('channelStreamUrl').value = '';
        document.getElementById('channelIsFavorite').value = 'false';
        document.getElementById('channelModalTitle').textContent = 'Add Channel';
        channelModal.classList.remove('hidden');
    });

    document.getElementById('saveChannelBtn').addEventListener('click', async () => {
        const id = document.getElementById('channelId').value;
        const name = document.getElementById('channelName').value;
        const category = document.getElementById('channelCategory').value;
        const logoUrl = document.getElementById('channelLogoUrl').value;
        const streamUrl = document.getElementById('channelStreamUrl').value;
        const isFavorite = document.getElementById('channelIsFavorite').value === 'true';

        if (!name || !logoUrl || !streamUrl) {
            alert('Please fill all fields');
            return;
        }

        try {
            if (id) {
                await setDoc(doc(db, 'channels', id), { name, category, logoUrl, streamUrl, isFavorite });
            } else {
                await addDoc(collection(db, 'channels'), { name, category, logoUrl, streamUrl, isFavorite });
            }
            channelModal.classList.add('hidden');
        } catch (error) {
            alert('Error saving channel: ' + error.message);
        }
    });

    // Slide Modal
    const slideModal = document.getElementById('slideModal');
    document.getElementById('addSlideBtn').addEventListener('click', () => {
        document.getElementById('slideId').value = '';
        document.getElementById('slideTitle').value = '';
        document.getElementById('slideImageUrl').value = '';
        document.getElementById('slideLink').value = '';
        document.getElementById('slideModalTitle').textContent = 'Add Slide';
        slideModal.classList.remove('hidden');
    });

    document.getElementById('saveSlideBtn').addEventListener('click', async () => {
        const id = document.getElementById('slideId').value;
        const title = document.getElementById('slideTitle').value;
        const imageUrl = document.getElementById('slideImageUrl').value;
        const link = document.getElementById('slideLink').value;

        if (!title || !imageUrl) {
            alert('Please fill title and image URL');
            return;
        }

        try {
            if (id) {
                await setDoc(doc(db, 'slider', id), { title, imageUrl, link });
            } else {
                await addDoc(collection(db, 'slider'), { title, imageUrl, link });
            }
            slideModal.classList.add('hidden');
        } catch (error) {
            alert('Error saving slide: ' + error.message);
        }
    });

    // Close Modals
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').classList.add('hidden');
        });
    });

    // Notifications
    document.getElementById('sendNotifBtn').addEventListener('click', async () => {
        const title = document.getElementById('notifTitle').value;
        const message = document.getElementById('notifMessage').value;
        
        if (!title || !message) {
            alert('Please fill title and message');
            return;
        }

        try {
            await addDoc(collection(db, 'notifications'), {
                title,
                message,
                timestamp: Date.now()
            });
            document.getElementById('notifTitle').value = '';
            document.getElementById('notifMessage').value = '';
            alert('Notification Sent!');
        } catch (error) {
            alert('Error sending notification: ' + error.message);
        }
    });

    // Ads
    document.getElementById('saveAdBtn').addEventListener('click', async () => {
        const adsData = {
            bannerUrl: document.getElementById('adBannerUrl').value,
            link: document.getElementById('adLinkUrl').value,
            active: document.getElementById('adStatus').value === 'true'
        };
        try {
            await setDoc(doc(db, 'settings', 'ads'), adsData);
            alert('Ads Settings Saved!');
        } catch (error) {
            alert('Error saving ads: ' + error.message);
        }
    });
}

function editCategory(id) {
    const cat = adminState.categories.find(c => c.id === id);
    if (!cat) return;

    document.getElementById('categoryId').value = cat.id;
    document.getElementById('categoryName').value = cat.name;
    document.getElementById('categoryIcon').value = cat.icon;
    
    document.getElementById('categoryModalTitle').textContent = 'Edit Category';
    document.getElementById('categoryModal').classList.remove('hidden');
}

async function deleteCategory(id) {
    if (confirm('Are you sure you want to delete this category?')) {
        try {
            await deleteDoc(doc(db, 'categories', id));
        } catch (error) {
            alert('Error deleting category: ' + error.message);
        }
    }
}

function editChannel(id) {
    const channel = adminState.channels.find(c => c.id === id);
    if (!channel) return;

    document.getElementById('channelId').value = channel.id;
    document.getElementById('channelName').value = channel.name;
    document.getElementById('channelCategory').value = channel.category;
    document.getElementById('channelLogoUrl').value = channel.logoUrl;
    document.getElementById('channelStreamUrl').value = channel.streamUrl;
    document.getElementById('channelIsFavorite').value = channel.isFavorite ? 'true' : 'false';
    
    document.getElementById('channelModalTitle').textContent = 'Edit Channel';
    document.getElementById('channelModal').classList.remove('hidden');
}

async function deleteChannel(id) {
    if (confirm('Are you sure you want to delete this channel?')) {
        try {
            await deleteDoc(doc(db, 'channels', id));
        } catch (error) {
            alert('Error deleting channel: ' + error.message);
        }
    }
}

function renderAdminSlides() {
    const grid = document.getElementById('adminSliderGrid');
    grid.innerHTML = '';
    
    adminState.slides.forEach(slide => {
        const div = document.createElement('div');
        div.className = 'admin-slide-card glass';
        div.innerHTML = `
            <img src="${slide.imageUrl}" alt="${slide.title}">
            <div class="admin-slide-actions">
                <button class="icon-btn edit-slide-btn" data-id="${slide.id}" style="background: rgba(0,0,0,0.5);"><i data-lucide="edit"></i></button>
                <button class="icon-btn delete-slide-btn" data-id="${slide.id}" style="background: rgba(0,0,0,0.5); color: var(--danger);"><i data-lucide="trash-2"></i></button>
            </div>
            <div style="position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.7); padding: 0.5rem; color: white;">
                ${slide.title}
            </div>
        `;
        grid.appendChild(div);
    });
    lucide.createIcons();

    document.querySelectorAll('.edit-slide-btn').forEach(btn => {
        btn.addEventListener('click', (e) => editSlide(e.currentTarget.getAttribute('data-id')));
    });
    document.querySelectorAll('.delete-slide-btn').forEach(btn => {
        btn.addEventListener('click', (e) => deleteSlide(e.currentTarget.getAttribute('data-id')));
    });
}

function editSlide(id) {
    const slide = adminState.slides.find(s => s.id === id);
    if (!slide) return;

    document.getElementById('slideId').value = slide.id;
    document.getElementById('slideTitle').value = slide.title;
    document.getElementById('slideImageUrl').value = slide.imageUrl;
    document.getElementById('slideLink').value = slide.link || '';
    
    document.getElementById('slideModalTitle').textContent = 'Edit Slide';
    document.getElementById('slideModal').classList.remove('hidden');
}

async function deleteSlide(id) {
    if (confirm('Delete this slide?')) {
        try {
            await deleteDoc(doc(db, 'slider', id));
        } catch (error) {
            alert('Error deleting slide: ' + error.message);
        }
    }
}

function renderAdminNotifs() {
    const list = document.getElementById('adminNotifsList');
    list.innerHTML = '';
    
    adminState.notifications.forEach(n => {
        const div = document.createElement('div');
        div.style.padding = '1rem';
        div.style.borderBottom = '1px solid var(--glass-border)';
        div.innerHTML = `
            <h4 style="color: var(--gold); margin-bottom: 0.5rem;">${n.title}</h4>
            <p class="text-muted">${n.message}</p>
            <small class="text-muted" style="display: block; margin-top: 0.5rem;">${new Date(n.timestamp).toLocaleString()}</small>
        `;
        list.appendChild(div);
    });
}