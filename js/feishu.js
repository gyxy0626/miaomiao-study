/* ============================================
   喵喵督学 - 飞书 API 封装（第一阶段数据存储）
   ============================================
   多维表格字段设计（在飞书中创建数据表时使用）：

   用户表 users:
     phone(Text) nickname(Text) password(Text)
     inviteCode(Text) createdAt(DateTime)

   邀请码表 inviteCodes:
     code(Text) status(Text: 未使用/已使用)
     usedBy(Text) usedAt(DateTime)

   任务表 tasks:
     userId(Text) name(Text) startDate(Text) dueDate(Text)
     priority(Text) category(Text) completed(Checkbox)
     completedAt(Text) createdAt(Text)

   分类表 categories:
     userId(Text) name(Text) builtin(Checkbox) createdAt(Text)

   喵币流水表 coinLedger:
     userId(Text) delta(Number) reason(Text)
     taskId(Text) createdAt(Text)

   计时记录表 timerRecords:
     userId(Text) mode(Text) configuredDuration(Number)
     elapsedSeconds(Number) endedAt(Text) result(Text)

   专注会话表 focusSessions:
     userId(Text) focusSeconds(Number) restSeconds(Number)
     startedAt(Text) endedAt(Text) status(Text)
     completedRounds(Number) countedFocusSeconds(Number)

   偏好表 preferences:
     userId(Text) lastFocusScheme(Text) timerState(Text)

   ⚠️ 前端直连仅适合演示。正式部署请将本文件的
   _request 指向自己的后端代理，凭证放服务端。
*/

const Feishu = (() => {
  const cfg = () => window.FEISHU_CONFIG || {};
  let tokenCache = { token: null, expireAt: 0 };

  const isConfigured = () => {
    const c = cfg();
    return !!(c.appId && c.appSecret && c.appToken &&
      c.tables && c.tables.users);
  };

  /** 获取 tenant_access_token（带缓存） */
  async function getToken() {
    const c = cfg();
    const now = Date.now();
    if (tokenCache.token && now < tokenCache.expireAt) return tokenCache.token;
    const res = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ app_id: c.appId, app_secret: c.appSecret })
    });
    const data = await res.json();
    if (data.code !== 0) throw new Error('飞书认证失败: ' + data.msg);
    tokenCache = { token: data.tenant_access_token, expireAt: now + (data.expire - 300) * 1000 };
    return tokenCache.token;
  }

  /** 通用请求 */
  async function _request(method, path, body) {
    const token = await getToken();
    const res = await fetch('https://open.feishu.cn' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (data.code !== 0) throw new Error('飞书API错误: ' + data.msg);
    return data.data;
  }

  /** 查询记录（等值过滤） */
  async function listRecords(tableId, filterObj) {
    const c = cfg();
    let searchBody = { page_size: 500 };
    if (filterObj) {
      const conds = Object.entries(filterObj)
        .map(([k, v]) => `CurrentValue.[${k}]="${String(v).replace(/"/g, '\\"')}"`)
        .join(' && ');
      searchBody.filter = { conjunction: 'and', conditions: [{ field_name: '', operator: 'And', value: conds }] };
      // 简化：使用 search 接口的 filter 字符串
    }
    // 使用 SQL 风格查询更简单
    let filterStr = '';
    if (filterObj) {
      filterStr = Object.entries(filterObj)
        .map(([k, v]) => `CurrentValue.[${k}]="${String(v).replace(/"/g, '\\"')}"`)
        .join(' && ');
    }
    const body = filterStr
      ? { page_size: 500, automatic_fields: false, filter: { filter: filterStr } }
      : { page_size: 500 };
    const data = await _request('POST',
      `/open-apis/bitable/v1/apps/${c.appToken}/tables/${tableId}/records/search`,
      body);
    return (data.items || []).map(item => ({ _rid: item.record_id, ...item.fields }));
  }

  /** 新增记录 */
  async function createRecord(tableId, fields) {
    const c = cfg();
    const data = await _request('POST',
      `/open-apis/bitable/v1/apps/${c.appToken}/tables/${tableId}/records`,
      { fields });
    return { _rid: data.record.record_id, ...data.record.fields };
  }

  /** 更新记录 */
  async function updateRecord(tableId, recordId, fields) {
    const c = cfg();
    const data = await _request('PUT',
      `/open-apis/bitable/v1/apps/${c.appToken}/tables/${tableId}/records/${recordId}`,
      { fields });
    return data.record.fields;
  }

  /** 删除记录 */
  async function deleteRecord(tableId, recordId) {
    const c = cfg();
    await _request('DELETE',
      `/open-apis/bitable/v1/apps/${c.appToken}/tables/${tableId}/records/${recordId}`);
  }

  return { isConfigured, listRecords, createRecord, updateRecord, deleteRecord };
})();
