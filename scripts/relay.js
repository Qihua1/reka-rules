// Reka local relay: forwards to Surge/Pipe API on 127.0.0.1
// $argument JSON: {"target":"surge"|"pipe","method":"GET"|"POST","path":"/v1/...","body":"..."}
// Keys read from $persistentStore: relay_surge_key / relay_pipe_key
(function () {
  var TARGETS = {
    surge: { base: "http://surge-1.tail7fca0b.ts.net:6171", keyName: "relay_surge_key", header: "X-Key" },
    pipe: { base: "http://iphone.tail7fca0b.ts.net:6172", keyName: "relay_pipe_key", header: "X-Key" }
  };
  function done(obj) { $done({ title: "relay", content: JSON.stringify(obj) }); }
  var arg;
  try { arg = JSON.parse($argument || "{}"); } catch (e) { return done({ error: "bad argument json" }); }
  var t = TARGETS[arg.target || "surge"];
  if (!t) return done({ error: "unknown target" });
  var path = arg.path || "/v1/outbound";
  if (path.indexOf("/v1/") !== 0) return done({ error: "path not allowed" });
  var key = "";
  try { key = $persistentStore.read(t.keyName) || ""; } catch (e) {}
  var headers = {};
  if (key) headers[t.header] = key;
  var opts = { url: t.base + path, headers: headers, timeout: 10 };
  if (arg.body) { opts.body = arg.body; headers["Content-Type"] = "application/json"; }
  var method = (arg.method || "GET").toLowerCase();
  var fn = $httpClient[method] || $httpClient.get;
  fn(opts, function (error, response, data) {
    if (error) return done({ error: String(error) });
    done({ status: response && response.status, body: data });
  });
})();
