import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../Loon/pdd-pickup-refresh.js", import.meta.url), "utf8");
const plugin = readFileSync(new URL("../Loon/pdd-pickup.plugin", import.meta.url), "utf8");
const page = groups => `<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { serverData: [{ key: "queryStationPackageInfo", res: { result: { combine_list: groups } } }] } } })}</script>`;

async function run(options = {}) {
  const store = new Map(Object.entries({
    pdd_pickup_worker_url: "https://example.workers.dev/",
    pdd_pickup_write_token: "test-upload-token",
    pdd_pickup_request_v1: JSON.stringify({ headers: { cookie: "test-cookie" } }),
    pdd_pickup_latest: JSON.stringify({ packages: [{ company: "旧快递", code: "OLD" }] }),
    ...options.store,
  }));
  const requests = [], logs = [], notifications = [];
  let done = 0;
  const sandbox = {
    console: { log: message => logs.push(message) },
    $done: () => done++,
    $notification: { post: (...args) => notifications.push(args) },
    $persistentStore: {
      read: key => store.get(key),
      write: (value, key) => {
        if (options.writeRejected) return false;
        store.set(key, value);
        return true;
      },
    },
    $httpClient: {
      get(req, cb) {
        requests.push({ ...req, method: "GET" });
        if (options.fetchError) { cb("test-cookie-network-error", null, null); return; }
        cb(null, { status: options.status || 200 }, options.body ?? page([]));
      },
      post(req, cb) {
        requests.push({ ...req, method: "POST" });
        if (options.uploadError) { cb("test-upload-token-error", null, null); return; }
        cb(null, { status: options.uploadStatus || 200 }, "{}");
      },
    },
  };
  if ("argument" in options) sandbox.$argument = options.argument;
  await vm.runInNewContext(source, sandbox);
  return { store, requests, logs, notifications, done };
}

test("Loon 正常解析取件码去重、毫秒超时、保留前导零并覆盖Worker", async () => {
  const h = await run({ body: page([{ combine_track_list: [{ pick_code: "取件码：0076", shipping_name: "圆通" }, { pick_code: "0076", shipping_name: "圆通" }] }]) });
  assert.equal(h.requests[0].timeout, 15000);
  assert.equal(h.requests[1].timeout, 15000);
  assert.deepEqual(JSON.parse(h.requests.at(-1).body), { packages: [{ company: "圆通", code: "0076" }] });
  assert.equal(h.notifications.length, 1);
  assert.equal(h.done, 1);
  assert.match(h.logs[0], /loon-v1/);
  assert.doesNotMatch(h.logs.join("\n"), /test-cookie|test-upload-token/);
});

for (const [name, options] of Object.entries({
  empty: {},
  missing_groups: { body: page(undefined) },
  null_groups: { body: page(null) },
  empty_tracks: { body: page([{ combine_track_list: [] }]) },
})) {
  test(`Loon ${name} 成功查询已无包裹时上传空列表`, async () => {
    const h = await run(options);
    assert.deepEqual(JSON.parse(h.requests.at(-1).body), { packages: [] });
    assert.deepEqual(JSON.parse(h.store.get("pdd_pickup_latest")).packages, []);
    assert.equal(h.done, 1);
    assert.match(h.logs.join("\n"), /已清空Worker/);
  });
}

