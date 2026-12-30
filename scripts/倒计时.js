// Variables used by Scriptable.
// icon-color: blue; icon-glyph: th-large;

// 由 tools/build.mjs 生成；请修改 src/ 后重新生成。独立运行，无外部模块依赖。
// 纯逻辑：不依赖 Scriptable 或 Node，供独立脚本和自动化测试共用。
const InfoLogic = (() => {
  const moduleIds = ["parcels", "trains", "calendar", "countdowns"];
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const clone = value => JSON.parse(JSON.stringify(value));
  function assert(ok, message) { if (!ok) throw new Error(message); }
  function str(value, label, required = false) {
    assert(value === undefined || typeof value === "string", `${label}必须是文字`);
    const result = (value || "").trim();
    assert(!required || result.length > 0, `${label}不能为空`);
    return result;
  }
  function dateParts(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const parts = match.slice(1).map(Number);
    if (parts[0] < 1900 || parts[0] > 9999) return null;
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return date.getUTCFullYear() === parts[0] && date.getUTCMonth() === parts[1] - 1
      && date.getUTCDate() === parts[2] ? parts : null;
  }
  function instant(date, time, offset = "local") {
    const parts = dateParts(date), match = /^(\d{2}):(\d{2})$/.exec(time);
    assert(parts && match && +match[1] < 24 && +match[2] < 60, "日期或时间无效，请使用 YYYY-MM-DD 和 HH:mm");
    if (offset === "local") return new Date(parts[0], parts[1] - 1, parts[2], +match[1], +match[2]).getTime();
    const zone = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
    assert(zone && +zone[2] <= 14 && +zone[3] < 60 && (+zone[2] < 14 || +zone[3] === 0), "时区须为 local 或 +08:00 等 UTC 偏移");
    const minutes = (+zone[2] * 60 + +zone[3]) * (zone[1] === "+" ? 1 : -1);
    return Date.UTC(parts[0], parts[1] - 1, parts[2], +match[1], +match[2]) - minutes * 60000;
  }
  function daysUntil(value, now = new Date()) {
    const parts = dateParts(value);
    assert(parts, "倒计时日期无效");
    return Math.round((Date.UTC(parts[0], parts[1] - 1, parts[2])
      - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  }
  // 1900—2100 农历年表，由 Node/ICU 中国历生成；手机运行不依赖 Intl 或网络。
  const lunarYears = [0x4bd8,0x4ae0,0xa570,0x54d5,0xd260,0xd950,0x16554,0x56a0,0x9ad0,0x55d2,0x4ae0,0xa5b6,0xa4d0,0xd250,0x1d255,0xb540,0xd6a0,0x18da3,0x95b0,0x14977,0x4970,0xa4b0,0x1b0b6,0x6a50,0x6d40,0x1ab54,0x2b60,0x9570,0x52f2,0x4970,0x6566,0xd4a0,0xea50,0x16a95,0x5ad0,0x2b60,0x186e3,0x92e0,0x1c8d7,0xc950,0xd4a0,0x1d8a6,0xb550,0x56a0,0x1a5b4,0x25d0,0x92d0,0xd2b2,0xa950,0xb557,0x6ca0,0xb550,0x15355,0x4db0,0x25b0,0x18573,0x52b0,0xa9a8,0xe950,0x6aa0,0xaea6,0xab50,0x4b60,0xaae4,0xa570,0x5260,0xf263,0xd950,0x5b57,0x56a0,0x96d0,0x4dd5,0x4ad0,0xa4d0,0xd4d4,0xd250,0xd558,0xb540,0xb6a0,0x195a6,0x95b0,0x49b0,0xa974,0xa4b0,0xb27a,0x6a50,0x6d40,0x1ad47,0xab60,0x9570,0x4af5,0x4970,0x64b0,0x74a3,0xea50,0x6b58,0x5ac0,0xab60,0x96e5,0x92e0,0xc960,0xd954,0xd4a0,0xda50,0x7552,0x56a0,0xabb7,0x25d0,0x92d0,0xcab5,0xa950,0xb4a0,0xbca4,0xad50,0x55d9,0x4ba0,0xa5b0,0x15176,0x5270,0xa930,0x7954,0x6aa0,0xad50,0x5b52,0x4b60,0xa6e6,0xa4f0,0x5260,0xea65,0xd520,0xdaa0,0x76a3,0x96d0,0x4afb,0x4ad0,0xa4d0,0x1d0b6,0xd250,0xd520,0xdd45,0xb5a0,0x56d0,0x55b2,0x49b0,0xa577,0xa4b0,0xaa50,0x1b255,0x6d20,0xada0,0x14b63,0x9370,0x49f8,0x4970,0x64b0,0x168a6,0xea50,0x6b20,0x1a6c4,0xaae0,0x92e0,0xd2e3,0xc960,0xd557,0xd4a0,0xda50,0x5d55,0x56a0,0xa6d0,0x55d4,0x92d0,0xa9b8,0xa950,0xb4a0,0xb6a6,0xad50,0x55a0,0xaba4,0xa5b0,0x52b0,0xb273,0x6930,0x7337,0x6aa0,0xad50,0x14b55,0x4b60,0xa570,0x54e4,0xd160,0xe968,0xd520,0xdaa0,0x16aa6,0x56d0,0x4ae0,0xa9d4,0xa2d0,0xd150,0xf252,0xd520];
  const pad = n => String(n).padStart(2, "0");
  const dateString = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  function lunarMonths(year) {
    assert(Number.isInteger(year) && year >= 1900 && year <= 2100, "农历年份须为 1900—2100");
    const bits = lunarYears[year - 1900], leap = bits & 15, months = [];
    for (let month = 1; month <= 12; month++) {
      months.push({ month, leap: false, days: bits & (0x10000 >> month) ? 30 : 29 });
      if (month === leap) months.push({ month, leap: true, days: bits & 0x10000 ? 30 : 29 });
    }
    return months;
  }
  function lunarToSolar(year, month, day, leap = false, clamp = false) {
    const months = lunarMonths(year), index = months.findIndex(m => m.month === month && m.leap === leap);
    assert(index >= 0 && Number.isInteger(day) && day >= 1 && day <= (clamp ? 30 : months[index].days), "农历日期或闰月无效");
    let offset = 0;
    for (let y = 1900; y < year; y++) offset += lunarMonths(y).reduce((n, m) => n + m.days, 0);
    offset += months.slice(0, index).reduce((n, m) => n + m.days, 0) + Math.min(day, months[index].days) - 1;
    const date = new Date(Date.UTC(1900, 0, 31) + offset * 86400000);
    return dateString(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }
  function birthdayParts(event) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(event.date);
    assert(match, "出生日期须为 YYYY-MM-DD");
    const [year, month, day] = match.slice(1).map(Number);
    if (event.calendar === "lunar") lunarToSolar(year, month, day, event.leapMonth === true);
    else assert(dateParts(event.date), "出生日期无效");
    return [year, month, day];
  }
  function countdownEvent(event, now = new Date()) {
    if (!event.calendar || event.calendar === "once") return { ...event, nextDate: event.date, days: daysUntil(event.date, now) };
    const [birthYear, month, day] = birthdayParts(event);
    let nextDate, targetYear = birthYear;
    // 农历腊月可能落在下一阳历年，必须从上一农历年开始查找。
    for (let year = Math.max(birthYear, now.getFullYear() - (event.calendar === "lunar" ? 1 : 0)); year <= (event.calendar === "lunar" ? 2100 : 9999); year++) {
      if (event.calendar === "lunar") {
        const leap = event.leapMonth === true && lunarMonths(year).some(m => m.month === month && m.leap);
        nextDate = lunarToSolar(year, month, day, leap, true);
      } else {
        const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
        nextDate = dateString(year, month, Math.min(day, last));
      }
      if (daysUntil(nextDate, now) >= 0) { targetYear = year; break; }
      nextDate = null;
    }
    assert(nextDate, "下一次生日超出支持年份");
    return { ...event, nextDate, days: daysUntil(nextDate, now), age: Math.max(0, targetYear - birthYear) };
  }
  function ageText(event) {
    return event.age === undefined ? "" : `${event.age}岁`;
  }
  function countdownCaption(event) {
    return event.age === undefined ? event.name : `${event.name} · ${ageText(event)}`;
  }
  function countdownInput(value = "普通") {
    const types = { "普通": ["once", false], "其他": ["once", false], "阳历": ["solar", false], "农历": ["lunar", false], "闰月农历": ["lunar", true] };
    assert(own(types, value), "类型请填：其他、阳历、农历或闰月农历");
    const [calendar, leapMonth] = types[value]; return { calendar, leapMonth };
  }
  const isBirthday = event => event.calendar === "solar" || event.calendar === "lunar";
  const countdownType = event => event?.calendar === "solar" ? "阳历" : event?.calendar === "lunar" ? (event.leapMonth ? "闰月农历" : "农历") : "其他";
  const dayText = days => days > 0 ? `还有 ${days} 天` : days === 0 ? "就是今天" : `已过 ${-days} 天`;
  function iso(value, label) {
    const text = str(value, label, true);
    assert(/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(text) && Number.isFinite(Date.parse(text)), `${label}须为带时区的 ISO 时间`);
    return text;
  }
  function normalizeParcel(input, id, now) {
    assert(input && typeof input === "object" && !Array.isArray(input), "快递记录格式无效");
    const status = input.status === undefined ? "pending" : input.status;
    assert(["pending", "collected"].includes(status), "快递状态须为 pending 或 collected");
    return { id: str(input.id === undefined ? id : input.id, "记录 ID", true),
      company: str(input.company, "快递公司", true), code: str(input.code, "取件码", true),
      station: str(input.station, "驿站"), note: str(input.note, "备注"), status,
      createdAt: iso(input.createdAt === undefined ? now : input.createdAt, "创建时间") };
  }
  function normalizeTrain(input, id, now) {
    assert(input && typeof input === "object" && !Array.isArray(input), "车票记录格式无效");
    const result = { id: str(input.id === undefined ? id : input.id, "记录 ID", true),
      number: str(input.number, "车次", true), from: str(input.from, "出发站", true), to: str(input.to, "到达站", true),
      date: str(input.date, "出发日期", true), time: str(input.time, "出发时间", true),
      endDate: str(input.endDate, "到达日期"), endTime: str(input.endTime, "到达时间"),
      offset: str(input.offset === undefined ? "+08:00" : input.offset, "时区", true),
      seat: str(input.seat, "席别/座位"), note: str(input.note, "备注"),
      createdAt: iso(input.createdAt === undefined ? now : input.createdAt, "创建时间") };
    const start = instant(result.date, result.time, result.offset);
    assert(Boolean(result.endDate) === Boolean(result.endTime), "到达日期和时间需一起填写或一起留空");
    if (result.endDate) assert(instant(result.endDate, result.endTime, result.offset) >= start, "到达时间不能早于出发时间");
    return result;
  }
  function unique(items) {
    const ids = new Set();
    for (const item of items) { assert(!ids.has(item.id), "记录 ID 重复"); ids.add(item.id); }
    return items;
  }
  function defaults() {
    const modules = moduleIds.map(id => ({ id, enabled: id !== "calendar", maxItems: id === "parcels" || id === "countdowns" ? 3 : 2 }));
    return { version: 1, theme: { mode: "system", accent: "#007AFF" }, background: backgroundDefaults(),
      profiles: { default: { modules, hideEmpty: true }, compact: { modules: modules.map(m => ({ ...m, maxItems: 1 })), hideEmpty: true } },
      calendar: { enabled: false, days: 7 } };
  }
  function backgroundDefaults() {
    return { mode: "theme", text: "light", dim: 0.25, photo: null, transparent: { small: null, medium: null, large: null }, calibration: { small: null, medium: null, large: null } };
  }
  function validateBackground(value) {
    if (value === undefined) return backgroundDefaults(); // 兼容此前保存的配置和备份。
    assert(value && ["theme", "photo", "transparent"].includes(value.mode), "背景模式无效");
    assert(["light", "dark"].includes(value.text) && Number.isFinite(value.dim) && value.dim >= 0 && value.dim <= 0.8, "背景文字或遮罩无效");
    const file = name => { assert(name === null || (typeof name === "string" && /^[a-zA-Z0-9_-]+\.png$/.test(name)), "背景文件名无效"); return name; };
    assert(value.transparent && typeof value.transparent === "object", "透明背景配置无效");
    const transparent = {};
    for (const family of ["small", "medium", "large"]) transparent[family] = file(value.transparent[family]);
    const calibration = {};
    for (const family of ["small", "medium", "large"]) {
      const entry = value.calibration?.[family];
      if (entry === undefined || entry === null) { calibration[family] = null; continue; }
      assert(entry && Number.isInteger(entry.width) && Number.isInteger(entry.height) && entry.width >= 100 && entry.height >= 100
        && entry.width * entry.height <= 24000000 && Number.isInteger(entry.position) && entry.position >= 0
        && entry.position < (family === "small" ? 6 : family === "medium" ? 3 : 2), "背景校准配置无效");
      calibration[family] = { width: entry.width, height: entry.height, position: entry.position, rect: cropRect(entry.rect, entry) };
    }
    return { mode: value.mode, text: value.text, dim: value.dim, photo: file(value.photo), transparent, calibration };
  }
  function cropRect(rect, size) {
    assert(size && Number.isFinite(size.width) && Number.isFinite(size.height) && size.width > 0 && size.height > 0, "图片尺寸无效");
    assert(rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isInteger), "裁剪坐标必须是整数像素");
    assert(rect.x >= 0 && rect.y >= 0 && rect.width > 0 && rect.height > 0 && rect.x + rect.width <= size.width && rect.y + rect.height <= size.height, "裁剪范围超出图片");
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }
  function validate(key, input) {
    assert(input && typeof input === "object" && !Array.isArray(input), "数据必须是 JSON 对象");
    if (key === "countdowns") {
      assert(Array.isArray(input.events), "倒计时缺少 events 数组");
      const names = new Set();
      const events = unique(input.events.map(event => {
        assert(event && typeof event === "object", "倒计时格式无效");
        const result = { id: str(event.id, "事件 ID", true), name: str(event.name, "事件名称", true),
          date: str(event.date, "事件日期", true), text: str(event.text, "显示文案") };
        if (event.calendar !== undefined) {
          assert(["once", "solar", "lunar"].includes(event.calendar), "生日历法无效");
          assert(event.leapMonth === undefined || typeof event.leapMonth === "boolean", "闰月标记须为布尔值");
          assert(!event.leapMonth || event.calendar === "lunar", "只有农历生日可选择闰月");
          result.calendar = event.calendar;
          result.leapMonth = event.leapMonth === true;
        }
        if (result.calendar && result.calendar !== "once") birthdayParts(result);
        else assert(dateParts(result.date), "倒计时日期无效");
        assert(!names.has(result.name), "事件名称重复");
        names.add(result.name); return result;
      }));
      return { events, defaultId: events.some(e => e.id === input.defaultId) ? input.defaultId : events[0]?.id || null };
    }
    assert(input.version === 1, "不支持的数据版本，请使用 version: 1");
    if (key === "parcels" || key === "trains") {
      assert(Array.isArray(input.items), "数据缺少 items 数组");
      const normalize = key === "parcels" ? normalizeParcel : normalizeTrain;
      const items = unique(input.items.map(item => normalize(item, undefined, undefined)));
      if (key === "trains") { assert(typeof input.hideEnded === "boolean", "hideEnded 必须是布尔值"); return { version: 1, items, hideEnded: input.hideEnded }; }
      return { version: 1, items };
    }
    if (key === "settings") {
      assert(input.theme && ["system", "light", "dark"].includes(input.theme.mode)
        && /^#[0-9a-fA-F]{6}$/.test(input.theme.accent), "主题模式或颜色无效");
      const profiles = {};
      for (const name of ["default", "compact"]) {
        const profile = input.profiles?.[name];
        assert(profile && Array.isArray(profile.modules) && typeof profile.hideEmpty === "boolean", "面板配置无效");
        const ids = new Set();
        const modules = profile.modules.map(m => {
          assert(m && moduleIds.includes(m.id) && !ids.has(m.id) && typeof m.enabled === "boolean"
            && Number.isInteger(m.maxItems) && m.maxItems >= 1 && m.maxItems <= 20, "模块配置无效（条数 1—20）");
          ids.add(m.id); return { id: m.id, enabled: m.enabled, maxItems: m.maxItems };
        });
        assert(ids.size === moduleIds.length, "模块配置缺少必要模块");
        profiles[name] = { modules, hideEmpty: profile.hideEmpty };
      }
      assert(input.calendar && typeof input.calendar.enabled === "boolean"
        && Number.isInteger(input.calendar.days) && input.calendar.days >= 1 && input.calendar.days <= 30, "日历配置无效");
      return { version: 1, theme: { mode: input.theme.mode, accent: input.theme.accent }, profiles,
        calendar: { enabled: input.calendar.enabled, days: input.calendar.days }, background: validateBackground(input.background) };
    }
    if (key === "calendar") {
      assert(Array.isArray(input.items), "日历缓存格式无效");
      return { version: 1, updatedAt: input.updatedAt === null ? null : iso(input.updatedAt, "日历更新时间"),
        items: input.items.map(item => {
          const result = { title: str(item.title, "日程标题") || "未命名日程",
            start: iso(item.start, "日程开始时间"), end: iso(item.end, "日程结束时间"), allDay: item.allDay === undefined ? false : item.allDay };
          assert(typeof result.allDay === "boolean" && Date.parse(result.end) >= Date.parse(result.start), "日历结束时间或全天标记无效");
          return result;
        }) };
    }
    throw new Error("未知数据类型");
  }
  function empty(key) {
    if (key === "settings") return defaults();
    if (key === "countdowns") return { events: [], defaultId: null };
    if (key === "calendar") return { version: 1, updatedAt: null, items: [] };
    return key === "trains" ? { version: 1, items: [], hideEnded: true } : { version: 1, items: [] };
  }
  function parcels(data) { return data.items.filter(p => p.status === "pending").sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)); }
  function trains(data, now = Date.now()) {
    return data.items.filter(t => !data.hideEnded || instant(t.endDate || t.date, t.endTime || t.time, t.offset) >= now)
      .sort((a, b) => instant(a.date, a.time, a.offset) - instant(b.date, b.time, b.offset));
  }
  function countdowns(data, now = new Date()) {
    return data.events.map(event => countdownEvent(event, now))
      .sort((a, b) => a.nextDate.localeCompare(b.nextDate) || a.name.localeCompare(b.name));
  }
  function countdownGroups(data, now = new Date()) {
    const items = countdowns(data, now);
    return { birthdays: items.filter(isBirthday),
      other: items.filter(event => !isBirthday(event)).sort((a, b) => {
        // 今天及未来事件优先，过期事件留在末尾，最近过期的排在前面。
        if ((a.days < 0) !== (b.days < 0)) return a.days < 0 ? 1 : -1;
        return Math.abs(a.days) - Math.abs(b.days) || a.name.localeCompare(b.name);
      }) };
  }
  function importItems(key, input, uuid, now) {
    const array = Array.isArray(input) ? input : input?.items;
    assert(Array.isArray(array), "请提供 JSON 数组或含 items 的对象");
    const normalize = key === "parcels" ? normalizeParcel : normalizeTrain;
    return unique(array.map(item => normalize(item, uuid(), now)));
  }
  function mergeItems(current, incoming) {
    const ids = new Set(current.map(item => item.id));
    assert(!incoming.some(item => ids.has(item.id)), "导入 ID 与已有记录冲突，未写入任何记录");
    return [...current, ...incoming];
  }
  function validateBackup(input) {
    assert(input && input.format === "scriptable-info-backup" && input.version === 1 && input.data, "备份格式或版本无效");
    const data = {};
    for (const key of ["parcels", "trains", "countdowns", "settings"]) {
      assert(own(input.data, key), `备份缺少 ${key}`); data[key] = validate(key, input.data[key]);
    }
    return data;
  }
  function truncate(value, count) { const chars = Array.from(String(value || "")); return chars.length > count ? chars.slice(0, count - 1).join("") + "…" : chars.join(""); }
  // 点数预算使用保守的小号高度；每行固定单行，禁止自动撑高卡片。
  function metrics(family) {
    return family === "large" ? { height: 248, font: 12, gap: 5, header: 21, row: 18, maxModules: 4 }
      : family === "medium" ? { height: 78, font: 11, gap: 4, header: 18, row: 17, maxModules: 2, columns: 2 }
        : { height: 78, font: 11, gap: 4, header: 18, row: 17, maxModules: 1 };
  }
  function planLayout(sections, family) {
    const m = { ...metrics(family) }, chosen = sections.slice(0, m.maxModules);
    if (chosen.length <= 1) delete m.columns;
    if (m.columns === 2) {
      const plans = chosen.map(s => {
        const rows = []; let used = m.header + 8;
        for (const row of s.rows.slice(0, s.maxItems)) {
          const cost = m.row * (row.lines === 2 ? 2 : 1);
          if (used + cost > m.height) break;
          rows.push(row); used += cost;
        }
        return { ...s, rows, hidden: s.id === "parcels" && Number.isFinite(s.count) ? Math.max(0, s.count - rows.reduce((sum, row) => sum + (row.codes?.length || 0), 0)) : s.rows.length - rows.length, used };
      });
      return { plans, omittedModules: sections.length - plans.length, used: Math.max(0, ...plans.map(p => p.used)), metrics: m };
    }
    const minimumCost = () => chosen.reduce((sum, s) => sum + m.header + 8
      + (s.rows.length ? m.row * (s.rows[0].lines === 2 ? 2 : 1) : 0), 0) + Math.max(0, chosen.length - 1) * m.gap;
    // 至少保留每个卡片的一条有效内容；不足时减少模块，避免只剩标题。
    while (chosen.length > 1 && minimumCost() > m.height) chosen.pop();
    const plans = chosen.map(s => ({ ...s, rows: [], hidden: s.rows.length }));
    const headerCost = plans.length * (m.header + 8) + Math.max(0, plans.length - 1) * m.gap;
    let remaining = Math.max(0, m.height - headerCost);
    // 先给每个模块一行，再按顺序分配额外空间。
    for (let round = 0; round < 20; round++) {
      for (let i = 0; i < plans.length; i++) {
        const row = chosen[i].rows[round];
        const cost = m.row * (row?.lines === 2 ? 2 : 1);
        if (round < Math.min(chosen[i].maxItems, chosen[i].rows.length) && remaining >= cost) {
          plans[i].rows.push(row); plans[i].hidden--; remaining -= cost;
        }
      }
    }
    for (const plan of plans) if (plan.id === "parcels" && Number.isFinite(plan.count)) plan.hidden = Math.max(0, plan.count - plan.rows.reduce((sum, row) => sum + (row.codes?.length || 0), 0));
    return { plans, omittedModules: sections.length - plans.length, used: m.height - remaining, metrics: m };
  }
  // Dashboard 用更清晰的字号层级和分区分隔线；独立列表保留原布局。
  function planDashboard(sections, family, warning = false) {
    const large = family === "large", medium = family === "medium";
    const metrics = { budget: (large ? 211 : medium ? 66 : 60) - (warning ? 15 : 0),
      header: large ? 16 : 14, gap: large ? 8 : 16, maxModules: large ? 4 : medium ? 2 : 1,
      columns: medium ? 2 : 1 };
    const cost = row => row.kind === "parcelGrid" ? 15 : row.lines === 2 ? 32 : 21;
    const chosen = sections.slice(0, metrics.maxModules);
    const plans = chosen.map(section => ({ ...section, rows: [], hidden: section.rows.length }));
    if (metrics.columns === 2) {
      for (let i = 0; i < plans.length; i++) {
        let remaining = metrics.budget - metrics.header;
        for (const row of chosen[i].rows.slice(0, chosen[i].maxItems)) {
          if (cost(row) > remaining) break;
          plans[i].rows.push(row); plans[i].hidden--; remaining -= cost(row);
        }
      }
    } else {
      // 先确保每个分区至少有一条内容，再分配剩余空间。
      const required = () => chosen.slice(0, plans.length).reduce((sum, section) => sum + metrics.header
        + (section.rows.length ? cost(section.rows[0]) : 0), 0) + Math.max(0, plans.length - 1) * metrics.gap;
      while (plans.length > 1 && required() > metrics.budget) plans.pop();
      let remaining = metrics.budget - plans.length * metrics.header - Math.max(0, plans.length - 1) * metrics.gap;
      for (let round = 0; round < 20; round++) {
        for (let i = 0; i < plans.length; i++) {
          const row = chosen[i].rows[round];
          if (row && round < chosen[i].maxItems && cost(row) <= remaining) {
            plans[i].rows.push(row); plans[i].hidden--; remaining -= cost(row);
          }
        }
      }
    }
    const heights = plans.map(section => metrics.header + section.rows.reduce((sum, row) => sum + cost(row), 0));
    const used = metrics.columns === 2 ? Math.max(0, ...heights)
      : heights.reduce((a, b) => a + b, 0) + Math.max(0, plans.length - 1) * metrics.gap;
    for (const plan of plans) if (plan.id === "parcels" && Number.isFinite(plan.count)) plan.hidden = Math.max(0, plan.count - plan.rows.reduce((sum, row) => sum + (row.codes?.length || 0), 0));
    return { plans, metrics, used, omittedModules: sections.length - plans.length };
  }
  return { clone, assert, str, dateParts, instant, daysUntil, dayText, normalizeParcel, normalizeTrain,
    validate, empty, defaults, parcels, trains, countdowns, countdownGroups, isBirthday, countdownEvent, ageText, countdownCaption, countdownInput, countdownType, lunarToSolar, importItems, mergeItems, validateBackup,
    truncate, metrics, planLayout, planDashboard, moduleIds, backgroundDefaults, validateBackground, cropRect };
})();

