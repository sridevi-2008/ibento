// ==================== APP STATE MANAGEMENT ====================

const AppState = {
    currentUser: null,
    events: [],
    pendingEvents: [],
    interestedEvents: [],
    bookmarkedEvents: [],
    allStudents: [],
    currentPage: 'home',
    currentEventId: null,
    currentFilters: {
        college: '',
        category: '',
        sort: 'latest'
    }
};

// Load data from localStorage on app start
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    initializeApp();
    displaySampleEvents();
});

// ==================== INITIALIZATION ====================

function initializeApp() {
    setupEventListeners();
    updateNavigation();
    navigateTo('home');
}

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
        });
    });

    // Form submissions
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('uploadEventForm').addEventListener('submit', handleUploadEvent);

    // Tab switching
    document.querySelectorAll('.tab-link').forEach(tab => {
        tab.addEventListener('click', switchTab);
    });

    document.querySelectorAll('.admin-tab-link').forEach(tab => {
        tab.addEventListener('click', switchAdminTab);
    });

    // Mobile nav toggle
    document.getElementById('navToggle').addEventListener('click', toggleMobileNav);

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Prevent nav links from navigating when mobile menu is open
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            closeMobileNav();
        });
    });
}

// ==================== NAVIGATION ====================

function navigateTo(page) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Show selected page
    const pageElement = document.getElementById(page + '-page');
    if (pageElement) {
        pageElement.classList.add('active');
        AppState.currentPage = page;

        // Page-specific initialization
        if (page === 'events') {
            displayEvents();
        } else if (page === 'my-events') {
            if (!AppState.currentUser) {
                navigateTo('login');
                return;
            }
            displayMyEvents();
        } else if (page === 'admin') {
            displayAdmin();
        } else if (page === 'upload-event') {
            if (!AppState.currentUser) {
                navigateTo('login');
                return;
            }
        }
    }

    window.scrollTo(0, 0);
}

function toggleMobileNav() {
    const navMenu = document.getElementById('navMenu');
    navMenu.classList.toggle('mobile');
}

function closeMobileNav() {
    document.getElementById('navMenu').classList.remove('mobile');
}

// ==================== AUTHENTICATION ====================

function toggleAuthForm(e) {
    e.preventDefault();
    const registerForm = document.getElementById('registerForm');
    const loginForm = document.getElementById('loginForm');
    const authTitle = document.getElementById('authTitle');

    if (registerForm.style.display === 'block') {
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
        authTitle.textContent = 'Login';
    } else {
        registerForm.style.display = 'block';
        loginForm.style.display = 'none';
        authTitle.textContent = 'Register';
    }
}

function handleRegister(e) {
    e.preventDefault();

    const name = document.getElementById('regName').value.trim();
    const registerNumber = document.getElementById('regNumber').value.trim();
    const college = document.getElementById('college').value;
    const department = document.getElementById('department').value;
    const year = document.getElementById('year').value;
    const errorDiv = document.getElementById('regError');

    // Validation
    if (!name || !registerNumber || !college || !department || !year) {
        errorDiv.textContent = 'All fields are required';
        return;
    }

    // Check if register number already exists
    if (AppState.allStudents.some(s => s.registerNumber === registerNumber)) {
        errorDiv.textContent = 'Student with this register number already exists';
        return;
    }

    // Register user
    const newStudent = {
        id: Date.now(),
        name,
        registerNumber,
        college,
        department,
        year
    };

    AppState.allStudents.push(newStudent);
    AppState.currentUser = newStudent;
    errorDiv.textContent = '';

    saveToLocalStorage();
    updateNavigation();
    navigateTo('events');

    // Reset form
    e.target.reset();
}

function handleLogin(e) {
    e.preventDefault();

    const name = document.getElementById('loginName').value.trim();
    const registerNumber = document.getElementById('loginRegNumber').value.trim();
    const errorDiv = document.getElementById('loginError');

    // Find student
    const student = AppState.allStudents.find(
        s => s.name === name && s.registerNumber === registerNumber
    );

    if (!student) {
        errorDiv.textContent = 'Invalid name or register number';
        return;
    }

    AppState.currentUser = student;
    errorDiv.textContent = '';
    updateNavigation();
    navigateTo('events');

    // Reset form
    e.target.reset();
}

function handleLogout() {
    AppState.currentUser = null;
    AppState.interestedEvents = [];
    AppState.bookmarkedEvents = [];
    updateNavigation();
    navigateTo('home');
}

