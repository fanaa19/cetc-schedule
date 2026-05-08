// ==================== HELPER: TEXT FORMATTING ====================

function toProperCase(str) {
    if (!str) return '';
    return str.replace(/\w\S*/g, function(txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
}

function setupAutoUpper() {
    document.querySelectorAll('.auto-upper').forEach(function(input) {
        input.removeEventListener('input', autoUpperHandler);
        input.addEventListener('input', autoUpperHandler);
    });
}

function autoUpperHandler() {
    var pos = this.selectionStart;
    this.value = this.value.toUpperCase();
    this.setSelectionRange(pos, pos);
}

// ==================== DATA STRUCTURES ====================

class Course {
    constructor(name, totalSlots) {
        this.name = name;
        this.totalSlots = totalSlots;
        this.gradeLevelSlots = {
            "1st Year": { total: 120, booked: 0, appointments: [] },
            "2nd Year": { total: 120, booked: 0, appointments: [] },
            "3rd Year": { total: 120, booked: 0, appointments: [] },
            "4th Year": { total: 120, booked: 0, appointments: [] }
        };
        this.bookedSlots = 0;
        this.appointments = [];
    }

    get availableSlots() { return this.totalSlots - this.bookedSlots; }

    getGradeLevelAvailableSlots(gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel]) {
            return this.gradeLevelSlots[gradeLevel].total - this.gradeLevelSlots[gradeLevel].booked;
        }
        return 0;
    }

    bookSlot(studentName, gradeLevel, date, time) {
        if (this.gradeLevelSlots[gradeLevel] &&
            this.gradeLevelSlots[gradeLevel].booked < this.gradeLevelSlots[gradeLevel].total) {
            this.gradeLevelSlots[gradeLevel].booked++;
            this.bookedSlots++;
            this.gradeLevelSlots[gradeLevel].appointments.push({ studentName, gradeLevel, date, time });
            this.appointments.push({ studentName, gradeLevel, date, time });
            return true;
        }
        return false;
    }

    cancelSlot(studentName, gradeLevel, date, time) {
        if (this.gradeLevelSlots[gradeLevel] && this.gradeLevelSlots[gradeLevel].booked > 0) {
            this.gradeLevelSlots[gradeLevel].booked--;
            this.bookedSlots--;
            const gradeIndex = this.gradeLevelSlots[gradeLevel].appointments.findIndex(
                a => a.studentName === studentName && a.date === date && a.time === time
            );
            if (gradeIndex !== -1) this.gradeLevelSlots[gradeLevel].appointments.splice(gradeIndex, 1);
            const index = this.appointments.findIndex(
                a => a.studentName === studentName && a.date === date && a.time === time
            );
            if (index !== -1) this.appointments.splice(index, 1);
        }
    }
}

class AppointmentSlot {
    constructor(maxSlots) {
        this.maxSlots = maxSlots;
        this.gradeLevelSlots = {
            "1st Year": { booked: 0, appointments: [] },
            "2nd Year": { booked: 0, appointments: [] },
            "3rd Year": { booked: 0, appointments: [] },
            "4th Year": { booked: 0, appointments: [] }
        };
        this.bookedSlots = 0;
        this.appointments = [];
    }

    get availableSlots() { return this.maxSlots - this.bookedSlots; }

    getGradeLevelAvailableSlots(gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel]) {
            return 30 - this.gradeLevelSlots[gradeLevel].booked;
        }
        return 0;
    }

    bookSlot(studentName, gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel] &&
            this.gradeLevelSlots[gradeLevel].booked < 30 &&
            this.bookedSlots < this.maxSlots) {
            this.gradeLevelSlots[gradeLevel].booked++;
            this.bookedSlots++;
            this.gradeLevelSlots[gradeLevel].appointments.push({ studentName, gradeLevel });
            this.appointments.push(studentName);
            return true;
        }
        return false;
    }

    cancelSlot(studentName, gradeLevel) {
        if (this.gradeLevelSlots[gradeLevel] && this.gradeLevelSlots[gradeLevel].booked > 0) {
            this.gradeLevelSlots[gradeLevel].booked--;
            this.bookedSlots--;
            const gradeIndex = this.gradeLevelSlots[gradeLevel].appointments.findIndex(
                a => a.studentName === studentName
            );
            if (gradeIndex !== -1) this.gradeLevelSlots[gradeLevel].appointments.splice(gradeIndex, 1);
            const index = this.appointments.indexOf(studentName);
            if (index !== -1) this.appointments.splice(index, 1);
        }
    }
}

class Appointment {
    constructor(id, studentName, gradeLevel, course, date, time, address, contactNumber, idNumber) {
        this.appointmentId = id;
        this.studentName = studentName;
        this.gradeLevel = gradeLevel;
        this.course = course;
        this.date = date;
        this.time = time;
        this.address = address;
        this.contactNumber = contactNumber;
        this.idNumber = idNumber;
    }
}

class FacultyAccount {
    constructor(id, name, email, password) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.createdAt = new Date().toISOString();
    }
}

class StudentAccount {
    constructor(email, password) {
        this.email = email.toLowerCase().trim();
        this.password = password;
        this.createdAt = new Date().toISOString();
        this.hasActiveBooking = false;
    }
}

// ==================== CONSTANTS & DATA ====================

const gradeLevels = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

let courses = {
    "Information Technology": new Course("Information Technology", 480),
    "Information System": new Course("Information System", 480),
    "Computer Science": new Course("Computer Science", 480),
    "Industrial Technology": new Course("Industrial Technology", 480),
    "Civil Engineering": new Course("Civil Engineering", 480)
};

let dates = [
    "August 11, 2025",
    "August 12, 2025",
    "August 13, 2025",
    "August 14, 2025",
    "August 15, 2025"
];