// 桌面组件像素测量改编自 mzeryck/Widget-Blur，仅复用测量表，未引入模糊算法。
// https://github.com/mzeryck/Widget-Blur/blob/main/widget-blur.js
/*
MIT License

Copyright (c) 2022 Maxwell Zeryck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const InfoWidgetGeometry = (() => {
  const devices = {
  "1136": {
    "width": 640,
    "layout": {
      "small": 282,
      "medium": 584,
      "large": 622,
      "left": 30,
      "right": 332,
      "top": 59,
      "middle": 399,
      "bottom": 399
    }
  },
  "1334": {
    "width": 750,
    "layout": {
      "text": {
        "small": 296,
        "medium": 642,
        "large": 648,
        "left": 54,
        "right": 400,
        "top": 60,
        "middle": 412,
        "bottom": 764
      },
      "notext": {
        "small": 309,
        "medium": 667,
        "large": 667,
        "left": 41,
        "right": 399,
        "top": 67,
        "middle": 425,
        "bottom": 783
      }
    }
  },
  "1624": {
    "width": 750,
    "layout": {
      "small": 310,
      "medium": 658,
      "large": 690,
      "left": 46,
      "right": 394,
      "top": 142,
      "middle": 522,
      "bottom": 902
    }
  },
  "1792": {
    "width": 828,
    "layout": {
      "small": 338,
      "medium": 720,
      "large": 758,
      "left": 55,
      "right": 437,
      "top": 159,
      "middle": 579,
      "bottom": 999
    }
  },
  "2001": {
    "width": 1125,
    "layout": {
      "small": 444,
      "medium": 963,
      "large": 972,
      "left": 81,
      "right": 600,
      "top": 90,
      "middle": 618,
      "bottom": 1146
    }
  },
  "2079": {
    "width": 960,
    "layout": {
      "small": 423,
      "medium": 875,
      "large": 933,
      "left": 42,
      "right": 494,
      "top": 186,
      "middle": 696,
      "bottom": 1206
    }
  },
  "2208": {
    "width": 1242,
    "layout": {
      "small": 471,
      "medium": 1044,
      "large": 1071,
      "left": 99,
      "right": 672,
      "top": 114,
      "middle": 696,
      "bottom": 1278
    }
  },
  "2436": {
    "width": 1125,
    "layout": {
      "x": {
        "small": 465,
        "medium": 987,
        "large": 1035,
        "left": 69,
        "right": 591,
        "top": 213,
        "middle": 783,
        "bottom": 1353
      },
      "mini": {
        "small": 465,
        "medium": 987,
        "large": 1035,
        "left": 69,
        "right": 591,
        "top": 231,
        "middle": 801,
        "bottom": 1371
      }
    }
  },
  "2532": {
    "width": 1170,
    "layout": {
      "small": 474,
      "medium": 1014,
      "large": 1062,
      "left": 78,
      "right": 618,
      "top": 231,
      "middle": 819,
      "bottom": 1407
    }
  },
  "2556": {
    "width": 1179,
    "layout": {
      "text": {
        "small": 474,
        "medium": 1017,
        "large": 1062,
        "left": 81,
        "right": 624,
        "top": 240,
        "middle": 828,
        "bottom": 1416
      },
      "notext": {
        "small": 495,
        "medium": 1047,
        "large": 1047,
        "left": 66,
        "right": 618,
        "top": 243,
        "middle": 795,
        "bottom": 1347
      }
    }
  },
  "2622": {
    "width": 1206,
    "layout": {
      "text": {
        "small": 486,
        "medium": 1032,
        "large": 1098,
        "left": 87,
        "right": 633,
        "top": 261,
        "middle": 872,
        "bottom": 1485
      },
      "notext": {
        "small": 495,
        "medium": 1037,
        "large": 1035,
        "left": 84,
        "right": 626,
        "top": 270,
        "middle": 810,
        "bottom": 1350
      }
    }
  },
  "2688": {
    "width": 1242,
    "layout": {
      "small": 507,
      "medium": 1080,
      "large": 1137,
      "left": 81,
      "right": 654,
      "top": 228,
      "middle": 858,
      "bottom": 1488
    }
  },
  "2778": {
    "width": 1284,
    "layout": {
      "small": 510,
      "medium": 1092,
      "large": 1146,
      "left": 96,
      "right": 678,
      "top": 246,
      "middle": 882,
      "bottom": 1518
    }
  },
  "2796": {
    "width": 1290,
    "layout": {
      "text": {
        "small": 510,
        "medium": 1092,
        "large": 1146,
        "left": 98,
        "right": 681,
        "top": 252,
        "middle": 888,
        "bottom": 1524
      },
      "notext": {
        "small": 530,
        "medium": 1139,
        "large": 1136,
        "left": 75,
        "right": 684,
        "top": 252,
        "middle": 858,
        "bottom": 1464
      }
    }
  },
  "2868": {
    "width": 1320,
    "layout": {
      "text": {
        "small": 510,
        "medium": 1092,
        "large": 1146,
        "left": 114,
        "right": 696,
        "top": 276,
        "middle": 912,
        "bottom": 1548
      },
      "notext": {
        "small": 530,
        "medium": 1138,
        "large": 1136,
        "left": 91,
        "right": 699,
        "top": 276,
        "middle": 882,
        "bottom": 1488
      }
    }
  }
};
  const labels = {text:"小图标（有名称）",notext:"大图标（无名称）",mini:"iPhone 12 / 13 mini",x:"iPhone X / XS / 11 Pro"};
  function options(size) {
    const device = devices[size.height];
    InfoLogic.assert(device && device.width === size.width, `暂未适配此截图尺寸 ${size.width}×${size.height}，请使用本机完整桌面截图；不会猜测裁剪范围。`);
    return device.layout.small ? [{key:"standard",label:"常规桌面"}] : Object.keys(device.layout).map(key=>({key,label:labels[key]}));
  }
  function rect(size, family, position, variant = "standard") {
    const choices = options(size);
    InfoLogic.assert(choices.some(item=>item.key===variant), "桌面布局选项无效");
    InfoLogic.assert(["small","medium","large"].includes(family) && Number.isInteger(position) && position >= 0 && position < (family === "small" ? 6 : family === "medium" ? 3 : 2), "组件尺寸或位置无效");
    const base=devices[size.height].layout, grid=variant === "standard" ? base : base[variant];
    const row=family === "small" ? Math.floor(position/2) : position;
    return InfoLogic.cropRect({x:family === "small" && position%2 ? grid.right : grid.left, y:grid[["top","middle","bottom"][row]], width:family === "small" ? grid.small : grid.medium, height:family === "large" ? grid.large : grid.small},size);
  }
  // 本次用户两张同壁纸截图中，大号顶部矩形的可见边界。
  // 这是该用户布局的截图测量，不是 iPhone 17/iOS 27 的通用官方尺寸。
  // 两张附件均为 588×1280；原分辨率按轴独立换算，允许有重采样误差。
  function measuredIphone17Rect(size) {
    InfoLogic.assert(size && ((size.width === 1206 && size.height === 2622) || (size.width === 588 && size.height === 1280)),
      "此已测量布局仅匹配 iPhone 17 的 1206×2622 完整截图，或你提供的 588×1280 截图。请选择同一显示设置的空白壁纸图。");
    const reference = { x: 38, y: 132, width: 512, height: 534 };
    const x = Math.round(reference.x * size.width / 588), y = Math.round(reference.y * size.height / 1280);
    const right = Math.round((reference.x + reference.width) * size.width / 588);
    const bottom = Math.round((reference.y + reference.height) * size.height / 1280);
    return InfoLogic.cropRect({ x, y, width: right - x, height: bottom - y }, size);
  }
  return {options,rect,measuredIphone17Rect};
})();

// 原生图片处理：透明背景使用内置桌面尺寸表自动裁剪，不创建 WebView。
function cropInfoImage(image, rect) {
  const box = InfoLogic.cropRect(rect, image.size), draw = new DrawContext();
  draw.respectScreenScale = false; draw.opaque = true;
  draw.size = new Size(box.width, box.height);
  draw.drawImageAtPoint(image, new Point(-box.x, -box.y));
  return draw.getImage();
}

function dimInfoImage(image, amount) {
  if (!amount) return image;
  const draw = new DrawContext(); draw.respectScreenScale = false; draw.opaque = true; draw.size = image.size;
  const rect = new Rect(0, 0, image.size.width, image.size.height);
  draw.drawImageInRect(image, rect); draw.setFillColor(new Color("#000000", amount)); draw.fillRect(rect);
  return draw.getImage();
}

// App 内生成一次三种尺寸的图片；Widget 只读取已保存的 PNG，避免每次解码原始大照片。
function photoInfoImage(image, family, amount) {
  const ratio = { small: 1, medium: 2.14, large: 0.955 }[family];
  const width = Math.min(image.size.width, image.size.height * ratio), height = width / ratio;
  const x = (image.size.width - width) / 2, y = (image.size.height - height) / 2;
  const draw = new DrawContext(); draw.respectScreenScale = false; draw.opaque = true;
  const targetWidth = Math.min(1200, Math.round(width));
  draw.size = new Size(targetWidth, Math.max(1, Math.round(targetWidth / ratio)));
  const scale = targetWidth / width;
  draw.drawImageInRect(image, new Rect(-x * scale, -y * scale, image.size.width * scale, image.size.height * scale));
  return dimInfoImage(draw.getImage(), amount);
}

// 自主实现：从本机截图识别紫色校准组件，避免仅凭屏幕分辨率复用旧系统测量。
// 纯像素逻辑同时在本地 WebView 与测试中运行，不上传截图。
function findInfoCalibrationRect(pixels, width, height, family) {
  if (!["small", "medium", "large"].includes(family) || !Number.isInteger(width) || !Number.isInteger(height)
    || width < 100 || height < 100 || width * height > 24000000 || pixels.length !== width * height * 4) throw new Error("校准截图尺寸或数据无效");
  const mask = new Uint8Array(width * height), queue = new Int32Array(width * height);
  for (let i = 0; i < mask.length; i++) {
    const p = i * 4, r = pixels[p], g = pixels[p + 1], b = pixels[p + 2];
    mask[i] = r > 160 && b > 160 && g < 125 && r - g > 90 && b - g > 90 ? 1 : 0;
  }
  const found = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    let head = 0, tail = 1, minX = width, maxX = 0, minY = height, maxY = 0;
    queue[0] = i; mask[i] = 0;
    while (head < tail) {
      const point = queue[head++], x = point % width, y = Math.floor(point / width);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      const visit = next => { if (mask[next]) { mask[next] = 0; queue[tail++] = next; } };
      if (x) visit(point - 1); if (x + 1 < width) visit(point + 1);
      if (y) visit(point - width); if (y + 1 < height) visit(point + width);
    }
    const w = maxX - minX + 1, h = maxY - minY + 1, ratio = w / h;
    const shape = family === "small" ? ratio >= 0.9 && ratio <= 1.1 : family === "medium" ? ratio >= 1.8 && ratio <= 2.5 : ratio >= 0.85 && ratio <= 1.1;
    const size = family === "small" ? w / width >= 0.3 && w / width <= 0.5 : w / width >= 0.7 && w / width <= 0.95;
    if (shape && size && minY > height * 0.025 && maxY < height * 0.87 && tail / (w * h) >= 0.75) {
      found.push({ x: minX, y: minY, width: w, height: h });
    }
  }
  if (found.length !== 1) throw new Error(found.length ? "识别到多个校准组件，请仅保留一个对应尺寸的紫色组件再截图" : "未识别到对应尺寸的紫色校准组件。请确认参数为 calibrate，等紫色背景显示后再截完整桌面图；使用原色图标模式");
  return found[0];
}

function renderInfoCalibrationWidget() {
  const widget = new ListWidget(); widget.backgroundColor = new Color("#FF00FF");
  widget.setPadding(0, 0, 0, 0); widget.addSpacer();
  const text = widget.addText("背景校准\n请截取完整桌面"); text.textColor = new Color("#FFFFFF");
  text.font = Font.semiboldSystemFont(15); text.centerAlignText(); widget.addSpacer();
  return widget;
}

async function measureInfoCalibration(image, family) {
  InfoLogic.assert(config.runsInApp, "只能在 App 内识别校准截图");
  const base64 = Data.fromPNG(image).toBase64String(), view = new WebView();
  view.shouldAllowRequest = request => String(request.url || "").startsWith("data:") || request.url === "about:blank";
  await view.loadHTML(`<html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'"></head><body><img id="photo" src="data:image/png;base64,${base64}"></body></html>`);
  const script = `const family=${JSON.stringify(family)}; const detect=${findInfoCalibrationRect.toString()};
    const photo=document.getElementById('photo'); let finished=false;
    function done(value){if(!finished){finished=true;clearTimeout(timer);completion(value);}}
    const timer=setTimeout(()=>done({error:'校准图片解码超时，请重选完整截图'}),10000);
    function run(){try{const canvas=document.createElement('canvas'); canvas.width=photo.naturalWidth;canvas.height=photo.naturalHeight;
      const context=canvas.getContext('2d');context.drawImage(photo,0,0);
      done({rect:detect(context.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,family)});
    }catch(error){done({error:error.message});}}
    if(photo.complete && photo.naturalWidth)run();else{photo.onload=run;photo.onerror=()=>done({error:'校准图片无法解码'});}`;
  const result = await view.evaluateJavaScript(script, true);
  InfoLogic.assert(result && !result.error, result?.error || "校准结果为空，请重试");
  return InfoLogic.cropRect(result.rect, image.size);
}

// Dashboard 专用呈现层：整张面板、留白和分隔线，保留原独立列表样式。
function renderInfoDashboard({ sections, settings, family, urlFor, warning, backgroundImage, now = new Date() }) {
  const L = InfoLogic, large = family === "large", small = family === "small";
  const mode = settings.theme.mode;
  const adaptive = (light, dark) => mode === "system" ? Color.dynamic(new Color(light), new Color(dark)) : new Color(mode === "dark" ? dark : light);
  const colors = { background: adaptive("#F7F6F2", "#15191D"), text: adaptive("#202A33", "#F1F3F5"),
    muted: adaptive("#67727B", "#A1ABB4"), line: adaptive("#E0E2DF", "#30373D"),
    accent: new Color(settings.theme.accent), tint: new Color(settings.theme.accent, 0.10) };
  if (backgroundImage) {
    const light = settings.background.text === "light";
    colors.text = new Color(light ? "#FFFFFF" : "#17212B");
    colors.muted = new Color(light ? "#FFFFFF" : "#17212B", 0.80);
    colors.line = new Color(light ? "#FFFFFF" : "#17212B", 0.20);
    colors.accent = colors.text; colors.tint = colors.line;
  }
  const widget = new ListWidget(); widget.backgroundColor = colors.background;
  if (backgroundImage) widget.backgroundImage = backgroundImage;
  widget.setPadding(large ? 16 : 12, large ? 18 : 12, large ? 16 : 12, large ? 18 : 12);
  widget.url = urlFor(small ? "refresh" : "dashboard"); widget.refreshAfterDate = new Date(Date.now() + 30 * 60000);
  const text = (stack, value, size, color = colors.text, weight = "regular") => {
    const label = stack.addText(String(value));
    label.font = weight === "rounded" ? Font.boldRoundedSystemFont(size)
      : weight === "medium" ? Font.semiboldSystemFont(size) : Font.systemFont(size);
    label.textColor = color; label.lineLimit = 1; label.minimumScaleFactor = 0.75;
    return label;
  };
  const horizontal = (parent, height) => {
    const stack = parent.addStack(); stack.layoutHorizontally(); stack.centerAlignContent(); stack.size = new Size(0, height); return stack;
  };
  const dateLabel = `${now.getMonth() + 1}月${now.getDate()}日`, weekday = `星期${"日一二三四五六"[now.getDay()]}`;
  const header = horizontal(widget, large ? 42 : 28);
  if (large) {
    const date = header.addStack(); date.layoutVertically();
    text(date, dateLabel, 23, colors.text, "medium"); date.addSpacer(2);
    text(date, `${weekday} · 今日概览`, 10, colors.muted);
  } else {
    text(header, dateLabel, small ? 17 : 19, colors.text, "medium");
    header.addSpacer(7); text(header, weekday, 9, colors.muted);
  }
  header.addSpacer();
  const parcelCount = sections.find(section => section.id === "parcels")?.count || 0;
  if (!small && parcelCount) {
    const badge = header.addStack(); badge.layoutHorizontally(); badge.centerAlignContent();
    badge.setPadding(5, 8, 5, 8); badge.cornerRadius = 8; badge.backgroundColor = colors.tint;
    text(badge, `${parcelCount} 件待取`, 10, colors.accent, "medium");
  }
  header.addSpacer(8);
  text(header, "刷新", 10, colors.accent, "medium").url = urlFor("refresh");
  widget.addSpacer(large ? 10 : 8);
  if (warning) { text(widget, warning, 9, colors.muted); widget.addSpacer(3); }
  if (!sections.length) {
    widget.addSpacer(); text(widget, "暂无信息", large ? 22 : 17, colors.text, "medium");
    widget.addSpacer(5); text(widget, "点按添加快递、行程或重要日期", small ? 9 : 11, colors.muted);
    widget.addSpacer(); return widget;
  }
  const layout = L.planDashboard(sections, family, Boolean(warning));
  const columnMode = family === "medium" && layout.plans.length > 1;
  let columns = widget;
  if (columnMode) { columns = widget.addStack(); columns.layoutHorizontally(); }
  const symbols = { parcels: "shippingbox", trains: "tram", calendar: "calendar", countdowns: "flag" };
  function renderRow(parent, section, row) {
    if (row.kind === "parcelGrid") {
      const line = horizontal(parent, 15);
      const width = small ? 112 : columnMode ? Math.max(108, Math.min(155, (Device.screenSize().width - 96) / 2)) : Math.max(220, Device.screenSize().width - 92);
      row.codes.forEach((code, index) => {
        if (index) line.addSpacer(4);
        const cell = line.addStack(); cell.size = new Size((width - 12) / 4, 0);
        const label = text(cell, code, large ? 12 : 9, colors.text, "rounded");
        label.minimumScaleFactor = 0.35;
      });
      return;
    }
    if (row.kind === "countdown") {
      const line = horizontal(parent, 21);
      text(line, L.truncate(row.name, row.age === undefined ? (small || columnMode ? 7 : 18) : (small || columnMode ? 5 : 12)), large ? 13 : 10);
      if (row.age !== undefined) { line.addSpacer(4); text(line, L.ageText(row), large ? 10 : 8, colors.muted); }
      line.addSpacer();
      const pill = line.addStack(); pill.layoutHorizontally(); pill.centerAlignContent();
      if (large) { pill.setPadding(2, 6, 2, 6); pill.cornerRadius = 5; pill.backgroundColor = row.days < 0 ? colors.line : colors.tint; }
      const value = row.days === 0 ? "今天" : row.days < 0 ? `已过 ${-row.days} 天` : `${row.days} 天`;
      text(pill, value, large ? 12 : 10, row.days < 0 ? colors.muted : colors.accent, "medium");
      return;
    }
    if (row.lines === 2) {
      const item = parent.addStack(); item.layoutVertically(); item.size = new Size(0, 32);
      const route = horizontal(item, 17);
      text(route, L.truncate(row.main, small || columnMode ? 18 : 36), large ? 13 : 10, colors.text, "medium");
      const details = horizontal(item, 15);
      text(details, L.truncate(row.detail, small || columnMode ? 24 : 45), large ? 10 : 9, colors.muted);
      return;
    }
    const line = horizontal(parent, 21);
    text(line, L.truncate(row.main, small || columnMode ? 18 : 36), large ? 13 : 10, row.status ? colors.muted : colors.text);
    if (large && row.detail) { line.addSpacer(); text(line, L.truncate(row.detail, 12), 10, colors.muted); }
  }
  for (let i = 0; i < layout.plans.length; i++) {
    const section = layout.plans[i];
    if (i) {
      if (columnMode) columns.addSpacer(16);
      else {
        widget.addSpacer(3.5);
        const divider = widget.addStack(); divider.size = new Size(0, 1); divider.backgroundColor = colors.line;
        widget.addSpacer(3.5);
      }
    }
    const group = columns.addStack(); group.layoutVertically();
    if (columnMode) {
      const width = Math.max(108, Math.min(155, (Device.screenSize().width - 96) / 2));
      group.size = new Size(width, 0);
    }
    if (!small) group.url = urlFor(section.id);
    const heading = horizontal(group, layout.metrics.header);
    try { const icon = heading.addImage(SFSymbol.named(symbols[section.id]).image); icon.imageSize = new Size(11, 11); icon.tintColor = colors.muted; heading.addSpacer(5); } catch (_) { /* 无此 SF Symbol 时保留标题 */ }
    text(heading, section.title, large ? 10 : 9, colors.muted, "medium");
    heading.addSpacer();
    if (section.hidden) text(heading, `另 ${section.hidden} 条`, 8, colors.muted);
    else if (section.count) text(heading, section.count, 9, colors.muted);
    for (const row of section.rows) renderRow(group, section, row);
  }
  widget.addSpacer();
  const footer = horizontal(widget, 12);
  text(footer, layout.omittedModules ? `还有 ${layout.omittedModules} 个分组 · 点按查看` : small ? "点按管理" : "点按分区管理", 8, colors.muted);
  return widget;
}

