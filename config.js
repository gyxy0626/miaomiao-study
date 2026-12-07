/* ============================================
   喵喵督学 - 飞书配置
   ============================================
   第一阶段数据存储：飞书多维表格（Bitable）
   填入以下凭证后，store.js 自动启用飞书模式；
   留空则降级到 localStorage 演示模式。

   ⚠️ 安全提示：前端直连飞书会暴露凭证，仅适合内部演示。
   正式云端部署时，建议将 feishu.js 中的请求指向
   你自己的后端代理（Serverless Function），凭证存服务端。

   飞书配置步骤：
   1. 打开 https://open.feishu.cn 创建企业自建应用
   2. 获取 App ID / App Secret（凭证与基础信息页）
   3. 添加权限：bitable:app（多维表格读写）、
      bitable:app:readonly 等
   4. 创建一个多维表格，获取 app_token（URL 中 table 后那串）
   5. 在表格中创建以下数据表（字段名见 feishu.js 顶部注释）：
      用户表、邀请码表、任务表、分类表、喵币流水表、
      计时记录表、专注会话表、偏好表
   6. 将 app_token 和各数据表 table_id 填入下方
   7. 邀请码表中预存邀请码记录（字段：code、status、usedBy、usedAt）
*/
window.FEISHU_CONFIG = {
  appId: '',            // 飞书应用 App ID
  appSecret: '',        // 飞书应用 App Secret（演示用；正式部署请走后端代理）
  appToken: '',         // 多维表格 app_token
  tables: {
    users: '',          // 用户表 table_id
    inviteCodes: '',    // 邀请码表 table_id
    tasks: '',          // 任务表 table_id
    categories: '',     // 分类表 table_id
    coinLedger: '',     // 喵币流水表 table_id
    timerRecords: '',   // 计时记录表 table_id
    focusSessions: '',  // 专注会话表 table_id
    preferences: ''     // 偏好表 table_id
  }
};
