// ===== OYEZ BARBERSHOP - BOOKING SYSTEM =====

// Configuration
const CONFIG = {
    // Replace with your Paystack public key
    paystackPublicKey: 'pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    businessName: 'OYEZ Barbershop',
    businessEmail: 'oyezbarbershop@gmail.com',
    currency: 'NGN',
    openingHour: 8,   // 8 AM
    closingHour: 20,  // 8 PM
    slotDuration: 30, // 30 minutes per slot
    maxBookingsPerSlot: 1 // One customer per slot per barber
};

// Services data
const SERVICES = [
    { id: 1, name: 'Classic Haircut', price: 3000, duration: 30, icon: '✂️' },
    { id: 2, name: 'Beard Trim', price: 2000, duration: 20, icon: '🧔' },
    { id: 3, name: 'Haircut + Beard', price: 4500, duration: 45, icon: '💈' },
    { id: 4, name: 'Hair Styling', price: 5000, duration: 40, icon: '💇' },
    { id: 5, name: 'Kids Cut', price: 2000, duration: 25, icon: '👦' },
    { id: 6, name: 'Dreadlock Retwist', price: 8000, duration: 60, icon: '🔄' },
    { id: 7, name: 'Hair Coloring', price: 10000, duration: 90, icon: '🎨' },
    { id: 8, name: 'Hot Towel Shave', price: 3500, duration: 30, icon: '🪒' }
];

// Barbers data
const BARBERS = [
    { id: 1, name: 'Chief Oyez', specialty: 'Master Barber', initials: 'CO' },
    { id: 2, name: 'Mike B.', specialty: 'Fade Specialist', initials: 'MB' },
    { id: 3, name: 'Dave Cuts', specialty: 'Styling Expert', initials: 'DC' },
    { id: 4, name: 'Any Available', specialty: 'First Available', initials: '?' }
];

// Booking state
let bookingState = {
    service: null,
    barber: null,
    date: null,
    time: null,
    customer: {
        name: '',
        phone: '',
        email: '',
        notes: ''
    }
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    renderServices();
    renderBarbers();
    setMinDate();
});

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('booking-date').setAttribute('min', today);
}

// ===== RENDER SERVICES =====
function renderServices() {
    const grid = document.getElementById('services-grid');
    grid.innerHTML = SERVICES.map(service => `
        <div class="service-card" data-id="${service.id}" onclick="selectService(${service.id})">
            <div class="service-icon">${service.icon}</div>
            <div class="service-name">${service.name}</div>
            <div class="service-price">₦${service.price.toLocaleString()}</div>
            <div class="service-duration">${service.duration} mins</div>
        </div>
    `).join('');
}

// ===== RENDER BARBERS =====
function renderBarbers() {
    const grid = document.getElementById('barbers-grid');
    grid.innerHTML = BARBERS.map(barber => `
        <div class="barber-card" data-id="${barber.id}" onclick="selectBarber(${barber.id})">
            <div class="barber-avatar">${barber.initials}</div>
            <div class="barber-name">${barber.name}</div>
            <div class="barber-specialty">${barber.specialty}</div>
        </div>
    `).join('');
}

// ===== SERVICE SELECTION =====
function selectService(id) {
    bookingState.service = SERVICES.find(s => s.id === id);
    
    // Update UI
    document.querySelectorAll('.service-card').forEach(card => {
        card.classList.toggle('selected', parseInt(card.dataset.id) === id);
    });
}

// ===== BARBER SELECTION =====
function selectBarber(id) {
    bookingState.barber = BARBERS.find(b => b.id === id);
    
    // Update UI
    document.querySelectorAll('.barber-card').forEach(card => {
        card.classList.toggle('selected', parseInt(card.dataset.id) === id);
    });
}

