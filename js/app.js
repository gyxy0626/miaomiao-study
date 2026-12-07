/* ============================================
   喵喵督学 - 应用入口
   注册路由并启动
   ============================================ */
router.register('/', WelcomePage);
router.register('/login', LoginPage);
router.register('/register', RegisterPage);
router.register('/home', HomePage);
router.register('/calendar', CalendarPage);
router.register('/tasks', TasksPage);
router.register('/timer', TimerPage);
router.register('/focus/setup', FocusSetupPage);
router.register('/focus/run', FocusRunPage);
router.register('/focus/summary', FocusSummaryPage);

document.addEventListener('DOMContentLoaded', () => {
  router.start();
});