// 多多买菜只读提供器：与手动快递记录分开保存，合并展示。
function createPickupProvider(cachePath) {
  const settingKey = "kazeyo-pdd-pickup-read-config-v1";
  const fm = FileManager.local();
  function normalizeSettings(address, token) {
    const base = String(address || "").trim().replace(/\/+$/, "");
    if (!/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(base)) throw Error("请填写 HTTPS Worker 根地址，例如 https://你的名称.workers.dev/");
    const key = String(token || "").trim(); if (!key) throw Error("请填写 READ_TOKEN");
    return { base, token: key };
  }
  function settings() {
    try {
      if (!Keychain.contains(settingKey)) return null;
      const saved = JSON.parse(Keychain.get(settingKey));
      return normalizeSettings(saved.base, saved.token);
    } catch (_) { return null; }
  }
  function packages(value) {
    if (!Array.isArray(value)) throw Error("packages");
    return value.map(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw Error("package");
      const code = typeof item.code === "string" ? item.code.trim()
        : typeof item.code === "number" && Number.isFinite(item.code) ? String(item.code) : "";
      if (!code) throw Error("code");
      return { company: typeof item.company === "string" && item.company.trim() ? item.company.trim() : "多多买菜", code };
    });
  }
  let state = { packages: [], warning: "", updatedAt: "" };
  if (settings() && fm.fileExists(cachePath)) {
    try {
      const saved = JSON.parse(fm.readString(cachePath));
      if (Date.now() - Date.parse(saved.fetchedAt) <= 30 * 60000) {
        state = { packages: packages(saved.packages), warning: "", updatedAt: saved.updatedAt || "" };
      } else state.warning = "多多买菜缓存已过期，请刷新";
    } catch (_) { state.warning = "多多买菜缓存不可用，请刷新"; }
  }
  async function configure() {
    const old = settings(); let values = [old?.base || "", ""];
    while (true) {
      const form = new Alert(); form.title = "多多买菜连接设置";
      form.message = "填写 Worker 根地址和 READ_TOKEN。配置保存在手机钥匙串；不要填写 WRITE_TOKEN 或拼多多 Cookie。修改时令牌留空可沿用原值。";
      form.addTextField("Worker 地址", values[0]); form.addSecureTextField("READ_TOKEN", values[1]);
      form.addAction("保存并读取"); form.addCancelAction("取消");
      if (await form.presentAlert() < 0) return false;
      values = [form.textFieldValue(0), form.textFieldValue(1)];
      try {
        const next = normalizeSettings(values[0], values[1] || old?.token);
        Keychain.set(settingKey, JSON.stringify(next)); return true;
      } catch (error) {
        const warning = new Alert(); warning.title = "请检查连接设置"; warning.message = error.message;
        warning.addAction("重新填写"); await warning.presentAlert();
      }
    }
  }
  async function refresh() {
    const connection = settings();
    if (!connection) { state = { packages: [], warning: "", updatedAt: "" }; return; }
    let request;
    try {
      request = new Request(`${connection.base}/api/latest?key=${encodeURIComponent(connection.token)}`);
      request.timeoutInterval = 15;
      request.headers = { Accept: "application/json", "User-Agent": "Scriptable-Pickup-Check/1.0" };
      const raw = await request.loadJSON();
      if (request.response.statusCode !== 200) throw Error("HTTP");
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      const rows = packages(data?.packages);
      const date = new Date(data.updatedAt);
      state = { packages: rows, warning: "", updatedAt: Number.isNaN(date.getTime()) ? "" : date.toISOString() };
      // 缓存仅保存显示数据，不保存地址或令牌，也不覆盖手动快递数据库。
      try { fm.writeString(cachePath, JSON.stringify({ ...state, fetchedAt: new Date().toISOString() })); } catch (_) { /* 存储失败不影响本次显示 */ }
    } catch (_) {
      const status = request?.response?.statusCode;
      state = { packages: [], updatedAt: "", warning: status === 401 || status === 403
        ? `多多买菜读取被拒绝（HTTP ${status}）` : "多多买菜读取失败，请刷新或检查连接设置" };
      // 失败时不展示旧取件码；本地手动记录继续显示。
      try { if (fm.fileExists(cachePath)) fm.remove(cachePath); } catch (_) { /* 本次仍不使用旧缓存 */ }
    }
  }
  function merged(localItems) {
    const local = localItems.filter(p => p.status === "pending");
    const seen = new Set(), rows = [];
    for (const remote of state.packages) {
      const item = local.find(p => p.company === remote.company && p.code === remote.code)
        || { ...remote, station: "多多买菜", note: "", status: "pending" };
      const key = JSON.stringify([item.company, item.code]);
      if (!seen.has(key)) { rows.push(item); seen.add(key); }
    }
    for (const item of local) {
      const key = JSON.stringify([item.company, item.code]);
      if (!seen.has(key)) { rows.push(item); seen.add(key); }
    }
    return rows;
  }
  return { configure, refresh, merged, snapshot: () => state, configured: () => Boolean(settings()) };
}