for (const [name, options] of Object.entries({
  missing_next: { body: "<html>login</html>" },
  bad_json: { body: '<script id="__NEXT_DATA__">broken</script>' },
  http_error: { status: 401 },
  network_error: { fetchError: true },
  no_headers: { store: { pdd_pickup_request_v1: "{}" } },
  no_codes: { body: page([{ combine_track_list: [{}] }]) },
  malformed_groups: { body: page({}) },
  malformed_tracks: { body: page([{}]) },
  missing_result: { body: '<script id="__NEXT_DATA__">{"props":{"pageProps":{"serverData":[]}}}</script>' },
  malformed_package: { body: page([{ combine_track_list: [null] }]) },
  rejected_business: { body: page([]).replace('"res":{"result":', '"res":{"success":false,"result":') },
  malformed_code: { body: page([{ combine_track_list: [{ pick_code: {} }] }]) },
})) {
  test(`Loon ${name} 不能当成已取件，保留旧数据且不上传`, async () => {
    const h = await run(options);
    assert.equal(h.requests.some(r => r.method === "POST"), false);
    assert.equal(JSON.parse(h.store.get("pdd_pickup_latest")).packages[0].code, "OLD");
    assert.equal(h.done, 1);
    assert.equal(h.notifications.length, 0);
    assert.match(h.logs.join("\n"), /保留旧数据/);
    assert.doesNotMatch(h.logs.join("\n"), /已清空Worker|test-cookie|test-upload-token/);
  });
}

test("Loon 上传拒绝或网络失败时不谎报已清空，done只执行一次", async () => {
  for (const options of [{ uploadStatus: 403 }, { uploadError: true }]) {
    const h = await run(options);
    assert.equal(h.done, 1);
    assert.doesNotMatch(h.logs.join("\n"), /已清空Worker|test-upload-token/);
    assert.equal(JSON.parse(h.store.get("pdd_pickup_latest")).packages[0].code, "OLD");
  }
});

test("Loon 插件参数支持对象、插值列表和键值对，保存后空参数仍自动沿用", async () => {
  for (const argument of [
    { worker: "https://new.workers.dev/", token: "raw+token%25&1" },
    "[https://new.workers.dev/,raw+token%25&1]",
    "worker=https%3A%2F%2Fnew.workers.dev%2F&token=raw%2Btoken%2525%261",
  ]) {
    const first = await run({ store: { pdd_pickup_worker_url: "", pdd_pickup_write_token: "" }, argument });
    assert.equal(first.store.get("pdd_pickup_worker_url"), "https://new.workers.dev");
    assert.equal(first.store.get("pdd_pickup_write_token"), "raw+token%25&1");
    assert.equal(first.requests.at(-1).url, "https://new.workers.dev/api/update");
    assert.equal(first.requests.at(-1).headers.Authorization, "Bearer raw+token%25&1");
    assert.doesNotMatch(first.logs.join("\n"), /raw\+token|test-cookie/);

    const later = await run({ store: Object.fromEntries(first.store), argument: { worker: "", token: "" } });
    assert.equal(later.requests.at(-1).headers.Authorization, "Bearer raw+token%25&1");
    assert.equal(later.done, 1);
  }
});

test("Loon 无效插件参数或写入拒绝时不覆盖已存认证、不请求网络、不泄露参数", async () => {
  for (const options of [
    { argument: { worker: "http://bad.test", token: "secret-input" } },
    { argument: "malformed-raw-string" },
    { argument: { worker: "https://valid.workers.dev", token: "secret-input" }, writeRejected: true },
  ]) {
    const h = await run(options);
    assert.equal(h.requests.length, 0);
    assert.equal(h.done, 1);
    assert.equal(h.store.get("pdd_pickup_write_token"), "test-upload-token");
    assert.doesNotMatch(h.logs.join("\n"), /secret-input|bad\.test/);
  }
});

test("Loon 插件文件声明 Argument、Script 和纯域名 MITM（不含 Surge %APPEND%）", () => {
  assert.match(plugin, /^#!name\s*=\s*多多买菜取件码$/m);
  assert.match(plugin, /^\[Argument\]$/m);
  assert.match(plugin, /^\[Script\]$/m);
  assert.match(plugin, /^\[MITM\]$/m);
  assert.match(plugin, /^hostname\s*=\s*m\.pinduoduo\.net$/m);
  assert.doesNotMatch(plugin, /%APPEND%/);
  assert.match(plugin, /Loon\/pdd-pickup-capture\.js/);
  assert.match(plugin, /Loon\/pdd-pickup-refresh\.js/);
  assert.match(plugin, /argument=\[\{worker\},\{token\}\]/);
});
