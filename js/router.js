/* ============================================
   喵喵督学 - Hash 路由
   ============================================
   路由表（来自交付文档表格0）：
   01 /            欢迎界面
   02 /login       登录
   03 /register    注册
   04 /home        学习主页
   05 /calendar    每日待办日历
   06 /tasks       每日待办任务（?date=YYYY-MM-DD）
   08 /timer       计时器
   11 /focus/setup 专注模式设置
   12 /focus/run   专注进行中
   13 /focus/summary 专注结束总结
   */
const router = (() => {
  const routes = {};
  let currentPage = null; // 当前页面实例（可销毁）

  function register(path, pageModule) {
    routes[path] = pageModule;
  }

  function parseHash() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, queryStr] = raw.split('?');
    const query = {};
    if (queryStr) {
      queryStr.split('&').forEach(pair => {
        const [k, v] = pair.split('=');
        query[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    return { path: path || '/', query };
  }

  async function render() {
    const { path, query } = parseHash();
    const page = routes[path] || routes['/'];
    // 销毁上一页（清理计时器等）
    if (currentPage && typeof currentPage.destroy === 'function') {
      currentPage.destroy();
    }
    currentPage = null;
    // 滚动复位
    window.scrollTo(0, 0);
    const app = document.getElementById('app');
    app.innerHTML = '';
    currentPage = await page.render(app, query);
  }

  function go(path) {
    location.hash = '#' + path;
  }

  function start() {
    window.addEventListener('hashchange', render);
    render();
  }

  return { register, start, go, render };
})();
