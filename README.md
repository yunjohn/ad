# yunjohn/ad · Quantumult X 去广告规则合集

适用 App：多屏互动（TCL 雷鸟 `com.tcl.universal.nScreen`）、萤石云视频（VideoGo `com.hikvision.videogo`）、天天跳绳、一起作业 / 17student、萤石 EZVIZ
更新时间：2026-12-19

## 一条订阅（推荐）

在 QX 配置文件 `[rewrite_remote]` 段只加这一条，即可覆盖仓库里全部 App 的去广告规则：

```ini
[rewrite_remote]
https://raw.githubusercontent.com/yunjohn/ad/main/qx_adblock_all.conf, tag=全量去广告, update-interval=86400, enabled=true
```

也可以在小风车 → 重写 → 右上角引用，粘贴上面的链接添加。

- **必须开启**：QX 的「重写」开关、MitM 开关，并已安装、信任 QX 根证书（`qx_adblock_all.conf` 末尾的 `hostname` 行会自动并入 MitM 主机名列表）。
- **为什么是一条重写资源**：QX 的 `[filter_remote]`（分流）与 `[rewrite_remote]`（重写）是两类独立资源，不能写在同一个段里。合并版把仓库原有的域名分流规则改写成 URL 正则 `url reject-200`，与原有重写/脚本规则放进同一个重写资源，所以只订阅一条就够。
- **代价**：所有被拦截的广告域名都需要走 MitM 解密才能按 URL 匹配（原 `.list` 分流那种「免 MitM 直接按域名拒绝」在单条重写里做不到）；主站业务域名（如 `tcast-o.api.leiniao.com`、`api.tiantiantiaosheng.com`、`api.ys7.com` 的非广告路径）仍按精确路径放行。
- **raw 访问不畅**：把订阅地址换成 `https://cdn.jsdelivr.net/gh/yunjohn/ad@main/qx_adblock_all.conf`；文件内的脚本地址也同步替换 `raw.githubusercontent.com/yunjohn/ad/main/` 为 `cdn.jsdelivr.net/gh/yunjohn/ad@main/`。

### 合并进来的内容

| App | 来源文件 / 抓包 | 在合并版里的形式 |
| --- | --- | --- |
| 多屏互动（TCL 雷鸟） | `tcl_nscreen_rewrite.conf`、`tcl_nscreen_filter.list` | 6 个接口脚本改写 + 回传/域名拦截 |
| 萤石云视频（VideoGo 7.9.6） | 萤石抓包（320 条请求，2026-12-19）、`yingshi_adblock.conf` | 5 个自有广告接口脚本改写 + 2 条埋点/回传路径 `reject-200` + 40 余个第三方广告/追踪域名 |
| 天天跳绳 | `tiantiantiaosheng_rewrite.conf`、`tiantiantiaosheng_filter.list` | 4 条广告接口精确路径 `reject` + 40 个广告域名 |
| 一起作业 / 17student | `17zuoye_adblock.conf`、`17student.snippet`、`17student_ad.js` | 13 个广告域名 + 广告聚合后缀 + `pangle/windmill/tobid` 关键字 |
| 萤石 EZVIZ（旧包） | `yingshi_adblock.conf` 原规则 | 域名规则已并入上方广告域名集合 |

### 注意事项

1. **17student 开屏脚本默认注释**：历史规则需要 MitM 解密 `*.17zuoye.com` / `*.17yiqi.com`，但 17student 曾因 SSL Pinning 出现断网，后来改为纯域名拦截。需要时按 `qx_adblock_all.conf` 第 1b 节说明解注释并把域名加进 `hostname`。
2. **17student 的 `host-keyword` 规则**：合并版用 `hostname` 通配 `*pangle*` / `*windmill*` / `*tobid*` 配合 URL 正则等价实现；如果你的 QX 版本不支持这种主机名通配，可保留 `17student.snippet` 放进本地 `[filter_local]`。
3. **萤石 `log.ys7.com` 埋点**：`qx_adblock_all.conf` 默认用 `reject-200` 拦截 `/multistatistics.do` 与 `/statistics.do`（含 `app_ad_info`、`ad_show`、`ad_click`）。如不想屏蔽普通客户端日志，注释 `log.ys7.com` 那一行即可，不影响广告拦截。
4. **旧的 `17zuoye_adblock.conf`** 是大写 `HOST` 写法（Surge 风格），在 QX 里建议直接用合并版，或改成小写 `host` 放进 `[filter_local]`；`yingshi_adblock.conf` 已更新为 QX 小写格式。
5. **不想开 MitM 的轻量方案**：可单独把 `tcl_nscreen_filter.list`、`tiantiantiaosheng_filter.list`、`yingshi_adblock.conf` 作为 `[filter_remote]` 订阅（只按域名拦截，不含脚本改写），17student 贴 `17student.snippet`；这样无法处理与主站同域的广告下发（如 `tcast-o.api.leiniao.com` 广告位、`api.ys7.com/api/ads/v2`）。

## 仓库文件

