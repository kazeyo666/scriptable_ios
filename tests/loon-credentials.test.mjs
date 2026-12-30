import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../Loon/pdd-pickup-capture.js", import.meta.url), "utf8");
const plugin = readFileSync(new URL("../Loon/pdd-pickup.plugin", import.meta.url), "utf8");
const key = "pdd_pickup_request_v1";
const original = JSON.stringify({ headers: { cookie: "old-test-cookie", "x-pdd-info": "old-test-context" } });

function run(options = {}) {
  const store = new Map(options.emptyStore ? [] : [[key, original]]);
  const logs = [], completions = [], notifications = [];
  let writes = 0;
  const sandbox = {
    console: { log: message => logs.push(message) },
    $done: result => completions.push(result),
    $notification: { post: (...args) => notifications.push(args) },
    $persistentStore: {
      read: name => store.get(name),
      write(value, name) {
        writes++;
        if (options.storageError) throw Error("secret-test-error");
        if (options.storageRejected) return false;
        store.set(name, value);
        return true;
      },
    },
  };
  if (!options.noRequest) sandbox.$request = {
    url: "https://m.pinduoduo.net/mdkd/package?source=test",
    method: "GET",
    headers: { Cookie: "new-test-cookie", "X-PDD-Info": "new-test-context" },
    ...options.request,
  };
  vm.runInNewContext(source, sandbox);
  assert.equal(completions.length, 1);
  assert.equal(JSON.stringify(completions[0]), "{}");
  const allOutput = [...logs, ...notifications.flat()].join("\n");
  assert.doesNotMatch(allOutput, /old-test-cookie|old-test-context|new-test-cookie|new-test-context|secret-test-error/);
  return { store, logs: logs.join("\n"), writes, notifications };
}

test("Loon 保存同一次请求的非空白名单字段，凭证变更时通知且不合并旧Cookie", () => {
  const h = run({ request: { headers: {
    "P-Uno-Context": "new-test-context", "User-Agent": "test-agent", Host: "ignored.test",
    Authorization: "ignored", "X-PDD-Info": " ", Accept: "text/html", Cookie: "",
    "X-Client-Region": 123, "X-Yak-Llt": "unsafe\r\nheader",
  } } });
  const saved = JSON.parse(h.store.get(key));
  assert.deepEqual(saved.headers, { "p-uno-context": "new-test-context", "user-agent": "test-agent", accept: "text/html" });
  assert.equal(typeof saved.savedAt, "number");
  assert.equal(h.notifications.length, 1);
  assert.match(h.logs, /已保存到本机/);

  // 凭证未变化时刷新页面仅更新时间，不重复弹系统通知。
  const same = run({ request: { headers: { Cookie: "old-test-cookie", "X-PDD-Info": "old-test-context" } } });
  assert.equal(same.writes, 1);
  assert.equal(same.notifications.length, 0);
});

for (const [name, options] of Object.entries({
  no_request: { noRequest: true },
  other_host: { request: { url: "https://other.test/mdkd/package" } },
  lookalike_host: { request: { url: "https://m.pinduoduo.net.other.test/mdkd/package" } },
  other_path: { request: { url: "https://m.pinduoduo.net/mdkd/package-other" } },
  post: { request: { method: "POST" } },
  missing_headers: { request: { headers: undefined } },
  cookie_only: { request: { headers: { Cookie: "new-test-cookie" } } },
  blank_context: { request: { headers: { "X-PDD-Info": " ", "P-Uno-Context": "" } } },
  malformed_context: { request: { headers: { "X-PDD-Info": {}, "P-Uno-Context": "bad\ncontext" } } },
})) {
  test(`Loon ${name} 保留原凭证且结束请求`, () => {
    const h = run(options);
    assert.equal(h.store.get(key), original);
    assert.equal(h.writes, 0);
    assert.equal(h.notifications.length, 0);
    assert.match(h.logs, /保留原凭证/);
  });
}

for (const option of ["storageError", "storageRejected"]) {
  test(`Loon ${option} 不谎报成功且不打印敏感异常`, () => {
    const h = run({ [option]: true });
    assert.equal(h.store.get(key), original);
    assert.equal(h.notifications.length, 0);
    assert.doesNotMatch(h.logs, /已保存到本机/);
    assert.match(h.logs, /失败|异常/);
  });
}

test("Loon 插件 http-request 规则与捕获脚本均匹配取件页路径并拒绝其他路径", () => {
  const line = plugin.split("\n").find(item => item.startsWith("http-request "));
  const match = /^http-request\s+(\S+)\s+script-path=([^,\s]+)/.exec(line);
  assert.ok(match);
  const regex = new RegExp(match[1]);
  assert.ok(match[2].endsWith("/Loon/pdd-pickup-capture.js"));
  for (const path of ["/mdkd/package", "/mdkd/package/", "/mdkd/package?foo=bar", "/mdkd/package/?foo=bar"]) {
    const url = "https://m.pinduoduo.net" + path;
    assert.ok(regex.test(url));
    assert.equal(run({ request: { url } }).writes, 1);
  }
  assert.equal(regex.test("https://m.pinduoduo.net/mdkd/package-other"), false);
});
