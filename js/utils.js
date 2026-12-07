/* ============================================
   喵喵督学 - 工具函数
   ============================================ */

/** 日期 → 'YYYY-MM-DD' 本地时区 */
function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 今天 'YYYY-MM-DD' */
function todayStr() { return toDateStr(new Date()); }

/** 'YYYY-MM-DD' → Date（本地时区零点） */
function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 格式化日期显示：M月D日 周X */
const WEEK_NAMES = ['日', '一', '二', '三', '四', '五', '六'];
function fmtDateCN(str) {
  const d = parseDate(str);
  return `${d.getMonth() + 1}月${d.getDate()}日 周${WEEK_NAMES[d.getDay()]}`;
}

/** 秒 → 'HH:MM:SS'（正计时用） */
function fmtHMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map(v => String(v).padStart(2, '0')).join(':');
}

/** 秒 → 'MM:SS'（倒计时用，超1小时自动带小时） */
function fmtMS(totalSec) {
  const s = Math.max(0, Math.ceil(totalSec));
  if (s >= 3600) return fmtHMS(s);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** 分钟数 → 'X小时Y分' 或 'Y分钟' */
function fmtMinutes(min) {
  const m = Math.round(min);
  if (m < 60) return `${m}分钟`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}小时${rest}分` : `${h}小时`;
}

/** 时间 → 'HH:MM' */
function fmtClock(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 生成唯一 ID */
function genId(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** 简单 HTML 转义（防注入） */
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Toast 提示 */
function showToast(msg, duration = 2200) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

/** 手机号校验（中国大陆 11 位） */
function isValidPhone(p) { return /^1[3-9]\d{9}$/.test(p); }

/** 防抖 */
function debounce(fn, wait = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

/** 月份网格：返回覆盖该月所有周的日期数组（含前后月补齐） */
function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const cells = [];
  const cur = new Date(start);
  for (let i = 0; i < 42; i++) {
    cells.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return cells;
}

/** 优先级配置 */
const PRIORITY_META = {
  A: { label: 'A', cls: 'prio-A' },
  B: { label: 'B', cls: 'prio-B' },
  C: { label: 'C', cls: 'prio-C' },
  D: { label: 'D', cls: 'prio-D' }
};

/** 预设分类 */
const DEFAULT_CATEGORIES = ['学习', '生活', '工作', '其他'];