function updateNavigation() {
    const loginBtn = document.getElementById('loginBtnNav');
    const logoutBtn = document.getElementById('logoutBtn');

    if (AppState.currentUser) {
        loginBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-block';
        document.querySelector('.dashboard-header').style.display = 'block';
    } else {
        loginBtn.style.display = 'inline-block';
        logoutBtn.style.display = 'none';
        document.querySelector('.dashboard-header').style.display = 'none';
    }
}

// ==================== EVENT MANAGEMENT ====================

function handleUploadEvent(e) {
    e.preventDefault();

    if (!AppState.currentUser) {
        navigateTo('login');
        return;
    }

    const title = document.getElementById('eventTitle').value.trim();
    const college = document.getElementById('eventCollege').value.trim();
    const date = document.getElementById('eventDate').value;
    const time = document.getElementById('eventTime').value;
    const venue = document.getElementById('eventVenue').value.trim();
    const category = document.getElementById('eventCategory').value;
    const description = document.getElementById('eventDescription').value.trim();
    const registration = document.getElementById('eventRegistration').value.trim();
    const isTeamEvent = document.getElementById('eventLookingTeam').checked;
    const errorDiv = document.getElementById('uploadError');

    // Validation
    if (!title || !college || !date || !time || !venue || !category || !description) {
        errorDiv.textContent = 'All required fields must be filled';
        return;
    }

    const newEvent = {
        id: Date.now(),
        title,
        college,
        date,
        time,
        venue,
        category,
        description,
        registrationLink: registration,
        isTeamEvent,
        uploadedBy: AppState.currentUser.id,
        uploadedByName: AppState.currentUser.name,
        uploadDate: new Date().toISOString(),
        status: 'pending',
        interestedCount: 0,
        interestedStudents: [],
        lookingForTeam: [],
        poster: null
    };

    AppState.pendingEvents.push(newEvent);
    errorDiv.textContent = '';

    saveToLocalStorage();
    e.target.reset();

    alert('Event uploaded successfully! Admin will review and approve it shortly.');
    navigateTo('events');
}

function displaySampleEvents() {
    // Only add sample events if no events exist
    if (AppState.events.length === 0 && AppState.pendingEvents.length === 0) {
        const sampleEvents = [
            {
                id: 1,
                title: 'Hack-O-Mania 2024',
                college: 'MIT',
                date: '2024-04-15',
                time: '09:00',
                venue: 'Main Auditorium',
                category: 'hackathon',
                description: 'A 24-hour hackathon for students to build innovative solutions. Prizes worth 50,000 INR.',
                registrationLink: 'https://example.com/hack-o-mania',
                isTeamEvent: true,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 25,
                interestedStudents: [],
                lookingForTeam: ['student1', 'student2', 'student3'],
                poster: null
            },
            {
                id: 2,
                title: 'Web Development Workshop',
                college: 'NIT',
                date: '2024-04-20',
                time: '14:00',
                venue: 'Computer Lab 1',
                category: 'workshop',
                description: 'Learn modern web development with React, Node.js, and MongoDB. Hands-on sessions with industry experts.',
                registrationLink: 'https://example.com/web-dev',
                isTeamEvent: false,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 15,
                interestedStudents: [],
                lookingForTeam: [],
                poster: null
            },
            {
                id: 3,
                title: 'AI & Machine Learning Seminar',
                college: 'BITS',
                date: '2024-04-25',
                time: '10:00',
                venue: 'Conference Hall',
                category: 'seminar',
                description: 'Explore the latest trends in AI and Machine Learning with expert speakers from leading tech companies.',
                registrationLink: 'https://example.com/ai-seminar',
                isTeamEvent: false,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 32,
                interestedStudents: [],
                lookingForTeam: [],
                poster: null
            },
            {
                id: 4,
                title: 'Annual Cultural Fest',
                college: 'IIT-B',
                date: '2024-05-01',
                time: '17:00',
                venue: 'Open Ground',
                category: 'cultural',
                description: 'Celebrate diversity with music, dance, art exhibitions, and food. Join us for an evening of culture and entertainment.',
                registrationLink: '',
                isTeamEvent: false,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 45,
                interestedStudents: [],
                lookingForTeam: [],
                poster: null
            },
            {
                id: 5,
                title: 'Coding Competition 2024',
                college: 'VIT',
                date: '2024-04-30',
                time: '11:00',
                venue: 'Lab Block - Room 203',
                category: 'competition',
                description: 'Compete with the best programmers. Solve challenging problems in C++, Java, and Python. Win amazing prizes!',
                registrationLink: 'https://example.com/coding-comp',
                isTeamEvent: true,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 38,
                interestedStudents: [],
                lookingForTeam: ['coder1', 'coder2'],
                poster: null
            },
            {
                id: 6,
                title: 'IoT Workshop',
                college: 'IIIT-H',
                date: '2024-04-22',
                time: '13:00',
                venue: 'Electronics Lab',
                category: 'technical',
                description: 'Learn to build IoT projects using Arduino and Raspberry Pi. Perfect for beginners and intermediate minds.',
                registrationLink: 'https://example.com/iot-workshop',
                isTeamEvent: false,
                uploadedBy: 1,
                uploadedByName: 'Admin',
                uploadDate: new Date().toISOString(),
                status: 'approved',
                interestedCount: 18,
                interestedStudents: [],
                lookingForTeam: [],
                poster: null
            }
        ];

        AppState.events = sampleEvents;
        saveToLocalStorage();
    }
}

