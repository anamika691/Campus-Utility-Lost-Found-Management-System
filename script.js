// ==========================================
// SIMULATED DATABASE & PERSISTENCE ENGINE
// ==========================================
const defaultUsers = [
    { id: 1, email: "admin@university.edu", password: "123456", name: "System Admin", role: "Admin", dept: "SE", status: "ACTIVE" },
    { id: 2, email: "student@university.edu", password: "123456", name: "General Student", role: "Student", dept: "SE", status: "ACTIVE" }
];

const defaultItems = [
    {
        id: 1001,
        title: "Sony WH-1000XM4 Headphones",
        type: "LOST",
        category: "Electronics",
        location: "Library 2nd Floor",
        dateTime: "2026-08-09T10:30",
        tags: "sony, audio, headphones, black",
        description: "Black wireless headphones with a small scratch on left cup.",
        question: "What color is the inner padding?",
        reporter: "student@university.edu",
        status: "OPEN",
        claim: null,
        flags: 0
    },
    {
        id: 1002,
        title: "Database Systems Textbook",
        type: "FOUND",
        category: "Books",
        location: "Cafeteria Table 5",
        dateTime: "2026-08-10T14:15",
        tags: "book, database, sql, education",
        description: "Found with a yellow bookmark inside.",
        question: "What name is written on the first page?",
        reporter: "admin@university.edu",
        status: "OPEN",
        claim: null,
        flags: 0
    }
];

const defaultMarketplace = [
    {
        id: 501,
        title: "Software Engineering 10th Edition",
        course: "SE 217",
        type: "SELL",
        price: "15.00",
        contact: "student@university.edu",
        status: "AVAILABLE"
    }
];

// Load from LocalStorage or initialize with default data
let users = JSON.parse(localStorage.getItem('sys_users')) || defaultUsers;
let items = JSON.parse(localStorage.getItem('sys_items')) || defaultItems;
let marketplace = JSON.parse(localStorage.getItem('sys_market')) || defaultMarketplace;
let currentUser = JSON.parse(localStorage.getItem('sys_currentUser')) || null;

let isRegisterMode = false;
let activeClaimItemId = null;

function saveData() {
    localStorage.setItem('sys_users', JSON.stringify(users));
    localStorage.setItem('sys_items', JSON.stringify(items));
    localStorage.setItem('sys_market', JSON.stringify(marketplace));
    localStorage.setItem('sys_currentUser', JSON.stringify(currentUser));
}

// ==========================================
// NAVIGATION & ACCESS CONTROL
// ==========================================
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active-nav'));

    document.getElementById(sectionId).classList.add('active');
    document.getElementById(`nav-${sectionId}`).classList.add('active-nav');

    if (sectionId === 'browse') renderItems(items);
    if (sectionId === 'marketplace') renderMarketplace();
    if (sectionId === 'history') renderUserHistory();
    if (sectionId === 'admin') renderAdminDashboard();
}

function updateUIForUser() {
    const badge = document.getElementById('userBadge');
    const authBtn = document.getElementById('authNavBtn');
    const adminNav = document.getElementById('nav-admin');

    if (currentUser) {
        badge.innerText = `${currentUser.name} (${currentUser.role})`;
        authBtn.innerText = "Logout";
        adminNav.style.display = currentUser.role === 'Admin' ? "inline-block" : "none";
    } else {
        badge.innerText = "Guest Mode";
        authBtn.innerText = "Login / Register";
        adminNav.style.display = "none";
    }
}

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================
function toggleAuthModal() {
    if (currentUser) {
        currentUser = null;
        saveData();
        updateUIForUser();
        alert("Logged out successfully.");
        showSection('browse');
        return;
    }
    document.getElementById('authModal').style.display = 'flex';
}

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    document.getElementById('authTitle').innerText = isRegisterMode ? "User Registration" : "User Authentication";
    document.getElementById('registerFields').style.display = isRegisterMode ? "block" : "none";
    document.getElementById('authSubmitBtn').innerText = isRegisterMode ? "Register" : "Login";
    document.getElementById('authToggleText').innerText = isRegisterMode ? "Already have an account? Login here." : "Need an account? Register here.";
}

