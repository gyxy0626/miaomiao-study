/* ============================================
   喵喵督学 - 认证模块
   ============================================
   第一阶段：邀请码注册 + 手机号密码登录
   后续云端部署：手机号注册（短信验证）等
   */
const auth = (() => {
  /** 当前登录用户（缓存） */
  let currentUser = null;

  async function loadUser() {
    const uid = store.getSession();
    if (!uid) return null;
    if (currentUser && currentUser.id === uid) return currentUser;
    // 本地模式直接查；飞书模式通过 phone 查（uid 即 record_id 时重新拉取）
    const db = JSON.parse(localStorage.getItem('miaomiao_data_v1') || 'null');
    if (db) {
      const u = db.users.find(x => x.id === uid);
      if (u) { currentUser = { id: u.id, phone: u.phone, nickname: u.nickname }; return currentUser; }
    }
    return null;
  }

  /** 登录：手机号 + 密码 */
  async function login(phone, password) {
    if (!isValidPhone(phone)) return { ok: false, msg: '请输入正确的11位手机号' };
    if (!password) return { ok: false, msg: '请输入密码' };
    const user = await store.findUserByPhone(phone);
    if (!user) return { ok: false, msg: '账号不存在，请先注册' };
    if (user.password !== password) return { ok: false, msg: '密码错误，请重试' };
    currentUser = { id: user.id, phone: user.phone, nickname: user.nickname };
    store.setSession(user.id);
    return { ok: true, user: currentUser };
  }

  /** 注册：手机号 + 邀请码 + 密码 + 昵称 */
  async function register({ phone, inviteCode, password, nickname }) {
    if (!isValidPhone(phone)) return { ok: false, msg: '请输入正确的11位手机号' };
    if (!inviteCode || !inviteCode.trim()) return { ok: false, msg: '请输入邀请码' };
    if (!password || password.length < 6 || password.length > 20) {
      return { ok: false, msg: '密码需为6-20位' };
    }
    if (!nickname || nickname.trim().length < 2 || nickname.trim().length > 12) {
      return { ok: false, msg: '昵称需为2-12个字符' };
    }
    const exists = await store.findUserByPhone(phone);
    if (exists) return { ok: false, msg: '该手机号已注册，请直接登录' };

    // 校验邀请码
    const check = await store.validateInviteCode(inviteCode.trim());
    if (!check.ok) return { ok: false, msg: check.msg };

    const user = await store.createUser({
      phone, nickname: nickname.trim(), password, inviteCode: inviteCode.trim()
    });
    // 标记邀请码已使用
    await store.markInviteCodeUsed(inviteCode.trim(), user.id);
    return { ok: true, user };
  }

  function logout() {
    store.clearSession();
    currentUser = null;
  }

  /** 路由守卫：需要登录的页面调用 */
  async function requireLogin() {
    const u = await loadUser();
    if (!u) {
      location.hash = '#/login';
      showToast('请先登录');
      return null;
    }
    return u;
  }

  return { login, register, logout, loadUser, requireLogin };
})();
