import { createClient } from '@supabase/supabase-js';

/* ============================================================
   1) เชื่อมต่อ Supabase  (ค่าอ่านจากไฟล์ .env ผ่าน Vite)
   ============================================================ */
const SUPABASE_URL = import.meta.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || SUPABASE_URL.includes('YOUR-PROJECT')) {
  alert('ยังไม่ได้ตั้งค่า SUPABASE_URL และ SUPABASE_ANON_KEY ในไฟล์ .env');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ============================================================
   2) ค่าคงที่และฟังก์ชันช่วย
   ============================================================ */
const $ = (sel) => document.querySelector(sel);
const page = document.body.dataset.page;

const STATUS_LABEL = {
  planned: 'กำหนดการ',
  ongoing: 'กำลังดำเนินการ',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};
const USER_TYPE_LABEL = {
  student: 'นักเรียน',
  college_student: 'นักศึกษา',
  staff: 'บุคลากร',
};
const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
const WEEKDAYS_TH = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

const pad = (n) => String(n).padStart(2, '0');
const toYMD = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;

function escapeHTML(str = '') {
  return String(str ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function formatThaiDate(ymd) {
  if (!ymd) return '-';
  const [y, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS_TH[m - 1]} ${y + 543}`;
}

function showMessage(el, text, type = 'error') {
  if (!el) return;
  el.textContent = text;
  el.className = `message ${type}`;
  el.hidden = false;
}

function setLoading(btn, loading, text) {
  if (!btn) return;
  btn.disabled = loading;
  if (text) btn.textContent = text;
}

function translateError(error) {
  const msg = error?.message || '';
  if (msg.includes('Invalid login credentials')) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if (msg.includes('already registered')) return 'อีเมลนี้ถูกใช้สมัครแล้ว';
  if (msg.includes('Email not confirmed')) return 'กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ';
  if (msg.includes('Password should be')) return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  if (msg.includes('rate limit')) return 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่';
  return msg || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
}

async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) console.error('โหลดโปรไฟล์ไม่สำเร็จ:', error.message);
  return data;
}

// ปุ่ม แสดง/ซ่อน รหัสผ่าน
function initPasswordToggle() {
  document.querySelectorAll('.pw-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'ซ่อน' : 'แสดง';
    });
  });
}

/* ============================================================
   3) หน้าเข้าสู่ระบบ (index.html)
   ============================================================ */
async function initLogin() {
  if (await getSession()) {
    location.replace('calendar.html');
    return;
  }
  initPasswordToggle();

  const msg = $('#message');
  const btn = $('#submitBtn');

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.hidden = true;

    const email = $('#email').value.trim();
    const password = $('#password').value;
    if (!email || !password) {
      return showMessage(msg, 'กรุณากรอกอีเมลและรหัสผ่าน');
    }

    setLoading(btn, true, 'กำลังเข้าสู่ระบบ...');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(btn, false, 'เข้าสู่ระบบ');

    if (error) return showMessage(msg, translateError(error));
    location.replace('calendar.html');
  });
}

/* ============================================================
   4) หน้าสมัครสมาชิก (register.html)
   ============================================================ */
async function initRegister() {
  if (await getSession()) {
    location.replace('calendar.html');
    return;
  }
  initPasswordToggle();

  const form = $('#registerForm');
  const msg = $('#message');
  const btn = $('#submitBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.hidden = true;

    const fullName = $('#fullName').value.trim();
    const userType = $('#userType').value;
    const idNumber = $('#idNumber').value.trim();
    const email = $('#email').value.trim();
    const password = $('#password').value;
    const confirm = $('#confirmPassword').value;

    if (!fullName || !userType || !idNumber || !email || !password) {
      return showMessage(msg, 'กรุณากรอกข้อมูลให้ครบทุกช่อง');
    }
    if (password.length < 6) {
      return showMessage(msg, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
    }
    if (password !== confirm) {
      return showMessage(msg, 'รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
    }

    setLoading(btn, true, 'กำลังสมัครสมาชิก...');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // ข้อมูลนี้จะถูก trigger ใน Supabase คัดลอกไปตาราง profiles
      options: { data: { full_name: fullName, user_type: userType, id_number: idNumber } },
    });
    setLoading(btn, false, 'สมัครสมาชิก');

    if (error) return showMessage(msg, translateError(error));

    if (data.session) {
      location.replace('calendar.html');
    } else {
      form.reset();
      showMessage(
        msg,
        'สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี แล้วกลับมาเข้าสู่ระบบ',
        'success'
      );
    }
  });
}

/* ============================================================
   5) หน้าปฏิทินกิจกรรม (calendar.html)
   ============================================================ */
const state = {
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  events: [],
  profile: null,
  isAdmin: false,
  filter: 'all',
  selectedId: null,
};

async function initCalendar() {
  // ตรวจสิทธิ์: ต้องเข้าสู่ระบบก่อนจึงจะดูได้
  const session = await getSession();
  if (!session) {
    location.replace('index.html');
    return;
  }

  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') location.replace('index.html');
  });

  state.profile = await getProfile(session.user.id);
  state.isAdmin = state.profile?.role === 'admin';

  const name = state.profile?.full_name || session.user.email;
  const type = USER_TYPE_LABEL[state.profile?.user_type];
  $('#userInfo').textContent = type ? `${name} (${type})` : name;
  if (state.isAdmin) $('#addBtn').hidden = false;

  document.body.hidden = false;
  $('#weekdays').innerHTML = WEEKDAYS_TH.map((d) => `<div>${d}</div>`).join('');

  bindCalendarEvents();
  await loadEvents();
}

async function loadEvents() {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('start_date', { ascending: true });

  if (error) {
    return showMessage($('#pageMessage'), 'โหลดกิจกรรมไม่สำเร็จ: ' + error.message);
  }
  $('#pageMessage').hidden = true;
  state.events = data || [];
  renderAll();
}

const matchesFilter = (ev) => state.filter === 'all' || ev.status === state.filter;

function eventsOnDay(ymd) {
  return state.events.filter((ev) => ev.start_date <= ymd && ev.end_date >= ymd && matchesFilter(ev));
}

function monthEvents() {
  const first = toYMD(state.year, state.month, 1);
  const last = toYMD(state.year, state.month, new Date(state.year, state.month + 1, 0).getDate());
  return state.events.filter((ev) => ev.start_date <= last && ev.end_date >= first);
}

function renderAll() {
  $('#monthTitle').textContent = `${MONTHS_TH[state.month]} ${state.year + 543}`;
  renderStats();
  renderGrid();
  renderList();
}

function renderStats() {
  const evs = monthEvents();
  const count = (s) => evs.filter((e) => e.status === s).length;
  const cards = [
    ['all', 'ทั้งหมด', evs.length],
    ['planned', STATUS_LABEL.planned, count('planned')],
    ['ongoing', STATUS_LABEL.ongoing, count('ongoing')],
    ['completed', STATUS_LABEL.completed, count('completed')],
    ['cancelled', STATUS_LABEL.cancelled, count('cancelled')],
  ];
  $('#stats').innerHTML = cards
    .map(
      ([key, label, n]) => `
      <div class="stat-card stat-${key}">
        <span class="stat-num">${n}</span>
        <span class="stat-label">${label}</span>
      </div>`
    )
    .join('');
}

function renderGrid() {
  const { year, month } = state;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const now = new Date();
  const todayYMD = toYMD(now.getFullYear(), now.getMonth(), now.getDate());

  let html = '';
  for (let i = 0; i < firstDay; i++) html += '<div class="day empty"></div>';

  for (let d = 1; d <= daysInMonth; d++) {
    const ymd = toYMD(year, month, d);
    const evs = eventsOnDay(ymd);
    const chips = evs
      .slice(0, 3)
      .map(
        (ev) =>
          `<button class="chip status-${ev.status}" data-id="${ev.id}" title="${escapeHTML(ev.title)}">${escapeHTML(ev.title)}</button>`
      )
      .join('');
    const more = evs.length > 3 ? `<span class="more">+${evs.length - 3} รายการ</span>` : '';
    html += `
      <div class="day ${ymd === todayYMD ? 'today' : ''}">
        <span class="day-num">${d}</span>${chips}${more}
      </div>`;
  }
  $('#days').innerHTML = html;
}

function renderList() {
  const list = monthEvents().filter(matchesFilter);

  if (!list.length) {
    $('#eventList').innerHTML = '<p class="empty-text">ไม่มีกิจกรรมในเดือนนี้</p>';
    return;
  }

  $('#eventList').innerHTML = list
    .map((ev) => {
      const range =
        ev.end_date !== ev.start_date
          ? `${formatThaiDate(ev.start_date)} - ${formatThaiDate(ev.end_date)}`
          : formatThaiDate(ev.start_date);
      return `
      <article class="event-item" data-id="${ev.id}">
        <div>
          <h4>${escapeHTML(ev.title)}</h4>
          <p>${range}${ev.location ? ' • ' + escapeHTML(ev.location) : ''}</p>
        </div>
        <span class="badge status-${ev.status}">${STATUS_LABEL[ev.status]}</span>
      </article>`;
    })
    .join('');
}

/* ---------- รายละเอียดกิจกรรม ---------- */
function showDetail(id) {
  const ev = state.events.find((e) => e.id === id);
  if (!ev) return;
  state.selectedId = id;

  const time =
    ev.start_time || ev.end_time
      ? `${(ev.start_time || '').slice(0, 5)} - ${(ev.end_time || '').slice(0, 5)} น.`
      : 'ไม่ระบุเวลา';
  const dateText =
    ev.end_date !== ev.start_date
      ? `${formatThaiDate(ev.start_date)} ถึง ${formatThaiDate(ev.end_date)}`
      : formatThaiDate(ev.start_date);

  $('#detailBody').innerHTML = `
    <h3>${escapeHTML(ev.title)}</h3>
    <span class="badge status-${ev.status}">${STATUS_LABEL[ev.status]}</span>
    <dl>
      <dt>วันที่</dt><dd>${dateText}</dd>
      <dt>เวลา</dt><dd>${time}</dd>
      <dt>สถานที่</dt><dd>${escapeHTML(ev.location) || '-'}</dd>
      <dt>รายละเอียด</dt><dd>${escapeHTML(ev.description) || '-'}</dd>
    </dl>`;

  $('#editBtn').hidden = !state.isAdmin;
  $('#deleteBtn').hidden = !state.isAdmin;
  $('#detailDialog').showModal();
}

/* ---------- เพิ่ม/แก้ไข/ลบ (เฉพาะผู้ดูแล) ---------- */
function openForm(ev = null) {
  $('#formMessage').hidden = true;
  $('#formTitle').textContent = ev ? 'แก้ไขกิจกรรม' : 'เพิ่มกิจกรรม';
  $('#eventId').value = ev?.id || '';
  $('#evTitle').value = ev?.title || '';
  $('#evDesc').value = ev?.description || '';
  $('#evLocation').value = ev?.location || '';
  $('#evStartDate').value = ev?.start_date || '';
  $('#evEndDate').value = ev?.end_date || '';
  $('#evStartTime').value = ev?.start_time?.slice(0, 5) || '';
  $('#evEndTime').value = ev?.end_time?.slice(0, 5) || '';
  $('#evStatus').value = ev?.status || 'planned';
  $('#formDialog').showModal();
}

async function saveEvent(e) {
  e.preventDefault();
  const msg = $('#formMessage');
  msg.hidden = true;

  const payload = {
    title: $('#evTitle').value.trim(),
    description: $('#evDesc').value.trim() || null,
    location: $('#evLocation').value.trim() || null,
    start_date: $('#evStartDate').value,
    end_date: $('#evEndDate').value,
    start_time: $('#evStartTime').value || null,
    end_time: $('#evEndTime').value || null,
    status: $('#evStatus').value,
  };

  if (!payload.title || !payload.start_date || !payload.end_date) {
    return showMessage(msg, 'กรุณากรอกชื่อกิจกรรมและวันที่');
  }
  if (payload.end_date < payload.start_date) {
    return showMessage(msg, 'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม');
  }

  const id = $('#eventId').value;
  const { error } = id
    ? await supabase.from('events').update(payload).eq('id', id)
    : await supabase.from('events').insert(payload);

  if (error) return showMessage(msg, 'บันทึกไม่สำเร็จ: ' + error.message);

  $('#formDialog').close();
  await loadEvents();
}

async function deleteEvent() {
  if (!state.selectedId) return;
  if (!confirm('ต้องการลบกิจกรรมนี้ใช่หรือไม่?')) return;

  const { error } = await supabase.from('events').delete().eq('id', state.selectedId);
  $('#detailDialog').close();
  if (error) return showMessage($('#pageMessage'), 'ลบไม่สำเร็จ: ' + error.message);
  await loadEvents();
}

/* ---------- ผูกเหตุการณ์ปุ่มต่าง ๆ ---------- */
function bindCalendarEvents() {
  $('#prevBtn').addEventListener('click', () => {
    state.month--;
    if (state.month < 0) { state.month = 11; state.year--; }
    renderAll();
  });
  $('#nextBtn').addEventListener('click', () => {
    state.month++;
    if (state.month > 11) { state.month = 0; state.year++; }
    renderAll();
  });
  $('#todayBtn').addEventListener('click', () => {
    const t = new Date();
    state.year = t.getFullYear();
    state.month = t.getMonth();
    renderAll();
  });
  $('#statusFilter').addEventListener('change', (e) => {
    state.filter = e.target.value;
    renderAll();
  });

  // คลิกกิจกรรมในปฏิทิน หรือในรายการ
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-id]');
    if (target) showDetail(target.dataset.id);
  });

  $('#closeDetail').addEventListener('click', () => $('#detailDialog').close());
  $('#cancelForm').addEventListener('click', () => $('#formDialog').close());
  $('#addBtn').addEventListener('click', () => openForm());
  $('#editBtn').addEventListener('click', () => {
    const ev = state.events.find((x) => x.id === state.selectedId);
    $('#detailDialog').close();
    openForm(ev);
  });
  $('#deleteBtn').addEventListener('click', deleteEvent);
  $('#eventForm').addEventListener('submit', saveEvent);

  $('#logoutBtn').addEventListener('click', async () => {
    await supabase.auth.signOut();
    location.replace('index.html');
  });
}

/* ============================================================
   6) เริ่มทำงานตามหน้าที่เปิดอยู่
   ============================================================ */
if (page === 'login') initLogin();
else if (page === 'register') initRegister();
else if (page === 'calendar') initCalendar();