function handleAuth(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value.trim();

    if (!email.endsWith('@university.edu')) {
        return alert("Domain Restriction: You must use a valid @university.edu email address!");
    }

    if (isRegisterMode) {
        if (users.find(u => u.email === email)) {
            return alert("An account with this email already exists!");
        }
        const newUser = {
            id: Date.now(),
            email,
            password,
            name: document.getElementById('authName').value || "User",
            role: document.getElementById('authRole').value,
            dept: document.getElementById('authDept').value || "N/A",
            status: "ACTIVE"
        };
        users.push(newUser);
        currentUser = newUser;
        alert("Registration Successful!");
    } else {
        const user = users.find(u => u.email === email && u.password === password);
        if (!user) return alert("Invalid email or password!");
        if (user.status === 'BANNED') return alert("Your account has been suspended by Admin!");
        currentUser = user;
        alert(`Welcome back, ${user.name}!`);
    }

    saveData();
    updateUIForUser();
    document.getElementById('authModal').style.display = 'none';
    showSection('browse');
}

// ==========================================
// ITEM REPORTING & SMART MATCHING
// ==========================================
function renderItems(list) {
    const grid = document.getElementById('itemsGrid');
    if (list.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #777;">No items match your criteria.</p>';
        return;
    }

    grid.innerHTML = list.map(item => `
        <div class="item-card">
            <div>
                <span class="badge badge-${item.type.toLowerCase()}">${item.type}</span>
                <span class="status-tag status-${item.status}">${item.status}</span>
                <h4 style="margin-top:0.4rem;">${item.title}</h4>
                <p style="font-size:0.8rem; color:#555;"><strong>ID:</strong> #${item.id} | <strong>Category:</strong> ${item.category}</p>
                <p style="font-size:0.85rem; margin-top:0.3rem;"><strong>Location:</strong> ${item.location}</p>
                <p style="font-size:0.85rem; color:#666;">${item.description}</p>
            </div>
            <div>
                ${item.status === 'OPEN' ? `<button class="btn-action" onclick="openClaimModal(${item.id})">Verify & Claim</button>` : ''}
                <button onclick="flagItem(${item.id})" style="background:none; border:none; color:#dc3545; font-size:0.75rem; cursor:pointer; margin-top:0.4rem; width:100%; text-align:right;">🚩 Flag Spam (${item.flags})</button>
            </div>
        </div>
    `).join('');
}

function handleItemReport(e) {
    e.preventDefault();
    if (!currentUser) return alert("Please login to submit a report!");

    const newItem = {
        id: Date.now(),
        title: document.getElementById('itemTitle').value,
        type: document.getElementById('itemType').value,
        category: document.getElementById('itemCategory').value,
        location: document.getElementById('itemLocation').value,
        dateTime: document.getElementById('itemDateTime').value,
        tags: document.getElementById('itemTags').value,
        description: document.getElementById('itemDescription').value,
        question: document.getElementById('securityQuestion').value,
        reporter: currentUser.email,
        status: "OPEN",
        claim: null,
        flags: 0
    };

    // Auto-matching algorithm
    const match = items.find(i => i.type !== newItem.type && i.category === newItem.category && i.status === 'OPEN');

    items.unshift(newItem);
    saveData();

    alert(`Report Submitted Successfully! ID: #${newItem.id}`);
    if (match) {
        alert(`🎯 Potential Match Found!\nTitle: ${match.title}\nReported at: ${match.location}`);
    }

    document.getElementById('itemForm').reset();
    showSection('browse');
}

function flagItem(id) {
    const item = items.find(i => i.id === id);
    if (item) {
        item.flags++;
        saveData();
        renderItems(items);
        alert("Item flagged for Admin review.");
    }
}

// ==========================================
// OWNERSHIP CLAIM WORKFLOW
// ==========================================
function openClaimModal(id) {
    if (!currentUser) return alert("You must be logged in to claim an item!");
    const item = items.find(i => i.id === id);
    if (item.reporter === currentUser.email) return alert("You cannot claim an item you reported!");

    activeClaimItemId = id;
    document.getElementById('modalQuestion').innerText = item.question;
    document.getElementById('claimModal').style.display = 'flex';
}