// ===== TIME SLOTS =====
function loadTimeSlots() {
    const date = document.getElementById('booking-date').value;
    if (!date) return;

    bookingState.date = date;
    const grid = document.getElementById('time-slots-grid');
    const bookedSlots = getBookedSlots(date, bookingState.barber ? bookingState.barber.id : null);
    
    let slots = [];
    for (let hour = CONFIG.openingHour; hour < CONFIG.closingHour; hour++) {
        for (let min = 0; min < 60; min += CONFIG.slotDuration) {
            const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
            const isBooked = bookedSlots.includes(timeStr);
            
            // Don't show past time slots for today
            const now = new Date();
            const slotDate = new Date(date);
            if (slotDate.toDateString() === now.toDateString()) {
                const slotTime = new Date(date + 'T' + timeStr);
                if (slotTime <= now) {
                    slots.push(`<div class="time-slot booked">${formatTime(timeStr)}</div>`);
                    continue;
                }
            }
            
            slots.push(`
                <div class="time-slot ${isBooked ? 'booked' : ''}" 
                     ${!isBooked ? `onclick="selectTime('${timeStr}')"` : ''}
                     data-time="${timeStr}">
                    ${formatTime(timeStr)}
                </div>
            `);
        }
    }
    
    grid.innerHTML = slots.join('');
}