let times = ["8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];

let appointments = {};
dates.forEach(date => {
    appointments[date] = {};
    times.forEach(time => {
        appointments[date][time] = new AppointmentSlot(120);
    });
});

let allAppointments = [];
let nextId = 1;
let facultyAccounts = [];
let nextFacultyId = 1;
let studentAccounts = [];

let currentMode = null;
let currentFacultyUser = null;
let currentStudentUser = null;

let currentBooking = {
    step: 1, name: '', gradeLevel: '', course: '', date: '', time: '',
    studentNumber: null, confirmDisabled: false,
    address: '', contactNumber: '', idNumber: ''
};

// ==================== HELPERS ====================

function isDateFullyBooked(date) {
    return times.every(time => appointments[date][time].availableSlots <= 0);
}

function showMessage(message, type) {
    document.querySelectorAll('.message').forEach(msg => msg.remove());
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    const icon = type === 'success' ? 'fa-check-circle'
        : type === 'error' ? 'fa-exclamation-circle'
        : type === 'warning' ? 'fa-exclamation-triangle'
        : 'fa-info-circle';
    messageDiv.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
    const currentSection = document.querySelector('.section:not(.hidden)');
    if (currentSection) currentSection.insertBefore(messageDiv, currentSection.firstChild);
    setTimeout(() => { if (messageDiv.parentNode) messageDiv.remove(); }, 5000);
}

// ==================== TOP USER BAR ====================

function updateTopUserBar() {
    const infoEl = document.getElementById('topUserInfo');
    if (!infoEl) return;

    if (currentMode === 'student') {
        infoEl.innerHTML = `<i class="fas fa-user-graduate"></i> Logged in as Student &nbsp;|&nbsp; <strong>${currentStudentUser ? currentStudentUser.email : ''}</strong>`;
    } else if (currentMode === 'faculty') {
        infoEl.innerHTML = `<i class="fas fa-chalkboard-teacher"></i> Logged in as Faculty &nbsp;|&nbsp; <strong>${currentFacultyUser ? toProperCase(currentFacultyUser.name) : ''}</strong>`;
    } else if (currentMode === 'admin') {
        infoEl.innerHTML = `<i class="fas fa-user-shield"></i> Logged in as <strong>Admin</strong>`;
    }
}

function handleLogout() {
    if (currentMode === 'student') {
        currentStudentUser = null;
    } else if (currentMode === 'faculty') {
        currentFacultyUser = null;
    }
    currentMode = null;
    showLanding();
    showMessage('Logged out successfully.', 'info');
}

// ==================== STUDENT AUTH ====================

function showStudentLoginPanel() {
    document.getElementById('studentModal').classList.add('active');
    showStudentLoginForm();
}

function closeStudentModal() {
    document.getElementById('studentModal').classList.remove('active');
}

function showStudentLoginForm() {
    document.getElementById('studentModalTitle').textContent = 'Student Login';
    document.getElementById('studentLoginForm').classList.remove('hidden');
    document.getElementById('studentRegisterForm').classList.add('hidden');
    document.getElementById('studentEmail').value = '';
    document.getElementById('studentPassword').value = '';
}

function showStudentRegister() {
    document.getElementById('studentModalTitle').textContent = 'Student Register';
    document.getElementById('studentLoginForm').classList.add('hidden');
    document.getElementById('studentRegisterForm').classList.remove('hidden');
    document.getElementById('regEmail').value = '';
    document.getElementById('regPassword').value = '';
    document.getElementById('regConfirmPassword').value = '';
}

function registerStudent() {
    const email = (document.getElementById('regEmail').value || '').trim().toLowerCase();
    const pass = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirmPassword').value;

    const modal = document.getElementById('studentModal');

    const showErr = (msg) => {
        let err = modal.querySelector('.modal-error');
        if (!err) {
            err = document.createElement('p');
            err.className = 'modal-error';
            err.style.cssText = 'color:#d22b4c; font-weight:600; margin-top:10px; font-size:0.95em;';
            modal.querySelector('#studentRegisterForm').appendChild(err);
        }
        err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
        setTimeout(() => { if (err.parentNode) err.remove(); }, 4000);
    };

    if (!email) { showErr('Please enter an email address.'); return; }
    if (!email.includes('@') || !email.includes('.')) { showErr('Please enter a valid email address.'); return; }
    if (!pass) { showErr('Please enter a password.'); return; }
    if (pass.length < 4) { showErr('Password must be at least 4 characters.'); return; }
    if (pass !== confirm) { showErr('Passwords do not match.'); return; }

    const exists = studentAccounts.find(s => s.email === email);
    if (exists) { showErr('This email is already registered. Please login instead.'); return; }

    const newStudent = new StudentAccount(email, pass);
    studentAccounts.push(newStudent);

    currentStudentUser = newStudent;
    currentMode = 'student';
    closeStudentModal();
    updateTopUserBar();
    showMainMenu();
    showMessage('Account created and logged in successfully! Welcome.', 'success');
}

function verifyStudentLogin() {
    const email = (document.getElementById('studentEmail').value || '').trim().toLowerCase();
    const pass = document.getElementById('studentPassword').value;

    const modal = document.getElementById('studentModal');
    const showErr = (msg) => {
        let err = modal.querySelector('.modal-error');
        if (!err) {
            err = document.createElement('p');
            err.className = 'modal-error';
            err.style.cssText = 'color:#d22b4c; font-weight:600; margin-top:10px; font-size:0.95em;';
            modal.querySelector('#studentLoginForm').appendChild(err);
        }
        err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
        setTimeout(() => { if (err.parentNode) err.remove(); }, 4000);
    };

    if (!email || !pass) { showErr('Please enter your email and password.'); return; }

    const student = studentAccounts.find(s => s.email === email && s.password === pass);
    if (!student) { showErr('Invalid email or password. Please try again.'); return; }

    currentStudentUser = student;
    currentMode = 'student';
    closeStudentModal();
    updateTopUserBar();
    showMainMenu();
    showMessage(`Welcome back! You are now logged in as a Student.`, 'success');
}

// ==================== FACULTY AUTH ====================

function showFacultyLogin() {
    document.getElementById('facultyEmail').value = '';
    document.getElementById('facultyPassword').value = '';
    document.getElementById('facultyModal').classList.add('active');
}

function closeFacultyModal() {
    document.getElementById('facultyModal').classList.remove('active');
}

function verifyFacultyLogin() {
    const email = (document.getElementById('facultyEmail').value || '').trim();
    const password = document.getElementById('facultyPassword').value;

    if (!email || !password) { showModalError('facultyModal', 'Please enter your email and password.'); return; }

    const faculty = facultyAccounts.find(f => f.email.toLowerCase() === email.toLowerCase() && f.password === password);

    if (faculty) {
        currentMode = 'faculty';
        currentFacultyUser = faculty;
        currentStudentUser = null;
        closeFacultyModal();
        updateTopUserBar();
        showMainMenu();
        showMessage(`Welcome ${toProperCase(faculty.name)}! Faculty mode activated.`, 'success');
    } else {
        showModalError('facultyModal', 'Invalid email or password. Please try again.');
    }
}

// ==================== ADMIN AUTH ====================

function showAdminLogin() {
    document.getElementById('adminPassword').value = '';
    document.getElementById('adminModal').classList.add('active');
}

function closeAdminModal() {
    document.getElementById('adminModal').classList.remove('active');
}

function verifyAdminPassword() {
    const password = document.getElementById('adminPassword').value;
    if (password === "ADMIN123") {
        currentMode = 'admin';
        currentFacultyUser = null;
        currentStudentUser = null;
        closeAdminModal();
        updateTopUserBar();
        showMainMenu();
        showMessage('Welcome Admin! Full authority activated.', 'success');
    } else {
        showModalError('adminModal', 'Incorrect admin password. Access denied.');
    }
}

function showModalError(modalId, msg) {
    const modal = document.getElementById(modalId);
    let errMsg = modal.querySelector('.modal-error');
    if (!errMsg) {
        errMsg = document.createElement('p');
        errMsg.className = 'modal-error';
        errMsg.style.cssText = 'color:#d22b4c; font-weight:600; margin-top:10px; font-size:0.95em;';
        modal.querySelector('.modal-content').appendChild(errMsg);
    }
    errMsg.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
    setTimeout(() => { if (errMsg.parentNode) errMsg.remove(); }, 4000);
}

// ==================== NAVIGATION ====================

function showLanding() {
    document.querySelectorAll('.section, .menu-section').forEach(s => s.classList.add('hidden'));
    document.getElementById('landingSection').classList.remove('hidden');
}

function showMainMenu() {
    document.querySelectorAll('.section').forEach(section => section.classList.add('hidden'));
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('landingSection').classList.add('hidden');

    document.querySelectorAll('.menu-btn').forEach(btn => btn.classList.add('hidden'));

    const modeIndicator = document.getElementById('userModeIndicator');

    if (currentMode === 'student') {
        document.querySelectorAll('.student-btn').forEach(btn => btn.classList.remove('hidden'));
        modeIndicator.className = 'user-mode student-mode';
        modeIndicator.innerHTML = `<i class="fas fa-user-graduate"></i> Student Mode — ${currentStudentUser ? currentStudentUser.email : ''}`;

    } else if (currentMode === 'faculty') {
        document.getElementById('viewAllBtn').classList.remove('hidden');
        modeIndicator.className = 'user-mode faculty-mode';
        modeIndicator.innerHTML = `<i class="fas fa-chalkboard-teacher"></i> Faculty Mode — ${currentFacultyUser ? toProperCase(currentFacultyUser.name) : ''}`;

    } else if (currentMode === 'admin') {
        document.getElementById('manageFacultyBtn').classList.remove('hidden');
        document.getElementById('manageAppointmentsBtn').classList.remove('hidden');
        document.getElementById('manageSystemBtn').classList.remove('hidden');
        modeIndicator.className = 'user-mode admin-mode';
        modeIndicator.innerHTML = `<i class="fas fa-user-shield"></i> Admin Mode (Full Authority)`;
    }

    updateTopUserBar();
}

// ==================== VIEW AVAILABLE SLOTS ====================

function showViewAvailableSlots() {
    if (!currentMode) { showMessage('Please log in first.', 'error'); return; }
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('viewSlotsSection').classList.remove('hidden');
    document.getElementById('availableSlotsContent').innerHTML = '';
    showGradeLevelSelection();
}

function showGradeLevelSelection() {
    let html = '<div class="grade-level-selection">';
    html += '<h3 class="grade-header"><i class="fas fa-graduation-cap"></i> SELECT YEAR LEVEL TO VIEW SLOTS:</h3>';
    html += '<div class="grade-level-buttons">';
    gradeLevels.forEach(grade => {
        html += `<button onclick="viewSlotsForGradeLevel('${grade}')" class="grade-btn">
            <i class="fas fa-user-graduate"></i> ${grade}
        </button>`;
    });
    html += '</div></div>';
    document.getElementById('availableSlotsContent').innerHTML = html;
}

function viewSlotsForGradeLevel(gradeLevel) {
    let html = `<div class="grade-level-view">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <h2 style="color:#d22b4c; margin:0; font-size:1.5em;"><i class="fas fa-user-graduate"></i> ${gradeLevel} SLOTS</h2>
            <button onclick="showGradeLevelSelection()" class="secondary-btn" style="width:auto; padding:10px 20px;">
                <i class="fas fa-arrow-left"></i> Back
            </button>
        </div>
        <div class="course-card">
            <div class="course-header"><i class="fas fa-book-open"></i> AVAILABLE COURSES FOR ${gradeLevel}</div>`;

    for (let [name, course] of Object.entries(courses)) {
        const available = course.getGradeLevelAvailableSlots(gradeLevel);
        const statusClass = available === 0 ? 'slot-full' : 'slot-available';
        html += `<div class="slot-info">
            <span><i class="fas fa-graduation-cap"></i> ${name}</span>
            <span class="${statusClass}">${available}/120 slots</span>
        </div>`;
    }
    html += '</div>';
    html += `<div class="course-header" style="margin-top:30px;"><i class="fas fa-clock"></i> TIME SLOTS FOR ${gradeLevel}</div>`;

    dates.forEach(date => {
        html += `<div class="date-card"><div class="date-header"><i class="fas fa-calendar-alt"></i> ${date}</div>`;
        times.forEach(time => {
            const available = appointments[date][time].getGradeLevelAvailableSlots(gradeLevel);
            const cls = available > 0 ? 'slot-available' : 'slot-full';
            const label = available > 0 ? `${available} slots` : 'FULL';
            html += `<div class="slot-info">
                <span><i class="fas fa-clock"></i> ${time}</span>
                <span class="${cls}">${label}</span>
            </div>`;
        });
        html += '</div>';
    });
    html += '</div>';
    document.getElementById('availableSlotsContent').innerHTML = html;
}

// ==================== BOOK APPOINTMENT ====================

function showBookAppointment() {
    if (!currentMode || currentMode !== 'student') {
        showMessage('Please log in as a Student to book appointments.', 'warning');
        return;
    }

    if (currentStudentUser && currentStudentUser.hasActiveBooking) {
        const existingAppt = allAppointments.find(a =>
            a.studentEmail && a.studentEmail === currentStudentUser.email
        );
        if (existingAppt) {
            // Hide main menu and show the book section
            document.getElementById('mainMenu').classList.add('hidden');
            document.getElementById('bookAppointmentSection').classList.remove('hidden');
            document.querySelectorAll('.message').forEach(msg => msg.remove());

            // Show existing appointment notification
            const idRow = (existingAppt.idNumber && existingAppt.idNumber !== 'N/A')
                ? `<div class="existing-appt-row"><i class="fas fa-id-card"></i><span>ID Number</span><strong>${existingAppt.idNumber}</strong></div>` : '';

            document.getElementById('bookingSteps').innerHTML = `
                <div class="existing-appt-banner">
                    <div class="existing-appt-icon-wrap">
                        <i class="fas fa-calendar-check existing-appt-icon"></i>
                    </div>
                    <div class="existing-appt-title">You Already Have an Appointment!</div>
                    <div class="existing-appt-subtitle">
                        Your account can only have <strong>one active booking</strong> at a time.<br>
                        Please cancel your current appointment before booking a new one.
                    </div>
                    <div class="existing-appt-card">
                        <div class="existing-appt-badge"><i class="fas fa-tag"></i> Booking ID: #${existingAppt.appointmentId}</div>
                        <div class="existing-appt-row"><i class="fas fa-user"></i><span>Student</span><strong>${toProperCase(existingAppt.studentName)}</strong></div>
                        <div class="existing-appt-row"><i class="fas fa-graduation-cap"></i><span>Year Level</span><strong>${existingAppt.gradeLevel}</strong></div>
                        ${idRow}
                        <div class="existing-appt-row"><i class="fas fa-book"></i><span>Course</span><strong>${existingAppt.course}</strong></div>
                        <div class="existing-appt-row"><i class="fas fa-calendar-alt"></i><span>Date</span><strong>${existingAppt.date}</strong></div>
                        <div class="existing-appt-row"><i class="fas fa-clock"></i><span>Time</span><strong>${existingAppt.time}</strong></div>
                    </div>
                    <div class="existing-appt-actions">
                        <button onclick="showCancelAppointment()" class="existing-appt-cancel-btn">
                            <i class="fas fa-times-circle"></i> Cancel Appointment
                        </button>
                        <button onclick="showAppointmentReceipt(allAppointments.find(a=>a.appointmentId===${existingAppt.appointmentId}))" class="existing-appt-receipt-btn">
                            <i class="fas fa-receipt"></i> View Receipt
                        </button>
                    </div>
                </div>`;
            return;
        } else {
            currentStudentUser.hasActiveBooking = false;
        }
    }

    // ... (rest of the original function continues unchanged)

    if (dates.every(isDateFullyBooked)) {
        showMessage('All dates are currently fully booked. Please check back later.', 'warning');
        return;
    }

    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('bookAppointmentSection').classList.remove('hidden');
    document.querySelectorAll('.message').forEach(msg => msg.remove());

    currentBooking = {
        step: 1, name: '', gradeLevel: '', course: '', date: '', time: '',
        studentNumber: null, confirmDisabled: false,
        address: '', contactNumber: '', idNumber: ''
    };
    showBookingStep1();
}

function showBookingStep1() {
    const html = `<div class="booking-container">
        <h3><i class="fas fa-user"></i> Step 1: Student Information</h3>
        <div class="form-group">
            <label>Full Name:</label>
            <input type="text" id="studentName" class="auto-upper" placeholder="E.G., JUAN DELA CRUZ" autocomplete="off">
        </div>
        <div class="form-group">
            <label>Home Address:</label>
            <input type="text" id="studentAddress" class="auto-upper" placeholder="E.G., BRGY. POBLACION, DAVAO CITY" autocomplete="off">
        </div>
        <div class="form-group">
            <label>Contact Number:</label>
            <input type="text" id="studentContact" placeholder="09XXXXXXXXX" autocomplete="off" maxlength="11">
        </div>
        <button onclick="submitStep1()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>
    </div>`;
    document.getElementById('bookingSteps').innerHTML = html;
    setupAutoUpper();
}

function submitStep1() {
    const name = (document.getElementById('studentName').value || '').trim().toUpperCase();
    const address = (document.getElementById('studentAddress').value || '').trim().toUpperCase();
    const contact = (document.getElementById('studentContact').value || '').trim();

    if (!name) { showMessage('Please enter your name.', 'error'); return; }
    if (!address) { showMessage('Please enter your home address.', 'error'); return; }
    if (!contact) { showMessage('Please enter your contact number.', 'error'); return; }
    if (!/^09\d{9}$/.test(contact)) { showMessage('Invalid contact number. Must start with 09 and be 11 digits.', 'error'); return; }

    currentBooking.name = name;
    currentBooking.address = address;
    currentBooking.contactNumber = contact;
    currentBooking.step = 2;
    showBookingStep2();
}

function showBookingStep2() {
    let html = '<div class="booking-container"><h3><i class="fas fa-graduation-cap"></i> Step 2: Select Year Level</h3><div class="grade-level-buttons">';
    gradeLevels.forEach(grade => {
        html += `<button onclick="selectGradeLevel('${grade}')" class="grade-btn"><i class="fas fa-user-graduate"></i> ${grade}</button>`;
    });
    html += '</div><button onclick="showBookingStep1()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button></div>';
    document.getElementById('bookingSteps').innerHTML = html;
}

function selectGradeLevel(gradeLevel) {
    currentBooking.gradeLevel = gradeLevel;
    currentBooking.step = 3;
    if (gradeLevel !== '1st Year') {
        showBookingStepIdNumber();
    } else {
        currentBooking.idNumber = 'N/A';
        showBookingStep3();
    }
}

function showBookingStepIdNumber() {
    const html = `<div class="booking-container">
        <h3><i class="fas fa-id-card"></i> Step 2B: Student ID Number</h3>
        <p style="color:#d98d57; margin-bottom:15px;"><i class="fas fa-info-circle"></i> Required for <strong>${currentBooking.gradeLevel}</strong> students.</p>
        <div class="form-group">
            <label>School ID Number:</label>
            <input type="text" id="studentIdNumber" class="auto-upper" placeholder="E.G., 2023-00123" autocomplete="off">
        </div>
        <button onclick="submitIdNumber()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>
        <button onclick="showBookingStep2()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>
    </div>`;
    document.getElementById('bookingSteps').innerHTML = html;
    setupAutoUpper();
}

function submitIdNumber() {
    const idNumber = (document.getElementById('studentIdNumber').value || '').trim().toUpperCase();
    if (!idNumber) { showMessage('Please enter your School ID Number.', 'error'); return; }
    currentBooking.idNumber = idNumber;
    showBookingStep3();
}

function showBookingStep3() {
    let html = '<div class="booking-container"><h3><i class="fas fa-book"></i> Step 3: Select Course</h3><div class="form-group"><label>Choose your course:</label><select id="course"><option value="">-- Select a course --</option>';
    for (let [name, course] of Object.entries(courses)) {
        const available = course.getGradeLevelAvailableSlots(currentBooking.gradeLevel);
        if (available > 0) html += `<option value="${name}">${name} (${available} slots available)</option>`;
    }
    html += '</select></div><button onclick="submitStep3()" class="primary-btn"><i class="fas fa-arrow-right"></i> Next</button>';
    if (currentBooking.gradeLevel !== '1st Year') {
        html += '<button onclick="showBookingStepIdNumber()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    } else {
        html += '<button onclick="showBookingStep2()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>';
    }
    html += '</div>';
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep3() {
    const course = document.getElementById('course').value;
    if (!course) { showMessage('Please select a course.', 'error'); return; }
    currentBooking.course = course;
    currentBooking.step = 4;
    showBookingStep4();
}

function showBookingStep4() {
    let html = '<div class="booking-container"><h3><i class="fas fa-calendar"></i> Step 4: Select Date</h3><div class="form-group"><label>Choose appointment date:</label><select id="date"><option value="">-- Select a date --</option>';
    let hasAvailableDate = false;
    dates.forEach((date, index) => {
        let hasAvailable = times.some(time => appointments[date][time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) > 0);
        if (hasAvailable) { hasAvailableDate = true; html += `<option value="${index}">${date}</option>`; }
    });
    html += '</select></div>';
    if (!hasAvailableDate) html += '<p class="message warning" style="margin-top:10px;"><i class="fas fa-exclamation-triangle"></i> No available dates for this grade level.</p>';
    html += `<button onclick="submitStep4()" class="primary-btn" ${!hasAvailableDate ? 'disabled' : ''}><i class="fas fa-arrow-right"></i> Next</button>`;
    html += '<button onclick="showBookingStep3()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button></div>';
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep4() {
    const dateSelect = document.getElementById('date');
    if (!dateSelect || !dateSelect.value) { showMessage('Please select a date.', 'error'); return; }
    currentBooking.date = dates[parseInt(dateSelect.value)];
    currentBooking.step = 5;
    showBookingStep5();
}

function showBookingStep5() {
    let html = '<div class="booking-container"><h3><i class="fas fa-clock"></i> Step 5: Select Time</h3><div class="form-group"><label>Choose appointment time:</label><select id="time"><option value="">-- Select a time --</option>';
    let hasAvailableTime = false;
    times.forEach(time => {
        const available = appointments[currentBooking.date][time].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
        if (available > 0) { hasAvailableTime = true; html += `<option value="${time}">${time} (${available} slots)</option>`; }
    });
    html += '</select></div>';
    if (!hasAvailableTime) html += '<p class="message warning" style="margin-top:10px;"><i class="fas fa-exclamation-triangle"></i> No available time slots for this date.</p>';
    html += `<button onclick="submitStep5()" class="primary-btn" ${!hasAvailableTime ? 'disabled' : ''}><i class="fas fa-arrow-right"></i> Next</button>`;
    html += '<button onclick="showBookingStep4()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button></div>';
    document.getElementById('bookingSteps').innerHTML = html;
}

function submitStep5() {
    const timeSelect = document.getElementById('time');
    if (!timeSelect || !timeSelect.value) { showMessage('Please select a time.', 'error'); return; }
    const time = timeSelect.value;
    if (appointments[currentBooking.date][time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) <= 0) {
        showMessage('This time slot is no longer available.', 'error');
        showBookingStep5();
        return;
    }
    currentBooking.time = time;
    showBookingSummary();
}

function showBookingSummary() {
    const courseAvailable = courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel) - 1;
    const timeAvailable = appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) - 1;
    const idRow = currentBooking.gradeLevel !== '1st Year'
        ? `<p><i class="fas fa-id-card"></i> <strong>ID Number:</strong> ${currentBooking.idNumber}</p>` : '';

    const html = `<div class="booking-container">
        <h3><i class="fas fa-check-circle"></i> Appointment Summary</h3>
        <div class="summary-card">
            <p><i class="fas fa-user"></i> <strong>Student:</strong> ${currentBooking.name}</p>
            <p><i class="fas fa-map-marker-alt"></i> <strong>Address:</strong> ${currentBooking.address}</p>
            <p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${currentBooking.contactNumber}</p>
            <p><i class="fas fa-graduation-cap"></i> <strong>Year Level:</strong> ${currentBooking.gradeLevel}</p>
            ${idRow}
            <p><i class="fas fa-book"></i> <strong>Course:</strong> ${currentBooking.course}</p>
            <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${currentBooking.date}</p>
            <p><i class="fas fa-clock"></i> <strong>Time:</strong> ${currentBooking.time}</p>
            <p><i class="fas fa-users"></i> <strong>Remaining course slots:</strong> ${courseAvailable}</p>
            <p><i class="fas fa-clock"></i> <strong>Remaining time slots:</strong> ${timeAvailable}</p>
        </div>
        <button onclick="confirmBooking()" class="primary-btn" ${currentBooking.confirmDisabled ? 'disabled' : ''}><i class="fas fa-check"></i> Confirm Booking</button>
        <button onclick="showBookingStep5()" class="secondary-btn"><i class="fas fa-arrow-left"></i> Back</button>
    </div>`;
    document.getElementById('bookingSteps').innerHTML = html;
}

function confirmBooking() {
    if (currentBooking.confirmDisabled) { showMessage('Booking already confirmed!', 'warning'); return; }

    if (currentStudentUser && currentStudentUser.hasActiveBooking) {
        showMessage('You already have an active appointment. Cancel it first.', 'error');
        return;
    }

    if (courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel) <= 0) {
        showMessage('No more slots available in this course.', 'error'); return;
    }
    if (appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel) <= 0) {
        showMessage('No more slots available for this time.', 'error'); return;
    }

    courses[currentBooking.course].bookSlot(currentBooking.name, currentBooking.gradeLevel, currentBooking.date, currentBooking.time);
    appointments[currentBooking.date][currentBooking.time].bookSlot(currentBooking.name, currentBooking.gradeLevel);

    const appointment = new Appointment(
        nextId++,
        currentBooking.name,
        currentBooking.gradeLevel,
        currentBooking.course,
        currentBooking.date,
        currentBooking.time,
        currentBooking.address,
        currentBooking.contactNumber,
        currentBooking.idNumber
    );
    appointment.studentEmail = currentStudentUser ? currentStudentUser.email : null;
    allAppointments.push(appointment);

    if (currentStudentUser) currentStudentUser.hasActiveBooking = true;

    currentBooking.confirmDisabled = true;
    document.querySelectorAll('.message').forEach(msg => msg.remove());
    showMessage(`✅ Booking confirmed! Your appointment ID is: ${appointment.appointmentId}`, 'success');

    updateBookingSummaryAfterConfirmation(appointment.appointmentId);
    showAppointmentReceipt(appointment);
}