// Scriptable 运行层。公共逻辑打包到每个独立脚本，不需要手机安装依赖。
function createInfoSuite() {
  const L = InfoLogic;
  const fm = FileManager.local();
  const root = fm.joinPath(fm.documentsDirectory(), "scriptable-info-data");
  fm.createDirectory(root, true);
  const labels = { parcels: "待取快递", trains: "近期出行", calendar: "日程", countdowns: "生日 / 其他倒计时" };
  const symbols = { parcels: "shippingbox.fill", trains: "tram.fill", calendar: "calendar", countdowns: "flag.fill" };
  const files = { parcels: "parcels.json", trains: "trains.json", settings: "dashboard.json", calendar: "calendar-cache.json" };
  const pathFor = key => key === "countdowns"
    ? fm.joinPath(fm.documentsDirectory(), "scriptable-countdown-events.json") : fm.joinPath(root, files[key]);
  const pickup = createPickupProvider(fm.joinPath(root, "pdd-pickup-cache.json"));
  const uuid = () => UUID.string();
  const nowISO = () => new Date().toISOString();
  let activeProfile = "default";
  let runningKind = "dashboard";
  let countdownSelection = "";
  let appPreviewFamily = ["small", "medium", "large"].includes(config.widgetFamily) ? config.widgetFamily : "large";

  function read(key) {
    const path = pathFor(key);
    if (!fm.fileExists(path)) return { data: L.empty(key), warning: "", readOnly: false };
    try {
      const data = L.validate(key, JSON.parse(fm.readString(path)));
      // 为旧倒计时文件和此前有效数据保留最后一次通过校验的快照。
      try { fm.writeString(path + ".last-good", JSON.stringify(data)); } catch (_) { /* 只读文件仍可展示 */ }
      return { data, warning: "", readOnly: false };
    } catch (_) {
      try {
        const data = L.validate(key, JSON.parse(fm.readString(path + ".last-good")));
        return { data, warning: "原文件损坏，显示上次有效数据", readOnly: true };
      } catch (_) {
        return { data: L.empty(key), warning: "数据文件损坏，请从备份恢复", readOnly: true };
      }
    }
  }
  function editable(key) {
    const state = read(key);
    L.assert(!state.readOnly, `${labels[key] || "配置"}文件损坏，原文件已保留。请在备份与恢复菜单恢复后再修改。`);
    return state.data;
  }
  function write(key, value, recovering = false) {
    const data = L.validate(key, value), path = pathFor(key), json = JSON.stringify(data, null, 2);
    if (!recovering) editable(key);
    // 写入预备文件失败时不触碰原文件；最后有效快照支持下次启动容错。
    fm.writeString(path + ".pending", json);
    if (fm.fileExists(path)) {
      const old = fm.readString(path);
      if (recovering) fm.writeString(path + `.before-restore-${Date.now()}`, old);
      else fm.writeString(path + ".last-good", JSON.stringify(L.validate(key, JSON.parse(old))));
    }
    fm.writeString(path, json);
    fm.writeString(path + ".last-good", json);
    try { fm.remove(path + ".pending"); } catch (_) { /* 可在下次保存覆盖 */ }
    return data;
  }
  async function notify(title, detail) {
    if (!config.runsInApp) return;
    const alert = new Alert(); alert.title = title; alert.message = detail;
    alert.addAction("好的"); await alert.presentAlert();
  }
  async function choose(title, actions, detail = "") {
    L.assert(config.runsInApp, "交互仅能在 Scriptable App 内进行");
    const alert = new Alert(); alert.title = title; alert.message = detail;
    actions.forEach(action => alert.addAction(action)); alert.addCancelAction("返回");
    return await alert.presentSheet();
  }
  async function confirm(title, detail) {
    const alert = new Alert(); alert.title = title; alert.message = detail;
    alert.addDestructiveAction("确认"); alert.addCancelAction("取消");
    return await alert.presentAlert() === 0;
  }
  async function fields(title, specs, detail = "") {
    const alert = new Alert(); alert.title = title; alert.message = detail;
    specs.forEach(([label, value]) => alert.addTextField(label, value || ""));
    alert.addAction("保存"); alert.addCancelAction("取消");
    if (await alert.presentAlert() < 0) return null;
    return specs.map((_, i) => alert.textFieldValue(i).trim());
  }
  async function guarded(action) {
    try { await action(); } catch (error) { await notify("操作未完成", String(error.message || error)); }
  }
  const recordTitle = (key, item) => key === "parcels" ? `${item.status === "collected" ? "已取 · " : ""}${item.company} · ${item.code}`
    : key === "trains" ? `${item.date} ${item.number} ${item.from}→${item.to}` : `${L.isBirthday(item) ? "生日" : "其他"} · ${item.name} · ${item.date}`;
  async function editParcel(existing) {
    let values = existing ? [existing.company, existing.code, existing.station, existing.note] : ["", "", "", ""];
    while (true) {
      const input = await fields(existing ? "编辑快递" : "新增快递", ["快递公司/来源", "取件码", "驿站名称（可选）", "备注（可选）"].map((s, i) => [s, values[i]]));
      if (!input) return;
      values = input;
      try {
        const record = L.normalizeParcel({ ...existing, company: input[0], code: input[1], station: input[2], note: input[3] }, uuid(), nowISO());
        const data = editable("parcels");
        data.items = existing ? data.items.map(p => p.id === existing.id ? record : p) : [...data.items, record];
        write("parcels", data); return;
      } catch (error) { await notify("请检查输入", error.message); }
    }
  }
  async function editTrain(existing) {
    const keys = ["number", "date", "time", "from", "to", "seat", "endDate", "endTime", "offset", "note"];
    const names = ["车次", "出发日期 YYYY-MM-DD", "出发时间 HH:mm", "出发站", "到达站", "席别/座位（可选）", "到达日期（可选）", "到达时间（可选）", "时区，例如 +08:00 或 local", "备注（可选）"];
    let values = keys.map(key => existing?.[key] || (key === "offset" ? "+08:00" : ""));
    while (true) {
      const input = await fields(existing ? "编辑火车票" : "新增火车票", names.map((s, i) => [s, values[i]]), "到达日期和时间一起填；不填时以出发时刻作为隐藏阈值。中国车票建议使用 +08:00。");
      if (!input) return;
      values = input;
      try {
        const raw = { ...existing }; keys.forEach((key, i) => raw[key] = input[i]);
        const record = L.normalizeTrain(raw, uuid(), nowISO()), data = editable("trains");
        data.items = existing ? data.items.map(t => t.id === existing.id ? record : t) : [...data.items, record];
        write("trains", data); return;
      } catch (error) { await notify("请检查输入", error.message); }
    }
  }
  async function chooseCountdownType(birthdayOnly = false) {
    const category = birthdayOnly ? 0 : await choose("选择倒计时类型", ["生日", "其他倒计时"], "生日每年循环并显示年龄；其他倒计时按目标日期计算。");
    if (category < 0) return null;
    if (category === 1) return "其他";
    const calendar = await choose("选择生日历法", ["阳历", "农历", "闰月农历"], "阳历生日选阳历；农历生日选农历，出生在农历闰月选闰月农历。");
    return calendar < 0 ? null : ["阳历", "农历", "闰月农历"][calendar];
  }
  async function editCountdown(existing, initialType = null) {
    let type = existing ? L.countdownType(existing) : initialType === "birthday" ? await chooseCountdownType(true) : initialType || await chooseCountdownType();
    if (!type) return;
    let values = [existing?.name || "", existing?.date || "", existing?.text || ""];
    while (true) {
      const birthday = type !== "其他", alert = new Alert();
      alert.title = existing ? "编辑倒计时" : birthday ? "新增生日" : "新增其他倒计时";
      alert.message = birthday ? `当前：${type}生日。填写出生年月日，每年循环并显示下次生日周岁（如 23岁）。${type === "阳历" ? "2月29日平年按28日。" : "填写农历数字年月日，例如八月十五填 YYYY-08-15。支持1900—2100年；无对应闰月按普通月；三十遇小月按廿九。"}` : "按设备本地日期计算到目标日期的天数，不按年循环。";
      [birthday ? "姓名／生日名称" : "事件名称", birthday ? `${type}出生日期 YYYY-MM-DD` : "目标日期 YYYY-MM-DD", "显示文案（可选）"].forEach((label, i) => alert.addTextField(label, values[i]));
      alert.addAction("保存"); if (existing) alert.addAction("修改类型／历法"); alert.addCancelAction("取消");
      const action = await alert.presentAlert(); if (action < 0) return;
      values = values.map((_, i) => alert.textFieldValue(i).trim());
      if (action === 1) { const selected = await chooseCountdownType(); if (selected) type = selected; continue; }
      try {
        const data = editable("countdowns"), event = { id: existing?.id || uuid(), name: values[0], date: values[1], text: values[2], ...L.countdownInput(type) };
        data.events = existing ? data.events.map(e => e.id === existing.id ? event : e) : [...data.events, event];
        if (!data.defaultId) data.defaultId = event.id;
        write("countdowns", data); return;
      } catch (error) { await notify("请检查输入", error.message); }
    }
  }
  async function readImport() {
    const method = await choose("导入 JSON", ["粘贴 JSON", "选择 JSON 文件"]);
    if (method < 0) return null;
    let content;
    if (method === 0) {
      const input = await fields("粘贴 JSON", [["完整 JSON 内容", ""]]);
      if (!input) return null; content = input[0];
    } else {
      const paths = await DocumentPicker.open(["public.json", "public.plain-text"]);
      if (!paths?.length) return null;
      const fileManager = fm.isFileStoredIniCloud(paths[0]) ? FileManager.iCloud() : fm;
      await fileManager.downloadFileFromiCloud(paths[0]);
      content = fileManager.readString(paths[0]);
    }
    try {
      const parsed = JSON.parse(content);
      L.assert(parsed !== null && typeof parsed === "object", "JSON 内容必须是对象或数组");
      return parsed;
    } catch (_) { throw new Error("JSON 格式不正确，须为对象或数组；未写入任何数据。"); }
  }
  async function importRecords(key) {
    const input = await readImport(); if (input === null) return;
    const incoming = L.importItems(key, input, uuid, nowISO()), data = editable(key);
    if (!incoming.length) { await notify("没有可导入的记录", "JSON 数组为空。"); return; }
    data.items = L.mergeItems(data.items, incoming);
    if (!await confirm(`导入 ${incoming.length} 条记录？`, "将追加到已有数据，所有记录先校验再写入。")) return;
    write(key, data);
  }
  async function deleteRecord(key, record) {
    if (!await confirm("删除这条记录？", "删除后可通过此前导出的备份恢复。")) return;
    const data = editable(key);
    if (key === "countdowns") {
      data.events = data.events.filter(e => e.id !== record.id);
      if (data.defaultId === record.id) data.defaultId = data.events[0]?.id || null;
    } else data.items = data.items.filter(item => item.id !== record.id);
    write(key, data);
  }
  async function addToCalendar(ticket) {
    if (!await confirm("添加到 iOS 日历？", "会请求日历权限并创建独立日程。重复操作会产生重复日程；之后修改车票不会自动同步日历。")) return;
    const calendars = (await Calendar.forEvents()).filter(c => c.allowsContentModifications);
    L.assert(calendars.length, "没有可写入的日历，请检查日历权限。");
    const index = await choose("选择日历", calendars.map(c => c.title)); if (index < 0) return;
    const event = new CalendarEvent();
    event.title = `${ticket.number} ${ticket.from}→${ticket.to}`;
    event.startDate = new Date(L.instant(ticket.date, ticket.time, ticket.offset));
    event.endDate = new Date(ticket.endDate ? L.instant(ticket.endDate, ticket.endTime, ticket.offset) : event.startDate.getTime() + 3600000);
    event.location = ticket.from; event.notes = [ticket.seat, ticket.note].filter(Boolean).join("\n");
    event.calendar = calendars[index]; await event.save();
    await notify("已添加日历", "车票记录仍保存在本地；日历内容可能由系统按你的账户设置同步。");
  }
  async function manage(key) {
    const editor = key === "parcels" ? editParcel : key === "trains" ? editTrain : editCountdown;
    let page = 0;
    while (true) {
      const state = read(key), items = key === "countdowns" ? state.data.events : state.data.items;
      page = Math.min(page, Math.max(0, Math.ceil(items.length / 15) - 1));
      const slice = items.slice(page * 15, page * 15 + 15);
      const actions = key === "countdowns" ? ["添加事件", "添加生日", "预览当前尺寸"] : ["新增记录", "预览当前尺寸"];
      if (key !== "countdowns") actions.push("批量导入 JSON");
      if (key === "trains") actions.push(state.data.hideEnded ? "已结束行程：隐藏（点击切换）" : "已结束行程：显示（点击切换）");
      const offset = actions.length;
      actions.push(...slice.map(item => L.truncate(recordTitle(key, item), 44)));
      if ((page + 1) * 15 < items.length) actions.push("下一页");
      if (page > 0) actions.push("上一页");
      if (key === "parcels") actions.push("刷新取件码", "多多买菜连接设置");
      if (runningKind !== "dashboard") actions.push("面板设置与备份");
      const remoteDetail = key === "parcels" && pickup.configured() ? `\n多多买菜：${pickup.snapshot().warning || (pickup.snapshot().packages.map(p => `${p.company} ${p.code}`).join("；") || "暂无待取包裹")}` : "";
      const result = await choose(`${labels[key]}管理`, actions, `${state.warning || "点选记录可编辑或操作。"} 共 ${items.length} 条${items.length > 15 ? `，第 ${page + 1} 页` : ""}。${remoteDetail}`);
      if (result < 0) return;
      await guarded(async () => {
        if (key === "countdowns") {
          if (result === 0) return await editCountdown(null, "其他");
          if (result === 1) return await editCountdown(null, "birthday");
          if (result === 2) return await preview(key);
        } else {
          if (result === 0) return await editor(null);
          if (result === 1) return await preview(key);
        }
        if (actions[result] === "刷新取件码") { await pickup.refresh(); return await preview(key); }
        if (actions[result] === "多多买菜连接设置") { if (await pickup.configure()) await pickup.refresh(); return; }
        if (actions[result] === "批量导入 JSON") return await importRecords(key);
        if (actions[result] === "面板设置与备份") return await dashboardMenu();
        if (actions[result] === "下一页") { page++; return; }
        if (actions[result] === "上一页") { page--; return; }
        if (key === "trains" && result === 3) { const data = editable(key); data.hideEnded = !data.hideEnded; write(key, data); return; }
        const record = slice[result - offset]; if (!record) return;
        const ops = ["编辑", "删除"];
        if (key === "parcels") ops.push(record.status === "pending" ? "标记已取件" : "恢复为待取件");
        if (key === "trains") ops.push("添加到 iOS 日历");
        const op = await choose(recordTitle(key, record), ops);
        if (op === 0) await editor(record);
        if (op === 1) await deleteRecord(key, record);
        if (op === 2 && key === "parcels") { const data = editable(key); data.items.find(p => p.id === record.id).status = record.status === "pending" ? "collected" : "pending"; write(key, data); }
        if (op === 2 && key === "trains") await addToCalendar(record);
      });
    }
  }
  async function calendarMenu() {
    const settings = editable("settings");
    const action = await choose("日历设置", [settings.calendar.enabled ? "关闭日历读取" : "启用日历并授权读取", "刷新本地日历缓存", "设置读取天数"], "日历默认关闭。小组件只展示缓存，App 内授权/刷新后更新；不在组件中请求权限。");
    if (action === 0) {
      settings.calendar.enabled = !settings.calendar.enabled;
      for (const profile of Object.values(settings.profiles)) profile.modules.find(m => m.id === "calendar").enabled = settings.calendar.enabled;
      write("settings", settings);
      if (settings.calendar.enabled) await refreshCalendar(true);
      else write("calendar", L.empty("calendar"), true);
    }
    if (action === 1) await refreshCalendar(true);
    if (action === 2) {
      const input = await fields("读取天数", [["1—30", String(settings.calendar.days)]]); if (!input) return;
      settings.calendar.days = Number(input[0]); write("settings", settings);
      if (settings.calendar.enabled) await refreshCalendar(true);
    }
  }
  async function refreshCalendar(force = false) {
    if (!config.runsInApp) return;
    const settings = read("settings").data; if (!settings.calendar.enabled) return;
    const cached = read("calendar");
    if (!force && cached.data.updatedAt && Date.now() - Date.parse(cached.data.updatedAt) < 15 * 60000) return;
    const start = new Date(), end = new Date(start); end.setDate(end.getDate() + settings.calendar.days);
    try {
      const events = await CalendarEvent.between(start, end);
      const items = events.map(e => ({ title: e.title || "未命名日程", start: e.startDate.toISOString(), end: e.endDate.toISOString(), allDay: e.isAllDay }));
      write("calendar", { version: 1, updatedAt: nowISO(), items });
    } catch (_) {
      await notify("日历刷新失败", "请检查 Scriptable 的日历权限。原缓存已保留，其他模块不受影响。");
    }
  }
  function backupObject() {
    const data = {};
    for (const key of ["parcels", "trains", "countdowns", "settings"]) {
      const state = read(key); L.assert(!state.readOnly, "存在损坏文件，不能导出不完整的备份。请先恢复有效快照。"); data[key] = state.data;
    }
    return { format: "scriptable-info-backup", version: 1, exportedAt: nowISO(), data };
  }
  function restoreBackup(input) {
    const data = L.validateBackup(input), before = new Map();
    // 全部校验成功后才写；保存原文件及快照，写入失败时回滚已改文件。
    for (const key of Object.keys(data)) {
      for (const path of [pathFor(key), pathFor(key) + ".last-good"]) before.set(path, fm.fileExists(path) ? fm.readString(path) : null);
    }
    try { for (const key of Object.keys(data)) write(key, data[key], true); }
    catch (error) {
      const failed = [];
      for (const [path, original] of before) {
        try { if (original === null) { if (fm.fileExists(path)) fm.remove(path); } else fm.writeString(path, original); }
        catch (_) { failed.push(path.split("/").pop()); }
      }
      throw new Error(failed.length ? `恢复失败，回滚部分失败：${failed.join("、")}。原文件另有 before-restore 副本。` : "恢复失败，原文件已回滚。");
    }
  }
  async function backupMenu() {
    const action = await choose("数据备份与恢复", ["导出全部数据为 JSON 文件", "从 JSON 恢复全部数据", "恢复损坏文件的有效快照"], "备份包含私人数据，仅在你选择的位置保存。恢复会替换全部数据，原文件保留恢复前副本。JSON 不包含背景图片，换设备恢复后需重新选择图片或桌面截图。");
    if (action === 0) await DocumentPicker.exportString(JSON.stringify(backupObject(), null, 2), "信息组件备份.json");
    if (action === 1) {
      const input = await readImport(); if (input === null) return;
      L.validateBackup(input);
      if (!await confirm("替换全部本地数据？", "会替换快递、车票、倒计时和面板配置；原文件保留恢复前副本。")) return;
      restoreBackup(input); await notify("恢复完成", "本地记录和配置已恢复。");
    }
    if (action === 2) {
      const keys = ["parcels", "trains", "countdowns", "settings", "calendar"];
      const index = await choose("选择要恢复的文件", keys.map(k => labels[k] || "面板配置")); if (index < 0) return;
      const key = keys[index], path = pathFor(key);
      L.assert(fm.fileExists(path + ".last-good"), "没有可恢复的有效快照，请导入备份。");
      const data = L.validate(key, JSON.parse(fm.readString(path + ".last-good")));
      if (await confirm("恢复有效快照？", "原文件会保留副本；快照可能不包含最近的修改。")) write(key, data, true);
    }
  }
  async function configureModules() {
    while (true) {
      const data = editable("settings"), profile = data.profiles[activeProfile];
      const actions = profile.modules.map((m, i) => `${i + 1}. ${m.enabled ? "✓" : "○"} ${labels[m.id]} · ${m.id === "countdowns" ? "每组" : "最多"} ${m.id === "countdowns" || m.id === "parcels" ? Math.min(3, m.maxItems) : m.maxItems} ${m.id === "parcels" ? "行（每行4个）" : "条"}`);
      actions.push(profile.hideEmpty ? "空模块：自动隐藏（点击切换）" : "空模块：展示（点击切换）");
      const index = await choose("模块设置", actions, `当前配置：${activeProfile === "default" ? "默认" : "紧凑"}。点选模块，一页调整条数、顺序和显示状态。`);
      if (index < 0) return;
      if (index === profile.modules.length) { profile.hideEmpty = !profile.hideEmpty; write("settings", data); continue; }
      const module = profile.modules[index], limit = module.id === "countdowns" || module.id === "parcels" ? 3 : 20;
      let values = [String(Math.min(limit, module.maxItems)), String(index + 1)];
      while (true) {
        const alert = new Alert(); alert.title = labels[module.id];
        alert.message = `当前${module.enabled ? "启用" : "禁用"}。${module.id === "countdowns" ? "生日和其他各自最多三条。" : module.id === "parcels" ? "每行最多4个取件码，最多3行，共12个。" : "实际条数受组件空间限制。"}`;
        alert.addTextField(`最多${module.id === "parcels" ? "行数" : "条数"} 1—${limit}`, values[0]); alert.addTextField(`显示顺序 1—${profile.modules.length}`, values[1]);
        alert.addAction("保存设置"); alert.addAction(module.enabled ? "禁用并保存" : "启用并保存"); alert.addCancelAction("取消");
        const action = await alert.presentAlert(); if (action < 0) break;
        values = [alert.textFieldValue(0).trim(), alert.textFieldValue(1).trim()];
        const count = Number(values[0]), position = Number(values[1]);
        if (!Number.isInteger(count) || count < 1 || count > limit || !Number.isInteger(position) || position < 1 || position > profile.modules.length) {
          await notify("请检查输入", `条数须为 1—${limit}，顺序须为 1—${profile.modules.length} 的整数。`); continue;
        }
        module.maxItems = count; if (action === 1) module.enabled = !module.enabled;
        profile.modules.splice(index, 1); profile.modules.splice(position - 1, 0, module);
        write("settings", data); break;
      }
    }
  }
  async function themeMenu() {
    const data = editable("settings");
    const mode = await choose("组件主题", ["跟随系统", "浅色", "深色", "修改强调色"], `当前：${{system:"跟随系统", light:"浅色", dark:"深色"}[data.theme.mode]}，强调色 ${data.theme.accent}`); if (mode < 0) return;
    if (mode < 3) data.theme.mode = ["system", "light", "dark"][mode];
    else { const input = await fields("强调色", [["六位 HEX，例如 #007AFF", data.theme.accent]]); if (!input) return; data.theme.accent = input[0]; }
    write("settings", data);
  }
  const backgroundRoot = fm.joinPath(root, "backgrounds");
  const backgroundPath = file => fm.joinPath(backgroundRoot, file);
  const photoFile = (name, family) => name.replace(/\.png$/, `-${family}.png`);
  function backgroundFor(settings, family) {
    const bg = settings.background;
    if (bg.mode === "theme") return { image: null, warning: "" };
    const name = bg.mode === "photo" ? bg.photo && photoFile(bg.photo, family) : bg.transparent[family];
    if (!name) return { image: null, warning: `请在 App 设置${{ small: "小号", medium: "中号", large: "大号" }[family]}背景` };
    try {
      L.assert(fm.fileExists(backgroundPath(name)), "背景文件不存在");
      return { image: fm.readImage(backgroundPath(name)), warning: "" };
    } catch (_) { return { image: null, warning: "背景不可用 · 请在 App 重新选择" }; }
  }
  function saveBackground(settings, images) {
    fm.createDirectory(backgroundRoot, true);
    // 文件名每次不同；取消或保存失败不会改写正在使用的背景。
    const created = [];
    try {
      for (const [name, image] of images) { const path = backgroundPath(name); created.push(path); fm.writeImage(path, image); }
      for (const [name, image] of images) {
        const saved = fm.readImage(backgroundPath(name));
        L.assert(saved && saved.size.width === image.size.width && saved.size.height === image.size.height, "背景图片保存校验失败，请重试");
      }
      write("settings", settings);
      const savedSettings = L.validate("settings", JSON.parse(fm.readString(pathFor("settings"))));
      L.assert(JSON.stringify(savedSettings.background) === JSON.stringify(L.validateBackground(settings.background)), "背景配置保存校验失败，请重试");
    } catch (error) {
      // 配置若已经写入（例如最后快照失败），保留其引用的图片。
      let committed = false;
      try { committed = fm.readString(pathFor("settings")) === JSON.stringify(L.validate("settings", settings), null, 2); } catch (_) {}
      if (!committed) for (const path of created) { try { fm.remove(path); } catch (_) {} }
      throw error;
    }
  }
  const backgroundPositions = family => family === "small" ? ["顶部左侧", "顶部右侧", "中间左侧", "中间右侧", "底部左侧", "底部右侧"]
    : family === "large" ? ["顶部", "底部"] : ["顶部", "中间", "底部"];
  async function confirmEmptyWallpaper() {
    return await choose("确认空白壁纸截图", ["确认：截图中没有组件和 App 图标"], "用于背景的图必须是桌面编辑模式最右侧空白页的完整截图。\n如果图里有日期、日程、倒计时、Scriptable 组件或 App 图标，这些内容会被画进背景，与新文字叠加产生重影。\n如果选错了，请点返回重新选图；程序不会自动擦除截图中的文字。") === 0;
  }
  async function useMeasuredIphone17Background() {
    await notify("选择你提供的第二张截图", "请选择同壁纸的空白桌面完整截图。已为你测量大号顶部的位置，无需紫色校准、拖框或填写坐标。仅匹配你这套 iPhone 17 显示布局，附件压缩换算可能有少量误差。");
    let image; try { image = await Photos.fromLibrary(); } catch (_) { return; }
    const rect = InfoWidgetGeometry.measuredIphone17Rect(image.size);
    if (!await confirmEmptyWallpaper()) return;
    const settings = editable("settings"), bg = settings.background, name = `transparent-${uuid()}.png`;
    bg.mode = "transparent"; bg.transparent.large = name;
    bg.calibration.large = { width: image.size.width, height: image.size.height, position: 0, rect };
    saveBackground(settings, [[name, cropInfoImage(image, rect)]]);
    await presentPreview("dashboard", "large");
  }
  async function calibrationMenu() {
    const size = await choose("校准组件尺寸", ["大号", "中号", "小号"], "先把桌面组件参数改为 calibrate（远程入口填 信息面板|calibrate），截含紫色组件的完整桌面图，再截同壁纸空白页。接下来依次选择这两张截图，保存后改回 default。"); if (size < 0) return;
    const family = ["large", "medium", "small"][size];
    const position = await choose("校准组件的位置", backgroundPositions(family), "选择当前紫色组件所在位置，程序自动测量截图中的真实边界。"); if (position < 0) return;
    let reference; try { reference = await Photos.fromLibrary(); } catch (_) { return; }
    const rect = await measureInfoCalibration(reference, family);
    await notify("再选择空白壁纸截图", "组件边界已自动识别。下一步选择同壁纸、同图标大小和缩放的空白桌面完整截图。将从这张图自动裁剪背景。");
    let image; try { image = await Photos.fromLibrary(); } catch (_) { return; }
    L.assert(image.size.width === reference.size.width && image.size.height === reference.size.height, "两张截图尺寸不同，请使用本机相同缩放的完整截图");
    if (!await confirmEmptyWallpaper()) return;
    const settings = editable("settings"), bg = settings.background, name = `transparent-${uuid()}.png`;
    bg.mode = "transparent"; bg.transparent[family] = name;
    bg.calibration[family] = { width: image.size.width, height: image.size.height, position, rect };
    saveBackground(settings, [[name, cropInfoImage(image, rect)]]);
    await presentPreview("dashboard", family);
  }
  async function makeTransparentBackground(forceLegacy = false) {
    const settings = editable("settings"), bg = settings.background;
    const allowLegacy = forceLegacy || parseInt(Device.systemVersion?.() || "0", 10) < 26;
    if (!allowLegacy && !Object.values(bg.calibration).some(Boolean)) return await calibrationMenu();
    const size = await choose("透明背景尺寸", ["大号", "中号", "小号"], "请选择同壁纸、缩放和图标大小的空白桌面完整截图，不要预裁剪。保存后自动预览。负一屏使用图片背景。"); if (size < 0) return;
    const family = ["large", "medium", "small"][size];
    const positions = backgroundPositions(family);
    const position = await choose("组件在桌面的位置", positions, "根据位置自动裁剪，大号底部从中间一行开始。"); if (position < 0) return;
    let image; try { image = await Photos.fromLibrary(); } catch (_) { return; }
    const calibrated = bg.calibration[family];
    const useCalibration = calibrated && calibrated.position === position && calibrated.width === image.size.width && calibrated.height === image.size.height;
    L.assert(useCalibration || allowLegacy, "此尺寸、位置或截图分辨率尚未匹配本机校准，请使用本机自动校准，避免套旧尺寸错位");
    const choices = useCalibration ? [] : InfoWidgetGeometry.options(image.size);
    let variant = choices[0]?.key;
    if (choices.length > 1) {
      const choice = await choose(image.size.height === 2436 ? "选择 iPhone 型号" : "桌面图标大小", choices.map(item => item.label), "请与当前桌面设置一致，组件宽高和位置会自动匹配。");
      if (choice < 0) return;
      variant = choices[choice].key;
    }
    const rect = useCalibration ? L.cropRect(calibrated.rect, image.size) : InfoWidgetGeometry.rect(image.size, family, position, variant);
    if (!await confirmEmptyWallpaper()) return;
    const name = `transparent-${uuid()}.png`;
    bg.mode = "transparent"; bg.transparent[family] = name;
    saveBackground(settings, [[name, cropInfoImage(image, rect)]]);
    const check = backgroundFor(read("settings").data, family);
    L.assert(check.image && !check.warning, check.warning || "背景读回失败，请重试");
    await presentPreview("dashboard", family);
  }
  async function adjustBackground() {
    while (true) {
      const settings = editable("settings"), bg = settings.background;
      const action = await choose("背景调整", [`文字：${bg.text === "light" ? "白色" : "深色"}（点击切换）`, `相册遮罩：${Math.round(bg.dim * 100)}%`], "透明背景保留原图，不加遮罩。");
      if (action < 0) return;
      if (action === 0) { bg.text = bg.text === "light" ? "dark" : "light"; write("settings", settings); continue; }
      const input = await fields("图片暗色遮罩", [["0—80，百分比", String(Math.round(bg.dim * 100))]]); if (!input) continue;
      L.assert(input[0] !== "" && Number.isFinite(Number(input[0])) && Number(input[0]) >= 0 && Number(input[0]) <= 80, "请填写 0—80 的数字");
      bg.dim = Number(input[0]) / 100;
      if (bg.photo) {
        const image = fm.readImage(backgroundPath(bg.photo)), name = `photo-${uuid()}.png`;
        bg.photo = name;
        saveBackground(settings, [[name, image], ...["small", "medium", "large"].map(family => [photoFile(name, family), photoInfoImage(image, family, bg.dim)])]);
      } else write("settings", settings);
    }
  }
  async function advancedBackground() {
    const action = await choose("背景高级选项", ["本机自动校准", "使用已测量布局（iPhone 17 大号顶部）", "尝试旧系统尺寸表", "恢复主题背景", "使用已保存的透明背景", "使用已保存的相册图片"], "旧尺寸表仅适用于对应桌面布局，未对齐时使用本机校准。恢复主题不会删除已保存图片。");
    if (action < 0) return;
    if (action === 0) return await calibrationMenu();
    if (action === 1) return await useMeasuredIphone17Background();
    if (action === 2) return await makeTransparentBackground(true);
    const settings = editable("settings"), bg = settings.background;
    if (action === 3) bg.mode = "theme";
    if (action === 4) { L.assert(Object.values(bg.transparent).some(Boolean), "请先制作透明背景"); bg.mode = "transparent"; }
    if (action === 5) { L.assert(bg.photo, "请先选择相册图片"); bg.mode = "photo"; }
    write("settings", settings);
  }
  async function backgroundMenu() {
    while (true) {
      const settings = editable("settings"), bg = settings.background;
      const action = await choose("组件背景", ["制作透明背景", "选择相册图片", "调整文字与遮罩", "预览当前背景", "高级选项"], `当前：${{ theme: "主题背景", photo: "图片背景", transparent: "透明背景" }[bg.mode]}。预览尺寸：${{large:"大号",medium:"中号",small:"小号"}[appPreviewFamily]}。制作成功后直接预览，新系统优先使用本机校准。`);
      if (action < 0) return;
      if (action === 0) await makeTransparentBackground();
      if (action === 1) {
        let image; try { image = await Photos.fromLibrary(); } catch (_) { continue; }
        const name = `photo-${uuid()}.png`; bg.mode = "photo"; bg.photo = name;
        saveBackground(settings, [[name, image], ...["small", "medium", "large"].map(family => [photoFile(name, family), photoInfoImage(image, family, bg.dim)])]);
        await presentPreview("dashboard", appPreviewFamily);
      }
      if (action === 2) await adjustBackground();
      if (action === 3) await preview("dashboard");
      if (action === 4) await advancedBackground();
    }
  }
  function palette(theme) {
    const dynamic = (light, dark) => theme.mode === "system" ? Color.dynamic(new Color(light), new Color(dark)) : new Color(theme.mode === "dark" ? dark : light);
    return { background: dynamic("#F2F2F7", "#000000"), card: dynamic("#FFFFFF", "#1C1C1E"),
      text: dynamic("#1C1C1E", "#FFFFFF"), secondary: dynamic("#636366", "#AEAEB2"), accent: new Color(theme.accent) };
  }
  function link(action, family = "") {
    // 指向当前脚本，无需假设其他脚本安装或命名；入口也会转发 queryParameters。
    const scripts = { dashboard: "信息面板", parcels: "快递", trains: "火车票", countdowns: "倒计时" };
    const parameter = scripts[runningKind] + (runningKind === "dashboard" ? `|${activeProfile}` : runningKind === "countdowns" && countdownSelection ? `|${countdownSelection}` : "");
    return `scriptable:///run?scriptName=${encodeURIComponent(Script.name())}&remoteScript=${encodeURIComponent(parameter)}&infoAction=${encodeURIComponent(action)}${action === "refresh" ? `&infoFamily=${encodeURIComponent(family)}` : ""}`;
  }
  function section(key, settings, now = new Date(), group = null) {
    const state = read(key), data = state.data; let rows = [], hint = state.warning;
    const providers = {
      parcels: value => pickup.merged(L.parcels(value)).map(p => ({ main: `${p.code}  ${p.company}`, detail: [p.station, p.note].filter(Boolean).join(" · "), kind: "parcel", code: p.code, company: p.company, station: p.station })),
      trains: value => L.trains(value, now.getTime()).map(t => ({ main: `${t.date.slice(5).replace("-", "/")} ${t.from}→${t.to}`, detail: `${t.number} · ${t.time} · ${t.seat || "座位未填"}`, lines: 2 })),
      countdowns: value => (group ? L.countdownGroups(value, now)[group] : L.countdowns(value, now)).map(e => ({ main: `${L.countdownCaption(e)}：${L.dayText(e.days)}`, detail: `${L.countdownType(e)} · ${e.nextDate}`, kind: "countdown", name: e.name, age: e.age, days: e.days })),
    };
    if (providers[key]) rows = providers[key](data);
    const parcelCount = key === "parcels" ? rows.length : 0;
    if (key === "parcels") {
      const codes = rows.map(row => row.code); rows = [];
      for (let i = 0; i < codes.length; i += 4) rows.push({ kind: "parcelGrid", codes: codes.slice(i, i + 4) });
    }
    if (key === "parcels" && pickup.snapshot().warning) hint = [hint, pickup.snapshot().warning].filter(Boolean).join(" · ");
    if (key === "calendar") {
      if (!settings.calendar.enabled) hint = "未启用日历，请在 App 内授权";
      else {
        const end = new Date(now); end.setDate(end.getDate() + settings.calendar.days);
        rows = data.items.filter(e => Date.parse(e.end) >= now.getTime() && Date.parse(e.start) <= end.getTime())
          .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).map(e => {
            const date = new Date(e.start), pad = n => String(n).padStart(2, "0");
            return { main: `${date.getMonth() + 1}/${date.getDate()} ${e.title}`, detail: e.allDay ? "全天" : `${pad(date.getHours())}:${pad(date.getMinutes())}` };
          });
        if (!data.updatedAt) hint = "请在 App 内刷新日历缓存";
        else if (now.getTime() - Date.parse(data.updatedAt) > 24 * 3600000) hint = "日历缓存超过一天，请刷新";
      }
    }
    if (hint) rows = [{ main: hint, detail: "", status: true }, ...rows];
    return { id: key, group, title: group === "birthdays" ? "生日" : group === "other" ? "其他倒计时" : labels[key], count: key === "parcels" ? parcelCount : rows.length - (hint ? 1 : 0), rows, warning: Boolean(hint), maxItems: key === "countdowns" || key === "parcels" ? 3 : 20 };
  }
  function displaySections(key, settings, now = new Date()) {
    if (key !== "countdowns") return [section(key, settings, now)];
    const groups = ["birthdays", "other"].map(group => section(key, settings, now, group));
    // 空分组不占据展示空间，记录仍保留在共用管理菜单中。
    const visible = groups.filter(group => group.rows.length);
    return visible.length ? visible : [groups[1]];
  }
  function addText(stack, value, font, color) {
    const text = stack.addText(value); text.font = font; text.textColor = color;
    text.lineLimit = 1; text.minimumScaleFactor = 0.8; return text;
  }
  function renderSection(widget, section, m, colors, family) {
    const card = widget.addStack(); card.layoutVertically(); card.setPadding(4, 9, 4, 9);
    if (m.columns === 2) card.size = new Size(120, 0);
    card.backgroundColor = colors.card; card.cornerRadius = 12;
    if (family !== "small") card.url = link(section.id);
    const header = card.addStack(); header.layoutHorizontally(); header.centerAlignContent(); header.size = new Size(0, m.header);
    try { const icon = header.addImage(SFSymbol.named(symbols[section.id]).image); icon.imageSize = new Size(13, 13); icon.tintColor = colors.accent; header.addSpacer(5); } catch (_) { /* 系统没有此符号时保留文字 */ }
    addText(header, `${section.title}${section.count ? ` ${section.count}` : ""}${section.hidden ? ` · 另${section.hidden}条` : ""}`, Font.semiboldSystemFont(m.font), colors.text);
    for (const row of section.rows) {
      if (row.kind === "parcelGrid") {
        const line = card.addStack(); line.layoutHorizontally(); line.centerAlignContent(); line.size = new Size(0, m.row);
        const width = family === "small" || m.columns === 2 ? 102 : Math.max(220, Device.screenSize().width - 78);
        row.codes.forEach((code, index) => {
          if (index) line.addSpacer(4);
          const cell = line.addStack(); cell.size = new Size((width - 12) / 4, 0);
          const label = addText(cell, code, Font.boldRoundedSystemFont(family === "small" ? 10 : 14), colors.text);
          label.minimumScaleFactor = 0.35;
        });
        continue;
      }
      if (row.lines === 2) {
        const item = card.addStack(); item.layoutVertically(); item.size = new Size(0, m.row * 2);
        addText(item, L.truncate(row.main, family === "small" ? 20 : 42), Font.systemFont(m.font), colors.text);
        addText(item, L.truncate(row.detail, family === "small" ? 22 : 42), Font.systemFont(m.font - 1), colors.secondary);
        continue;
      }
      const line = card.addStack(); line.layoutHorizontally(); line.centerAlignContent(); line.size = new Size(0, m.row);
      const primary = L.truncate(row.main, family === "small" || m.columns === 2 ? 20 : 42);
      addText(line, primary, Font.systemFont(m.font), colors.text);
      if (row.detail && family !== "small" && m.columns !== 2) { line.addSpacer(6); addText(line, L.truncate(row.detail, 24), Font.systemFont(m.font - 1), colors.secondary); }
    }
  }
  function renderSelectedCountdown(family, colors) {
    const widget = new ListWidget(); widget.setPadding(12, 12, 12, 12); widget.backgroundColor = colors.background;
    widget.url = link(family === "small" ? "refresh" : "countdowns", family);
    const header = widget.addStack(); header.layoutHorizontally(); header.addSpacer();
    addText(header, "刷新", Font.semiboldSystemFont(11), colors.accent).url = link("refresh", family);
    const nextDay = new Date(); nextDay.setHours(24, 0, 0, 0); widget.refreshAfterDate = nextDay;
    const state = read("countdowns"), event = state.data.events.find(e => e.name === countdownSelection);
    if (state.warning) { addText(widget, state.warning, Font.systemFont(10), colors.secondary); widget.addSpacer(4); }
    if (!event) {
      addText(widget, "找不到事件", Font.semiboldSystemFont(17), colors.text);
      widget.addSpacer(6); addText(widget, `“${L.truncate(countdownSelection, 18)}”不存在，请检查组件参数`, Font.systemFont(11), colors.secondary);
      return widget;
    }
    try {
      const occurrence = L.countdownEvent(event);
      widget.addSpacer(); addText(widget, event.text || event.name, Font.semiboldSystemFont(17), colors.text);
      if (occurrence.age !== undefined) { widget.addSpacer(4); addText(widget, L.ageText(occurrence), Font.systemFont(12), colors.secondary); }
      widget.addSpacer(6); addText(widget, String(Math.abs(occurrence.days)), Font.boldRoundedSystemFont(family === "small" ? 36 : 44), colors.accent);
      addText(widget, L.dayText(occurrence.days), Font.systemFont(12), colors.secondary);
      widget.addSpacer(4); addText(widget, `${L.countdownType(event)} · ${occurrence.nextDate}`, Font.systemFont(11), colors.secondary); widget.addSpacer();
    } catch (error) { addText(widget, String(error.message || error), Font.systemFont(12), colors.secondary); }
    return widget;
  }
  function render(kind, family = config.widgetFamily || "large") {
    const supported = ["small", "medium", "large"].includes(family);
    const settingsState = read("settings"), settings = settingsState.data, colors = palette(settings.theme);
    if (kind === "countdowns" && countdownSelection && supported) return renderSelectedCountdown(family, colors);
    if (kind === "dashboard" && supported) {
      const profile = settings.profiles[activeProfile];
      const sections = profile.modules.filter(m => m.enabled).flatMap(module => {
        try { return displaySections(module.id, settings).map(s => ({ ...s, maxItems: module.id === "countdowns" || module.id === "parcels" ? Math.min(3, module.maxItems) : module.maxItems })); }
        catch (_) { return { id: module.id, title: labels[module.id], count: 0, rows: [{ main: "此模块暂时不可用", detail: "", status: true }], maxItems: 1, warning: true }; }
      }).filter(s => !profile.hideEmpty || s.rows.length || s.warning)
        .map(s => s.rows.length ? s : { ...s, rows: [{ main: "暂无记录", detail: "", status: true }] });
      const background = backgroundFor(settings, family);
      return renderInfoDashboard({ sections, settings, family, urlFor: action => link(action, family), warning: settingsState.warning || background.warning, backgroundImage: background.image });
    }
    const widget = new ListWidget(); widget.setPadding(10, 12, 10, 12); widget.backgroundColor = colors.background;
    widget.url = link(family === "small" ? "refresh" : kind === "dashboard" ? "dashboard" : kind, family);
    widget.refreshAfterDate = new Date(Date.now() + 30 * 60000);
    const now = new Date(), header = widget.addStack(); header.layoutHorizontally(); header.size = new Size(0, 20);
    addText(header, `${now.getMonth() + 1}月${now.getDate()}日 周${"日一二三四五六"[now.getDay()]}`, Font.semiboldSystemFont(13), colors.text);
    header.addSpacer(); addText(header, "刷新", Font.semiboldSystemFont(11), colors.accent).url = link("refresh", family);
    widget.addSpacer(6);
    if (!supported) { addText(widget, "请选择桌面小号、中号或大号组件", Font.systemFont(12), colors.secondary); return widget; }
    if (settingsState.warning) { addText(widget, "配置损坏，使用默认或有效快照", Font.systemFont(10), colors.secondary); widget.addSpacer(3); }
    const sections = displaySections(kind, settings, now);
    if (!sections.length || (sections.length === 1 && !sections[0].rows.length)) {
      addText(widget, "暂无信息，点击组件管理数据", Font.systemFont(12), colors.secondary); widget.addSpacer(); return widget;
    }
    for (const s of sections) if (!s.rows.length) s.rows = [{ main: "暂无记录", detail: "" }];
    const layout = L.planLayout(sections, family);
    // 顶部的配置错误提示占用一行，进一步缩减内容预算。
    if (settingsState.warning) {
      for (let i = layout.plans.length - 1; i >= 0; i--) {
        if (layout.plans[i].rows.length) { layout.plans[i].rows.pop(); layout.plans[i].hidden++; break; }
      }
    }
    let container = widget;
    if (layout.metrics.columns === 2 && layout.plans.length > 1) { container = widget.addStack(); container.layoutHorizontally(); }
    layout.plans.forEach((plan, i) => { if (i) container.addSpacer(layout.metrics.columns === 2 ? 8 : layout.metrics.gap); renderSection(container, plan, layout.metrics, colors, family); });
    if (layout.omittedModules) { widget.addSpacer(3); addText(widget, `另有 ${layout.omittedModules} 个模块 · 大号显示更多`, Font.systemFont(9), colors.secondary); }
    widget.addSpacer(); return widget;
  }
  async function preview(kind) { await presentPreview(kind, appPreviewFamily); }
  async function changePreviewSize() {
    const size = await choose("切换预览尺寸", ["大号", "中号", "小号"]);
    if (size >= 0) await presentPreview("dashboard", ["large", "medium", "small"][size]);
  }
  async function presentPreview(kind, family) {
    appPreviewFamily = family;
    const widget = render(kind, family);
    widget.refreshAfterDate = new Date();
    Script.setWidget(widget);
    await widget[{ large: "presentLarge", medium: "presentMedium", small: "presentSmall" }[family]]();
  }
  async function dashboardMenu() {
    while (true) {
      const action = await choose("信息聚合面板", ["预览聚合组件", "管理快递", "管理火车票", "管理倒计时", "模块设置（显示 / 条数 / 顺序）", "切换预览尺寸", "修改组件主题", "数据备份与恢复", "日历授权与缓存", "切换预览配置（默认/紧凑）", "设置组件背景（透明/图片）"], `当前预览配置：${activeProfile === "default" ? "默认" : "紧凑"}`);
      if (action < 0) return;
      await guarded(async () => {
        if (action === 0) await preview("dashboard");
        if (action >= 1 && action <= 3) await manage(["parcels", "trains", "countdowns"][action - 1]);
        if (action === 4) await configureModules();
        if (action === 5) await changePreviewSize();
        if (action === 6) await themeMenu();
        if (action === 7) await backupMenu();
        if (action === 8) await calendarMenu();
        if (action === 9) activeProfile = activeProfile === "default" ? "compact" : "default";
        if (action === 10) await backgroundMenu();
      });
    }
  }
  async function receiveParcel() {
    const query = args.queryParameters || {}, shortcut = args.shortcutParameter;
    const hasShortcut = shortcut !== undefined && shortcut !== null && shortcut !== "";
    if (query.action !== "add" && !hasShortcut && !query.payload) return false;
    let raw;
    if (query.payload) { try { raw = JSON.parse(query.payload); } catch (_) { throw new Error("URL payload 不是有效 JSON"); } }
    else if (hasShortcut) {
      try { raw = typeof shortcut === "string" ? JSON.parse(shortcut) : shortcut; } catch (_) { throw new Error("快捷指令输入不是有效 JSON"); }
    } else raw = { company: query.company, code: query.code, station: query.station, note: query.note };
    const items = L.importItems("parcels", Array.isArray(raw) ? raw : [raw], uuid, nowISO());
    if (!items.length) return true;
    const data = editable("parcels"); data.items = L.mergeItems(data.items, items);
    if (await confirm(`添加 ${items.length} 条快递？`, "信息来自快捷指令/URL。确认后仅保存到当前设备，不会发送到 GitHub。")) {
      write("parcels", data);
    }
    return true;
  }
  async function run(kind) {
    runningKind = kind;
    const query = args.queryParameters || {};
    const remote = String(query.remoteScript || "");
    const separator = remote.indexOf("|");
    const queryParameter = separator < 0 ? "" : remote.slice(separator + 1);
    const parameter = String(args.widgetParameter || (config.runsInApp ? queryParameter : "")).trim();
    countdownSelection = kind === "countdowns" ? parameter : "";
    let parameterError = "";
    const calibrating = kind === "dashboard" && parameter === "calibrate";
    if (kind === "dashboard") {
      if (["", "default", "compact", "calibrate"].includes(parameter)) activeProfile = calibrating ? "default" : parameter || "default";
      else parameterError = "面板参数只能为 default、compact 或校准用 calibrate";
    }
    const wantsParcels = kind === "parcels" || kind === "dashboard" && !calibrating && !parameterError
      && read("settings").data.profiles[activeProfile].modules.some(m => m.id === "parcels" && m.enabled);
    if (wantsParcels) await pickup.refresh();
    if (config.runsInApp && ["pickup-settings", "pickup-connect"].includes(query.infoAction)) {
      if (await pickup.configure()) await pickup.refresh();
      await presentPreview(kind, ["small", "medium", "large"].includes(query.infoFamily) ? query.infoFamily : appPreviewFamily);
      Script.complete(); return;
    }
    if (config.runsInWidget) {
      if (calibrating) Script.setWidget(renderInfoCalibrationWidget());
      else if (parameterError) {
        const widget = new ListWidget(); widget.addText(parameterError); Script.setWidget(widget);
      } else Script.setWidget(render(kind));
    } else if (config.runsInApp) {
      if (parameterError) await notify("参数提示", parameterError);
      const action = query.infoAction;
      if (action === "refresh" && !parameterError && !calibrating) {
        if (kind === "dashboard") await refreshCalendar();
        const family = ["small", "medium", "large"].includes(query.infoFamily) ? query.infoFamily : appPreviewFamily;
        await presentPreview(kind, family);
        Script.complete(); return;
      }
      const target = L.moduleIds.includes(action) ? action : kind;
      let received = false;
      if (target === "parcels") await guarded(async () => { received = await receiveParcel(); });
      if (!received) {
        if (target === "calendar") await guarded(calendarMenu);
        else if (target === "dashboard") { await refreshCalendar(); await dashboardMenu(); }
        else await manage(target);
      }
      const widget = render(kind, appPreviewFamily);
      widget.refreshAfterDate = new Date();
      Script.setWidget(widget);
    } else Script.setWidget(render(kind));
    Script.complete();
  }
  // 扩展点：新增模块时在逻辑模块清单、section 数据提供器、renderSection 渲染层注册。
  return { run, read, write, editable, render, section, backupObject, restoreBackup, receiveParcel, refreshCalendar, pickup };
}

await createInfoSuite().run("countdowns");
