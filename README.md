# Reka Rules

自用分流规则集，配合 [Reka](https://github.com/Qihua1/reka-rules) 使用。规则文件不带策略，策略在配置里指定。

## 规则集

| 名称 | 说明 | 条数 | 拉取链接 |
| --- | --- | --- | --- |
| Douyin | 抖音（含世界广场）域名与关键词 | 23 | [Douyin.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/Douyin.list) |
| Cloudflare | Cloudflare 人机验证（Turnstile/挑战页） | 1 | [Cloudflare.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/Cloudflare.list) |
| Bigo Live | Bigo Live 域名与关键词 | 9 | [Bigo.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/Bigo.list) |
| Muse | Muse / Meta AI 相关域名 | 17 | [Muse.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/Muse.list) |
| Antigravity | Google Antigravity / Gemini API / 登录与更新 | 12 | [Antigravity.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/Antigravity.list) |
| AI | 除中国外全部 AI | 274 | [AI.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/AI.list) |
| OpenAI | OpenAI / ChatGPT / Sora 域名、关键词与 ChatGPT Voice 官方 IP | 881 | [OpenAI.list](https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/OpenAI.list) |

## 使用方法（Reka）

在配置的 `rule-sets` 中引用，`86400` 为每天自动更新：

```yaml
rule-sets:
  openai-us: classical, https://raw.githubusercontent.com/Qihua1/reka-rules/main/rules/OpenAI.list, 86400
```

再在 `rules` 中指定策略（示例走美国节点组 `us`）：

```yaml
rules:
  - RULE-SET, openai-us, us
```

## 更新

OpenAI 的语音 IP 来自官方列表 `https://openai.com/chatgpt-voice.json`，每天自动检查，有变化直接更新本仓库。