function updateBookingSummaryAfterConfirmation(appointmentId) {
    const courseAvailable = courses[currentBooking.course].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
    const timeAvailable = appointments[currentBooking.date][currentBooking.time].getGradeLevelAvailableSlots(currentBooking.gradeLevel);
    const idRow = currentBooking.gradeLevel !== '1st Year'
        ? `<p><i class="fas fa-id-card"></i> <strong>ID Number:</strong> ${currentBooking.idNumber}</p>` : '';

    const html = `<div class="booking-container">
        <h3><i class="fas fa-check-circle"></i> Appointment Confirmed!</h3>
        <div class="summary-card">
            <p><i class="fas fa-user"></i> <strong>Student:</strong> ${currentBooking.name}</p>
            <p><i class="fas fa-map-marker-alt"></i> <strong>Address:</strong> ${currentBooking.address}</p>
            <p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${currentBooking.contactNumber}</p>
            <p><i class="fas fa-graduation-cap"></i> <strong>Year Level:</strong> ${currentBooking.gradeLevel}</p>
            ${idRow}
            <p><i class="fas fa-book"></i> <strong>Course:</strong> ${currentBooking.course}</p>
            <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${currentBooking.date}</p>
            <p><i class="fas fa-clock"></i> <strong>Time:</strong> ${currentBooking.time}</p>
            <p><i class="fas fa-receipt"></i> <strong>Booking ID:</strong> ${appointmentId}</p>
        </div>
        <button onclick="findAndShowReceipt(${appointmentId})" class="primary-btn"><i class="fas fa-receipt"></i> View Receipt</button>
        <button class="secondary-btn" disabled><i class="fas fa-check"></i> Already Confirmed</button>
    </div>`;
    document.getElementById('bookingSteps').innerHTML = html;
}