// ==================== EVENT DISPLAY ====================

function displayEvents() {
    const eventsGrid = document.getElementById('eventsGrid');
    const noEventsMessage = document.getElementById('noEventsMessage');

    applyFilters();

    const filteredEvents = getFilteredEvents();

    if (filteredEvents.length === 0) {
        eventsGrid.innerHTML = '';
        noEventsMessage.style.display = 'block';
        return;
    }

    noEventsMessage.style.display = 'none';
    eventsGrid.innerHTML = filteredEvents.map(event => createEventCard(event)).join('');

    // Start countdown timers
    startCountdowns();
}

function getFilteredEvents() {
    let filtered = AppState.events.filter(e => e.status === 'approved');

    if (AppState.currentFilters.college) {
        filtered = filtered.filter(e => e.college === AppState.currentFilters.college);
    }

    if (AppState.currentFilters.category) {
        filtered = filtered.filter(e => e.category === AppState.currentFilters.category);
    }

    if (AppState.currentFilters.sort === 'soonest') {
        filtered.sort((a, b) => new Date(a.date) - new Date(b.date));
    } else {
        filtered.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    }

    return filtered;
}

function applyFilters() {
    AppState.currentFilters.college = document.getElementById('collegeFilter').value;
    AppState.currentFilters.sort = document.getElementById('sortFilter').value;
    displayEvents();
}

function filterByCategory(e, category) {
    e.target.parentElement.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.target.classList.add('active');
    AppState.currentFilters.category = category;
    displayEvents();
}

function createEventCard(event) {
    const eventDate = new Date(event.date);
    const countdownId = `countdown-${event.id}`;

    return `
        <div class="event-card" onclick="viewEventDetails(${event.id})">
            <div class="event-card-image">
                <span>${getCategoryEmoji(event.category)}</span>
            </div>
            <div class="event-card-content">
                <span class="event-category-badge">${event.category}</span>
                <h3 class="event-card-title">${event.title}</h3>
                <div class="event-card-meta">📍 ${event.venue}</div>
                <div class="event-card-meta">🏫 ${event.college}</div>
                <div class="event-card-meta">📅 ${formatDate(event.date)}</div>
                <div class="event-card-countdown" id="${countdownId}">Loading...</div>
                <div class="event-card-actions">
                    <button class="btn btn-primary" onclick="handleInterested(event, ${event.id})">❤️ Interested (${event.interestedCount})</button>
                    <button class="btn btn-secondary" onclick="handleBookmark(event, ${event.id})">🔖 Save</button>
                </div>
            </div>
        </div>
    `;
}

function getCategoryEmoji(category) {
    const emojiMap = {
        hackathon: '💻',
        workshop: '🛠️',
        technical: '⚙️',
        cultural: '🎭',
        competition: '🏆',
        seminar: '📢'
    };
    return emojiMap[category] || '📌';
}

function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

function startCountdowns() {
    AppState.events.forEach(event => {
        if (event.status === 'approved') {
            updateCountdown(event.id);
            setInterval(() => updateCountdown(event.id), 1000);
        }
    });
}