function formatTime(timeStr) {
    const [hour, min] = timeStr.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${displayHour}:${min} ${ampm}`;
}

function selectTime(time) {
    bookingState.time = time;
    
    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.classList.toggle('selected', slot.dataset.time === time);
    });
}

// ===== GET BOOKED SLOTS =====
function getBookedSlots(date, barberId) {
    const appointments = getAppointments();
    return appointments
        .filter(apt => apt.date === date && 
                       (barberId === 4 || apt.barberId === barberId) && 
                       apt.status !== 'cancelled')
        .map(apt => apt.time);
}

// ===== STEP NAVIGATION =====
function goToStep(step) {
    // Validate before proceeding
    if (step > 1 && !validateStep(step - 1)) return;

    // Hide all steps
    document.querySelectorAll('.booking-step').forEach(el => el.style.display = 'none');
    
    // Show target step
    document.getElementById(`step-${step}`).style.display = 'block';
    
    // Update step indicators
    document.querySelectorAll('.steps-indicator .step').forEach((el, index) => {
        el.classList.remove('active', 'completed');
        if (index + 1 < step) el.classList.add('completed');
        if (index + 1 === step) el.classList.add('active');
    });

    // If going to step 4, update summary
    if (step === 4) {
        updateSummary();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateStep(step) {
    switch(step) {
        case 1:
            if (!bookingState.service) {
                showToast('Please select a service');
                return false;
            }
            if (!bookingState.barber) {
                showToast('Please select a barber');
                return false;
            }
            return true;
        case 2:
            if (!bookingState.date) {
                showToast('Please select a date');
                return false;
            }
            if (!bookingState.time) {
                showToast('Please select a time slot');
                return false;
            }
            return true;
        case 3:
            const name = document.getElementById('customer-name').value.trim();
            const phone = document.getElementById('customer-phone').value.trim();
            const email = document.getElementById('customer-email').value.trim();
            
            if (!name) { showToast('Please enter your name'); return false; }
            if (!phone) { showToast('Please enter your phone number'); return false; }
            if (!email) { showToast('Please enter your email'); return false; }
            if (!isValidEmail(email)) { showToast('Please enter a valid email'); return false; }
            
            bookingState.customer = {
                name,
                phone,
                email,
                notes: document.getElementById('customer-notes').value.trim()
            };
            return true;
        default:
            return true;
    }
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ===== UPDATE SUMMARY =====
function updateSummary() {
    document.getElementById('summary-service').textContent = bookingState.service.name;
    document.getElementById('summary-barber').textContent = bookingState.barber.name;
    document.getElementById('summary-date').textContent = formatDate(bookingState.date);
    document.getElementById('summary-time').textContent = formatTime(bookingState.time);
    document.getElementById('summary-customer').textContent = bookingState.customer.name;
    document.getElementById('summary-total').textContent = `₦${bookingState.service.price.toLocaleString()}`;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-NG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// ===== PAYMENT PROCESSING =====
function processPayment() {
    const amount = bookingState.service.price * 100; // Paystack uses kobo

    const handler = PaystackPop.setup({
        key: CONFIG.paystackPublicKey,
        email: bookingState.customer.email,
        amount: amount,
        currency: CONFIG.currency,
        ref: generateReference(),
        metadata: {
            custom_fields: [
                { display_name: "Customer Name", variable_name: "customer_name", value: bookingState.customer.name },
                { display_name: "Phone", variable_name: "phone", value: bookingState.customer.phone },
                { display_name: "Service", variable_name: "service", value: bookingState.service.name },
                { display_name: "Barber", variable_name: "barber", value: bookingState.barber.name },
                { display_name: "Date", variable_name: "date", value: bookingState.date },
                { display_name: "Time", variable_name: "time", value: bookingState.time }
            ]
        },
        callback: function(response) {
            // Payment successful
            completeBooking(response.reference);
        },
        onClose: function() {
            showToast('Payment cancelled. Your slot is still reserved for 5 minutes.');
        }
    });

    handler.openIframe();
}

function generateReference() {
    return 'OYEZ_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// ===== COMPLETE BOOKING =====
function completeBooking(paymentRef) {
    const appointment = {
        id: generateId(),
        serviceId: bookingState.service.id,
        serviceName: bookingState.service.name,
        servicePrice: bookingState.service.price,
        barberId: bookingState.barber.id,
        barberName: bookingState.barber.name,
        date: bookingState.date,
        time: bookingState.time,
        customer: bookingState.customer,
        paymentRef: paymentRef,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        notified: false
    };

    // Save appointment
    saveAppointment(appointment);

    // Add notification for admin
    addNotification({
        id: generateId(),
        message: `New booking: ${bookingState.customer.name} - ${bookingState.service.name} on ${formatDate(bookingState.date)} at ${formatTime(bookingState.time)}`,
        type: 'new_booking',
        appointmentId: appointment.id,
        read: false,
        createdAt: new Date().toISOString()
    });

    // Show success
    showBookingSuccess(appointment);
}

function showBookingSuccess(appointment) {
    document.querySelector('.booking-container').innerHTML = `
        <div class="card" style="text-align: center; padding: 50px;">
            <div style="font-size: 64px; margin-bottom: 20px;">✅</div>
            <h2 style="color: var(--accent-gold); font-family: 'Playfair Display', serif; font-size: 28px; margin-bottom: 15px;">
                Booking Confirmed!
            </h2>
            <p style="color: var(--text-light); margin-bottom: 30px;">
                Your appointment has been booked successfully. You'll receive a confirmation at <strong>${appointment.customer.email}</strong>
            </p>
            <div class="booking-summary" style="text-align: left; max-width: 400px; margin: 0 auto;">
                <div class="summary-row">
                    <span class="summary-label">Booking ID</span>
                    <span class="summary-value">#${appointment.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Service</span>
                    <span class="summary-value">${appointment.serviceName}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Barber</span>
                    <span class="summary-value">${appointment.barberName}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Date & Time</span>
                    <span class="summary-value">${formatDate(appointment.date)} at ${formatTime(appointment.time)}</span>
                </div>
                <div class="summary-row">
                    <span class="summary-label">Payment Ref</span>
                    <span class="summary-value">${appointment.paymentRef}</span>
                </div>
            </div>
            <div style="margin-top: 30px;">
                <a href="booking.html" class="btn btn-primary">Book Another Appointment</a>
            </div>
        </div>
    `;
}

// ===== LOCAL STORAGE HELPERS =====
function getAppointments() {
    return JSON.parse(localStorage.getItem('oyez_appointments') || '[]');
}

function saveAppointment(appointment) {
    const appointments = getAppointments();
    appointments.push(appointment);
    localStorage.setItem('oyez_appointments', JSON.stringify(appointments));
}

function addNotification(notification) {
    const notifications = JSON.parse(localStorage.getItem('oyez_notifications') || '[]');
    notifications.unshift(notification);
    localStorage.setItem('oyez_notifications', JSON.stringify(notifications));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ===== TOAST NOTIFICATION =====
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    toastMsg.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