function findAndShowReceipt(appointmentId) {
    const appointment = allAppointments.find(a => a.appointmentId === appointmentId);
    if (appointment) showAppointmentReceipt(appointment);
    else showMessage('Receipt not found.', 'error');
}

function showAppointmentReceipt(appointment) {
    const currentDate = new Date();
    const formattedDate = currentDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const formattedTime = currentDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const idRow = (appointment.idNumber && appointment.idNumber !== 'N/A')
        ? `<p><i class="fas fa-id-card"></i> <strong>ID No.:</strong> ${appointment.idNumber}</p>` : '';

    const html = `
        <div class="receipt-container">
            <div class="receipt-header"><i class="fas fa-receipt"></i><h2>APPOINTMENT RECEIPT</h2></div>
            <div class="receipt-body">
                <div class="receipt-id-box"><i class="fas fa-tag"></i> ID: ${appointment.appointmentId}</div>
                <div class="receipt-info">
                    <p><i class="fas fa-user"></i> <strong>Student:</strong> ${toProperCase(appointment.studentName)}</p>
                    <p><i class="fas fa-map-marker-alt"></i> <strong>Address:</strong> ${toProperCase(appointment.address) || 'N/A'}</p>
                    <p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${appointment.contactNumber || 'N/A'}</p>
                    <p><i class="fas fa-graduation-cap"></i> <strong>Year:</strong> ${appointment.gradeLevel}</p>
                    ${idRow}
                    <p><i class="fas fa-book"></i> <strong>Course:</strong> ${appointment.course}</p>
                    <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${appointment.date}</p>
                    <p><i class="fas fa-clock"></i> <strong>Time:</strong> ${appointment.time}</p>
                </div>
                <div class="receipt-footer">
                    <p><i class="fas fa-check-circle"></i> Official Appointment Receipt</p>
                    <p><i class="fas fa-id-card"></i> Present this to faculty</p>
                </div>
                <div class="receipt-date"><i class="fas fa-print"></i> Printed: ${formattedDate} ${formattedTime}</div>
                <div class="receipt-note"><i class="fas fa-info-circle"></i> <strong>Note:</strong> Keep ID for cancellation</div>
                <button onclick="printReceipt()" class="print-receipt-btn"><i class="fas fa-print"></i> PRINT</button>
            </div>
        </div>`;

    document.getElementById('receiptContent').innerHTML = html;
    document.getElementById('receiptModal').classList.add('active');
}

function closeReceiptModal() {
    document.getElementById('receiptModal').classList.remove('active');
}