function updateCountdown(eventId) {
    const event = AppState.events.find(e => e.id === eventId);
    if (!event) return;

    const countdownDiv = document.getElementById(`countdown-${eventId}`);
    if (!countdownDiv) return;

    const eventDate = new Date(event.date + 'T' + event.time);
    const now = new Date();
    const diff = eventDate - now;

    if (diff <= 0) {
        countdownDiv.textContent = '🔴 Event is ongoing or has ended';
        countdownDiv.style.background = '#fee2e2';
        countdownDiv.style.borderLeftColor = '#dc2626';
        countdownDiv.style.color = '#7f1d1d';
    } else {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);

        if (days > 0) {
            countdownDiv.textContent = `⏱️ Starts in ${days}d ${hours}h`;
        } else if (hours > 0) {
            countdownDiv.textContent = `⏱️ Starts in ${hours}h ${minutes}m`;
        } else {
            countdownDiv.textContent = `⏱️ Starts in ${minutes}m`;
            countdownDiv.style.background = '#fef3c7';
            countdownDiv.style.borderLeftColor = '#f59e0b';
            countdownDiv.style.color = '#92400e';
        }
    }
}

// ==================== EVENT DETAILS ====================

function viewEventDetails(eventId) {
    AppState.currentEventId = eventId;
    navigateTo('event-details');
}

function displayEventDetails() {
    const event = AppState.events.find(e => e.id === AppState.currentEventId);
    if (!event) return;

    const detailsContent = document.getElementById('eventDetailsContent');

    detailsContent.innerHTML = `
        <div class="event-details-hero">
            <div class="event-details-image">
                ${getCategoryEmoji(event.category)}
            </div>
            <div class="event-details-info">
                <div class="event-details-badge">${event.category.toUpperCase()}</div>
                <h1 class="event-details-title">${event.title}</h1>
                
                <div class="event-details-row">
                    <strong>📍 Venue:</strong>
                    <span>${event.venue}</span>
                </div>

                <div class="event-details-row">
                    <strong>🏫 College:</strong>
                    <span>${event.college}</span>
                </div>

                <div class="event-details-row">
                    <strong>📅 Date:</strong>
                    <span>${formatDate(event.date)}</span>
                </div>

                <div class="event-details-row">
                    <strong>⏰ Time:</strong>
                    <span>${event.time}</span>
                </div>

                <div class="event-details-actions">
                    <button class="btn btn-primary" onclick="handleInterested(event, ${event.id})">❤️ Mark Interested (${event.interestedCount})</button>
                    <button class="btn btn-secondary" onclick="handleBookmark(event, ${event.id})">🔖 Bookmark</button>
                    ${event.registrationLink ? `<a href="${event.registrationLink}" target="_blank" class="btn btn-success">📱 Register</a>` : ''}
                </div>
            </div>
        </div>

        <div class="event-details-section">
            <h3>📝 Description</h3>
            <p>${event.description}</p>
        </div>

        ${event.interestedStudents.length > 0 ? `
            <div class="event-details-section">
                <h3>👥 Interested Students</h3>
                <div class="interested-students">
                    <p><strong>${event.interestedCount} students</strong> ${event.college ? 'from ' + event.college : ''} are interested in this event.</p>
                </div>
            </div>
        ` : ''}

        ${event.isTeamEvent ? `
            <div class="event-details-section">
                <div class="teammates-section">
                    <h4>🤝 Looking for Teammates?</h4>
                    <p><strong>${event.lookingForTeam.length}</strong> students are looking for teammates for this event. This is a great opportunity to network and build your team!</p>
                    <button class="btn btn-primary" onclick="toggleTeamSearch(${event.id})" style="margin-top: 1rem;">
                        ${AppState.currentUser && event.lookingForTeam.includes(AppState.currentUser.id) ? 'Remove from Team Search' : '👋 I\'m Looking for a Team!'}
                    </button>
                </div>
            </div>
        ` : ''}
    `;
}

function handleInterested(e, eventId) {
    e.stopPropagation();

    if (!AppState.currentUser) {
        navigateTo('login');
        return;
    }

    const event = AppState.events.find(ev => ev.id === eventId);
    if (!event) return;

    const studentId = AppState.currentUser.id;

    if (event.interestedStudents.includes(studentId)) {
        event.interestedStudents = event.interestedStudents.filter(id => id !== studentId);
        AppState.interestedEvents = AppState.interestedEvents.filter(id => id !== eventId);
        event.interestedCount = Math.max(0, event.interestedCount - 1);
    } else {
        event.interestedStudents.push(studentId);
        AppState.interestedEvents.push(eventId);
        event.interestedCount++;
    }

    saveToLocalStorage();
    if (AppState.currentPage === 'events') {
        displayEvents();
    } else if (AppState.currentPage === 'event-details') {
        displayEventDetails();
    }
}

