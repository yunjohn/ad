# 多屏互动（TCL 雷鸟）去广告 · Quantumult X 订阅资源

适用 App：多屏互动 `com.tcl.universal.nScreen`（TCL 雷鸟，iOS）
抓包依据：`quantumult-x-2026-12-19-192937.har`（281 条请求 / 63 秒）
广告链路：雷鸟 tcast 广告位下发 + Menta（盟泰）广告 SDK；穿山甲、优量汇在抓包中已全部 404

## 文件

| 文件 | 用途 | QX 段 |
| --- | --- | --- |
| `tcl_nscreen_rewrite.conf` | 远程重写资源：改写广告位/投放列表、丢弃广告回传，内含脚本地址与 `hostname` | `[rewrite_remote]` |
| `tcl_nscreen_adblock.js` | 重写脚本（由上面的 conf 自动拉取并缓存，无需手动放入 Scripts） | — |
| `tcl_nscreen_filter.list` | 分流资源：纯广告域名整域 `reject`，无需 MitM，可单独作为轻量方案 | `[filter_remote]` |

## 订阅方式（二选一或同时使用）

编辑 Quantumult X 配置文件，在对应段落下添加：

```ini
[rewrite_remote]
https://raw.githubusercontent.com/yunjohn/ad/main/tcl_nscreen_rewrite.conf, tag=多屏互动去广告, update-interval=86400, enabled=true

[filter_remote]
https://raw.githubusercontent.com/yunjohn/ad/main/tcl_nscreen_filter.list, tag=多屏互动域名拦截, update-interval=86400, enabled=true
```

也可以在小风车 → 重写 / 分流 → 右上角引用，粘贴上面的链接添加。

- **完整去广告**：订阅 `tcl_nscreen_rewrite.conf`（需要开启 QX 重写 + MitM + 根证书）。
- **轻量兜底**：只订阅 `tcl_nscreen_filter.list`，按域名直接拒绝 Menta、穿山甲、优量汇和广告回传，不需要 MitM；但不覆盖 `tcast-o.api.leiniao.com` 上的广告位下发，建议与重写一起用。
- 若 `raw.githubusercontent.com` 访问不畅：脚本地址可换成 `https://cdn.jsdelivr.net/gh/yunjohn/ad@main/tcl_nscreen_adblock.js`，订阅链接可换成 `https://cdn.jsdelivr.net/gh/yunjohn/ad@main/tcl_nscreen_rewrite.conf`（filter 同理）。

## 重写脚本干了什么

| 接口 | 处理 |
| --- | --- |
| `tcast-o.api.leiniao.com/tcast/ads/v1/getAds` | 保留广告位结构，所有 `playedAdsList` 置空（开屏/banner/原生/插屏全部失效） |
| `tcast-o.api.leiniao.com/tcast/v3/config/interstitial` | 去掉 `data` 配置 |
| `tcast-o.api.leiniao.com/tcast/v1/selection/banner` | 过滤 `type=49` 运营推广卡片，保留影视推荐 |
| `api-nxs-v4.mentamob.com/api/v1/nx_campaign` | `data` 置为 `[]`，不再下发任何广告创意 |
| `api-nxs-v4.mentamob.com/api/v1/nx_config` | 关闭心跳/监听/探测开关，清空 `advertisers`、`appstore` |
| `api-v3.mentamob.com/api/v2/config` | 清空 `placement`、`checkInstalledPackageList`、`activeStrategy` |

广告回传/埋点（`advlion`、`fibo.cn`、`mentamob` tracker、穿山甲、优量汇、雷鸟 `report/custom2`）由 `tcl_nscreen_rewrite.conf` 里的 `reject-200` 规则直接丢弃。非 JSON 或未知接口脚本会原样放行，不会导致 App 闪退。
