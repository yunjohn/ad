/**
 * 全量去广告脚本 —— 多屏互动 (com.tcl.universal.nScreen) + 萤石云视频 (com.hikvision.videogo)
 * Quantumult X，由 qx_adblock_all.conf 等重写规则引用
 * 依据抓包: quantumult-x-2026-12-19-192937.har / 萤石 VideoGo 7.9.6 抓包 (2026-12-19)
 *
 * 多屏互动接口:
 *  1) tcast-o.api.leiniao.com/tcast/ads/v1/getAds                雷鸟广告位下发(开屏/横幅/原生/插屏)
 *  2) tcast-o.api.leiniao.com/tcast/v3/config/interstitial       插屏广告配置
 *  3) tcast-o.api.leiniao.com/tcast/v1/selection/banner          精选页运营推广卡片(type=49)
 *  4) api-nxs-v4.mentamob.com/api/v1/nx_campaign                 Menta 广告投放列表
 *  5) api-nxs-v4.mentamob.com/api/v1/nx_config                   Menta 配置(关闭探测/监听开关)
 *  6) api-v3.mentamob.com/api/v2/config                          Menta 广告位配置(清空 placement)
 *
 * 萤石云视频接口:
 *  7) api.ys7.com/api/ads/v2                                     广告下发(保留结构，清空 adsMap/默认广告)
 *  8) api.ys7.com/api/ads/v2/queryAppLst                         广告落地页 App 跳转白名单(清空)
 *  9) api.ys7.com/api/ads/v2/queryAdOpenRemindInfo               开屏广告提醒(置空)
 * 10) api.ys7.com/v3/adService/sdkConfig/query                   广告 SDK 总开关/竞价配置(全部关闭)
 * 11) ecapi-flood.ys7.com/v1/ad/icons                            广告图标(置空)
 *
 * 其余广告埋点/回传由规则直接 reject-200，不走本脚本。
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

  // ==================== 萤石云视频 (com.hikvision.videogo) ====================

  // ---------- 7. 萤石广告下发 /api/ads/v2：保留广告位结构，清空各广告位列表与默认广告 ----------
  if (/^https?:\/\/api\.ys7\.com\/api\/ads\/v2(?:\?|$)/.test(url)) {
    var y1 = JSON.parse(raw);
    if (!y1 || typeof y1 !== "object") return null;
    if (typeof y1.resultCode === "undefined") y1.resultCode = "0";
    y1.adYsFlag = 0;
    y1.adThirdFlag = 0;
    if (y1.adRtbInfo && typeof y1.adRtbInfo === "object") {
      var yMap = y1.adRtbInfo.adsMap;
      if (yMap && typeof yMap === "object" && !Array.isArray(yMap)) {
        for (var yPos in yMap) {
          if (!Object.prototype.hasOwnProperty.call(yMap, yPos)) continue;
          if (yMap[yPos] && typeof yMap[yPos] === "object") {
            yMap[yPos].adsList = [];
          }
        }
      } else {
        y1.adRtbInfo.adsMap = {};
      }
      y1.adRtbInfo.adDefaultInfo = null;
    }
    return JSON.stringify(y1);
  }

  // ---------- 8. 萤石广告落地页 App 列表：清空 appList（保留 resultCode/resultDes） ----------
  if (/^https?:\/\/api\.ys7\.com\/api\/ads\/v2\/queryAppLst(?:\?|$)/.test(url)) {
    var y2 = JSON.parse(raw);
    if (!y2 || typeof y2 !== "object") return null;
    y2.appList = [];
    return JSON.stringify(y2);
  }

  // ---------- 9. 萤石开屏广告提醒：置空 ----------
  if (/^https?:\/\/api\.ys7\.com\/api\/ads\/v2\/queryAdOpenRemindInfo(?:\?|$)/.test(url)) {
    var y3 = JSON.parse(raw);
    if (!y3 || typeof y3 !== "object") return null;
    y3.adOpenRemindInfo = null;
    return JSON.stringify(y3);
  }

  // ---------- 10. 萤石广告 SDK 总配置：关闭萤石/第三方广告开关，清空竞价与跳转白名单 ----------
  if (/^https?:\/\/api\.ys7\.com\/v3\/adService\/sdkConfig\/query(?:\?|$)/.test(url)) {
    var y4 = JSON.parse(raw);
    if (!y4 || typeof y4 !== "object") return null;
    y4.adYsFlag = 0;
    y4.adThirdFlag = 0;
    y4.newReportFlag = 0;
    if (Array.isArray(y4.replaceInfos)) y4.replaceInfos = [];
    if (Array.isArray(y4.dpReplaceInfos)) y4.dpReplaceInfos = [];
    if (Array.isArray(y4.reportPosIds)) y4.reportPosIds = [];
    if (Array.isArray(y4.sdkConfigVoList)) {
      for (var yIdx = 0; yIdx < y4.sdkConfigVoList.length; yIdx++) {
        var yItem = y4.sdkConfigVoList[yIdx];
        if (!yItem || typeof yItem !== "object") continue;
        // configInfo 是「JSON 字符串」，需要二次解析
        if (typeof yItem.configInfo === "string") {
          try {
            var yConf = JSON.parse(yItem.configInfo);
            if (yConf && typeof yConf === "object") {
              yConf.adYSSwitch = false;
              yConf.adThirdSwitch = false;
              yConf.popupControl = 0;
              if (typeof yConf.adAndSDKBiddingInfo !== "undefined") yConf.adAndSDKBiddingInfo = "[]";
              if (typeof yConf.adIOSSDKBiddingInfo !== "undefined") yConf.adIOSSDKBiddingInfo = "[]";
              if (typeof yConf.adHarmonySDKBiddingInfo !== "undefined") yConf.adHarmonySDKBiddingInfo = "[]";
              yItem.configInfo = JSON.stringify(yConf);
            }
          } catch (yErr1) {}
        }
        // otherConfigInfo 同为 JSON 字符串：去掉广告达成提示与可跳转 App scheme 表
        if (typeof yItem.otherConfigInfo === "string") {
          try {
            var yOther = JSON.parse(yItem.otherConfigInfo);
            if (yOther && typeof yOther === "object") {
              yOther.adsAchieved = false;
              yOther.adsThirdCloseTip = "";
              if (typeof yOther.thirdPart !== "undefined") yOther.thirdPart = "[]";
              yItem.otherConfigInfo = JSON.stringify(yOther);
            }
          } catch (yErr2) {}
        }
      }
    }
    return JSON.stringify(y4);
  }

  // ---------- 11. 萤石广告图标接口：返回空数组 ----------
  if (/^https?:\/\/ecapi-flood\.ys7\.com\/v1\/ad\/icons(?:\?|$)/.test(url)) {
    var y5 = JSON.parse(raw);
    if (Array.isArray(y5)) return "[]";
    if (y5 && typeof y5 === "object") {
      if (Array.isArray(y5.data)) y5.data = [];
      return JSON.stringify(y5);
    }
    return null;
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