function closeClaimModal() { document.getElementById('claimModal').style.display = 'none'; }

function handleClaimSubmit(e) {
    e.preventDefault();
    const item = items.find(i => i.id === activeClaimItemId);
    if (!item) return;

    item.status = "PENDING";
    item.claim = {
        claimant: currentUser.email,
        answer: document.getElementById('claimAnswer').value,
        message: document.getElementById('claimMessage').value,
        status: "UNDER_REVIEW"
    };

    saveData();
    alert("Verification claim submitted! The reporter will review your response.");
    closeClaimModal();
    showSection('browse');
}

// ==========================================
// P2P MARKETPLACE
// ==========================================
function renderMarketplace() {
    const grid = document.getElementById('materialsGrid');
    grid.innerHTML = marketplace.map(mat => `
        <div class="item-card">
            <div>
                <span class="badge badge-material">${mat.type}</span>
                <h4 style="margin-top:0.4rem;">${mat.title}</h4>
                <p><strong>Course Tag:</strong> ${mat.course}</p>
                <p><strong>Price:</strong> ${mat.type === 'FREE' ? 'Free / Donation' : '$' + mat.price}</p>
                <p style="font-size:0.85rem; color:#555;"><strong>Contact:</strong> ${mat.contact}</p>
            </div>
            ${mat.status === 'AVAILABLE' ? `<button class="btn-action" onclick="markMaterialSold(${mat.id})">Mark as Sold</button>` : '<span style="color:red; font-weight:bold; margin-top:0.5rem; display:block;">SOLD</span>'}
        </div>
    `).join('');
}

function handleMarketListing(e) {
    e.preventDefault();
    if (!currentUser) return alert("Please login to list study materials!");

    const newListing = {
        id: Date.now(),
        title: document.getElementById('matTitle').value,
        course: document.getElementById('matCourse').value,
        type: document.getElementById('matType').value,
        price: document.getElementById('matPrice').value || "0.00",
        contact: document.getElementById('matContact').value,
        status: "AVAILABLE"
    };

    marketplace.unshift(newListing);
    saveData();
    document.getElementById('marketForm').reset();
    renderMarketplace();
}

function markMaterialSold(id) {
    const mat = marketplace.find(m => m.id === id);
    if (mat) {
        mat.status = "SOLD";
        saveData();
        renderMarketplace();
    }
}

// ==========================================
// USER ACTIVITY & REVIEW
// ==========================================
function renderUserHistory() {
    const box = document.getElementById('userActivityList');
    if (!currentUser) return box.innerHTML = '<p>Please login to view your activity history.</p>';

    const myItems = items.filter(i => i.reporter === currentUser.email || (i.claim && i.claim.claimant === currentUser.email));

    if (myItems.length === 0) return box.innerHTML = '<p>No activity records found.</p>';

    box.innerHTML = myItems.map(i => `
        <div style="border-bottom:1px solid #ddd; padding:0.8rem 0;">
            <p><strong>${i.title}</strong> (#${i.id}) - Type: ${i.type} | Status: <span class="status-tag status-${i.status}">${i.status}</span></p>
            ${i.claim && i.reporter === currentUser.email && i.status === 'PENDING' ? `
                <button class="btn-action" style="width:auto; padding:0.3rem 0.8rem; margin-top:0.4rem;" onclick="openReviewModal(${i.id})">Review Pending Claim</button>
            ` : ''}
        </div>
    `).join('');
}

function openReviewModal(id) {
    activeClaimItemId = id;
    const item = items.find(i => i.id === id);
    document.getElementById('reviewDetails').innerHTML = `
        <p><strong>Claimant Email:</strong> ${item.claim.claimant}</p>
        <p><strong>Answer to Security Question:</strong> ${item.claim.answer}</p>
        <p><strong>Note:</strong> ${item.claim.message || 'None'}</p>
    `;
    document.getElementById('reviewModal').style.display = 'flex';
}