function printReceipt() {
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`<html><head><title>Appointment Receipt</title>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; max-width: 400px; margin: 0 auto; text-align: center; }
            .receipt-container { border: 3px solid #d22b4c; border-radius: 10px; overflow: hidden; }
            .receipt-header { background: linear-gradient(135deg, #d22b4c 0%, #d98d57 100%); color: white; padding: 20px 15px; }
            .receipt-header i { font-size: 2.5em; }
            .receipt-header h2 { color: white; margin: 5px 0 0; }
            .receipt-body { padding: 25px 20px; background: white; }
            .receipt-id-box { background: linear-gradient(135deg, #65b7cf 0%, #d22b4c 100%); color: white; padding: 15px; border-radius: 8px; margin: 0 0 20px; font-weight: bold; }
            .receipt-info { background: #f8f9fa; border-left: 5px solid #d22b4c; padding: 15px; text-align: left; margin-bottom: 20px; }
            .receipt-info p { margin: 8px 0; }
            .receipt-footer { text-align: center; padding: 15px 0; border-top: 2px dashed #d22b4c; border-bottom: 2px dashed #d22b4c; }
            .receipt-date { text-align: center; color: #666; font-size: 0.85em; margin: 15px 0; }
            .receipt-note { text-align: center; margin: 15px 0; padding: 10px; background: #fff3cd; border-radius: 5px; }
            .print-receipt-btn { display: none; }
        </style></head><body>${receiptContent}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
}

// ==================== CANCEL APPOINTMENT ====================

function showCancelAppointment() {
    if (!currentMode || currentMode !== 'student') {
        showMessage('Please log in as a Student to cancel appointments.', 'warning');
        return;
    }

    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('cancelAppointmentSection').classList.remove('hidden');

    const studentAppts = allAppointments.filter(a =>
        a.studentEmail && a.studentEmail === currentStudentUser.email
    );

    let html = '';
    if (studentAppts.length === 0) {
        html = `<div class="message info"><i class="fas fa-info-circle"></i> You have no active appointments.</div>`;
    } else {
        html = '<div class="appointments-list"><h3><i class="fas fa-calendar-check"></i> Your Appointments:</h3>';
        studentAppts.forEach(appt => {
            html += `<div class="slot-info" style="flex-wrap:wrap; gap:10px;">
                <span>
                    <i class="fas fa-tag"></i> <strong>ID: ${appt.appointmentId}</strong><br>
                    <strong>${toProperCase(appt.studentName)}</strong> — ${appt.gradeLevel}<br>
                    ${appt.course}<br>
                    ${appt.date} at ${appt.time}
                </span>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button onclick="viewReceipt(${appt.appointmentId})" class="primary-btn" style="padding:10px 15px;">
                        <i class="fas fa-receipt"></i> Receipt
                    </button>
                    <button onclick="cancelAppointment(${appt.appointmentId})" class="secondary-btn" style="padding:10px 15px;">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>`;
        });
        html += '</div>';
    }
    document.getElementById('cancelContent').innerHTML = html;
}

function viewReceipt(appointmentId) {
    const appointment = allAppointments.find(a => a.appointmentId === appointmentId);
    if (appointment) showAppointmentReceipt(appointment);
    else showMessage('Receipt not found.', 'error');
}

function cancelAppointment(id) {
    const appt = allAppointments.find(a => a.appointmentId === id);
    if (!appt) { showMessage('Appointment not found.', 'error'); return; }

    if (confirm(`Cancel appointment for ${toProperCase(appt.course)} on ${appt.date} at ${appt.time}?`)) {
        courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
        appointments[appt.date][appt.time].cancelSlot(appt.studentName, appt.gradeLevel);
        allAppointments = allAppointments.filter(a => a.appointmentId !== id);

        if (currentStudentUser) currentStudentUser.hasActiveBooking = false;

        showMessage('Appointment cancelled successfully! You may now book a new appointment.', 'success');
        showCancelAppointment();
    }
}

// ==================== VIEW ALL APPOINTMENTS (FACULTY) ====================

function showViewAllAppointments() {
    if (currentMode !== 'faculty' && currentMode !== 'admin') {
        showMessage('This section is for faculty and admin only.', 'error');
        return;
    }
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('viewAllAppointmentsSection').classList.remove('hidden');
    renderViewAllCourseSelection();
}

function renderViewAllCourseSelection() {
    let html = `<div>
        <p style="color:#65b7cf; font-size:0.95em; margin-bottom:18px;">
            <i class="fas fa-info-circle"></i> Total appointments: <strong>${allAppointments.length}</strong>
        </p>
        <h3 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-book-open"></i> SELECT COURSE</h3>
        <div class="course-buttons" style="margin-bottom:25px;">`;

    for (let courseName in courses) {
        const total = allAppointments.filter(a => a.course === courseName).length;
        html += `<button onclick="renderViewAllGradeSelection('${courseName}')" class="course-stat-btn" style="position:relative; text-align:left; padding:18px 20px; flex-direction:column; gap:6px; align-items:flex-start;">
            <span><i class="fas fa-graduation-cap"></i> ${courseName}</span>
            <small><i class="fas fa-users"></i> ${total} student${total !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:10px; right:14px; background:${total > 0 ? '#d22b4c' : '#aaa'}; color:white; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9em;">${total}</span>
        </button>`;
    }

    html += `</div>
        <div class="summary-stats">
            <div class="stat-box">
                <h4><i class="fas fa-users"></i> By Year Level</h4>`;
    gradeLevels.forEach(grade => {
        const count = allAppointments.filter(a => a.gradeLevel === grade).length;
        html += `<p style="display:flex; justify-content:space-between;"><span>${grade}</span><strong>${count}</strong></p>`;
    });
    html += `</div><div class="stat-box"><h4><i class="fas fa-calendar-alt"></i> By Date</h4>`;
    dates.forEach(date => {
        const count = allAppointments.filter(a => a.date === date).length;
        html += `<p style="display:flex; justify-content:space-between;"><span>${date.replace(', 2025', '')}</span><strong>${count}</strong></p>`;
    });
    html += `</div></div></div>`;

    document.getElementById('allAppointmentsContent').innerHTML = html;
}

function renderViewAllGradeSelection(courseName) {
    const courseTotal = allAppointments.filter(a => a.course === courseName).length;
    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0; font-size:1.3em;"><i class="fas fa-book"></i> ${courseName}</h3>
                <p style="color:#65b7cf; margin:4px 0 0; font-size:0.9em;"><i class="fas fa-users"></i> ${courseTotal} total appointment${courseTotal !== 1 ? 's' : ''}</p>
            </div>
            <button onclick="renderViewAllCourseSelection()" class="secondary-btn" style="padding:10px 18px; font-size:0.95em;"><i class="fas fa-arrow-left"></i> Back to Courses</button>
        </div>
        <h4 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-user-graduate"></i> SELECT YEAR LEVEL:</h4>
        <div class="grade-level-buttons" style="margin-bottom:25px;">`;

    gradeLevels.forEach(grade => {
        const count = allAppointments.filter(a => a.course === courseName && a.gradeLevel === grade).length;
        html += `<button onclick="renderViewAllDateSelection('${courseName}','${grade}')" class="grade-btn" style="flex-direction:column; gap:5px; position:relative; padding:18px 15px;">
            <span><i class="fas fa-user-graduate"></i> ${grade}</span>
            <small>${count} student${count !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:8px; right:10px; background:rgba(255,255,255,0.9); color:#d22b4c; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85em;">${count}</span>
        </button>`;
    });

    html += `</div></div>`;
    document.getElementById('allAppointmentsContent').innerHTML = html;
}

function renderViewAllDateSelection(courseName, gradeLevel) {
    const filtered = allAppointments.filter(a => a.course === courseName && a.gradeLevel === gradeLevel);
    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0; font-size:1.25em;"><i class="fas fa-calendar-alt"></i> ${courseName} — ${gradeLevel}</h3>
                <p style="color:#65b7cf; margin:4px 0 0; font-size:0.9em;"><i class="fas fa-users"></i> ${filtered.length} total appointment${filtered.length !== 1 ? 's' : ''}</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button onclick="renderViewAllGradeSelection('${courseName}')" class="secondary-btn" style="padding:10px 15px; font-size:0.9em;"><i class="fas fa-arrow-left"></i> Back</button>
                <button onclick="renderViewAllCourseSelection()" class="secondary-btn" style="padding:10px 15px; font-size:0.9em; background:linear-gradient(135deg,#2c3e50,#1a252f);"><i class="fas fa-th-large"></i> All Courses</button>
            </div>
        </div>
        <h4 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-calendar-day"></i> SELECT DATE:</h4>
        <div class="grade-level-buttons" style="margin-bottom:25px;">`;

    dates.forEach(date => {
        const count = filtered.filter(a => a.date === date).length;
        const shortDate = date.replace(', 2025', '');
        html += `<button onclick="renderViewAllAppointmentTable('${courseName}','${gradeLevel}','${date}')" class="grade-btn" style="flex-direction:column; gap:5px; position:relative; padding:18px 12px;">
            <span style="font-size:0.95em;"><i class="fas fa-calendar-alt"></i> ${shortDate}</span>
            <small>${count} appointment${count !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:8px; right:10px; background:rgba(255,255,255,0.9); color:#d22b4c; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85em;">${count}</span>
        </button>`;
    });

    html += `</div></div>`;
    document.getElementById('allAppointmentsContent').innerHTML = html;
}

function renderViewAllAppointmentTable(courseName, gradeLevel, selectedDate) {
    const filtered = allAppointments
        .filter(a => a.course === courseName && a.gradeLevel === gradeLevel && a.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time));

    const shortDate = selectedDate.replace(', 2025', '');

    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0; font-size:1.2em;"><i class="fas fa-list-alt"></i> ${courseName} | ${gradeLevel} | ${shortDate}</h3>
                <p style="color:#65b7cf; margin:4px 0 0; font-size:0.9em;"><i class="fas fa-users"></i> ${filtered.length} appointment${filtered.length !== 1 ? 's' : ''}</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button onclick="renderViewAllDateSelection('${courseName}','${gradeLevel}')" class="secondary-btn" style="padding:10px 15px; font-size:0.9em;"><i class="fas fa-arrow-left"></i> Back to Dates</button>
                <button onclick="renderViewAllCourseSelection()" class="secondary-btn" style="padding:10px 15px; font-size:0.9em; background:linear-gradient(135deg,#2c3e50,#1a252f);"><i class="fas fa-th-large"></i> All Courses</button>
            </div>
        </div>`;

    if (filtered.length === 0) {
        html += `<div class="message info"><i class="fas fa-info-circle"></i> No appointments for this selection.</div>`;
    } else {
        html += `<div style="overflow-x:auto;">
        <table class="appointments-table" style="margin-top:0;">
            <thead><tr>
                <th>ID</th><th>Student Name</th><th>Contact No.</th>
                <th>Address</th><th>ID Number</th><th>Time</th><th>Actions</th>
            </tr></thead>
            <tbody>`;

        filtered.forEach(appt => {
            const idNum = (appt.idNumber && appt.idNumber !== 'N/A') ? appt.idNumber : '<em style="color:#aaa;">N/A</em>';
            const canEdit = currentMode === 'faculty' || currentMode === 'admin';
            html += `<tr>
                <td><strong>#${appt.appointmentId}</strong></td>
                <td><i class="fas fa-user" style="color:#65b7cf;"></i> ${toProperCase(appt.studentName)}</td>
                <td><i class="fas fa-phone" style="color:#d98d57;"></i> ${appt.contactNumber || 'N/A'}</td>
                <td style="font-size:0.9em;">${toProperCase(appt.address) || 'N/A'}</td>
                <td>${idNum}</td>
                <td><i class="fas fa-clock" style="color:#65b7cf;"></i> ${appt.time}</td>
                <td>
                    ${canEdit ? `
                    <button onclick="openEditAppointmentModal(${appt.appointmentId})" class="edit-btn" style="margin-right:5px; padding:8px 12px; font-size:0.85em;"><i class="fas fa-edit"></i> Edit</button>
                    <button onclick="facultyDeleteAppointment(${appt.appointmentId},'${courseName}','${gradeLevel}','${selectedDate}')" class="delete-btn" style="padding:8px 12px; font-size:0.85em;"><i class="fas fa-trash"></i> Remove</button>
                    ` : '—'}
                </td>
            </tr>`;
        });

        html += `</tbody></table></div>`;
    }

    html += `</div>`;
    document.getElementById('allAppointmentsContent').innerHTML = html;
}

function openEditAppointmentModal(id) {
    const appt = allAppointments.find(a => a.appointmentId === id);
    if (!appt) return;

    document.getElementById('editApptId').value = id;
    document.getElementById('editApptName').value = appt.studentName;
    document.getElementById('editApptAddress').value = appt.address || '';
    document.getElementById('editApptContact').value = appt.contactNumber || '';
    document.getElementById('editApptGrade').value = appt.gradeLevel;
    document.getElementById('editApptIdNumber').value = appt.idNumber || '';

    const courseSelect = document.getElementById('editApptCourse');
    courseSelect.innerHTML = '';
    for (let name in courses) {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        if (name === appt.course) opt.selected = true;
        courseSelect.appendChild(opt);
    }

    const dateSelect = document.getElementById('editApptDate');
    dateSelect.innerHTML = '';
    dates.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d;
        opt.textContent = d;
        if (d === appt.date) opt.selected = true;
        dateSelect.appendChild(opt);
    });

    const timeSelect = document.getElementById('editApptTime');
    timeSelect.innerHTML = '';
    times.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        if (t === appt.time) opt.selected = true;
        timeSelect.appendChild(opt);
    });

    document.getElementById('editApptMsg').innerHTML = '';
    document.getElementById('editAppointmentModal').classList.add('active');
    setupAutoUpper();
}

function closeEditAppointmentModal() {
    document.getElementById('editAppointmentModal').classList.remove('active');
}