| 文件 | 用途 | QX 段 |
| --- | --- | --- |
| `qx_adblock_all.conf` | **全量合并版**：整个仓库规则合成一条订阅 | `[rewrite_remote]` |
| `tcl_nscreen_adblock.js` | **全量去广告脚本**：同时处理多屏互动与萤石云视频接口（由 conf 自动拉取并缓存） | — |
| `tcl_nscreen_rewrite.conf` | 多屏互动远程重写资源（单 App 版），含脚本地址与 `hostname` | `[rewrite_remote]` |
| `tcl_nscreen_filter.list` | 多屏互动分流资源：纯广告域名整域 `reject`，无需 MitM | `[filter_remote]` |
| `yingshi_adblock.conf` | 萤石云视频 / EZVIZ 广告域名拦截（轻量版，按新抓包补全，QX 小写格式） | `[filter_local]` / `[filter_remote]` |
| `tiantiantiaosheng_rewrite.conf` | 天天跳绳广告接口精确路径拦截 | `[rewrite_remote]`（`hostname` 需含 `api.tiantiantiaosheng.com`） |
| `tiantiantiaosheng_filter.list` | 天天跳绳广告域名拦截 | `[filter_remote]` |
| `17zuoye_adblock.conf` | 一起作业广告域名拦截 | `[filter_local]` / 参考 |
| `17student.snippet` | 17student 防断网版分流片段（`[filter_local]`，无需 MitM） | 本地片段 |
| `17student_ad.js` | 17student 开屏广告响应脚本（可选，需 MitM） | — |

## 萤石云视频（VideoGo）处理明细

抓包：2026-12-19，VideoGo 7.9.6.2926769，320 条请求。广告链路为萤石自有广告平台（`api.ys7.com/api/ads/v2` + `sdkConfig`）聚合第三方 SDK（穿山甲、百度联盟、快手联盟、优量汇、Menta、UBIX/天璇、趣盟、leadmoad、1rtb 等）。

| 接口 | 处理 |
| --- | --- |
| `api.ys7.com/api/ads/v2` | 保留各广告位结构，`adsMap[*].adsList` 置空、`adDefaultInfo` 置 `null`、`adYsFlag`/`adThirdFlag` 置 `0` |
| `api.ys7.com/api/ads/v2/queryAppLst` | `appList` 置 `[]`（去掉 127 个广告落地页 App 跳转白名单） |
| `api.ys7.com/api/ads/v2/queryAdOpenRemindInfo` | `adOpenRemindInfo` 置 `null` |
| `api.ys7.com/v3/adService/sdkConfig/query` | `adYSSwitch`/`adThirdSwitch` 置 `false`、`popupControl=0`、清空三组竞价配置、清空 `replaceInfos`/`dpReplaceInfos`/`reportPosIds`；`otherConfigInfo` 里 `adsAchieved=false`、`thirdPart="[]"` |
| `ecapi-flood.ys7.com/v1/ad/icons` | 返回 `[]` |
| `api.ys7.com/v3/ad/data/report/statistics` | `reject-200`（广告曝光/点击回传） |
| `log.ys7.com/(multi)statistics.do` | `reject-200`（含 `app_ad_info`、`ad_show`、`ad_click` 上报，默认开启，可注释） |
| 第三方广告/追踪域名 | `reject-200`：`statisticslinks.com`、`leadmoad.com`、`ubixioe.com`、`yunxish.com`、`ad-material.ys7.com`，以及穿山甲/百度联盟/快手联盟/优量汇/Menta/1rtb/richmob/京东 DSP/aiclk 等具体域名 |

`api.ys7.com`、`log.ys7.com`、`ecapi-flood.ys7.com` 已加入合并版 `hostname`；非广告接口（设备、云存储、家庭、增值服务弹窗、商城导航等）原样放行。

## 多屏互动接口处理明细

| 接口 | 处理 |
| --- | --- |
| `tcast-o.api.leiniao.com/tcast/ads/v1/getAds` | 保留广告位结构，所有 `playedAdsList` 置空（开屏/banner/原生/插屏全部失效） |
| `tcast-o.api.leiniao.com/tcast/v3/config/interstitial` | 去掉 `data` 配置 |
| `tcast-o.api.leiniao.com/tcast/v1/selection/banner` | 过滤 `type=49` 运营推广卡片，保留影视推荐 |
| `api-nxs-v4.mentamob.com/api/v1/nx_campaign` | `data` 置为 `[]`，不再下发任何广告创意 |
| `api-nxs-v4.mentamob.com/api/v1/nx_config` | 关闭心跳/监听/探测开关，清空 `advertisers`、`appstore` |
| `api-v3.mentamob.com/api/v2/config` | 清空 `placement`、`checkInstalledPackageList`、`activeStrategy` |

广告回传/埋点（`advlion`、`fibo.cn`、`mentamob` tracker、穿山甲、优量汇、雷鸟 `report/custom2`）直接 `reject-200` 丢弃；非 JSON 或未知接口脚本会原样放行，不会导致 App 闪退。

抓包依据：`quantumult-x-2026-12-19-192937.har`（281 条请求 / 63 秒）。广告链路为雷鸟 tcast 广告位下发 + Menta 广告 SDK；穿山甲、优量汇在抓包中已全部 404。
