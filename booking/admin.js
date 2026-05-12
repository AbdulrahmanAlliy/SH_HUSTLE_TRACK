// ===== OYEZ BARBERSHOP - ADMIN DASHBOARD =====

let currentFilter = 'all';
let currentDate = '';

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    loadDashboard();
    loadNotifications();
    
    // Set today's date in filter
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('filter-date').value = today;
    
    // Auto-refresh every 30 seconds
    setInterval(loadDashboard, 30000);
    setInterval(loadNotifications, 15000);
});

// ===== LOAD DASHBOARD =====
function loadDashboard() {
    updateStats();
    filterAppointments();
}

// ===== UPDATE STATISTICS =====
function updateStats() {
    const appointments = getAppointments();
    const today = new Date().toISOString().split('T')[0];
    
    const todayAppts = appointments.filter(a => a.date === today && a.status !== 'cancelled');
    const pending = appointments.filter(a => a.status === 'pending');
    const confirmed = appointments.filter(a => a.status === 'confirmed');
    const todayRevenue = todayAppts
        .filter(a => a.status === 'confirmed' || a.status === 'completed')
        .reduce((sum, a) => sum + a.servicePrice, 0);

    document.getElementById('stat-today').textContent = todayAppts.length;
    document.getElementById('stat-pending').textContent = pending.length;
    document.getElementById('stat-confirmed').textContent = confirmed.length;
    document.getElementById('stat-revenue').textContent = `₦${todayRevenue.toLocaleString()}`;
}

// ===== FILTER APPOINTMENTS =====
function filterAppointments() {
    const appointments = getAppointments();
    const filterDate = document.getElementById('filter-date').value;
    
    let filtered = appointments;
    
    // Filter by date if selected
    if (filterDate) {
        filtered = filtered.filter(a => a.date === filterDate);
    }
    
    // Filter by status
    if (currentFilter !== 'all') {
        filtered = filtered.filter(a => a.status === currentFilter);
    }
    
    // Sort by date and time (newest first)
    filtered.sort((a, b) => {
        const dateA = new Date(a.date + 'T' + a.time);
        const dateB = new Date(b.date + 'T' + b.time);
        return dateB - dateA;
    });
    
    renderAppointments(filtered);
}

// ===== SET FILTER =====
function setFilter(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.filter === filter);
    });
    
    filterAppointments();
}