function saveEditAppointment() {
    const id = parseInt(document.getElementById('editApptId').value);
    const appt = allAppointments.find(a => a.appointmentId === id);
    if (!appt) return;

    const newName = (document.getElementById('editApptName').value || '').trim().toUpperCase();
    const newAddress = (document.getElementById('editApptAddress').value || '').trim().toUpperCase();
    const newContact = (document.getElementById('editApptContact').value || '').trim();
    const newGrade = document.getElementById('editApptGrade').value;
    const newIdNumber = (document.getElementById('editApptIdNumber').value || '').trim().toUpperCase();
    const newCourse = document.getElementById('editApptCourse').value;
    const newDate = document.getElementById('editApptDate').value;
    const newTime = document.getElementById('editApptTime').value;
    const msgEl = document.getElementById('editApptMsg');

    const showErr = (msg) => {
        msgEl.innerHTML = `<p style="color:#d22b4c; font-weight:600;"><i class="fas fa-exclamation-circle"></i> ${msg}</p>`;
    };

    if (!newName) { showErr('Name cannot be empty.'); return; }
    if (!newContact || !/^09\d{9}$/.test(newContact)) { showErr('Invalid contact number. Must start with 09 and be 11 digits.'); return; }

    courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
    appointments[appt.date][appt.time].cancelSlot(appt.studentName, appt.gradeLevel);

    appt.studentName = newName;
    appt.address = newAddress;
    appt.contactNumber = newContact;
    appt.gradeLevel = newGrade;
    appt.idNumber = newIdNumber || 'N/A';
    appt.course = newCourse;
    appt.date = newDate;
    appt.time = newTime;

    courses[newCourse].bookSlot(newName, newGrade, newDate, newTime);
    appointments[newDate][newTime].bookSlot(newName, newGrade);

    closeEditAppointmentModal();
    showMessage('Appointment updated successfully!', 'success');
    renderViewAllCourseSelection();
}

function facultyDeleteAppointment(id, courseName, gradeLevel, date) {
    const appt = allAppointments.find(a => a.appointmentId === id);
    if (!appt) return;
    if (confirm(`Remove appointment #${id} for ${toProperCase(appt.studentName)}?`)) {
        courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
        appointments[appt.date][appt.time].cancelSlot(appt.studentName, appt.gradeLevel);

        if (appt.studentEmail) {
            const student = studentAccounts.find(s => s.email === appt.studentEmail);
            if (student) student.hasActiveBooking = false;
        }

        allAppointments = allAppointments.filter(a => a.appointmentId !== id);
        showMessage('Appointment removed successfully!', 'success');
        renderViewAllAppointmentTable(courseName, gradeLevel, date);
    }
}

// ==================== ADMIN: MANAGE FACULTY ACCOUNTS ====================

function showManageFaculty() {
    if (currentMode !== 'admin') { showMessage('Admin access required.', 'error'); return; }
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('manageFacultySection').classList.remove('hidden');
    renderManageFacultyContent();
}

function renderManageFacultyContent() {
    let html = `
    <div class="settings-card">
        <h3><i class="fas fa-user-plus"></i> CREATE NEW FACULTY ACCOUNT</h3>
        <div class="form-group">
            <label>Full Name:</label>
            <input type="text" id="newFacultyName" class="auto-upper" placeholder="E.G., FARHANA A. TONONG" autocomplete="off">
        </div>
        <div class="form-group">
            <label>Email Address:</label>
            <input type="email" id="newFacultyEmail" placeholder="faculty@email.com" autocomplete="off" style="text-transform:none;">
        </div>
        <div class="form-group">
            <label>Password:</label>
            <div style="position:relative;">
                <input type="password" id="newFacultyPassword" placeholder="Minimum 4 characters" autocomplete="new-password">
                <button type="button" onclick="togglePasswordVisibility('newFacultyPassword', this)"
                    style="position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#65b7cf; font-size:1.1em;">
                    <i class="fas fa-eye"></i>
                </button>
            </div>
        </div>
        <button onclick="createFacultyAccount()" class="primary-btn"><i class="fas fa-save"></i> Create Account</button>
        <div id="facultyFormMessage" style="margin-top:10px;"></div>
    </div>

    <div class="settings-card">
        <h3><i class="fas fa-users"></i> FACULTY ACCOUNTS LIST</h3>`;

    if (facultyAccounts.length === 0) {
        html += '<div class="message info" style="margin:0;"><i class="fas fa-info-circle"></i> No faculty accounts created yet.</div>';
    } else {
        html += `<p style="color:#65b7cf; margin-bottom:15px; font-size:0.95em;"><i class="fas fa-info-circle"></i> Total: <strong>${facultyAccounts.length}</strong></p>`;
        facultyAccounts.forEach(faculty => {
            html += `<div class="faculty-card" id="faculty-card-${faculty.id}">
                <div class="faculty-info">
                    <h4><i class="fas fa-user-tie"></i> ${toProperCase(faculty.name)}</h4>
                    <p><i class="fas fa-envelope"></i> ${faculty.email}</p>
                    <p><small><i class="fas fa-calendar-alt"></i> Created: ${new Date(faculty.createdAt).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' })}</small></p>
                </div>
                <div class="faculty-actions">
                    <button onclick="openEditFacultyModal(${faculty.id})" class="edit-btn"><i class="fas fa-edit"></i> Edit</button>
                    <button onclick="deleteFacultyAccount(${faculty.id})" class="delete-btn"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>`;
        });
    }

    html += `</div>

    <div id="editFacultyModal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%;
        background:rgba(0,0,0,0.7); z-index:3000; justify-content:center; align-items:center; backdrop-filter:blur(5px);">
        <div style="background:linear-gradient(135deg,#faf8fa 0%,#e0f0f5 100%); padding:40px; border-radius:25px;
            width:90%; max-width:480px; position:relative; border:3px solid #d22b4c; box-shadow:0 30px 60px rgba(0,0,0,0.4); max-height:90vh; overflow-y:auto;">
            <button onclick="closeEditFacultyModal()" style="position:absolute; right:15px; top:10px; background:none; border:none;
                font-size:2em; color:#d22b4c; cursor:pointer;">&times;</button>
            <h3 style="color:#d22b4c; margin-bottom:25px; font-size:1.6em;"><i class="fas fa-user-edit"></i> Edit Faculty Account</h3>
            <input type="hidden" id="editFacultyId">
            <div class="form-group">
                <label>Full Name:</label>
                <input type="text" id="editFacultyName" class="auto-upper" autocomplete="off">
            </div>
            <div class="form-group">
                <label>Email Address:</label>
                <input type="email" id="editFacultyEmail" autocomplete="off" style="text-transform:none;">
            </div>
            <div class="form-group">
                <label>New Password: <small style="color:#d98d57;">(leave blank to keep current)</small></label>
                <div style="position:relative;">
                    <input type="password" id="editFacultyPassword" placeholder="Leave blank to keep current" autocomplete="new-password">
                    <button type="button" onclick="togglePasswordVisibility('editFacultyPassword', this)"
                        style="position:absolute; right:12px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:#65b7cf; font-size:1.1em;">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </div>
            <div id="editFacultyMessage" style="margin-bottom:10px;"></div>
            <button onclick="saveEditFacultyAccount()" class="primary-btn"><i class="fas fa-save"></i> Save Changes</button>
            <button onclick="closeEditFacultyModal()" class="secondary-btn"><i class="fas fa-times"></i> Cancel</button>
        </div>
    </div>`;

    document.getElementById('manageFacultyContent').innerHTML = html;
    setupAutoUpper();
}

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') { input.type = 'text'; btn.innerHTML = '<i class="fas fa-eye-slash"></i>'; }
    else { input.type = 'password'; btn.innerHTML = '<i class="fas fa-eye"></i>'; }
}

function createFacultyAccount() {
    const name = ((document.getElementById('newFacultyName').value || '').trim()).toUpperCase();
    const email = (document.getElementById('newFacultyEmail').value || '').trim().toLowerCase();
    const password = document.getElementById('newFacultyPassword').value;
    const msgEl = document.getElementById('facultyFormMessage');

    const showFormMsg = (msg, color) => {
        if (msgEl) {
            msgEl.innerHTML = `<p style="color:${color}; font-weight:600;"><i class="fas fa-exclamation-circle"></i> ${msg}</p>`;
            setTimeout(() => { if (msgEl) msgEl.innerHTML = ''; }, 4000);
        }
    };

    if (!name) { showFormMsg('Please enter the faculty name.', '#d22b4c'); return; }
    if (!email) { showFormMsg('Please enter the email address.', '#d22b4c'); return; }
    if (!email.includes('@') || !email.includes('.')) { showFormMsg('Please enter a valid email address.', '#d22b4c'); return; }
    if (!password) { showFormMsg('Please enter a password.', '#d22b4c'); return; }
    if (password.length < 4) { showFormMsg('Password must be at least 4 characters.', '#d22b4c'); return; }

    if (facultyAccounts.some(f => f.email.toLowerCase() === email)) { showFormMsg('This email is already in use.', '#d22b4c'); return; }

    facultyAccounts.push(new FacultyAccount(nextFacultyId++, name, email, password));
    renderManageFacultyContent();
    const msg = document.getElementById('facultyFormMessage');
    if (msg) {
        msg.innerHTML = `<p style="color:#2ecc71; font-weight:600;"><i class="fas fa-check-circle"></i> Account for <strong>${toProperCase(name)}</strong> created!</p>`;
        setTimeout(() => { if (msg) msg.innerHTML = ''; }, 5000);
    }
}

function openEditFacultyModal(id) {
    const faculty = facultyAccounts.find(f => f.id === id);
    if (!faculty) return;
    document.getElementById('editFacultyId').value = id;
    document.getElementById('editFacultyName').value = faculty.name;
    document.getElementById('editFacultyEmail').value = faculty.email;
    document.getElementById('editFacultyPassword').value = '';
    document.getElementById('editFacultyMessage').innerHTML = '';
    document.getElementById('editFacultyModal').style.display = 'flex';
    setupAutoUpper();
}

function closeEditFacultyModal() {
    const modal = document.getElementById('editFacultyModal');
    if (modal) modal.style.display = 'none';
}

