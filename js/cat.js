/* ============================================
   喵喵督学 - 布丁喵 SVG 组件
   ============================================
   严格遵循《布丁喵IP角色设计规范 V1.0》：
   - 六色：奶油毛色#F6DFBD 焦糖耳斑#D4A17B 描边棕#805F49
           腮红粉#EAB1A0 围巾抹茶绿#708A70 沙漏金#D6A64C
   - 固定识别点：单侧焦糖耳斑、抹茶绿围巾、金色沙漏吊坠
   - 动作场景：挥爪欢迎/用电脑/读书/学习/持沙漏/欢呼/喝茶
   */
const Cat = (() => {
  const C = {
    cream: '#F6DFBD', spot: '#D4A17B', line: '#805F49',
    blush: '#EAB1A0', scarf: '#708A70', gold: '#D6A64C'
  };

  /* ---------- 可复用部件 ---------- */

  /** 头部（含耳、眼、鼻、嘴、腮红） eyes: open|happy|closed */
  function head(x, y, s, eyes = 'open') {
    const eyeOpen = `
      <ellipse cx="${x - 20 * s}" cy="${y - 2 * s}" rx="${6.5 * s}" ry="${8.5 * s}" fill="#43372F"/>
      <ellipse cx="${x + 20 * s}" cy="${y - 2 * s}" rx="${6.5 * s}" ry="${8.5 * s}" fill="#43372F"/>
      <circle cx="${x - 18 * s}" cy="${y - 5 * s}" r="${2.2 * s}" fill="#fff"/>
      <circle cx="${x + 22 * s}" cy="${y - 5 * s}" r="${2.2 * s}" fill="#fff"/>`;
    const eyeHappy = `
      <path d="M ${x - 27 * s} ${y - 2 * s} Q ${x - 20 * s} ${y - 10 * s} ${x - 13 * s} ${y - 2 * s}" fill="none" stroke="#43372F" stroke-width="${2.6 * s}" stroke-linecap="round"/>
      <path d="M ${x + 13 * s} ${y - 2 * s} Q ${x + 20 * s} ${y - 10 * s} ${x + 27 * s} ${y - 2 * s}" fill="none" stroke="#43372F" stroke-width="${2.6 * s}" stroke-linecap="round"/>`;
    const eyeClosed = `
      <path d="M ${x - 27 * s} ${y - 2 * s} Q ${x - 20 * s} ${y + 4 * s} ${x - 13 * s} ${y - 2 * s}" fill="none" stroke="#43372F" stroke-width="${2.6 * s}" stroke-linecap="round"/>
      <path d="M ${x + 13 * s} ${y - 2 * s} Q ${x + 20 * s} ${y + 4 * s} ${x + 27 * s} ${y - 2 * s}" fill="none" stroke="#43372F" stroke-width="${2.6 * s}" stroke-linecap="round"/>`;
    const eyeSvg = eyes === 'happy' ? eyeHappy : eyes === 'closed' ? eyeClosed : eyeOpen;
    return `
      <!-- 左耳（焦糖斑） -->
      <path d="M ${x - 46 * s} ${y - 34 * s} L ${x - 52 * s} ${y - 66 * s} L ${x - 18 * s} ${y - 50 * s} Z"
        fill="${C.spot}" stroke="${C.line}" stroke-width="${3 * s}" stroke-linejoin="round"/>
      <path d="M ${x - 43 * s} ${y - 40 * s} L ${x - 46 * s} ${y - 57 * s} L ${x - 27 * s} ${y - 47 * s} Z" fill="${C.blush}"/>
      <!-- 右耳 -->
      <path d="M ${x + 46 * s} ${y - 34 * s} L ${x + 52 * s} ${y - 66 * s} L ${x + 18 * s} ${y - 50 * s} Z"
        fill="${C.cream}" stroke="${C.line}" stroke-width="${3 * s}" stroke-linejoin="round"/>
      <path d="M ${x + 43 * s} ${y - 40 * s} L ${x + 46 * s} ${y - 57 * s} L ${x + 27 * s} ${y - 47 * s} Z" fill="${C.blush}"/>
      <!-- 脸 -->
      <circle cx="${x}" cy="${y}" r="${50 * s}" fill="${C.cream}" stroke="${C.line}" stroke-width="${3 * s}"/>
      ${eyeSvg}
      <!-- 鼻嘴 -->
      <path d="M ${x - 4.5 * s} ${y + 12 * s} L ${x + 4.5 * s} ${y + 12 * s} L ${x} ${y + 18 * s} Z"
        fill="${C.blush}" stroke="${C.line}" stroke-width="${1.6 * s}" stroke-linejoin="round"/>
      <path d="M ${x} ${y + 18 * s} Q ${x - 5 * s} ${y + 25 * s} ${x - 10 * s} ${y + 20 * s}" fill="none" stroke="${C.line}" stroke-width="${2 * s}" stroke-linecap="round"/>
      <path d="M ${x} ${y + 18 * s} Q ${x + 5 * s} ${y + 25 * s} ${x + 10 * s} ${y + 20 * s}" fill="none" stroke="${C.line}" stroke-width="${2 * s}" stroke-linecap="round"/>
      <!-- 腮红 -->
      <ellipse cx="${x - 33 * s}" cy="${y + 14 * s}" rx="${8 * s}" ry="${5 * s}" fill="${C.blush}" opacity="0.75"/>
      <ellipse cx="${x + 33 * s}" cy="${y + 14 * s}" rx="${8 * s}" ry="${5 * s}" fill="${C.blush}" opacity="0.75"/>`;
  }

  /** 围巾 */
  function scarf(x, y, s) {
    return `
      <path d="M ${x - 34 * s} ${y} Q ${x} ${y + 12 * s} ${x + 34 * s} ${y} L ${x + 34 * s} ${y + 13 * s} Q ${x} ${y + 25 * s} ${x - 34 * s} ${y + 13 * s} Z"
        fill="${C.scarf}" stroke="${C.line}" stroke-width="${2.2 * s}" stroke-linejoin="round"/>`;
  }

  /** 沙漏吊坠 */
  function hourglassPendant(x, y, s) {
    return `
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 6 * s}" stroke="${C.gold}" stroke-width="${2 * s}"/>
      <g transform="translate(${x} ${y + 14 * s})">
        <path d="M ${-7 * s} ${-8 * s} H ${7 * s} L ${4 * s} ${0} L ${7 * s} ${8 * s} H ${-7 * s} L ${-4 * s} ${0} Z"
          fill="${C.gold}" stroke="${C.line}" stroke-width="${1.6 * s}" stroke-linejoin="round"/>
        <path d="M ${-4.5 * s} ${-5.5 * s} H ${4.5 * s} L ${2.5 * s} ${-1 * s} H ${-2.5 * s} Z" fill="#FFF3DC"/>
      </g>`;
  }

  /** 尾巴（焦糖斑纹） */
  function tail(x, y, s, flip = false) {
    const d = flip
      ? `M ${x} ${y} Q ${x - 30 * s} ${y - 6 * s} ${x - 26 * s} ${y - 32 * s}`
      : `M ${x} ${y} Q ${x + 30 * s} ${y - 6 * s} ${x + 26 * s} ${y - 32 * s}`;
    return `<path d="${d}" fill="none" stroke="${C.spot}" stroke-width="${11 * s}" stroke-linecap="round"/>
            <path d="${d}" fill="none" stroke="${C.line}" stroke-width="${14 * s}" stroke-linecap="round" opacity="0"/>`;
  }

  /** 前爪 */
  function paw(x, y, s) {
    return `<ellipse cx="${x}" cy="${y}" rx="${11 * s}" ry="${8.5 * s}" fill="${C.cream}" stroke="${C.line}" stroke-width="${2.4 * s}"/>`;
  }

  function wrap(inner, size = 160) {
    return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="布丁喵">${inner}</svg>`;
  }

  /* ---------- 姿态 ---------- */

  /** 挥爪欢迎（01 欢迎页） */
  function wave(size = 160) {
    const inner = `
      ${tail(150, 165, 1)}
      <!-- 身体 -->
      <ellipse cx="100" cy="150" rx="46" ry="40" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      <!-- 挥起的右爪 -->
      <path d="M 138 128 Q 158 108 162 88" fill="none" stroke="${C.cream}" stroke-width="13" stroke-linecap="round"/>
      <path d="M 138 128 Q 158 108 162 88" fill="none" stroke="${C.line}" stroke-width="16" stroke-linecap="round" opacity="0"/>
      <circle cx="163" cy="84" r="11" fill="${C.cream}" stroke="${C.line}" stroke-width="2.6"/>
      <!-- 左爪 -->
      ${paw(72, 182, 1)}
      <!-- 围巾+吊坠 -->
      ${scarf(100, 112, 1)}
      ${hourglassPendant(100, 128, 1)}
      <!-- 头 -->
      ${head(100, 62, 1, 'happy')}`;
    return wrap(inner, size);
  }

  /** 使用电脑（02 登录页） */
  function computer(size = 150) {
    const inner = `
      <!-- 桌面 -->
      <rect x="30" y="150" width="140" height="8" rx="4" fill="#EFE4CE" stroke="${C.line}" stroke-width="2"/>
      <!-- 电脑屏幕 -->
      <rect x="58" y="96" width="84" height="56" rx="8" fill="#fff" stroke="${C.line}" stroke-width="3"/>
      <rect x="66" y="104" width="52" height="5" rx="2.5" fill="${C.scarf}" opacity="0.6"/>
      <rect x="66" y="114" width="40" height="5" rx="2.5" fill="${C.spot}" opacity="0.7"/>
      <rect x="66" y="124" width="46" height="5" rx="2.5" fill="${C.blush}" opacity="0.8"/>
      <rect x="88" y="152" width="24" height="6" fill="#DDD0C2" stroke="${C.line}" stroke-width="2"/>
      <!-- 猫（在屏幕后探头） -->
      ${tail(152, 148, 0.8, true)}
      <ellipse cx="100" cy="168" rx="40" ry="26" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      ${paw(76, 178, 0.85)}
      ${paw(124, 178, 0.85)}
      ${scarf(100, 128, 0.9)}
      ${head(100, 78, 0.9, 'open')}`;
    return wrap(inner, size);
  }

  /** 翻书读书（03 注册页） */
  function read(size = 150) {
    const inner = `
      <!-- 摊开的书 -->
      <path d="M 40 158 Q 70 148 100 158 Q 130 148 160 158 L 160 168 Q 130 158 100 168 Q 70 158 40 168 Z"
        fill="#fff" stroke="${C.line}" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="100" y1="158" x2="100" y2="168" stroke="${C.line}" stroke-width="2"/>
      <path d="M 52 160 Q 72 154 96 160" fill="none" stroke="${C.scarf}" stroke-width="2.4" opacity="0.7"/>
      <path d="M 104 160 Q 128 154 148 160" fill="none" stroke="${C.spot}" stroke-width="2.4" opacity="0.8"/>
      <!-- 猫趴着 -->
      ${tail(158, 140, 0.85)}
      <ellipse cx="100" cy="140" rx="48" ry="30" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      ${paw(70, 156, 0.8)}
      ${paw(130, 156, 0.8)}
      ${scarf(100, 104, 0.92)}
      ${head(100, 66, 0.92, 'open')}`;
    return wrap(inner, size);
  }

  /** 认真学习（04 主页 / 11 专注设置） */
  function study(size = 150) {
    const inner = `
      ${tail(150, 160, 1)}
      <ellipse cx="100" cy="148" rx="46" ry="40" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      ${paw(74, 180, 1)}
      ${paw(126, 180, 1)}
      ${scarf(100, 110, 1)}
      ${hourglassPendant(100, 126, 1)}
      ${head(100, 60, 1, 'open')}`;
    return wrap(inner, size);
  }

  /** 手持沙漏（08 计时器） */
  function hourglass(size = 150) {
    const inner = `
      ${tail(150, 160, 1)}
      <ellipse cx="100" cy="148" rx="46" ry="40" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      <!-- 双爪捧大沙漏 -->
      <g transform="translate(100 118)">
        <path d="M -16 -22 H 16 L 9 0 L 16 22 H -16 L -9 0 Z" fill="${C.gold}" stroke="${C.line}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M -10 -15 H 10 L 5.5 -2 H -5.5 Z" fill="#FFF3DC"/>
        <path d="M -5.5 4 H 5.5 L 8 15 H -8 Z" fill="#E8C77E"/>
        <rect x="-19" y="-25" width="38" height="4" rx="2" fill="${C.line}"/>
        <rect x="-19" y="21" width="38" height="4" rx="2" fill="${C.line}"/>
      </g>
      ${paw(70, 132, 0.9)}
      ${paw(130, 132, 0.9)}
      ${scarf(100, 108, 0.95)}
      ${head(100, 58, 0.95, 'open')}`;
    return wrap(inner, size);
  }

  /** 举爪欢呼（13 专注总结 / 完成反馈） */
  function cheer(size = 150) {
    const inner = `
      ${tail(150, 162, 1)}
      <ellipse cx="100" cy="150" rx="46" ry="40" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      <!-- 双爪高举 -->
      <path d="M 70 122 Q 52 100 48 78" fill="none" stroke="${C.cream}" stroke-width="13" stroke-linecap="round"/>
      <circle cx="47" cy="74" r="11" fill="${C.cream}" stroke="${C.line}" stroke-width="2.6"/>
      <path d="M 130 122 Q 148 100 152 78" fill="none" stroke="${C.cream}" stroke-width="13" stroke-linecap="round"/>
      <circle cx="153" cy="74" r="11" fill="${C.cream}" stroke="${C.line}" stroke-width="2.6"/>
      ${scarf(100, 112, 1)}
      ${hourglassPendant(100, 128, 1)}
      ${head(100, 62, 1, 'happy')}`;
    return wrap(inner, size);
  }

  /** 喝茶休息（12 专注休息阶段） */
  function tea(size = 150) {
    const inner = `
      ${tail(150, 160, 1)}
      <ellipse cx="100" cy="148" rx="46" ry="40" fill="${C.cream}" stroke="${C.line}" stroke-width="3"/>
      <!-- 茶杯 -->
      <g transform="translate(132 128)">
        <path d="M -12 0 H 12 L 9 20 H -9 Z" fill="#fff" stroke="${C.line}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M -12 0 H 12" stroke="${C.line}" stroke-width="2.4"/>
        <path d="M 12 4 Q 22 8 12 14" fill="none" stroke="${C.line}" stroke-width="2.2"/>
        <path d="M -7 3 Q -3 -6 2 -3 Q 6 -1 8 3" fill="none" stroke="${C.blush}" stroke-width="2" opacity="0.9"/>
      </g>
      ${paw(112, 140, 0.9)}
      ${paw(74, 180, 1)}
      ${scarf(100, 110, 1)}
      ${hourglassPendant(100, 126, 1)}
      ${head(100, 60, 1, 'closed')}`;
    return wrap(inner, size);
  }

  /** 猫爪印（任务完成勾选标记） */
  function pawMark(size = 18, color = '#fff') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <ellipse cx="12" cy="15.5" rx="5.5" ry="4.5" fill="${color}"/>
      <ellipse cx="5.5" cy="10" rx="2.2" ry="3" fill="${color}"/>
      <ellipse cx="9.5" cy="6.5" rx="2.2" ry="3" fill="${color}"/>
      <ellipse cx="14.5" cy="6.5" rx="2.2" ry="3" fill="${color}"/>
      <ellipse cx="18.5" cy="10" rx="2.2" ry="3" fill="${color}"/>
    </svg>`;
  }

  /** 猫爪品牌标识（页脚/顶标） */
  function brandPaw(size = 22, color = '#A75B35') {
    return pawMark(size, color);
  }

  return { wave, computer, read, study, hourglass, cheer, tea, pawMark, brandPaw };
})();