// ===== RENDER APPOINTMENTS TABLE =====
function renderAppointments(appointments) {
    const tbody = document.getElementById('appointments-tbody');
    
    if (appointments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 40px;">
                    No appointments found for the selected filters.
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = appointments.map(apt => `
        <tr>
            <td>
                <strong>${apt.customer.name}</strong><br>
                <small style="color: var(--text-muted);">${apt.customer.phone}</small>
            </td>
            <td>${apt.serviceName}</td>
            <td>${apt.barberName}</td>
            <td>${formatDate(apt.date)}</td>
            <td>${formatTime(apt.time)}</td>
            <td><span class="badge badge-${apt.status}">${apt.status}</span></td>
            <td style="color: var(--accent-gold); font-weight: 600;">₦${apt.servicePrice.toLocaleString()}</td>
            <td>
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    ${apt.status === 'confirmed' ? `
                        <button class="btn btn-success btn-small" onclick="updateStatus('${apt.id}', 'completed')">✓ Done</button>
                        <button class="btn btn-danger btn-small" onclick="updateStatus('${apt.id}', 'cancelled')">✗ Cancel</button>
                    ` : ''}
                    ${apt.status === 'pending' ? `
                        <button class="btn btn-primary btn-small" onclick="updateStatus('${apt.id}', 'confirmed')">Confirm</button>
                        <button class="btn btn-danger btn-small" onclick="updateStatus('${apt.id}', 'cancelled')">Cancel</button>
                    ` : ''}
                    ${apt.status === 'completed' || apt.status === 'cancelled' ? `
                        <button class="btn btn-secondary btn-small" onclick="viewDetails('${apt.id}')">View</button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

// ===== UPDATE APPOINTMENT STATUS =====
function updateStatus(id, newStatus) {
    const appointments = getAppointments();
    const index = appointments.findIndex(a => a.id === id);
    
    if (index !== -1) {
        appointments[index].status = newStatus;
        appointments[index].updatedAt = new Date().toISOString();
        localStorage.setItem('oyez_appointments', JSON.stringify(appointments));
        
        showToast(`Appointment marked as ${newStatus}`);
        loadDashboard();
    }
}

// ===== VIEW APPOINTMENT DETAILS =====
function viewDetails(id) {
    const appointments = getAppointments();
    const apt = appointments.find(a => a.id === id);
    
    if (!apt) return;
    
    const modal = document.getElementById('appointment-modal');
    const content = document.getElementById('modal-content');
    
    content.innerHTML = `
        <div style="display: grid; gap: 12px;">
            <div class="summary-row">
                <span class="summary-label">Booking ID</span>
                <span class="summary-value">#${apt.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Customer</span>
                <span class="summary-value">${apt.customer.name}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Phone</span>
                <span class="summary-value">${apt.customer.phone}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Email</span>
                <span class="summary-value">${apt.customer.email}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Service</span>
                <span class="summary-value">${apt.serviceName}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Barber</span>
                <span class="summary-value">${apt.barberName}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Date & Time</span>
                <span class="summary-value">${formatDate(apt.date)} at ${formatTime(apt.time)}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Status</span>
                <span class="summary-value"><span class="badge badge-${apt.status}">${apt.status}</span></span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Amount</span>
                <span class="summary-value" style="color: var(--accent-gold);">₦${apt.servicePrice.toLocaleString()}</span>
            </div>
            <div class="summary-row">
                <span class="summary-label">Payment Ref</span>
                <span class="summary-value">${apt.paymentRef || 'N/A'}</span>
            </div>
            ${apt.customer.notes ? `
            <div class="summary-row">
                <span class="summary-label">Notes</span>
                <span class="summary-value">${apt.customer.notes}</span>
            </div>` : ''}
            <div class="summary-row">
                <span class="summary-label">Booked At</span>
                <span class="summary-value">${new Date(apt.createdAt).toLocaleString()}</span>
            </div>
        </div>
    `;
    
    modal.classList.add('show');
}

function closeModal() {
    document.getElementById('appointment-modal').classList.remove('show');
}

// ===== NOTIFICATIONS =====
function loadNotifications() {
    const notifications = getNotifications();
    const unread = notifications.filter(n => !n.read);
    
    // Update count
    const countEl = document.getElementById('notification-count');
    countEl.textContent = unread.length;
    countEl.style.display = unread.length > 0 ? 'flex' : 'none';
    
    // Update panel
    const list = document.getElementById('notifications-list');
    
    if (notifications.length === 0) {
        list.innerHTML = '<p style="padding: 20px; color: var(--text-muted); text-align: center;">No notifications</p>';
        return;
    }
    
    list.innerHTML = notifications.slice(0, 10).map(n => `
        <div class="notification-item ${!n.read ? 'unread' : ''}" onclick="markAsRead('${n.id}')">
            <div style="font-size: 13px; color: var(--text-light);">${n.message}</div>
            <div class="notification-time">${timeAgo(n.createdAt)}</div>
        </div>
    `).join('');
}

function toggleNotifications() {
    const panel = document.getElementById('notification-panel');
    panel.classList.toggle('show');
}

function markAsRead(id) {
    const notifications = getNotifications();
    const index = notifications.findIndex(n => n.id === id);
    if (index !== -1) {
        notifications[index].read = true;
        localStorage.setItem('oyez_notifications', JSON.stringify(notifications));
        loadNotifications();
    }
}

function clearNotifications() {
    localStorage.setItem('oyez_notifications', JSON.stringify([]));
    loadNotifications();
    showToast('Notifications cleared');
}

// ===== EXPORT TO CSV =====
function exportAppointments() {
    const appointments = getAppointments();
    
    if (appointments.length === 0) {
        showToast('No appointments to export');
        return;
    }
    
    const headers = ['ID', 'Customer', 'Phone', 'Email', 'Service', 'Barber', 'Date', 'Time', 'Status', 'Amount', 'Payment Ref'];
    const rows = appointments.map(a => [
        a.id.slice(0, 8).toUpperCase(),
        a.customer.name,
        a.customer.phone,
        a.customer.email,
        a.serviceName,
        a.barberName,
        a.date,
        a.time,
        a.status,
        a.servicePrice,
        a.paymentRef || 'N/A'
    ]);
    
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oyez_appointments_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    showToast('Appointments exported successfully');
}

// ===== CLEAR COMPLETED =====
function clearCompleted() {
    if (!confirm('Are you sure you want to remove all completed appointments?')) return;
    
    const appointments = getAppointments();
    const filtered = appointments.filter(a => a.status !== 'completed');
    localStorage.setItem('oyez_appointments', JSON.stringify(filtered));
    
    showToast('Completed appointments cleared');
    loadDashboard();
}

// ===== ADD TEST DATA =====
function addTestData() {
    const testAppointments = [
        {
            id: generateId(),
            serviceId: 1,
            serviceName: 'Classic Haircut',
            servicePrice: 3000,
            barberId: 1,
            barberName: 'Chief Oyez',
            date: new Date().toISOString().split('T')[0],
            time: '09:00',
            customer: { name: 'John Doe', phone: '08012345678', email: 'john@example.com', notes: '' },
            paymentRef: 'OYEZ_TEST_001',
            status: 'confirmed',
            createdAt: new Date().toISOString(),
            notified: true
        },
        {
            id: generateId(),
            serviceId: 3,
            serviceName: 'Haircut + Beard',
            servicePrice: 4500,
            barberId: 2,
            barberName: 'Mike B.',
            date: new Date().toISOString().split('T')[0],
            time: '10:30',
            customer: { name: 'Ade Williams', phone: '08098765432', email: 'ade@example.com', notes: 'Low fade please' },
            paymentRef: 'OYEZ_TEST_002',
            status: 'confirmed',
            createdAt: new Date().toISOString(),
            notified: true
        },
        {
            id: generateId(),
            serviceId: 6,
            serviceName: 'Dreadlock Retwist',
            servicePrice: 8000,
            barberId: 3,
            barberName: 'Dave Cuts',
            date: new Date().toISOString().split('T')[0],
            time: '14:00',
            customer: { name: 'Chinedu Okafor', phone: '07012345678', email: 'chinedu@example.com', notes: '' },
            paymentRef: 'OYEZ_TEST_003',
            status: 'pending',
            createdAt: new Date().toISOString(),
            notified: false
        }
    ];

    const existing = getAppointments();
    const all = [...existing, ...testAppointments];
    localStorage.setItem('oyez_appointments', JSON.stringify(all));

    // Add notifications
    testAppointments.forEach(apt => {
        addNotification({
            id: generateId(),
            message: `New booking: ${apt.customer.name} - ${apt.serviceName} at ${formatTime(apt.time)}`,
            type: 'new_booking',
            appointmentId: apt.id,
            read: false,
            createdAt: new Date().toISOString()
        });
    });

    showToast('Test data added successfully!');
    loadDashboard();
    loadNotifications();
}

// ===== UTILITY FUNCTIONS =====
function getAppointments() {
    return JSON.parse(localStorage.getItem('oyez_appointments') || '[]');
}

function getNotifications() {
    return JSON.parse(localStorage.getItem('oyez_notifications') || '[]');
}

function addNotification(notification) {
    const notifications = getNotifications();
    notifications.unshift(notification);
    localStorage.setItem('oyez_notifications', JSON.stringify(notifications));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(timeStr) {
    const [hour, min] = timeStr.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${displayHour}:${min} ${ampm}`;
}

function timeAgo(dateStr) {
    const now = new Date();
    const date = new Date(dateStr);
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    return `${Math.floor(seconds / 86400)} days ago`;
}

function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    toastMsg.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Close notification panel when clicking outside
document.addEventListener('click', function(e) {
    const panel = document.getElementById('notification-panel');
    const bell = document.querySelector('.notification-bell');
    
    if (!panel.contains(e.target) && !bell.contains(e.target)) {
        panel.classList.remove('show');
    }
});

// Close modal on overlay click
document.getElementById('appointment-modal').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});
