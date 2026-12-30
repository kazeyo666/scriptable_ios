// Loon 定时任务。Worker连接配置可由插件[Argument]传入并持久化于本机$persistentStore。
// pdd_pickup_worker_url: Worker根地址
// pdd_pickup_write_token: /api/update使用的上传令牌
(async function () {
  const VERSION = "2026-12-30-loon-v1";
  const log = message => console.log("[PDD自动刷新 " + VERSION + "] " + message);
  let finished = false;
  const done = () => { if (!finished) { finished = true; $done(); } };

  function parseArgument(raw) {
    if (raw === undefined || raw === null || raw === "") return {};
    if (typeof raw === "object") {
      if (Array.isArray(raw)) {
        return Object.assign({}, ...raw.filter(item => item && typeof item === "object" && !Array.isArray(item)));
      }
      return raw;
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) return {};
      if (trimmed[0] === "{") return parseArgument(JSON.parse(trimmed));
      if (trimmed[0] === "[" && trimmed.endsWith("]")) {
        try { return parseArgument(JSON.parse(trimmed)); }
        catch (_) {
          const inner = trimmed.slice(1, -1), comma = inner.indexOf(",");
          if (comma < 0) throw Error("argument");
          return { worker: inner.slice(0, comma).trim(), token: inner.slice(comma + 1).trim() };
        }
      }
      const out = {};
      for (const part of trimmed.split("&")) {
        if (!part) continue;
        const eq = part.indexOf("=");
        if (eq < 0) throw Error("argument");
        const k = decodeURIComponent(part.slice(0, eq)).trim();
        const v = decodeURIComponent(part.slice(eq + 1)).trim();
        if (k) out[k] = v;
      }
      return out;
    }
    return {};
  }

  function httpRequest(method, options) {
    return new Promise((resolve, reject) => {
      const fn = method === "POST" ? $httpClient.post : $httpClient.get;
      fn.call($httpClient, options, (error, response, data) => {
        if (error) { reject(new Error("network")); return; }
        const status = Number(response && (response.status !== undefined ? response.status : response.statusCode) || 0);
        resolve({ status, body: data == null ? "" : String(data) });
      });
    });
  }

  function extract(html) {
    const match = html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script\s*>/i);
    if (!match) { log("没有__NEXT_DATA__，无法确认取件状态；保留旧数据"); return null; }
    let data;
    try { data = JSON.parse(match[1]); } catch (_) { log("JSON解析失败，无法确认取件状态；保留旧数据"); return null; }
    const entries = data?.props?.pageProps?.serverData;
    const entry = Array.isArray(entries) ? entries.find(item => item?.key === "queryStationPackageInfo") : null;
    const result = entry?.res?.result;
    if (!entry || !entry.res || entry.res.success === false || !result || typeof result !== "object" || Array.isArray(result)) {
      log("缺少有效包裹业务结果，无法确认取件状态；保留旧数据"); return null;
    }
    const groups = result.combine_list;
    log("combine_list类型: " + (Array.isArray(groups) ? "array(" + groups.length + ")" : typeof groups));
    // 包裹取走后会从业务结果消失。成功业务响应中的缺省/空列表才视为无待取件。
    if (groups == null) { log("业务查询成功，已查不到待取包裹"); return []; }
    if (!Array.isArray(groups)) { log("包裹列表格式异常，保留旧数据"); return null; }
    const packages = [], seen = new Set();
    for (const group of groups) {
      if (!group || !Array.isArray(group.combine_track_list)) { log("包裹明细格式异常，保留旧数据"); return null; }
      for (const item of group.combine_track_list) {
        if (!item || typeof item !== "object" || Array.isArray(item)) { log("包裹对象格式异常，保留旧数据"); return null; }
        if (typeof item.pick_code !== "string" && !(typeof item.pick_code === "number" && Number.isFinite(item.pick_code))) {
          log("查询仍有包裹但取件码字段异常，保留旧数据"); return null;
        }
        const code = String(item.pick_code).replace(/^\s*取件码\s*[:：]?\s*/, "").trim();
        const company = String(item?.shipping_name || "快递");
        const signature = JSON.stringify([company, code]);
        if (!code) { log("查询仍有包裹但无法解析取件码，保留旧数据"); return null; }
        if (!seen.has(signature)) { seen.add(signature); packages.push({ company, code }); }
      }
    }
    if (!packages.length) log("业务查询成功，当前无待取包裹");
    return packages;
  }

  try {
    let worker = String($persistentStore.read("pdd_pickup_worker_url") || "").trim().replace(/\/+$/, "");
    let token = String($persistentStore.read("pdd_pickup_write_token") || "").trim();
    const rawArg = typeof $argument !== "undefined" ? $argument : undefined;
    if (rawArg !== undefined && rawArg !== null && rawArg !== "") {
      let args;
      try { args = parseArgument(rawArg); }
      catch (_) { log("插件参数解析失败；未执行刷新"); return; }
      const argWorker = args.worker === undefined || args.worker === null ? "" : String(args.worker).trim();
      const argToken = args.token === undefined || args.token === null ? "" : String(args.token).trim();
      if (argWorker !== "" || argToken !== "") {
        const nextWorker = (argWorker || worker).replace(/\/+$/, "");
        const nextToken = argToken || token;
        if (!/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(nextWorker) || !nextToken) {
          log("插件参数无效或缺少必要项；未执行刷新"); return;
        }
        if ($persistentStore.write(nextWorker, "pdd_pickup_worker_url") === false
          || $persistentStore.write(nextToken, "pdd_pickup_write_token") === false) {
          log("连接配置保存到Loon本机失败；未执行刷新"); return;
        }
        worker = nextWorker; token = nextToken;
      }
    }

    log("开始刷新；成功查询无包裹才清空，查询异常保留旧数据");
    if (!/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(worker) || !token) {
      log("本机未保存有效Worker连接配置；请在Loon插件参数填写Worker地址和上传令牌"); return;
    }
    let headers;
    try { headers = JSON.parse($persistentStore.read("pdd_pickup_request_v1") || "{}").headers; } catch (_) { /* 缺少凭据时无法判断是否已取件 */ }
    if (!headers || typeof headers !== "object" || Array.isArray(headers) || !Object.keys(headers).length) {
      log("缺少请求头，无法确认取件状态；保留旧数据"); return;
    }

    let packages = null;
    try {
      const response = await httpRequest("GET", { url: "https://m.pinduoduo.net/mdkd/package", headers, timeout: 15000 });
      log("HTTP " + response.status + ", 响应长度 " + response.body.length);
      if (response.status === 200) packages = extract(response.body);
      else { log("查询HTTP异常，无法确认取件状态；保留旧数据"); return; }
    } catch (_) { log("查询失败，无法确认取件状态；保留旧数据"); return; }

    if (packages === null) return;
    const upload = await httpRequest("POST", {
      url: worker + "/api/update",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ packages }),
      timeout: 15000,
    });
    log("Worker上传 HTTP " + upload.status + "，本次 " + packages.length + " 件");
    if (upload.status < 200 || upload.status >= 300) { log("上传未成功，Worker旧数据尚未清除"); return; }

    let previous = [];
    try {
      const saved = JSON.parse($persistentStore.read("pdd_pickup_latest") || "{}");
      if (Array.isArray(saved.packages)) previous = saved.packages;
    } catch (_) { /* 无旧数据 */ }
    const signature = rows => JSON.stringify(rows.map(item => [item.company, item.code]).sort());
    $persistentStore.write(JSON.stringify({ updatedAt: new Date().toISOString(), packages, source: "scheduled" }), "pdd_pickup_latest");
    log(packages.length ? "已覆盖为最新待取列表" : "已清空Worker及本机待取列表");
    if (signature(previous) !== signature(packages) && typeof $notification !== "undefined" && $notification && typeof $notification.post === "function") {
      $notification.post("多多买菜取件码已更新", packages.length + "件待取", packages.length ? packages.map(item => item.code).join("\n") : "当前无待取件包裹");
    }
  } catch (_) { log("上传或本机保存失败；未确认清空成功"); }
  finally { done(); }
})();