function handleBookmark(e, eventId) {
    e.stopPropagation();

    if (!AppState.currentUser) {
        navigateTo('login');
        return;
    }

    const index = AppState.bookmarkedEvents.indexOf(eventId);

    if (index > -1) {
        AppState.bookmarkedEvents.splice(index, 1);
    } else {
        AppState.bookmarkedEvents.push(eventId);
    }

    saveToLocalStorage();
    if (AppState.currentPage === 'events') {
        displayEvents();
    } else if (AppState.currentPage === 'event-details') {
        displayEventDetails();
    }
}

function toggleTeamSearch(eventId) {
    if (!AppState.currentUser) {
        navigateTo('login');
        return;
    }

    const event = AppState.events.find(e => e.id === eventId);
    if (!event) return;

    const studentId = AppState.currentUser.id;

    if (event.lookingForTeam.includes(studentId)) {
        event.lookingForTeam = event.lookingForTeam.filter(id => id !== studentId);
    } else {
        event.lookingForTeam.push(studentId);
    }

    saveToLocalStorage();
    displayEventDetails();
}

// ==================== MY EVENTS PAGE ====================

function displayMyEvents() {
    // Display interested events
    const interestedList = document.getElementById('interestedEventsList');
    const noInterestedMsg = document.getElementById('noInterestedMessage');

    const interestedEventsList = AppState.events.filter(e => 
        AppState.interestedEvents.includes(e.id) && e.status === 'approved'
    );

    if (interestedEventsList.length === 0) {
        interestedList.innerHTML = '';
        noInterestedMsg.style.display = 'block';
    } else {
        interestedList.innerHTML = interestedEventsList.map(e => createEventCard(e)).join('');
        noInterestedMsg.style.display = 'none';
        startCountdowns();
    }

    // Display bookmarked events
    const bookmarkedList = document.getElementById('bookmarkedEventsList');
    const noBookmarkedMsg = document.getElementById('noBookmarkedMessage');

    const bookmarkedEventsList = AppState.events.filter(e => 
        AppState.bookmarkedEvents.includes(e.id) && e.status === 'approved'
    );

    if (bookmarkedEventsList.length === 0) {
        bookmarkedList.innerHTML = '';
        noBookmarkedMsg.style.display = 'block';
    } else {
        bookmarkedList.innerHTML = bookmarkedEventsList.map(e => createEventCard(e)).join('');
        noBookmarkedMsg.style.display = 'none';
        startCountdowns();
    }
}

// ==================== ADMIN PANEL ====================

function displayAdmin() {
    displayAdminStats();
    displayPendingEvents();
    displayApprovedEvents();
}

function displayAdminStats() {
    const totalEvents = AppState.events.filter(e => e.status === 'approved').length + AppState.pendingEvents.length;
    const activeEvents = AppState.events.filter(e => e.status === 'approved').length;
    const registeredStudents = AppState.allStudents.length;
    const colleges = [...new Set(AppState.events.map(e => e.college))].length;

    document.getElementById('totalEventsCount').textContent = totalEvents;
    document.getElementById('activeEventsCount').textContent = activeEvents;
    document.getElementById('registeredStudentsCount').textContent = registeredStudents;
    document.getElementById('collegesCount').textContent = colleges;

    // Detect duplicates
    displayDuplicateAlerts();
}

function displayDuplicateAlerts() {
    const alertsDiv = document.getElementById('duplicateAlerts');
    const allEvents = [...AppState.events, ...AppState.pendingEvents];
    const duplicates = new Map();

    allEvents.forEach(event => {
        const key = `${event.title}-${event.date}-${event.college}`;
        if (!duplicates.has(key)) {
            duplicates.set(key, []);
        }
        duplicates.get(key).push(event);
    });

    const duplicateAlerts = Array.from(duplicates.values())
        .filter(group => group.length > 1)
        .map(group => `
            <div class="alert-item">
                ⚠️ <strong>${group.length} duplicate events found:</strong> "${group[0].title}" on ${formatDate(group[0].date)} from ${group[0].college}
            </div>
        `)
        .join('');

    if (duplicateAlerts) {
        alertsDiv.innerHTML = `<strong>Duplicate Detection</strong>${duplicateAlerts}`;
        alertsDiv.style.display = 'block';
    } else {
        alertsDiv.innerHTML = '';
        alertsDiv.style.display = 'none';
    }
}