function saveEditFacultyAccount() {
    const id = parseInt(document.getElementById('editFacultyId').value);
    const newName = (document.getElementById('editFacultyName').value || '').trim().toUpperCase();
    const newEmail = (document.getElementById('editFacultyEmail').value || '').trim().toLowerCase();
    const newPassword = document.getElementById('editFacultyPassword').value;
    const msgEl = document.getElementById('editFacultyMessage');

    const showEditMsg = (msg, color) => {
        msgEl.innerHTML = `<p style="color:${color}; font-weight:600; margin:0;"><i class="fas fa-exclamation-circle"></i> ${msg}</p>`;
        setTimeout(() => { if (msgEl) msgEl.innerHTML = ''; }, 4000);
    };

    if (!newName) { showEditMsg('Name cannot be empty.', '#d22b4c'); return; }
    if (!newEmail || !newEmail.includes('@') || !newEmail.includes('.')) { showEditMsg('Please enter a valid email.', '#d22b4c'); return; }
    if (facultyAccounts.some(f => f.email.toLowerCase() === newEmail && f.id !== id)) { showEditMsg('Email already used by another account.', '#d22b4c'); return; }
    if (newPassword && newPassword.length < 4) { showEditMsg('Password must be at least 4 characters.', '#d22b4c'); return; }

    const faculty = facultyAccounts.find(f => f.id === id);
    if (!faculty) { showEditMsg('Account not found.', '#d22b4c'); return; }

    faculty.name = newName;
    faculty.email = newEmail;
    if (newPassword) faculty.password = newPassword;

    closeEditFacultyModal();
    renderManageFacultyContent();
    const msg = document.getElementById('facultyFormMessage');
    if (msg) {
        msg.innerHTML = `<p style="color:#2ecc71; font-weight:600;"><i class="fas fa-check-circle"></i> Account updated for <strong>${toProperCase(newName)}</strong>!</p>`;
        setTimeout(() => { if (msg) msg.innerHTML = ''; }, 5000);
    }
}

function deleteFacultyAccount(id) {
    const faculty = facultyAccounts.find(f => f.id === id);
    if (!faculty) return;
    if (confirm(`Delete account of "${toProperCase(faculty.name)}"? This cannot be undone.`)) {
        facultyAccounts = facultyAccounts.filter(f => f.id !== id);
        renderManageFacultyContent();
        const msg = document.getElementById('facultyFormMessage');
        if (msg) {
            msg.innerHTML = `<p style="color:#d98d57; font-weight:600;"><i class="fas fa-check-circle"></i> Account of <strong>${toProperCase(faculty.name)}</strong> deleted.</p>`;
            setTimeout(() => { if (msg) msg.innerHTML = ''; }, 5000);
        }
    }
}

// ==================== ADMIN: MANAGE APPOINTMENTS ====================

function showAdminManageAppointments() {
    if (currentMode !== 'admin') { showMessage('Admin access required.', 'error'); return; }
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('adminManageAppointmentsSection').classList.remove('hidden');
    renderAdminAppointmentCourseSelection();
}

function renderAdminAppointmentCourseSelection() {
    let html = `<div>
        <p style="color:#65b7cf; font-size:0.95em; margin-bottom:18px;"><i class="fas fa-info-circle"></i> Total appointments: <strong>${allAppointments.length}</strong></p>
        <h3 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-book-open"></i> SELECT COURSE</h3>
        <div class="course-buttons" style="margin-bottom:25px;">`;

    for (let courseName in courses) {
        const total = allAppointments.filter(a => a.course === courseName).length;
        html += `<button onclick="renderAdminAppointmentGradeSelection('${courseName}')" class="course-stat-btn" style="position:relative; flex-direction:column; align-items:flex-start; gap:6px; padding:18px 20px;">
            <span><i class="fas fa-graduation-cap"></i> ${courseName}</span>
            <small><i class="fas fa-users"></i> ${total} student${total !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:10px; right:14px; background:${total > 0 ? '#d22b4c' : '#aaa'}; color:white; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.9em;">${total}</span>
        </button>`;
    }
    html += `</div></div>`;
    document.getElementById('adminManageAppointmentsContent').innerHTML = html;
}

function renderAdminAppointmentGradeSelection(courseName) {
    const courseTotal = allAppointments.filter(a => a.course === courseName).length;
    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0;">${courseName}</h3>
                <p style="color:#65b7cf; font-size:0.9em;">${courseTotal} appointment${courseTotal !== 1 ? 's' : ''}</p>
            </div>
            <button onclick="renderAdminAppointmentCourseSelection()" class="secondary-btn" style="padding:10px 15px; font-size:0.9em;"><i class="fas fa-arrow-left"></i> Back</button>
        </div>
        <h4 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-user-graduate"></i> SELECT YEAR LEVEL</h4>
        <div class="grade-level-buttons">`;

    gradeLevels.forEach(grade => {
        const count = allAppointments.filter(a => a.course === courseName && a.gradeLevel === grade).length;
        html += `<button onclick="renderAdminAppointmentDateSelection('${courseName}','${grade}')" class="grade-btn" style="flex-direction:column; gap:5px; position:relative; padding:18px 15px;">
            <span><i class="fas fa-user-graduate"></i> ${grade}</span>
            <small>${count} student${count !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:8px; right:10px; background:rgba(255,255,255,0.9); color:#d22b4c; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85em;">${count}</span>
        </button>`;
    });

    html += `</div></div>`;
    document.getElementById('adminManageAppointmentsContent').innerHTML = html;
}

function renderAdminAppointmentDateSelection(courseName, gradeLevel) {
    const filtered = allAppointments.filter(a => a.course === courseName && a.gradeLevel === gradeLevel);
    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0;">${courseName} — ${gradeLevel}</h3>
                <p style="color:#65b7cf; font-size:0.9em;">${filtered.length} appointment${filtered.length !== 1 ? 's' : ''}</p>
            </div>
            <div style="display:flex; gap:8px;">
                <button onclick="renderAdminAppointmentGradeSelection('${courseName}')" class="secondary-btn" style="padding:10px 15px; font-size:0.9em;"><i class="fas fa-arrow-left"></i> Back</button>
                <button onclick="renderAdminAppointmentCourseSelection()" class="secondary-btn" style="padding:10px 15px; font-size:0.9em; background:linear-gradient(135deg,#2c3e50,#1a252f);"><i class="fas fa-th-large"></i> All Courses</button>
            </div>
        </div>
        <h4 style="color:#d22b4c; margin-bottom:14px;"><i class="fas fa-calendar-day"></i> SELECT DATE</h4>
        <div class="grade-level-buttons">`;

    dates.forEach(date => {
        const count = filtered.filter(a => a.date === date).length;
        const shortDate = date.replace(', 2025', '');
        html += `<button onclick="renderAdminAppointmentTable('${courseName}','${gradeLevel}','${date}')" class="grade-btn" style="flex-direction:column; gap:5px; position:relative; padding:18px 12px;">
            <span style="font-size:0.95em;"><i class="fas fa-calendar-alt"></i> ${shortDate}</span>
            <small>${count} appointment${count !== 1 ? 's' : ''}</small>
            <span style="position:absolute; top:8px; right:10px; background:rgba(255,255,255,0.9); color:#d22b4c; border-radius:50%; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85em;">${count}</span>
        </button>`;
    });

    html += `</div></div>`;
    document.getElementById('adminManageAppointmentsContent').innerHTML = html;
}

function renderAdminAppointmentTable(courseName, gradeLevel, selectedDate) {
    const filtered = allAppointments
        .filter(a => a.course === courseName && a.gradeLevel === gradeLevel && a.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time));

    const shortDate = selectedDate.replace(', 2025', '');

    let html = `<div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:10px;">
            <div>
                <h3 style="color:#d22b4c; margin:0; font-size:1.1em;">${courseName} | ${gradeLevel} | ${shortDate}</h3>
                <p style="color:#65b7cf; font-size:0.9em;">${filtered.length} appointment${filtered.length !== 1 ? 's' : ''}</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button onclick="renderAdminAppointmentDateSelection('${courseName}','${gradeLevel}')" class="secondary-btn" style="padding:10px 15px; font-size:0.9em;"><i class="fas fa-arrow-left"></i> Back to Dates</button>
                <button onclick="renderAdminAppointmentCourseSelection()" class="secondary-btn" style="padding:10px 15px; font-size:0.9em; background:linear-gradient(135deg,#2c3e50,#1a252f);"><i class="fas fa-th-large"></i> All Courses</button>
            </div>
        </div>`;

    if (filtered.length === 0) {
        html += `<div class="message info"><i class="fas fa-info-circle"></i> No appointments found for this selection.</div>`;
    } else {
        html += `<div style="overflow-x:auto;">
        <table class="appointments-table">
            <thead><tr>
                <th>ID</th><th>Student Name</th><th>Contact</th>
                <th>Address</th><th>ID Number</th><th>Time</th><th>Actions</th>
            </tr></thead>
            <tbody>`;

        filtered.forEach(appt => {
            const idNum = (appt.idNumber && appt.idNumber !== 'N/A') ? appt.idNumber : '<em style="color:#aaa;">N/A</em>';
            html += `<tr>
                <td><strong>#${appt.appointmentId}</strong></td>
                <td>${toProperCase(appt.studentName)}</td>
                <td>${appt.contactNumber || 'N/A'}</td>
                <td style="font-size:0.9em;">${toProperCase(appt.address) || 'N/A'}</td>
                <td>${idNum}</td>
                <td>${appt.time}</td>
                <td>
                    <button onclick="openEditAppointmentModal(${appt.appointmentId})" class="edit-btn" style="margin-right:5px; padding:8px 12px; font-size:0.85em;"><i class="fas fa-edit"></i> Edit</button>
                    <button onclick="adminDeleteAppt(${appt.appointmentId},'${courseName}','${gradeLevel}','${selectedDate}')" class="delete-btn" style="padding:8px 12px; font-size:0.85em;"><i class="fas fa-trash"></i> Delete</button>
                </td>
            </tr>`;
        });

        html += `</tbody></table></div>`;
    }
    html += `</div>`;
    document.getElementById('adminManageAppointmentsContent').innerHTML = html;
}

