/**
 * 多屏互动 (com.tcl.universal.nScreen) 去广告脚本 —— Quantumult X
 * 配套规则: qx_adblock.conf 中的 [rewrite_local]
 * 依据抓包: quantumult-x-2026-12-19-192937.har (2026-12-19)
 *
 * 处理的接口:
 *  1) tcast-o.api.leiniao.com/tcast/ads/v1/getAds                雷鸟广告位下发(开屏/横幅/原生/插屏)
 *  2) tcast-o.api.leiniao.com/tcast/v3/config/interstitial       插屏广告配置
 *  3) tcast-o.api.leiniao.com/tcast/v1/selection/banner          精选页运营推广卡片(type=49)
 *  4) api-nxs-v4.mentamob.com/api/v1/nx_campaign                 Menta 广告投放列表
 *  5) api-nxs-v4.mentamob.com/api/v1/nx_config                   Menta 配置(关闭探测/监听开关)
 *  6) api-v3.mentamob.com/api/v2/config                          Menta 广告位配置(清空 placement)
 *
 * 其余广告埋点/回传由 qx_adblock.conf 直接 reject-200，不走本脚本。
 * 若接口响应格式变化或非 JSON，返回 null → 原样放行，不影响 App 正常功能。
 */

function handle(url, raw) {
  // ---------- 1. 雷鸟广告位下发：保留位置名，清空每个位置的广告列表 ----------
  if (/tcast-o\.api\.leiniao\.com\/tcast\/ads\/v1\/getAds/.test(url)) {
    var o = JSON.parse(raw);
    if (o && o.data) {
      if (Array.isArray(o.data.adsPositionVOList)) {
        for (var i = 0; i < o.data.adsPositionVOList.length; i++) {
          var pos = o.data.adsPositionVOList[i];
          if (pos && typeof pos === "object") pos.playedAdsList = [];
        }
      } else {
        o.data.adsPositionVOList = [];
      }
    }
    return JSON.stringify(o);
  }

  // ---------- 2. 插屏广告配置：只返回成功码，不携带任何配置 ----------
  if (/tcast-o\.api\.leiniao\.com\/tcast\/v3\/config\/interstitial/.test(url)) {
    var o2 = JSON.parse(raw);
    if (o2 && typeof o2 === "object") {
      delete o2.data;
      o2.errorcode = "0";
      o2.errormsg = "success";
    }
    return JSON.stringify(o2);
  }

  // ---------- 3. 精选页 banner：过滤掉 type=49 的运营推广卡片，保留影视内容推荐 ----------
  if (/tcast-o\.api\.leiniao\.com\/tcast\/v1\/selection\/banner/.test(url)) {
    var o3 = JSON.parse(raw);
    if (o3 && o3.data && Array.isArray(o3.data.list)) {
      var kept = [];
      for (var j = 0; j < o3.data.list.length; j++) {
        var item = o3.data.list[j];
        if (item && item.type !== 49 && item.type !== "49") kept.push(item);
      }
      for (var k = 0; k < kept.length; k++) {
        if (typeof kept[k].index === "number") kept[k].index = k + 1;
      }
      o3.data.list = kept;
    }
    return JSON.stringify(o3);
  }

  // ---------- 4. Menta 广告投放列表：data 置空数组（不返回任何广告创意/追踪链接） ----------
  if (/api-nxs-v4\.mentamob\.com\/api\/v1\/nx_campaign/.test(url)) {
    var o4;
    try {
      o4 = JSON.parse(raw) || {};
    } catch (e4) {
      o4 = {};
    }
    if (!o4 || typeof o4 !== "object") o4 = {};
    o4.code = 0;
    o4.data = [];
    if (typeof o4.message === "undefined") o4.message = "";
    return JSON.stringify(o4);
  }

  // ---------- 5. Menta nx_config：保留结构，仅关闭探测/监听/心跳类开关 ----------
  if (/api-nxs-v4\.mentamob\.com\/api\/v1\/nx_config/.test(url)) {
    var o5 = JSON.parse(raw);
    var d5 = o5 && o5.data;
    if (d5 && typeof d5 === "object") {
      var offKeys = [
        "heartbeatSwitch",    // 心跳上报
        "listenMediaSwitch",  // 媒体监听
        "pkgBlockSwitch",     // 包名拦截探测
        "deeplinkSwitch",     // deeplink 唤起探测
        "appListSwitch",      // 应用列表读取
        "victorySwitch",      // 竞胜回调
        "participateSwitch",  // 参竞上报
        "processSwitch",      // 进程探测
        "fileSwitch",         // 文件探测
        "detectionSwitch",    // 安装/场景检测
        "dphkSwitch",         // deeplink 回传
        "hkSwitch"            // 心跳回传
      ];
      for (var m = 0; m < offKeys.length; m++) {
        if (typeof d5[offKeys[m]] !== "undefined") d5[offKeys[m]] = 0;
      }
      if (d5.listenSwitch && typeof d5.listenSwitch === "object") {
        d5.listenSwitch = { installed: 0, updated: 0, removed: 0 };
      }
      if (Array.isArray(d5.advertisers)) d5.advertisers = [];
      if (Array.isArray(d5.appstore)) d5.appstore = [];
    }
    return JSON.stringify(o5);
  }

  // ---------- 6. Menta api/v2/config：清空广告位与已安装应用探测清单 ----------
  if (/api-v3\.mentamob\.com\/api\/v2\/config/.test(url)) {
    var o6 = JSON.parse(raw);
    var d6 = o6 && o6.data;
    if (d6 && typeof d6 === "object") {
      if (d6.ad && typeof d6.ad === "object") {
        if (Array.isArray(d6.ad.placement)) d6.ad.placement = [];
        if (Array.isArray(d6.ad.blackLimit)) d6.ad.blackLimit = [];
      }
      if (d6.admin && Array.isArray(d6.admin.checkInstalledPackageList)) {
        d6.admin.checkInstalledPackageList = [];
      }
      if (Array.isArray(d6.activeStrategy)) d6.activeStrategy = [];
    }
    return JSON.stringify(o6);
  }

  // 未命中任何已知接口：返回 null 表示放行
  return null;
}

try {
  var modified = handle($request.url || "", $response.body || "");
  if (modified === null || typeof modified === "undefined") {
    $done({});
  } else {
    $done({ body: modified });
  }
} catch (err) {
  // 任何解析异常都放行原始响应，避免把 App 搞崩
  $done({});
}
