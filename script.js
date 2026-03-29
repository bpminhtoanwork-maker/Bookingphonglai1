Chart.register(ChartDataLabels);
let bookings = JSON.parse(localStorage.getItem('homestayData')) || [];
let slideStartDate = new Date();
let reportMode = 'date';
const HOLIDAYS = ["2026-04-30", "2026-05-01", "2026-09-02", "2026-12-31"];

// --- 1. CHUYỂN TAB (ĐẢM BẢO TÁCH BIỆT) ---
function switchTab(mode) {
    document.querySelectorAll('.tab-pane, .nav-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(`tab-${mode}`).classList.add('active');
    document.getElementById(`btn-${mode}`).classList.add('active');
    
    document.getElementById('view-title').innerText = (mode === 'input') ? 'Chế độ: Nhập liệu' : 'Chế độ: Báo cáo';
    
    if(mode === 'input') renderSlideGrid(); 
    else updateReport();
}

// --- 2. DỊCH VỤ & HÓA ĐƠN ---
function openServiceModal(index) {
    const b = bookings[index];
    if(!b.extraServices) b.extraServices = { food: 0, drink: 0, bike: 0, other: 0 };
    
    document.getElementById('modal-content').innerHTML = `
        <div class="form-group-modal">
            <h3>⚙️ Quản lý Dịch vụ - ${b.room}</h3>
            <p>Khách: <b>${b.name}</b></p>
            <label>Ăn uống</label><input type="number" id="srv-food" value="${b.extraServices.food}">
            <label>Nước uống</label><input type="number" id="srv-drink" value="${b.extraServices.drink}">
            <label>Thuê xe</label><input type="number" id="srv-bike" value="${b.extraServices.bike}">
            <label>Khác</label><input type="number" id="srv-other" value="${b.extraServices.other}">
            <button class="btn-save" onclick="saveServices(${index})">Cập nhật & Tính tiền</button>
        </div>`;
    document.getElementById('modal-overlay').style.display = 'flex';
}

function saveServices(index) {
    const food = parseFloat(document.getElementById('srv-food').value) || 0;
    const drink = parseFloat(document.getElementById('srv-drink').value) || 0;
    const bike = parseFloat(document.getElementById('srv-bike').value) || 0;
    const other = parseFloat(document.getElementById('srv-other').value) || 0;

    bookings[index].extraServices = { food, drink, bike, other };
    bookings[index].total = bookings[index].roomPrice + food + drink + bike + other;
    
    localStorage.setItem('homestayData', JSON.stringify(bookings));
    closeModal();
    updateReport();
}

function openInvoice(index) {
    const b = bookings[index];
    const s = b.extraServices || { food: 0, drink: 0, bike: 0, other: 0 };
    document.getElementById('modal-content').innerHTML = `
        <div class="invoice-box">
            <h2 style="text-align:center; color:#1a73e8;">HÓA ĐƠN THANH TOÁN</h2>
            <p>Khách hàng: <b>${b.name}</b> | Phòng: <b>${b.room}</b></p>
            <p>Thời gian ở: ${b.in} ➜ ${b.out} (${b.n} đêm)</p>
            <table class="invoice-table">
                <tr><td>Tiền phòng</td><td align="right">${b.roomPrice.toLocaleString()}đ</td></tr>
                <tr><td>Dịch vụ ăn uống</td><td align="right">${s.food.toLocaleString()}đ</td></tr>
                <tr><td>Nước uống</td><td align="right">${s.drink.toLocaleString()}đ</td></tr>
                <tr><td>Thuê xe máy</td><td align="right">${s.bike.toLocaleString()}đ</td></tr>
                <tr><td>Chi phí khác</td><td align="right">${s.other.toLocaleString()}đ</td></tr>
                <tr class="total-row"><td><b>TỔNG THANH TOÁN</b></td><td align="right"><b>${b.total.toLocaleString()}đ</b></td></tr>
            </table>
            <button class="btn-save" style="margin-top:15px" onclick="window.print()">In Hóa Đơn</button>
        </div>`;
    document.getElementById('modal-overlay').style.display = 'flex';
}

// --- 3. LOGIC BOOKING & CHẶN TRÙNG ---
document.getElementById('bookingForm').onsubmit = function(e) {
    e.preventDefault();
    const room = document.getElementById('roomNumber').value, cin = document.getElementById('checkIn').value, cout = document.getElementById('checkOut').value;
    
    if(new Date(cin) >= new Date(cout)) return alert("Lỗi: Ngày trả phòng phải sau ngày nhận!");
    if(bookings.some(b => b.room === room && cin < b.out && cout > b.in)) return alert("⚠️ Phòng này đã có khách đặt rồi!");

    let tRoom = 0, n = 0, d = new Date(cin), end = new Date(cout);
    const manual = parseFloat(document.getElementById('manualPrice').value) || 0;

    while(d < end) {
        let ds = d.toISOString().split('T')[0];
        if(manual > 0) tRoom += manual;
        else if(HOLIDAYS.includes(ds)) tRoom += 2000000;
        else if(d.getDay() === 6) tRoom += 1500000;
        else tRoom += 1200000;
        d.setDate(d.getDate() + 1); n++;
    }

    bookings.push({
        name: document.getElementById('guestName').value, source: document.getElementById('guestSource').value,
        room, in: cin, out: cout, n, roomPrice: tRoom, total: tRoom,
        extraServices: { food: 0, drink: 0, bike: 0, other: 0 }
    });
    localStorage.setItem('homestayData', JSON.stringify(bookings));
    this.reset(); renderSlideGrid(); alert("Đã lưu booking thành công!");
};

// --- 4. BÁO CÁO & EXCEL ---
function updateReport() {
    const tbody = document.getElementById('reportTableBody'); tbody.innerHTML = '';
    const dateVal = document.getElementById('reportDate').value;
    const monthVal = document.getElementById('reportMonth').value;
    let rev = 0, nights = 0;

    bookings.forEach((b, i) => {
        let match = (reportMode === 'month') ? b.in.startsWith(monthVal) : (b.in === dateVal);
        if(match) {
            rev += b.total; nights += b.n;
            tbody.innerHTML += `
                <tr>
                    <td><b>${b.room}</b></td>
                    <td><a href="javascript:void(0)" class="guest-link" onclick="openInvoice(${i})">${b.name}</a></td>
                    <td>${b.in.slice(5)}➜${b.out.slice(5)}</td>
                    <td><button class="btn-srv" onclick="openServiceModal(${i})">⚙️ Dịch vụ</button></td>
                    <td><b>${b.total.toLocaleString()}đ</b></td>
                    <td><button onclick="delB(${i})" class="btn-exit">✕</button></td>
                </tr>`;
        }
    });
    document.getElementById('totalR').innerText = rev.toLocaleString() + 'đ';
    const days = (reportMode === 'month') ? 30 : 1;
    document.getElementById('totalO').innerText = (Math.round((nights/(10*days))*100)||0) + "%";
    renderAlerts();
}

function exportExcel() {
    if (bookings.length === 0) return alert("Không có dữ liệu!");
    const flat = bookings.map(b => ({
        "Phòng": b.room, "Khách": b.name, "Ngày vào": b.in, "Ngày ra": b.out,
        "Số đêm": b.n, "Tiền phòng": b.roomPrice, "Dịch vụ": (b.total - b.roomPrice), "Tổng cộng": b.total
    }));
    const ws = XLSX.utils.json_to_sheet(flat);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Doanh Thu");
    XLSX.writeFile(wb, `BaoCao_Homestay_${new Date().toISOString().slice(0,10)}.xlsx`);
}

// --- 5. SLIDER LỊCH ---
function moveSlide(days) { slideStartDate.setDate(slideStartDate.getDate() + days); renderSlideGrid(); }
function renderSlideGrid() {
    const header = document.getElementById('gridHeader'), body = document.getElementById('gridBody');
    header.innerHTML = '<th>Phòng</th>'; body.innerHTML = '';
    let dates = [];
    for(let i=0; i<7; i++) {
        let d = new Date(slideStartDate); d.setDate(d.getDate() + i);
        let ds = d.toISOString().split('T')[0]; dates.push(ds);
        header.innerHTML += `<th>${d.getDate()}/${d.getMonth()+1}</th>`;
    }
    for(let r=1; r<=10; r++) {
        let room = 'R' + r;
        let row = `<tr><td class="grid-room-head">${room}</td>`;
        dates.forEach(date => {
            let b = bookings.find(x => x.room === room && date >= x.in && date < x.out);
            row += b ? `<td class="busy">${b.name}</td>` : `<td class="free">Trống</td>`;
        });
        body.innerHTML += row + '</tr>';
    }
}

// --- 6. CẢNH BÁO ---
function renderAlerts() {
    const container = document.getElementById('alert-container'); container.innerHTML = '';
    const today = new Date(); today.setHours(0,0,0,0);
    const limit = new Date(today); limit.setDate(limit.getDate() + 3);

    const alerts = bookings.filter(b => {
        let bDate = new Date(b.in);
        return (bDate >= today && bDate <= limit);
    }).sort((a,b) => new Date(a.in) - new Date(b.in));

    if(alerts.length === 0) { container.innerHTML = '<span>Hiện chưa có khách sắp đến.</span>'; return; }
    alerts.forEach(b => {
        let diff = Math.ceil((new Date(b.in) - today) / 86400000);
        let label = diff === 0 ? "HÔM NAY" : (diff === 1 ? "MAI" : `${diff} ngày tới`);
        container.innerHTML += `<div class="alert-item"><b>${label}: ${b.room}</b><span>${b.name}</span></div>`;
    });
}

// --- KHỞI TẠO ---
function handleAuth() { if(document.getElementById('auth-pass').value === '123') showApp(); else alert("Sai!"); }
function showApp() { 
    document.getElementById('auth-overlay').style.display='none'; document.getElementById('main-content').style.display='block';
    const now = new Date();
    document.getElementById('reportDate').value = now.toISOString().split('T')[0];
    document.getElementById('reportMonth').value = now.toISOString().slice(0, 7);
    initSlideSelectors(); switchTab('input');
}
function initSlideSelectors() {
    const monthSel = document.getElementById('slideMonth'); monthSel.innerHTML = '';
    for(let i=0; i<6; i++) {
        let d = new Date(); d.setMonth(d.getMonth() + i);
        let val = `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}`;
        monthSel.innerHTML += `<option value="${val}">Tháng ${d.getMonth()+1}/${d.getFullYear()}</option>`;
    }
}
function jumpToDate() {
    const [y, m] = document.getElementById('slideMonth').value.split('-').map(Number);
    slideStartDate = new Date(y, m-1, 1);
    slideStartDate.setDate(slideStartDate.getDate() + (parseInt(document.getElementById('slideWeek').value)-1)*7);
    renderSlideGrid();
}
function setReportMode(m, btn) {
    reportMode = m;
    document.querySelectorAll('.f-type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('reportDate').style.display = (m === 'month') ? 'none' : 'block';
    document.getElementById('reportMonth').style.display = (m === 'month') ? 'block' : 'none';
    updateReport();
}
function closeModal() { document.getElementById('modal-overlay').style.display = 'none'; }
function logout() { sessionStorage.clear(); location.reload(); }
function resetData() { if(confirm("⚠️ Xóa hết dữ liệu?")) { localStorage.clear(); location.reload(); } }
function delB(i) { if(confirm("Xóa?")) { bookings.splice(i,1); localStorage.setItem('homestayData', JSON.stringify(bookings)); updateReport(); } }
window.onload = () => { if(sessionStorage.getItem('isLoggedIn')) showApp(); };