function displayPendingEvents() {
    const pendingList = document.getElementById('pendingEventsList');
    const noPendingMsg = document.getElementById('noPendingMessage');

    if (AppState.pendingEvents.length === 0) {
        pendingList.innerHTML = '';
        noPendingMsg.style.display = 'block';
        return;
    }

    noPendingMsg.style.display = 'none';
    pendingList.innerHTML = AppState.pendingEvents.map(event => `
        <div class="pending-event-item">
            <div class="pending-event-details">
                <h3>${event.title}</h3>
                <p><strong>College:</strong> ${event.college}</p>
                <p><strong>Date:</strong> ${formatDate(event.date)}</p>
                <p><strong>Category:</strong> ${event.category}</p>
                <p><strong>Uploaded by:</strong> ${event.uploadedByName}</p>
            </div>
            <div class="pending-event-actions">
                <button class="btn btn-success" onclick="approveEvent(${event.id})">✓ Approve</button>
                <button class="btn btn-danger" onclick="rejectEvent(${event.id})">✕ Reject</button>
            </div>
        </div>
    `).join('');
}

function displayApprovedEvents() {
    const approvedList = document.getElementById('approvedEventsList');
    const noApprovedMsg = document.getElementById('noApprovedMessage');

    const approvedEvents = AppState.events.filter(e => e.status === 'approved');

    if (approvedEvents.length === 0) {
        approvedList.innerHTML = '';
        noApprovedMsg.style.display = 'block';
        return;
    }

    noApprovedMsg.style.display = 'none';
    approvedList.innerHTML = approvedEvents.map(e => createEventCard(e)).join('');
    startCountdowns();
}

function approveEvent(eventId) {
    const index = AppState.pendingEvents.findIndex(e => e.id === eventId);
    if (index > -1) {
        const event = AppState.pendingEvents[index];
        event.status = 'approved';
        AppState.events.push(event);
        AppState.pendingEvents.splice(index, 1);
        saveToLocalStorage();
        displayAdmin();
    }
}

function rejectEvent(eventId) {
    const index = AppState.pendingEvents.findIndex(e => e.id === eventId);
    if (index > -1) {
        AppState.pendingEvents.splice(index, 1);
        saveToLocalStorage();
        displayAdmin();
    }
}

// ==================== TAB SWITCHING ====================

function switchTab(e) {
    const tabName = e.target.dataset.tab;

    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from all tab links
    document.querySelectorAll('.tab-link').forEach(link => {
        link.classList.remove('active');
    });

    // Show selected tab
    const tabElement = document.getElementById(tabName);
    if (tabElement) {
        tabElement.classList.add('active');
        e.target.classList.add('active');
    }
}

function switchAdminTab(e) {
    const tabName = e.target.dataset.tab;

    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from all tab links
    document.querySelectorAll('.admin-tab-link').forEach(link => {
        link.classList.remove('active');
    });

    // Show selected tab
    const tabElement = document.getElementById(tabName);
    if (tabElement) {
        tabElement.classList.add('active');
        e.target.classList.add('active');
    }
}

// ==================== LOCAL STORAGE ====================

function saveToLocalStorage() {
    const dataToSave = {
        currentUser: AppState.currentUser,
        events: AppState.events,
        pendingEvents: AppState.pendingEvents,
        interestedEvents: AppState.interestedEvents,
        bookmarkedEvents: AppState.bookmarkedEvents,
        allStudents: AppState.allStudents
    };

    localStorage.setItem('ibentoData', JSON.stringify(dataToSave));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('ibentoData');
    if (saved) {
        const data = JSON.parse(saved);
        AppState.currentUser = data.currentUser || null;
        AppState.events = data.events || [];
        AppState.pendingEvents = data.pendingEvents || [];
        AppState.interestedEvents = data.interestedEvents || [];
        AppState.bookmarkedEvents = data.bookmarkedEvents || [];
        AppState.allStudents = data.allStudents || [];
    }
}

// ==================== PAGE-SPECIFIC INITIALIZATION ====================

// Override navigateTo to handle event details page
const originalNavigateTo = navigateTo;
window.navigateTo = function(page) {
    originalNavigateTo(page);
    if (page === 'event-details') {
        displayEventDetails();
    }
};