function closeReviewModal() { document.getElementById('reviewModal').style.display = 'none'; }

function approveClaim(approved) {
    const item = items.find(i => i.id === activeClaimItemId);
    if (item) {
        if (approved) {
            item.status = "CLAIMED";
            item.claim.status = "APPROVED";
            alert("Claim Approved! Item marked as RESOLVED.");
        } else {
            item.status = "OPEN";
            item.claim = null;
            alert("Claim Rejected. Item reset to OPEN.");
        }
        saveData();
        closeReviewModal();
        renderUserHistory();
    }
}

// ==========================================
// ADMIN DASHBOARD & AUDIT CONTROL
// ==========================================
function renderAdminDashboard() {
    document.getElementById('statTotal').innerText = items.length;
    document.getElementById('statOpen').innerText = items.filter(i => i.status === 'OPEN').length;
    document.getElementById('statPending').innerText = items.filter(i => i.status === 'PENDING').length;
    document.getElementById('statClaimed').innerText = items.filter(i => i.status === 'CLAIMED').length;

    // Audit Table
    document.getElementById('adminTableBody').innerHTML = items.map(i => `
        <tr>
            <td>#${i.id}</td>
            <td>${i.title}</td>
            <td>${i.reporter}</td>
            <td>${i.type}</td>
            <td><span class="status-tag status-${i.status}">${i.status}</span></td>
            <td><button onclick="deleteItemByAdmin(${i.id})" style="color:red; cursor:pointer; border:none; background:none; font-weight:bold;">Delete</button></td>
        </tr>
    `).join('');

    // User Moderation
    document.getElementById('userManagementList').innerHTML = users.map(u => `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.5rem; padding:0.4rem; background:#f9f9f9; border-radius:4px;">
            <span><strong>${u.name}</strong> (${u.email}) - Role: ${u.role} | Status: <strong>${u.status}</strong></span>
            ${u.role !== 'Admin' ? `<button onclick="toggleUserBan('${u.email}')" style="padding:0.2rem 0.6rem; cursor:pointer;">${u.status === 'ACTIVE' ? 'Ban User' : 'Unban'}</button>` : '<span>(Protected)</span>'}
        </div>
    `).join('');
}

function deleteItemByAdmin(id) {
    if (confirm("Are you sure you want to delete this item record?")) {
        items = items.filter(i => i.id !== id);
        saveData();
        renderAdminDashboard();
    }
}

function toggleUserBan(email) {
    const u = users.find(usr => usr.email === email);
    if (u) {
        u.status = u.status === 'ACTIVE' ? 'BANNED' : 'ACTIVE';
        saveData();
        renderAdminDashboard();
    }
}

function runAutoArchiving() {
    items.forEach(i => {
        if (i.status === 'OPEN') i.status = 'ARCHIVED';
    });
    saveData();
    alert("Auto-archiving job executed! All unassigned OPEN items are now ARCHIVED.");
    renderAdminDashboard();
}

function exportAuditData() {
    let csvStr = "ID,Title,Type,Category,Location,Status,Reporter\n";
    items.forEach(i => {
        csvStr += `${i.id},"${i.title}",${i.type},${i.category},"${i.location}",${i.status},${i.reporter}\n`;
    });

    const blob = new Blob([csvStr], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campus_audit_export_${Date.now()}.csv`;
    a.click();
}

// ==========================================
// FILTER ENGINE & INITIALIZATION
// ==========================================
function applyFilters() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const type = document.getElementById('typeFilter').value;
    const category = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;

    const filtered = items.filter(i => {
        const matchSearch = i.title.toLowerCase().includes(search) || i.tags.toLowerCase().includes(search) || i.location.toLowerCase().includes(search);
        const matchType = !type || i.type === type;
        const matchCat = !category || i.category === category;
        const matchStatus = !status || i.status === status;
        return matchSearch && matchType && matchCat && matchStatus;
    });

    renderItems(filtered);
}

document.addEventListener('DOMContentLoaded', () => {
    updateUIForUser();
    renderItems(items);
});