function adminDeleteAppt(id, courseName, gradeLevel, date) {
    const appt = allAppointments.find(a => a.appointmentId === id);
    if (!appt) return;
    if (confirm(`Delete appointment #${id} for ${toProperCase(appt.studentName)}? Cannot be undone.`)) {
        courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
        appointments[appt.date][appt.time].cancelSlot(appt.studentName, appt.gradeLevel);
        if (appt.studentEmail) {
            const student = studentAccounts.find(s => s.email === appt.studentEmail);
            if (student) student.hasActiveBooking = false;
        }
        allAppointments = allAppointments.filter(a => a.appointmentId !== id);
        showMessage('Appointment deleted successfully!', 'success');
        renderAdminAppointmentTable(courseName, gradeLevel, date);
    }
}

// ==================== ADMIN: SYSTEM SETTINGS ====================

function showSystemSettings() {
    if (currentMode !== 'admin') { showMessage('Admin access required.', 'error'); return; }
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('systemSettingsSection').classList.remove('hidden');

    let html = '<div>';

    html += '<div class="settings-card"><h3><i class="fas fa-calendar-alt"></i> MANAGE DATES</h3>';
    dates.forEach((date, i) => {
        html += `<div class="date-slot-item"><span><i class="fas fa-calendar-day"></i> ${date}</span>
            <div class="slot-controls"><button onclick="removeDate(${i})" class="delete-btn"><i class="fas fa-trash"></i> Remove</button></div></div>`;
    });
    html += `<div class="form-group" style="margin-top:20px;"><label>Add New Date:</label>
        <div style="display:flex; gap:10px;">
        <input type="text" id="newDate" placeholder="e.g., August 16, 2025" style="flex:1;">
        <button onclick="addNewDate()" class="primary-btn"><i class="fas fa-plus"></i> Add</button>
        </div></div></div>`;

    html += '<div class="settings-card"><h3><i class="fas fa-clock"></i> MANAGE TIME SLOTS</h3>';
    times.forEach((time, i) => {
        html += `<div class="date-slot-item"><span><i class="fas fa-clock"></i> ${time}</span>
            <div class="slot-controls"><button onclick="removeTime(${i})" class="delete-btn"><i class="fas fa-trash"></i> Remove</button></div></div>`;
    });
    html += `<div class="form-group" style="margin-top:20px;"><label>Add New Time Slot:</label>
        <div style="display:flex; gap:10px;">
        <input type="text" id="newTime" placeholder="e.g., 5:00 PM" style="flex:1;">
        <button onclick="addNewTime()" class="primary-btn"><i class="fas fa-plus"></i> Add</button>
        </div></div></div>`;

    html += '<div class="settings-card"><h3><i class="fas fa-sliders-h"></i> MANAGE SLOTS PER COURSE</h3>';
    for (let [courseName, course] of Object.entries(courses)) {
        html += `<div class="course-card"><div class="course-header">${courseName}</div>`;
        for (let grade of gradeLevels) {
            const cur = course.gradeLevelSlots[grade].total;
            const booked = course.gradeLevelSlots[grade].booked;
            html += `<div class="slot-info">
                <span><strong>${grade}:</strong> ${booked}/${cur} booked</span>
                <div class="slot-controls">
                    <button onclick="adjustSlot('${courseName}','${grade}',-10)" class="secondary-btn" style="padding:5px 10px;">-10</button>
                    <button onclick="adjustSlot('${courseName}','${grade}',-1)" class="secondary-btn" style="padding:5px 10px;">-1</button>
                    <span style="margin:0 10px; font-weight:bold;">${cur}</span>
                    <button onclick="adjustSlot('${courseName}','${grade}',1)" class="primary-btn" style="padding:5px 10px;">+1</button>
                    <button onclick="adjustSlot('${courseName}','${grade}',10)" class="primary-btn" style="padding:5px 10px;">+10</button>
                </div>
            </div>`;
        }
        html += '</div>';
    }
    html += '</div>';

    html += `<div class="settings-card danger-zone">
        <h3><i class="fas fa-exclamation-triangle"></i> DANGER ZONE</h3>
        <p><i class="fas fa-warning"></i> These actions cannot be undone!</p>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:15px;">
            <button onclick="resetAllAppointments()" class="delete-btn"><i class="fas fa-trash-alt"></i> Reset All Appointments</button>
            <button onclick="resetFullSystem()" class="delete-btn"><i class="fas fa-database"></i> Full System Reset</button>
        </div>
    </div></div>`;

    document.getElementById('systemSettingsContent').innerHTML = html;
}

function addNewDate() {
    const newDate = (document.getElementById('newDate').value || '').trim();
    if (!newDate) { showMessage('Please enter a date.', 'error'); return; }
    if (dates.includes(newDate)) { showMessage('Date already exists.', 'warning'); return; }
    dates.push(newDate);
    appointments[newDate] = {};
    times.forEach(t => { appointments[newDate][t] = new AppointmentSlot(120); });
    showMessage(`Date "${newDate}" added!`, 'success');
    showSystemSettings();
}

function removeDate(index) {
    if (confirm('Remove this date? All appointments on this date will be lost!')) {
        const d = dates[index];
        allAppointments.filter(a => a.date === d).forEach(appt => {
            courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
            if (appt.studentEmail) {
                const stu = studentAccounts.find(s => s.email === appt.studentEmail);
                if (stu) stu.hasActiveBooking = false;
            }
        });
        allAppointments = allAppointments.filter(a => a.date !== d);
        dates.splice(index, 1);
        delete appointments[d];
        showMessage(`Date "${d}" removed.`, 'success');
        showSystemSettings();
    }
}

function addNewTime() {
    const newTime = (document.getElementById('newTime').value || '').trim();
    if (!newTime) { showMessage('Please enter a time.', 'error'); return; }
    if (times.includes(newTime)) { showMessage('Time slot already exists.', 'warning'); return; }
    times.push(newTime);
    dates.forEach(d => { appointments[d][newTime] = new AppointmentSlot(120); });
    showMessage(`Time slot "${newTime}" added!`, 'success');
    showSystemSettings();
}

function removeTime(index) {
    if (confirm('Remove this time slot? All appointments at this time will be lost!')) {
        const t = times[index];
        allAppointments.filter(a => a.time === t).forEach(appt => {
            courses[appt.course].cancelSlot(appt.studentName, appt.gradeLevel, appt.date, appt.time);
            if (appt.studentEmail) {
                const stu = studentAccounts.find(s => s.email === appt.studentEmail);
                if (stu) stu.hasActiveBooking = false;
            }
        });
        allAppointments = allAppointments.filter(a => a.time !== t);
        dates.forEach(d => { delete appointments[d][t]; });
        times.splice(index, 1);
        showMessage(`Time slot "${t}" removed.`, 'success');
        showSystemSettings();
    }
}

function adjustSlot(courseName, gradeLevel, adjustment) {
    const course = courses[courseName];
    const cur = course.gradeLevelSlots[gradeLevel].total;
    const booked = course.gradeLevelSlots[gradeLevel].booked;
    const newTotal = cur + adjustment;
    if (newTotal < booked) { showMessage(`Cannot reduce below ${booked} booked slots.`, 'error'); return; }
    if (newTotal < 0) { showMessage('Total slots cannot be negative.', 'error'); return; }
    course.gradeLevelSlots[gradeLevel].total = newTotal;
    course.totalSlots = Object.values(course.gradeLevelSlots).reduce((s, g) => s + g.total, 0);
    showMessage(`${courseName} - ${gradeLevel} adjusted to ${newTotal} slots.`, 'success');
    showSystemSettings();
}

function resetAllAppointments() {
    if (confirm('Reset ALL appointments? Cannot be undone!')) {
        for (let cn in courses) {
            const c = courses[cn];
            gradeLevels.forEach(g => { c.gradeLevelSlots[g].booked = 0; c.gradeLevelSlots[g].appointments = []; });
            c.bookedSlots = 0; c.appointments = [];
        }
        dates.forEach(d => times.forEach(t => { appointments[d][t] = new AppointmentSlot(120); }));
        studentAccounts.forEach(s => s.hasActiveBooking = false);
        allAppointments = [];
        showMessage('All appointments reset!', 'success');
        showSystemSettings();
    }
}

function resetFullSystem() {
    if (confirm('⚠️ WARNING: Full reset including faculty accounts! Proceed?')) {
        const conf = prompt('Type "RESET" to confirm:');
        if (conf === 'RESET') {
            courses = {
                "Information Technology": new Course("Information Technology", 480),
                "Information System": new Course("Information System", 480),
                "Computer Science": new Course("Computer Science", 480),
                "Industrial Technology": new Course("Industrial Technology", 480),
                "Civil Engineering": new Course("Civil Engineering", 480)
            };
            dates = ["August 11, 2025","August 12, 2025","August 13, 2025","August 14, 2025","August 15, 2025"];
            times = ["8:00 AM","9:00 AM","10:00 AM","11:00 AM","1:00 PM","2:00 PM","3:00 PM","4:00 PM"];
            appointments = {};
            dates.forEach(d => { appointments[d] = {}; times.forEach(t => { appointments[d][t] = new AppointmentSlot(120); }); });
            allAppointments = [];
            facultyAccounts = [];
            studentAccounts = [];
            nextId = 1;
            nextFacultyId = 1;
            showMessage('Full system reset completed!', 'success');
            showSystemSettings();
        } else {
            showMessage('Reset cancelled.', 'warning');
        }
    }
}

// ==================== INITIALIZE ====================

document.addEventListener('DOMContentLoaded', function () {
    showLanding();

    window.onclick = function (event) {
        ['studentModal','facultyModal','adminModal','receiptModal','editAppointmentModal'].forEach(id => {
            const modal = document.getElementById(id);
            if (event.target === modal) {
                modal.classList.remove('active');
            }
        });
    };

    document.getElementById('studentPassword').addEventListener('keydown', function(e) { if (e.key === 'Enter') verifyStudentLogin(); });
    document.getElementById('facultyPassword').addEventListener('keydown', function(e) { if (e.key === 'Enter') verifyFacultyLogin(); });
    document.getElementById('adminPassword').addEventListener('keydown', function(e) { if (e.key === 'Enter') verifyAdminPassword(); });
});