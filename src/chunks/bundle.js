System.register([], function(_export, _context) { return { execute: function () {
System.register("chunks:///_virtual/ad-usage.ts", ['./ads2.ts', './goals.ts'], function (exports) {
  var ADS, unlocked;
  return {
    setters: [function (module) {
      ADS = module.ADS;
    }, function (module) {
      unlocked = module.unlocked;
    }],
    execute: function () {
      exports({
        adStatus: adStatus,
        recordAd: recordAd
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function adStatus(state, placement, nowSec) {
        var rule = ADS[placement];
        var entry = state.ads[placement];
        var remaining = rule.dailyLimit - ((entry == null ? void 0 : entry.day) === state.daily.day ? entry.count : 0);
        // 换日只重置次数，仍按最后一次领奖时间计算冷却。
        var cooldownSec = entry && Number.isFinite(nowSec) ? Math.max(0, entry.lastAt + rule.cooldownSec - nowSec) : 0;
        var feature = placement === 'boost' ? 'boost' : placement === 'weather_charm' ? 'weather' : null;
        var available = (feature === null || unlocked(state, feature)) && Number.isFinite(nowSec) && nowSec >= state.nowSec && remaining > 0 && cooldownSec === 0;
        return {
          available: available,
          remaining: remaining,
          cooldownSec: cooldownSec
        };
      }
      function recordAd(state, placement, nowSec) {
        if (!adStatus(state, placement, nowSec).available) return false;
        var entry = state.ads[placement];
        state.ads[placement] = {
          day: state.daily.day,
          count: ((entry == null ? void 0 : entry.day) === state.daily.day ? entry.count : 0) + 1,
          lastAt: nowSec
        };
        return true;
      }
    }
  };
});

System.register("chunks:///_virtual/ads.ts", ['./ad-usage.ts', './board.ts', './ads2.ts', './bags.ts', './weather2.ts', './economy.ts', './game.ts', './peddler.ts', './rng.ts'], function (exports) {
  var adStatus, recordAd, settleBoard, PEDDLER, WEATHER_CHARM_SEC, BAGS, WEATHER, steadyRate, credit, eligible, tick, schedulePeddler, random;
  return {
    setters: [function (module) {
      adStatus = module.adStatus;
      recordAd = module.recordAd;
      var _setter = {};
      _setter.adStatus = module.adStatus;
      _setter.recordAd = module.recordAd;
      exports(_setter);
    }, function (module) {
      settleBoard = module.settleBoard;
    }, function (module) {
      PEDDLER = module.PEDDLER;
      WEATHER_CHARM_SEC = module.WEATHER_CHARM_SEC;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      steadyRate = module.steadyRate;
      credit = module.credit;
      eligible = module.eligible;
    }, function (module) {
      tick = module.tick;
    }, function (module) {
      schedulePeddler = module.schedulePeddler;
    }, function (module) {
      random = module.random;
    }],
    execute: function () {
      exports({
        acceptPeddler: acceptPeddler,
        sendInvitation: sendInvitation,
        useWeatherCharm: useWeatherCharm
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function acceptPeddler(state, nowSec) {
        var peddler = state.peddler;
        if (peddler.until === null || nowSec >= peddler.until || !adStatus(state, 'peddler', nowSec).available) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        recordAd(state, 'peddler', nowSec);
        peddler.until = null;
        var loot;
        if (random(state) < PEDDLER.coinChance) {
          var amount = Math.floor(steadyRate(state) * PEDDLER.incomeSec);
          loot = {
            type: 'coins',
            amount: amount
          };
          credit(state, amount, nowSec, events);
        } else {
          var count = Math.min(BAGS.max - state.bags, PEDDLER.bags);
          state.bags += count;
          loot = {
            type: 'bag',
            count: count
          };
        }
        schedulePeddler(state, nowSec);
        events.push({
          type: 'peddlerRewarded',
          loot: loot,
          at: nowSec
        }, {
          type: 'peddlerLeft',
          at: nowSec
        });
        settleBoard(state, events);
        return events;
      }
      function sendInvitation(state, yokaiId, nowSec) {
        if (state.invitation !== null || !adStatus(state, 'invitation', nowSec).available || !eligible(state).some(function (guest) {
          return guest.id === yokaiId && guest.rarity !== 'common';
        })) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        recordAd(state, 'invitation', nowSec);
        state.invitation = yokaiId;
        events.push({
          type: 'invitationSent',
          yokaiId: yokaiId,
          at: nowSec
        });
        return events;
      }
      function useWeatherCharm(state, kind, nowSec) {
        if (!Object.prototype.hasOwnProperty.call(WEATHER, kind) || !adStatus(state, 'weather_charm', nowSec).available) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        recordAd(state, 'weather_charm', nowSec);
        var until = nowSec + WEATHER_CHARM_SEC;
        state.weatherOverride = {
          kind: kind,
          until: until
        };
        events.push({
          type: 'weatherChanged',
          kind: kind,
          until: until,
          at: nowSec
        });
        return events;
      }
    }
  };
});

System.register("chunks:///_virtual/ads2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var ADS = exports('ADS', {
        offline_double: {
          dailyLimit: 3,
          cooldownSec: 0
        },
        boost: {
          dailyLimit: 5,
          cooldownSec: 600
        },
        peddler: {
          dailyLimit: 3,
          cooldownSec: 3600
        },
        invitation: {
          dailyLimit: 3,
          cooldownSec: 1800
        },
        weather_charm: {
          dailyLimit: 2,
          cooldownSec: 1800
        }
      });
      var PEDDLER = exports('PEDDLER', {
        minWaitSec: 8 * 60,
        maxWaitSec: 12 * 60,
        staySec: 60,
        coinChance: 0.5,
        incomeSec: 30 * 60,
        bags: 1
      });
      var WEATHER_CHARM_SEC = exports('WEATHER_CHARM_SEC', 30 * 60);
    }
  };
});

System.register("chunks:///_virtual/art.ts", ['./yokai.ts', './goals.ts'], function (exports) {
  var YOKAI;
  return {
    setters: [function (module) {
      YOKAI = module.YOKAI;
    }, null],
    execute: function () {
      // 集中维护妖怪资源映射、稀有度配色和缺图时使用的首字。换图、补图只改这里。

      /** NovelAI Q 版妖怪：resources/chibi/<值>.png，另有 <值>@2x.png。没有的妖怪用首字色块占位。 */
      var ART = exports('ART', {
        kappa: 'kappa',
        chochin: 'chochin',
        sake_tanuki: 'sake_tanuki',
        // 图鉴选稿见 prompts/nai/q-cast/selected.json。
        karakasa: 'karakasa',
        nekomata: 'nekomata',
        rokurokubi: 'rokurokubi',
        ittan_momen: 'ittan_momen',
        kitsunebi: 'kitsunebi',
        makuragaeshi: 'makuragaeshi',
        yamabiko: 'yamabiko',
        tofu_kozo: 'tofu_kozo',
        azukiarai: 'azukiarai',
        zashiki_warashi: 'zashiki_warashi',
        yuki_onna: 'yuki_onna',
        tengu: 'tengu',
        umibozu: 'umibozu',
        okuri_inu: 'okuri_inu',
        kyubi: 'kyubi',
        ryujin: 'ryujin',
        nue: 'nue'
      });

      /** 房内头像按立绘比例取景。(水平中心、距顶边、方形边长/身高)，避免换图后沿用旧图的像素坐标。 */
      var ROOM_FACE = exports('ROOM_FACE', {
        karakasa: [0.52, 0.13, 0.62],
        chochin: [0.52, 0.04, 0.56],
        kyubi: [0.52, 0.10, 0.55],
        ryujin: [0.50, 0.02, 0.61],
        tofu_kozo: [0.50, 0.10, 0.57],
        ittan_momen: [0.50, 0.04, 0.63]
      });
      var STAFF_ART = exports('STAFF_ART', {
        waiter: 'nekomata',
        accountant: 'azukiarai',
        greeter: 'chochin',
        chef: 'kappa'
      });

      /** 高清立绘：resources/portrait/<值>.png，图鉴详情里显示；没有立绘时退回 @2x 小人。
       *  用户否掉了高清立绘（和像素场景不搭），现在为空，图鉴统一用 @2x 像素图。 */
      var PORTRAIT = exports('PORTRAIT', {});

      /** 信物图标：resources/keepsake/<值>.png，缺图时显示 16×16 像素木框。 */
      var KEEPSAKE_ART = exports('KEEPSAKE_ART', {
        // GPT 出图（ICON_TASK.md）→ scripts/import_gemini.py 像素化到 16×16
        kappa: 'kappa',
        chochin: 'chochin',
        sake_tanuki: 'sake_tanuki',
        karakasa: 'karakasa',
        nekomata: 'nekomata',
        rokurokubi: 'rokurokubi',
        ittan_momen: 'ittan_momen',
        kitsunebi: 'kitsunebi',
        makuragaeshi: 'makuragaeshi',
        yamabiko: 'yamabiko',
        tofu_kozo: 'tofu_kozo',
        azukiarai: 'azukiarai',
        zashiki_warashi: 'zashiki_warashi',
        yuki_onna: 'yuki_onna',
        tengu: 'tengu',
        umibozu: 'umibozu',
        okuri_inu: 'okuri_inu',
        kyubi: 'kyubi',
        ryujin: 'ryujin',
        nue: 'nue'
      });

      /** 地标像素图：resources/landmark/<值>.png，键是 LANDMARKS 的下标（从 0 开始），文件名从 1 开始。 */
      var LANDMARK_ART = exports('LANDMARK_ART', {
        0: '1',
        1: '2',
        2: '3',
        3: '4',
        4: '5'
      });
      var RARITY = exports('RARITY', {
        common: {
          name: '普通',
          fill: '#57665a',
          light: '#839586'
        },
        rare: {
          name: '稀有',
          fill: '#595581',
          light: '#a39bcf'
        },
        legendary: {
          name: '传说',
          fill: '#98672c',
          light: '#ffcf4a'
        }
      });
      var YOKAI_BY_ID = exports('YOKAI_BY_ID', new Map(YOKAI.map(function (guest) {
        return [guest.id, guest];
      })));
    }
  };
});

System.register("chunks:///_virtual/assets.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './art.ts', './audio.ts', './config.ts', './yokai.ts', './goals.ts', './flavors.ts'], function (exports) {
  var _asyncToGenerator, _regeneratorRuntime, _createForOfIteratorHelperLoose, Rect, SpriteFrame, Size, assetManager, sys, Font, ImageAsset, Texture2D, AudioClip, ROOM_FACE, ART, PORTRAIT, KEEPSAKE_ART, LANDMARK_ART, AUDIO_NAMES, WIDTH, YOKAI, TOPPINGS, FLAVORS;
  return {
    setters: [function (module) {
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      Rect = module.Rect;
      SpriteFrame = module.SpriteFrame;
      Size = module.Size;
      assetManager = module.assetManager;
      sys = module.sys;
      Font = module.Font;
      ImageAsset = module.ImageAsset;
      Texture2D = module.Texture2D;
      AudioClip = module.AudioClip;
    }, function (module) {
      ROOM_FACE = module.ROOM_FACE;
      ART = module.ART;
      PORTRAIT = module.PORTRAIT;
      KEEPSAKE_ART = module.KEEPSAKE_ART;
      LANDMARK_ART = module.LANDMARK_ART;
    }, function (module) {
      AUDIO_NAMES = module.AUDIO_NAMES;
    }, function (module) {
      WIDTH = module.WIDTH;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, null, function (module) {
      TOPPINGS = module.TOPPINGS;
      FLAVORS = module.FLAVORS;
    }],
    execute: function () {
      exports({
        entranceFrame: entranceFrame,
        loadAssets: loadAssets,
        lobbyFrame: lobbyFrame
      });
      function loadBundle() {
        var cached = assetManager.getBundle('resources');
        if (cached) return Promise.resolve(cached);
        return new Promise(function (resolve, reject) {
          assetManager.loadBundle('resources', function (error, bundle) {
            if (error) reject(error);else resolve(bundle);
          });
        });
      }

      /** 像素图用最近邻保持颗粒感；立绘是高清图，用线性过滤避免锯齿。 */
      function loadTexture(bundle, path, pixel) {
        return new Promise(function (resolve, reject) {
          bundle.load(path, ImageAsset, function (error, image) {
            if (error) {
              reject(error);
              return;
            }
            var texture = new Texture2D();
            texture.image = image;
            var filter = pixel ? Texture2D.Filter.NEAREST : Texture2D.Filter.LINEAR;
            texture.setFilters(filter, filter);
            resolve(texture);
          });
        });
      }
      function loadFont(bundle) {
        return new Promise(function (resolve) {
          var _globalThis$location;
          var webBitmap = sys.isBrowser && new URLSearchParams((_globalThis$location = globalThis.location) == null ? void 0 : _globalThis$location.search).get('font') === 'wx';
          var path = sys.platform === sys.Platform.WECHAT_GAME || webBitmap ? 'fonts/fusion-wx' : 'fonts/fusion-pixel-12px-proportional-zh_hans';
          bundle.load(path, Font, function (error, font) {
            if (error) console.error('Pixel font unavailable; using system font', error);
            resolve(error ? null : font);
          });
        });
      }
      function loadAudio(bundle, name) {
        return new Promise(function (resolve) {
          bundle.load('audio/' + name, AudioClip, function (error, clip) {
            if (error) console.warn('读取客栈音频失败', name, error);
            resolve(error ? null : clip);
          });
        });
      }
      function frame(texture, rect) {
        if (rect === void 0) {
          rect = new Rect(0, 0, texture.width, texture.height);
        }
        var spriteFrame = new SpriteFrame();
        spriteFrame.reset({
          texture: texture,
          rect: rect,
          originalSize: new Size(rect.width, rect.height)
        }, true);
        // 动态合图会替换采样纹理，需要保留各自的过滤设置。
        spriteFrame.packable = false;
        return spriteFrame;
      }
      function lobbyFrame(texture, ceilingRows) {
        return frame(texture, new Rect(0, 100 - ceilingRows, WIDTH, 170 + ceilingRows));
      }
      function entranceFrame(texture) {
        return frame(texture);
      }
      var unique = function unique(names) {
        return Array.from(new Set(names.filter(function (n) {
          return !!n;
        })));
      };
      function loadAssets(_x) {
        return _loadAssets.apply(this, arguments);
      }
      function _loadAssets() {
        _loadAssets = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee7(view) {
          var bundle, chibi, portraitNames, keepsakeNames, landmarkNames, flavors, toppings, total, completed, track, _track, loadOptionalArt, _yield$Promise$all, font, lobbyTexture, sprites, portraits, keepsakes, landmarks, flavorIcons, toppingIcons, audio, roomFaces, spriteMap, _iterator, _step, _ROOM_FACE$guest$id, guest, source, _ref6, center, top, _fraction, _source$originalSize, width, height, size, x, y;
          return _regeneratorRuntime().wrap(function _callee7$(_context7) {
            while (1) switch (_context7.prev = _context7.next) {
              case 0:
                _track = function _track3() {
                  _track = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee6(resource) {
                    var result;
                    return _regeneratorRuntime().wrap(function _callee6$(_context6) {
                      while (1) switch (_context6.prev = _context6.next) {
                        case 0:
                          _context6.next = 2;
                          return resource;
                        case 2:
                          result = _context6.sent;
                          view.progress(++completed / total);
                          return _context6.abrupt("return", result);
                        case 5:
                        case "end":
                          return _context6.stop();
                      }
                    }, _callee6);
                  }));
                  return _track.apply(this, arguments);
                };
                track = function _track2(_x2) {
                  return _track.apply(this, arguments);
                };
                _context7.next = 4;
                return loadBundle();
              case 4:
                bundle = _context7.sent;
                chibi = ['keeper'].concat(unique(Object.values(ART)).flatMap(function (name) {
                  return [name, name + '@2x'];
                }));
                portraitNames = unique(Object.values(PORTRAIT));
                keepsakeNames = unique(Object.values(KEEPSAKE_ART));
                landmarkNames = unique(Object.values(LANDMARK_ART));
                flavors = Object.keys(FLAVORS);
                toppings = TOPPINGS.map(function (topping) {
                  return topping.id;
                });
                total = 2 + flavors.length + toppings.length + chibi.length + portraitNames.length + keepsakeNames.length + landmarkNames.length + AUDIO_NAMES.length;
                completed = 0;
                loadOptionalArt = /*#__PURE__*/function () {
                  var _ref = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee2(directory, names) {
                    var entries;
                    return _regeneratorRuntime().wrap(function _callee2$(_context2) {
                      while (1) switch (_context2.prev = _context2.next) {
                        case 0:
                          _context2.next = 2;
                          return Promise.all(names.map( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(name) {
                            var texture;
                            return _regeneratorRuntime().wrap(function _callee$(_context) {
                              while (1) switch (_context.prev = _context.next) {
                                case 0:
                                  _context.next = 2;
                                  return track(loadTexture(bundle, directory + '/' + name, true)["catch"](function () {
                                    return null;
                                  }));
                                case 2:
                                  texture = _context.sent;
                                  return _context.abrupt("return", texture ? [[name, frame(texture)]] : []);
                                case 4:
                                case "end":
                                  return _context.stop();
                              }
                            }, _callee);
                          }))));
                        case 2:
                          entries = _context2.sent;
                          return _context2.abrupt("return", new Map(entries.flat()));
                        case 4:
                        case "end":
                          return _context2.stop();
                      }
                    }, _callee2);
                  }));
                  return function loadOptionalArt(_x3, _x4) {
                    return _ref.apply(this, arguments);
                  };
                }();
                _context7.next = 16;
                return Promise.all([track(loadFont(bundle).then(function (font) {
                  if (font) view.font(font);
                  return font;
                })), track(loadTexture(bundle, 'pixel/lobby', true).then(function (texture) {
                  view.background(texture);
                  return texture;
                })), Promise.all(chibi.map( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee3(name) {
                  return _regeneratorRuntime().wrap(function _callee3$(_context3) {
                    while (1) switch (_context3.prev = _context3.next) {
                      case 0:
                        _context3.t0 = name;
                        _context3.t1 = frame;
                        _context3.next = 4;
                        return track(loadTexture(bundle, 'chibi/' + name, true));
                      case 4:
                        _context3.t2 = _context3.sent;
                        _context3.t3 = (0, _context3.t1)(_context3.t2);
                        return _context3.abrupt("return", [_context3.t0, _context3.t3]);
                      case 7:
                      case "end":
                        return _context3.stop();
                    }
                  }, _callee3);
                })))), Promise.all(portraitNames.map( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee4(name) {
                  return _regeneratorRuntime().wrap(function _callee4$(_context4) {
                    while (1) switch (_context4.prev = _context4.next) {
                      case 0:
                        _context4.t0 = name;
                        _context4.t1 = frame;
                        _context4.next = 4;
                        return track(loadTexture(bundle, 'portrait/' + name, false));
                      case 4:
                        _context4.t2 = _context4.sent;
                        _context4.t3 = (0, _context4.t1)(_context4.t2);
                        return _context4.abrupt("return", [_context4.t0, _context4.t3]);
                      case 7:
                      case "end":
                        return _context4.stop();
                    }
                  }, _callee4);
                })))), loadOptionalArt('keepsake', keepsakeNames), loadOptionalArt('landmark', landmarkNames), loadOptionalArt('flavor', flavors), loadOptionalArt('topping', toppings), Promise.all(AUDIO_NAMES.map( /*#__PURE__*/_asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee5(name) {
                  return _regeneratorRuntime().wrap(function _callee5$(_context5) {
                    while (1) switch (_context5.prev = _context5.next) {
                      case 0:
                        _context5.t0 = name;
                        _context5.next = 3;
                        return track(loadAudio(bundle, name));
                      case 3:
                        _context5.t1 = _context5.sent;
                        return _context5.abrupt("return", [_context5.t0, _context5.t1]);
                      case 5:
                      case "end":
                        return _context5.stop();
                    }
                  }, _callee5);
                }))))]);
              case 16:
                _yield$Promise$all = _context7.sent;
                font = _yield$Promise$all[0];
                lobbyTexture = _yield$Promise$all[1];
                sprites = _yield$Promise$all[2];
                portraits = _yield$Promise$all[3];
                keepsakes = _yield$Promise$all[4];
                landmarks = _yield$Promise$all[5];
                flavorIcons = _yield$Promise$all[6];
                toppingIcons = _yield$Promise$all[7];
                audio = _yield$Promise$all[8];
                roomFaces = new Map();
                spriteMap = new Map(sprites);
                _iterator = _createForOfIteratorHelperLoose(YOKAI);
              case 29:
                if ((_step = _iterator()).done) {
                  _context7.next = 42;
                  break;
                }
                guest = _step.value;
                source = spriteMap.get(ART[guest.id] + '@2x');
                if (source) {
                  _context7.next = 34;
                  break;
                }
                return _context7.abrupt("continue", 40);
              case 34:
                _ref6 = (_ROOM_FACE$guest$id = ROOM_FACE[guest.id]) != null ? _ROOM_FACE$guest$id : [0.5, 0, 0.55], center = _ref6[0], top = _ref6[1], _fraction = _ref6[2];
                _source$originalSize = source.originalSize, width = _source$originalSize.width, height = _source$originalSize.height;
                size = Math.min(width, height, Math.round(height * _fraction));
                x = Math.max(0, Math.min(width - size, Math.round(width * center - size / 2)));
                y = Math.min(height - size, Math.round(height * top));
                roomFaces.set(guest.id, frame(source.texture, new Rect(x, y, size, size)));
              case 40:
                _context7.next = 29;
                break;
              case 42:
                return _context7.abrupt("return", {
                  roomFaces: roomFaces,
                  font: font,
                  lobbyTexture: lobbyTexture,
                  counter: frame(lobbyTexture, new Rect(18, 210, 93, 36)),
                  sprites: spriteMap,
                  portraits: new Map(portraits),
                  keepsakes: keepsakes,
                  landmarks: landmarks,
                  flavorIcons: flavorIcons,
                  toppingIcons: toppingIcons,
                  audio: new Map(audio)
                });
              case 43:
              case "end":
                return _context7.stop();
            }
          }, _callee7);
        }));
        return _loadAssets.apply(this, arguments);
      }
    }
  };
});

System.register("chunks:///_virtual/audio.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './layout.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _createClass, sys, director, Director, game, AudioSource, layer;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
    }, function (module) {
      sys = module.sys;
      director = module.director;
      Director = module.Director;
      game = module.game;
      AudioSource = module.AudioSource;
    }, function (module) {
      layer = module.layer;
    }],
    execute: function () {
      var SETTINGS_KEY = 'yokai-inn.settings';
      var VOLUME = {
        arrive: 0.7,
        coin: 0.5,
        serve: 0.7,
        expose: 0.6,
        expired: 0.45,
        levelup: 0.7,
        discover: 1,
        click: 0.4,
        buy: 0.7,
        boost: 0.7
      };

      // 背景音乐文件 = 循环段 + 循环段之后再多录的一拍（尾巴）。播到循环段末尾时，另一个音源从头开始，
      // 两边在尾巴这段时间里等功率交叉淡化。这样不受 MP3 编码补静音、平台计时误差影响，循环点听不出接缝。
      // 换曲子时用 scripts/music/make_game_bgm.py 生成文件，并把这里改成那首的尾巴长度（通常是一拍）。
      var MUSIC_VOLUME = 0.35;
      var MUSIC_TAIL_SEC = 0.79;
      var SOUNDS = Object.keys(VOLUME);
      var AUDIO_NAMES = exports('AUDIO_NAMES', ['bgm_night'].concat(SOUNDS));
      function loadSettings() {
        try {
          var _sys$localStorage$get;
          var saved = JSON.parse((_sys$localStorage$get = sys.localStorage.getItem(SETTINGS_KEY)) != null ? _sys$localStorage$get : 'null');
          return {
            music: (saved == null ? void 0 : saved.music) !== false,
            effects: (saved == null ? void 0 : saved.effects) !== false
          };
        } catch (_unused) {
          return {
            music: true,
            effects: true
          };
        }
      }
      var InnAudio = exports('InnAudio', /*#__PURE__*/function () {
        function InnAudio(parent) {
          var _this = this,
            _this$canvas,
            _this$canvas2;
          this.musics = void 0;
          this.current = 0;
          this.fadeStart = null;
          this.effects = void 0;
          this.canvas = sys.isBrowser ? game.canvas : null;
          this.clips = new Map();
          this.pending = new Set();
          this.lastPlayed = new Map();
          this.options = loadSettings();
          this.unlocked = !sys.isBrowser;
          this.hidden = false;
          this.musicActive = false;
          this.unlock = function () {
            _this.unlocked = true;
            _this.removeGestureListeners();
            _this.syncMusic();
          };
          var musicNode = layer(parent, '背景音乐');
          this.musics = [musicNode.addComponent(AudioSource), musicNode.addComponent(AudioSource)];
          for (var _iterator = _createForOfIteratorHelperLoose(this.musics), _step; !(_step = _iterator()).done;) {
            var music = _step.value;
            music.playOnAwake = false;
            music.loop = true; // 后备：读不到播放进度的平台上退回整首循环
            music.volume = MUSIC_VOLUME;
          }
          this.effects = layer(parent, '短音效').addComponent(AudioSource);
          this.effects.playOnAwake = false;
          (_this$canvas = this.canvas) == null || _this$canvas.addEventListener('touchend', this.unlock, true);
          (_this$canvas2 = this.canvas) == null || _this$canvas2.addEventListener('mouseup', this.unlock, true);
          director.on(Director.EVENT_END_FRAME, this.flush, this);
        }
        var _proto = InnAudio.prototype;
        _proto.setClips = function setClips(clips) {
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.musics), _step2; !(_step2 = _iterator2()).done;) {
            var _clips$get;
            var music = _step2.value;
            music.clip = (_clips$get = clips.get('bgm_night')) != null ? _clips$get : null;
          }
          for (var _i = 0, _SOUNDS = SOUNDS; _i < _SOUNDS.length; _i++) {
            var sound = _SOUNDS[_i];
            var clip = clips.get(sound);
            if (clip) this.clips.set(sound, clip);
          }
          this.syncMusic();
        };
        _proto.toggle = function toggle(key) {
          this.options[key] = !this.options[key];
          if (!this.options.effects) this.pending.clear();
          this.syncMusic();
          try {
            sys.localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.options));
          } catch (error) {
            console.warn('保存客栈音频设置失败', error);
          }
        };
        _proto.play = function play(sound) {
          if (this.unlocked && !this.hidden && this.options.effects && this.clips.has(sound)) this.pending.add(sound);
        };
        _proto.clearEffects = function clearEffects() {
          this.pending.clear();
          this.lastPlayed.clear();
        };
        _proto.setHidden = function setHidden(hidden) {
          this.hidden = hidden;
          if (hidden) this.pending.clear();
          this.syncMusic();
        };
        _proto.dispose = function dispose() {
          this.removeGestureListeners();
          director.off(Director.EVENT_END_FRAME, this.flush, this);
          for (var _iterator3 = _createForOfIteratorHelperLoose(this.musics), _step3; !(_step3 = _iterator3()).done;) {
            var music = _step3.value;
            music.stop();
          }
        }

        /** 调试：背景音乐两个音源的状态（自动化测试检查交叉淡化循环用） */;
        _proto.debugMusic = function debugMusic() {
          return {
            current: this.current,
            fading: this.fadeStart !== null,
            loopSec: this.loopSec(),
            sources: this.musics.map(function (music) {
              return {
                time: music.currentTime,
                playing: music.playing,
                volume: music.volume
              };
            })
          };
        }

        /** 调试：把当前音源跳到指定秒数 */;
        _proto.seekMusic = function seekMusic(seconds) {
          this.musics[this.current].currentTime = seconds;
        };
        _proto.loopSec = function loopSec() {
          var clip = this.musics[0].clip;
          return clip ? clip.getDuration() - MUSIC_TAIL_SEC : 0;
        };
        _proto.tickMusic = function tickMusic() {
          if (!this.musicActive) return;
          var active = this.musics[this.current];
          var next = this.musics[1 - this.current];
          var loop = this.loopSec();
          var now = Date.now() / 1000;
          if (this.fadeStart === null) {
            if (loop <= MUSIC_TAIL_SEC || active.currentTime < loop) return;
            next.stop();
            next.volume = 0;
            next.play();
            this.fadeStart = now;
          }
          var k = Math.min(1, (now - this.fadeStart) / MUSIC_TAIL_SEC);
          active.volume = MUSIC_VOLUME * Math.cos(k * Math.PI / 2);
          next.volume = MUSIC_VOLUME * Math.sin(k * Math.PI / 2);
          if (k >= 1) this.finishFade();
        };
        _proto.finishFade = function finishFade() {
          if (this.fadeStart === null) return;
          this.musics[this.current].stop();
          this.current = 1 - this.current;
          this.musics[this.current].volume = MUSIC_VOLUME;
          this.fadeStart = null;
        };
        _proto.removeGestureListeners = function removeGestureListeners() {
          var _this$canvas3, _this$canvas4;
          (_this$canvas3 = this.canvas) == null || _this$canvas3.removeEventListener('touchend', this.unlock, true);
          (_this$canvas4 = this.canvas) == null || _this$canvas4.removeEventListener('mouseup', this.unlock, true);
        };
        _proto.syncMusic = function syncMusic() {
          var play = this.unlocked && !this.hidden && this.options.music && this.musics[0].clip !== null;
          if (play === this.musicActive) return;
          this.musicActive = play;
          if (play) this.musics[this.current].play();else {
            this.finishFade(); // 暂停时如果正在交叉淡化，直接切到新的音源
            for (var _iterator4 = _createForOfIteratorHelperLoose(this.musics), _step4; !(_step4 = _iterator4()).done;) {
              var music = _step4.value;
              music.pause();
            }
          }
        };
        _proto.flush = function flush() {
          this.tickMusic();
          if (!this.pending.size) return;
          var now = Date.now() / 1000;
          for (var _iterator5 = _createForOfIteratorHelperLoose(this.pending), _step5; !(_step5 = _iterator5()).done;) {
            var _this$lastPlayed$get;
            var sound = _step5.value;
            var cooldown = sound === 'arrive' ? 1.5 : 0.12;
            if (now - ((_this$lastPlayed$get = this.lastPlayed.get(sound)) != null ? _this$lastPlayed$get : -Infinity) < cooldown) continue;
            this.effects.playOneShot(this.clips.get(sound), VOLUME[sound]);
            this.lastPlayed.set(sound, now);
          }
          this.pending.clear();
        };
        _createClass(InnAudio, [{
          key: "settings",
          get: function get() {
            return this.options;
          }
        }]);
        return InnAudio;
      }());
    }
  };
});

System.register("chunks:///_virtual/bags.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var BAGS = exports('BAGS', {
        intervalSec: 90 * 60,
        max: 5,
        adExtra: 1,
        visitorSamples: 256,
        coins: {
          incomeSec: 3 * 60
        },
        bondGift: {
          chance: 0.28,
          favServed: 3
        },
        redPacket: {
          chance: 0.07,
          incomeSec: 18 * 60
        }
      });
    }
  };
});

System.register("chunks:///_virtual/bags2.ts", ['./bonds.ts', './board.ts', './daily.ts', './bags.ts', './economy.ts', './goals.ts', './game.ts', './modifiers.ts', './rng.ts'], function (exports) {
  var closestBond, recordBondProgress, settleBoard, recordDailyEvents, BAGS, steadyRate, credit, unlocked, recordGoalEvent, tick, modifiers, random;
  return {
    setters: [function (module) {
      closestBond = module.closestBond;
      recordBondProgress = module.recordBondProgress;
    }, function (module) {
      settleBoard = module.settleBoard;
    }, function (module) {
      recordDailyEvents = module.recordDailyEvents;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      steadyRate = module.steadyRate;
      credit = module.credit;
    }, function (module) {
      unlocked = module.unlocked;
      recordGoalEvent = module.recordGoalEvent;
    }, function (module) {
      tick = module.tick;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      random = module.random;
    }],
    execute: function () {
      exports('openBag', openBag);

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function openBag(state, nowSec) {
        if (!unlocked(state, 'bags') || !Number.isFinite(nowSec) || nowSec < state.nowSec || state.bags === 0) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        var before = events.length;
        var tuning = modifiers(state);
        state.bags--;
        var roll = random(state);
        var redPacketAt = 1 - tuning.bagRedPacketChance;
        var redPacket = roll >= redPacketAt;
        var yokaiId = !redPacket && roll >= redPacketAt - BAGS.bondGift.chance ? closestBond(state) : undefined;
        if (yokaiId) {
          var favServed = BAGS.bondGift.favServed;
          events.push({
            type: 'bagOpened',
            loot: {
              type: 'bondGift',
              yokaiId: yokaiId,
              favServed: favServed
            },
            at: nowSec
          });
          recordBondProgress(state, yokaiId, {
            favServed: favServed
          }, nowSec, events);
        } else {
          var incomeSec = redPacket ? BAGS.redPacket.incomeSec : BAGS.coins.incomeSec;
          var amount = Math.floor(steadyRate(state, tuning) * incomeSec);
          var loot = {
            type: redPacket ? 'redPacket' : 'coins',
            amount: amount
          };
          events.push({
            type: 'bagOpened',
            loot: loot,
            at: nowSec
          });
          credit(state, amount, nowSec, events);
        }
        var opened = events[before];
        if ((opened == null ? void 0 : opened.type) === 'bagOpened') recordGoalEvent(state, opened);
        recordDailyEvents(state, events, before);
        settleBoard(state, events);
        return events;
      }
    }
  };
});

System.register("chunks:///_virtual/balance.ts", [], function (exports) {
  return {
    execute: function () {
      exports('levelFor', levelFor);

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      var RULES = exports('RULES', {
        seed: 20261130,
        startingCoins: 60,
        startingRooms: 2,
        lobbySize: 3,
        arrivalSec: 26,
        signFactor: 0.84,
        signMax: 10,
        roomFactor: 0.2,
        roomMaxLevel: 10,
        buildPrice: 480,
        buildGrowth: 2.4,
        roomPrice: 240,
        roomGrowth: 2.5,
        signPrice: 320,
        signGrowth: 2.6,
        weight: {
          common: 12,
          rare: 5,
          legendary: 2
        },
        tip: 1.5,
        blessing: 1.1,
        leafChance: 0.30,
        leafWindow: 12,
        exposed: 2.5,
        autoExposed: 2,
        expired: 0.5,
        orderChance: 0.6,
        orderWindow: 20,
        serveTip: 0.5,
        favoriteServe: 1.5,
        onlineServeMul: 1.5,
        manualServeMul: 1.25,
        boostSpeed: 2,
        boostSec: 600,
        offlineLimit: 8 * 3600,
        offlineFactor: 0.29,
        adFactor: 2
      });
      var OPENING = exports('OPENING', {
        maxLevel: 2,
        arrivalFactor: 0.4,
        stayFactor: 0.45,
        firstVisitCoins: {
          common: 100,
          rare: 200,
          legendary: 300
        }
      });
      var BELL = exports('BELL', {
        advanceSec: 2,
        heatPerRing: 5,
        maxHeat: 100,
        windowSec: 60,
        maxRings: 20,
        feverSec: 15,
        cooldownSec: 45,
        arrivalMul: 3,
        feeMul: 2
      });
      var SERVICE = exports('SERVICE', {
        popularityNeeds: [6, 12, 36],
        maxTickets: 3,
        preferenceAttempts: 6,
        noteChance: 0.35,
        seats: 3,
        guests: 6,
        mealSec: 5,
        minimumMeal: 50,
        ratings: {
          excellent: 3,
          satisfied: 1.5,
          ordinary: 1
        },
        comboStep: 0.1,
        maxComboMul: 1.5,
        bondVisits: 5,
        gratitudeCoinSec: 30,
        gratitudeVisits: 30,
        gratitudeDouble: 2,
        aromaSec: 2 * 3600,
        aromaBase: 1.05,
        aromaStep: 0.045,
        maxAromaMul: 1.32
      });

      // 第 n 行对应 n 级客栈。按历史总收入晋级，消费不会使客栈降级。
      var LEVELS = exports('LEVELS', [{
        income: 0,
        rooms: 3
      }, {
        income: 14000,
        rooms: 4
      }, {
        income: 210000,
        rooms: 5
      }, {
        income: 570000,
        rooms: 6
      }, {
        income: 1500000,
        rooms: 7
      }, {
        income: 2800000,
        rooms: 8
      }, {
        income: 5100000,
        rooms: 9
      }, {
        income: 7300000,
        rooms: 10
      }, {
        income: 10500000,
        rooms: 12
      }]);
      function levelFor(income) {
        return LEVELS.filter(function (row) {
          return income >= row.income;
        }).length;
      }

      // 招牌每升一级，下一次到客所需的营业秒数乘以固定系数。
      var arrivalInterval = exports('arrivalInterval', function arrivalInterval(level) {
        return RULES.arrivalSec * Math.pow(RULES.signFactor, level - 1);
      });
      // 一级房按原价收费；此后每级在原价上增加固定成数。
      var roomMultiplier = exports('roomMultiplier', function roomMultiplier(level) {
        return 1 + (level - 1) * RULES.roomFactor;
      });

      // 特供按客人的喜好生效；一星沿用开业时的窗口和小费。
      var FEATURED = exports('FEATURED', {
        limit: 3,
        weightMul: 1.2,
        tipMul: 1.1
      });
      var DISH_STARS = exports('DISH_STARS', {
        max: 5,
        price: 75000,
        growth: 8,
        tipPerStar: 0.16,
        windowPerStar: 2
      });
    }
  };
});

System.register("chunks:///_virtual/board.ts", ['./rollupPluginModLoBabelHelpers.js', './rivals.ts', './yokai.ts', './economy.ts', './state.ts'], function (exports) {
  var _objectWithoutPropertiesLoose, _createForOfIteratorHelperLoose, RIVALS, YOKAI, steadyRoomRate, credit, innName;
  return {
    setters: [function (module) {
      _objectWithoutPropertiesLoose = module.objectWithoutPropertiesLoose;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      RIVALS = module.RIVALS;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      steadyRoomRate = module.steadyRoomRate;
      credit = module.credit;
    }, function (module) {
      innName = module.innName;
    }],
    execute: function () {
      exports({
        board: board,
        boardScores: boardScores,
        innTitle: innTitle,
        markPassedRivals: markPassedRivals,
        settleBoard: settleBoard
      });
      var _excluded = ["score", "incomeTie", "rivalId"];
      var BOARD_KINDS = exports('BOARD_KINDS', ['dex', 'income', 'chef']);
      var INN_TITLES = exports('INN_TITLES', ['街角小灯笼', '夜雨暖酒铺', '百鬼回头店', '红灯名宿', '千灯百鬼总本馆']);
      function landmarks(state) {
        return state.inns.reduce(function (total, store) {
          return total + store.landmarks;
        }, 0);
      }
      function bondTotal(state, discovered) {
        if (discovered === void 0) {
          discovered = state.discovered;
        }
        return discovered.reduce(function (total, id) {
          var _state$bonds$id$level, _state$bonds$id;
          return total + ((_state$bonds$id$level = (_state$bonds$id = state.bonds[id]) == null ? void 0 : _state$bonds$id.level) != null ? _state$bonds$id$level : 1);
        }, 0);
      }
      function leadingBond(state) {
        var leader;
        var level = 0;
        var visits = -1;
        for (var _iterator = _createForOfIteratorHelperLoose(state.discovered), _step; !(_step = _iterator()).done;) {
          var _bond$level, _bond$visits;
          var id = _step.value;
          var bond = state.bonds[id];
          var bondLevel = (_bond$level = bond == null ? void 0 : bond.level) != null ? _bond$level : 1;
          var bondVisits = (_bond$visits = bond == null ? void 0 : bond.visits) != null ? _bond$visits : 0;
          if (bondLevel > level || bondLevel === level && bondVisits > visits) {
            leader = id;
            level = bondLevel;
            visits = bondVisits;
          }
        }
        var name = leader === undefined ? '尚未相识' : YOKAI.find(function (guest) {
          return guest.id === leader;
        }).name;
        return {
          level: level,
          sub: "\u5E38\u5BA2\uFF1A" + name + (leader === undefined ? '' : " Lv." + level)
        };
      }
      function boardScores(state) {
        var dexValue = state.discovered.length;
        var bonds = bondTotal(state);
        var keepsakes = state.keepsakes.length;
        var leader = leadingBond(state);
        var incomeValue = Math.floor(state.totalIncome);
        var chefValue = state.stats.excellentTotal;
        var bestCombo = state.stats.bestCombo;
        return {
          dex: {
            score: dexValue * 1000000 + bonds * 1000 + keepsakes,
            value: dexValue,
            sub: leader.sub
          },
          income: {
            score: incomeValue,
            value: incomeValue,
            sub: "Lv." + state.innLevel + " \xB7 " + landmarks(state) + " \u5EA7\u5730\u6807"
          },
          chef: {
            score: chefValue * 100 + bestCombo,
            value: chefValue,
            sub: "\u6700\u9AD8 " + bestCombo + " \u8FDE\u51FB"
          }
        };
      }
      function innTitle(state) {
        var landmarkCount = state.inns.reduce(function (total, store) {
          return total + store.landmarks;
        }, 0);
        if (state.innLevel >= 9 && landmarkCount >= 5) return '千灯百鬼总本馆';
        if (state.innLevel >= 8 && landmarkCount >= 1) return '红灯名宿';
        if (state.innLevel >= 5) return '百鬼回头店';
        if (state.innLevel >= 2) return '夜雨暖酒铺';
        return '街角小灯笼';
      }
      function compareRows(kind, left, right) {
        var _left$rivalId, _right$rivalId;
        if (right.score !== left.score) return right.score - left.score;
        if (kind === 'income' && left.incomeTie && right.incomeTie) {
          if (right.incomeTie.level !== left.incomeTie.level) return right.incomeTie.level - left.incomeTie.level;
          if (right.incomeTie.landmarks !== left.incomeTie.landmarks) return right.incomeTie.landmarks - left.incomeTie.landmarks;
        }
        if (left.player !== right.player) return Number(left.player) - Number(right.player);
        var leftId = (_left$rivalId = left.rivalId) != null ? _left$rivalId : 'player';
        var rightId = (_right$rivalId = right.rivalId) != null ? _right$rivalId : 'player';
        return leftId < rightId ? -1 : leftId > rightId ? 1 : 0;
      }
      function rivalText(state, kind, rival, score) {
        switch (kind) {
          case 'dex':
            {
              var _target = rival.scores.dex;
              var bonds = bondTotal(state);
              if (score.value < _target.value) {
                var remainingDex = _target.value - score.value;
                // 收齐时可以确定每只的等级，否则每只新收录至少贡献 Lv.1。
                var addedBonds = _target.value === YOKAI.length ? bondTotal(state, YOKAI.map(function (guest) {
                  return guest.id;
                })) - bonds : remainingDex;
                var afterDexScore = score.score + remainingDex * 1000000 + addedBonds * 1000;
                if (afterDexScore > _target.score) return "\u518D\u6536\u5F55 " + remainingDex + " \u53EA\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
                if (_target.value === YOKAI.length) {
                  var neededBonds = Math.ceil((_target.score - afterDexScore + 1) / 1000);
                  return "\u6536\u5F55\u6700\u540E " + remainingDex + " \u53EA\u540E\uFF0C\u518D\u5347 " + neededBonds + " \u7EA7\u719F\u5BA2\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
                }
                return "\u518D\u6536\u5F55 " + (remainingDex + 1) + " \u53EA\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
              }
              if (bonds < _target.bondTotal) {
                var needed = Math.ceil((_target.score - score.score + 1) / 1000);
                return "\u518D\u5347 " + needed + " \u7EA7\u719F\u5BA2\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
              }
              var keepsakeDifference = _target.keepsakes - state.keepsakes.length;
              if (keepsakeDifference > 0) {
                var afterKeepsakes = score.score + keepsakeDifference;
                if (afterKeepsakes > _target.score) return "\u518D\u83B7 " + keepsakeDifference + " \u4EF6\u4FE1\u7269\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
                var _neededBonds = Math.ceil((_target.score - afterKeepsakes + 1) / 1000);
                return "\u518D\u83B7 " + keepsakeDifference + " \u4EF6\u4FE1\u7269\u5E76\u518D\u5347 " + _neededBonds + " \u7EA7\u719F\u5BA2\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
              }
              return "\u518D\u5347 1 \u7EA7\u719F\u5BA2\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
            }
          case 'income':
            return "\u518D\u8D5A " + (rival.scores.income.value - score.value + 1) + " \u94DC\u94B1\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
          case 'chef':
            var target = rival.scores.chef;
            if (score.value < target.value) {
              var _needed = Math.ceil((target.score - score.score + 1) / 100);
              return "\u518D\u70B9\u4EAE " + _needed + " \u6B21\u7EDD\u8D5E\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
            }
            return "\u518D\u70B9\u4EAE 1 \u6B21\u7EDD\u8D5E\u5C31\u8D85\u8FC7\u3010" + rival.name + "\u3011";
        }
      }
      function board(state, kind) {
        var scores = boardScores(state);
        var playerScore = scores[kind];
        var playerLandmarks = landmarks(state);
        var rows = [{
          rank: 0,
          name: innName(state),
          title: innTitle(state),
          value: playerScore.value,
          sub: playerScore.sub,
          player: true,
          score: playerScore.score,
          incomeTie: {
            level: state.innLevel,
            landmarks: playerLandmarks
          }
        }].concat(RIVALS.map(function (rival) {
          return {
            rank: 0,
            name: rival.name,
            title: rival.title,
            value: rival.scores[kind].value,
            sub: rival.scores[kind].sub,
            player: false,
            score: rival.scores[kind].score,
            rivalId: rival.id,
            incomeTie: kind === 'income' ? {
              level: rival.scores.income.level,
              landmarks: rival.scores.income.landmarks
            } : undefined
          };
        }));
        rows.sort(function (left, right) {
          return compareRows(kind, left, right);
        });
        rows.forEach(function (entry, index) {
          entry.rank = index + 1;
        });
        var playerRank = rows.find(function (entry) {
          return entry.player;
        }).rank;
        var nextRow = rows[playerRank - 2];
        var nextRival = (nextRow == null ? void 0 : nextRow.rivalId) === undefined ? undefined : RIVALS.find(function (rival) {
          return rival.id === nextRow.rivalId;
        });
        return {
          kind: kind,
          entries: rows.map(function (_ref) {
            var _score = _ref.score,
              _incomeTie = _ref.incomeTie,
              _rivalId = _ref.rivalId,
              entry = _objectWithoutPropertiesLoose(_ref, _excluded);
            return entry;
          }),
          playerRank: playerRank,
          next: nextRival ? {
            rivalId: nextRival.id,
            name: nextRival.name,
            difference: nextRival.scores[kind].score - playerScore.score + 1,
            text: rivalText(state, kind, nextRival, playerScore)
          } : null
        };
      }
      function markPassedRivals(state) {
        var scores = boardScores(state);
        for (var _iterator2 = _createForOfIteratorHelperLoose(BOARD_KINDS), _step2; !(_step2 = _iterator2()).done;) {
          var kind = _step2.value;
          var passed = state.rivalPassed[kind];
          for (var _iterator3 = _createForOfIteratorHelperLoose(RIVALS), _step3; !(_step3 = _iterator3()).done;) {
            var rival = _step3.value;
            if (scores[kind].score > rival.scores[kind].score && !passed.includes(rival.id)) passed.push(rival.id);
          }
        }
      }
      function roundReward(amount) {
        var unit = Math.max(1, Math.pow(10, Math.floor(Math.log10(amount)) - 1));
        return Math.round(amount / unit) * unit;
      }

      // 奖励也会提高营收分。连超共用本轮首次发奖前的房费估算，直到没有新同行可发奖。
      function settleBoard(state, events, at) {
        if (at === void 0) {
          at = state.nowSec;
        }
        if (state.discovered.length < 3) return;
        if (!state.features.includes('board')) {
          state.features.push('board');
          events.push({
            type: 'featureUnlocked',
            feature: 'board',
            at: at
          });
        }
        var roomRate;
        for (;;) {
          var scores = boardScores(state);
          var passed = false;
          for (var _iterator4 = _createForOfIteratorHelperLoose(BOARD_KINDS), _step4; !(_step4 = _iterator4()).done;) {
            var kind = _step4.value;
            var alreadyPassed = state.rivalPassed[kind];
            for (var _iterator5 = _createForOfIteratorHelperLoose(RIVALS), _step5; !(_step5 = _iterator5()).done;) {
              var _roomRate;
              var rival = _step5.value;
              if (alreadyPassed.includes(rival.id) || scores[kind].score <= rival.scores[kind].score) continue;
              (_roomRate = roomRate) != null ? _roomRate : roomRate = steadyRoomRate(state, at);
              var reward = roundReward(roomRate * rival.rewardSec);
              alreadyPassed.push(rival.id);
              credit(state, reward, at, events);
              events.push({
                type: 'rivalPassed',
                board: kind,
                rivalId: rival.id,
                name: rival.name,
                reward: reward,
                at: at
              });
              passed = true;
            }
          }
          if (!passed) return;
        }
      }
    }
  };
});

System.register("chunks:///_virtual/BoardPanel.ts", ['cc', './config.ts', './layout.ts'], function (exports) {
  var UITransform, SubContextView, PX, layer, RED, WOOD, panel, scrollArea, C, place, coins;
  return {
    setters: [function (module) {
      UITransform = module.UITransform;
      SubContextView = module.SubContextView;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      layer = module.layer;
      RED = module.RED;
      WOOD = module.WOOD;
      panel = module.panel;
      scrollArea = module.scrollArea;
      C = module.C;
      place = module.place;
      coins = module.coins;
    }],
    execute: function () {
      exports('boardPanel', boardPanel);
      var TABS = [['dex', '图鉴'], ['income', '营收'], ['chef', '大厨']];
      var SOURCES = [['npc', '同行'], ['friends', '好友'], ['group', '本群']];
      var UNITS = {
        dex: ' 只',
        income: ' 铜钱',
        chef: ' 次'
      };
      var PLAYER_ROW = ['#75442d', C.gold, '#a86327'];
      function boardPanel(parent, layout, options, actions) {
        var kind = options.kind,
          source = options.source,
          view = options.view,
          social = options.social,
          group = options.group,
          notice = options.notice;
        var root = layer(parent, '名宿榜面板');
        TABS.forEach(function (_ref, index) {
          var value = _ref[0],
            label = _ref[1];
          layout.button(root, '榜单 ' + label, {
            x: 13 + index * 64,
            y: 35,
            w: 62,
            h: 23
          }, label, function () {
            return actions.select(value, source);
          }, value === kind ? RED : WOOD);
        });
        if (social) {
          SOURCES.slice(0, group ? 3 : 2).forEach(function (_ref2, index) {
            var value = _ref2[0],
              label = _ref2[1];
            layout.button(root, '榜单来源 ' + label, {
              x: 13 + index * 64,
              y: 63,
              w: 62,
              h: 20
            }, label, function () {
              return actions.select(kind, value);
            }, value === source ? RED : WOOD);
          });
        }
        if (view) {
          var _view$next$text, _view$next;
          var top = social ? 91 : 69;
          var rowHeight = 29;
          panel(root, '同行榜底板', {
            x: 11,
            y: top - 2,
            w: 194,
            h: 302 - top
          }, WOOD);
          var list = scrollArea(root, '同行榜滚动区', {
            x: 13,
            y: top,
            w: 190,
            h: 298 - top
          }, view.entries.length * rowHeight);
          view.entries.forEach(function (entry, index) {
            drawRow(list, layout, kind, entry, index * rowHeight, entry.player ? '同行榜玩家行' : '同行榜同行行', 0);
          });
          var player = view.entries[view.playerRank - 1];
          drawRow(root, layout, kind, player, 305, '名宿榜固定玩家行', 13);
          layout.button(root, '名宿榜改名', {
            x: 158,
            y: 334,
            w: 44,
            h: 18
          }, '改名', actions.rename, WOOD, undefined, 10);
          layout.label(root, (_view$next$text = (_view$next = view.next) == null ? void 0 : _view$next.text) != null ? _view$next$text : '你已是同行榜第一！', 84, 337, {
            size: 9,
            align: 'center',
            ink: C.gold,
            wrap: {
              width: 139,
              height: 32
            }
          });
          if (notice) layout.label(root, notice, 108, 370, {
            size: 9,
            align: 'center',
            ink: C.gold
          });
          return;
        }
        var surface = layer(root, '微信榜单画布');
        place(surface, 108, 214);
        // 与 Cocos SubContextView 的 640×960 共享画布同为 2:3。
        surface.addComponent(UITransform).setContentSize(168 * PX, 252 * PX);
        surface.addComponent(SubContextView).fps = 12;
        layout.button(root, '榜单上一页', {
          x: 24,
          y: 344,
          w: 77,
          h: 16
        }, '上一页', function () {
          return actions.page(-1);
        });
        layout.button(root, '榜单下一页', {
          x: 115,
          y: 344,
          w: 77,
          h: 16
        }, '下一页', function () {
          return actions.page(1);
        });
        if (source === 'friends') {
          layout.button(root, '发到群里比一比', {
            x: 42,
            y: 363,
            w: 132,
            h: 15
          }, '发到群里比一比', actions.share, RED, undefined, 10);
        }
      }
      function drawRow(root, layout, kind, entry, y, name, x) {
        var row = panel(root, name, {
          x: x,
          y: y,
          w: 190,
          h: 28
        }, entry.player ? PLAYER_ROW : WOOD).node;
        var ink = entry.player ? C.gold : C.cream;
        layout.localLabel(row, String(entry.rank), 13, 9, {
          align: 'center',
          size: 10,
          ink: ink
        });
        if (entry.player) {
          var label = layout.localLabel(row, '', 25, 9, {
            size: 10,
            ink: ink
          });
          layout.setUserText(label, entry.name, 73);
        } else layout.localLabel(row, entry.name, 25, 9, {
          size: 10,
          ink: ink
        });
        layout.localLabel(row, entry.title, 25, 20, {
          size: 8
        });
        var score = layout.localLabel(row, coins(entry.value) + UNITS[kind], 183, 9, {
          size: 10,
          align: 'right',
          ink: ink
        });
        layout.shrinkToFit(score, 82, 14);
        layout.localLabel(row, entry.sub, 183, 20, {
          size: 8,
          align: 'right'
        });
      }
    }
  };
});

System.register("chunks:///_virtual/bonds.ts", ['./rollupPluginModLoBabelHelpers.js', './bonds2.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, BOND_LEVELS;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      BOND_LEVELS = module.BOND_LEVELS;
    }],
    execute: function () {
      exports({
        closestBond: closestBond,
        recordBondProgress: recordBondProgress
      });
      function recordBondProgress(state, yokaiId, progress, at, events) {
        var _state$bonds, _state$bonds$yokaiId, _progress$visits, _progress$favServed;
        var bond = (_state$bonds$yokaiId = (_state$bonds = state.bonds)[yokaiId]) != null ? _state$bonds$yokaiId : _state$bonds[yokaiId] = {
          visits: 0,
          favServed: 0,
          level: 1
        };
        bond.visits = Math.min(Number.MAX_SAFE_INTEGER, bond.visits + ((_progress$visits = progress.visits) != null ? _progress$visits : 0));
        bond.favServed = Math.min(Number.MAX_SAFE_INTEGER, bond.favServed + ((_progress$favServed = progress.favServed) != null ? _progress$favServed : 0));
        if (!state.discovered.includes(yokaiId)) return;

        // 两项累计进度都达标才升档；一笔进度可以解锁多级故事。
        for (var next = BOND_LEVELS[bond.level]; next; next = BOND_LEVELS[bond.level]) {
          if (bond.visits < next.visits || bond.favServed < next.favServed) break;
          bond.level++;
          events.push({
            type: 'bondLevelUp',
            yokaiId: yokaiId,
            level: bond.level,
            at: at
          });
          if (bond.level === 4 && !state.keepsakes.includes(yokaiId)) {
            state.keepsakes.push(yokaiId);
            events.push({
              type: 'keepsakeUnlocked',
              yokaiId: yokaiId,
              at: at
            });
          }
        }
      }
      function closestBond(state) {
        var closest;
        var shortest = Infinity;
        for (var _iterator = _createForOfIteratorHelperLoose(state.discovered), _step; !(_step = _iterator()).done;) {
          var _bond$level, _bond$favServed, _bond$visits, _bond$favServed2;
          var id = _step.value;
          var bond = state.bonds[id];
          var next = BOND_LEVELS[(_bond$level = bond == null ? void 0 : bond.level) != null ? _bond$level : 1];
          if (!next || ((_bond$favServed = bond == null ? void 0 : bond.favServed) != null ? _bond$favServed : 0) >= next.favServed) continue;
          // 按当前一档的门槛归一化两项差距，礼物优先送给尚缺喜好进度的熟客。
          var distance = Math.max(0, next.visits - ((_bond$visits = bond == null ? void 0 : bond.visits) != null ? _bond$visits : 0)) / next.visits + (next.favServed - ((_bond$favServed2 = bond == null ? void 0 : bond.favServed) != null ? _bond$favServed2 : 0)) / next.favServed;
          if (distance < shortest) {
            shortest = distance;
            closest = id;
          }
        }
        return closest;
      }
    }
  };
});

System.register("chunks:///_virtual/bonds2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      // 累计门槛只用于检查下一档。已取得的等级按存档保留。
      var BOND_LEVELS = exports('BOND_LEVELS', [{
        visits: 0,
        favServed: 0,
        feeMul: 1
      }, {
        visits: 500,
        favServed: 12,
        feeMul: 1.03
      }, {
        visits: 1400,
        favServed: 40,
        feeMul: 1.07
      }, {
        visits: 5000,
        favServed: 145,
        feeMul: 1.16
      }, {
        visits: 10000,
        favServed: 740,
        feeMul: 1.30
      }]);

      // 每行按 Lv.2、Lv.3、Lv.4、Lv.5 排列。
      var BOND_STORIES = exports('BOND_STORIES', {
        kappa: ['它在河边挑了三根最直的黄瓜。两根献给河神，第三根说是请掌柜试刀。', '祭鼓还没响，它已经把头顶那一片黄瓜吃了。有人问起，它指指河面，说河神今天收得快。', '它抱来一只腌黄瓜坛，叮嘱掌柜从上往下夹。最脆的都在上头，它已经试过了。', '下雨时它从河里送来一篮黄瓜，自己坐在门槛上拧衣角。今晚没有祭鼓，它照样有一份热饭。'],
        chochin: ['桥头的担子都走远了，它还在数踩过石板的脚步。掌柜拿炸豆腐去接，它才肯把灯芯调暗一点。', '它给最后一位摊主照着过了桥，回来时灯纸冻得发白。夹开热豆腐，那点橘红又从灯缝里钻了出来。', '它把换下来的橘红灯笼挂在门口，拿自己的灯试了试亮度。两盏都亮着，走夜路的人远远就能认出门。', '今天它过桥时顺手吹灭了桥灯，到了客栈才发现摊主们都在等它开饭。大家凑了碟炸豆腐，最脆的那块还冒着热气。'],
        sake_tanuki: ['它替隔壁桌斟了酒，铃铛跟着酒水响了两声。轮到自己算账时，它把两张叶子夹在杯底，权当杯垫。', '有一片叶钱压得格外平，它舍不得收回去。掌柜把叶子贴在酒坛上，记下这坛是它替大家挑的。', '它解下葫芦口一只小铃，拿来给掌柜敬酒。以后它一响，柜台也能叮当应一声。', '它替掌柜守了半晚柜台，收来一小叠叶钱，竟比铜钱理得还齐。打烊时才说，树叶是客人留给它泡澡用的。'],
        karakasa: ['雨脚刚追到桥头，它就跳到婆婆的团子摊前张开伞。它自己的那串在伞沿淋了雨，进店又讨一串补上。', '婆婆问它晴天也来做什么，它把木屐往门槛上一磕。掌柜听懂响声，端出一串烤得微焦的团子。', '它摘下团子花伞扣给掌柜看，扣上画的是婆婆的第一串团子。那天伞上没扣子，就在门前替客栈撑了一夜。', '婆婆收摊后来住店，它把木屐留在房门外，免得吵着她。第二天早上，两人一块在檐下揉起了糯米团。'],
        nekomata: ['它替炉子扇了半宿的风，掌柜故意把两条香鱼摆得一样远。两条尾巴各拉一盘，竟然同时到嘴边。', '炉火太旺，它用一条尾巴压住火门，另一条给刚进屋的客人递来板凳。客人刚坐稳，自己的香鱼也翻面了。', '它把双尾蒲扇搁在炉边，扇柄上的两道爪印正对着拇指。掌柜握着扇了几下，它腾出两条尾巴端盘子。', '新来的厨子问烤鱼什么时候翻，它在炉边听了一阵滋滋声。还没说话，满屋子熟客已经一起伸手去拿盘子。'],
        rokurokubi: ['她在窗边报了三回花车的颜色，到最后一辆才想起荞麦面还在桌上。掌柜把汤重新烫热，她刚好赶上吃第一口。', '邻桌的小孩看不见花车，她把窗台上的纸灯挪低，慢慢讲给他听。讲到压轴的金鱼，她先低头喝了一口汤。', '她在高窗边试了好几把汤匙，挑了一把柄最长的留给掌柜。汤匙搁到窗台上，吹半刻风就能入口。', '她扶着窗框给迷路的花车指到了街口，转身发现熟客替她留了窗位。今晚先吃面，花车过来时大家会叫她。'],
        ittan_momen: ['它在晒衣绳上等饭团里的梅子放凉，等着等着把自己也晒暖了。孩子们摸过来，它往绳结后面悄悄挪了一寸。', '它跟着孩子在院里当了半天祭旗。晚饭时大家把饭团掰成几份，给它的那块里有整颗梅子。', '它把晒衣绳上剪下来的一角送给掌柜，当一面小旗。摸上去还有太阳的温度，阴天也能拿出来晾晾心情。', '起风那天，它把晒在院里的围裙一件件送回屋。最后抱着自己的饭团躺在绳架上，孩子们在下面替它挡风。'],
        kitsunebi: ['金鱼摊收了盆，它还追着小勺转了一圈。闻见炸豆腐香，才想起自己今晚也有位置。', '有个孩子夜里回来找丢掉的小勺，它一路替他照到桥边。回到炉旁，它把火压小，又替孩子烘脆一块炸豆腐。', '它把照过金鱼盆的灯芯送给掌柜。打烊吹灯时，那截灯芯还会亮一下，够照见门闩。', '新来的摊主忘带灯，它整晚坐在水盆边。客栈给它留了炸豆腐，放在能看见金鱼水纹的那一桌。'],
        makuragaeshi: ['它晒了整排枕头，回房才发现自己的还没翻。热关东煮在床边放着，它索性吃完再晒。', '有人把萝卜留在碗底，它拿筷子夹回自己的碗。隔天那位客人的枕头晒得格外暖，睡到敲早饭铃才醒。', '它把绣了白萝卜的枕套留在窗边，让掌柜认准哪一面朝外。以后掌柜午睡，它也有枕头可以翻了。', '连着下雨，它把枕头挪到煮关东煮的炉边烘。全店那晚的梦都带着汤香，它自己把最后一块萝卜留到了早晨。'],
        yamabiko: ['它把山脚的祭歌送回来两遍，第二遍故意漏了末尾一个字。客栈喊吃团子，那一个字才跟着它进门。', '新来的歌手忘了下一句，它从山腰远远地接上。歌手请它吃一串团子，它站到门外，把谢谢说得刚好听得见。', '它把回声木哨搁在门边，只吹半句祭歌给掌柜听。后半句从山那边回来时，正有一位熟客走上石阶。', '散场后客人们在门口起了个头，它让每个人都唱完自己那句。轮到它时团子已经烤好，它只唱了短短一声。'],
        tofu_kozo: ['他一路给轿子让道，豆腐端到店里还是方方正正。掌柜舀了一勺关东煮的汤，请他先坐稳了再浇。', '今日石板湿滑，他把豆腐递给路过的小孩帮忙托着，自己弯腰系草鞋。到了客栈，两人一块坐下喝了热汤。', '他把缺了角的粗瓷碟送给掌柜，又拿汤勺比了比。勺柄正好卡在缺口，端上桌也不咣当。', '祭轿走完，他领着几个抬轿人来喝关东煮。大家都学他最后浇汤，桌上有一阵只听得见汤勺响。'],
        azukiarai: ['他把淘好的红豆晾在溪边，算着散场晚的人有几位。掌柜加了一把米，说今早还能多捏几个饭团。', '有个摊主错过早饭，他在溪边多留了一小碗豆。午后还真有人回来，他从灶边端出热着的赤豆饭。', '他把淘豆筛留给掌柜，提醒晒前记得敲一敲筛边。掌柜照做，从筛眼里掉出一颗红豆，正够装点明早的饭团。', '这一回散场晚的是他，回来时溪水都凉了。柜台底下温着一个饭团，纸包上写着给今晚最后一个到家的人。'],
        zashiki_warashi: ['她藏在账桌下折风车，把第一次折歪的那只插进饭团纸包。客人收到后吹了一下，歪叶子转得比别的都快。', '她教来投宿的小孩折风车，两个人蹲到打烊才钻出账桌。掌柜端来的饭团一个包梅子，一个包红豆，谁也没猜中自己的。', '她把最后一枚风车立在算盘边，等掌柜算完才让他吹。细纸一转，账桌底下传来一阵憋不住的笑。', '她搬了把小凳坐到账桌旁，帮客人把风车插进包袱结。轮到自己那只，她留在桌上，明晚还要接着折。'],
        yuki_onna: ['她把冰碗送到摊前时，热面已经在窗里冒白气。捧碗捧了半夜，她先把手贴在面碗外暖一暖。', '暑气最重那晚，她把融慢一点的冰分给太鼓队。自己回到客栈，吃了一大碗刚出锅的荞麦面。', '她在檐下挂起不化冰风铃，嘱咐掌柜听见一声就好。多响一声，准是她回店时碰到了门帘。', '天凉后摊上不用冰碗了，她仍旧照老时辰回来。邻桌替她扶住那碗热面，她便腾出手解开披风。'],
        tengu: ['太鼓手们排练得满头汗，他一路摇扇把人送到坡下。轮到自己的温酒端上来，扇骨合得比收鼓还快。', '山风把酒气往窗外拉，他挪了个背风的位置。喝到一半抬头，才发现同来的鼓手也都把杯子护在手里。', '他从扇尾解下一簇太鼓队的羽穗，留给帮忙晾鼓布的掌柜。以后羽穗一动，店里就知道山上要起风了。', '散场后他没急着上山，替掌柜收完院里的板凳才坐下。同行的鼓手都留着最后一杯温酒，等他一起喝。'],
        umibozu: ['它站在廊角等海水滴完，听见灶上翻鱼的声音才抬脚。掌柜在那里添了块旧草垫，正好够它站。', '海风大，它把湿外衣卷好抱着，腾出廊柱给别人的伞靠。小二一喊鱼熟了，它才把衣服摊开晾。', '它在廊柱上安了个贝壳钩，湿外衣挂过一晚也没沾着草席。又挑了个小贝壳给掌柜，好挂擦桌的布。', '这回它带着渔人一起上岸，在廊下把每双湿鞋都排好。等它忙完，桌上那条烤香鱼还留着完整的一面鱼皮。'],
        okuri_inu: ['最后一位归客进了门，它才从小路绕回店里。留给它的香鱼还温着，走过厨房外墙就闻得到。', '客人夜里在岔路放下纸灯谢它，它把灯叼回店檐下。掌柜第二晚点起那盏灯，回来的脚步就快了些。', '它叼来一块刻了归途的木牌，请掌柜挂得低一点。晚归的孩子顺着箭头走，过了最后一棵树就能看见廊灯。', '今晚客人们结伴回去，让它头一回跟着最后一盏灯一起进店。它吃鱼吃到一半才察觉，外面已经有人替它掩好了门。'],
        kyubi: ['它拎着九份伴手礼到门口，先请邻桌挪开一把椅子。最小的纸包留给自己，打开来还是热豆腐角。', '油纸一下拆不开，它让八条尾巴先分礼，最后一条去拈纸角。旁人把豆腐分给它一块，纸包终于开了，里头原来还有一块。', '它把九结包袱布留下，每个结里都夹着一粒芝麻。掌柜解到第九个结，它伸爪替掌柜把芝麻撒在炸豆腐上。', '它这回空着尾巴来，打算专心吃完一份豆腐。走时尾巴又挂满了东西，全是熟客给它捎的祭典小食。'],
        ryujin: ['它把雨云拴在海湾外，进门先问今晚的月亮圆不圆。掌柜捧来温酒，它低头端详了好一阵才喝。', '一阵风把酒盏里的月影吹皱了，它便停杯等着。等月影平下来，邻桌也刚好说完海上的旧事。', '它把留着月影的酒盏递给掌柜。就算云还没散，倒上半盏温酒，杯底也会慢慢亮起来。', '祭灯都收起了，它才把雨云从海湾放回来。客人们挪到檐下听雨，它替大家斟酒，把最亮的那盏留给掌柜。'],
        nue: ['散场后它在屋脊上练了三声，从街这头听像有三只鸟。热关东煮端出来时，三声全停在了半空。', '有个孩子沿声音一直找到客栈，问台上的几位还来不来。它把碗里的萝卜分给孩子，又当着他的面唱了一遍。', '它把三音旧簧片留在窗沿，教掌柜打烊时吹得一声比一声轻。最轻的一声响完，檐口刚好传来它收起翅膀的声音。', '熟客们坐在廊下等安可，它把最后一声唱到天蒙蒙亮。下了屋脊，桌上还有一串关东煮，热气没走远。']
      });
    }
  };
});

System.register("chunks:///_virtual/Boot.ts", ['cc', './GameRoot.ts'], function () {
  var director, Director, GameRoot;
  return {
    setters: [function (module) {
      director = module.director;
      Director = module.Director;
    }, function (module) {
      GameRoot = module.GameRoot;
    }],
    execute: function () {
      // 场景启动后在 Canvas 上挂载游戏根组件，场景文件无需引用脚本。
      director.once(Director.EVENT_AFTER_SCENE_LAUNCH, function () {
        director.getScene().getChildByName('Canvas').addComponent(GameRoot);
      });
    }
  };
});

System.register("chunks:///_virtual/BootViews.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './goals.ts', './goals2.ts', './assets.ts', './config.ts', './layout.ts'], function (exports) {
  var _inheritsLoose, UITransform, Graphics, OPENING_LINES, entranceFrame, PX, HEIGHT, WIDTH, VERSION, place, sprite, resizeShield, panel, WOOD, C, Progress, color, RED, layer, shield, Layout;
  return {
    setters: [function (module) {
      _inheritsLoose = module.inheritsLoose;
    }, function (module) {
      UITransform = module.UITransform;
      Graphics = module.Graphics;
    }, null, function (module) {
      OPENING_LINES = module.OPENING_LINES;
    }, function (module) {
      entranceFrame = module.entranceFrame;
    }, function (module) {
      PX = module.PX;
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
      VERSION = module.VERSION;
    }, function (module) {
      place = module.place;
      sprite = module.sprite;
      resizeShield = module.resizeShield;
      panel = module.panel;
      WOOD = module.WOOD;
      C = module.C;
      Progress = module.Progress;
      color = module.color;
      RED = module.RED;
      layer = module.layer;
      shield = module.shield;
      Layout = module.Layout;
    }],
    execute: function () {
      var HEALTH_ADVICE = ['抵制不良游戏，拒绝盗版游戏。', '注意自我保护，谨防受骗上当。', '适度游戏益脑，沉迷游戏伤身。', '合理安排时间，享受健康生活。'];
      var Entrance = /*#__PURE__*/function () {
        function Entrance(parent, name, tint) {
          this.root = void 0;
          this.scenery = void 0;
          this.shade = void 0;
          this.tint = tint;
          this.root = layer(parent, name);
          this.scenery = layer(this.root, '大堂背景层');
          this.shade = shield(this.root);
        }
        var _proto = Entrance.prototype;
        _proto.background = function background(texture) {
          place(sprite(this.scenery, '大堂背景', entranceFrame(texture)), WIDTH / 2, HEIGHT / 2 - 7);
        };
        _proto.resize = function resize(bounds) {
          resizeShield(this.shade, bounds.visible, this.tint);
        };
        return Entrance;
      }();
      var LoadingView = exports('LoadingView', /*#__PURE__*/function (_Entrance) {
        _inheritsLoose(LoadingView, _Entrance);
        function LoadingView(parent) {
          var _this;
          _this = _Entrance.call(this, parent, '开门载入', '#140c1266') || this;
          _this.message = void 0;
          _this.bar = void 0;
          _this.count = void 0;
          var layout = new Layout(null);
          panel(_this.root, '加载底板', {
            x: 21,
            y: 151,
            w: 174,
            h: 82
          }, WOOD);
          _this.message = layout.label(_this.root, '正在开门……', 108, 169, {
            align: 'center',
            ink: C.gold
          });
          _this.bar = new Progress(_this.root, {
            x: 38,
            y: 188,
            w: 140,
            h: 10
          });
          _this.count = layout.label(_this.root, '0%', 108, 215, {
            align: 'center'
          });
          _this.bar.sync(0);
          return _this;
        }
        var _proto2 = LoadingView.prototype;
        _proto2.font = function font(_font) {
          this.message.font = _font;
          this.count.font = _font;
        };
        _proto2.progress = function progress(fraction) {
          this.bar.sync(fraction);
          this.count.string = Math.floor(fraction * 100) + '%';
        };
        _proto2.fail = function fail() {
          this.message.string = '客栈资源载入失败';
        };
        return LoadingView;
      }(Entrance));
      var TitleView = exports('TitleView', /*#__PURE__*/function (_Entrance2) {
        _inheritsLoose(TitleView, _Entrance2);
        function TitleView(parent, layout, texture, savedInn, start, settings) {
          var _this2;
          _this2 = _Entrance2.call(this, parent, '客栈标题页', '#140c1254') || this;
          _this2.footer = void 0;
          _this2.status = void 0;
          _this2.background(texture);
          var title = layout.label(_this2.root, '夜铃小妖宿', 108, 93, {
            size: 36,
            align: 'center',
            ink: C.gold
          });
          title.enableOutline = true;
          title.outlineColor = color(C.ink);
          title.outlineWidth = PX * 2;
          panel(_this2.root, '副标题底板', {
            x: 21,
            y: 124,
            w: 174,
            h: 20
          });
          layout.label(_this2.root, '夜里开门，客人全是妖怪', 108, 134, {
            align: 'center'
          });
          var startText = savedInn ? '继续营业' : '开始营业';
          layout.button(_this2.root, startText, {
            x: 40,
            y: 207,
            w: 136,
            h: 35
          }, startText, start, RED);
          if (savedInn) layout.userLabel(_this2.root, savedInn, 108, 250, 178, {
            size: 10,
            align: 'center'
          });
          layout.button(_this2.root, '设置', {
            x: 67,
            y: savedInn ? 259 : 247,
            w: 82,
            h: 27
          }, '设置', settings);
          _this2.status = layout.label(_this2.root, '', 108, 290, {
            size: 10,
            align: 'center',
            ink: C.gold
          });
          _this2.status.enableOutline = true;
          _this2.status.outlineColor = color(C.ink);
          _this2.status.outlineWidth = PX;
          _this2.footer = layer(_this2.root, '标题页底部');
          panel(_this2.footer, '健康游戏忠告底板', {
            x: 3,
            y: 305,
            w: 210,
            h: 76
          });
          layout.label(_this2.footer, '《健康游戏忠告》', 108, 315, {
            size: 10,
            align: 'center',
            ink: C.gold
          });
          HEALTH_ADVICE.forEach(function (line, i) {
            return layout.label(_this2.footer, line, 108, 328 + i * 11, {
              size: 9,
              align: 'center'
            });
          });
          layout.label(_this2.footer, 'v' + VERSION, 208, 374, {
            size: 8,
            align: 'right'
          });
          return _this2;
        }
        var _proto3 = TitleView.prototype;
        _proto3.resize = function resize(bounds) {
          _Entrance2.prototype.resize.call(this, bounds);
          this.footer.setPosition(0, -bounds.extra * PX, 0);
        };
        _proto3.message = function message(text) {
          this.status.string = text;
        };
        return TitleView;
      }(Entrance));
      var OpeningView = exports('OpeningView', /*#__PURE__*/function (_Entrance3) {
        _inheritsLoose(OpeningView, _Entrance3);
        function OpeningView(parent, layout, assets, enter) {
          var _this3;
          _this3 = _Entrance3.call(this, parent, '开场立志', '#140c1288') || this;
          _this3.tap = void 0;
          _this3.root.active = false;
          _this3.background(assets.lobbyTexture);
          _this3.tap = layout.button(_this3.root, '进入大堂', {
            x: 0,
            y: 0,
            w: WIDTH,
            h: HEIGHT
          }, '', enter).node;
          _this3.tap.getComponent(Graphics).clear();
          panel(_this3.root, '立志木牌', {
            x: 8,
            y: 117,
            w: 200,
            h: 157
          }, WOOD);
          var keeper = assets.sprites.get('keeper');
          var size = keeper.originalSize;
          var factor = Math.min(36 / size.width, 44 / size.height);
          place(sprite(_this3.root, '掌柜头像', keeper, factor >= 1 ? Math.floor(factor) : factor), 108, 151);
          OPENING_LINES.forEach(function (line, i) {
            return layout.label(_this3.root, line, 108, 188 + i * 16, {
              size: 11,
              align: 'center'
            });
          });
          layout.label(_this3.root, '点一下，进店点灯', 108, 251, {
            size: 10,
            ink: C.gold,
            align: 'center'
          });
          return _this3;
        }
        var _proto4 = OpeningView.prototype;
        _proto4.resize = function resize(bounds) {
          _Entrance3.prototype.resize.call(this, bounds);
          var _bounds$visible = bounds.visible,
            x = _bounds$visible.x,
            y = _bounds$visible.y,
            w = _bounds$visible.w,
            h = _bounds$visible.h;
          place(this.tap, x, y);
          this.tap.getComponent(UITransform).setContentSize(w * PX, h * PX);
        };
        return OpeningView;
      }(Entrance));
    }
  };
});

System.register("chunks:///_virtual/BottomBar.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './balance.ts', './state.ts', './ad-usage.ts', './goals.ts', './layout.ts'], function (exports) {
  var _createClass, _createForOfIteratorHelperLoose, Tween, tween, BELL, inn, adStatus, unlocked, clock, rect, color, C, place, panel, drawAt, Progress, slab, RED, WOOD;
  return {
    setters: [function (module) {
      _createClass = module.createClass;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      Tween = module.Tween;
      tween = module.tween;
    }, function (module) {
      BELL = module.BELL;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      adStatus = module.adStatus;
    }, function (module) {
      unlocked = module.unlocked;
    }, function (module) {
      clock = module.clock;
      rect = module.rect;
      color = module.color;
      C = module.C;
      place = module.place;
      panel = module.panel;
      drawAt = module.drawAt;
      Progress = module.Progress;
      slab = module.slab;
      RED = module.RED;
      WOOD = module.WOOD;
    }],
    execute: function () {
      var MAIN_BUTTONS = exports('MAIN_BUTTONS', {
        build: [26, 351],
        staff: [67, 351],
        kitchen: [108, 351],
        dex: [149, 351],
        boost: [190, 351]
      });
      var ACTIONS = [['build', '扩建', 'hammer'], ['staff', '伙计', 'staff'], ['kitchen', '料理', 'bowl'], ['dex', '图鉴', 'book'], ['boost', '加速', 'play']];
      var BottomBar = exports('BottomBar', /*#__PURE__*/function () {
        function BottomBar(parent, layout, onAction, boostFree, ring) {
          var _this = this;
          this.buttons = new Map();
          this.boostCount = void 0;
          this.boostStatus = void 0;
          this.progress = void 0;
          this.heat = void 0;
          this.ringCaption = void 0;
          this.timer = void 0;
          this.heatLabel = void 0;
          this.ring = void 0;
          this.bellGlyph = void 0;
          this.ringEnabled = void 0;
          this.dot = void 0;
          panel(parent, '底栏', {
            x: 0,
            y: 300,
            w: 216,
            h: 84
          });
          this.ring = layout.button(parent, '招客铃', {
            x: 7,
            y: 302,
            w: 202,
            h: 21
          }, '', ring);
          this.bellGlyph = drawAt(parent, '招客铃铛', 18, 312);
          this.ringCaption = layout.localLabel(this.ring.node, '', 22, 10, {
            size: 9
          });
          this.timer = layout.localLabel(this.ring.node, '', 57, 10, {
            size: 9
          });
          this.progress = new Progress(parent, {
            x: 112,
            y: 308,
            w: 29,
            h: 9
          });
          this.heatLabel = layout.localLabel(this.ring.node, '', 139, 10, {
            size: 8
          });
          this.heat = new Progress(parent, {
            x: 179,
            y: 308,
            w: 25,
            h: 9
          }, C.redHi);
          var _loop = function _loop() {
            var _step$value = _step.value,
              action = _step$value[0],
              text = _step$value[1],
              icon = _step$value[2];
            var _MAIN_BUTTONS$action = MAIN_BUTTONS[action],
              x = _MAIN_BUTTONS$action[0],
              y = _MAIN_BUTTONS$action[1];
            var free = action === 'boost' && boostFree;
            var button = layout.button(parent, text, {
              x: x - 19,
              y: y - 27,
              w: 38,
              h: 54
            }, free ? '免费加速' : text, function () {
              return onAction(action);
            }, action === 'boost' ? RED : WOOD, free ? 'bolt' : icon, free ? 8 : undefined);
            _this.buttons.set(action, button);
          };
          for (var _iterator = _createForOfIteratorHelperLoose(ACTIONS), _step; !(_step = _iterator()).done;) {
            _loop();
          }
          this.boostCount = layout.localLabel(this.target('boost'), '', 34, 7, {
            size: 8,
            align: 'right',
            ink: C.gold
          });
          this.boostStatus = layout.localLabel(this.target('boost'), '', 19, 48, {
            size: 8,
            align: 'center'
          });
          var dot = slab(this.target('dex'), '图鉴发现红点', {
            x: 138,
            y: 190,
            w: 8,
            h: 8
          }, C.ink);
          rect(dot, 1, 1, 6, 6, C.redHi);
          this.dot = dot.node;
        }
        var _proto = BottomBar.prototype;
        _proto.target = function target(action) {
          return this.buttons.get(action).node;
        };
        _proto.shakeBell = function shakeBell() {
          var node = this.bellGlyph.node;
          Tween.stopAllByTarget(node);
          node.angle = -22;
          tween(node).to(0.08, {
            angle: 18
          }).to(0.08, {
            angle: -10
          }).to(0.1, {
            angle: 0
          }).start();
        };
        _proto.sync = function sync(state, now, tuning, bell, unread, busy) {
          var shop = inn(state);
          var left = shop.nextArrival - shop.businessSec;
          this.progress.sync(1 - left / tuning.arrivalInterval);
          // 临近加速结束时，一次等待可能跨过两种营业速度。
          var boostedBusiness = Math.min(left, Math.max(0, state.boostUntil - now) * tuning.boostSpeed);
          var enabled = bell.remainingRings > 0;
          var timer = '来客 ' + clock(left - boostedBusiness + boostedBusiness / tuning.boostSpeed);
          if (this.timer.string !== timer) this.timer.string = timer;
          this.ring.setEnabled(enabled && !busy);
          var heat = '热气 ' + bell.heat;
          if (this.heatLabel.string !== heat) this.heatLabel.string = heat;
          this.heat.sync(bell.heat / BELL.maxHeat);
          if (this.ringEnabled !== enabled) {
            this.ringEnabled = enabled;
            var ink = enabled ? C.gold : C.dim;
            this.bellGlyph.clear();
            rect(this.bellGlyph, -1, -7, 2, 2, ink);
            rect(this.bellGlyph, -3, -5, 6, 2, ink);
            rect(this.bellGlyph, -4, -3, 8, 4, ink);
            rect(this.bellGlyph, -5, 1, 10, 2, ink);
            rect(this.bellGlyph, -1, 4, 2, 2, ink);
            this.ringCaption.string = enabled ? '摇铃' : '歇口气';
            this.ringCaption.color = color(enabled ? C.cream : C.dim);
          }
          this.target('staff').active = unlocked(state, 'staff');
          this.target('boost').active = unlocked(state, 'boost');
          var visible = Array.from(this.buttons.values()).filter(function (button) {
            return button.node.active;
          });
          visible.forEach(function (_ref, i) {
            var node = _ref.node;
            return place(node, 108 - 19 + (i - (visible.length - 1) / 2) * 41, 324);
          });
          this.dot.active = unread;
          var boost = adStatus(state, 'boost', now);
          this.boostCount.string = String(boost.remaining);
          var status = boost.remaining <= 0 ? '已用完' : boost.cooldownSec > 0 ? clock(boost.cooldownSec) : '';
          if (this.boostStatus.string !== status) {
            this.boostStatus.string = status;
            this.boostStatus.color = color(boost.available ? C.cream : C.dim);
          }
          this.buttons.get('boost').setEnabled(boost.available && !busy);
        };
        _createClass(BottomBar, [{
          key: "bellTarget",
          get: function get() {
            return this.ring.node;
          }
        }]);
        return BottomBar;
      }());
    }
  };
});

System.register("chunks:///_virtual/BuildPanel.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './balance.ts', './modifiers.ts', './state.ts', './goals.ts', './landmarks.ts', './config.ts', './layout.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, UITransform, LEVELS, formatMul, inn, unlocked, goalView, LANDMARKS, PX, C, panel, PANEL, coins, RED;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      UITransform = module.UITransform;
    }, function (module) {
      LEVELS = module.LEVELS;
    }, function (module) {
      formatMul = module.formatMul;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      unlocked = module.unlocked;
      goalView = module.goalView;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      C = module.C;
      panel = module.panel;
      PANEL = module.PANEL;
      coins = module.coins;
      RED = module.RED;
    }],
    execute: function () {
      exports({
        buildPanel: buildPanel,
        buildSheetHeight: buildSheetHeight,
        showLandmarks: showLandmarks
      });
      var ROOM_LIMIT = LEVELS[LEVELS.length - 1].rooms;
      function showLandmarks(state) {
        var _goalView$current;
        return unlocked(state, 'landmarks') || ((_goalView$current = goalView(state).current) == null ? void 0 : _goalView$current.id) === 'build_landmark';
      }
      function buildSheetHeight(state, offers) {
        var rooms = offers.filter(function (offer) {
          return offer.action.type === 'upgradeRoom';
        }).length;
        var general = offers.filter(function (_ref) {
          var action = _ref.action;
          return action.type === 'addRoom' || action.type === 'upgradeSign';
        }).length;
        return (showLandmarks(state) ? 109 : 44) + general * 42 + (rooms ? 20 + Math.ceil(rooms / 2) * 36 : 0);
      }
      function buildPanel(parent, layout, state, offers, confirmPurchase) {
        var shop = inn(state);
        var general = offers.filter(function (offer) {
          return offer.action.type === 'addRoom' || offer.action.type === 'upgradeSign';
        });
        var rooms = offers.filter(function (offer) {
          return offer.action.type === 'upgradeRoom';
        });
        var y = 39;
        var _loop = function _loop() {
          var _step$value = _step.value,
            action = _step$value.action,
            price = _step$value.price;
          var title = action.type === 'addRoom' ? '加盖客房' : '升级招牌';
          var subtitle = action.type === 'addRoom' ? '第 ' + (shop.rooms.length + 1) + ' 间' : 'Lv.' + shop.signLevel + ' → Lv.' + (shop.signLevel + 1);
          panel(parent, title, {
            x: 12,
            y: y,
            w: 192,
            h: 38
          }, PANEL);
          layout.label(parent, title, 20, y + 11, {
            ink: C.gold
          });
          layout.label(parent, subtitle, 20, y + 26);
          layout.button(parent, title + '价格', {
            x: 113,
            y: y + 5,
            w: 85,
            h: 27
          }, coins(price), function () {
            return confirmPurchase(action);
          }).setEnabled(state.coins >= price);
          y += 42;
        };
        for (var _iterator = _createForOfIteratorHelperLoose(general), _step; !(_step = _iterator()).done;) {
          _loop();
        }
        if (showLandmarks(state)) {
          layout.label(parent, '客栈地标', 14, y + 9, {
            ink: C.gold
          });
          var info = panel(parent, '客栈地标说明', {
            x: 12,
            y: y + 19,
            w: 192,
            h: 42
          }, PANEL);
          var bounds = info.node.getComponent(UITransform);
          bounds.setAnchorPoint(0, 1);
          bounds.setContentSize(192 * PX, 42 * PX);
          var landmark = LANDMARKS[shop.landmarks];
          var build = offers.find(function (_ref2) {
            var action = _ref2.action;
            return action.type === 'buildLandmark';
          });
          if (shop.rooms.length < ROOM_LIMIT) {
            layout.label(parent, '客房满 ' + ROOM_LIMIT + ' 间后开放', 108, y + 40, {
              align: 'center',
              ink: C.dim
            });
          } else if (landmark && build) {
            layout.label(parent, landmark.name, 20, y + 30, {
              size: 11,
              ink: C.gold
            });
            layout.label(parent, '全店房费 ×' + formatMul(landmark.feeMul), 20, y + 47, {
              size: 10
            });
            layout.button(parent, '建造地标', {
              x: 113,
              y: y + 22,
              w: 85,
              h: 33
            }, '建造\n' + coins(build.price), function () {
              return confirmPurchase(build.action);
            }, RED).setEnabled(state.coins >= build.price);
          } else {
            layout.label(parent, '已建成全部地标', 108, y + 40, {
              align: 'center',
              ink: C.gold
            });
          }
          y += 65;
        }
        if (rooms.length) {
          layout.label(parent, '升级客房', 14, y + 9, {
            ink: C.gold
          });
          y += 20;
        }
        rooms.forEach(function (_ref3, i) {
          var action = _ref3.action,
            price = _ref3.price;
          if (action.type !== 'upgradeRoom') return;
          var room = inn(state, action.inn).rooms[action.index];
          var name = '客房 ' + (action.index + 1);
          var box = {
            x: 12 + i % 2 * 98,
            y: y + Math.floor(i / 2) * 36,
            w: 94,
            h: 33
          };
          layout.button(parent, '升级' + name, box, name + ' Lv.' + room.level + '\n' + coins(price), function () {
            return confirmPurchase(action);
          }).setEnabled(state.coins >= price);
        });
      }
    }
  };
});

System.register("chunks:///_virtual/clock.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, RULES;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      RULES = module.RULES;
    }],
    execute: function () {
      exports({
        businessAfter: businessAfter,
        realTimeAt: realTimeAt,
        updateOrderDeadlines: updateOrderDeadlines
      });
      function businessAfter(elapsedSec, nowSec, boostUntil) {
        var boostedSec = Math.min(elapsedSec, Math.max(0, boostUntil - nowSec));
        return elapsedSec + boostedSec * (RULES.boostSpeed - 1);
      }
      function realTimeAt(businessAt, clock, nowSec, boostUntil) {
        var remaining = Math.max(0, businessAt - clock.businessSec);
        var boostedSec = Math.min(remaining / RULES.boostSpeed, Math.max(0, boostUntil - nowSec));
        return nowSec + boostedSec + (remaining - boostedSec * RULES.boostSpeed);
      }
      function updateOrderDeadlines(current, nowSec, boostUntil, pausedSec) {
        if (pausedSec === void 0) {
          pausedSec = 0;
        }
        for (var _iterator = _createForOfIteratorHelperLoose(current.orders), _step; !(_step = _iterator()).done;) {
          var _current$rooms$order$;
          var order = _step.value;
          var guest = (_current$rooms$order$ = current.rooms[order.roomIndex]) == null ? void 0 : _current$rooms$order$.guest;
          if (guest) order.expiresAt = realTimeAt(guest.due, current, nowSec, boostUntil);
          if (order.autoAt !== undefined) order.autoAt += pausedSec;
        }
      }
    }
  };
});

System.register("chunks:///_virtual/config.ts", [], function (exports) {
  return {
    execute: function () {
      // 定义设计画布、营业存档间隔和微信小游戏配置。
      var WIDTH = exports('WIDTH', 216);
      var HEIGHT = exports('HEIGHT', 384);
      var PX = exports('PX', 5);
      var TOP_BAR_HEIGHT = exports('TOP_BAR_HEIGHT', 26);
      var SAVE_INTERVAL = exports('SAVE_INTERVAL', 10);
      var MOCK_AD_MS = exports('MOCK_AD_MS', 1500);
      var VERSION = exports('VERSION', '0.5.6');
      // 公众平台能声明「微信朋友关系」后再改成 true。
      var WX_SOCIAL_BOARD = exports('WX_SOCIAL_BOARD', false);
      var WX_APP_ID = exports('WX_APP_ID', 'touristappid');
      var WX_REWARDED_AD_UNITS = exports('WX_REWARDED_AD_UNITS', {
        offline_double: '',
        boost: '',
        peddler: '',
        invitation: '',
        weather_charm: ''
      });
    }
  };
});

System.register("chunks:///_virtual/counter-text.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var COUNTER_TEXT = exports('COUNTER_TEXT', {
        kappa: {
          excellent: '这口脆得像踩进浅滩！',
          satisfied: '再给我一根筷子。',
          incident: '头顶那汪水都皱了！',
          note: '我给这桌打满分。桌腿下那圈水印，是我盖的章。'
        },
        chochin: {
          excellent: '我的灯纸都亮透了！',
          satisfied: '这口够照过半座桥。',
          incident: '借根针，我灯纸鼓了！',
          note: '打烊时把我挂门口吧。哪位客人回来找围巾，我替你照着。'
        },
        sake_tanuki: {
          excellent: '葫芦两只铃都响啦！',
          satisfied: '给葫芦也摆只杯吧。',
          incident: '糟了，铃铛响反了！',
          note: '桌上三片叶子是杯垫。第四片我数过了，它自己说是铜钱。'
        },
        karakasa: {
          excellent: '甜得木屐跳了两下！',
          satisfied: '伞沿给你留个好评。',
          incident: '谁把我伞骨撑反了！',
          note: '门口那把伞是我。明早要借可以，回来的路上帮我捎串团子。'
        },
        nekomata: {
          excellent: '一条尾巴卷不走这香！',
          satisfied: '尾巴同意再夹一口。',
          incident: '两条尾巴一起炸毛！',
          note: '两条尾巴各签了一次。掌柜别算成两桌，我只带了一份饭钱。'
        },
        rokurokubi: {
          excellent: '花车等我喝完这口！',
          satisfied: '我把碗再捧近些。',
          incident: '这口够我咳到二楼！',
          note: '推荐窗边那桌。汤太烫时，看一会儿窗外的花车，正好凉到入口。'
        },
        ittan_momen: {
          excellent: '香得我舒开四个角！',
          satisfied: '我再往桌边飘一点。',
          incident: '快把我夹回晒衣绳！',
          note: '吃完借了根晒衣绳歇脚，忘了说。明早掉下来的那个是我。'
        },
        kitsunebi: {
          excellent: '这口酥得我冒金星！',
          satisfied: '给我留个炉边角。',
          incident: '我差点烧到自己的影！',
          note: '熄灯后我从杯沿跳出去啦。灶上那点亮光，是留给你收碗用的。'
        },
        makuragaeshi: {
          excellent: '这口暖到枕头背面！',
          satisfied: '够做个半熟的梦了。',
          incident: '我枕头里的梦跑了！',
          note: '隔壁鼾声有点脆。我把他的枕头翻了一面，现在只听得见炖汤了。'
        },
        yamabiko: {
          excellent: '太香啦，山那边也说！',
          satisfied: '好吃，先小声说一遍。',
          incident: '把我那声哎哟还来！',
          note: '我在山脚喊了一声添饭，回声跟了半条街。账上请只记一碗。'
        },
        tofu_kozo: {
          excellent: '这勺汤配得上我豆腐！',
          satisfied: '我碟子借你盛下一份。',
          incident: '糟了，豆腐抖掉一角！',
          note: '我走了六条街才保住豆腐四个角。掌柜一勺汤下去，我舍不得再数。'
        },
        azukiarai: {
          excellent: '今晚的豆都淘值了！',
          satisfied: '我留一口给晚归的。',
          incident: '我得去溪边涮涮嘴！',
          note: '给客栈五星。要是星不够，我把筛子里剩的红豆也倒给你。'
        },
        zashiki_warashi: {
          excellent: '风车替我转了三圈！',
          satisfied: '我在桌底再坐一会。',
          incident: '谁把风车吹倒转了！',
          note: '掌柜，我在账本夹了只纸风车。算错账时吹一吹，我就当没看见。'
        },
        yuki_onna: {
          excellent: '热汤捂化我手心了。',
          satisfied: '让我再捧会儿碗。',
          incident: '我得借颗冰压一压！',
          note: '雪花落你窗上是我的座位牌。它化了就擦掉，我明天再画。'
        },
        tengu: {
          excellent: '扇子收好，给我续盏！',
          satisfied: '这盏我背着风喝。',
          incident: '这口把我扇骨吹开了！',
          note: '出门忘了拿扇，跑回来才发现我一直攥着。既然又来了，再添双筷子。'
        },
        umibozu: {
          excellent: '这口比退潮还痛快！',
          satisfied: '我把另一只袖子晾晾。',
          incident: '我衣角都吓得滴水！',
          note: '我进门前晾了两刻钟外衣。下回能在廊下先闻着鱼香等吗？'
        },
        okuri_inu: {
          excellent: '这口值得我多走一巷！',
          satisfied: '吃完我去送隔壁桌。',
          incident: '这口害我走错岔路！',
          note: '末桌都送回家了。门口那只空碗留给我，下趟回来还想舔两口。'
        },
        kyubi: {
          excellent: '九条尾巴都拍桌了！',
          satisfied: '先叫三条尾巴点头。',
          incident: '谁来数数我炸了几条！',
          note: '我带来九个纸包，带走十个。多的那包是我自己包的，明晚拆。'
        },
        ryujin: {
          excellent: '杯底的月亮没皱呢。',
          satisfied: '雨云可以再等一杯。',
          incident: '坏了，我打了个雷嗝！',
          note: '窗外三滴雨是我试了试嗓子。放心，今晚的整场雨停在海湾外。'
        },
        nue: {
          excellent: '三副嗓子一起叫好！',
          satisfied: '我先派一副嗓子谢你。',
          incident: '三声咳嗽都是我！',
          note: '屋顶那三声是我报幕。你只端一份就行，其余两位也都是我。'
        }
      });
    }
  };
});

System.register("chunks:///_virtual/CounterView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './balance.ts', './modifiers.ts', './goals.ts', './service.ts', './flavors.ts', './config.ts', './layout.ts', './Portrait.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _createClass, _extends, Button, UIOpacity, SERVICE, formatMul, serviceView, FLAVORS, WIDTH, HEIGHT, coins, rect, C, place, WOOD, panel, RED, layer, sprite, color, slab, drawAt, resizeShield, shield, portrait;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
      _extends = module.extends;
    }, function (module) {
      Button = module.Button;
      UIOpacity = module.UIOpacity;
    }, function (module) {
      SERVICE = module.SERVICE;
    }, function (module) {
      formatMul = module.formatMul;
    }, null, function (module) {
      serviceView = module.serviceView;
    }, function (module) {
      FLAVORS = module.FLAVORS;
    }, function (module) {
      WIDTH = module.WIDTH;
      HEIGHT = module.HEIGHT;
    }, function (module) {
      coins = module.coins;
      rect = module.rect;
      C = module.C;
      place = module.place;
      WOOD = module.WOOD;
      panel = module.panel;
      RED = module.RED;
      layer = module.layer;
      sprite = module.sprite;
      color = module.color;
      slab = module.slab;
      drawAt = module.drawAt;
      resizeShield = module.resizeShield;
      shield = module.shield;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports('gratitudeText', gratitudeText);
      var COLORS = {
        hot: '#eb765f',
        fresh: '#73cbb5',
        crisp: '#edbd54',
        sake: '#b995de',
        sweet: '#f8aacf',
        rich: '#f29e5f'
      };
      var MARKS = {
        hot: '热',
        fresh: '清',
        crisp: '脆',
        sake: '酒',
        sweet: '甜',
        rich: '香'
      };
      var SELECTED = ['#80543a', '#ffcf4a', '#513024'];
      var SERVING_INPUT_DELAY = 0.5;
      var RATING_TEXT = exports('RATING_TEXT', {
        excellent: '绝赞',
        satisfied: '满意',
        ordinary: '一般'
      });
      function gratitudeText(reward) {
        switch (reward.kind) {
          case 'coins':
            return '立即获得 ' + coins(reward.amount) + ' 铜钱';
          case 'bag':
            return reward.bags ? '礼袋 +' + reward.bags : '礼袋已满';
          case 'bond':
            return '熟客到访 +' + reward.visits;
          case 'double':
            return '本席餐费 ×' + formatMul(reward.multiplier);
        }
      }
      function tasteIcon(parent, layout, name, frame, flavor, mark, x, y, crossed, locked) {
        if (crossed === void 0) {
          crossed = false;
        }
        if (locked === void 0) {
          locked = false;
        }
        var icon = layer(parent, name);
        x += WIDTH / 2;
        y += HEIGHT / 2;
        if (frame) {
          place(sprite(icon, '像素图标', frame, 1, locked ? color('#8b7f83') : undefined), x + 8, y + 8);
        } else {
          var tile = slab(icon, '备用色块', {
            x: x,
            y: y,
            w: 16,
            h: 16
          }, locked ? '#59444b' : COLORS[flavor]);
          layout.localLabel(tile.node, mark, 8, 8, {
            size: 11,
            align: 'center',
            ink: locked ? C.dim : C.ink
          });
        }
        if (crossed) {
          var cross = drawAt(icon, '口味红叉', x, y);
          for (var i = 1; i < 15; i++) {
            rect(cross, i, i, 2, 1, '#551a24');
            rect(cross, i, 15 - i, 2, 1, '#551a24');
            rect(cross, i, i, 1, 1, '#fb684e');
            rect(cross, i, 15 - i, 1, 1, '#fb684e');
          }
        }
      }
      var CounterView = exports('CounterView', /*#__PURE__*/function () {
        function CounterView(root, layout, assets, actions) {
          var _this = this;
          this.contents = void 0;
          this.drawing = void 0;
          this.signature = '';
          this.currentSeat = 0;
          this.dishId = void 0;
          this.toppingId = void 0;
          /** 从提交开始锁定，核心接受后再等半秒。末客端完则锁到成绩单。 */
          this.servingLocked = false;
          this.servingUnlockAt = Infinity;
          this.activeStartedAt = void 0;
          this.lastServedCount = 0;
          this.lastMealCoins = 0;
          this.settlingNotified = false;
          this.feedbackAt = -Infinity;
          this.feedbackHint = false;
          this.excellent = false;
          this.feedback = void 0;
          this.feedbackOpacity = void 0;
          this.rating = void 0;
          this.fee = void 0;
          this.speech = void 0;
          this.speechText = void 0;
          this.tail = void 0;
          this.speechX = 108;
          this.speechTail = 108;
          this.shakes = false;
          this.thanks = void 0;
          this.hearts = void 0;
          this.targets = new Map();
          this.root = root;
          this.layout = layout;
          this.assets = assets;
          this.actions = actions;
          root.active = false;
          for (var _i = 0, _arr = [{
              x: 0,
              y: 71,
              w: 216,
              h: 125
            }, {
              x: 0,
              y: 278,
              w: 216,
              h: 106
            }]; _i < _arr.length; _i++) {
            var box = _arr[_i];
            resizeShield(shield(root), box, C.backdrop);
            panel(root, '吧台木板', _extends({}, box, {
              x: 3,
              w: 210
            }), WOOD);
          }
          this.contents = layer(root, '席面');
          this.feedback = layer(root, '上菜反馈');
          this.feedbackOpacity = this.feedback.addComponent(UIOpacity);
          this.speech = layer(this.feedback, '上菜台词气泡');
          panel(this.speech, '台词木牌', {
            x: 108,
            y: 192,
            w: 154,
            h: 23
          }, WOOD);
          this.tail = drawAt(this.speech, '台词指向', 108, 192);
          this.speechText = layout.localLabel(this.speech, '', 77, 11, {
            size: 10,
            align: 'center'
          });
          panel(this.feedback, '上菜反馈木牌', {
            x: 24,
            y: 224,
            w: 168,
            h: 30
          }, WOOD);
          this.rating = layout.label(this.feedback, '', 108, 234, {
            size: 16,
            align: 'center',
            ink: C.gold
          });
          this.fee = layout.label(this.feedback, '', 108, 247, {
            size: 8,
            align: 'center'
          });
          var banner = panel(this.feedback, '报恩横幅', {
            x: 14,
            y: 257,
            w: 188,
            h: 18
          }, RED);
          this.thanks = layout.localLabel(banner.node, '', 94, 9, {
            size: 10,
            align: 'center'
          });
          this.hearts = Array.from({
            length: 6
          }, function (_, i) {
            var g = drawAt(_this.feedback, '爱心 ' + (i + 1), 108, 245);
            var ink = i % 2 ? '#ff9da4' : '#f76b80';
            rect(g, -2, 0, 2, 1, ink);
            rect(g, 1, 0, 2, 1, ink);
            rect(g, -2, 1, 5, 2, ink);
            rect(g, -1, 3, 3, 1, ink);
            rect(g, 0, 4, 1, 1, ink);
            return g;
          });
        }
        var _proto = CounterView.prototype;
        _proto.target = function target(name) {
          return this.targets.get(name);
        };
        _proto.debugState = function debugState() {
          var _this$dishId, _this$toppingId;
          return {
            currentSeat: this.currentSeat,
            dishId: (_this$dishId = this.dishId) != null ? _this$dishId : null,
            toppingId: (_this$toppingId = this.toppingId) != null ? _this$toppingId : null,
            servingLocked: this.servingLocked
          };
        };
        _proto.reset = function reset() {
          this.signature = '';
          this.currentSeat = 0;
          this.dishId = undefined;
          this.toppingId = undefined;
          this.servingLocked = false;
          this.servingUnlockAt = Infinity;
          this.activeStartedAt = undefined;
          this.lastServedCount = 0;
          this.lastMealCoins = 0;
          this.settlingNotified = false;
          this.feedbackAt = -Infinity;
          this.feedbackHint = false;
        }

        /** 在调用核心前立即锁住输入，双击不能提交第二盘。 */;
        _proto.beginServe = function beginServe() {
          if (this.servingLocked || !this.dishId || !this.toppingId) return false;
          this.servingLocked = true;
          this.servingUnlockAt = Infinity;
          this.signature = '';
          return true;
        }

        /** 核心已接受这一盘时清空菜单，并明确选中补位后的座位。 */;
        _proto.served = function served(state, seat) {
          this.dishId = undefined;
          this.toppingId = undefined;
          var active = serviceView(state).active;
          if (active) {
            this.currentSeat = active.seats[seat] ? seat : active.seats.findIndex(Boolean);
          } else this.currentSeat = -1;
          this.signature = '';
        }

        /** 核心拒绝时释放提交锁，保留选择，让玩家能修正后再试。 */;
        _proto.rejectServe = function rejectServe() {
          this.servingLocked = false;
          this.servingUnlockAt = Infinity;
          this.signature = '';
        };
        _proto.showServing = function showServing(serving, time) {
          var _serving$line;
          this.feedbackAt = time;
          this.feedbackHint = false;
          this.servingUnlockAt = time + SERVING_INPUT_DELAY;
          this.excellent = serving.rating === 'excellent';
          this.rating.string = RATING_TEXT[serving.rating] + (this.excellent ? ' · 连击 ×' + formatMul(serving.combo) : '');
          this.fee.string = '餐费 +' + coins(serving.mealCoins);
          this.speechText.string = (_serving$line = serving.line) != null ? _serving$line : '';
          this.shakes = serving.incident;
          this.speechTail = 40 + serving.seat * 68;
          this.speechX = Math.max(82, Math.min(134, this.speechTail));
          var tailX = this.speechTail - this.speechX + 77;
          this.tail.clear();
          rect(this.tail, tailX - 3, -2, 7, 4, C.wood);
          rect(this.tail, tailX - 1, -4, 3, 2, C.gold);
          this.thanks.string = '';
        };
        _proto.showGratitude = function showGratitude(reward) {
          this.thanks.string = '报恩 · ' + gratitudeText(reward);
        };
        _proto.showHint = function showHint(text, time) {
          this.feedbackAt = time;
          this.feedbackHint = true;
          this.excellent = false;
          this.rating.string = text;
          this.fee.string = '';
          this.speechText.string = '';
          this.thanks.string = '';
        };
        _proto.sync = function sync(state, open, time) {
          this.root.active = open;
          if (!open) return;
          if (this.servingLocked && state.service.active && time >= this.servingUnlockAt) {
            this.servingLocked = false;
            this.signature = '';
          }
          var active = state.service.active;
          if (active) {
            this.activeStartedAt = active.startedAt;
            this.lastServedCount = active.served.length;
            this.lastMealCoins = active.served.reduce(function (total, serving) {
              return total + serving.mealCoins;
            }, 0);
          }
          var signature = JSON.stringify([active == null ? void 0 : active.startedAt, active == null ? void 0 : active.served.length, state.dishes, state.innLevel, this.currentSeat, this.dishId, this.toppingId, this.servingLocked]);
          if (this.signature !== signature) {
            this.signature = signature;
            var view = serviceView(state);
            var counter = view.active;
            if (counter) this.draw(view, state);else this.drawClosing(state);
            // 最后一道菜的演出期间保留席面，避免再触发端菜。
            if (!counter) {
              for (var _iterator = _createForOfIteratorHelperLoose((_this$drawing$getComp = (_this$drawing = this.drawing) == null ? void 0 : _this$drawing.getComponentsInChildren(Button)) != null ? _this$drawing$getComp : []), _step; !(_step = _iterator()).done;) {
                var _this$drawing$getComp, _this$drawing;
                var button = _step.value;
                button.interactable = false;
              }
            }
          }
          var age = time - this.feedbackAt;
          var duration = this.feedbackHint ? 1.8 : this.thanks.string ? 2.6 : 2.15;
          this.feedback.active = age < duration;
          if (!this.feedback.active) return;
          this.feedbackOpacity.opacity = 255 * Math.min(1, (duration - age) / 0.3);
          this.thanks.node.parent.active = !!this.thanks.string;
          this.speech.active = !!this.speechText.string && age < 2;
          if (this.speech.active) {
            var wiggle = this.shakes && age < 0.45 ? Math.round(3 * (1 - age / 0.45) * Math.sin(age * 52)) : 0;
            place(this.speech, this.speechX - 77 + wiggle, 198);
          }
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.hearts.entries()), _step2; !(_step2 = _iterator2()).done;) {
            var _step2$value = _step2.value,
              i = _step2$value[0],
              heart = _step2$value[1];
            var phase = age * 1.5 - i * 0.05;
            heart.node.active = this.excellent && phase >= 0 && phase < 1;
            if (heart.node.active) {
              var offset = (i % 3 + 1) * (i < 3 ? -1 : 1);
              place(heart.node, this.speechTail + offset * (5 + 5 * phase), 220 - Math.round(phase * (14 + 3 * (i % 3))));
            }
          }
        };
        _proto.draw = function draw(view, state) {
          var _state$service$active,
            _state$service$active2,
            _this2 = this,
            _view$dishes$find$nam,
            _view$dishes$find,
            _view$toppings$find$n,
            _view$toppings$find;
          var root = this.replaceDrawing();
          var counter = view.active;
          if (!counter) return;
          if (counter.seats.some(Boolean)) this.settlingNotified = false;
          if (!counter.seats[this.currentSeat]) this.currentSeat = counter.seats.findIndex(Boolean);
          this.layout.label(root, '深夜开席', 10, 83, {
            size: 14,
            ink: C.gold
          });
          this.layout.button(root, '返回大堂', {
            x: 152,
            y: 74,
            w: 56,
            h: 18
          }, '返回大堂', this.actions.close, WOOD, undefined, 9);
          this.layout.label(root, '已上 ' + counter.servedCount + '/' + SERVICE.guests + '   候席 ' + counter.queueRemaining, 10, 97, {
            size: 9
          });
          var earned = (_state$service$active = (_state$service$active2 = state.service.active) == null ? void 0 : _state$service$active2.served.reduce(function (total, item) {
            return total + item.mealCoins;
          }, 0)) != null ? _state$service$active : 0;
          this.layout.label(root, '餐费 ' + coins(earned), 207, 97, {
            size: 9,
            align: 'right',
            ink: C.gold
          });
          counter.seats.forEach(function (guest, index) {
            return _this2.drawSeat(root, guest, index);
          });
          var selectedGuest = counter.seats[this.currentSeat];
          var settling = !counter.seats.some(Boolean);
          var tasteHint = settling ? '这一席收尾中…' : (selectedGuest == null ? void 0 : selectedGuest.fallback) === 'satisfied' ? '这位最多满意' : (selectedGuest == null ? void 0 : selectedGuest.fallback) === 'ordinary' ? '这位先尝鲜' : '红叉是不要的口味';
          this.layout.label(root, tasteHint, 120, 97, {
            size: 8,
            ink: C.gold,
            align: 'center'
          });
          var rare = selectedGuest != null && selectedGuest.rare ? selectedGuest : counter.seats.find(function (guest) {
            return guest == null ? void 0 : guest.rare;
          });
          if (rare != null && rare.clue) {
            panel(root, '口味暗号气泡', {
              x: 7,
              y: 159,
              w: 202,
              h: 15
            });
            this.layout.label(root, rare.name + ' · ' + rare.clue, 12, 166, {
              size: 9
            });
          } else {
            this.layout.label(root, '照着心愿配主菜和加料，避开红叉口味。', 12, 166, {
              size: 9
            });
          }
          var selected = '座位 ' + (this.currentSeat + 1) + ' · ' + ((_view$dishes$find$nam = (_view$dishes$find = view.dishes.find(function (item) {
            return item.id === _this2.dishId;
          })) == null ? void 0 : _view$dishes$find.name) != null ? _view$dishes$find$nam : '选主菜') + ' + ' + ((_view$toppings$find$n = (_view$toppings$find = view.toppings.find(function (item) {
            return item.id === _this2.toppingId;
          })) == null ? void 0 : _view$toppings$find.name) != null ? _view$toppings$find$n : '选加料');
          this.layout.label(root, selected, 10, 183, {
            size: 9
          });
          var serve = this.layout.button(root, '端上', {
            x: 157,
            y: 174,
            w: 51,
            h: 18
          }, '端上', function () {
            return _this2.serve(_this2.currentSeat);
          }, RED, undefined, 10);
          serve.setEnabled(!this.servingLocked && !!selectedGuest && this.dishSelected && this.toppingSelected);
          this.targets.set(serve.node.name, serve.node);
          this.drawMenu(root, view);
          if (this.servingLocked || settling) this.disableServingInputs(root);
          if (settling) this.requestSettling();
        };
        _proto.drawClosing = function drawClosing(state) {
          var _state$service$lastRe, _report$servings$leng, _report$totalMealCoin;
          var root = this.replaceDrawing();
          var report = ((_state$service$lastRe = state.service.lastReport) == null ? void 0 : _state$service$lastRe.startedAt) === this.activeStartedAt ? state.service.lastReport : undefined;
          var served = (_report$servings$leng = report == null ? void 0 : report.servings.length) != null ? _report$servings$leng : this.lastServedCount;
          var earned = (_report$totalMealCoin = report == null ? void 0 : report.totalMealCoins) != null ? _report$totalMealCoin : this.lastMealCoins;
          this.layout.label(root, '深夜开席', 10, 83, {
            size: 14,
            ink: C.gold
          });
          this.layout.button(root, '返回大堂', {
            x: 152,
            y: 74,
            w: 56,
            h: 18
          }, '返回大堂', this.actions.close, WOOD, undefined, 9).setEnabled(false);
          this.layout.label(root, '已上 ' + served + '/' + SERVICE.guests + '   候席 0', 10, 97, {
            size: 9
          });
          this.layout.label(root, '餐费 ' + coins(earned), 207, 97, {
            size: 9,
            align: 'right',
            ink: C.gold
          });
          this.layout.label(root, '这一席收尾中…', 108, 159, {
            size: 12,
            ink: C.gold,
            align: 'center'
          });
          if (!report) this.requestSettling();
        };
        _proto.replaceDrawing = function replaceDrawing() {
          if (this.drawing) {
            this.drawing.active = false;
            this.drawing.destroy();
          }
          this.targets.clear();
          var root = layer(this.contents, '本席客人与菜单');
          this.drawing = root;
          return root;
        };
        _proto.requestSettling = function requestSettling() {
          if (this.settlingNotified) return;
          this.settlingNotified = true;
          this.actions.settling(this.activeStartedAt);
        };
        _proto.drawSeat = function drawSeat(root, guest, index) {
          var _this3 = this;
          var x = 7 + index * 68;
          var name = '吧台座位 ' + (index + 1);
          var button = this.layout.button(root, name, {
            x: x,
            y: 103,
            w: 66,
            h: 54
          }, '', function () {
            if (_this3.servingLocked) return;
            _this3.currentSeat = index;
            _this3.actions.select();
          }, this.currentSeat === index ? SELECTED : WOOD);
          this.targets.set(name, button.node);
          button.setEnabled(!!guest);
          if (!guest) {
            this.layout.label(root, '空座', x + 33, 130, {
              size: 10,
              ink: C.dim,
              align: 'center'
            });
            return;
          }
          guest.wishes.forEach(function (wish, i) {
            return _this3.flavor(button.node, '想要口味', wish, 5 + i * 18, 2);
          });
          this.flavor(button.node, '不要口味', guest.unwanted, 44, 2, true);
          var figure = portrait(root, this.layout, this.assets, guest.yokaiId, {
            fit: {
              width: 28,
              height: 24
            },
            factor: 0.8
          });
          place(figure, x + 33, 143);
          this.layout.label(root, guest.name + (guest.rare ? ' · 稀客' : ''), x + 33, 151, {
            size: 8,
            ink: guest.rare ? C.gold : C.cream,
            align: 'center'
          });
        };
        _proto.flavor = function flavor(parent, role, _flavor, x, y, crossed, locked) {
          if (crossed === void 0) {
            crossed = false;
          }
          if (locked === void 0) {
            locked = false;
          }
          tasteIcon(parent, this.layout, role + ' ' + FLAVORS[_flavor], this.assets.flavorIcons.get(_flavor), _flavor, MARKS[_flavor], x, y, crossed, locked);
        };
        _proto.drawMenu = function drawMenu(root, view) {
          var _this4 = this;
          this.layout.label(root, '主\n菜', 8, 292, {
            size: 9,
            ink: C.gold,
            wrap: {
              width: 12,
              height: 20
            }
          });
          this.layout.label(root, '加\n料', 8, 344, {
            size: 9,
            ink: C.gold,
            wrap: {
              width: 12,
              height: 20
            }
          });
          view.dishes.filter(function (item) {
            return item.unlocked;
          }).forEach(function (dish, i) {
            var x = 21 + i % 4 * 47;
            var y = 280 + Math.floor(i / 4) * 25;
            var name = '主菜 ' + dish.id;
            var button = _this4.layout.button(root, name, {
              x: x,
              y: y,
              w: 46,
              h: 24
            }, '', function () {
              if (_this4.servingLocked) return;
              _this4.dishId = dish.id;
              _this4.actions.select();
            }, dish.id === _this4.dishId ? SELECTED : WOOD);
            _this4.targets.set(name, button.node);
            _this4.layout.localLabel(button.node, dish.name, 23, 4, {
              size: 8,
              align: 'center'
            });
            dish.flavors.forEach(function (flavor, tag) {
              return _this4.flavor(button.node, '菜式口味', flavor, 6 + tag * 18, 8);
            });
          });
          view.toppings.forEach(function (topping, i) {
            var x = 21 + i % 3 * 63;
            var y = 331 + Math.floor(i / 3) * 25;
            var name = '加料 ' + topping.id;
            var button = _this4.layout.button(root, name, {
              x: x,
              y: y,
              w: 61,
              h: 24
            }, '', function () {
              if (_this4.servingLocked) return;
              _this4.toppingId = topping.id;
              _this4.actions.select();
            }, topping.id === _this4.toppingId ? SELECTED : WOOD);
            _this4.targets.set(name, button.node);
            button.setEnabled(topping.unlocked);
            _this4.layout.localLabel(button.node, topping.name, 30, 4, {
              size: 8,
              align: 'center',
              ink: topping.unlocked ? C.cream : C.dim
            });
            var iconX = topping.unlocked ? 13 : 3;
            tasteIcon(button.node, _this4.layout, '加料图标 ' + topping.id, _this4.assets.toppingIcons.get(topping.id), topping.flavor, topping.name[0], iconX, 8, false, !topping.unlocked);
            _this4.flavor(button.node, '加料口味', topping.flavor, iconX + 18, 8, false, !topping.unlocked);
            if (!topping.unlocked) {
              _this4.layout.localLabel(button.node, 'Lv.' + topping.level + ' 解锁', 40, 9, {
                size: 6,
                ink: C.dim,
                wrap: {
                  width: 20,
                  height: 14
                }
              });
            }
          });
        };
        _proto.serve = function serve(seat) {
          if (!this.beginServe() || !this.dishId || !this.toppingId) return;
          this.actions.serve({
            seat: seat,
            dishId: this.dishId,
            toppingId: this.toppingId
          });
        };
        _proto.disableServingInputs = function disableServingInputs(root) {
          for (var _iterator3 = _createForOfIteratorHelperLoose(root.getComponentsInChildren(Button)), _step3; !(_step3 = _iterator3()).done;) {
            var button = _step3.value;
            if (button.node.name !== '返回大堂') button.interactable = false;
          }
        };
        _createClass(CounterView, [{
          key: "dishSelected",
          get: function get() {
            return this.dishId !== undefined;
          }
        }, {
          key: "toppingSelected",
          get: function get() {
            return this.toppingId !== undefined;
          }
        }]);
        return CounterView;
      }());
    }
  };
});

System.register("chunks:///_virtual/daily.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './daily2.ts', './weather2.ts', './economy.ts', './rng.ts', './state.ts', './weather.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, LEVELS, RULES, DAILY_TASKS, DAILY, WEATHER, eligible, random, inn, weatherFor, currentWeather;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      LEVELS = module.LEVELS;
      RULES = module.RULES;
    }, function (module) {
      DAILY_TASKS = module.DAILY_TASKS;
      DAILY = module.DAILY;
    }, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      eligible = module.eligible;
    }, function (module) {
      random = module.random;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      weatherFor = module.weatherFor;
      currentWeather = module.currentWeather;
    }],
    execute: function () {
      exports({
        recordDailyEvents: recordDailyEvents,
        setDay: setDay
      });
      function setDay(state, dayIndex) {
        if (!Number.isSafeInteger(dayIndex) || state.daily.day === dayIndex && state.daily.tasks.length > 0) return;
        state.daily.day = dayIndex;
        state.daily.claimed = false;
        for (var _i = 0, _Object$values = Object.values(state.ads); _i < _Object$values.length; _i++) {
          var entry = _Object$values[_i];
          entry.day = dayIndex;
          entry.count = 0;
        }
        var favored = WEATHER[weatherFor(state.daily.day)].favored;
        var canHostFavorite = eligible(state).some(function (guest) {
          return favored.includes(guest.id);
        });
        var current = inn(state);
        var canUpgrade = current.rooms.length < LEVELS[state.innLevel - 1].rooms || current.rooms.some(function (room) {
          return room.level < RULES.roomMaxLevel;
        }) || current.signLevel < RULES.signMax;
        var pool = Object.keys(DAILY_TASKS).filter(function (type) {
          return type !== (canHostFavorite ? 'host_guest' : 'host_weather_favorite') && type !== (canUpgrade ? 'collect_payment' : 'upgrade_facility');
        });
        state.daily.tasks = Array.from({
          length: DAILY.taskCount
        }, function () {
          var _pool$splice = pool.splice(Math.floor(random(state) * pool.length), 1),
            type = _pool$splice[0];
          return {
            type: type,
            target: DAILY_TASKS[type].target,
            progress: 0
          };
        });
      }
      function recordDailyEvents(state, events, from) {
        if (from === void 0) {
          from = 0;
        }
        var _state$daily = state.daily,
          tasks = _state$daily.tasks,
          claimed = _state$daily.claimed;
        if (tasks.length === 0 || claimed || tasks.every(function (task) {
          return task.progress === task.target;
        })) return;
        var end = events.length;
        for (var i = from; i < end; i++) {
          var event = events[i];
          for (var _iterator = _createForOfIteratorHelperLoose(tasks), _step; !(_step = _iterator()).done;) {
            var task = _step.value;
            if (task.progress === task.target) continue;
            switch (task.type) {
              case 'open_bag':
                if (event.type === 'bagOpened') task.progress++;
                break;
              case 'upgrade_facility':
                if (event.type === 'facilityUpgraded' || event.type === 'landmarkBuilt') task.progress++;
                break;
              case 'host_guest':
                if (event.type === 'guestHosted') task.progress++;
                break;
              case 'host_weather_favorite':
                if (event.type === 'guestHosted' && WEATHER[currentWeather(state, event.at)].favored.includes(event.yokaiId)) task.progress++;
                break;
              case 'serve_order':
                if (event.type === 'orderServed') task.progress++;
                break;
              case 'collect_payment':
                if (event.type === 'guestPaid') task.progress++;
                break;
            }
          }
          if (tasks.every(function (task) {
            return task.progress === task.target;
          })) {
            events.splice(i + 1, 0, {
              type: 'dailyCompleted',
              day: state.daily.day,
              at: event.at
            });
            return;
          }
        }
      }
    }
  };
});

System.register("chunks:///_virtual/daily2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      var DAILY_TASKS = exports('DAILY_TASKS', {
        open_bag: {
          label: '拆开礼袋',
          target: 1
        },
        upgrade_facility: {
          label: '升级设施',
          target: 1
        },
        host_weather_favorite: {
          label: '接待天象偏爱的客人',
          target: 1
        },
        host_guest: {
          label: '接待住店客人',
          target: 2
        },
        serve_order: {
          label: '完成上菜',
          target: 2
        },
        collect_payment: {
          label: '收取住客房费',
          target: 2
        }
      });
      var DAILY = exports('DAILY', {
        taskCount: 3,
        reward: {
          incomeSec: 180,
          bags: 1
        },
        stampsForBonus: 7,
        bonus: {
          incomeSec: 900,
          bags: 2
        }
      });
    }
  };
});

System.register("chunks:///_virtual/DexPanel.ts", ['cc', './yokai.ts', './economy.ts', './state.ts', './goals.ts', './bonds2.ts', './keepsakes.ts', './dishes.ts', './art.ts', './config.ts', './layout.ts', './Keepsake.ts', './Portrait.ts'], function (exports) {
  var UITransform, Label, YOKAI, eligible, inn, dexHint, BOND_STORIES, BOND_LEVELS, KEEPSAKES, DISHES, YOKAI_BY_ID, RARITY, PX, panel, WOOD, RED, LOCKED, C, place, slab, adCaption, coins, Progress, scrollArea, keepsakeIcon, keepsakeEffect, portrait;
  return {
    setters: [function (module) {
      UITransform = module.UITransform;
      Label = module.Label;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      eligible = module.eligible;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      dexHint = module.dexHint;
    }, function (module) {
      BOND_STORIES = module.BOND_STORIES;
      BOND_LEVELS = module.BOND_LEVELS;
    }, function (module) {
      KEEPSAKES = module.KEEPSAKES;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
      RARITY = module.RARITY;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      panel = module.panel;
      WOOD = module.WOOD;
      RED = module.RED;
      LOCKED = module.LOCKED;
      C = module.C;
      place = module.place;
      slab = module.slab;
      adCaption = module.adCaption;
      coins = module.coins;
      Progress = module.Progress;
      scrollArea = module.scrollArea;
    }, function (module) {
      keepsakeIcon = module.keepsakeIcon;
      keepsakeEffect = module.keepsakeEffect;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports({
        dexPanel: dexPanel,
        invitationCandidates: invitationCandidates
      });

      // 绘制二十格妖怪图鉴，以及选中妖怪的插画、喜好和故事。
      function invitationCandidates(state) {
        var _inn = inn(state),
          lobby = _inn.lobby,
          rooms = _inn.rooms;
        return eligible(state).filter(function (_ref) {
          var id = _ref.id,
            rarity = _ref.rarity;
          return rarity !== 'common' && !state.discovered.includes(id) && !lobby.includes(id) && !rooms.some(function (_ref2) {
            var guest = _ref2.guest;
            return (guest == null ? void 0 : guest.yokaiId) === id;
          });
        }).map(function (_ref3) {
          var id = _ref3.id;
          return id;
        });
      }
      function dexPanel(parent, layout, assets, state, selection, note, select, invite) {
        var detail = panel(parent, '图鉴详情', {
          x: 8,
          y: 32,
          w: 200,
          h: 157
        }, WOOD);
        var bounds = detail.node.getComponent(UITransform);
        bounds.setAnchorPoint(0, 1);
        bounds.setContentSize(200 * PX, 157 * PX);
        if (selection && !state.discovered.includes(selection)) {
          drawUncollected(parent, layout, assets, selection, dexHint(state, selection), note, state.invitation, invite.status, invite.candidates.includes(selection), invite.busy, invite.free, function () {
            return invite.send(selection);
          });
        } else if (selection) drawDetail(parent, layout, assets, state, selection, note);else layout.label(parent, '妖怪结账后点亮图鉴', 108, 110, {
          align: 'center'
        });
        YOKAI.forEach(function (guest, i) {
          var _state$bonds$guest$id, _state$bonds$guest$id2;
          var box = {
            x: 7 + i % 4 * 51,
            y: 194 + Math.floor(i / 4) * 37,
            w: 49,
            h: 35
          };
          if (!state.discovered.includes(guest.id)) {
            if (invite.candidates.includes(guest.id) || state.invitation === guest.id) {
              var entry = layout.button(parent, guest.name, box, '', function () {
                return select(guest.id);
              }, guest.id === selection ? RED : LOCKED).node;
              layout.localLabel(entry, guest.name, box.w / 2, 13, {
                size: 9,
                align: 'center',
                ink: C.gold
              });
              layout.localLabel(entry, state.invitation === guest.id ? '已寄出' : '可邀请', box.w / 2, 25, {
                size: 9,
                align: 'center'
              });
            } else {
              layout.button(parent, '未收录 ' + guest.id, box, '？', function () {
                return select(guest.id);
              }, guest.id === selection ? RED : LOCKED);
            }
            return;
          }
          layout.button(parent, guest.name, box, '', function () {
            return select(guest.id);
          }, guest.id === selection ? RED : WOOD);
          var image = portrait(parent, layout, assets, guest.id, {
            factor: 0.8,
            fit: {
              width: 41,
              height: 29
            }
          });
          place(image, box.x + box.w / 2, box.y + 31);
          slab(parent, '熟客等级角标', {
            x: box.x + 35,
            y: box.y + 2,
            w: 12,
            h: 11
          }, C.ink);
          layout.label(parent, String((_state$bonds$guest$id = (_state$bonds$guest$id2 = state.bonds[guest.id]) == null ? void 0 : _state$bonds$guest$id2.level) != null ? _state$bonds$guest$id : 1), box.x + 41, box.y + 7, {
            size: 9,
            align: 'center',
            ink: C.gold
          });
        });
      }
      function drawUncollected(parent, layout, assets, id, condition, note, pending, status, eligible, busy, free, send) {
        var guest = YOKAI_BY_ID.get(id);
        var rarity = RARITY[guest.rarity];
        slab(parent, '插画底板', {
          x: 13,
          y: 39,
          w: 67,
          h: 77
        }, '#40282c');
        place(portrait(parent, layout, assets, id, {
          large: true,
          centered: true,
          fit: {
            width: 65,
            height: 75
          }
        }), 46.5, 77.5);
        layout.label(parent, guest.name, 86, 49, {
          ink: C.gold
        });
        layout.label(parent, rarity.name + ' · 尚未收录', 86, 68, {
          size: 10,
          ink: rarity.light
        });
        layout.label(parent, condition, 86, 77, {
          size: 9,
          wrap: {
            width: 113,
            height: 32
          }
        });
        if (note) {
          layout.label(parent, '留言', 16, 121, {
            size: 9,
            ink: C.gold
          });
          layout.label(parent, note, 16, 127, {
            size: 9,
            wrap: {
              width: 184,
              height: 20
            }
          });
        }
        if (eligible || pending === id) {
          var hint = pending === id ? '请柬已寄出' : pending ? '已有一封待用请柬' : adCaption(status);
          layout.label(parent, hint, 19, 165, {
            size: 9
          });
          layout.button(parent, '请柬 ' + id, {
            x: 113,
            y: 154,
            w: 86,
            h: 25
          }, free ? '免费寄出请柬' : '寄出请柬', send, RED, undefined, 9).setEnabled(eligible && !busy && pending === null && status.available);
        }
      }
      function drawDetail(parent, layout, assets, state, id, note) {
        var _state$bonds$id;
        var guest = YOKAI_BY_ID.get(id);
        var favorite = DISHES.find(function (dish) {
          return dish.id === guest.favorite;
        });
        var rarity = RARITY[guest.rarity];
        var _ref4 = (_state$bonds$id = state.bonds[id]) != null ? _state$bonds$id : {
            level: 1,
            visits: 0,
            favServed: 0
          },
          level = _ref4.level,
          visits = _ref4.visits,
          favServed = _ref4.favServed;
        var next = BOND_LEVELS[level];
        slab(parent, '插画底板', {
          x: 13,
          y: 39,
          w: 67,
          h: 77
        }, '#40282c');
        var image = portrait(parent, layout, assets, id, {
          large: true,
          centered: true,
          fit: {
            width: 65,
            height: 75
          }
        });
        place(image, 46.5, 77.5);
        layout.label(parent, guest.name, 86, 47, {
          ink: C.gold
        });
        layout.label(parent, rarity.name, 201, 47, {
          size: 10,
          align: 'right',
          ink: rarity.light
        });
        layout.label(parent, '最爱：' + favorite.name, 86, 61, {
          size: 10
        });
        if (state.dishes[favorite.id] === undefined) {
          layout.label(parent, '未解锁', 201, 61, {
            size: 9,
            align: 'right',
            ink: '#ddab94'
          });
        }
        layout.label(parent, '熟客 Lv.' + level, 86, 75, {
          size: 11,
          ink: C.gold
        });
        layout.label(parent, next ? '下一档 Lv.' + (level + 1) : '已满级', 201, 75, {
          size: 9,
          align: 'right',
          ink: C.cream
        });
        var progressRows = [{
          label: '到访',
          value: visits,
          target: next == null ? void 0 : next.visits
        }, {
          label: '上最爱料理',
          value: favServed,
          target: next == null ? void 0 : next.favServed
        }];
        progressRows.forEach(function (_ref5, i) {
          var label = _ref5.label,
            value = _ref5.value,
            target = _ref5.target;
          var y = 87 + i * 17;
          layout.label(parent, label, 86, y, {
            size: 9
          });
          var reached = target !== undefined && value >= target;
          var shown = target === undefined ? coins(value) : coins(Math.min(value, target)) + ' / ' + coins(target) + (reached ? ' 已达标' : '');
          layout.label(parent, shown, 201, y, {
            size: 9,
            align: 'right',
            ink: reached ? C.green : C.cream
          });
          new Progress(parent, {
            x: 86,
            y: y + 5,
            w: 115,
            h: 4
          }).sync(target === undefined || reached ? 1 : value / target);
        });
        slab(parent, '故事底板', {
          x: 13,
          y: 119,
          w: 190,
          h: 65
        }, C.woodLo);
        scrollArea(parent, '熟客故事滚动区', {
          x: 17,
          y: 122,
          w: 182,
          h: 59
        }, function (body) {
          return drawStories(body, layout, assets, state, id, level, note);
        });
      }
      function drawStories(body, layout, assets, state, id, level, note) {
        var known = state.keepsakes.includes(id);
        var y = 2;
        var heading = function heading(text, ink) {
          if (ink === void 0) {
            ink = C.gold;
          }
          layout.label(body, text, 2, y + 5, {
            size: 10,
            ink: ink
          });
          y += 14;
        };
        var paragraph = function paragraph(text, ink) {
          if (ink === void 0) {
            ink = C.cream;
          }
          var label = layout.label(body, text, 2, y, {
            size: 10,
            ink: ink,
            wrap: {
              width: 178,
              height: 12
            }
          });
          label.overflow = Label.Overflow.RESIZE_HEIGHT;
          label.lineHeight = 12 * PX;
          label.updateRenderData(true);
          y += Math.ceil(label.node.getComponent(UITransform).height / PX) + 6;
        };
        layout.label(body, '上下滑动', 180, 7, {
          size: 8,
          align: 'right',
          ink: C.dim
        });
        heading('留言');
        paragraph(note != null ? note : '还没收到留言', note ? C.cream : C.dim);
        heading('熟客故事');
        BOND_STORIES[id].forEach(function (story, i) {
          var required = i + 2;
          if (required > level) {
            heading('熟客 Lv.' + required + ' 解锁', C.dim);
            return;
          }
          heading('Lv.' + required);
          paragraph(story);
        });
        if (known) {
          var item = KEEPSAKES[id];
          keepsakeIcon(body, layout, assets, id, 2, y + 2);
          layout.label(body, item.name, 24, y + 9, {
            size: 11,
            ink: C.gold
          });
          y += 21;
          paragraph(item.description);
          paragraph('展示加成：' + keepsakeEffect(id), C.green);
        }
        heading('小传');
        paragraph(YOKAI_BY_ID.get(id).lore);
        return y;
      }
    }
  };
});

System.register("chunks:///_virtual/Dialogs.ts", ['cc', './balance.ts', './modifiers.ts', './state.ts', './goals.ts', './staff2.ts', './landmarks.ts', './art.ts', './layout.ts', './Portrait.ts'], function (exports) {
  var tween, isValid, roomMultiplier, arrivalInterval, formatMul, inn, STAFF, LANDMARKS, YOKAI_BY_ID, panel, WOOD, C, coins, RED, slab, scrollArea, place, adCaption, portrait;
  return {
    setters: [function (module) {
      tween = module.tween;
      isValid = module.isValid;
    }, function (module) {
      roomMultiplier = module.roomMultiplier;
      arrivalInterval = module.arrivalInterval;
    }, function (module) {
      formatMul = module.formatMul;
    }, function (module) {
      inn = module.inn;
    }, null, function (module) {
      STAFF = module.STAFF;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      panel = module.panel;
      WOOD = module.WOOD;
      C = module.C;
      coins = module.coins;
      RED = module.RED;
      slab = module.slab;
      scrollArea = module.scrollArea;
      place = module.place;
      adCaption = module.adCaption;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports({
        adDialog: adDialog,
        levelDialog: levelDialog,
        offlineDialog: offlineDialog,
        purchaseDetails: purchaseDetails,
        purchaseDialog: purchaseDialog,
        settingsDialog: settingsDialog,
        unavailablePurchaseDialog: unavailablePurchaseDialog
      });

      // 绘制购买确认、离线收益领取和激励视频遮罩。
      var numberText = function numberText(value) {
        return String(Number(value.toFixed(2)));
      };
      var multiplier = function multiplier(value) {
        return '×' + formatMul(value);
      };
      var percent = function percent(value) {
        return numberText(value * 100) + '%';
      };
      var seconds = function seconds(value) {
        return numberText(value) + ' 秒';
      };
      var levelUp = function levelUp(level) {
        return 'Lv.' + level + ' → Lv.' + (level + 1);
      };
      function staffEffects(id, level) {
        function change(label, values, format, initial) {
          return label + ' ' + (level ? format(values[level - 1]) : initial) + ' → ' + format(values[level]);
        }
        switch (id) {
          case 'waiter':
            return [change('代上菜', STAFF.waiter.chance, percent, '0%'), change('代上菜延迟', STAFF.waiter.delay, seconds, '无')];
          case 'accountant':
            return [change('自动识破', STAFF.accountant.chance, percent, '0%'), change('识破延迟', STAFF.accountant.delay, seconds, '无'), change('利息', STAFF.accountant.interest, percent, '0%')];
          case 'greeter':
            return [change('来客速度', STAFF.greeter.arrival, multiplier, '×1'), change('稀客权重', STAFF.greeter.rare, multiplier, '×1')];
          case 'chef':
            return [change('离线收益', STAFF.chef.offline, multiplier, '×1'), change('房费', STAFF.chef.fee, multiplier, '×1')];
        }
      }
      function purchaseDetails(state, action) {
        var shop = inn(state);
        switch (action.type) {
          case 'upgradeRoom':
            {
              var _inn$rooms$action$ind;
              var level = (_inn$rooms$action$ind = inn(state, action.inn).rooms[action.index]) == null ? void 0 : _inn$rooms$action$ind.level;
              if (level === undefined) return;
              return {
                title: '升级客房',
                object: '客房 ' + (action.index + 1),
                transition: levelUp(level),
                effects: ['房费 ' + multiplier(roomMultiplier(level)) + ' → ' + multiplier(roomMultiplier(level + 1))]
              };
            }
          case 'addRoom':
            {
              var count = shop.rooms.length;
              return {
                title: '加盖客房',
                object: '客房 ' + (count + 1),
                transition: '未建 → Lv.1',
                effects: ['客房数量 ' + count + ' → ' + (count + 1) + ' 间']
              };
            }
          case 'upgradeSign':
            {
              var _level = shop.signLevel;
              return {
                title: '升级招牌',
                object: '招牌',
                transition: levelUp(_level),
                effects: ['基础来客间隔 ' + seconds(arrivalInterval(_level)) + ' → ' + seconds(arrivalInterval(_level + 1))]
              };
            }
          case 'buildLandmark':
            {
              var landmark = LANDMARKS[shop.landmarks];
              if (!landmark) return;
              var effect = multiplier(landmark.feeMul);
              return {
                title: '建造地标',
                object: landmark.name,
                transition: '未建 → 建成',
                effects: ['全店房费 ' + effect, '在线上菜小费 ' + effect]
              };
            }
          case 'hireStaff':
          case 'upgradeStaff':
            {
              var _state$staff$action$s;
              var _level2 = (_state$staff$action$s = state.staff[action.staffId]) != null ? _state$staff$action$s : 0;
              return {
                title: action.type === 'hireStaff' ? '雇佣伙计' : '升级伙计',
                object: STAFF[action.staffId].name,
                transition: _level2 ? levelUp(_level2) : '未雇佣 → Lv.1',
                effects: staffEffects(action.staffId, _level2)
              };
            }
        }
      }
      function purchaseDialog(parent, layout, details, price, affordable, close, confirm, confirmName) {
        if (confirmName === void 0) {
          confirmName = '确认购买';
        }
        panel(parent, details.title + '确认框', {
          x: 12,
          y: 105,
          w: 192,
          h: 164
        }, WOOD);
        layout.label(parent, details.title, 108, 122, {
          ink: C.gold,
          align: 'center'
        });
        layout.label(parent, details.object, 108, 141, {
          align: 'center'
        });
        layout.label(parent, details.transition, 108, 157, {
          align: 'center',
          size: 10
        });
        details.effects.forEach(function (effect, i) {
          return layout.label(parent, effect, 108, 175 + i * 13, {
            align: 'center',
            size: 10,
            ink: C.green
          });
        });
        layout.label(parent, '费用 ' + coins(price) + ' 铜钱', 108, 220, {
          align: 'center',
          ink: C.gold
        });
        layout.button(parent, '取消', {
          x: 24,
          y: 234,
          w: 67,
          h: 28
        }, '取消', close);
        var button = layout.button(parent, confirmName, {
          x: 116,
          y: 234,
          w: 76,
          h: 28
        }, '确认', confirm, RED);
        button.setEnabled(false);
        // 部分扩建按钮和确认键的屏幕坐标重合，留时间挡住打开弹窗时的连点。
        if (affordable) {
          tween(button.node).delay(0.4).call(function () {
            if (isValid(button.node, true)) button.setEnabled(true);
          }).start();
        }
      }
      function unavailablePurchaseDialog(parent, layout, close, room) {
        panel(parent, '购买提示框', {
          x: 12,
          y: 125,
          w: 192,
          h: 128
        }, WOOD);
        layout.label(parent, room ? '客房 ' + (room.index + 1) + '   Lv.' + room.level : '原报价已失效', 108, 168, {
          ink: C.gold,
          align: 'center'
        });
        if (room) layout.label(parent, '客房已升到最高等级', 108, 193, {
          ink: C.dim,
          align: 'center'
        });
        layout.button(parent, '返回客栈', {
          x: 72,
          y: 211,
          w: 72,
          h: 29
        }, '返回', close);
      }
      function offlineDialog(parent, layout, assets, quote, busy, claim, adUnavailable, ad, free) {
        var report = quote.report;
        var levels = new Map(report.bondLevelUps.map(function (_ref) {
          var yokaiId = _ref.yokaiId,
            level = _ref.level;
          return [yokaiId, level];
        }));
        var upgrades = Array.from(levels);
        var rareHeight = report.rareVisitors.length ? 49 : 26;
        var contentHeight = rareHeight + 16 + Math.max(1, Math.ceil(upgrades.length / 2)) * 14;
        var detailHeight = Math.max(49, Math.min(91, contentHeight));
        var adY = 168 + detailHeight;
        var buttonsY = adY + (adUnavailable ? 34 : 22);
        panel(parent, '离线收益框', {
          x: 12,
          y: 61,
          w: 192,
          h: buttonsY + 38 - 61
        }, WOOD);
        layout.label(parent, '昨夜客栈速报', 108, 79, {
          ink: C.gold,
          align: 'center'
        });
        var minutes = Math.floor(report.elapsedSec / 60);
        var elapsed = minutes === 0 ? Math.floor(report.elapsedSec) + ' 秒' : Math.floor(minutes / 60) + ' 小时 ' + minutes % 60 + ' 分';
        layout.label(parent, '离开了 ' + elapsed, 108, 98, {
          size: 10,
          align: 'center'
        });
        layout.label(parent, '+' + coins(quote.amount) + ' 铜钱', 108, 120, {
          size: 17,
          ink: C.gold,
          align: 'center'
        });
        layout.label(parent, '接待 ' + coins(report.visitors) + ' 位客人', 25, 144, {
          size: 10
        });
        layout.label(parent, '攒下 ' + report.bagsEarned + ' 个礼袋', 191, 144, {
          size: 10,
          align: 'right'
        });
        slab(parent, '速报详情底板', {
          x: 19,
          y: 154,
          w: 178,
          h: detailHeight + 4
        }, C.woodLo);
        var details = scrollArea(parent, '速报详情', {
          x: 23,
          y: 156,
          w: 170,
          h: detailHeight
        }, contentHeight);
        layout.label(details, report.rareVisitors.length ? '昨夜稀客' : '昨夜稀客：无', 2, 7, {
          size: 10,
          ink: C.gold
        });
        report.rareVisitors.forEach(function (id, i) {
          var width = 170 / report.rareVisitors.length;
          var x = (i + 0.5) * width;
          place(portrait(details, layout, assets, id, {
            fit: {
              width: Math.min(width - 2, 22),
              height: 21
            }
          }), x, 36);
          layout.label(details, YOKAI_BY_ID.get(id).name, x, 41, {
            align: 'center',
            size: Math.min(8, width / 4)
          });
        });
        layout.label(details, upgrades.length ? '熟客升级' : '熟客升级：无', 2, rareHeight + 6, {
          size: 10,
          ink: C.gold
        });
        upgrades.forEach(function (_ref2, i) {
          var id = _ref2[0],
            level = _ref2[1];
          layout.label(details, YOKAI_BY_ID.get(id).name + ' Lv.' + level, 2 + i % 2 * 85, rareHeight + 20 + Math.floor(i / 2) * 14, {
            size: 9
          });
        });
        layout.label(parent, '铜钱翻倍，另送 1 个礼袋', 108, adY, {
          ink: C.cream,
          size: 10,
          align: 'center'
        });
        layout.label(parent, adCaption(ad), 108, adY + 11, {
          size: 9,
          align: 'center',
          ink: C.gold
        });
        if (adUnavailable) layout.label(parent, '广告暂不可用，可以普通领取', 108, adY + 22, {
          size: 9,
          align: 'center'
        });
        layout.button(parent, '领取离线收益', {
          x: 25,
          y: buttonsY,
          w: 65,
          h: 28
        }, '领取', function () {
          return claim(false);
        }).setEnabled(!busy);
        layout.button(parent, '广告领取双倍', {
          x: 94,
          y: buttonsY,
          w: 97,
          h: 28
        }, free ? '免费领双倍' : '看广告领双倍', function () {
          return claim(true);
        }, RED).setEnabled(!busy && ad.available);
      }
      function settingsDialog(parent, layout, settings, feedbackUnavailable, weatherEffects, name, actions) {
        panel(parent, '设置框', {
          x: 18,
          y: 66,
          w: 180,
          h: name ? 238 : 177
        }, WOOD);
        layout.label(parent, '设置', 108, 82, {
          ink: C.gold,
          align: 'center'
        });
        layout.button(parent, '关闭面板', {
          x: 168,
          y: 71,
          w: 22,
          h: 22
        }, '×', actions.close);
        var y = name ? 170 : 109;
        if (name) {
          layout.userLabel(parent, name, 108, 107, 150, {
            align: 'center',
            ink: C.gold
          });
          layout.button(parent, '客栈改名', {
            x: 30,
            y: 123,
            w: 75,
            h: 28
          }, '客栈改名', actions.rename);
          layout.button(parent, '存档', {
            x: 111,
            y: 123,
            w: 75,
            h: 28
          }, '存档', actions.slots);
        }
        layout.button(parent, '音乐开关', {
          x: 30,
          y: y,
          w: 75,
          h: 26
        }, '音乐 ' + (settings.music ? '开' : '关'), function () {
          return actions.toggle('music');
        });
        layout.button(parent, '音效开关', {
          x: 111,
          y: y,
          w: 75,
          h: 26
        }, '音效 ' + (settings.effects ? '开' : '关'), function () {
          return actions.toggle('effects');
        });
        layout.button(parent, '天气特效', {
          x: 30,
          y: y + 33,
          w: 156,
          h: 26
        }, '天气特效 ' + (weatherEffects ? '开' : '关'), actions.toggleWeather);
        layout.button(parent, '隐私政策', {
          x: 30,
          y: y + 66,
          w: 75,
          h: 26
        }, '隐私政策', actions.policy);
        layout.button(parent, '反馈', {
          x: 111,
          y: y + 66,
          w: 75,
          h: 26
        }, '反馈', actions.feedback);
        if (feedbackUnavailable) layout.label(parent, '反馈入口暂不可用', 108, y + 112, {
          size: 10,
          align: 'center',
          ink: C.gold
        });
      }
      function adDialog(parent, layout) {
        panel(parent, '广告播放提示', {
          x: 24,
          y: 164,
          w: 168,
          h: 56
        }, WOOD);
        layout.label(parent, '广告播放中…', 108, 192, {
          align: 'center',
          ink: C.gold
        });
      }
      function levelDialog(parent, layout, progress, close, openBonuses) {
        var level = progress.level,
          totalIncome = progress.totalIncome,
          next = progress.next;
        var buttonY = next ? 247 : 201;
        panel(parent, '等级预告底板', {
          x: 12,
          y: 104,
          w: 192,
          h: buttonY + 35 - 104
        }, WOOD);
        layout.label(parent, '客栈 Lv.' + level, 108, 119, {
          ink: C.gold,
          align: 'center'
        });
        layout.button(parent, '关闭面板', {
          x: 175,
          y: 109,
          w: 22,
          h: 20
        }, '×', close);
        layout.label(parent, '累计收入 ' + coins(totalIncome), 23, 138, {
          size: 10
        });
        if (next) {
          var nextLevel = 'Lv.' + next.level;
          var dishes = next.dishes.map(function (dish) {
            return dish.name;
          }).join('、');
          var guests = next.yokai.map(function (guest) {
            return guest.name;
          }).join('、');
          layout.label(parent, '升 ' + nextLevel + ' 需累计 ' + coins(next.income) + ' 铜钱', 23, 154, {
            size: 10
          });
          layout.label(parent, nextLevel + ' 客房上限 ' + next.roomLimit + ' 间', 23, 173, {
            size: 10,
            ink: C.gold
          });
          layout.label(parent, nextLevel + (dishes ? ' 解锁：' + dishes : ' 暂无新料理'), 23, 189, {
            size: 9,
            wrap: {
              width: 170,
              height: 18
            }
          });
          layout.label(parent, nextLevel + (guests ? ' 来投宿：' + guests : ' 暂无新客'), 23, 211, {
            size: 9,
            wrap: {
              width: 170,
              height: 28
            }
          });
        } else {
          layout.label(parent, '客栈已升到最高等级', 108, 182, {
            ink: C.gold,
            align: 'center'
          });
        }
        layout.button(parent, '加成一览', {
          x: 58,
          y: buttonY,
          w: 100,
          h: 24
        }, '加成一览', openBonuses);
      }
    }
  };
});

System.register("chunks:///_virtual/dishes.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      // 解锁料理需要同时达到客栈等级并支付铜钱。饭团是开店时就会做的拿手菜。
      var DISHES = exports('DISHES', [{
        id: 'onigiri',
        name: '饭团',
        level: 1,
        price: 0
      }, {
        id: 'soba',
        name: '荞麦面',
        level: 1,
        price: 120
      }, {
        id: 'oden',
        name: '关东煮',
        level: 2,
        price: 500
      }, {
        id: 'warm_sake',
        name: '温酒',
        level: 3,
        price: 1100
      }, {
        id: 'cucumber_roll',
        name: '黄瓜卷',
        level: 1,
        price: 180
      }, {
        id: 'fried_tofu',
        name: '炸豆腐',
        level: 4,
        price: 1800
      }, {
        id: 'grilled_ayu',
        name: '烤香鱼',
        level: 5,
        price: 3000
      }, {
        id: 'dango',
        name: '三色团子',
        level: 3,
        price: 1400
      }]);
    }
  };
});

System.register("chunks:///_virtual/economy.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './yokai.ts', './modifiers.ts', './state.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, LEVELS, YOKAI, modifiers, inn;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      LEVELS = module.LEVELS;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      inn = module.inn;
    }],
    execute: function () {
      exports({
        credit: credit,
        eligible: eligible,
        estimateOffline: estimateOffline,
        menuFee: menuFee,
        offlineIncome: offlineIncome,
        species: species,
        steadyRate: steadyRate,
        steadyRoomRate: steadyRoomRate
      });
      function species(id) {
        return YOKAI.find(function (guest) {
          return guest.id === id;
        });
      }
      function eligible(state) {
        return YOKAI.filter(function (guest) {
          return guest.minLevel <= state.innLevel && (!guest.needsFavorite || state.dishes[guest.favorite] !== undefined);
        });
      }
      function menuFee(state, guest, tuning) {
        return guest.fee * (state.dishes[guest.favorite] !== undefined ? tuning.tipMul : 1) * tuning.guestFeeMul(guest);
      }

      // 每笔实际到账的铜钱同时计入余额和历史收入；跨越多级时逐级通知界面。
      function credit(state, amount, at, events) {
        state.coins += amount;
        state.totalIncome += amount;
        while (state.innLevel < LEVELS.length && state.totalIncome >= LEVELS[state.innLevel].income) {
          state.innLevel++;
          events.push({
            type: 'innLevelUp',
            level: state.innLevel,
            at: at
          });
        }
      }
      function steadyRate(state, tuning) {
        if (tuning === void 0) {
          tuning = modifiers(state, state.activeInn, state.nowSec, {
            mode: 'steady'
          });
        }
        return steadyEconomy(state, tuning).rate;
      }
      function steadyRoomRate(state, at) {
        if (at === void 0) {
          at = state.nowSec;
        }
        var tuning = modifiers(state, state.activeInn, at, {
          mode: 'steady',
          ignoreWeatherOverride: true
        });
        return steadyEconomy(state, tuning).roomRate;
      }
      function steadyEconomy(state, tuning) {
        var weights = 0,
          stays = 0,
          fees = 0,
          blessedStays = 0,
          tips = 0;
        var menu = Object.keys(state.dishes);
        var _loop = function _loop() {
          var guest = _step.value;
          var weight = tuning.guestWeight(guest);
          weights += weight;
          var staySec = guest.staySec * tuning.stayMul;
          stays += weight * staySec;
          fees += weight * menuFee(state, guest, tuning) * (guest.id === 'sake_tanuki' ? tuning.expectedLeafMul : 1);
          if (guest.id === 'zashiki_warashi') blessedStays += weight * staySec;
          if (tuning.autoServe > 0 && tuning.autoServeDelay <= staySec) {
            // 单位房费倍率下的期望小费，随后按各房分摊的客流统一定价。
            var tipFor = function tipFor(dish, favorite) {
              return tuning.orderTip(guest, 1, dish, favorite);
            };
            var tip = state.dishes[guest.favorite] !== undefined ? tipFor(guest.favorite, true) : menu.reduce(function (sum, dish) {
              return sum + tipFor(dish, false);
            }, 0) / menu.length;
            tips += weight * tuning.orderChance * tuning.autoServe * tip;
          }
        };
        for (var _iterator = _createForOfIteratorHelperLoose(eligible(state)), _step; !(_step = _iterator()).done;) {
          _loop();
        }
        // 每秒能接待的人数取到客率、客房数除以平均停留时间两者的较小值。
        var throughput = Math.min(1 / tuning.arrivalInterval, inn(state).rooms.length * weights / stays);
        // 和大堂分房顺序一致：靠前的房先接客，每间最多消化一个周转率的客流。
        var remaining = throughput,
          pricedThroughput = 0;
        for (var _iterator2 = _createForOfIteratorHelperLoose(tuning.roomFeeMul), _step2; !(_step2 = _iterator2()).done;) {
          var roomMul = _step2.value;
          var served = Math.min(remaining, weights / stays);
          pricedThroughput += served * roomMul;
          remaining -= served;
        }
        // 用童子的平均在店人数近似有祝福的时间占比，多位同住也只加成一次。
        var blessing = tuning.blessingAtOccupancy(throughput * blessedStays / weights);
        var roomRate = pricedThroughput * fees / weights * blessing * tuning.feeMul;
        return {
          rate: roomRate + pricedThroughput * tips / weights,
          roomRate: roomRate,
          throughput: throughput
        };
      }
      function offlineIncome(state, elapsedSec) {
        return estimateOffline(state, elapsedSec).amount;
      }
      function estimateOffline(state, elapsedSec, at, tuning) {
        if (at === void 0) {
          at = state.nowSec + elapsedSec;
        }
        if (tuning === void 0) {
          tuning = modifiers(state, state.activeInn, at, {
            mode: 'offline',
            aromaAt: Infinity
          });
        }
        if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) return {
          amount: 0,
          visitors: 0
        };
        var _steadyEconomy = steadyEconomy(state, tuning),
          rate = _steadyEconomy.rate,
          throughput = _steadyEconomy.throughput;
        // 房费和实际接待人数都按常速估算，并共用一次离线时长上限。
        var creditedSec = Math.min(elapsedSec, tuning.offlineCapSec);
        var aroma = state.service.aroma;
        var aromaSec = aroma ? Math.max(0, Math.min(creditedSec, aroma.until - state.nowSec)) : 0;
        var aromaRate = aromaSec === 0 ? rate : steadyRate(state, modifiers(state, state.activeInn, at, {
          mode: 'offline',
          aromaAt: state.nowSec
        }));
        return {
          amount: Math.floor((rate * (creditedSec - aromaSec) + aromaRate * aromaSec) * tuning.offlineMul),
          visitors: Math.floor(throughput * creditedSec)
        };
      }
    }
  };
});

System.register("chunks:///_virtual/flavors.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var FLAVORS = exports('FLAVORS', {
        hot: '热乎',
        fresh: '清爽',
        crisp: '酥脆',
        sake: '下酒',
        sweet: '甜润',
        rich: '浓香'
      });
      var DISH_FLAVORS = exports('DISH_FLAVORS', {
        onigiri: ['fresh', 'rich'],
        soba: ['hot', 'fresh'],
        oden: ['hot', 'rich'],
        warm_sake: ['hot', 'sake'],
        cucumber_roll: ['fresh', 'crisp'],
        fried_tofu: ['hot', 'crisp'],
        grilled_ayu: ['crisp', 'sake'],
        dango: ['sweet', 'fresh']
      });
      var TOPPINGS = exports('TOPPINGS', [{
        id: 'scallion',
        name: '葱花',
        flavor: 'fresh',
        level: 1
      }, {
        id: 'chili_oil',
        name: '辣油',
        flavor: 'hot',
        level: 1
      }, {
        id: 'bonito',
        name: '柴鱼片',
        flavor: 'rich',
        level: 1
      }, {
        id: 'crisp_nori',
        name: '脆海苔',
        flavor: 'crisp',
        level: 3
      }, {
        id: 'sake_cup',
        name: '小盏清酒',
        flavor: 'sake',
        level: 4
      }, {
        id: 'honey_bean',
        name: '蜜红豆',
        flavor: 'sweet',
        level: 5
      }]);
      var YOKAI_TASTES = exports('YOKAI_TASTES', {
        kappa: {
          likes: ['fresh', 'crisp', 'hot'],
          dislikes: ['rich', 'sweet'],
          clue: '清脆一口，听得见水响。',
          gratitude: 'bag'
        },
        chochin: {
          likes: ['hot', 'crisp', 'rich'],
          dislikes: ['sake', 'sweet'],
          clue: '给灯芯旁留一口酥的。',
          gratitude: 'coins'
        },
        sake_tanuki: {
          likes: ['sake', 'hot', 'rich'],
          dislikes: ['sweet'],
          clue: '葫芦响两声，就该添菜。',
          gratitude: 'double'
        },
        karakasa: {
          likes: ['sweet', 'fresh', 'rich'],
          dislikes: ['hot', 'sake'],
          clue: '伞沿想挂一点甜。',
          gratitude: 'bag'
        },
        nekomata: {
          likes: ['crisp', 'hot', 'rich'],
          dislikes: ['sweet', 'sake'],
          clue: '两条尾巴都认鱼香。',
          gratitude: 'bond'
        },
        rokurokubi: {
          likes: ['hot', 'fresh', 'rich'],
          dislikes: ['sake', 'crisp'],
          clue: '汤气过窗，我就坐好。',
          gratitude: 'bag'
        },
        ittan_momen: {
          likes: ['fresh', 'rich', 'sweet'],
          dislikes: ['hot', 'sake'],
          clue: '风一吹，饭香先到。',
          gratitude: 'bond'
        },
        kitsunebi: {
          likes: ['hot', 'crisp', 'rich'],
          dislikes: ['sake', 'sweet'],
          clue: '让小火照见酥边。',
          gratitude: 'double'
        },
        makuragaeshi: {
          likes: ['hot', 'rich', 'sweet'],
          dislikes: ['crisp'],
          clue: '热汤闻着像晒过的枕头。',
          gratitude: 'bag'
        },
        yamabiko: {
          likes: ['sweet', 'fresh', 'rich'],
          dislikes: ['hot', 'crisp'],
          clue: '叫一声甜，山也答应。',
          gratitude: 'bond'
        },
        tofu_kozo: {
          likes: ['hot', 'rich', 'fresh'],
          dislikes: ['sake', 'crisp'],
          clue: '给豆腐披件汤衣。',
          gratitude: 'coins'
        },
        azukiarai: {
          likes: ['sweet', 'rich', 'fresh'],
          dislikes: ['hot', 'sake'],
          clue: '沙沙声歇了，豆香还在。',
          gratitude: 'coins'
        },
        zashiki_warashi: {
          likes: ['fresh', 'rich', 'sweet'],
          dislikes: ['sake', 'hot'],
          clue: '风车转过来，正好开饭。',
          gratitude: 'coins'
        },
        yuki_onna: {
          likes: ['hot', 'fresh', 'sweet'],
          dislikes: ['rich', 'sake'],
          clue: '雪停在碗沿，汤还冒气。',
          gratitude: 'bag'
        },
        tengu: {
          likes: ['hot', 'sake', 'rich'],
          dislikes: ['sweet'],
          clue: '扇子收了，温酒别凉。',
          gratitude: 'double'
        },
        umibozu: {
          likes: ['crisp', 'fresh', 'rich'],
          dislikes: ['hot', 'sweet'],
          clue: '海风晾干了，鱼该翻面。',
          gratitude: 'bond'
        },
        okuri_inu: {
          likes: ['crisp', 'hot', 'fresh'],
          dislikes: ['rich', 'sweet'],
          clue: '巷尾的鱼香替我留盏灯。',
          gratitude: 'bond'
        },
        kyubi: {
          likes: ['hot', 'crisp', 'rich'],
          dislikes: ['sweet', 'sake'],
          clue: '九只礼包，只留一角酥。',
          gratitude: 'double'
        },
        ryujin: {
          likes: ['hot', 'sake', 'fresh'],
          dislikes: ['rich', 'crisp'],
          clue: '酒里月亮，别让鱼惊走。',
          gratitude: 'coins'
        },
        nue: {
          likes: ['hot', 'rich', 'sake'],
          dislikes: ['crisp', 'sweet'],
          clue: '萝卜冒热气，三声同歇。',
          gratitude: 'bag'
        }
      });
    }
  };
});

System.register("chunks:///_virtual/Fx.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './config.ts', './state.ts', './goals.ts', './layout.ts', './RoomsView.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _extends, UITransform, UIOpacity, Tween, Button, PX, WIDTH, HEIGHT, inn, coins, place, layer, C, color, bevel, WOOD, RED, panel, drawAt, drawIcon, roomBox;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _extends = module.extends;
    }, function (module) {
      UITransform = module.UITransform;
      UIOpacity = module.UIOpacity;
      Tween = module.Tween;
      Button = module.Button;
    }, function (module) {
      PX = module.PX;
      WIDTH = module.WIDTH;
      HEIGHT = module.HEIGHT;
    }, function (module) {
      inn = module.inn;
    }, null, function (module) {
      coins = module.coins;
      place = module.place;
      layer = module.layer;
      C = module.C;
      color = module.color;
      bevel = module.bevel;
      WOOD = module.WOOD;
      RED = module.RED;
      panel = module.panel;
      drawAt = module.drawAt;
      drawIcon = module.drawIcon;
    }, function (module) {
      roomBox = module.roomBox;
    }],
    execute: function () {
      var MERGE_SECONDS = 0.4;
      var FLOAT_SECONDS = 1.1;
      var FLOAT_LINE_GAP = 15;
      var FLOAT_LIMIT = 6;
      // 顶栏预留一条汇总的位置，避免客房飘字已经铺满时挤出第七条。
      var ROOM_FLOAT_LIMIT = FLOAT_LIMIT - 1;
      var LEAF_WIDTH = 52;
      var LEAF_HEIGHT = 22;
      var URGENT_LEAF = [C.redHi, '#ffa486', C.red];
      var Fx = exports('Fx', /*#__PURE__*/function () {
        function Fx(roomLayer, leafLayer, summary, layout, expose) {
          this.leaves = new Map();
          this.framePayments = new Map();
          this.pendingRooms = new Map();
          this.pendingSpecial = [];
          this.floating = [];
          this.summaryOpacity = void 0;
          this.rewardText = void 0;
          this.rewardOpacity = void 0;
          this.frameCount = 0;
          this.visibleRooms = 4;
          this.summaryQueued = 0;
          this.summaryAmount = 0;
          this.summaryAge = 0;
          this.rewardAge = FLOAT_SECONDS;
          this.roomLayer = roomLayer;
          this.leafLayer = leafLayer;
          this.summary = summary;
          this.layout = layout;
          this.expose = expose;
          this.summaryOpacity = summary.node.addComponent(UIOpacity);
          summary.node.active = false;
          this.rewardText = layout.label(roomLayer, '', 108, 128, {
            ink: C.gold,
            align: 'center',
            size: 11
          });
          this.rewardText.enableOutline = true;
          this.rewardText.outlineColor = color(C.ink);
          this.rewardText.outlineWidth = PX;
          this.rewardOpacity = this.rewardText.node.addComponent(UIOpacity);
          this.rewardText.node.active = false;
        }
        var _proto = Fx.prototype;
        _proto.pay = function pay(roomIndex, amount, leaf) {
          if (leaf === 'exposed' || leaf === 'expired') {
            this.pendingSpecial.push({
              roomIndex: roomIndex,
              amount: amount,
              kind: leaf
            });
            return;
          }
          this.mergePayment(roomIndex, amount, leaf);
        };
        _proto.serve = function serve(roomIndex, amount, favorite, auto) {
          if (auto) this.mergePayment(roomIndex, amount, 'autoServe');else this.reward((favorite ? '最爱！' : '上菜 ') + '+' + coins(amount));
        };
        _proto.mergePayment = function mergePayment(roomIndex, amount, kind) {
          this.frameCount++;
          var key = roomIndex + ':' + (kind != null ? kind : '');
          var payment = this.framePayments.get(key);
          if (payment) payment.amount += amount;else this.framePayments.set(key, {
            roomIndex: roomIndex,
            amount: amount,
            kind: kind
          });
        };
        _proto.summarize = function summarize(amount) {
          this.summaryQueued += amount;
        };
        _proto.reward = function reward(message) {
          this.rewardText.string = message;
          this.rewardAge = 0;
          this.rewardOpacity.opacity = 255;
          place(this.rewardText.node, 108, 128);
          this.rewardText.node.active = true;
        };
        _proto.update = function update(time, dt) {
          var _this = this;
          if (this.rewardText.node.active) {
            this.rewardAge += dt;
            this.rewardText.node.active = this.rewardAge < FLOAT_SECONDS;
            place(this.rewardText.node, 108, 128 - this.rise(this.rewardAge));
            this.rewardOpacity.opacity = this.fade(this.rewardAge);
          }
          for (var i = this.floating.length - 1; i >= 0; i--) {
            var item = this.floating[i];
            item.age += dt;
            if (item.age >= FLOAT_SECONDS) {
              this.remove(item.node);
              this.floating.splice(i, 1);
              continue;
            }
            place(item.node, item.x, item.y - this.rise(item.age));
            item.opacity.opacity = this.fade(item.age);
          }

          // 长时间快进可能一次产生数百张过期叶钱，合计到顶栏避免回到大堂后持续刷屏。
          if (this.pendingSpecial.length > ROOM_FLOAT_LIMIT) {
            for (var _iterator = _createForOfIteratorHelperLoose(this.pendingSpecial), _step; !(_step = _iterator()).done;) {
              var payment = _step.value;
              this.summarize(payment.amount);
            }
            this.pendingSpecial.length = 0;
          }

          // 叶钱与上菜反馈优先显示，同一房间的结果也逐条错开。
          var _loop = function _loop(_i2) {
            var payment = _this.pendingSpecial[_i2];
            if (_this.floating.some(function (item) {
              return item.specialRoom === payment.roomIndex && item.age < MERGE_SECONDS;
            })) {
              _i2++;
              _i = _i2;
              return 1; // continue
            }

            _this.pendingSpecial.splice(_i2, 1);
            _this["float"](payment.roomIndex, payment.amount, payment.kind);
            _i = _i2;
          };
          for (var _i = 0; _i < this.pendingSpecial.length && this.floating.length < ROOM_FLOAT_LIMIT;) {
            if (_loop(_i)) continue;
          }
          if (this.frameCount > FLOAT_LIMIT) {
            for (var _iterator2 = _createForOfIteratorHelperLoose(this.pendingRooms.values()), _step2; !(_step2 = _iterator2()).done;) {
              var amount = _step2.value.amount;
              this.summarize(amount);
            }
            this.pendingRooms.clear();
            for (var _iterator3 = _createForOfIteratorHelperLoose(this.framePayments.values()), _step3; !(_step3 = _iterator3()).done;) {
              var _amount = _step3.value.amount;
              this.summarize(_amount);
            }
          } else {
            this.flushRooms(time);
            for (var _iterator4 = _createForOfIteratorHelperLoose(this.framePayments), _step4; !(_step4 = _iterator4()).done;) {
              var _step4$value = _step4.value,
                key = _step4$value[0],
                _payment = _step4$value[1];
              var pending = this.pendingRooms.get(key);
              if (pending) pending.amount += _payment.amount;else this.pendingRooms.set(key, _extends({}, _payment, {
                deadline: time + MERGE_SECONDS
              }));
            }
          }
          this.frameCount = 0;
          this.framePayments.clear();
          this.updateSummary(dt);
        };
        _proto.flushRooms = function flushRooms(time) {
          for (var _iterator5 = _createForOfIteratorHelperLoose(this.pendingRooms), _step5; !(_step5 = _iterator5()).done;) {
            var _step5$value = _step5.value,
              key = _step5$value[0],
              _step5$value$ = _step5$value[1],
              roomIndex = _step5$value$.roomIndex,
              amount = _step5$value$.amount,
              kind = _step5$value$.kind,
              deadline = _step5$value$.deadline;
            if (deadline > time) continue;
            this.pendingRooms["delete"](key);
            if (this.floating.length < ROOM_FLOAT_LIMIT) this["float"](roomIndex, amount, kind);else this.summarize(amount);
          }
        };
        _proto.updateSummary = function updateSummary(dt) {
          this.summaryAge += dt;
          if (this.summaryAge >= FLOAT_SECONDS) this.summaryAmount = 0;
          if (this.summaryQueued > 0) {
            this.summaryAmount += this.summaryQueued;
            this.summaryQueued = 0;
            this.summaryAge = 0;
            this.summary.string = '+' + coins(this.summaryAmount);
          }
          this.summary.node.active = this.summaryAmount > 0;
          this.summaryOpacity.opacity = this.fade(this.summaryAge);
        };
        _proto.fade = function fade(age) {
          return 255 * Math.min(1, Math.max(0, (FLOAT_SECONDS - age) / 0.48));
        };
        _proto.rise = function rise(age) {
          return 21 * (1 - Math.pow(1 - age / FLOAT_SECONDS, 2));
        };
        _proto["float"] = function float(roomIndex, amount, kind) {
          var node = layer(this.roomLayer, '进账');
          var prefix = {
            exposed: '识破！',
            expired: '被骗了… ',
            autoServe: '猫又上菜 ',
            autoExpose: '小豆洗识破 '
          };
          var message = (kind ? prefix[kind] : '') + '+' + coins(amount);
          var caption = this.layout.localLabel(node, message, 0, 0, {
            ink: kind === 'expired' ? C.cream : C.gold,
            align: 'center'
          });
          caption.enableOutline = true;
          caption.outlineColor = color(C.ink);
          caption.outlineWidth = PX;
          caption.updateRenderData(true);
          var halfWidth = caption.node.getComponent(UITransform).width / PX / 2 + 2;
          var box = roomBox(roomIndex, this.visibleRooms);
          var center = box.x + (kind ? box.w / 2 : 36);
          var x = Math.max(halfWidth, Math.min(WIDTH - halfWidth, center));
          // 所有房间的进账都在房区上方出现，避免后排房间的飘字越过前排住客头像。
          var y = roomBox(0, this.visibleRooms).y - FLOAT_LINE_GAP;
          // 相邻飘字横向相交时留出一行。新飘字起步更快，还须避开前一条已经上升的距离。
          var neighbors = this.floating.filter(function (item) {
            return Math.abs(item.x - x) < item.halfWidth + halfWidth;
          }).sort(function (a, b) {
            return b.y - a.y;
          });
          for (var _iterator6 = _createForOfIteratorHelperLoose(neighbors), _step6; !(_step6 = _iterator6()).done;) {
            var item = _step6.value;
            var above = item.y - this.rise(item.age) - FLOAT_LINE_GAP;
            if (y > above && y < item.y + FLOAT_LINE_GAP) y = above;
          }
          place(node, x, y);
          this.floating.push({
            node: node,
            opacity: node.addComponent(UIOpacity),
            x: x,
            y: y,
            halfWidth: halfWidth,
            age: 0,
            specialRoom: kind ? roomIndex : undefined
          });
        };
        _proto.sync = function sync(state, now, time, visibleRooms) {
          var _this2 = this;
          this.visibleRooms = visibleRooms;
          var _inn = inn(state),
            leaves = _inn.leaves;
          var _loop2 = function _loop2() {
            var _step7$value = _step7.value,
              id = _step7$value[0],
              item = _step7$value[1];
            if (leaves.some(function (leaf) {
              return leaf.id === id;
            })) return 1; // continue
            _this2.remove(item.node);
            _this2.leaves["delete"](id);
          };
          for (var _iterator7 = _createForOfIteratorHelperLoose(this.leaves), _step7; !(_step7 = _iterator7()).done;) {
            if (_loop2()) continue;
          }
          var stacks = new Map();
          for (var _iterator8 = _createForOfIteratorHelperLoose(leaves), _step8; !(_step8 = _iterator8()).done;) {
            var _stacks$get;
            var leaf = _step8.value;
            var slot = (_stacks$get = stacks.get(leaf.roomIndex)) != null ? _stacks$get : 0;
            stacks.set(leaf.roomIndex, slot + 1);
            var item = this.leaves.get(leaf.id);
            if (!item) {
              item = this.createLeaf(leaf.id);
              this.leaves.set(leaf.id, item);
            }
            var box = roomBox(leaf.roomIndex, visibleRooms);
            // 四列等距排开，最大呼吸幅度下相邻牌子也有各自的点击区域。
            var columns = Math.min(4, visibleRooms - Math.floor(leaf.roomIndex / 4) * 4);
            var x = columns < 4 ? box.x + box.w / 2 : 28 + leaf.roomIndex % 4 * ((WIDTH - 56) / 3);
            place(item.node, x, box.y - 3 - slot * 24);
            var scale = 1 + 0.0125 * (1 + Math.sin(time * Math.PI * 2 / 1.45));
            item.node.setScale(scale, scale, 1);
            var remaining = leaf.expiresAt - now;
            var alert = remaining > 4 ? 'normal' : Math.floor(time * 6) % 2 === 0 ? 'red' : 'bright';
            if (item.alert !== alert) {
              item.alert = alert;
              item.badge.clear();
              bevel(item.badge, LEAF_WIDTH, LEAF_HEIGHT, alert === 'normal' ? WOOD : alert === 'red' ? RED : URGENT_LEAF);
              item.timer.color = color(alert === 'normal' ? C.gold : C.cream);
            }
            var label = Math.max(0, Math.ceil(remaining)) + 's';
            if (item.timer.string !== label) item.timer.string = label;
          }
        };
        _proto.clear = function clear() {
          // 奖励文字和顶栏汇总是常驻节点，清理时必须保留。layout.label 会套一层容器，
          // 所以要保留“是常驻节点或包含常驻节点”的子节点；遍历副本，避免边删边遍历。
          var keep = [this.rewardText.node, this.summary.node];
          var persistent = function persistent(node) {
            return keep.some(function (k) {
              return k === node || k.isChildOf(node);
            });
          };
          for (var _i3 = 0, _arr = [this.roomLayer, this.leafLayer]; _i3 < _arr.length; _i3++) {
            var target = _arr[_i3];
            for (var _i4 = 0, _Array$from = Array.from(target.children); _i4 < _Array$from.length; _i4++) {
              var node = _Array$from[_i4];
              if (!persistent(node)) this.remove(node);
            }
          }
          this.leaves.clear();
          this.framePayments.clear();
          this.pendingRooms.clear();
          this.pendingSpecial.length = 0;
          this.floating.length = 0;
          this.frameCount = this.summaryQueued = this.summaryAmount = this.summaryAge = 0;
          this.summary.node.active = false;
          this.rewardText.node.active = false;
        };
        _proto.remove = function remove(node) {
          Tween.stopAllByTarget(node);
          var opacity = node.getComponent(UIOpacity);
          if (opacity) Tween.stopAllByTarget(opacity);
          node.active = false;
          node.destroy();
        };
        _proto.createLeaf = function createLeaf(id) {
          var _this3 = this;
          var node = layer(this.leafLayer, '可识破的树叶钱 #' + id);
          var left = WIDTH / 2 - LEAF_WIDTH / 2;
          var top = HEIGHT / 2 - LEAF_HEIGHT / 2;
          var badge = panel(node, '叶钱牌', {
            x: left,
            y: top,
            w: LEAF_WIDTH,
            h: LEAF_HEIGHT
          }, WOOD);
          var hit = badge.node.getComponent(UITransform);
          hit.setAnchorPoint(0, 1);
          hit.setContentSize(LEAF_WIDTH * PX, LEAF_HEIGHT * PX);
          var button = badge.node.addComponent(Button);
          button.transition = Button.Transition.NONE;
          this.layout.onClick(badge.node, function () {
            return _this3.expose(id);
          });
          var icon = drawAt(node, '叶子铜钱', left + 4, top + 4);
          drawIcon(icon, 'leaf', 0, 0);
          var timer = this.layout.localLabel(node, '', LEAF_WIDTH / 2 - 4, 0, {
            align: 'right',
            ink: C.gold
          });
          return {
            node: node,
            timer: timer,
            badge: badge,
            alert: 'normal'
          };
        }

        /** 当前可点的叶钱牌（调试钩子用来算点击坐标）。 */;
        _proto.leafTargets = function leafTargets() {
          return Array.from(this.leaves, function (_ref) {
            var id = _ref[0],
              item = _ref[1];
            return {
              id: id,
              node: item.badge.node
            };
          });
        };
        _proto.leafTarget = function leafTarget(id) {
          var _this$leaves$get;
          return (_this$leaves$get = this.leaves.get(id)) == null ? void 0 : _this$leaves$get.badge.node;
        };
        return Fx;
      }());
    }
  };
});

System.register("chunks:///_virtual/game.ts", ['./rollupPluginModLoBabelHelpers.js', './ad-usage.ts', './balance.ts', './board.ts', './clock.ts', './bonds.ts', './daily.ts', './bags.ts', './daily2.ts', './economy.ts', './goals.ts', './guests.ts', './modifiers.ts', './offline.ts', './peddler.ts', './popularity.ts', './rng.ts', './service.ts', './staff.ts', './state.ts'], function (exports) {
  var _extends, _createForOfIteratorHelperLoose, adStatus, recordAd, BELL, RULES, settleBoard, updateOrderDeadlines, realTimeAt, businessAfter, recordBondProgress, recordDailyEvents, BAGS, DAILY, estimateOffline, credit, steadyRate, species, menuFee, claimGoal, unlocked, recordGoalEvent, fillRooms, drawGuest, modifiers, emptyOfflineReport, offlineReport, pausePeddler, nextPeddlerEvent, advancePeddler, addPopularity, random, serveCounter, startService, repairService, scheduleStaff, inn;
  return {
    setters: [function (module) {
      _extends = module.extends;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      adStatus = module.adStatus;
      recordAd = module.recordAd;
    }, function (module) {
      BELL = module.BELL;
      RULES = module.RULES;
    }, function (module) {
      settleBoard = module.settleBoard;
    }, function (module) {
      updateOrderDeadlines = module.updateOrderDeadlines;
      realTimeAt = module.realTimeAt;
      businessAfter = module.businessAfter;
    }, function (module) {
      recordBondProgress = module.recordBondProgress;
    }, function (module) {
      recordDailyEvents = module.recordDailyEvents;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      DAILY = module.DAILY;
    }, function (module) {
      estimateOffline = module.estimateOffline;
      credit = module.credit;
      steadyRate = module.steadyRate;
      species = module.species;
      menuFee = module.menuFee;
    }, function (module) {
      claimGoal = module.claimGoal;
      unlocked = module.unlocked;
      recordGoalEvent = module.recordGoalEvent;
    }, function (module) {
      fillRooms = module.fillRooms;
      drawGuest = module.drawGuest;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      emptyOfflineReport = module.emptyOfflineReport;
      offlineReport = module.offlineReport;
    }, function (module) {
      pausePeddler = module.pausePeddler;
      nextPeddlerEvent = module.nextPeddlerEvent;
      advancePeddler = module.advancePeddler;
    }, function (module) {
      addPopularity = module.addPopularity;
    }, function (module) {
      random = module.random;
    }, function (module) {
      serveCounter = module.serveCounter;
      startService = module.startService;
      repairService = module.repairService;
    }, function (module) {
      scheduleStaff = module.scheduleStaff;
    }, function (module) {
      inn = module.inn;
    }],
    execute: function () {
      exports({
        bellView: bellView,
        claimDaily: claimDaily,
        claimOffline: claimOffline,
        exposeLeaf: exposeLeaf,
        performAction: performAction,
        serveOrder: serveOrder,
        startBoost: startBoost,
        tick: tick
      });
      function settlePayment(state, event, events) {
        events.push(event);
        recordGoalEvent(state, event);
        addPopularity(state, 1);
        credit(state, event.amount, event.at, events);
      }
      function settleLeaf(state, leaf, exposed, at, events, auto) {
        var tuning = modifiers(state, state.activeInn, at);
        var payout = auto ? tuning.autoExposedMul : exposed ? tuning.exposedMul : tuning.expiredMul;
        var amount = Math.round(leaf.amount * payout);
        settlePayment(state, _extends({
          type: 'guestPaid',
          yokaiId: 'sake_tanuki',
          roomIndex: leaf.roomIndex,
          leafId: leaf.id,
          amount: amount,
          at: at
        }, auto && {
          auto: auto
        }), events);
      }
      function expireOrder(order, at, events) {
        events.push({
          type: 'orderExpired',
          id: order.id,
          roomIndex: order.roomIndex,
          at: at
        });
      }
      function settleOrder(state, order, at, events, auto) {
        var tuning = modifiers(state, state.activeInn, at);
        var id = order.id,
          roomIndex = order.roomIndex,
          yokaiId = order.yokaiId,
          dishId = order.dishId,
          favorite = order.favorite;
        var amount = Math.round(tuning.orderTip(species(yokaiId), tuning.roomFeeMul[roomIndex], dishId, favorite, auto ? 'auto' : 'manual'));
        var event = _extends({
          type: 'orderServed',
          id: id,
          roomIndex: roomIndex,
          amount: amount,
          favorite: favorite,
          at: at
        }, auto && {
          auto: auto
        });
        events.push(event);
        recordGoalEvent(state, event);
        credit(state, amount, at, events);
        if (favorite) recordBondProgress(state, yokaiId, {
          favServed: 1
        }, at, events);
      }
      function nextAutomatic(tickets) {
        var index = -1,
          at = Infinity;
        tickets.forEach(function (ticket, i) {
          if (ticket.autoAt !== undefined && ticket.autoAt <= ticket.expiresAt && ticket.autoAt < at) {
            index = i;
            at = ticket.autoAt;
          }
        });
        return {
          index: index,
          at: at
        };
      }

      // 过期只在越过截止秒时结算，仍允许玩家在截止秒操作。同刻先自动处理，再处理过期。
      function advanceTickets(state, until, events, serveAutomatically) {
        var _inn = inn(state),
          leaves = _inn.leaves,
          orders = _inn.orders;
        while (leaves.length || orders.length) {
          var _leaf$expiresAt;
          var leaf = leaves[0];
          var leafExpiry = (_leaf$expiresAt = leaf == null ? void 0 : leaf.expiresAt) != null ? _leaf$expiresAt : Infinity;
          var automaticLeaf = nextAutomatic(leaves);
          var automaticOrder = serveAutomatically ? nextAutomatic(orders) : {
            index: -1,
            at: Infinity
          };
          var automaticAt = Math.min(automaticLeaf.at, automaticOrder.at);
          if (automaticAt <= leafExpiry && automaticAt <= until) {
            if (automaticLeaf.at === automaticAt) settleLeaf(state, leaves.splice(automaticLeaf.index, 1)[0], true, automaticAt, events, true);else settleOrder(state, orders.splice(automaticOrder.index, 1)[0], automaticAt, events, true);
          } else if (leafExpiry < until) {
            settleLeaf(state, leaves.shift(), false, leafExpiry, events);
          } else {
            break;
          }
          // 在线按实际到账时点检查，离线的旧票据随整笔领取一起检查。
          if (serveAutomatically) settleBoard(state, events, Math.min(automaticAt, leafExpiry));
        }
      }
      function exposeLeaf(state, id, nowSec) {
        if (!Number.isFinite(nowSec) || nowSec < state.nowSec) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        var _inn2 = inn(state),
          leaves = _inn2.leaves;
        var index = leaves.findIndex(function (leaf) {
          return leaf.id === id;
        });
        if (index === -1) return events;
        var leaf = leaves.splice(index, 1)[0];
        var before = events.length;
        settleLeaf(state, leaf, nowSec <= leaf.expiresAt, nowSec, events);
        recordDailyEvents(state, events, before);
        settleBoard(state, events);
        return events;
      }
      function serveOrder(state, id, nowSec) {
        if (!Number.isFinite(nowSec) || nowSec < state.nowSec) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        var _inn3 = inn(state),
          orders = _inn3.orders;
        var index = orders.findIndex(function (order) {
          return order.id === id;
        });
        var order = orders[index];
        if (!order) return events;
        orders.splice(index, 1);
        var before = events.length;
        settleOrder(state, order, nowSec, events);
        recordDailyEvents(state, events, before);
        settleBoard(state, events);
        return events;
      }
      function checkout(state, at, events) {
        var current = inn(state);
        // 先读整批住客的倍率，同刻退房不会因为先腾空童子的房间而失去祝福。
        var tuning = modifiers(state, state.activeInn, at);
        current.rooms.forEach(function (room, roomIndex) {
          if (!room.guest || room.guest.due > current.businessSec) return;
          var guest = species(room.guest.yokaiId);
          var orderIndex = current.orders.findIndex(function (order) {
            return order.roomIndex === roomIndex;
          });
          if (orderIndex !== -1) expireOrder(current.orders.splice(orderIndex, 1)[0], at, events);
          room.guest = null;
          var amount = Math.round(menuFee(state, guest, tuning) * tuning.roomFeeMul[roomIndex] * tuning.blessingMul * tuning.feeMul);
          if (guest.id === 'sake_tanuki' && random(state) < tuning.leafChance) {
            var leaf = {
              id: state.nextLeafId++,
              amount: amount,
              expiresAt: at + tuning.leafWindow,
              roomIndex: roomIndex
            };
            var autoAt = scheduleStaff(state, at, tuning.autoExpose, tuning.autoExposeDelay);
            if (autoAt !== undefined) leaf.autoAt = autoAt;
            current.leaves.push(leaf);
            events.push(_extends({
              type: 'leafMoney'
            }, leaf, {
              at: at
            }));
          } else {
            settlePayment(state, {
              type: 'guestPaid',
              yokaiId: guest.id,
              amount: amount,
              roomIndex: roomIndex,
              at: at
            }, events);
          }
          recordBondProgress(state, guest.id, {
            visits: 1
          }, at, events);
          if (!state.discovered.includes(guest.id)) {
            state.discovered.push(guest.id);
            var bonus = state.firstVisitBonuses[guest.id];
            events.push(_extends({
              type: 'discovered',
              yokaiId: guest.id,
              at: at
            }, bonus !== undefined && {
              bonus: bonus
            }));
          }
        });
        fillRooms(state, at, events);
      }
      function arrive(state, at, events) {
        var _state$invitation;
        var current = inn(state);
        var tuning = modifiers(state, state.activeInn, at);
        var yokaiId = (_state$invitation = state.invitation) != null ? _state$invitation : drawGuest(state, tuning);
        state.invitation = null;
        var event = {
          type: 'guestArrived',
          yokaiId: yokaiId,
          at: at
        };
        events.push(event);
        recordGoalEvent(state, event);
        if (current.lobby.length >= RULES.lobbySize) {
          events.push({
            type: 'guestLeftNoRoom',
            yokaiId: yokaiId,
            at: at
          });
        } else {
          current.lobby.push(yokaiId);
          fillRooms(state, at, events);
        }
        current.nextArrival = current.businessSec + tuning.arrivalInterval;
      }
      function bellView(state, nowSec) {
        var _state$bell = state.bell,
          heat = _state$bell.heat,
          ringTimes = _state$bell.ringTimes,
          feverUntil = _state$bell.feverUntil,
          cooldownUntil = _state$bell.cooldownUntil;
        var feverRemainingSec = Math.max(0, (feverUntil != null ? feverUntil : nowSec) - nowSec);
        var fever = feverRemainingSec > 0;
        var cooldownRemainingSec = fever ? 0 : Math.max(0, (cooldownUntil != null ? cooldownUntil : nowSec) - nowSec);
        return {
          heat: !fever && feverUntil !== null ? 0 : heat,
          fever: fever,
          feverRemainingSec: feverRemainingSec,
          cooldownRemainingSec: cooldownRemainingSec,
          remainingRings: BELL.maxRings - ringTimes.filter(function (at) {
            return at > nowSec - BELL.windowSec;
          }).length
        };
      }
      function finishFever(state, events) {
        var bell = state.bell;
        var current = inn(state);
        var at = bell.feverUntil;
        current.nextArrival = current.businessSec + (current.nextArrival - current.businessSec) * BELL.arrivalMul;
        bell.heat = 0;
        bell.feverUntil = null;
        events.push({
          type: 'feverEnded',
          cooldownUntil: bell.cooldownUntil,
          at: at
        });
      }
      function ringBell(state, events) {
        var current = inn(state);
        var at = state.nowSec;
        var bell = state.bell,
          boostUntil = state.boostUntil;
        bell.ringTimes = bell.ringTimes.filter(function (time) {
          return time > at - BELL.windowSec;
        });
        var before = realTimeAt(current.nextArrival, current, at, boostUntil);
        if (bell.ringTimes.length >= BELL.maxRings) return _extends({
          effective: false,
          arrivalAt: before,
          advancedSec: 0
        }, bellView(state, at));
        bell.ringTimes.push(at);
        var advancedSec = Math.min(BELL.advanceSec, before - at);
        current.nextArrival = current.businessSec + businessAfter(before - at - advancedSec, at, boostUntil);
        var started = false;
        if (bell.feverUntil === null && (bell.cooldownUntil === null || at >= bell.cooldownUntil)) {
          bell.heat = Math.min(BELL.maxHeat, bell.heat + BELL.heatPerRing);
          if (bell.heat === BELL.maxHeat) {
            bell.feverUntil = at + BELL.feverSec;
            bell.cooldownUntil = bell.feverUntil + BELL.cooldownSec;
            var _modifiers = modifiers(state),
              feverArrivalMul = _modifiers.feverArrivalMul;
            current.nextArrival = current.businessSec + (current.nextArrival - current.businessSec) / feverArrivalMul;
            started = true;
          }
        }
        var view = bellView(state, at);
        var arrivalAt = realTimeAt(current.nextArrival, current, at, boostUntil);
        var event = {
          type: 'bellRung',
          heat: view.heat,
          remainingRings: view.remainingRings,
          arrivalAt: arrivalAt,
          advancedSec: advancedSec,
          at: at
        };
        events.push(event);
        recordGoalEvent(state, event);
        if (started) events.push({
          type: 'feverStarted',
          until: bell.feverUntil,
          at: at
        });
        if (current.nextArrival <= current.businessSec) arrive(state, at, events);
        return _extends({
          effective: true,
          arrivalAt: arrivalAt,
          advancedSec: advancedSec
        }, view);
      }
      function performAction(state, action, nowSec) {
        if (!Number.isFinite(nowSec) || nowSec < state.nowSec) return {
          type: 'invalidTime',
          ok: false,
          reason: 'invalidTime',
          events: []
        };
        var events = tick(state, nowSec - state.nowSec, nowSec);
        var before = events.length;
        var result;
        switch (action.type) {
          case 'claimGoal':
            result = _extends({
              type: action.type
            }, claimGoal(state, events), {
              events: events
            });
            break;
          case 'serveAll':
            {
              var orders = inn(state).orders.splice(0);
              for (var _iterator = _createForOfIteratorHelperLoose(orders), _step; !(_step = _iterator()).done;) {
                var order = _step.value;
                settleOrder(state, order, nowSec, events);
              }
              result = {
                type: action.type,
                served: orders.length,
                events: events
              };
              break;
            }
          case 'ringBell':
            result = _extends({
              type: action.type
            }, ringBell(state, events), {
              events: events
            });
            break;
          case 'startService':
            result = _extends({
              type: action.type
            }, startService(state, events), {
              events: events
            });
            break;
          case 'serveCounter':
            result = _extends({
              type: action.type
            }, serveCounter(state, action.seat, action.dishId, action.toppingId, events), {
              events: events
            });
            break;
        }
        recordDailyEvents(state, events, before);
        settleBoard(state, events);
        return result;
      }
      function pauseBusiness(state, at, events) {
        var current = inn(state);
        if (state.bell.feverUntil !== null && state.bell.feverUntil <= at) {
          advanceTickets(state, state.bell.feverUntil, events, false);
          finishFever(state, events);
        }
        advanceTickets(state, at, events, false);
        updateOrderDeadlines(current, at, state.boostUntil, at - state.nowSec);
        delete current.clock;
        pausePeddler(state, at);
      }
      function runSegment(state, start, end, speed, events) {
        var _current$clock;
        var current = inn(state);
        // 同一段营业共用一个换算起点，避免累加短帧引入不同的浮点尾差。
        if (((_current$clock = current.clock) == null ? void 0 : _current$clock.speed) !== speed) current.clock = {
          at: start,
          businessSec: current.businessSec,
          speed: speed
        };
        var clock = current.clock;
        var limit = clock.businessSec + (end - clock.at) * speed;
        var peddlerAt = nextPeddlerEvent(state, start);
        for (;;) {
          var _state$bell$feverUnti;
          var nextCheckout = Infinity;
          for (var _iterator2 = _createForOfIteratorHelperLoose(current.rooms), _step2; !(_step2 = _iterator2()).done;) {
            var room = _step2.value;
            if (room.guest) nextCheckout = Math.min(nextCheckout, room.guest.due);
          }
          var next = Math.min(nextCheckout, current.nextArrival);
          var businessAt = clock.at + (next - clock.businessSec) / speed;
          var feverUntil = (_state$bell$feverUnti = state.bell.feverUntil) != null ? _state$bell$feverUnti : Infinity;
          if (feverUntil <= end && feverUntil <= peddlerAt && feverUntil <= businessAt) {
            advanceTickets(state, feverUntil, events, true);
            current.businessSec = feverUntil === businessAt ? next : clock.businessSec + (feverUntil - clock.at) * speed;
            finishFever(state, events);
            continue;
          }
          if (peddlerAt <= end && peddlerAt <= businessAt) {
            advanceTickets(state, peddlerAt, events, true);
            advancePeddler(state, peddlerAt, events);
            peddlerAt = nextPeddlerEvent(state, peddlerAt);
            continue;
          }
          if (businessAt > end) break;
          advanceTickets(state, businessAt, events, true);
          current.businessSec = next;
          if (nextCheckout === next) checkout(state, businessAt, events);
          if (current.nextArrival === next) arrive(state, businessAt, events);
          settleBoard(state, events, businessAt);
        }
        current.businessSec = limit;
        advanceTickets(state, end, events, true);
      }
      function tick(state, dtSec, nowSec) {
        var events = [];
        if (!Number.isFinite(dtSec) || !Number.isFinite(nowSec) || dtSec < 0 || nowSec < state.nowSec) return events;
        repairService(state, events);
        if (events.length || !unlocked(state, 'board')) settleBoard(state, events);
        if (dtSec === 0 || nowSec === state.nowSec) return events;
        // 时间窗口重叠时只推进尚未结算的部分，缺席的时段由离线领取接口处理。
        var windowStart = nowSec - dtSec;
        // 小数时间相减的舍入误差不算缺席，否则逐帧推进会反复重设营业钟。
        var precision = Number.EPSILON * Math.max(Math.abs(nowSec), dtSec);
        var start = windowStart - state.nowSec > precision ? windowStart : state.nowSec;
        if (start > state.nowSec) {
          pauseBusiness(state, start, events);
          settleBoard(state, events, start);
        }
        if (state.boostUntil > start) {
          var end = Math.min(nowSec, state.boostUntil);
          runSegment(state, start, end, modifiers(state, state.activeInn, start).boostSpeed, events);
          start = end;
        }
        if (nowSec > start) runSegment(state, start, nowSec, 1, events);
        state.nowSec = nowSec;
        recordDailyEvents(state, events);
        return events;
      }
      function startBoost(state, nowSec) {
        if (!unlocked(state, 'boost') || !Number.isFinite(nowSec) || nowSec < state.nowSec) return [];
        // 尚未接入日期的旧界面沿用原先的刷新规则。
        var hasDay = state.daily.tasks.length > 0;
        if (hasDay && !adStatus(state, 'boost', nowSec).available) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        if (hasDay) recordAd(state, 'boost', nowSec);
        state.boostUntil = nowSec + RULES.boostSec;
        updateOrderDeadlines(inn(state), nowSec, state.boostUntil);
        return events;
      }
      function claimOffline(state, nowSec, doubled) {
        if (doubled === void 0) {
          doubled = false;
        }
        var events = [];
        var elapsedSec = nowSec - state.nowSec;
        if (!Number.isFinite(elapsedSec) || elapsedSec <= 0) return {
          amount: 0,
          events: events,
          report: emptyOfflineReport()
        };
        repairService(state, events);
        if (events.length) settleBoard(state, events);
        var adReward = doubled && recordAd(state, 'offline_double', nowSec);
        var tuning = modifiers(state, state.activeInn, nowSec, {
          mode: 'offline',
          aromaAt: Infinity
        });
        var estimate = estimateOffline(state, elapsedSec, nowSec, tuning);
        var amount = estimate.amount * (adReward ? tuning.offlineAdMul : 1);
        // 在旧账到账前按离开时的名册抽样，速报中的信物通知排在旧账和关单之后。
        var keepsakeEvents = [];
        var report = offlineReport(state, elapsedSec, estimate.visitors, nowSec, adReward, tuning, keepsakeEvents);
        // 离线估算接待和账票单独结算，实际住客和待上菜跟营业钟一起暂停。
        pauseBusiness(state, nowSec, events);
        addPopularity(state, estimate.visitors);
        credit(state, amount, nowSec, events);
        events.push.apply(events, keepsakeEvents);
        state.nowSec = nowSec;
        settleBoard(state, events);
        return {
          amount: amount,
          events: events,
          report: report
        };
      }
      function claimDaily(state, nowSec) {
        if (!unlocked(state, 'daily') || state.daily.claimed || state.daily.tasks.length !== DAILY.taskCount || !Number.isFinite(nowSec) || nowSec < state.nowSec) return [];
        var events = tick(state, nowSec - state.nowSec, nowSec);
        if (state.daily.tasks.some(function (task) {
          return task.progress < task.target;
        })) return events;
        state.daily.claimed = true;
        var stamps = ++state.daily.stamps;
        var bonus = stamps % DAILY.stampsForBonus === 0;
        var incomeSec = DAILY.reward.incomeSec + (bonus ? DAILY.bonus.incomeSec : 0);
        var amount = Math.floor(steadyRate(state) * incomeSec);
        var bags = Math.min(BAGS.max - state.bags, DAILY.reward.bags + (bonus ? DAILY.bonus.bags : 0));
        state.bags += bags;
        events.push({
          type: 'dailyClaimed',
          day: state.daily.day,
          stamps: stamps,
          amount: amount,
          bags: bags,
          bonus: bonus,
          at: nowSec
        });
        credit(state, amount, nowSec, events);
        settleBoard(state, events);
        return events;
      }
    }
  };
});

System.register("chunks:///_virtual/GameRoot.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './board.ts', './ads.ts', './daily.ts', './landmarks.ts', './staff2.ts', './weather.ts', './yokai.ts', './economy.ts', './game.ts', './service.ts', './bags2.ts', './keepsakes2.ts', './modifiers.ts', './shop.ts', './goals.ts', './state.ts', './art.ts', './assets.ts', './audio.ts', './config.ts', './layout.ts', './platform.ts', './BottomBar.ts', './BootViews.ts', './CounterView.ts', './Fx.ts', './GoalsView.ts', './LobbyExtras.ts', './LobbyView.ts', './NightView.ts', './OrdersView.ts', './RoomsView.ts', './ServiceEntrance.ts', './TopBar.ts', './BoardPanel.ts', './DexPanel.ts', './NightPanels.ts', './InnPanels.ts', './PanelHost.ts', './ad-usage.ts'], function (exports) {
  var _inheritsLoose, _extends, _createForOfIteratorHelperLoose, _createClass, _asyncToGenerator, _regeneratorRuntime, _decorator, Canvas, input, Input, isValid, view, profiler, game, Game, KeyCode, Tween, tween, Vec3, BitmapFont, Label, EditBox, UITransform, Button, Component, boardScores, innTitle, board, settleBoard, sendInvitation, acceptPeddler, useWeatherCharm, setDay, LANDMARKS, STAFF_IDS, STAFF, currentWeather, YOKAI, offlineIncome, tick, bellView, performAction, claimOffline, startBoost, serveOrder, exposeLeaf, claimDaily, lastServiceReport, openBag, equipKeepsake, formatMul, modifiers, listOffers, buy, setFeatured, unlocked, goalView, unlockAllFeatures, innName, inn, setInnName, YOKAI_BY_ID, loadAssets, InnAudio, SAVE_INTERVAL, PX, color, C, layer, fitStage, coins, worldToPage, Layout, Platform, BottomBar, LoadingView, TitleView, OpeningView, CounterView, Fx, GoalBar, FEATURE_NAMES, goalRewardText, GoalGuide, LobbyExtras, LobbyView, WeatherView, LandmarkView, PeddlerView, OrdersView, RoomsView, ServiceEntrance, TopBar, boardPanel, invitationCandidates, dailyReady, renameDialog, slotPanel, slotConfirmation, PanelManager, registerInnPanels, adStatus;
  return {
    setters: [function (module) {
      _inheritsLoose = module.inheritsLoose;
      _extends = module.extends;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
    }, function (module) {
      _decorator = module._decorator;
      Canvas = module.Canvas;
      input = module.input;
      Input = module.Input;
      isValid = module.isValid;
      view = module.view;
      profiler = module.profiler;
      game = module.game;
      Game = module.Game;
      KeyCode = module.KeyCode;
      Tween = module.Tween;
      tween = module.tween;
      Vec3 = module.Vec3;
      BitmapFont = module.BitmapFont;
      Label = module.Label;
      EditBox = module.EditBox;
      UITransform = module.UITransform;
      Button = module.Button;
      Component = module.Component;
    }, function (module) {
      boardScores = module.boardScores;
      innTitle = module.innTitle;
      board = module.board;
      settleBoard = module.settleBoard;
    }, function (module) {
      sendInvitation = module.sendInvitation;
      acceptPeddler = module.acceptPeddler;
      useWeatherCharm = module.useWeatherCharm;
    }, function (module) {
      setDay = module.setDay;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      STAFF_IDS = module.STAFF_IDS;
      STAFF = module.STAFF;
    }, function (module) {
      currentWeather = module.currentWeather;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      offlineIncome = module.offlineIncome;
    }, function (module) {
      tick = module.tick;
      bellView = module.bellView;
      performAction = module.performAction;
      claimOffline = module.claimOffline;
      startBoost = module.startBoost;
      serveOrder = module.serveOrder;
      exposeLeaf = module.exposeLeaf;
      claimDaily = module.claimDaily;
    }, function (module) {
      lastServiceReport = module.lastServiceReport;
    }, function (module) {
      openBag = module.openBag;
    }, function (module) {
      equipKeepsake = module.equipKeepsake;
    }, function (module) {
      formatMul = module.formatMul;
      modifiers = module.modifiers;
    }, function (module) {
      listOffers = module.listOffers;
      buy = module.buy;
      setFeatured = module.setFeatured;
    }, function (module) {
      unlocked = module.unlocked;
      goalView = module.goalView;
      unlockAllFeatures = module.unlockAllFeatures;
    }, function (module) {
      innName = module.innName;
      inn = module.inn;
      setInnName = module.setInnName;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      loadAssets = module.loadAssets;
    }, function (module) {
      InnAudio = module.InnAudio;
    }, function (module) {
      SAVE_INTERVAL = module.SAVE_INTERVAL;
      PX = module.PX;
    }, function (module) {
      color = module.color;
      C = module.C;
      layer = module.layer;
      fitStage = module.fitStage;
      coins = module.coins;
      worldToPage = module.worldToPage;
      Layout = module.Layout;
    }, function (module) {
      Platform = module.Platform;
    }, function (module) {
      BottomBar = module.BottomBar;
    }, function (module) {
      LoadingView = module.LoadingView;
      TitleView = module.TitleView;
      OpeningView = module.OpeningView;
    }, function (module) {
      CounterView = module.CounterView;
    }, function (module) {
      Fx = module.Fx;
    }, function (module) {
      GoalBar = module.GoalBar;
      FEATURE_NAMES = module.FEATURE_NAMES;
      goalRewardText = module.goalRewardText;
      GoalGuide = module.GoalGuide;
    }, function (module) {
      LobbyExtras = module.LobbyExtras;
    }, function (module) {
      LobbyView = module.LobbyView;
    }, function (module) {
      WeatherView = module.WeatherView;
      LandmarkView = module.LandmarkView;
      PeddlerView = module.PeddlerView;
    }, function (module) {
      OrdersView = module.OrdersView;
    }, function (module) {
      RoomsView = module.RoomsView;
    }, function (module) {
      ServiceEntrance = module.ServiceEntrance;
    }, function (module) {
      TopBar = module.TopBar;
    }, function (module) {
      boardPanel = module.boardPanel;
    }, function (module) {
      invitationCandidates = module.invitationCandidates;
    }, function (module) {
      dailyReady = module.dailyReady;
    }, function (module) {
      renameDialog = module.renameDialog;
      slotPanel = module.slotPanel;
      slotConfirmation = module.slotConfirmation;
    }, function (module) {
      PanelManager = module.PanelManager;
      registerInnPanels = module.registerInnPanels;
    }, function (module) {
      adStatus = module.adStatus;
    }],
    execute: function () {
      var _dec, _class;
      function hasFeatureUi(feature) {
        return Object.prototype.hasOwnProperty.call(FEATURE_NAMES, feature);
      }
      var RENAME_HINT_KEY = 'yokai-inn.rename-hint';
      var OPENING_KEY = 'yokai-inn.opening-seen';
      var AROMA_NOTICE_KEY = 'yokai-inn.aroma-notice-seen';
      var WAITER_NOTICE_KEY = 'yokai-inn.waiter-notice-seen';
      var NOTICE_SECONDS = 4;
      var browser = globalThis;
      var EVENT_LIMIT = 200;
      var WEATHER_EFFECTS_KEY = 'yokai-inn.weather-effects';
      var GameRoot = exports('GameRoot', (_dec = _decorator.ccclass('GameRoot'), _dec(_class = /*#__PURE__*/function (_Component) {
        _inheritsLoose(GameRoot, _Component);
        function GameRoot() {
          var _this;
          for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
            args[_key] = arguments[_key];
          }
          _this = _Component.call.apply(_Component, [this].concat(args)) || this;
          _this.platform = void 0;
          _this.camera = void 0;
          _this.layout = void 0;
          _this.assets = void 0;
          _this.pendingName = void 0;
          _this.pendingRenameHint = false;
          _this.stage = void 0;
          _this.loading = void 0;
          _this.title = void 0;
          _this.opening = void 0;
          _this.main = void 0;
          _this.floor = void 0;
          _this.status = void 0;
          _this.leafLayer = void 0;
          _this.bagLayer = void 0;
          _this.top = void 0;
          _this.lobby = void 0;
          _this.lobbyExtras = void 0;
          _this.weather = void 0;
          _this.landmarks = void 0;
          _this.peddler = void 0;
          _this.rooms = void 0;
          _this.bottom = void 0;
          _this.fx = void 0;
          _this.audio = void 0;
          _this.orders = void 0;
          _this.serviceEntrance = void 0;
          _this.counter = void 0;
          _this.counterOpen = false;
          _this.reportAt = void 0;
          _this.goals = void 0;
          _this.guide = void 0;
          _this.lastActivity = 0;
          _this.focus = void 0;
          _this.focusName = null;
          _this.pendingReveals = [];
          _this.reveals = new Map();
          _this.notice = void 0;
          _this.seenNotices = new Set();
          _this.panels = void 0;
          _this.groupTicket = void 0;
          _this.boardRequest = void 0;
          _this.activeSocialBoard = void 0;
          _this.state = void 0;
          _this.loadEvents = [];
          _this.repairedOnLoad = false;
          _this.screen = 'loading';
          _this.hasSave = false;
          _this.damagedSave = false;
          _this.resetOnBoot = false;
          _this.offlineAdUnavailable = false;
          _this.feedbackUnavailable = false;
          _this.hidden = false;
          _this.rewardBusy = false;
          _this.pendingOnlineReward = void 0;
          _this.weatherEffects = true;
          _this.session = 0;
          _this.animationTime = 0;
          _this.onlineSince = 0;
          _this.lastSave = 0;
          _this.viewedDiscoveries = 0;
          _this.viewedKeepsakes = 0;
          _this.eventLog = [];
          _this.actionBlocks = [];
          _this.counterRecovery = void 0;
          _this.hooks = void 0;
          return _this;
        }
        var _proto = GameRoot.prototype;
        _proto.onLoad = function onLoad() {
          var _this2 = this;
          this.camera = this.node.getComponent(Canvas).cameraComponent;
          this.camera.clearColor = color(C.backdrop);
          this.stage = layer(this.node, '客栈舞台');
          this.loading = new LoadingView(this.stage);
          // 用全局输入记录玩家活动：舞台节点没有 UITransform，直接在它上面监听触摸会让引擎的点击排序报错、所有按钮失灵
          input.on(Input.EventType.TOUCH_START, this.trackActivity, this);
          input.on(Input.EventType.MOUSE_DOWN, this.trackActivity, this);
          input.on(Input.EventType.MOUSE_WHEEL, this.trackActivity, this);
          this.audio = new InnAudio(this.stage);
          this.platform = Platform.create({
            adOverlay: function adOverlay(visible) {
              var _this2$panels;
              if (!isValid(_this2, true)) return;
              (_this2$panels = _this2.panels) == null || _this2$panels.showAd(visible);
              _this2.render();
            },
            adUnavailable: function adUnavailable(placement) {
              var _this2$panels2;
              if (placement === 'offline_double') _this2.offlineAdUnavailable = true;else (_this2$panels2 = _this2.panels) == null || _this2$panels2.announce('广告暂不可用');
            }
          });
          this.weatherEffects = this.platform.storage.get(WEATHER_EFFECTS_KEY) !== 'false';
          this.resize();
          view.on('design-resolution-changed', this.resize, this);
          input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
          profiler.hideStats(); // 调试包默认显示性能面板，会挡住底栏
          game.on(Game.EVENT_HIDE, this.onHide, this);
          game.on(Game.EVENT_SHOW, this.onShow, this);
          if (this.platform.isDebugBrowser) {
            this.state = this.platform.fresh();
            this.installDebug();
          }
          void this.initialize(this.loading);
        };
        _proto.onDestroy = function onDestroy() {
          view.off('design-resolution-changed', this.resize, this);
          input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
          input.off(Input.EventType.TOUCH_START, this.trackActivity, this);
          input.off(Input.EventType.MOUSE_DOWN, this.trackActivity, this);
          input.off(Input.EventType.MOUSE_WHEEL, this.trackActivity, this);
          game.off(Game.EVENT_HIDE, this.onHide, this);
          game.off(Game.EVENT_SHOW, this.onShow, this);
          this.platform.dispose();
          this.audio.dispose();
          if (this.hooks && browser.__yokai === this.hooks) delete browser.__yokai;
        };
        _proto.update = function update(dt) {
          if (this.screen !== 'main' || this.hidden) return;
          this.animationTime += dt;
          if (this.offline) {
            this.refreshOfflineDay();
            this.render();
          } else this.step(this.currentTime());
          if (this.counterRecovery && this.animationTime >= this.counterRecovery.at && this.canPlay()) this.finishCounterRecovery();
          this.fx.update(this.animationTime, dt);
          var panels = this.panels;
          if (this.reportAt !== undefined && this.animationTime >= this.reportAt && !panels.current && this.canPlay()) {
            this.openServiceReport();
          }
          panels.updateNotices(dt, !this.counterOpen && !this.rewardBusy);
          this.showPendingName();
          this.openLaunchedGroupBoard();
        };
        _proto.initialize = /*#__PURE__*/function () {
          var _initialize = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee(loading) {
            var _this3 = this;
            var assets, layout;
            return _regeneratorRuntime().wrap(function _callee$(_context) {
              while (1) switch (_context.prev = _context.next) {
                case 0:
                  _context.prev = 0;
                  _context.next = 3;
                  return loadAssets({
                    progress: function progress(fraction) {
                      if (isValid(_this3, true)) loading.progress(fraction);
                    },
                    background: function background(texture) {
                      if (isValid(_this3, true)) loading.background(texture);
                    },
                    font: function (_font) {
                      function font(_x2) {
                        return _font.apply(this, arguments);
                      }
                      font.toString = function () {
                        return _font.toString();
                      };
                      return font;
                    }(function (font) {
                      if (isValid(_this3, true)) loading.font(font);
                    })
                  });
                case 3:
                  assets = _context.sent;
                  if (isValid(this, true)) {
                    _context.next = 6;
                    break;
                  }
                  return _context.abrupt("return");
                case 6:
                  this.audio.setClips(assets.audio);
                  this.assets = assets;
                  layout = this.layout = new Layout(assets.font, function () {
                    return _this3.audio.play('click');
                  });
                  this.loadSlot();
                  this.createTitle();
                  this.opening = new OpeningView(this.stage, layout, assets, function () {
                    return _this3.finishOpening();
                  });
                  this.buildMain(layout, assets);
                  this.panels = new PanelManager(layer(this.stage, '弹窗'), layout, function () {
                    return _this3.closePanel();
                  });
                  registerInnPanels(this.panels, layout, assets, {
                    adFree: function adFree(placement) {
                      return _this3.platform.adFree(placement);
                    },
                    close: function close() {
                      return _this3.closePanel();
                    },
                    buy: function buy(action) {
                      return _this3.purchase(action);
                    },
                    select: function select(id) {
                      return _this3.openPanel({
                        name: 'dex',
                        selection: id
                      });
                    },
                    equip: function equip(slot, id) {
                      return _this3.updateKeepsake(slot, id);
                    },
                    toggleFeatured: function toggleFeatured(id) {
                      return _this3.toggleFeatured(id);
                    },
                    claim: function claim(doubled) {
                      return _this3.requestOffline(doubled);
                    },
                    rename: function rename() {
                      return _this3.requestName();
                    },
                    slots: function slots() {
                      return _this3.openSlots();
                    },
                    toggleAudio: function toggleAudio(key) {
                      _this3.audio.toggle(key);
                      _this3.render();
                    },
                    toggleWeather: function toggleWeather() {
                      _this3.weatherEffects = !_this3.weatherEffects;
                      _this3.platform.storage.set(WEATHER_EFFECTS_KEY, String(_this3.weatherEffects));
                      _this3.render();
                    },
                    claimDaily: function claimDaily() {
                      return _this3.collectDaily();
                    },
                    pray: function pray(kind) {
                      var _this3$panels;
                      var panel = (_this3$panels = _this3.panels) == null ? void 0 : _this3$panels.current;
                      if ((panel == null ? void 0 : panel.name) !== 'weather' || kind === currentWeather(_this3.state, _this3.currentTime())) return;
                      _this3.requestOnlineReward('weather_charm', function (now) {
                        if (kind === currentWeather(_this3.state, now)) return [];
                        var events = useWeatherCharm(_this3.state, kind, now);
                        if (events.some(function (event) {
                          return event.type === 'weatherChanged';
                        })) panel.preview = undefined;
                        return events;
                      });
                    },
                    invite: function invite(id) {
                      return _this3.inviteGuest(id);
                    },
                    trade: function trade(until) {
                      return _this3.tradeWithPeddler(until);
                    },
                    privacyPolicy: function privacyPolicy() {
                      return _this3.openPanel({
                        name: 'privacyPolicy'
                      });
                    },
                    privacyAnswer: function privacyAnswer(agree) {
                      return _this3.answerPrivacy(agree);
                    },
                    feedback: function feedback() {
                      var session = _this3.session;
                      _this3.platform.feedback(function () {
                        if (!isValid(_this3, true) || session !== _this3.session) return;
                        _this3.feedbackUnavailable = true;
                        _this3.render();
                      });
                    },
                    cancelAd: function cancelAd() {
                      return _this3.platform.cancelRewardedAd();
                    }
                  });
                  this.panels.register('rename', function (_ref) {
                    var fresh = _ref.fresh;
                    return {
                      draw: function draw(root) {
                        var _this3$state$innName;
                        return renameDialog(root, layout, (_this3$state$innName = _this3.state.innName) != null ? _this3$state$innName : '', fresh, function (name) {
                          return _this3.renameInn(name);
                        }, function () {
                          return _this3.closePanel();
                        });
                      }
                    };
                  });
                  this.panels.register('slots', function (_ref2) {
                    var slots = _ref2.slots;
                    return {
                      sheet: {
                        title: '存档',
                        height: 335
                      },
                      draw: function draw(root) {
                        return slotPanel(root, layout, slots, _this3.platform.activeSlot, function (action, target) {
                          if (action === 'switch' && !_this3.save()) {
                            _this3.panels.announceText('进度没存好，请再试一次');
                            return;
                          }
                          _this3.openPanel({
                            name: 'slotConfirm',
                            action: action,
                            target: target
                          });
                        });
                      }
                    };
                  });
                  this.panels.register('slotConfirm', function (entry) {
                    return {
                      draw: function draw(root) {
                        return slotConfirmation(root, layout, entry.action, entry.target, function () {
                          return _this3.closePanel();
                        }, function () {
                          if (_this3.panels.current !== entry) return;
                          var done = entry.action === 'delete' ? _this3.deleteSlot(entry.target.slot) : _this3.changeSlot(entry.target.slot, entry.action);
                          if (!done) _this3.panels.announceText('存档操作未完成，请重试');
                        });
                      }
                    };
                  });
                  this.panels.register('board', function (entry, _ref3) {
                    var _entry$title;
                    var state = _ref3.state;
                    var ranking = entry.source === 'npc' ? board(state, entry.kind) : null;
                    var title = (_entry$title = entry.title) != null ? _entry$title : innTitle(state);
                    var social = _this3.platform.hasSocialBoard;
                    var group = !!_this3.groupTicket;
                    return {
                      data: [ranking, title, social, group],
                      sheet: {
                        title: title,
                        height: 378
                      },
                      draw: function draw(root) {
                        return boardPanel(root, layout, _extends({}, entry, {
                          view: ranking,
                          social: social,
                          group: group
                        }), {
                          select: function select(kind, source) {
                            return _this3.selectBoard(kind, source);
                          },
                          page: function page(delta) {
                            return _this3.platform.pageBoard(delta);
                          },
                          share: function share() {
                            return _this3.platform.shareGroupBoard();
                          },
                          rename: function rename() {
                            return _this3.requestName();
                          }
                        });
                      }
                    };
                  }, function () {
                    return _this3.closePanel();
                  });
                  this.guide = new GoalGuide(layer(this.stage, '目标提示层'), layout);
                  this.screen = 'title';
                  loading.root.active = false;
                  loading.root.destroy();
                  this.loading = undefined;
                  this.resize();
                  if (this.resetOnBoot) this.reset();else this.checkPrivacy();
                  _context.next = 32;
                  break;
                case 28:
                  _context.prev = 28;
                  _context.t0 = _context["catch"](0);
                  if (isValid(this, true) && isValid(loading.root, true)) {
                    loading.root.setSiblingIndex(this.stage.children.length - 1);
                    loading.fail();
                  }
                  console.error('客栈启动失败', _context.t0);
                case 32:
                case "end":
                  return _context.stop();
              }
            }, _callee, this, [[0, 28]]);
          }));
          function initialize(_x) {
            return _initialize.apply(this, arguments);
          }
          return initialize;
        }();
        _proto.createTitle = function createTitle() {
          var _this$title,
            _this4 = this;
          var previous = (_this$title = this.title) == null ? void 0 : _this$title.root;
          var caption = this.hasSave ? '存档 ' + this.platform.activeSlot + ' · ' + innName(this.state) : null;
          this.title = new TitleView(this.stage, this.layout, this.assets.lobbyTexture, caption, function () {
            return _this4.startFromTitle();
          }, function () {
            return _this4.openSettings();
          });
          if (previous) {
            this.title.root.setSiblingIndex(previous.getSiblingIndex());
            previous.active = false;
            previous.destroy();
            this.resize();
          }
        };
        _proto.loadSlot = function loadSlot() {
          var loaded = this.platform.load();
          this.state = loaded.state;
          this.hasSave = loaded.hasSave;
          this.damagedSave = loaded.damaged;
          this.loadEvents = loaded.events;
          this.repairedOnLoad = loaded.repaired;
          this.viewedDiscoveries = loaded.viewedDiscoveries;
          this.viewedKeepsakes = loaded.viewedKeepsakes;
        };
        _proto.buildMain = function buildMain(layout, assets) {
          var _this5 = this;
          this.main = layer(this.stage, '客栈主界面');
          this.main.active = false;
          this.floor = layer(this.main, '大堂与客房');
          var background = layer(this.floor, '大堂');
          var roomLayer = layer(this.floor, '客房');
          var motion = layer(this.floor, '客人动线');
          this.lobby = new LobbyView(background, motion, layout, assets);
          this.weather = new WeatherView(this.lobby.backdropDetails);
          this.landmarks = new LandmarkView(this.lobby.backdropDetails, assets);
          this.rooms = new RoomsView(roomLayer, layout, assets, function (index) {
            return _this5.selectRoom(index);
          });
          this.bottom = new BottomBar(layer(this.floor, '操作栏'), layout, function (button) {
            return _this5.mainAction(button);
          }, this.platform.adFree('boost'), function () {
            return _this5.playAction({
              type: 'ringBell'
            });
          });
          this.orders = new OrdersView(layer(this.floor, '点菜气泡'), layout, function (id) {
            return _this5.tapOrder(id);
          });
          var roomFx = layer(this.floor, '客房飘字');
          this.bagLayer = layer(this.main, '礼袋演出');
          this.lobbyExtras = new LobbyExtras(background, this.bagLayer, layout, assets, {
            openBag: function openBag() {
              return _this5.tapBag();
            },
            openSlot: function openSlot(slot) {
              if (!_this5.panels.current && !_this5.counterOpen && _this5.canPlay()) _this5.openPanel({
                name: 'keepsakes',
                slot: slot
              });
            },
            openKitchen: function openKitchen() {
              return _this5.mainAction('kitchen');
            },
            openRanking: function openRanking() {
              if (unlocked(_this5.state, 'board')) _this5.openFromMain({
                name: 'board',
                kind: 'dex',
                source: 'npc'
              });
            }
          });
          this.peddler = new PeddlerView(background, layout, assets, function () {
            var until = _this5.state.peddler.until;
            if (until !== null && _this5.currentTime() < until) _this5.openFromMain({
              name: 'peddler',
              until: until
            });
          });
          this.serviceEntrance = new ServiceEntrance(layer(this.floor, '大堂快捷操作'), layout, {
            open: function open() {
              return _this5.openCounter();
            },
            serveAll: function serveAll() {
              return _this5.playAction({
                type: 'serveAll'
              });
            },
            report: function report() {
              return _this5.openFromLobbyReport();
            }
          });
          this.counter = new CounterView(layer(this.floor, '开席吧台'), layout, assets, {
            close: function close() {
              return _this5.closeCounter();
            },
            select: function select() {
              return _this5.render();
            },
            serve: function serve(action) {
              return _this5.playAction(_extends({
                type: 'serveCounter'
              }, action));
            },
            settling: function settling(startedAt) {
              return _this5.retryCounterClose(startedAt);
            }
          });
          this.status = layer(this.main, '状态栏');
          this.top = new TopBar(this.status, layout, {
            settings: function settings() {
              return _this5.openSettings();
            },
            level: function level() {
              return _this5.openFromMain({
                name: 'level'
              });
            },
            weather: function weather() {
              return _this5.openFromMain({
                name: 'weather'
              });
            },
            daily: function daily() {
              return _this5.openFromMain({
                name: 'daily'
              });
            }
          });
          this.goals = new GoalBar(this.status, layout, function () {
            return _this5.tapGoal();
          });
          this.leafLayer = layer(this.main, '树叶钱');
          this.bagLayer.setSiblingIndex(this.main.children.length - 1);
          this.fx = new Fx(roomFx, this.leafLayer, this.top.income, layout, function (id) {
            return _this5.tapLeaf(id);
          });
        };
        _proto.startFromTitle = function startFromTitle() {
          if (this.screen !== 'title' || this.panels.current) return;
          if (!this.platform.privacy.accepted) {
            this.checkPrivacy();
            return;
          }
          if (this.hasSave || this.platform.storage.get(OPENING_KEY) === 'true') {
            this.enterMain();
          } else {
            this.screen = 'opening';
            this.title.root.active = false;
            this.opening.root.active = true;
          }
        };
        _proto.checkPrivacy = function checkPrivacy() {
          var _this6 = this;
          this.platform.privacy.check({
            prompt: function prompt() {
              _this6.openPanel({
                name: 'privacy',
                forBoard: !!_this6.boardRequest,
                updated: _this6.platform.privacy.updated
              });
            },
            changed: function changed() {
              var _this6$title;
              if (_this6.platform.privacy.accepted) (_this6$title = _this6.title) == null || _this6$title.message('');
            }
          });
        };
        _proto.answerPrivacy = function answerPrivacy(agree) {
          var _this$title2;
          if (this.panels.name !== 'privacy') return;
          if (!agree && this.screen === 'title') (_this$title2 = this.title) == null || _this$title2.message('需要同意隐私政策才能开始营业');
          this.panels.close();
          this.platform.privacy.answer(agree);
          this.render();
        };
        _proto.finishOpening = function finishOpening() {
          if (this.screen !== 'opening') return;
          this.platform.storage.set(OPENING_KEY, 'true');
          this.enterMain();
        };
        _proto.enterMain = function enterMain(promptForName) {
          if (promptForName === void 0) {
            promptForName = true;
          }
          this.opening.root.active = false;
          this.panels.reset();
          if (this.title) {
            this.title.root.active = false;
            this.title.root.destroy();
            this.title = undefined;
          }
          this.screen = 'main';
          this.main.active = true;
          if (!this.hasSave) {
            this.state = this.platform.fresh();
            if (promptForName) this.pendingName = {
              fresh: true
            };
          } else {
            this.pendingRenameHint = !this.state.innName && this.platform.storage.get(RENAME_HINT_KEY) !== 'true';
          }
          this.onlineSince = this.state.nowSec;
          var newDay = this.setCurrentDay();
          this.trackActivity();
          this.lastSave = this.currentTime();
          if (!this.hasSave || newDay || this.repairedOnLoad) this.save();else this.uploadBoardScores();
          this.repairedOnLoad = false;
          if (this.loadEvents.length) this.play(this.loadEvents.splice(0));
          if (this.damagedSave) this.panels.announce('存档损坏，已开始新游戏');
          if (this.hidden) this.render();else this.resume();
          this.showPendingName();
        };
        _proto.resize = function resize() {
          var _this$loading, _this$title3, _this$opening;
          var bounds = fitStage(this.stage);
          (_this$loading = this.loading) == null || _this$loading.resize(bounds);
          (_this$title3 = this.title) == null || _this$title3.resize(bounds);
          (_this$opening = this.opening) == null || _this$opening.resize(bounds);
          if (!this.panels) return;
          var offset = bounds.extra * PX;
          this.floor.setPosition(0, -offset, 0);
          this.leafLayer.setPosition(0, -offset, 0);
          this.bagLayer.setPosition(0, -offset, 0);
          this.status.setPosition(0, offset, 0);
          this.lobby.resize(bounds.extra * 2);
          this.panels.resize(bounds);
        };
        _proto.onKeyDown = function onKeyDown(event) {
          var _this$panels;
          if (this.hidden || event.keyCode !== KeyCode.ESCAPE && event.keyCode !== KeyCode.MOBILE_BACK) return;
          if ((_this$panels = this.panels) != null && _this$panels.current) {
            this.panels.back();
            this.render();
          } else if (this.counterOpen) this.closeCounter();
        };
        _proto.currentTime = function currentTime() {
          return Math.max(this.state.nowSec, this.platform.now());
        };
        _proto.setCurrentDay = function setCurrentDay(dayIndex) {
          if (dayIndex === void 0) {
            dayIndex = this.platform.dayIndex();
          }
          var _this$state$daily = this.state.daily,
            day = _this$state$daily.day,
            tasks = _this$state$daily.tasks;
          setDay(this.state, dayIndex);
          return day !== this.state.daily.day || tasks !== this.state.daily.tasks;
        };
        _proto.step = function step(now) {
          // 离线领取只消耗报价时刻之前的时间，弹窗停留的时间不计入营业钟。
          var from = Math.max(this.state.nowSec, this.onlineSince);
          var day = this.platform.dayIndex();
          var events = [];
          // 在线快进跨午夜时，午夜之前的事件仍归上一天的账本。
          if (this.state.daily.day < day) {
            for (var previous = this.platform.dayIndex(from); from < now && previous < day; previous = this.platform.dayIndex(from)) {
              this.setCurrentDay(previous);
              var midnight = this.platform.nextDayStart(from);
              events = events.concat(tick(this.state, midnight - from, midnight));
              from = midnight;
            }
          }
          var newDay = this.setCurrentDay(day);
          events = events.concat(tick(this.state, now - from, now));
          var reward = this.pendingOnlineReward;
          if (reward && !this.hidden && this.state.nowSec >= this.onlineSince) {
            var _events;
            this.pendingOnlineReward = undefined;
            (_events = events).push.apply(_events, reward(this.state.nowSec));
          }
          this.play(events);
          if (newDay || reward && !this.pendingOnlineReward || now - this.lastSave >= SAVE_INTERVAL || events.some(function (event) {
            return event.type === 'keepsakeUnlocked' || event.type === 'serviceClosed' || (event.type === 'orderServed' || event.type === 'guestPaid') && event.auto;
          })) this.save();
        };
        _proto.play = function play(events, exposedId, tray) {
          var _this7 = this;
          if (tray === void 0) {
            tray = false;
          }
          if (events.length) {
            var _this$eventLog;
            (_this$eventLog = this.eventLog).push.apply(_this$eventLog, events.slice(-EVENT_LIMIT));
            if (this.eventLog.length > EVENT_LIMIT) this.eventLog.splice(0, this.eventLog.length - EVENT_LIMIT);
            var trayCount = 0,
              trayTips = 0;
            var surpassed = new Set();
            var rivalReward = 0;
            var boardUnlocked = false;
            var _loop = function _loop() {
              var event = _step.value;
              switch (event.type) {
                case 'guestArrived':
                  _this7.audio.play('arrive');
                  break;
                case 'guestPaid':
                  {
                    var leaf = event.auto ? 'autoExpose' : event.leafId === undefined ? undefined : event.leafId === exposedId ? 'exposed' : 'expired';
                    _this7.fx.pay(event.roomIndex, event.amount, leaf);
                    _this7.audio.play(leaf === 'exposed' || leaf === 'autoExpose' ? 'expose' : leaf != null ? leaf : 'coin');
                    break;
                  }
                case 'orderServed':
                  if (tray && !event.auto) {
                    trayCount++;
                    trayTips += event.amount;
                  } else {
                    _this7.fx.serve(event.roomIndex, event.amount, event.favorite, event.auto);
                    _this7.audio.play('serve');
                  }
                  if (event.auto) {
                    var roomIndex = event.roomIndex;
                    _this7.queueNotice(WAITER_NOTICE_KEY, '猫又帮你上菜了！', function () {
                      return _this7.rooms.target(roomIndex);
                    });
                  }
                  break;
                case 'bellRung':
                  _this7.bottom.shakeBell();
                  break;
                case 'counterServed':
                  _this7.counter.showServing(event, _this7.animationTime);
                  _this7.audio.play('serve');
                  break;
                case 'gratitude':
                  _this7.counter.showGratitude(event.reward);
                  _this7.audio.play('discover');
                  break;
                case 'serviceClosed':
                  _this7.reportAt = _this7.animationTime + (event.report.gratitude ? 2.6 : 2.15);
                  break;
                case 'orderExpired':
                  _this7.orders.expire(event.id, _this7.animationTime);
                  _this7.audio.play('expired');
                  break;
                case 'discovered':
                  _this7.panels.announce('图鉴新收录 ' + YOKAI_BY_ID.get(event.yokaiId).name + (event.bonus ? ' · 登门红包 +' + coins(event.bonus) : ''));
                  _this7.audio.play('discover');
                  break;
                case 'innLevelUp':
                  _this7.panels.announce('客栈升到 Lv.' + event.level);
                  _this7.audio.play('levelup');
                  break;
                case 'staffHired':
                  _this7.panels.announceStaff(STAFF[event.staffId].name + ' 来帮忙了！');
                  break;
                case 'staffUpgraded':
                  _this7.panels.announceStaff(STAFF[event.staffId].name + ' 升到 Lv.' + event.level);
                  break;
                case 'bondLevelUp':
                case 'keepsakeUnlocked':
                  _this7.panels.announceProgress(event);
                  break;
                case 'bagOpened':
                  _this7.lobbyExtras.open(event.loot, _this7.animationTime);
                  _this7.audio.play(event.loot.type === 'coins' ? 'coin' : 'discover');
                  break;
                case 'goalClaimed':
                  _this7.focus = undefined;
                  _this7.goals.showReward(goalRewardText(event.reward) || '目标完成！', _this7.animationTime);
                  _this7.audio.play('coin');
                  break;
                case 'featureUnlocked':
                  if (event.feature === 'board') boardUnlocked = true;
                  if (hasFeatureUi(event.feature)) {
                    _this7.pendingReveals.push(event.feature);
                    _this7.panels.announceMilestone('新功能：' + FEATURE_NAMES[event.feature] + '！');
                    _this7.audio.play('discover');
                  }
                  break;
                case 'rivalPassed':
                  surpassed.add(event.name);
                  rivalReward += event.reward;
                  break;
                case 'noteUnlocked':
                  _this7.panels.announceMilestone('收到【' + YOKAI_BY_ID.get(event.yokaiId).name + '】的留言', function () {
                    if (_this7.canPlay() && !_this7.counterOpen && (_this7.panels.name === 'none' || _this7.panels.name === 'serviceReport')) {
                      _this7.openPanel({
                        name: 'dex',
                        selection: event.yokaiId
                      });
                    }
                  });
                  _this7.audio.play('discover');
                  break;
                case 'dailyClaimed':
                  _this7.fx.reward((event.bonus ? '印章集满！' : '福签箱 ') + _this7.rewardText(event.amount, event.bags));
                  _this7.audio.play('coin');
                  break;
                case 'landmarkBuilt':
                  {
                    var landmark = LANDMARKS[event.index];
                    _this7.panels.announceLandmark('建成 ' + landmark.name + '！全店房费 ×' + formatMul(landmark.feeMul));
                    break;
                  }
                case 'peddlerRewarded':
                  _this7.fx.reward('货郎赠礼 ' + (event.loot.type === 'coins' ? _this7.rewardText(event.loot.amount, 0) : event.loot.count ? _this7.rewardText(0, event.loot.count) : '礼袋已满'));
                  _this7.audio.play(event.loot.type === 'coins' ? 'coin' : 'discover');
                  break;
              }
            };
            for (var _iterator = _createForOfIteratorHelperLoose(events), _step; !(_step = _iterator()).done;) {
              _loop();
            }
            if (surpassed.size) {
              var caption = surpassed.size === 1 ? '口碑超过了【' + Array.from(surpassed)[0] + '】！' : '口碑连超 ' + surpassed.size + ' 家同行！';
              this.panels.announceRivals(caption + ' +' + coins(rivalReward));
            }
            if (surpassed.size || boardUnlocked) this.save();
            if (trayCount) {
              this.fx.reward('上菜 ×' + formatMul(trayCount) + ' +' + coins(trayTips));
              this.audio.play('serve');
            }
            if (this.panels.name === 'dex' && this.viewedDiscoveries < this.state.discovered.length) {
              this.viewedDiscoveries = this.state.discovered.length;
              this.save();
            }
          }
          this.render(events);
        };
        _proto.rewardText = function rewardText(amount, bags) {
          var rewards = [];
          if (amount) rewards.push('+' + coins(amount) + ' 铜钱');
          if (bags) rewards.push('+' + bags + ' 礼袋');
          return rewards.join(' · ');
        };
        _proto.render = function render(events) {
          var _offline$openedAt,
            _tuning$sources,
            _this8 = this;
          if (events === void 0) {
            events = [];
          }
          if (this.screen === 'loading') return;
          var panels = this.panels;
          var offline = this.offline;
          var now = (_offline$openedAt = offline == null ? void 0 : offline.openedAt) != null ? _offline$openedAt : this.currentTime();
          var dayIndex = this.platform.dayIndex();
          var inMain = this.screen === 'main';
          var tuning = inMain ? modifiers(this.state, this.state.activeInn, now, {
            dayIndex: dayIndex
          }) : undefined;
          var offers = inMain ? listOffers(this.state) : [];
          var currentPanel = panels.current;
          if (this.activeSocialBoard && this.activeSocialBoard !== currentPanel) this.closeSocialBoard();
          panels.sync({
            inMain: inMain,
            state: this.state,
            offers: offers,
            sources: (_tuning$sources = tuning == null ? void 0 : tuning.sources) != null ? _tuning$sources : [],
            now: now,
            dayIndex: dayIndex,
            busy: this.rewardBusy,
            settings: this.audio.settings,
            weatherEffects: this.weatherEffects,
            offlineAdUnavailable: this.offlineAdUnavailable,
            feedbackUnavailable: this.feedbackUnavailable
          });
          if ((currentPanel == null ? void 0 : currentPanel.name) === 'board' && currentPanel.source !== 'npc' && !this.activeSocialBoard && !this.boardRequest && this.canPlay()) this.requestSocialBoard(currentPanel, currentPanel);
          if (!tuning) return;
          var suspended = !!offline || this.rewardBusy;
          var shop = inn(this.state);
          var add = offers.find(function (offer) {
            return offer.action.type === 'addRoom';
          });
          var visibleRooms = shop.rooms.length + Number(!!add);
          var bell = bellView(this.state, now);
          this.lobby.sync(this.state, events, this.animationTime, visibleRooms);
          this.lobby.setFever(bell.fever);
          this.lobbyExtras.sync(this.state, this.animationTime);
          this.weather.sync(tuning.weatherId, this.weatherEffects && unlocked(this.state, 'weather'), this.animationTime);
          this.landmarks.sync(shop.landmarks);
          this.peddler.sync(this.state.peddler.until, now);
          this.rooms.sync(this.state, add, visibleRooms, function (index, guest) {
            return _this8.lobby.isMoving(index, guest);
          });
          this.bottom.sync(this.state, now, tuning, bell, this.state.discovered.length > this.viewedDiscoveries || this.state.keepsakes.length > this.viewedKeepsakes, suspended);
          this.leafLayer.active = panels.name === 'none' && !suspended && !this.counterOpen;
          this.bagLayer.active = this.leafLayer.active;
          this.orders.layer.active = this.leafLayer.active;
          this.orders.sync(shop.orders, visibleRooms, this.animationTime);
          this.fx.sync(this.state, now, this.animationTime, visibleRooms);
          this.serviceEntrance.sync(this.state, !!lastServiceReport(this.state), this.counterOpen);
          this.counter.sync(this.state, this.counterOpen, this.animationTime);
          this.top.sync(this.state, now, tuning.weatherId, dailyReady(this.state.daily), bell);
          this.syncGoals(suspended);
        };
        _proto.trackActivity = function trackActivity() {
          this.lastActivity = this.animationTime;
        };
        _proto.tapGoal = function tapGoal() {
          if (this.panels.current || !this.canPlay()) return;
          this.step(this.currentTime());
          var _goalView = goalView(this.state),
            current = _goalView.current;
          if (!current) {
            this.goals.dismiss();
            return;
          }
          if (current.claimable) {
            this.claimCurrentGoal();
            return;
          }
          if (current.route && this.counterOpen) {
            if (this.reportAt !== undefined) return;
            this.counterOpen = false;
          }
          this.focus = {
            id: current.id,
            until: this.animationTime + 3
          };
          if (!this.counterOpen) {
            var _current$route;
            if (((_current$route = current.route) == null ? void 0 : _current$route.kind) === 'dex') {
              this.openPanel({
                name: 'dex',
                selection: current.route.yokaiId
              });
              return;
            }
            switch (current.focus) {
              case '料理':
                this.openPanel({
                  name: 'kitchen'
                });
                break;
              case '伙计':
                this.openPanel({
                  name: 'staff'
                });
                break;
              case '图鉴':
                this.openPanel({
                  name: 'dex'
                });
                break;
              case '地标':
                this.openPanel({
                  name: 'build'
                });
                break;
            }
          }
          this.render();
        };
        _proto.claimCurrentGoal = function claimCurrentGoal() {
          if (this.panels.current || !this.canPlay()) return;
          this.step(this.currentTime());
          var result = performAction(this.state, {
            type: 'claimGoal'
          }, this.state.nowSec);
          this.play(result.events);
          if (result.type === 'claimGoal' && result.ok) this.save();
          return result;
        };
        _proto.goalTarget = function goalTarget(goal) {
          var _ref4, _panel$target;
          var panel = this.panels;
          if (this.counterOpen) {
            if (panel.current) return;
            return this.counter.target(goal.focus === '开席' ? '端上' : '返回大堂');
          }
          switch (panel.name) {
            case 'kitchen':
              return goal.focus === '料理' ? panel.target('解锁黄瓜卷') : undefined;
            case 'staff':
              if (goal.focus !== '伙计') return;
              if (goal.id === 'hire_waiter') return panel.target('雇佣 waiter');
              return STAFF_IDS.map(function (id) {
                return panel.target('雇佣 ' + id);
              }).find(Boolean);
            case 'dex':
              return goal.focus === '图鉴' || goal.focus === '展示位' ? panel.target('图鉴详情') : undefined;
            case 'build':
              if (goal.focus !== '地标') return;
              return (_ref4 = (_panel$target = panel.target('建造地标')) != null ? _panel$target : panel.target('加盖客房价格')) != null ? _ref4 : panel.target('客栈地标说明');
            case 'none':
              break;
            default:
              return;
          }
          var shop = inn(this.state);
          switch (goal.focus) {
            case '招客铃':
              return this.bottom.bellTarget;
            case '全部上菜':
              return shop.orders.length ? this.serviceEntrance.trayTarget : this.bottom.bellTarget;
            case '加盖客房':
              return this.rooms.addTarget;
            case '客房':
              {
                if (goal.id === 'collect_fee') {
                  var _ref5;
                  var leaf = shop.leaves[0];
                  var guestRoom = shop.rooms.findIndex(function (room) {
                    return room.guest;
                  });
                  return (_ref5 = leaf && this.fx.leafTarget(leaf.id)) != null ? _ref5 : guestRoom >= 0 ? this.rooms.target(guestRoom) : this.bottom.bellTarget;
                }
                var best = shop.rooms.reduce(function (index, room, i) {
                  return room.level > shop.rooms[index].level ? i : index;
                }, 0);
                return this.rooms.target(best);
              }
            case '开席':
              return this.serviceEntrance.openTarget;
            case '礼袋':
              return this.lobbyExtras.bag;
            case '客栈等级':
              return this.top.levelTarget;
            case '展示位':
              {
                var _goal$route;
                var _slot = this.state.shelf.indexOf(null);
                return ((_goal$route = goal.route) == null ? void 0 : _goal$route.kind) === 'keepsakeSlot' && _slot >= 0 ? this.lobbyExtras.slotTarget(_slot) : undefined;
              }
          }
        };
        _proto.featureTarget = function featureTarget(feature) {
          switch (feature) {
            case 'service':
              return this.serviceEntrance.openTarget;
            case 'bags':
              return this.lobbyExtras.bag;
            case 'staff':
              return this.bottom.target('staff');
            case 'weather':
              return this.top.weatherTarget;
            case 'daily':
              return this.top.dailyTarget;
            case 'featured':
              return this.lobbyExtras.featuredTarget;
            case 'boost':
              return this.bottom.target('boost');
            case 'keepsakes':
              return this.lobbyExtras.slotTarget(1);
            case 'landmarks':
              return this.bottom.target('build');
            case 'board':
              return this.lobbyExtras.rankingTarget;
          }
        };
        _proto.syncGoals = function syncGoals(suspended) {
          var _this$focus,
            _this9 = this;
          var view = goalView(this.state);
          var current = view.current;
          var time = this.animationTime;
          var lobby = !this.panels.current && !this.counterOpen && !suspended;
          this.goals.sync(view, time, !suspended && !this.panels.current);
          if (lobby) {
            for (var _iterator2 = _createForOfIteratorHelperLoose(this.pendingReveals.splice(0)), _step2; !(_step2 = _iterator2()).done;) {
              var feature = _step2.value;
              var _target = this.featureTarget(feature);
              Tween.stopAllByTarget(_target);
              _target.setScale(0.78, 0.78, 1);
              tween(_target).to(0.18, {
                scale: new Vec3(1.1, 1.1, 1)
              }, {
                easing: 'quadOut'
              }).to(0.14, {
                scale: Vec3.ONE
              }).start();
              this.reveals.set(feature, time + 1.25);
            }
          }
          var target = current && !current.claimable && !suspended ? this.goalTarget(current) : undefined;
          var focused = target && (current == null ? void 0 : current.id) === ((_this$focus = this.focus) == null ? void 0 : _this$focus.id) && time < this.focus.until;
          this.focusName = focused && target.activeInHierarchy ? target.name : null;
          var highlights = this.focusName && target ? [target] : [];
          for (var _iterator3 = _createForOfIteratorHelperLoose(this.reveals), _step3; !(_step3 = _iterator3()).done;) {
            var _step3$value = _step3.value,
              _feature = _step3$value[0],
              until = _step3$value[1];
            if (time >= until) this.reveals["delete"](_feature);else if (lobby) highlights.push(this.featureTarget(_feature));
          }
          var early = (current == null ? void 0 : current.id) === 'ring_guest' || (current == null ? void 0 : current.id) === 'serve_order' || (current == null ? void 0 : current.id) === 'collect_fee';
          var idle = time - this.lastActivity;
          var hint;
          if (lobby && !focused && target && early && idle >= 10 && idle < 14) {
            if (current.id === 'ring_guest') hint = '摇摇铃，招呼客人吧！';else if (current.id === 'serve_order') hint = inn(this.state).orders.length ? '点托盘，给住客上菜。' : '摇铃招客，就有机会来单。';else hint = inn(this.state).leaves.length ? '点一下叶钱，收下房费。' : '客人退房时就会付房费。';
          }
          var bubble = hint && target ? {
            text: hint,
            target: target
          } : undefined;
          if (this.top.aromaTarget.activeInHierarchy) {
            this.queueNotice(AROMA_NOTICE_KEY, '加成结束后，客栈继续营业', function () {
              return _this9.top.aromaTarget;
            });
          }
          // 一次性说明优先于闲置提示，真正在大堂显示出来才记为看过。
          var notice = this.notice;
          var noticeTarget = lobby && notice ? notice.target() : undefined;
          if (notice && lobby && notice.until === undefined) {
            if (noticeTarget != null && noticeTarget.activeInHierarchy) {
              notice.until = time + NOTICE_SECONDS;
              this.seenNotices.add(notice.key);
              this.platform.storage.set(notice.key, 'true');
            } else this.notice = undefined; // 目标已消失（如加成到期），下次再出现时重新排队。
          }

          if ((notice == null ? void 0 : notice.until) !== undefined && time >= notice.until) this.notice = undefined;else if ((notice == null ? void 0 : notice.until) !== undefined && noticeTarget) bubble = {
            text: notice.text,
            target: noticeTarget
          };
          this.guide.sync(highlights, bubble, time);
        };
        _proto.queueNotice = function queueNotice(key, text, target) {
          if (this.notice || this.seenNotices.has(key)) return;
          if (this.platform.storage.get(key) === 'true') {
            this.seenNotices.add(key);
            return;
          }
          this.notice = {
            key: key,
            text: text,
            target: target
          };
        };
        _proto.save = function save() {
          if (!this.platform.save(this.state, this.viewedDiscoveries, this.viewedKeepsakes)) return false;
          this.lastSave = this.currentTime();
          this.uploadBoardScores();
          return true;
        };
        _proto.uploadBoardScores = function uploadBoardScores(flush) {
          if (flush === void 0) {
            flush = false;
          }
          if (this.platform.hasSocialBoard) {
            this.platform.uploadScores(_extends({}, boardScores(this.state), {
              title: innTitle(this.state)
            }), flush);
          }
        };
        _proto.onHide = function onHide() {
          var _this$panels2;
          if (this.hidden) return;
          (_this$panels2 = this.panels) == null || _this$panels2.cancelTouches();
          this.audio.setHidden(true);
          if (this.screen === 'main') {
            if (!this.offline) this.step(this.currentTime());
            this.save();
            this.uploadBoardScores(true);
          }
          this.hidden = true;
        };
        _proto.onShow = function onShow() {
          if (!this.hidden) return;
          this.hidden = false;
          this.audio.setHidden(false);
          this.resize();
          if (this.screen === 'main') this.resume();
        };
        _proto.resume = function resume() {
          // 保留已展示的报价，广告或系统弹窗导致的前后台切换也不会换掉它。
          if (this.offline) {
            this.refreshOfflineDay();
            this.render();
            return;
          }
          if (this.setCurrentDay()) this.save();
          var openedAt = this.currentTime();
          var seconds = openedAt - this.state.nowSec;
          var amount = offlineIncome(this.state, seconds);
          if (amount >= 1) {
            this.offlineAdUnavailable = false;
            this.panels.enqueue({
              name: 'offline',
              quote: this.previewOffline(openedAt)
            });
            this.render();
          } else {
            // 没有离线收益时继续在线会话，保留读档时尚未到期的订单。
            this.step(openedAt);
          }
        };
        _proto.previewOffline = function previewOffline(openedAt) {
          // 先用快照生成速报，领取时才写回真实状态。
          var _claimOffline = claimOffline(JSON.parse(JSON.stringify(this.state)), openedAt),
            amount = _claimOffline.amount,
            report = _claimOffline.report;
          return {
            openedAt: openedAt,
            amount: amount,
            report: report
          };
        };
        _proto.refreshOfflineDay = function refreshOfflineDay() {
          if (!this.setCurrentDay()) return;
          var quote = this.offline;
          if (quote) Object.assign(quote, this.previewOffline(quote.openedAt));
          this.save();
        };
        _proto.openSettings = function openSettings() {
          if (this.panels.current || this.counterOpen || this.screen === 'main' && !this.canPlay()) return;
          this.feedbackUnavailable = false;
          this.openPanel({
            name: 'settings'
          });
        };
        _proto.openPanel = function openPanel(panel) {
          this.panels.open(panel);
          if (this.screen === 'main' && panel.name === 'dex' && (this.viewedDiscoveries < this.state.discovered.length || this.viewedKeepsakes < this.state.keepsakes.length)) {
            this.viewedDiscoveries = this.state.discovered.length;
            this.viewedKeepsakes = this.state.keepsakes.length;
            this.save();
          }
          this.render();
        };
        _proto.openFromMain = function openFromMain(panel) {
          if (!this.panels.current && !this.counterOpen && this.canPlay()) this.openPanel(panel);
        };
        _proto.closePanel = function closePanel() {
          if (this.panels.name === 'board') this.closeSocialBoard();
          this.panels.close();
          this.render();
        };
        _proto.openLaunchedGroupBoard = function openLaunchedGroupBoard() {
          if (!this.platform.hasSocialBoard || !this.canPlay() || this.counterOpen || this.reportAt !== undefined || this.panels.current) return;
          var ticket = this.platform.launchTicket();
          if (!ticket) return;
          this.groupTicket = ticket;
          this.openPanel({
            name: 'board',
            kind: 'dex',
            source: 'npc'
          });
          this.selectBoard('dex', 'group');
        };
        _proto.selectBoard = function selectBoard(kind, source) {
          var previous = this.panels.current;
          if ((previous == null ? void 0 : previous.name) !== 'board' || !this.canPlay()) return;
          if (kind === previous.kind && source === previous.source) return;
          if (source === 'npc') {
            this.closeSocialBoard();
            this.openPanel({
              name: 'board',
              kind: kind,
              source: source
            });
            return;
          }
          if (!this.platform.hasSocialBoard || source === 'group' && !this.groupTicket || this.boardRequest) return;
          var fallback = previous.source === 'npc' ? previous : {
            name: 'board',
            kind: kind,
            source: 'npc'
          };
          if (fallback !== previous) this.openPanel(fallback);
          this.requestSocialBoard({
            name: 'board',
            kind: kind,
            source: source,
            title: innTitle(this.state)
          }, fallback);
        };
        _proto.requestSocialBoard = function requestSocialBoard(entry, previous) {
          var _this10 = this;
          var source = entry.source,
            kind = entry.kind;
          if (source === 'npc') return;
          this.boardRequest = entry;
          this.uploadBoardScores();
          void this.platform.openBoard(kind, source, source === 'group' ? this.groupTicket : undefined, function () {
            if (!isValid(_this10, true) || _this10.boardRequest !== entry || _this10.panels.current !== previous) return false;
            _this10.activeSocialBoard = entry;
            _this10.openPanel(entry);
            return true;
          }).then(function (opened) {
            if (!isValid(_this10, true) || _this10.boardRequest !== entry) return;
            _this10.boardRequest = undefined;
            var current = _this10.panels.current;
            if (!opened && (current === previous || current === entry)) {
              _this10.openPanel({
                name: 'board',
                kind: kind,
                source: 'npc',
                notice: '同意隐私指引后才能看好友榜'
              });
            }
          });
        };
        _proto.closeSocialBoard = function closeSocialBoard() {
          this.boardRequest = undefined;
          this.activeSocialBoard = undefined;
          this.platform.closeBoard();
        };
        _proto.mainAction = function mainAction(action) {
          var _this11 = this;
          if (this.panels.current || this.counterOpen || !this.canPlay()) return;
          if ((action === 'staff' || action === 'boost') && !unlocked(this.state, action)) return;
          if (action === 'boost') {
            this.requestOnlineReward('boost', function (now) {
              var events = startBoost(_this11.state, now);
              _this11.audio.play('boost');
              return events;
            });
          } else this.openPanel({
            name: action
          });
        };
        _proto.selectRoom = function selectRoom(index) {
          if (this.panels.current || this.counterOpen || !this.canPlay()) return;
          var _inn = inn(this.state),
            rooms = _inn.rooms;
          if (index < rooms.length) this.openPanel({
            name: 'room',
            index: index
          });else if (index === rooms.length) {
            var offer = listOffers(this.state).find(function (item) {
              return item.action.type === 'addRoom';
            });
            if (offer && this.state.coins >= offer.price) this.openPanel({
              name: 'purchase',
              action: offer.action
            });
          }
        };
        _proto.canPlay = function canPlay() {
          return this.screen === 'main' && !this.hidden && !this.offline && !this.rewardBusy;
        };
        _proto.purchase = function purchase(action) {
          if (!this.canPlay()) return {
            ok: false,
            reason: 'unavailable'
          };
          this.step(this.currentTime());
          var result = buy(this.state, action);
          if (result.ok) {
            var _result$events;
            if (this.panels.name === 'room') this.panels.close();
            this.audio.play('buy');
            this.play((_result$events = result.events) != null ? _result$events : []);
            this.save();
          }
          return result;
        };
        _proto.openCounter = function openCounter() {
          if (this.panels.current || this.counterOpen || !this.canPlay()) {
            this.recordActionBlock('startService', 'guarded');
            return;
          }
          this.counterRecovery = undefined;
          this.step(this.currentTime());
          if (this.reportAt !== undefined) {
            this.openServiceReport();
            return;
          }
          if (this.state.service.active) {
            this.counter.reset();
            this.counterOpen = true;
            this.render();
            return;
          }
          this.counter.reset();
          var result = performAction(this.state, {
            type: 'startService'
          }, this.state.nowSec);
          this.counterOpen = result.type === 'startService' && result.ok;
          this.play(result.events);
          if (result.type === 'startService' && result.ok) this.save();else this.recordActionBlock('startService', result.type === 'startService' ? result.reason : 'invalidTime');
        };
        _proto.closeCounter = function closeCounter() {
          // 最后一盘已提交后必须先展示成绩单，不能用返回键跳过收尾。
          if (this.reportAt !== undefined) return;
          this.counterOpen = false;
          this.render();
        };
        _proto.openFromLobbyReport = function openFromLobbyReport() {
          if (!this.panels.current && !this.counterOpen && this.canPlay()) this.openServiceReport();
        };
        _proto.openServiceReport = function openServiceReport() {
          var report = lastServiceReport(this.state);
          if (!report) return;
          this.counterOpen = false;
          this.reportAt = undefined;
          this.openPanel({
            name: 'serviceReport',
            report: report
          });
        };
        _proto.retryCounterClose = function retryCounterClose(startedAt) {
          if (this.counterRecovery && this.counterRecovery.startedAt === startedAt) return;
          this.counterRecovery = {
            startedAt: startedAt,
            at: this.animationTime + 0.15
          };
        };
        _proto.finishCounterRecovery = function finishCounterRecovery() {
          var recovery = this.counterRecovery;
          this.counterRecovery = undefined;
          if (!recovery || !this.counterOpen) return;
          var before = this.state.service.active;
          if (before && before.startedAt !== recovery.startedAt) return;
          this.step(this.currentTime());
          var active = this.state.service.active;
          if (active != null && active.seats.some(Boolean)) return;
          var report = lastServiceReport(this.state);
          if (!active && recovery.startedAt !== undefined && (report == null ? void 0 : report.startedAt) === recovery.startedAt) {
            var _this$reportAt;
            (_this$reportAt = this.reportAt) != null ? _this$reportAt : this.reportAt = this.animationTime + (report.gratitude ? 2.6 : 2.15);
            return;
          }
          this.counterOpen = false;
          this.panels.announce('这一席正在收尾，请从开席入口继续');
          this.render();
        };
        _proto.playAction = function playAction(action) {
          if (this.panels.current || !this.canPlay() || this.counterOpen !== (action.type === 'serveCounter')) {
            this.recordActionBlock(action.type, 'guarded');
            if (action.type === 'serveCounter') this.counter.rejectServe();
            return;
          }
          this.step(this.currentTime());
          if (action.type === 'serveCounter' && !this.state.service.active) {
            this.counter.rejectServe();
            this.recordActionBlock(action.type, 'noService');
            return;
          }
          var result = performAction(this.state, action, this.state.nowSec);
          if (result.type === 'invalidTime') {
            if (action.type === 'serveCounter') this.counter.rejectServe();
            this.recordActionBlock(action.type, 'invalidTime');
          } else if (result.type === 'serveCounter') {
            if (!result.ok) {
              this.counter.rejectServe();
              this.recordActionBlock(result.type, result.reason);
            } else this.counter.served(this.state, result.serving.seat);
          }
          this.play(result.events, undefined, action.type === 'serveAll');
          if (result.events.length) this.save();
        };
        _proto.recordActionBlock = function recordActionBlock(action, reason) {
          var _this$panels$name, _this$panels3, _this$reportAt2, _this$counter$debugSt, _this$counter, _this$state, _this$panels4, _this$panels5;
          var guard = {
            screen: this.screen,
            panel: (_this$panels$name = (_this$panels3 = this.panels) == null ? void 0 : _this$panels3.name) != null ? _this$panels$name : 'none',
            hidden: this.hidden,
            rewardBusy: this.rewardBusy,
            offline: !!this.offline,
            reportAt: (_this$reportAt2 = this.reportAt) != null ? _this$reportAt2 : null,
            canPlay: this.canPlay(),
            counterOpen: this.counterOpen,
            servingLocked: (_this$counter$debugSt = (_this$counter = this.counter) == null ? void 0 : _this$counter.debugState().servingLocked) != null ? _this$counter$debugSt : false,
            serviceActive: !!((_this$state = this.state) != null && _this$state.service.active)
          };
          var entry = {
            action: action,
            reason: reason,
            guard: guard
          };
          this.actionBlocks.push(entry);
          if (this.actionBlocks.length > 10) this.actionBlocks.shift();
          console.warn('[yokai] action blocked', entry);
          if (action === 'serveCounter') this.counter.showHint(this.counterHint(reason), this.animationTime);
          if (action === 'startService') (_this$panels4 = this.panels) == null || _this$panels4.announce(this.startServiceHint(reason));
          if (action !== 'serveCounter' && action !== 'startService') (_this$panels5 = this.panels) == null || _this$panels5.announce(this.actionHint(action, reason));
        };
        _proto.counterHint = function counterHint(reason) {
          switch (reason) {
            case 'emptySeat':
              return '这位客人已经吃好了';
            case 'lockedDish':
              return '先选已解锁的主菜';
            case 'lockedTopping':
              return '先选已解锁的加料';
            case 'noService':
              return '这一席正在收尾';
            case 'locked':
              return '开席功能尚未解锁';
            default:
              return '现在还不能端上这道菜';
          }
        };
        _proto.startServiceHint = function startServiceHint(reason) {
          switch (reason) {
            case 'noTicket':
              return '没有开席券，人气攒满会自动补一张';
            case 'noGuests':
              return '先接待几位客人，再来开席吧';
            case 'locked':
              return '开席功能尚未解锁';
            default:
              return '现在还不能开席';
          }
        };
        _proto.actionHint = function actionHint(action, reason) {
          if (reason === 'invalidTime') return '请稍后再试';
          switch (action) {
            case 'serveAll':
              return '现在没有可端的料理';
            case 'ringBell':
              return '现在还不能摇铃';
            case 'claimGoal':
              return '这个目标暂时还不能领取';
            default:
              return '现在还不能操作';
          }
        };
        _proto.tapOrder = function tapOrder(id) {
          if (this.panels.current || !this.canPlay()) return;
          this.step(this.currentTime());
          var events = serveOrder(this.state, id, this.state.nowSec);
          this.play(events);
          if (events.some(function (event) {
            return event.type === 'orderServed';
          })) this.save();
        };
        _proto.tapLeaf = function tapLeaf(id) {
          if (this.panels.current || !this.canPlay()) return;
          var now = this.currentTime();
          this.step(now);
          var leaf = inn(this.state).leaves.find(function (item) {
            return item.id === id;
          });
          if (!leaf || now > leaf.expiresAt) return;
          this.play(exposeLeaf(this.state, id, this.state.nowSec), id);
          this.save();
        };
        _proto.tapBag = function tapBag() {
          if (this.panels.current || this.counterOpen || !this.canPlay() || !unlocked(this.state, 'bags') || !this.state.bags) return;
          this.step(this.currentTime());
          var events = openBag(this.state, this.state.nowSec);
          this.play(events);
          if (events.some(function (event) {
            return event.type === 'bagOpened';
          })) this.save();
        };
        _proto.updateKeepsake = function updateKeepsake(slot, id) {
          var panel = this.panels.current;
          if ((panel == null ? void 0 : panel.name) !== 'keepsakes' || panel.slot !== slot || !this.canPlay()) return;
          this.step(this.currentTime());
          if (!equipKeepsake(this.state, slot, id).ok) return;
          this.save();
          this.render();
        };
        _proto.toggleFeatured = function toggleFeatured(id) {
          if (this.panels.name !== 'kitchen' || !this.canPlay()) return;
          this.step(this.currentTime());
          var current = this.state.featured;
          var featured = current.includes(id) ? current.filter(function (dish) {
            return dish !== id;
          }) : [].concat(current, [id]);
          if (!setFeatured(this.state, featured).ok) return;
          this.save();
          this.render();
        };
        _proto.requestOffline = function requestOffline(doubled) {
          var _this12 = this;
          var quote = this.offline;
          if (!quote || this.panels.name !== 'offline' || this.rewardBusy) return;
          this.refreshOfflineDay();
          if (doubled) {
            if (!adStatus(this.state, 'offline_double', quote.openedAt).available) {
              this.render();
              return;
            }
            this.offlineAdUnavailable = false;
            void this.reward('offline_double', function () {
              return _this12.collectOffline(quote, true);
            });
          } else this.collectOffline(quote, false);
        };
        _proto.collectOffline = function collectOffline(quote, doubled) {
          if (this.offline !== quote || this.panels.name !== 'offline') return;
          this.refreshOfflineDay();
          var _claimOffline2 = claimOffline(this.state, quote.openedAt, doubled),
            amount = _claimOffline2.amount,
            events = _claimOffline2.events;
          this.panels.close();
          this.onlineSince = this.currentTime();
          this.fx.summarize(amount);
          this.play(events);
          this.save();
        };
        _proto.collectDaily = function collectDaily() {
          if (this.panels.name !== 'daily' || !this.canPlay()) return;
          this.step(this.currentTime());
          if (!dailyReady(this.state.daily)) return;
          var events = claimDaily(this.state, this.state.nowSec);
          if (events.some(function (event) {
            return event.type === 'dailyClaimed';
          })) this.panels.close();
          this.play(events);
          this.save();
        };
        _proto.inviteGuest = function inviteGuest(id) {
          var _this13 = this;
          var eligible = function eligible() {
            return _this13.state.invitation === null && invitationCandidates(_this13.state).includes(id);
          };
          if (!eligible()) return;
          this.requestOnlineReward('invitation', function (now) {
            return eligible() ? sendInvitation(_this13.state, id, now) : [];
          });
        };
        _proto.tradeWithPeddler = function tradeWithPeddler(until) {
          var _this14 = this;
          var present = function present(now) {
            return _this14.state.peddler.until === until && now < until;
          };
          if (!present(this.currentTime())) return;
          this.requestOnlineReward('peddler', function (now) {
            if (!present(now)) return [];
            var events = acceptPeddler(_this14.state, now);
            if (events.some(function (event) {
              return event.type === 'peddlerRewarded';
            }) && _this14.panels.name === 'peddler') _this14.panels.close();
            return events;
          });
        };
        _proto.requestOnlineReward = function requestOnlineReward(placement, apply) {
          var _this15 = this;
          if (!this.canPlay()) return;
          this.step(this.currentTime());
          if (!adStatus(this.state, placement, this.state.nowSec).available) return;
          void this.reward(placement, function () {
            // 微信可能在恢复前返回播放结果。等恢复营业后再校验时点和广告配额。
            _this15.pendingOnlineReward = function (now) {
              return adStatus(_this15.state, placement, now).available ? apply(now) : [];
            };
            if (_this15.canPlay()) _this15.step(_this15.currentTime());
          });
        };
        _proto.reward = /*#__PURE__*/function () {
          var _reward = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee2(placement, earned) {
            var session, completed;
            return _regeneratorRuntime().wrap(function _callee2$(_context2) {
              while (1) switch (_context2.prev = _context2.next) {
                case 0:
                  if (!this.rewardBusy) {
                    _context2.next = 2;
                    break;
                  }
                  return _context2.abrupt("return");
                case 2:
                  session = this.session;
                  this.rewardBusy = true;
                  this.render();
                  completed = false;
                  _context2.prev = 6;
                  _context2.next = 9;
                  return this.platform.ads.show(placement);
                case 9:
                  completed = _context2.sent;
                  _context2.next = 15;
                  break;
                case 12:
                  _context2.prev = 12;
                  _context2.t0 = _context2["catch"](6);
                  console.warn('激励视频播放失败', _context2.t0);
                case 15:
                  _context2.prev = 15;
                  if (this.session === session) this.rewardBusy = false;
                  return _context2.finish(15);
                case 18:
                  if (!(!isValid(this, true) || this.session !== session)) {
                    _context2.next = 20;
                    break;
                  }
                  return _context2.abrupt("return");
                case 20:
                  if (completed) earned();
                  this.render();
                case 22:
                case "end":
                  return _context2.stop();
              }
            }, _callee2, this, [[6, 12, 15, 18]]);
          }));
          function reward(_x3, _x4) {
            return _reward.apply(this, arguments);
          }
          return reward;
        }();
        _proto.installDebug = function installDebug() {
          var _this16 = this;
          var pageCenter = function pageCenter(box) {
            return worldToPage(_this16.camera, box.convertToWorldSpaceAR(new Vec3((0.5 - box.anchorX) * box.width, (0.5 - box.anchorY) * box.height)));
          };
          var button = function button(key) {
            var _this16$bottom;
            var node = (_this16$bottom = _this16.bottom) == null ? void 0 : _this16$bottom.target(key);
            return node != null && node.activeInHierarchy ? pageCenter(node.getComponent(UITransform)) : [0, 0];
          };
          var pageTargets = function pageTargets(targets) {
            return targets.map(function (_ref6) {
              var id = _ref6.id,
                node = _ref6.node;
              return {
                id: id,
                at: pageCenter(node.getComponent(UITransform))
              };
            });
          };
          this.hooks = {
            state: function state() {
              return JSON.parse(JSON.stringify(_this16.state));
            },
            advance: function advance(seconds) {
              if (!Number.isFinite(seconds) || seconds < 0) return;
              _this16.platform.advanceClock(seconds);
              if (_this16.screen !== 'main' || _this16.hidden) return;
              if (_this16.offline) {
                _this16.refreshOfflineDay();
                _this16.render();
              } else _this16.step(_this16.currentTime());
            },
            away: function away(seconds) {
              if (_this16.screen !== 'main' || !Number.isFinite(seconds) || seconds < 0) return;
              if (!_this16.offline && !_this16.hidden) _this16.step(_this16.currentTime());
              _this16.save();
              _this16.platform.advanceClock(seconds);
              _this16.hidden = false;
              _this16.resume();
            },
            addCoins: function addCoins(amount) {
              if (_this16.screen !== 'main') return;
              var balance = _this16.state.coins + amount;
              if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(balance) || balance < 0) return;
              _this16.state.coins = balance;
              _this16.save();
              _this16.render();
            },
            buy: function buy(action) {
              return _this16.purchase(action);
            },
            events: this.eventLog,
            reset: function reset() {
              return _this16.reset();
            },
            slots: function slots() {
              return {
                active: _this16.platform.activeSlot,
                slots: _this16.platform.slots()
              };
            },
            switchSlot: function switchSlot(slot) {
              return _this16.changeSlot(slot, 'switch');
            },
            newSlot: function newSlot(slot) {
              return _this16.changeSlot(slot, 'new');
            },
            deleteSlot: function deleteSlot(slot) {
              return _this16.deleteSlot(slot);
            },
            renameInn: function renameInn(name) {
              return _this16.renameInn(name);
            },
            start: function start() {
              return _this16.startFromTitle();
            },
            privacy: function privacy() {
              return _this16.platform.privacy.accepted;
            },
            font: function font() {
              var _this16$layout;
              var font = (_this16$layout = _this16.layout) == null ? void 0 : _this16$layout.font;
              return font ? {
                name: font.name,
                bitmap: font instanceof BitmapFont
              } : null;
            },
            labels: function labels() {
              return _this16.node.getComponentsInChildren(Label).filter(function (label) {
                return label.enabledInHierarchy && label.string;
              }).map(function (label) {
                return label.string;
              });
            },
            music: function music() {
              return _this16.audio.debugMusic();
            },
            seekMusic: function seekMusic(seconds) {
              return _this16.audio.seekMusic(seconds);
            },
            unlockAll: function unlockAll() {
              if (_this16.screen !== 'main') return;
              unlockAllFeatures(_this16.state);
              _this16.save();
              _this16.render();
            },
            goal: function goal() {
              return goalView(_this16.state);
            },
            board: function board$1(kind) {
              if (kind === void 0) {
                kind = 'dex';
              }
              return board(_this16.state, kind);
            },
            boardScores: function boardScores$1() {
              return boardScores(_this16.state);
            },
            discoverForTest: function discoverForTest(count) {
              var _this16$state$discove;
              if (_this16.screen !== 'main' || !Number.isSafeInteger(count) || count > YOKAI.length || count <= _this16.state.discovered.length) return;
              var unseen = YOKAI.filter(function (guest) {
                return !_this16.state.discovered.includes(guest.id);
              });
              (_this16$state$discove = _this16.state.discovered).push.apply(_this16$state$discove, unseen.slice(0, count - _this16.state.discovered.length).map(function (guest) {
                return guest.id;
              }));
              var events = [];
              settleBoard(_this16.state, events);
              _this16.play(events);
              _this16.save();
            },
            claimGoal: function claimGoal() {
              return _this16.claimCurrentGoal();
            },
            nodes: function nodes(withBounds) {
              if (withBounds === void 0) {
                withBounds = false;
              }
              var found = [];
              var walk = function walk(node) {
                var _node$parent$name, _node$parent;
                if (!node.activeInHierarchy) return;
                var item = {
                  name: node.name,
                  parent: (_node$parent$name = (_node$parent = node.parent) == null ? void 0 : _node$parent.name) != null ? _node$parent$name : null
                };
                if (withBounds) {
                  var label = node.getComponent(Label);
                  if (label || node.getComponent(Button)) {
                    var box = node.getComponent(UITransform);
                    var x = -box.anchorX * box.width;
                    var y = -box.anchorY * box.height;
                    var _worldToPage = worldToPage(_this16.camera, box.convertToWorldSpaceAR(new Vec3(x, y))),
                      left = _worldToPage[0],
                      bottom = _worldToPage[1];
                    var _worldToPage2 = worldToPage(_this16.camera, box.convertToWorldSpaceAR(new Vec3(x + box.width, y + box.height))),
                      right = _worldToPage2[0],
                      top = _worldToPage2[1];
                    item.bounds = [left, top, right, bottom];
                    item.text = label == null ? void 0 : label.string;
                  }
                }
                found.push(item);
                node.children.forEach(walk);
              };
              walk(_this16.stage);
              return found;
            },
            ui: function ui() {
              var _this16$panels, _this16$offline$opene, _this16$offline, _this16$counter$debug, _this16$counter, _this16$layout$innNam, _this16$layout2, _this16$panels$banner, _this16$panels2, _this16$lobbyExtras, _this16$panels$name, _this16$panels3, _panel$preview, _this16$weather$visib, _this16$weather, _this16$landmarks$vis, _this16$landmarks, _this16$reportAt, _this16$lobby$lit, _this16$lobby;
              var panel = (_this16$panels = _this16.panels) == null ? void 0 : _this16$panels.current;
              var weather = _this16.screen === 'main' ? currentWeather(_this16.state, (_this16$offline$opene = (_this16$offline = _this16.offline) == null ? void 0 : _this16$offline.openedAt) != null ? _this16$offline$opene : _this16.currentTime()) : null;
              var field = (panel == null ? void 0 : panel.name) === 'rename' ? _this16.stage.getComponentsInChildren(EditBox).find(function (edit) {
                return edit.enabledInHierarchy;
              }) : undefined;
              var counter = (_this16$counter$debug = (_this16$counter = _this16.counter) == null ? void 0 : _this16$counter.debugState()) != null ? _this16$counter$debug : {
                currentSeat: 0,
                dishId: null,
                toppingId: null,
                servingLocked: false
              };
              return _extends({
                screen: _this16.screen,
                privacyVersion: _this16.platform.privacy.version,
                privacyUpdated: _this16.platform.privacy.updated,
                innName: innName(_this16.state),
                slot: _this16.platform.activeSlot,
                innNameInput: field ? pageCenter(field.node.getComponent(UITransform)) : null,
                innNameSystemFont: (_this16$layout$innNam = (_this16$layout2 = _this16.layout) == null ? void 0 : _this16$layout2.innNameSystemFont) != null ? _this16$layout$innNam : false,
                bannerVisible: (_this16$panels$banner = (_this16$panels2 = _this16.panels) == null ? void 0 : _this16$panels2.bannerVisible) != null ? _this16$panels$banner : false,
                build: button('build'),
                staff: button('staff'),
                kitchen: button('kitchen'),
                dex: button('dex'),
                boost: button('boost'),
                bag: (_this16$lobbyExtras = _this16.lobbyExtras) != null && _this16$lobbyExtras.bag.activeInHierarchy ? pageCenter(_this16.lobbyExtras.bag.getComponent(UITransform)) : null,
                panel: (_this16$panels$name = (_this16$panels3 = _this16.panels) == null ? void 0 : _this16$panels3.name) != null ? _this16$panels$name : 'none',
                board: (panel == null ? void 0 : panel.name) === 'board' ? {
                  kind: panel.kind,
                  source: panel.source
                } : null,
                leaves: _this16.screen === 'main' ? pageTargets(_this16.fx.leafTargets()) : [],
                orders: _this16.screen === 'main' ? pageTargets(_this16.orders.targets()) : [],
                weather: weather,
                weatherPreview: (panel == null ? void 0 : panel.name) === 'weather' ? (_panel$preview = panel.preview) != null ? _panel$preview : weather : null,
                weatherEffects: (_this16$weather$visib = (_this16$weather = _this16.weather) == null ? void 0 : _this16$weather.visible) != null ? _this16$weather$visib : false,
                landmarks: (_this16$landmarks$vis = (_this16$landmarks = _this16.landmarks) == null ? void 0 : _this16$landmarks.visible) != null ? _this16$landmarks$vis : [],
                hidden: _this16.hidden,
                rewardBusy: _this16.rewardBusy,
                offline: !!_this16.offline,
                reportAt: (_this16$reportAt = _this16.reportAt) != null ? _this16$reportAt : null,
                counterOpen: _this16.counterOpen
              }, counter, {
                actionBlocks: _this16.actionBlocks.map(function (entry) {
                  return _extends({}, entry, {
                    guard: _extends({}, entry.guard)
                  });
                }),
                lanternsLit: (_this16$lobby$lit = (_this16$lobby = _this16.lobby) == null ? void 0 : _this16$lobby.lit) != null ? _this16$lobby$lit : false,
                goalFocus: _this16.focusName
              });
            },
            buttons: function buttons() {
              var found = [];
              var walk = function walk(node) {
                if (!node.activeInHierarchy) return;
                var button = node.getComponent(Button);
                var box = node.getComponent(UITransform);
                if (button && button.enabledInHierarchy && box) {
                  var _node$parent$name2, _node$parent2;
                  var text = node.getComponentsInChildren(Label).map(function (label) {
                    return label.string;
                  }).filter(Boolean).join(' ');
                  found.push({
                    name: node.name,
                    parent: (_node$parent$name2 = (_node$parent2 = node.parent) == null ? void 0 : _node$parent2.name) != null ? _node$parent$name2 : null,
                    text: text,
                    interactable: button.interactable,
                    at: pageCenter(box)
                  });
                }
                node.children.forEach(walk);
              };
              walk(_this16.node);
              return found;
            }
          };
          browser.__yokai = this.hooks;
        };
        _proto.reset = function reset() {
          if (this.screen === 'loading') {
            this.resetOnBoot = true;
            return;
          }
          if (this.platform.clearSave()) this.replaceSession(false);
        };
        _proto.requestName = function requestName() {
          var origin = this.panels.current;
          if ((origin == null ? void 0 : origin.name) !== 'settings' && (origin == null ? void 0 : origin.name) !== 'board') return;
          if (this.screen !== 'main') return;
          this.pendingName = {
            fresh: false,
            origin: origin
          };
          if (this.state.service.active || this.reportAt !== undefined) this.closePanel();
          this.showPendingName();
        };
        _proto.showPendingName = function showPendingName() {
          if (!this.pendingName && !this.pendingRenameHint) return;
          if (!this.canPlay() || this.counterOpen || this.state.service.active || this.reportAt !== undefined) return;
          var current = this.panels.current;
          var pending = this.pendingName;
          if (pending && (!current || current === pending.origin)) {
            this.pendingName = undefined;
            if (!current && pending.origin) this.panels.open(pending.origin);
            this.openPanel({
              name: 'rename',
              fresh: pending.fresh
            });
          } else if (this.pendingRenameHint && !current) {
            this.pendingRenameHint = false;
            this.panels.announceText('可以在名宿榜或设置里给客栈改名了');
            this.platform.storage.set(RENAME_HINT_KEY, 'true');
          }
        };
        _proto.renameInn = function renameInn(raw) {
          if (this.screen === 'loading') throw new Error('客栈还在开门');
          var previous = this.state.innName;
          var result = setInnName(this.state, raw);
          if (result.ok) {
            var _this$panels6, _this$panels7, _this$panels8;
            if (!this.save()) {
              if (previous === undefined) delete this.state.innName;else this.state.innName = previous;
              throw new Error('名字没存好，请再试一次');
            }
            this.pendingName = undefined;
            this.pendingRenameHint = false;
            this.hasSave = true;
            if (this.screen === 'title') this.createTitle();
            if (((_this$panels6 = this.panels) == null ? void 0 : _this$panels6.name) === 'slots') this.openSlots();else if (((_this$panels7 = this.panels) == null ? void 0 : _this$panels7.name) === 'rename') this.closePanel();else this.render();
            (_this$panels8 = this.panels) == null || _this$panels8.announceName('客栈改名为【' + result.name + '】');
          }
          return result;
        };
        _proto.openSlots = function openSlots() {
          if (!this.canPlay()) return;
          this.openPanel({
            name: 'slots',
            slots: this.platform.slots()
          });
        };
        _proto.deleteSlot = function deleteSlot(slot) {
          var _this$panels9, _this$panels10;
          if (!this.platform.deleteSlot(slot)) return false;
          if (((_this$panels9 = this.panels) == null ? void 0 : _this$panels9.name) === 'slotConfirm') this.panels.close();
          if (((_this$panels10 = this.panels) == null ? void 0 : _this$panels10.name) === 'slots') this.openSlots();
          return true;
        };
        _proto.changeSlot = function changeSlot(slot, action) {
          if (this.screen !== 'main' || this.platform.activeSlot === slot) return false;
          var target = this.platform.slots().find(function (item) {
            return item.slot === slot;
          });
          if (!target || (action === 'new' ? !!target.summary : !target.summary)) return false;
          if (!this.save() || !this.platform.selectSlot(slot)) return false;
          // 损坏位交给正常读档流程报损并新开，健康存档不可被「新开」覆盖。
          this.replaceSession(true);
          return true;
        };
        _proto.replaceSession = function replaceSession(promptForName) {
          this.session++;
          this.platform.cancelRewardedAd();
          this.platform.resetBoard();
          this.boardRequest = undefined;
          this.activeSocialBoard = undefined;
          this.groupTicket = undefined;
          this.rewardBusy = false;
          this.offlineAdUnavailable = false;
          this.feedbackUnavailable = false;
          this.pendingOnlineReward = undefined;
          this.counterOpen = false;
          this.reportAt = undefined;
          this.counterRecovery = undefined;
          this.focus = undefined;
          this.notice = undefined;
          this.pendingName = undefined;
          this.pendingRenameHint = false;
          this.focusName = null;
          this.pendingReveals.length = 0;
          this.eventLog.length = 0;
          this.actionBlocks.length = 0;
          this.reveals.clear();
          this.animationTime = 0;
          this.audio.clearEffects();
          // 整棵营业界面随档换代，吧台、飘字、客人和按钮动画都只持有旧节点。
          var index = this.main.getSiblingIndex();
          this.main.walk(function (node) {
            return Tween.stopAllByTarget(node);
          });
          this.main.active = false;
          this.main.destroy();
          this.buildMain(this.layout, this.assets);
          this.main.setSiblingIndex(index);
          this.loadSlot();
          this.resize();
          this.enterMain(promptForName);
        };
        _createClass(GameRoot, [{
          key: "offline",
          get: function get() {
            var _this$panels11;
            var pending = (_this$panels11 = this.panels) == null ? void 0 : _this$panels11.pendingDialog;
            return (pending == null ? void 0 : pending.name) === 'offline' ? pending.quote : undefined;
          }
        }]);
        return GameRoot;
      }(Component)) || _class));
    }
  };
});

System.register("chunks:///_virtual/goals.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './bags.ts', './bonds2.ts', './dishes.ts', './goals2.ts', './staff2.ts', './economy.ts', './popularity.ts', './state.ts'], function (exports) {
  var _extends, _createForOfIteratorHelperLoose, LEVELS, BAGS, BOND_LEVELS, DISHES, GOALS, FEATURES, STAFF_IDS, credit, eligible, species, grantTickets, addPopularity, inn;
  return {
    setters: [function (module) {
      _extends = module.extends;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      LEVELS = module.LEVELS;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      BOND_LEVELS = module.BOND_LEVELS;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      GOALS = module.GOALS;
      FEATURES = module.FEATURES;
    }, function (module) {
      STAFF_IDS = module.STAFF_IDS;
    }, function (module) {
      credit = module.credit;
      eligible = module.eligible;
      species = module.species;
    }, function (module) {
      grantTickets = module.grantTickets;
      addPopularity = module.addPopularity;
    }, function (module) {
      inn = module.inn;
    }],
    execute: function () {
      exports({
        activeGoal: activeGoal,
        claimGoal: claimGoal,
        dexHint: dexHint,
        goalView: goalView,
        innProgress: innProgress,
        migrateGoals: migrateGoals,
        recordGoalEvent: recordGoalEvent,
        unlockAllFeatures: unlockAllFeatures,
        unlocked: unlocked
      });
      function currentGoal(state) {
        var completed = state.goals.completed;
        if (completed.length < GOALS.length) return GOALS.find(function (goal) {
          return !completed.includes(goal.id);
        });
      }
      function activeGoal(state) {
        var _currentGoal;
        return (_currentGoal = currentGoal(state)) == null ? void 0 : _currentGoal.id;
      }
      function unlocked(state, feature) {
        return state.features.includes(feature);
      }
      function unlockFeatures(state, features, events) {
        for (var _iterator = _createForOfIteratorHelperLoose(features), _step; !(_step = _iterator()).done;) {
          var feature = _step.value;
          if (unlocked(state, feature)) continue;
          state.features.push(feature);
          events.push({
            type: 'featureUnlocked',
            feature: feature,
            at: state.nowSec
          });
        }
      }
      function unlockAllFeatures(state) {
        var events = [];
        unlockFeatures(state, FEATURES, events);
        return events;
      }
      function goalProgress(state, id, migrating) {
        var _state$service$lastRe, _state$service$lastRe2, _state$service$active, _state$service$active2;
        if (migrating === void 0) {
          migrating = false;
        }
        switch (id) {
          case 'ring_guest':
            return migrating ? Number(state.discovered.length > 0 || Object.keys(state.firstVisitBonuses).length > 0 || state.inns.some(function (store) {
              return store.rooms.some(function (room) {
                return room.guest !== null;
              });
            })) : state.goals.count;
          case 'serve_order':
            return migrating ? Number(Object.values(state.bonds).some(function (bond) {
              return bond.favServed > 0;
            }) || state.daily.tasks.some(function (task) {
              return task.type === 'serve_order' && task.progress > 0;
            })) : state.goals.count;
          case 'collect_fee':
            return migrating ? Number(state.discovered.length > 0) : state.goals.count;
          case 'close_service':
            return migrating ? Number(state.service.lastReport !== null) : state.goals.count;
          case 'open_bag':
            return migrating ? Number(state.daily.tasks.some(function (task) {
              return task.type === 'open_bag' && task.progress > 0;
            })) : state.goals.count;
          case 'excellent_5':
            return migrating ? ((_state$service$lastRe = (_state$service$lastRe2 = state.service.lastReport) == null ? void 0 : _state$service$lastRe2.excellentCount) != null ? _state$service$lastRe : 0) + ((_state$service$active = (_state$service$active2 = state.service.active) == null ? void 0 : _state$service$active2.served.filter(function (serving) {
              return serving.rating === 'excellent';
            }).length) != null ? _state$service$active : 0) : state.goals.count;
          case 'third_room':
            return inn(state, 0).rooms.length;
          case 'cucumber_roll':
            return Number(state.dishes.cucumber_roll !== undefined);
          case 'hire_waiter':
            return Number(state.staff.waiter !== undefined);
          case 'dex_5':
          case 'dex_10':
          case 'dex_15':
          case 'dex_20':
            return state.discovered.length;
          case 'inn_2':
          case 'inn_4':
            return state.innLevel;
          case 'room_3':
            return Math.max.apply(Math, inn(state, 0).rooms.map(function (room) {
              return room.level;
            }));
          case 'bond_2':
            return Math.max.apply(Math, [0].concat(Object.values(state.bonds).map(function (bond) {
              return bond.level;
            })));
          case 'staff_2':
            return STAFF_IDS.filter(function (id) {
              return state.staff[id] !== undefined;
            }).length;
          case 'display_keepsake':
            return state.shelf.filter(function (id) {
              return id !== null;
            }).length;
          case 'build_landmark':
            return inn(state, 0).landmarks;
        }
      }
      function keepsakeRoute(state) {
        if (state.shelf.some(function (id) {
          return id !== null;
        })) return;
        if (state.keepsakes.length > 0) return {
          kind: 'keepsakeSlot'
        };
        var targetLevel = 4;
        var target = BOND_LEVELS[targetLevel - 1];
        var closest;
        var shortest = Infinity;
        for (var _iterator2 = _createForOfIteratorHelperLoose(state.discovered), _step2; !(_step2 = _iterator2()).done;) {
          var _bond$visits, _bond$favServed;
          var id = _step2.value;
          var bond = state.bonds[id];
          if (bond && bond.level >= targetLevel) continue;
          var distance = Math.max(0, target.visits - ((_bond$visits = bond == null ? void 0 : bond.visits) != null ? _bond$visits : 0)) / target.visits + Math.max(0, target.favServed - ((_bond$favServed = bond == null ? void 0 : bond.favServed) != null ? _bond$favServed : 0)) / target.favServed;
          if (distance < shortest) {
            shortest = distance;
            closest = id;
          }
        }
        if (closest !== undefined) return {
          kind: 'dex',
          yokaiId: closest
        };
      }
      function goalView(state) {
        var goal = currentGoal(state);
        var base = {
          completed: state.goals.completed.length,
          total: GOALS.length,
          done: goal === undefined
        };
        if (!goal) return _extends({}, base, {
          current: null
        });
        var progress = Math.min(goal.target, goalProgress(state, goal.id));
        var current = _extends({}, goal, {
          reward: _extends({}, goal.reward),
          unlocks: 'unlocks' in goal ? [].concat(goal.unlocks) : [],
          progress: progress,
          claimable: progress === goal.target
        });
        if (goal.id === 'display_keepsake') {
          current.detail = '熟客到 Lv.4 会送信物，摆到大堂展示位';
          var route = keepsakeRoute(state);
          if (route) current.route = route;
        }
        return _extends({}, base, {
          current: current
        });
      }
      function recordGoalEvent(state, event) {
        var goal = currentGoal(state);
        if (!goal || state.goals.count >= goal.target) return;
        switch (goal.id) {
          case 'ring_guest':
            if (event.type === 'bellRung' && event.advancedSec > 0) state.goals.bellPending = true;
            if (event.type === 'guestArrived' && state.goals.bellPending) {
              state.goals.count++;
              state.goals.bellPending = false;
            }
            break;
          case 'serve_order':
            if (event.type === 'orderServed') state.goals.count++;
            break;
          case 'collect_fee':
            if (event.type === 'guestPaid') state.goals.count++;
            break;
          case 'close_service':
            if (event.type === 'serviceClosed') state.goals.count++;
            break;
          case 'open_bag':
            if (event.type === 'bagOpened') state.goals.count++;
            break;
          case 'excellent_5':
            if (event.type === 'counterServed' && event.rating === 'excellent') state.goals.count++;
            break;
        }
      }
      function claimGoal(state, events) {
        var _goalView = goalView(state),
          current = _goalView.current;
        if (!current) return {
          ok: false,
          reason: 'completed'
        };
        if (!current.claimable) return {
          ok: false,
          reason: 'notReady'
        };
        var reward = {};
        var _current$reward = current.reward,
          coins = _current$reward.coins,
          bags = _current$reward.bags,
          tickets = _current$reward.tickets,
          popularity = _current$reward.popularity;
        if (coins) {
          credit(state, coins, state.nowSec, events);
          reward.coins = coins;
        }
        if (bags) {
          reward.bags = Math.min(bags, BAGS.max - state.bags);
          state.bags += reward.bags;
        }
        if (tickets) reward.tickets = grantTickets(state, tickets);
        if (popularity) {
          var _reward$tickets;
          var earned = addPopularity(state, popularity);
          reward.popularity = earned.popularity;
          if (earned.tickets) reward.tickets = ((_reward$tickets = reward.tickets) != null ? _reward$tickets : 0) + earned.tickets;
        }
        state.goals.completed.push(current.id);
        state.goals.count = 0;
        state.goals.bellPending = false;
        events.push({
          type: 'goalClaimed',
          goalId: current.id,
          reward: reward,
          at: state.nowSec
        });
        unlockFeatures(state, current.unlocks, events);
        return {
          ok: true,
          goalId: current.id,
          reward: reward
        };
      }
      function migrateGoals(state) {
        var completed = GOALS.filter(function (goal) {
          return goalProgress(state, goal.id, true) >= goal.target;
        }).map(function (goal) {
          return goal.id;
        });
        var first = GOALS.find(function (goal) {
          return !completed.includes(goal.id);
        });
        var count = (first == null ? void 0 : first.id) === 'excellent_5' ? goalProgress(state, first.id, true) : 0;
        return {
          completed: completed,
          count: count,
          bellPending: false
        };
      }

      // 预告在等级允许购买全部料理的情况下，会新增哪些可来客人。实际到店仍需先买所需料理。
      var guestsByLevel = LEVELS.map(function (_, index) {
        var innLevel = index + 1;
        var dishes = {};
        for (var _iterator3 = _createForOfIteratorHelperLoose(DISHES), _step3; !(_step3 = _iterator3()).done;) {
          var dish = _step3.value;
          if (dish.level <= innLevel) dishes[dish.id] = 1;
        }
        return eligible({
          innLevel: innLevel,
          dishes: dishes
        });
      });
      function innProgress(state) {
        var level = state.innLevel,
          totalIncome = state.totalIncome;
        var next = LEVELS[level];
        return {
          level: level,
          totalIncome: totalIncome,
          roomLimit: LEVELS[level - 1].rooms,
          next: next ? {
            level: level + 1,
            income: next.income,
            roomLimit: next.rooms,
            dishes: DISHES.filter(function (dish) {
              return dish.level === level + 1;
            }).map(function (_ref) {
              var id = _ref.id,
                name = _ref.name;
              return {
                id: id,
                name: name
              };
            }),
            yokai: guestsByLevel[level].filter(function (guest) {
              return !guestsByLevel[level - 1].includes(guest);
            }).map(function (_ref2) {
              var id = _ref2.id,
                name = _ref2.name;
              return {
                id: id,
                name: name,
                hint: dexHint(state, id)
              };
            })
          } : null
        };
      }
      function dexHint(state, yokaiId) {
        if (state.discovered.includes(yokaiId)) return null;
        var guest = species(yokaiId);
        var dish = DISHES.find(function (item) {
          return item.id === guest.favorite;
        });
        var parts = [];
        if (guest.minLevel > 1) parts.push("\u5BA2\u6808\u8FBE\u5230 Lv." + guest.minLevel);
        if (guest.needsFavorite) parts.push("\u89E3\u9501\u3010" + dish.name + "\u3011");
        var arrival = parts.length ? parts.join('并') + "\u540E\u4F1A\u6765" : '今晚就可能来投宿';
        if (guest.rarity === 'legendary') return arrival + "\u3002\u4F20\u8BF4\u5996\u602A\uFF0C\u6781\u5C11\u6765\u8BBF\u3002";
        return guest.rarity === 'common' ? arrival : arrival + "\u3002\u7A00\u6709\uFF0C\u5076\u5C14\u624D\u6765\u3002";
      }
    }
  };
});

System.register("chunks:///_virtual/goals2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      var FEATURES = exports('FEATURES', ['service', 'bags', 'staff', 'weather', 'daily', 'featured', 'boost', 'keepsakes', 'landmarks', 'board']);
      var OPENING_LINES = exports('OPENING_LINES', ['荒废的老客栈，今晚重新点灯。', '招待夜行的妖怪，点亮街上的地标。', '把这儿办成最热闹的妖怪名宿！']);
      var GOALS = exports('GOALS', [{
        id: 'ring_guest',
        text: '摇铃招来一位客人',
        target: 1,
        reward: {
          coins: 80
        },
        focus: '招客铃'
      }, {
        id: 'serve_order',
        text: '给住客上一道菜',
        target: 1,
        reward: {
          coins: 160
        },
        focus: '全部上菜'
      }, {
        id: 'collect_fee',
        text: '收下第一笔房费',
        target: 1,
        reward: {
          coins: 180
        },
        focus: '客房'
      }, {
        id: 'third_room',
        text: '加盖第三间客房',
        target: 3,
        reward: {
          coins: 180
        },
        focus: '加盖客房'
      }, {
        id: 'cucumber_roll',
        text: '解锁黄瓜卷招来河童',
        target: 1,
        reward: {
          tickets: 1
        },
        focus: '料理',
        unlocks: ['service']
      }, {
        id: 'close_service',
        text: '完成第一场深夜开席',
        target: 1,
        reward: {
          coins: 400
        },
        focus: '开席',
        unlocks: ['bags', 'staff']
      }, {
        id: 'open_bag',
        text: '拆开一个礼袋',
        target: 1,
        reward: {
          coins: 250
        },
        focus: '礼袋'
      }, {
        id: 'hire_waiter',
        text: '雇佣跑堂猫又',
        target: 1,
        reward: {
          popularity: 3
        },
        focus: '伙计'
      }, {
        id: 'dex_5',
        text: '图鉴收录五只妖怪',
        target: 5,
        reward: {
          coins: 600
        },
        focus: '图鉴'
      }, {
        id: 'inn_2',
        text: '客栈升到二级',
        target: 2,
        reward: {
          bags: 1
        },
        focus: '客栈等级',
        unlocks: ['weather', 'daily', 'featured', 'boost']
      }, {
        id: 'room_3',
        text: '把任意客房升到三级',
        target: 3,
        reward: {
          coins: 1000
        },
        focus: '客房'
      }, {
        id: 'excellent_5',
        text: '开席累计点亮五次绝赞',
        target: 5,
        reward: {
          tickets: 1
        },
        focus: '开席'
      }, {
        id: 'dex_10',
        text: '图鉴收录十只妖怪',
        target: 10,
        reward: {
          bags: 1
        },
        focus: '图鉴'
      }, {
        id: 'bond_2',
        text: '让一位熟客升到二级',
        target: 2,
        reward: {
          coins: 3000
        },
        focus: '图鉴'
      }, {
        id: 'inn_4',
        text: '客栈升到四级',
        target: 4,
        reward: {
          bags: 1
        },
        focus: '客栈等级'
      }, {
        id: 'staff_2',
        text: '雇齐两位伙计',
        target: 2,
        reward: {
          coins: 10000
        },
        focus: '伙计'
      }, {
        id: 'display_keepsake',
        text: '在展示位摆上一件信物',
        target: 1,
        reward: {
          bags: 1
        },
        focus: '展示位',
        unlocks: ['keepsakes']
      }, {
        id: 'dex_15',
        text: '图鉴收录十五只妖怪',
        target: 15,
        reward: {
          popularity: 6
        },
        focus: '图鉴'
      }, {
        id: 'build_landmark',
        text: '盖满客房后建第一座地标',
        target: 1,
        reward: {
          bags: 2
        },
        focus: '地标',
        unlocks: ['landmarks']
      }, {
        id: 'dex_20',
        text: '图鉴收齐二十只妖怪',
        target: 20,
        reward: {
          tickets: 2
        },
        focus: '图鉴'
      }]);
    }
  };
});

System.register("chunks:///_virtual/GoalsView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './config.ts', './layout.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, UITransform, Vec3, UIOpacity, PX, WIDTH, HEIGHT, coins, drawIcon, rect, C, color, place, drawAt, layer, panel;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      UITransform = module.UITransform;
      Vec3 = module.Vec3;
      UIOpacity = module.UIOpacity;
    }, function (module) {
      PX = module.PX;
      WIDTH = module.WIDTH;
      HEIGHT = module.HEIGHT;
    }, function (module) {
      coins = module.coins;
      drawIcon = module.drawIcon;
      rect = module.rect;
      C = module.C;
      color = module.color;
      place = module.place;
      drawAt = module.drawAt;
      layer = module.layer;
      panel = module.panel;
    }],
    execute: function () {
      exports('goalRewardText', goalRewardText);
      var FEATURE_NAMES = exports('FEATURE_NAMES', {
        service: '开席',
        bags: '礼袋',
        staff: '伙计',
        weather: '天象',
        daily: '账本',
        featured: '今夜特供',
        boost: '加速',
        keepsakes: '展示位',
        landmarks: '客栈地标',
        board: '名宿榜'
      });
      var REWARD_LABELS = {
        coins: '铜钱',
        bags: '礼袋',
        tickets: '开席券',
        popularity: '人气'
      };
      var REWARD_TYPES = ['coins', 'bags', 'tickets', 'popularity'];
      function goalRewardText(reward) {
        return REWARD_TYPES.flatMap(function (key) {
          return reward[key] ? ['+' + coins(reward[key]) + ' ' + REWARD_LABELS[key]] : [];
        }).join(' · ');
      }
      function goldBorder(g, w, h) {
        rect(g, 0, 0, w, 1, C.gold);
        rect(g, 0, h - 1, w, 1, C.gold);
        rect(g, 0, 1, 1, h - 2, C.gold);
        rect(g, w - 1, 1, 1, h - 2, C.gold);
      }
      var GoalBar = exports('GoalBar', /*#__PURE__*/function () {
        function GoalBar(parent, layout, tap) {
          this.button = void 0;
          this.rewardFloat = void 0;
          this.rewardOpacity = void 0;
          this.rewardAt = -Infinity;
          this.row = void 0;
          this.text = void 0;
          this.detail = void 0;
          this.progress = void 0;
          this.claim = void 0;
          this.reward = void 0;
          this.glow = void 0;
          this.opacity = void 0;
          this.goalId = void 0;
          this.changedAt = -Infinity;
          this.button = layout.button(parent, '目标条', {
            x: 3,
            y: 48,
            w: 210,
            h: 21
          }, '', tap);
          this.glow = drawAt(this.button.node, '可领奖金框', WIDTH / 2, HEIGHT / 2);
          goldBorder(this.glow, 210, 21);
          this.opacity = this.glow.node.addComponent(UIOpacity);
          this.row = layer(this.button.node, '当前目标');
          this.text = layout.localLabel(this.row, '', 8, 10, {
            size: 10
          });
          this.detail = layout.localLabel(this.row, '', 8, 16, {
            size: 8,
            ink: C.cream
          });
          this.progress = layout.localLabel(this.row, '', 139, 10, {
            size: 9,
            align: 'right',
            ink: C.gold
          });
          this.reward = drawAt(this.row, '目标奖励图标', WIDTH / 2 + 146, HEIGHT / 2 + 5);
          this.claim = layout.localLabel(this.row, '', 185, 10, {
            size: 10,
            align: 'center',
            ink: C.gold
          });
          this.rewardFloat = layout.label(parent, '', 108, 108, {
            size: 11,
            align: 'center',
            ink: C.gold
          });
          this.rewardFloat.enableOutline = true;
          this.rewardFloat.outlineWidth = PX;
          this.rewardFloat.outlineColor = color(C.ink);
          this.rewardOpacity = this.rewardFloat.node.addComponent(UIOpacity);
        }
        var _proto = GoalBar.prototype;
        _proto.showReward = function showReward(text, time) {
          this.rewardFloat.string = text;
          this.rewardAt = time;
        };
        _proto.dismiss = function dismiss() {
          this.button.node.active = false;
        };
        _proto.reset = function reset() {
          this.button.node.active = true;
          this.rewardAt = -Infinity;
          this.goalId = undefined;
          this.changedAt = -Infinity;
        };
        _proto.sync = function sync(view, time, enabled) {
          var _current$id, _current$text, _current$detail;
          var current = view.current;
          var id = (_current$id = current == null ? void 0 : current.id) != null ? _current$id : 'done';
          if (id !== this.goalId) {
            if (this.goalId !== undefined) this.changedAt = time;
            this.goalId = id;
            this.reward.clear();
            var key = current && REWARD_TYPES.find(function (kind) {
              return current.reward[kind];
            });
            if (key === 'coins') drawIcon(this.reward, 'coin', 0, 0);
            if (key === 'bags') {
              rect(this.reward, 1, 3, 10, 7, C.redHi);
              rect(this.reward, 3, 0, 6, 4, C.gold);
              rect(this.reward, 2, 3, 8, 1, C.goldLo);
            }
            if (key === 'tickets') {
              rect(this.reward, 0, 2, 12, 7, C.goldLo);
              rect(this.reward, 2, 3, 8, 5, C.gold);
              rect(this.reward, 5, 4, 2, 3, C.wood);
            }
            if (key === 'popularity') {
              rect(this.reward, 1, 2, 4, 4, C.redHi);
              rect(this.reward, 6, 2, 4, 4, C.redHi);
              rect(this.reward, 2, 5, 7, 2, C.redHi);
              rect(this.reward, 4, 7, 3, 2, C.redHi);
            }
          }
          var title = (current == null ? void 0 : current.id) === 'collect_fee' && current.claimable ? '已收下第一笔房费' : (_current$text = current == null ? void 0 : current.text) != null ? _current$text : '客栈已经很热闹了';
          var detail = current != null && current.claimable ? '' : (_current$detail = current == null ? void 0 : current.detail) != null ? _current$detail : '';
          if (this.text.string !== title) this.text.string = title;
          if (this.detail.string !== detail) this.detail.string = detail;
          this.detail.node.active = !!detail;
          this.text.node.setPosition(8 * PX, (detail ? -6 : -10) * PX, 0);
          var age = current != null && current.claimable ? 1 : Math.min(1, (time - this.changedAt) / 0.22);
          this.row.setPosition(14 * Math.pow(1 - age, 2) * PX, 0);
          this.progress.string = current ? current.progress + '/' + current.target : '';
          this.claim.string = current != null && current.claimable ? '领取' : '';
          this.text.color = color(current != null && current.claimable ? C.gold : C.cream);
          this.glow.node.active = !!(current != null && current.claimable);
          this.opacity.opacity = 190 + Math.round(65 * Math.pow(Math.sin(time * 6), 2));
          this.button.setEnabled(enabled);
          var rewardAge = time - this.rewardAt;
          this.rewardFloat.node.active = rewardAge < 1.7;
          if (this.rewardFloat.node.active) {
            place(this.rewardFloat.node, 108, 114 - Math.round(rewardAge * 10));
            this.rewardOpacity.opacity = Math.round(255 * Math.min(1, (1.7 - rewardAge) / 0.4));
          }
        };
        return GoalBar;
      }());
      var GoalGuide = exports('GoalGuide', /*#__PURE__*/function () {
        function GoalGuide(root, layout) {
          this.gold = void 0;
          this.opacity = void 0;
          this.hint = void 0;
          this.hintText = void 0;
          this.root = root;
          this.gold = drawAt(root, '目标金框', 0, 0);
          this.opacity = this.gold.node.addComponent(UIOpacity);
          this.hint = panel(root, '掌柜指向气泡', {
            x: 0,
            y: 0,
            w: 156,
            h: 21
          });
          this.hintText = layout.localLabel(this.hint.node, '', 78, 10, {
            size: 10,
            align: 'center'
          });
          this.gold.node.active = false;
          this.hint.node.active = false;
        }
        var _proto2 = GoalGuide.prototype;
        _proto2.sync = function sync(targets, hint, time) {
          var _this = this;
          // 所有提示都画在独立图层上，按钮可以照常点按。
          var boxes = targets.flatMap(function (node) {
            var box = _this.boxOf(node);
            return box ? [box] : [];
          });
          this.gold.node.active = boxes.length > 0;
          if (boxes.length) {
            this.gold.clear();
            for (var _iterator = _createForOfIteratorHelperLoose(boxes), _step; !(_step = _iterator()).done;) {
              var _box = _step.value;
              var _x = _box.x,
                y = _box.y,
                w = _box.w,
                h = _box.h;
              rect(this.gold, _x - 1, y - 1, w + 2, 1, C.gold);
              rect(this.gold, _x - 1, y + h, w + 2, 1, C.gold);
              rect(this.gold, _x - 1, y, 1, h, C.gold);
              rect(this.gold, _x + w, y, 1, h, C.gold);
            }
            this.opacity.opacity = 135 + Math.round(120 * (0.5 + 0.5 * Math.cos(time * 7)));
          }
          var box = hint && this.boxOf(hint.target);
          this.hint.node.active = !!box;
          if (!hint || !box) return;
          var center = box.x + box.w / 2;
          var x = Math.round(Math.max(4, Math.min(WIDTH - 160, center - 78)));
          place(this.hint.node, x, box.y - 26);
          this.hint.clear();
          rect(this.hint, 0, 0, 156, 21, C.ink);
          rect(this.hint, 1, 1, 154, 19, C.wood);
          var tip = Math.round(center - x);
          rect(this.hint, tip - 3, 21, 7, 2, C.woodHi);
          rect(this.hint, tip - 1, 23, 3, 2, C.gold);
          this.hintText.string = hint.text;
        };
        _proto2.boxOf = function boxOf(node) {
          var hit = node.getComponent(UITransform);
          if (!node.activeInHierarchy || !hit) return;
          var left = -hit.anchorX * hit.width;
          var top = (1 - hit.anchorY) * hit.height;
          var corner = this.root.inverseTransformPoint(new Vec3(), hit.convertToWorldSpaceAR(new Vec3(left, top)));
          var other = this.root.inverseTransformPoint(new Vec3(), hit.convertToWorldSpaceAR(new Vec3(left + hit.width, top - hit.height)));
          return {
            x: WIDTH / 2 + corner.x / PX,
            y: HEIGHT / 2 - corner.y / PX,
            w: (other.x - corner.x) / PX,
            h: (corner.y - other.y) / PX
          };
        };
        return GoalGuide;
      }());
    }
  };
});

System.register("chunks:///_virtual/guests.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './clock.ts', './economy.ts', './modifiers.ts', './rng.ts', './staff.ts', './state.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _extends, OPENING, realTimeAt, eligible, species, credit, modifiers, random, scheduleStaff, inn;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _extends = module.extends;
    }, function (module) {
      OPENING = module.OPENING;
    }, function (module) {
      realTimeAt = module.realTimeAt;
    }, function (module) {
      eligible = module.eligible;
      species = module.species;
      credit = module.credit;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      random = module.random;
    }, function (module) {
      scheduleStaff = module.scheduleStaff;
    }, function (module) {
      inn = module.inn;
    }],
    execute: function () {
      exports({
        drawGuest: drawGuest,
        fillRooms: fillRooms
      });
      function drawGuest(state, tuning, choices) {
        if (choices === void 0) {
          choices = eligible(state);
        }
        // 每只候选妖怪占据与其权重等长的一段区间，一次抽样决定本次来客。
        var ticket = random(state) * choices.reduce(function (sum, guest) {
          return sum + tuning.guestWeight(guest);
        }, 0);
        for (var _iterator = _createForOfIteratorHelperLoose(choices), _step; !(_step = _iterator()).done;) {
          var guest = _step.value;
          ticket -= tuning.guestWeight(guest);
          if (ticket < 0) return guest.id;
        }
        return choices[choices.length - 1].id;
      }
      function fillRooms(state, at, events) {
        var current = inn(state);
        if (current.lobby.length === 0) return;
        var tuning = modifiers(state, state.activeInn, at);
        for (var roomIndex = 0; roomIndex < current.rooms.length; roomIndex++) {
          if (current.lobby.length === 0) break;
          var room = current.rooms[roomIndex];
          if (room.guest) continue;
          var yokaiId = current.lobby.shift();
          var guest = species(yokaiId);
          room.guest = {
            yokaiId: yokaiId,
            due: current.businessSec + guest.staySec * tuning.stayMul
          };
          if (state.daily.tasks.length > 0) events.push({
            type: 'guestHosted',
            yokaiId: yokaiId,
            roomIndex: roomIndex,
            at: at
          });
          if (!state.discovered.includes(yokaiId) && state.firstVisitBonuses[yokaiId] === undefined) {
            var amount = OPENING.firstVisitCoins[guest.rarity];
            state.firstVisitBonuses[yokaiId] = amount;
            events.push({
              type: 'firstVisitBonus',
              yokaiId: yokaiId,
              amount: amount,
              at: at
            });
            credit(state, amount, at, events);
          }
          if (random(state) >= tuning.orderChance) continue;
          // 喜好菜已解锁时直接点这道，否则按旧档的解锁顺序均匀抽取。
          var favorite = state.dishes[guest.favorite] !== undefined;
          var menu = Object.keys(state.dishes);
          var dishId = favorite ? guest.favorite : menu[Math.floor(random(state) * menu.length)];
          var order = {
            id: state.nextOrderId++,
            roomIndex: roomIndex,
            yokaiId: yokaiId,
            dishId: dishId,
            favorite: favorite,
            expiresAt: realTimeAt(room.guest.due, current, at, state.boostUntil)
          };
          var autoAt = scheduleStaff(state, at, tuning.autoServe, tuning.autoServeDelay);
          if (autoAt !== undefined) order.autoAt = autoAt;
          current.orders.push(order);
          events.push(_extends({
            type: 'orderPlaced'
          }, order, {
            at: at
          }));
        }
      }
    }
  };
});

System.register("chunks:///_virtual/index.ts", ['./balance.ts', './board.ts', './rivals.ts', './ads2.ts', './ads.ts', './bags.ts', './bonds2.ts', './daily2.ts', './daily.ts', './dishes.ts', './flavors.ts', './keepsakes.ts', './landmarks.ts', './staff2.ts', './weather2.ts', './weather.ts', './yokai.ts', './economy.ts', './game.ts', './service.ts', './bags2.ts', './keepsakes2.ts', './modifiers.ts', './shop.ts', './save.ts', './state.ts', './goals2.ts', './goals.ts', './counter-text.ts', './ad-usage.ts'], function (exports) {
  return {
    setters: [function (module) {
      var _setter = {};
      _setter.BELL = module.BELL;
      _setter.LEVELS = module.LEVELS;
      _setter.OPENING = module.OPENING;
      _setter.RULES = module.RULES;
      _setter.SERVICE = module.SERVICE;
      _setter.arrivalInterval = module.arrivalInterval;
      _setter.roomMultiplier = module.roomMultiplier;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.board = module.board;
      _setter.boardScores = module.boardScores;
      _setter.innTitle = module.innTitle;
      exports(_setter);
    }, function (module) {
      exports('RIVALS', module.RIVALS);
    }, function (module) {
      var _setter = {};
      _setter.ADS = module.ADS;
      _setter.PEDDLER = module.PEDDLER;
      _setter.WEATHER_CHARM_SEC = module.WEATHER_CHARM_SEC;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.acceptPeddler = module.acceptPeddler;
      _setter.sendInvitation = module.sendInvitation;
      _setter.useWeatherCharm = module.useWeatherCharm;
      exports(_setter);
    }, function (module) {
      exports('BAGS', module.BAGS);
    }, function (module) {
      var _setter = {};
      _setter.BOND_LEVELS = module.BOND_LEVELS;
      _setter.BOND_STORIES = module.BOND_STORIES;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.DAILY = module.DAILY;
      _setter.DAILY_TASKS = module.DAILY_TASKS;
      exports(_setter);
    }, function (module) {
      exports('setDay', module.setDay);
    }, function (module) {
      exports('DISHES', module.DISHES);
    }, function (module) {
      var _setter = {};
      _setter.DISH_FLAVORS = module.DISH_FLAVORS;
      _setter.FLAVORS = module.FLAVORS;
      _setter.TOPPINGS = module.TOPPINGS;
      _setter.YOKAI_TASTES = module.YOKAI_TASTES;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.KEEPSAKES = module.KEEPSAKES;
      _setter.KEEPSAKE_SLOTS = module.KEEPSAKE_SLOTS;
      exports(_setter);
    }, function (module) {
      exports('LANDMARKS', module.LANDMARKS);
    }, function (module) {
      var _setter = {};
      _setter.STAFF = module.STAFF;
      _setter.STAFF_IDS = module.STAFF_IDS;
      _setter.STAFF_MAX_LEVEL = module.STAFF_MAX_LEVEL;
      exports(_setter);
    }, function (module) {
      exports('WEATHER', module.WEATHER);
    }, function (module) {
      var _setter = {};
      _setter.currentWeather = module.currentWeather;
      _setter.weatherFor = module.weatherFor;
      exports(_setter);
    }, function (module) {
      exports('YOKAI', module.YOKAI);
    }, function (module) {
      var _setter = {};
      _setter.eligible = module.eligible;
      _setter.offlineIncome = module.offlineIncome;
      _setter.steadyRate = module.steadyRate;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.bellView = module.bellView;
      _setter.claimDaily = module.claimDaily;
      _setter.claimOffline = module.claimOffline;
      _setter.exposeLeaf = module.exposeLeaf;
      _setter.performAction = module.performAction;
      _setter.serveOrder = module.serveOrder;
      _setter.startBoost = module.startBoost;
      _setter.tick = module.tick;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.counterMatch = module.counterMatch;
      _setter.lastServiceReport = module.lastServiceReport;
      _setter.notes = module.notes;
      _setter.repairService = module.repairService;
      _setter.serviceView = module.serviceView;
      exports(_setter);
    }, function (module) {
      exports('openBag', module.openBag);
    }, function (module) {
      exports('equipKeepsake', module.equipKeepsake);
    }, function (module) {
      var _setter = {};
      _setter.formatMul = module.formatMul;
      _setter.modifiers = module.modifiers;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.buy = module.buy;
      _setter.listOffers = module.listOffers;
      _setter.setFeatured = module.setFeatured;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.deserialize = module.deserialize;
      _setter.saveSummary = module.saveSummary;
      _setter.serialize = module.serialize;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.DEFAULT_INN_NAME = module.DEFAULT_INN_NAME;
      _setter.inn = module.inn;
      _setter.innName = module.innName;
      _setter.newState = module.newState;
      _setter.normalizeInnName = module.normalizeInnName;
      _setter.setInnName = module.setInnName;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.FEATURES = module.FEATURES;
      _setter.GOALS = module.GOALS;
      _setter.OPENING_LINES = module.OPENING_LINES;
      exports(_setter);
    }, function (module) {
      var _setter = {};
      _setter.dexHint = module.dexHint;
      _setter.goalView = module.goalView;
      _setter.innProgress = module.innProgress;
      _setter.unlockAllFeatures = module.unlockAllFeatures;
      _setter.unlocked = module.unlocked;
      exports(_setter);
    }, function (module) {
      exports('COUNTER_TEXT', module.COUNTER_TEXT);
    }, function (module) {
      var _setter = {};
      _setter.adStatus = module.adStatus;
      _setter.recordAd = module.recordAd;
      exports(_setter);
    }],
    execute: function () {}
  };
});

System.register("chunks:///_virtual/InnPanels.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './config.ts', './layout.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, UITransform, EditBox, Label, PX, layer, panel, WOOD, C, place, RED, color;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      UITransform = module.UITransform;
      EditBox = module.EditBox;
      Label = module.Label;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      layer = module.layer;
      panel = module.panel;
      WOOD = module.WOOD;
      C = module.C;
      place = module.place;
      RED = module.RED;
      color = module.color;
    }],
    execute: function () {
      exports({
        renameDialog: renameDialog,
        slotConfirmation: slotConfirmation,
        slotPanel: slotPanel
      });
      function renameDialog(parent, layout, initial, fresh, submit, close) {
        var root = layer(parent, '起名框');
        panel(root, '起名底板', {
          x: 12,
          y: 115,
          w: 192,
          h: 139
        }, WOOD);
        layout.label(root, fresh ? '给客栈起个名字' : '客栈改名', 108, 132, {
          align: 'center',
          ink: C.gold
        });
        panel(root, '输入底板', {
          x: 27,
          y: 151,
          w: 162,
          h: 31
        });
        var field = layer(root, '客栈名输入框');
        field.active = false;
        place(field, 108, 166);
        var box = field.addComponent(UITransform);
        box.setContentSize(150 * PX, 25 * PX);
        var edit = field.addComponent(EditBox);
        edit.inputFlag = EditBox.InputFlag.DEFAULT;
        edit.maxLength = 16;
        var inputLabel = function inputLabel(name, ink) {
          var label = layer(field, name).addComponent(Label);
          label.useSystemFont = true;
          label.fontFamily = 'sans-serif';
          label.fontSize = 12 * PX;
          label.lineHeight = 15 * PX;
          label.color = color(ink);
          label.overflow = Label.Overflow.CLAMP;
          label.verticalAlign = Label.VerticalAlign.CENTER;
          label.horizontalAlign = Label.HorizontalAlign.LEFT;
          label.node.getComponent(UITransform).setAnchorPoint(0, 1);
          return label;
        };
        edit.textLabel = inputLabel('输入文字', C.cream);
        edit.placeholderLabel = inputLabel('占位文字', C.dim);
        edit.inputMode = EditBox.InputMode.SINGLE_LINE;
        edit.placeholder = '最多 8 个字';
        edit.string = initial;
        field.active = true;
        var error = layout.label(root, '', 108, 198, {
          size: 9,
          align: 'center',
          ink: C.gold
        });
        var cancel = fresh ? '先不起名' : '取消';
        layout.button(root, cancel, {
          x: 28,
          y: 215,
          w: 74,
          h: 26
        }, cancel, close);
        layout.button(root, '确定', {
          x: 114,
          y: 215,
          w: 74,
          h: 26
        }, '确定', function () {
          try {
            var result = submit(edit.string);
            if (!result.ok) error.string = result.message;
          } catch (failure) {
            error.string = failure instanceof Error ? failure.message : '名字没存好，请再试一次';
          }
        }, RED);
      }
      function lastSeen(seconds) {
        if (!seconds) return '暂无记录';
        var at = new Date(seconds * 1000);
        var pad = function pad(n) {
          return String(n).padStart(2, '0');
        };
        return at.getMonth() + 1 + '月' + at.getDate() + '日 ' + pad(at.getHours()) + ':' + pad(at.getMinutes());
      }
      function slotPanel(parent, layout, slots, active, ask) {
        var root = layer(parent, '存档面板');
        var _loop = function _loop() {
          var slot = _step.value;
          var y = 36 + (slot.slot - 1) * 97;
          var row = layer(root, '存档位' + slot.slot);
          panel(row, '存档底板', {
            x: 10,
            y: y,
            w: 196,
            h: 92
          }, WOOD);
          layout.label(row, '存档 ' + slot.slot, 18, y + 13, {
            size: 11,
            ink: C.gold
          });
          if (slot.slot === active) layout.label(row, '当前', 197, y + 13, {
            align: 'right',
            size: 10,
            ink: C.gold
          });
          if (slot.summary) {
            var _slot$summary = slot.summary,
              _name = _slot$summary.name,
              title = _slot$summary.title,
              level = _slot$summary.level,
              discovered = _slot$summary.discovered,
              at = _slot$summary.lastSeen;
            layout.userLabel(row, _name, 18, y + 33, 113, {
              size: 12
            });
            layout.label(row, title + '  Lv.' + level, 18, y + 49, {
              size: 9
            });
            layout.label(row, '图鉴 ' + discovered + ' 只', 18, y + 63, {
              size: 9
            });
            layout.label(row, '上次营业 ' + lastSeen(at), 18, y + 79, {
              size: 9
            });
          } else {
            layout.label(row, slot.empty ? '空存档' : '存档损坏', 18, y + 43, {
              size: 11
            });
          }
          if (slot.slot === active) return 1; // continue
          var action = slot.summary ? 'switch' : 'new';
          var caption = slot.summary ? '切换存档' : '新开存档';
          layout.button(row, caption, {
            x: 137,
            y: y + 20,
            w: 60,
            h: 23
          }, caption, function () {
            return ask(action, slot);
          }, WOOD, undefined, 10);
          if (!slot.empty) layout.button(row, '删除存档', {
            x: 137,
            y: y + 47,
            w: 60,
            h: 23
          }, '删除存档', function () {
            return ask('delete', slot);
          }, WOOD, undefined, 10);
        };
        for (var _iterator = _createForOfIteratorHelperLoose(slots), _step; !(_step = _iterator()).done;) {
          if (_loop()) continue;
        }
      }
      function slotConfirmation(parent, layout, action, slot, close, confirm) {
        var deleting = action === 'delete';
        var root = layer(parent, deleting ? '删除存档确认' : '切换存档确认');
        panel(root, '确认底板', {
          x: 10,
          y: 127,
          w: 196,
          h: 111
        }, WOOD);
        var target = '存档 ' + slot.slot;
        if (action === 'new') {
          layout.label(root, '在' + target + '新开一家客栈？', 108, 161, {
            align: 'center'
          });
        } else {
          var _slot$summary$name, _slot$summary2;
          var message = (deleting ? '删除' : '切换到') + target + '【' + ((_slot$summary$name = (_slot$summary2 = slot.summary) == null ? void 0 : _slot$summary2.name) != null ? _slot$summary$name : '存档损坏') + '】？';
          layout.userLabel(root, message, 108, 151, 182, {
            size: 11,
            align: 'center'
          });
          layout.label(root, deleting ? '删除后无法恢复' : '当前进度已自动保存', 108, 177, {
            align: 'center',
            size: 11
          });
        }
        var caption = deleting ? '确认删除' : action === 'new' ? '确认新开' : '确认切换';
        layout.button(root, '取消', {
          x: 26,
          y: 198,
          w: 76,
          h: 26
        }, '取消', close);
        layout.button(root, caption, {
          x: 114,
          y: 198,
          w: 76,
          h: 26
        }, caption, confirm, RED);
      }
    }
  };
});

System.register("chunks:///_virtual/Keepsake.ts", ['./modifiers.ts', './keepsakes.ts', './goals.ts', './art.ts', './layout.ts'], function (exports) {
  var formatMul, KEEPSAKES, RARITY, YOKAI_BY_ID, KEEPSAKE_ART, sprite, place, panel, C;
  return {
    setters: [function (module) {
      formatMul = module.formatMul;
    }, function (module) {
      KEEPSAKES = module.KEEPSAKES;
    }, null, function (module) {
      RARITY = module.RARITY;
      YOKAI_BY_ID = module.YOKAI_BY_ID;
      KEEPSAKE_ART = module.KEEPSAKE_ART;
    }, function (module) {
      sprite = module.sprite;
      place = module.place;
      panel = module.panel;
      C = module.C;
    }],
    execute: function () {
      exports({
        keepsakeEffect: keepsakeEffect,
        keepsakeIcon: keepsakeIcon
      });
      function keepsakeIcon(parent, layout, assets, id, x, y) {
        var item = KEEPSAKES[id];
        var art = KEEPSAKE_ART[id];
        var frame = art ? assets.keepsakes.get(art) : undefined;
        if (frame) {
          var _frame$originalSize = frame.originalSize,
            width = _frame$originalSize.width,
            height = _frame$originalSize.height;
          var _icon = sprite(parent, item.name, frame, 16 / Math.max(width, height));
          place(_icon, x + 8, y + 8);
          return _icon;
        }
        var rarity = RARITY[YOKAI_BY_ID.get(id).rarity];
        var icon = panel(parent, item.name, {
          x: x,
          y: y,
          w: 16,
          h: 16
        }, [rarity.fill, rarity.light, C.woodLo]).node;
        layout.localLabel(icon, item.name[0], 8, 7, {
          align: 'center',
          size: 10,
          ink: C.cream
        });
        return icon;
      }
      function keepsakeEffect(id) {
        var effect = KEEPSAKES[id].effect;
        switch (effect.kind) {
          case 'offlineCapSec':
            return '离线时长上限 +' + effect.value / 3600 + ' 小时';
          case 'offlineMul':
            return '离线收益 ×' + formatMul(effect.value);
          case 'rareMul':
            return '稀客来访权重 ×' + formatMul(effect.value);
          case 'bagLuck':
            return '大红包概率 ×' + formatMul(effect.value);
          case 'feeMul':
            return RARITY[effect.rarity].name + '妖怪房费 ×' + formatMul(effect.value);
        }
      }
    }
  };
});

System.register("chunks:///_virtual/KeepsakePanel.ts", ['./keepsakes.ts', './goals.ts', './layout.ts', './Keepsake.ts'], function (exports) {
  var KEEPSAKES, C, scrollArea, RED, WOOD, keepsakeIcon, keepsakeEffect;
  return {
    setters: [function (module) {
      KEEPSAKES = module.KEEPSAKES;
    }, null, function (module) {
      C = module.C;
      scrollArea = module.scrollArea;
      RED = module.RED;
      WOOD = module.WOOD;
    }, function (module) {
      keepsakeIcon = module.keepsakeIcon;
      keepsakeEffect = module.keepsakeEffect;
    }],
    execute: function () {
      exports({
        keepsakePanel: keepsakePanel,
        keepsakeSheetHeight: keepsakeSheetHeight
      });
      var ROW_HEIGHT = 37;
      var LIST_Y = 64;
      var listHeight = function listHeight(count) {
        return Math.min(272, count * ROW_HEIGHT);
      };
      function keepsakeSheetHeight(count) {
        return count ? LIST_Y + listHeight(count) + 9 : 148;
      }
      function keepsakePanel(root, layout, assets, state, slot, equip) {
        var equipped = state.shelf[slot];
        if (equipped) {
          keepsakeIcon(root, layout, assets, equipped, 14, 38);
          layout.label(root, KEEPSAKES[equipped].name, 37, 46, {
            ink: C.gold
          });
        } else {
          layout.label(root, '空展示位', 14, 46, {
            ink: C.dim
          });
        }
        layout.button(root, '取下', {
          x: 152,
          y: 35,
          w: 49,
          h: 22
        }, '取下', function () {
          return equip(null);
        }).setEnabled(equipped != null);
        if (!state.keepsakes.length) {
          layout.label(root, '发现熟客的信物后可在这里展示', 108, 115, {
            align: 'center'
          });
          layout.label(root, '熟客 Lv.4 赠送信物', 108, 134, {
            align: 'center',
            ink: C.dim
          });
          return;
        }
        var count = state.keepsakes.length;
        var rows = scrollArea(root, '信物列表', {
          x: 12,
          y: LIST_Y,
          w: 192,
          h: listHeight(count)
        }, count * ROW_HEIGHT);
        state.keepsakes.forEach(function (id, i) {
          var y = i * ROW_HEIGHT;
          var otherSlot = state.shelf.findIndex(function (item) {
            return item === id;
          });
          var enabled = otherSlot < 0 || otherSlot === slot;
          layout.button(rows, '放上 ' + id, {
            x: 0,
            y: y,
            w: 192,
            h: 34
          }, '', function () {
            return equip(id);
          }, id === equipped ? RED : WOOD).setEnabled(enabled);
          keepsakeIcon(rows, layout, assets, id, 7, y + 9);
          layout.label(rows, KEEPSAKES[id].name, 30, y + 10, {
            ink: C.gold
          });
          layout.label(rows, keepsakeEffect(id), 30, y + 24, {
            size: 10
          });
          layout.label(rows, id === equipped ? '已展示' : enabled ? '放上' : '展示位 ' + (otherSlot + 1), 185, y + 10, {
            size: 9,
            align: 'right',
            ink: enabled ? C.cream : C.dim
          });
        });
      }
    }
  };
});

System.register("chunks:///_virtual/keepsakes.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var KEEPSAKE_SLOTS = exports('KEEPSAKE_SLOTS', 5);
      var offlineCap = {
        kind: 'offlineCapSec',
        value: 3600
      };
      // 离线收益类可以同时展示四件，按叠加后的收益设定单件倍率。
      var offline = {
        kind: 'offlineMul',
        value: 1.07
      };
      var rare = {
        kind: 'rareMul',
        value: 1.1
      };
      var bag = {
        kind: 'bagLuck',
        value: 1.15
      };
      var fee = function fee(rarity) {
        return {
          kind: 'feeMul',
          rarity: rarity,
          value: {
            common: 1.12,
            rare: 1.15,
            legendary: 1.2
          }[rarity]
        };
      };
      var KEEPSAKES = exports('KEEPSAKES', {
        kappa: {
          name: '腌黄瓜坛',
          description: '坛盖下压了张纸条，说上面那层留给掌柜。',
          effect: offline
        },
        chochin: {
          name: '橘红灯笼',
          description: '夜里很远就看得见这盏灯，来晚的客人便知道还有门可敲。',
          effect: rare
        },
        sake_tanuki: {
          name: '葫芦口小铃',
          description: '从旧酒葫芦上解下来的铃铛，碰杯时也会应一声。',
          effect: bag
        },
        karakasa: {
          name: '团子花伞扣',
          description: '雨停才肯收起来的伞扣，上面画着婆婆卖的第一串团子。',
          effect: offlineCap
        },
        nekomata: {
          name: '双尾蒲扇',
          description: '扇柄上有两道爪印，烤鱼忙不过来时就握在这里。',
          effect: fee('common')
        },
        rokurokubi: {
          name: '高窗汤匙',
          description: '汤匙柄靠着大窗台，热汤凉了半分才刚好入口。',
          effect: offline
        },
        ittan_momen: {
          name: '晒暖的小旗',
          description: '从晒衣绳上剪下的一角，捧着还有白日的暖意。',
          effect: bag
        },
        kitsunebi: {
          name: '金鱼盆灯芯',
          description: '曾替捞金鱼的孩子照过路，吹熄时也会闪一下。',
          effect: rare
        },
        makuragaeshi: {
          name: '萝卜枕套',
          description: '朝窗的一面缝了颗白萝卜，翻过来就是晒过的那面。',
          effect: offlineCap
        },
        yamabiko: {
          name: '回声木哨',
          description: '山脚的小调只吹一半，另一半留给归途上的人。',
          effect: fee('common')
        },
        tofu_kozo: {
          name: '豆花粗瓷碟',
          description: '碟边缺了一角，小僧说那刚好是放汤勺的地方。',
          effect: offline
        },
        azukiarai: {
          name: '溪边淘豆筛',
          description: '晒干的筛眼里还藏着一颗红豆，是给明早那锅饭的。',
          effect: bag
        },
        zashiki_warashi: {
          name: '账桌纸风车',
          description: '童子把最后一枚风车留在账桌上，等打烊的掌柜来吹。',
          effect: fee('rare')
        },
        yuki_onna: {
          name: '不化冰风铃',
          description: '铃下的薄冰终夏都在，风来的时候才响一声。',
          effect: offlineCap
        },
        tengu: {
          name: '太鼓队羽穗',
          description: '鼓手散场后收起了鼓，把扇子上的羽穗留给了客栈。',
          effect: rare
        },
        umibozu: {
          name: '廊下贝壳钩',
          description: '海坊主把湿外衣挂在这儿，晾好了才进门吃鱼。',
          effect: offlineCap
        },
        okuri_inu: {
          name: '归途木牌',
          description: '木牌背面刻了回店的路，朝前总能瞧见廊灯。',
          effect: offline
        },
        kyubi: {
          name: '九结包袱布',
          description: '每个绳结里夹一粒芝麻，拆到最后一颗恰好分给自己。',
          effect: bag
        },
        ryujin: {
          name: '月影酒盏',
          description: '龙神把酒喝完了，留了一轮摇晃的月亮在盏底。',
          effect: fee('legendary')
        },
        nue: {
          name: '三音旧簧片',
          description: '祭典散场后还能吹三声，一声比一声轻。',
          effect: rare
        }
      });
    }
  };
});

System.register("chunks:///_virtual/keepsakes2.ts", ['./keepsakes.ts', './goals.ts'], function (exports) {
  var KEEPSAKE_SLOTS, unlocked, activeGoal;
  return {
    setters: [function (module) {
      KEEPSAKE_SLOTS = module.KEEPSAKE_SLOTS;
    }, function (module) {
      unlocked = module.unlocked;
      activeGoal = module.activeGoal;
    }],
    execute: function () {
      exports('equipKeepsake', equipKeepsake);

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function equipKeepsake(state, slot, yokaiId) {
        // 跟随目标试用首个展示位，领奖后开放完整展示架。
        if (!unlocked(state, 'keepsakes') && !(activeGoal(state) === 'display_keepsake' && slot === 0)) return {
          ok: false,
          reason: 'locked'
        };
        if (!Number.isInteger(slot) || slot < 0 || slot >= KEEPSAKE_SLOTS) return {
          ok: false,
          reason: 'invalidSlot'
        };
        if (yokaiId !== null) {
          if (!state.keepsakes.includes(yokaiId)) return {
            ok: false,
            reason: 'notOwned'
          };
          if (state.shelf.some(function (item, index) {
            return item === yokaiId && index !== slot;
          })) return {
            ok: false,
            reason: 'duplicate'
          };
        }
        state.shelf[slot] = yokaiId;
        return {
          ok: true
        };
      }
    }
  };
});

System.register("chunks:///_virtual/KitchenPanel.ts", ['./yokai.ts', './goals.ts', './dishes.ts', './layout.ts'], function (exports) {
  var YOKAI, unlocked, DISHES, panel, PANEL, LOCKED, C, coins, RED, WOOD;
  return {
    setters: [function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      unlocked = module.unlocked;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      panel = module.panel;
      PANEL = module.PANEL;
      LOCKED = module.LOCKED;
      C = module.C;
      coins = module.coins;
      RED = module.RED;
      WOOD = module.WOOD;
    }],
    execute: function () {
      exports('kitchenPanel', kitchenPanel);

      // 展示八道料理的解锁条件、报价及已发现的喜好客人。
      function kitchenPanel(parent, layout, state, offers, purchase, toggleFeatured) {
        DISHES.forEach(function (dish, i) {
          var y = 34 + i * 42;
          var stars = state.dishes[dish.id];
          var offer = offers.find(function (_ref) {
            var action = _ref.action;
            return action.type === 'unlockDish' && action.dishId === dish.id;
          });
          var fans = YOKAI.filter(function (guest) {
            return guest.favorite === dish.id && state.discovered.includes(guest.id);
          });
          panel(parent, dish.name, {
            x: 10,
            y: y,
            w: 196,
            h: 39
          }, offer || stars ? PANEL : LOCKED);
          if (stars !== undefined) {
            var upgrade = offers.find(function (_ref2) {
              var action = _ref2.action;
              return action.type === 'upgradeDish' && action.dishId === dish.id;
            });
            var featured = state.featured.includes(dish.id);
            var canFeature = featured || state.featured.length < 3;
            layout.label(parent, dish.name, 17, y + 8);
            layout.label(parent, '★'.repeat(stars), 17, y + 18, {
              size: 9,
              ink: C.gold
            });
            if (fans.length) layout.label(parent, '食客 ' + fans.map(function (guest) {
              return guest.name;
            }).join('、'), 17, y + 24, {
              size: 7,
              wrap: {
                width: 84,
                height: 14
              }
            });
            if (upgrade) {
              layout.button(parent, '升星 ' + dish.id, {
                x: 105,
                y: y + 2,
                w: 94,
                h: 17
              }, '升星 ' + coins(upgrade.price), function () {
                return purchase(upgrade.action);
              }).setEnabled(state.coins >= upgrade.price);
            } else {
              layout.label(parent, '已满星', 152, y + 10, {
                align: 'center',
                size: 10,
                ink: C.gold
              });
            }
            if (unlocked(state, 'featured')) {
              layout.button(parent, '特供 ' + dish.id, {
                x: 105,
                y: y + 20,
                w: 94,
                h: 16
              }, featured ? '特供中' : canFeature ? '特供' : '先取消一道', function () {
                return toggleFeatured(dish.id);
              }, featured ? RED : WOOD).setEnabled(canFeature);
            }
            return;
          }
          var titleY = y + (fans.length ? 11 : 19);
          layout.label(parent, dish.name, 18, titleY, {
            ink: offer ? C.cream : C.dim
          });
          if (offer) {
            layout.button(parent, '解锁' + dish.name, {
              x: 126,
              y: titleY - 9,
              w: 73,
              h: 18
            }, coins(offer.price), function () {
              return purchase(offer.action);
            }).setEnabled(state.coins >= offer.price);
          } else {
            layout.label(parent, '客栈 Lv.' + dish.level + ' 解锁', 198, titleY, {
              align: 'right',
              ink: C.dim
            });
          }
          if (fans.length) {
            layout.label(parent, '食客 ' + fans.map(function (guest) {
              return guest.name;
            }).join('、'), 18, y + 28, {
              ink: C.cream
            });
          }
        });
      }
    }
  };
});

System.register("chunks:///_virtual/landmarks.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var LANDMARKS = exports('LANDMARKS', [{
        name: '金字招牌',
        price: 8000000,
        feeMul: 1.5
      }, {
        name: '巨型红灯笼',
        price: 45000000,
        feeMul: 1.6
      }, {
        name: '屋檐风铃阵',
        price: 110000000,
        feeMul: 1.7
      }, {
        name: '后院樱花灯树',
        price: 220000000,
        feeMul: 1.8
      }, {
        name: '观月台',
        price: 490000000,
        feeMul: 2
      }]);
    }
  };
});

System.register("chunks:///_virtual/layout.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './config.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, Color, view, sys, Vec3, Node, UITransform, Mask, ScrollView, Graphics, BlockInputEvents, Sprite, Button, Label, BitmapFont, screen, game, HEIGHT, WIDTH, PX;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      Color = module.Color;
      view = module.view;
      sys = module.sys;
      Vec3 = module.Vec3;
      Node = module.Node;
      UITransform = module.UITransform;
      Mask = module.Mask;
      ScrollView = module.ScrollView;
      Graphics = module.Graphics;
      BlockInputEvents = module.BlockInputEvents;
      Sprite = module.Sprite;
      Button = module.Button;
      Label = module.Label;
      BitmapFont = module.BitmapFont;
      screen = module.screen;
      game = module.game;
    }, function (module) {
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
      PX = module.PX;
    }],
    execute: function () {
      exports({
        adCaption: adCaption,
        bevel: bevel,
        drawAt: drawAt,
        drawIcon: drawIcon,
        fitStage: fitStage,
        layer: layer,
        panel: panel,
        place: place,
        point: point,
        rect: rect,
        resizeShield: resizeShield,
        screenPoint: screenPoint,
        scrollArea: scrollArea,
        shield: shield,
        slab: slab,
        sprite: sprite,
        worldToPage: worldToPage
      });
      var C = exports('C', {
        ink: '#221628',
        panel: '#3a2430',
        panelHi: '#583a42',
        wood: '#6b4532',
        woodHi: '#8a5c40',
        woodLo: '#3b2318',
        cream: '#fbe9c8',
        gold: '#ffcf4a',
        goldLo: '#b88020',
        red: '#b8432f',
        redHi: '#de6648',
        dim: '#967878',
        backdrop: '#22161f',
        shade: '#140c12ba',
        green: '#acc194'
      });
      var color = exports('color', function color(hex) {
        return new Color().fromHEX(hex);
      });
      var coins = exports('coins', function coins(value) {
        return value.toLocaleString('en-US');
      });
      var clock = exports('clock', function clock(seconds) {
        var whole = Math.max(0, Math.ceil(seconds));
        return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
      });
      // 几小时的加成写成「1小时57分」，免得被看成整局游戏的限时。
      var duration = exports('duration', function duration(seconds) {
        var whole = Math.max(0, Math.ceil(seconds));
        if (whole < 60) return whole + '秒';
        var minutes = Math.floor(whole / 60);
        return minutes < 60 ? minutes + '分' : Math.floor(minutes / 60) + '小时' + minutes % 60 + '分';
      });
      function adCaption(status) {
        if (status.remaining <= 0) return '今日已用完';
        return '今日剩 ' + status.remaining + ' 次' + (status.cooldownSec > 0 ? ' · ' + clock(status.cooldownSec) : '');
      }
      function fitStage(stage) {
        var _view$getVisibleSize = view.getVisibleSize(),
          width = _view$getVisibleSize.width,
          height = _view$getVisibleSize.height;
        var safe = sys.getSafeAreaRect(false);
        var left = Math.max(0, safe.x);
        var right = Math.min(width, safe.x + safe.width);
        var bottom = Math.max(0, safe.y);
        var top = Math.min(height, safe.y + safe.height);
        if (!(right > left && top > bottom)) {
          left = bottom = 0;
          right = width;
          top = height;
        }
        if (typeof wx !== 'undefined') {
          var capsule = wx.getMenuButtonBoundingClientRect == null ? void 0 : wx.getMenuButtonBoundingClientRect();
          var windowHeight = wx.getWindowInfo == null ? void 0 : wx.getWindowInfo().windowHeight;
          if (capsule && windowHeight && capsule.bottom > 0 && capsule.bottom + 4 < windowHeight) {
            // 微信胶囊以窗口顶部为原点，Canvas 安全区以底部为原点。
            top = Math.min(top, height * (1 - (capsule.bottom + 4) / windowHeight));
          }
        }
        var centerX = (left + right) / 2;
        var centerY = (bottom + top) / 2;
        var scale = Math.min(1, (right - left) / (WIDTH * PX), (top - bottom) / (HEIGHT * PX));
        var unit = PX * scale;
        stage.setPosition(centerX - width / 2, centerY - height / 2, 0);
        stage.setScale(scale, scale, 1);
        return {
          extra: Math.max(0, ((top - bottom) / unit - HEIGHT) / 2),
          visible: {
            x: WIDTH / 2 - centerX / unit,
            y: HEIGHT / 2 - (height - centerY) / unit,
            w: width / unit,
            h: height / unit
          }
        };
      }
      var PANEL = exports('PANEL', [C.panel, C.panelHi, C.ink]);
      var WOOD = exports('WOOD', [C.wood, C.woodHi, C.woodLo]);
      var RED = exports('RED', [C.red, C.redHi, C.woodLo]);
      var LOCKED = exports('LOCKED', ['#301f2b', '#46303a', C.ink]);
      function point(x, y) {
        return new Vec3((x - WIDTH / 2) * PX, (HEIGHT / 2 - y) * PX, 0);
      }
      function place(node, x, y) {
        node.setPosition(point(x, y));
      }
      function layer(parent, name) {
        var node = new Node(name);
        node.layer = parent.layer;
        parent.addChild(node);
        return node;
      }
      function scrollArea(parent, name, box, contentHeight) {
        var root = layer(parent, name);
        place(root, box.x, box.y);
        var rootBox = root.addComponent(UITransform);
        rootBox.setAnchorPoint(0, 1);
        rootBox.setContentSize(box.w * PX, box.h * PX);
        var viewport = layer(root, '滚动裁剪区');
        var viewportBox = viewport.addComponent(UITransform);
        viewportBox.setAnchorPoint(0, 1);
        viewportBox.setContentSize(box.w * PX, box.h * PX);
        viewport.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
        var content = layer(viewport, '滚动内容');
        var contentBox = content.addComponent(UITransform);
        contentBox.setAnchorPoint(0, 1);
        var body = layer(content, '内容');
        body.setPosition(WIDTH / 2 * PX, -HEIGHT / 2 * PX, 0);
        var height = typeof contentHeight === 'number' ? contentHeight : contentHeight(body);
        contentBox.setContentSize(box.w * PX, Math.max(box.h, height) * PX);
        var scroll = root.addComponent(ScrollView);
        scroll.horizontal = false;
        scroll.content = content;
        return body;
      }
      function rect(g, x, y, w, h, fill) {
        if (w <= 0 || h <= 0) return;
        g.fillColor = color(fill);
        g.rect(x * PX, -(y + h) * PX, w * PX, h * PX);
        g.fill();
      }
      function ellipse(g, x, y, rx, ry, fill) {
        g.fillColor = color(fill);
        g.ellipse(x * PX, -y * PX, rx * PX, ry * PX);
        g.fill();
      }
      function polygon(g, vertices, fill) {
        g.fillColor = color(fill);
        var _vertices$ = vertices[0],
          x = _vertices$[0],
          y = _vertices$[1];
        g.moveTo(x * PX, -y * PX);
        for (var _iterator = _createForOfIteratorHelperLoose(vertices.slice(1)), _step; !(_step = _iterator()).done;) {
          var _step$value = _step.value,
            vx = _step$value[0],
            vy = _step$value[1];
          g.lineTo(vx * PX, -vy * PX);
        }
        g.close();
        g.fill();
      }
      function bevel(g, w, h, theme) {
        var fill = theme[0],
          light = theme[1],
          shade = theme[2];
        rect(g, 0, 0, w, h, C.ink);
        rect(g, 1, 1, w - 2, h - 2, fill);
        rect(g, 2, 1, w - 4, 1, light);
        rect(g, 2, h - 3, w - 4, 2, shade);
      }
      function drawAt(parent, name, x, y) {
        var node = layer(parent, name);
        place(node, x, y);
        return node.addComponent(Graphics);
      }
      function slab(parent, name, box, fill) {
        var g = drawAt(parent, name, box.x, box.y);
        rect(g, 0, 0, box.w, box.h, fill);
        return g;
      }
      function panel(parent, name, box, theme) {
        if (theme === void 0) {
          theme = PANEL;
        }
        var g = drawAt(parent, name, box.x, box.y);
        bevel(g, box.w, box.h, theme);
        return g;
      }
      function shield(parent) {
        var g = drawAt(parent, '挡住下层点击', 0, 0);
        g.node.getComponent(UITransform).setAnchorPoint(0, 1);
        g.node.addComponent(BlockInputEvents);
        return g;
      }
      function resizeShield(g, box, fill) {
        place(g.node, box.x, box.y);
        g.node.getComponent(UITransform).setContentSize(box.w * PX, box.h * PX);
        g.clear();
        rect(g, 0, 0, box.w, box.h, fill);
      }
      function sprite(parent, name, frame, factor, tint) {
        if (factor === void 0) {
          factor = 1;
        }
        var node = layer(parent, name);
        var image = node.addComponent(Sprite);
        image.sizeMode = Sprite.SizeMode.RAW;
        image.spriteFrame = frame;
        if (tint) image.color = tint;
        node.setScale(PX * factor, PX * factor, 1);
        return node;
      }
      var Layout = exports('Layout', /*#__PURE__*/function () {
        function Layout(font, clickSound) {
          this.innNameSystemFont = false;
          this.font = font;
          this.clickSound = clickSound;
        }
        var _proto = Layout.prototype;
        _proto.onClick = function onClick(node, action) {
          var _this = this;
          node.on(Button.EventType.CLICK, function () {
            _this.clickSound == null || _this.clickSound();
            action();
          });
        };
        _proto.label = function label(parent, text, x, y, style) {
          if (style === void 0) {
            style = {};
          }
          var node = layer(parent, '文字');
          place(node, x, y);
          return this.localLabel(node, text, 0, 0, style);
        }

        // 以父节点坐标为原点放置文字，供角色占位和随节点移动的特效共用。
        ;

        _proto.localLabel = function localLabel(parent, text, x, y, style) {
          var _style$size, _style$ink;
          if (style === void 0) {
            style = {};
          }
          var node = layer(parent, text || '数值');
          node.setPosition(x * PX, -y * PX);
          var label = node.addComponent(Label);
          var size = ((_style$size = style.size) != null ? _style$size : style.large ? 24 : 12) * PX;
          if (this.font) label.font = this.font;
          label.fontSize = size;
          label.lineHeight = size;
          label.color = color((_style$ink = style.ink) != null ? _style$ink : C.cream);
          label.horizontalAlign = style.align === 'right' ? Label.HorizontalAlign.RIGHT : style.align === 'center' ? Label.HorizontalAlign.CENTER : Label.HorizontalAlign.LEFT;
          label.verticalAlign = style.wrap ? Label.VerticalAlign.TOP : Label.VerticalAlign.CENTER;
          var transform = node.getComponent(UITransform);
          transform.setAnchorPoint(style.align === 'right' ? 1 : style.align === 'center' ? 0.5 : 0, style.wrap ? 1 : 0.5);
          if (style.wrap) {
            transform.setContentSize(style.wrap.width * PX, style.wrap.height * PX);
            label.overflow = Label.Overflow.CLAMP;
            label.enableWrapText = true;
          } else {
            label.overflow = Label.Overflow.NONE;
          }
          label.string = text;
          return label;
        };
        _proto.userLabel = function userLabel(parent, text, x, y, width, style) {
          if (style === void 0) {
            style = {};
          }
          var label = this.label(parent, '', x, y, style);
          this.setUserText(label, text, width);
          return label;
        };
        _proto.setUserText = function setUserText(label, text, width) {
          var _font$fntConfig;
          var font = this.font;
          var glyphs = font instanceof BitmapFont ? (_font$fntConfig = font.fntConfig) == null ? void 0 : _font$fntConfig.fontDefDictionary : undefined;
          var missing = font instanceof BitmapFont && Array.from(text).some(function (_char) {
            return !(glyphs != null && glyphs[_char.codePointAt(0)]);
          });
          if (missing || !font) label.useSystemFont = true;else label.font = font;
          this.innNameSystemFont = label.useSystemFont;
          this.shrinkToFit(label, width);
          label.string = text;
        };
        _proto.shrinkToFit = function shrinkToFit(label, width, height) {
          var _font$fntConfig2, _font$fntConfig3;
          var font = label.font;
          label.overflow = Label.Overflow.SHRINK;
          label.enableWrapText = false;
          var boxHeight = height === undefined ? Math.ceil(label.fontSize * 1.5) : height * PX;
          // 位图 SHRINK 会把原始行高乘以字体缩放倍数；TTF 和系统字体直接用像素行高。
          label.lineHeight = font instanceof BitmapFont && !label.useSystemFont ? ((_font$fntConfig2 = font.fntConfig) == null ? void 0 : _font$fntConfig2.commonHeight) || ((_font$fntConfig3 = font.fntConfig) == null ? void 0 : _font$fntConfig3.fontSize) || 12 : label.fontSize;
          label.node.getComponent(UITransform).setContentSize(width * PX, boxHeight);
        };
        _proto.button = function button(parent, name, box, text, action, theme, icon, captionSize) {
          if (theme === void 0) {
            theme = WOOD;
          }
          return new PixelButton(this, parent, name, box, text, action, theme, icon, captionSize);
        };
        return Layout;
      }());
      var PixelButton = exports('PixelButton', /*#__PURE__*/function () {
        function PixelButton(layout, parent, name, box, text, action, theme, icon, captionSize) {
          this.node = void 0;
          this.graphic = void 0;
          this.caption = void 0;
          this.control = void 0;
          this.enabled = true;
          this.box = box;
          this.theme = theme;
          this.icon = icon;
          this.graphic = panel(parent, name, box, theme);
          this.node = this.graphic.node;
          var hit = this.node.getComponent(UITransform);
          hit.setContentSize(box.w * PX, box.h * PX);
          hit.setAnchorPoint(0, 1);
          this.control = this.node.addComponent(Button);
          this.control.transition = Button.Transition.NONE;
          layout.onClick(this.node, action);
          if (icon) drawIcon(this.graphic, icon, (box.w - 16) / 2, 8);
          if (text) {
            this.caption = layout.localLabel(this.node, text, box.w / 2, icon ? box.h - 16 : box.h / 2, {
              align: 'center',
              size: captionSize
            });
          }
        }
        var _proto2 = PixelButton.prototype;
        _proto2.setEnabled = function setEnabled(enabled) {
          if (this.enabled === enabled) return;
          this.enabled = enabled;
          this.control.interactable = enabled;
          if (this.caption) this.caption.color = color(enabled ? C.cream : C.dim);
          this.graphic.clear();
          bevel(this.graphic, this.box.w, this.box.h, enabled ? this.theme : LOCKED);
          if (this.icon) drawIcon(this.graphic, this.icon, (this.box.w - 16) / 2, 8);
        };
        return PixelButton;
      }());
      function drawIcon(g, icon, x, y) {
        switch (icon) {
          case 'hammer':
            rect(g, x + 6, y + 5, 3, 11, C.cream);
            rect(g, x + 2, y + 2, 12, 6, C.goldLo);
            rect(g, x + 2, y + 2, 12, 4, C.gold);
            break;
          case 'staff':
            rect(g, x + 2, y + 6, 12, 7, C.gold);
            rect(g, x + 2, y + 2, 3, 5, C.gold);
            rect(g, x + 11, y + 2, 3, 5, C.gold);
            rect(g, x + 4, y + 8, 2, 2, C.woodLo);
            rect(g, x + 10, y + 8, 2, 2, C.woodLo);
            rect(g, x + 5, y + 13, 6, 2, C.goldLo);
            break;
          case 'bowl':
            polygon(g, [[x + 1, y + 8], [x + 15, y + 8], [x + 13, y + 13], [x + 10, y + 15], [x + 6, y + 15], [x + 3, y + 13]], C.gold);
            rect(g, x + 1, y + 8, 14, 1, C.cream);
            for (var _i = 0, _arr = [5, 10]; _i < _arr.length; _i++) {
              var offset = _arr[_i];
              rect(g, x + offset, y + 2, 1, 4, C.cream);
              rect(g, x + offset + 1, y + 1, 1, 2, C.cream);
            }
            break;
          case 'book':
            rect(g, x + 2, y + 1, 12, 15, C.goldLo);
            rect(g, x + 5, y + 1, 9, 13, C.gold);
            rect(g, x + 7, y + 5, 5, 2, C.cream);
            break;
          case 'play':
            ellipse(g, x + 8, y + 8, 8, 8, C.gold);
            polygon(g, [[x + 6, y + 4], [x + 6, y + 12], [x + 12, y + 8]], C.red);
            break;
          case 'bolt':
            polygon(g, [[x + 5, y], [x + 10, y], [x + 7, y + 5], [x + 11, y + 5], [x + 3, y + 13], [x + 5, y + 7], [x + 1, y + 7]], C.gold);
            break;
          case 'leaf':
            polygon(g, [[x, y + 9], [x + 4, y + 3], [x + 15, y], [x + 13, y + 9], [x + 7, y + 13], [x + 2, y + 12]], '#749454');
            drawIcon(g, 'coin', x + 3, y + 2);
            rect(g, x + 1, y + 11, 4, 1, C.green);
            break;
          case 'coin':
            ellipse(g, x + 5, y + 5, 5, 5, C.goldLo);
            ellipse(g, x + 4.5, y + 4.5, 4.5, 4.5, C.gold);
            rect(g, x + 3, y + 3, 3, 3, C.goldLo);
            break;
          case 'lock':
            rect(g, x + 3, y + 4, 6, 6, C.panelHi);
            rect(g, x + 4, y + 1, 4, 5, C.panelHi);
            rect(g, x + 5, y + 2, 2, 3, C.ink);
            rect(g, x + 5, y + 6, 2, 2, C.ink);
            break;
          case 'check':
            polygon(g, [[x, y + 5], [x + 2, y + 3], [x + 4, y + 5], [x + 9, y], [x + 11, y + 2], [x + 4, y + 9]], C.green);
            break;
        }
      }
      var Progress = exports('Progress', /*#__PURE__*/function () {
        function Progress(parent, box, fillColor) {
          if (fillColor === void 0) {
            fillColor = C.gold;
          }
          this.current = -1;
          this.fill = void 0;
          this.width = void 0;
          this.height = void 0;
          this.fillColor = fillColor;
          slab(parent, '进度槽', box, C.ink);
          this.fill = drawAt(parent, '进度', box.x + 1, box.y + 1);
          this.width = box.w - 2;
          this.height = box.h - 2;
        }
        var _proto3 = Progress.prototype;
        _proto3.sync = function sync(fraction) {
          var width = Math.round(this.width * Math.min(1, Math.max(0, fraction)));
          if (width === this.current) return;
          this.current = width;
          this.fill.clear();
          rect(this.fill, 0, 0, width, this.height, this.fillColor);
        };
        return Progress;
      }());

      // 用相机投影取得画布设备像素，再换算成浏览器点击使用的视口 CSS 像素。
      function screenPoint(parent, camera, x, y) {
        var local = point(x, y);
        return worldToPage(camera, Vec3.transformMat4(local, local, parent.worldMatrix));
      }

      /** 世界坐标 → 网页中的 CSS 像素坐标（调试钩子给自动化点击用）。 */
      function worldToPage(camera, world) {
        var pixel = camera.worldToScreen(world);
        var _screen$windowSize = screen.windowSize,
          width = _screen$windowSize.width,
          height = _screen$windowSize.height;
        var dom = game.canvas;
        var bounds = dom == null ? void 0 : dom.getBoundingClientRect();
        if (bounds && width > 0 && height > 0) {
          return [bounds.left + pixel.x * bounds.width / width, bounds.top + (height - pixel.y) * bounds.height / height];
        }
        return [pixel.x, height - pixel.y];
      }
    }
  };
});

System.register("chunks:///_virtual/LobbyExtras.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './goals.ts', './dishes.ts', './art.ts', './config.ts', './layout.ts', './Keepsake.ts'], function (exports) {
  var _createClass, Button, UIOpacity, Graphics, UITransform, unlocked, goalView, DISHES, YOKAI_BY_ID, PX, HEIGHT, WIDTH, rect, C, coins, layer, place, drawAt, panel, WOOD, keepsakeIcon;
  return {
    setters: [function (module) {
      _createClass = module.createClass;
    }, function (module) {
      Button = module.Button;
      UIOpacity = module.UIOpacity;
      Graphics = module.Graphics;
      UITransform = module.UITransform;
    }, function (module) {
      unlocked = module.unlocked;
      goalView = module.goalView;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      PX = module.PX;
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
    }, function (module) {
      rect = module.rect;
      C = module.C;
      coins = module.coins;
      layer = module.layer;
      place = module.place;
      drawAt = module.drawAt;
      panel = module.panel;
      WOOD = module.WOOD;
    }, function (module) {
      keepsakeIcon = module.keepsakeIcon;
    }],
    execute: function () {
      // 逻辑像素中心，依次对应门帘、窗边、柜台正面、墙面、屋檐。
      var SLOTS = [[153, 104], [85, 87], [87, 163], [44, 99], [176, 78]];
      var BAG_X = 71;
      var BAG_Y = 159;
      var BURST_SECONDS = 0.55;
      var REWARD_SECONDS = 2.5;
      var LobbyExtras = exports('LobbyExtras', /*#__PURE__*/function () {
        function LobbyExtras(parent, feedback, layout, assets, actions) {
          this.bag = void 0;
          this.rankingTarget = void 0;
          this.bagArt = void 0;
          this.bagCount = void 0;
          this.burst = void 0;
          this.reward = void 0;
          this.rewardCard = void 0;
          this.boardTitle = void 0;
          this.slots = void 0;
          this.board = void 0;
          this.shelfKey = '';
          this.openedAt = -Infinity;
          this.parent = parent;
          this.layout = layout;
          this.assets = assets;
          this.slots = SLOTS.map(function (_ref, slot) {
            var x = _ref[0],
              y = _ref[1];
            var marker = layout.button(parent, '展示位 ' + (slot + 1), {
              x: x - 10,
              y: y - 10,
              w: 20,
              h: 20
            }, '', function () {
              return actions.openSlot(slot);
            }).node;
            var outline = marker.getComponent(Graphics);
            outline.clear();
            rect(outline, 7, 17, 6, 1, '#fbe9c866');
            outline.enabled = false;
            return {
              outline: outline
            };
          });
          var board = layout.button(parent, '今夜特供', {
            x: 5,
            y: 75,
            w: 56,
            h: 18
          }, '', actions.openKitchen).node;
          this.board = board;
          this.boardTitle = layout.localLabel(board, '今夜特供', 28, 9, {
            size: 12,
            align: 'center',
            ink: C.gold
          });
          this.rankingTarget = layout.button(parent, '名宿榜', {
            x: 100,
            y: 95,
            w: 38,
            h: 16
          }, '', actions.openRanking).node;
          layout.localLabel(this.rankingTarget, '名宿榜', 19, 8, {
            size: 10,
            align: 'center',
            ink: C.gold
          });

          // 袋身和角标共用同一热区，盖在大堂装饰和展示位之上。
          this.bag = layer(feedback, '礼袋');
          place(this.bag, BAG_X, BAG_Y);
          this.bag.addComponent(UITransform).setContentSize(28 * PX, 24 * PX);
          var button = this.bag.addComponent(Button);
          button.transition = Button.Transition.NONE;
          layout.onClick(this.bag, actions.openBag);
          this.bagArt = layer(this.bag, '像素礼袋');
          this.bagArt.addComponent(UIOpacity);
          var bag = this.bagArt.addComponent(Graphics);
          rect(bag, -7, -6, 14, 14, C.ink);
          rect(bag, -9, -2, 18, 8, C.ink);
          rect(bag, -8, -1, 16, 6, C.red);
          rect(bag, -6, -4, 12, 11, C.red);
          rect(bag, -5, -7, 10, 3, C.goldLo);
          rect(bag, -6, -5, 12, 2, C.gold);
          rect(bag, -5, 0, 2, 5, C.redHi);
          rect(bag, -2, 0, 4, 4, C.goldLo);
          rect(bag, -1, 1, 2, 2, C.gold);
          var badge = drawAt(this.bag, '可领礼袋角标', WIDTH / 2, HEIGHT / 2);
          rect(badge, 5, -12, 8, 9, C.ink);
          rect(badge, 6, -11, 6, 7, C.goldLo);
          this.bagCount = layout.localLabel(badge.node, '', 9, -8, {
            size: 8,
            align: 'center'
          });
          this.burst = drawAt(feedback, '拆袋火花', BAG_X, BAG_Y - 4);
          this.rewardCard = layer(feedback, '礼袋奖励');
          panel(this.rewardCard, '礼袋奖励底板', {
            x: 23,
            y: 137,
            w: 170,
            h: 17
          }, WOOD);
          this.reward = layout.label(this.rewardCard, '', 108, 140, {
            size: 10,
            ink: C.gold,
            align: 'center',
            wrap: {
              width: 164,
              height: 12
            }
          });
        }
        var _proto = LobbyExtras.prototype;
        _proto.slotTarget = function slotTarget(index) {
          return this.slots[index].outline.node;
        };
        _proto.sync = function sync(state, time) {
          var _goalView$current,
            _this = this;
          var shelfOpen = unlocked(state, 'keepsakes');
          var firstSlotOpen = ((_goalView$current = goalView(state).current) == null ? void 0 : _goalView$current.id) === 'display_keepsake';
          var shelfKey = JSON.stringify([state.shelf, shelfOpen, firstSlotOpen]);
          if (shelfKey !== this.shelfKey) {
            this.shelfKey = shelfKey;
            this.slots.forEach(function (slot, index) {
              if (slot.icon) {
                slot.icon.active = false;
                slot.icon.destroy();
              }
              var id = state.shelf[index];
              var _SLOTS$index = SLOTS[index],
                x = _SLOTS$index[0],
                y = _SLOTS$index[1];
              var visible = shelfOpen || index === 0 && firstSlotOpen;
              slot.outline.node.active = visible;
              slot.outline.enabled = visible && !id;
              slot.icon = visible && id ? keepsakeIcon(_this.parent, _this.layout, _this.assets, id, x - 8, y - 8) : undefined;
            });
          }

          // 窄木牌轮流显示标题和当晚菜单，完整菜单可点开查看。
          var page = Math.floor(time / 2) % (state.featured.length + 1);
          var dish = page && DISHES.find(function (item) {
            return item.id === state.featured[page - 1];
          });
          this.boardTitle.string = dish ? dish.name : '今夜特供';
          this.board.active = unlocked(state, 'featured');
          this.rankingTarget.active = unlocked(state, 'board');
          this.bag.active = unlocked(state, 'bags');
          if (this.bag.active) {
            var available = state.bags > 0;
            this.bag.getComponent(Button).interactable = available;
            this.bagArt.getComponent(UIOpacity).opacity = available ? 255 : 145;
            var count = String(state.bags);
            if (this.bagCount.string !== count) this.bagCount.string = count;
          }
          var elapsed = time - this.openedAt;
          var opening = elapsed < BURST_SECONDS;
          this.bagArt.angle = Math.sin(time * 5) * 6;
          this.rewardCard.active = elapsed < REWARD_SECONDS;
          if (this.rewardCard.active) this.rewardCard.setPosition(0, Math.min(11, elapsed * 7) * PX);
          this.burst.node.active = opening;
          if (opening) {
            this.burst.clear();
            var phase = elapsed / BURST_SECONDS;
            var spread = phase * 15;
            var bagY = 4 - Math.round(Math.sin(phase * Math.PI) * 5);
            var tie = bagY - 5 - Math.round(phase * 10);
            if (phase < 0.8) {
              rect(this.burst, -8, bagY - 2, 16, 10, C.ink);
              rect(this.burst, -7, bagY, 14, 7, C.red);
              rect(this.burst, -6, bagY - 3, 12, 3, C.woodLo);
              rect(this.burst, -6, tie, 12, 3, C.gold);
            }
            for (var _i = 0, _arr = [[-1, -1], [0, -1.5], [1, -0.9], [-1, 0.25], [1, 0.3]]; _i < _arr.length; _i++) {
              var _arr$_i = _arr[_i],
                x = _arr$_i[0],
                y = _arr$_i[1];
              rect(this.burst, Math.round(x * spread), Math.round(y * spread), 2, 2, C.gold);
            }
          }
        };
        _proto.open = function open(loot, time) {
          this.openedAt = time;
          this.reward.string = loot.type === 'bondGift' ? YOKAI_BY_ID.get(loot.yokaiId).name + ' 好感 +' + loot.favServed : (loot.type === 'redPacket' ? '大红包！' : '礼袋开出 ') + coins(loot.amount) + ' 铜钱';
        };
        _proto.clear = function clear() {
          this.openedAt = -Infinity;
        };
        _createClass(LobbyExtras, [{
          key: "featuredTarget",
          get: function get() {
            return this.board;
          }
        }]);
        return LobbyExtras;
      }());
    }
  };
});

System.register("chunks:///_virtual/LobbyView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './art.ts', './assets.ts', './config.ts', './staff2.ts', './state.ts', './goals.ts', './layout.ts', './Portrait.ts', './RoomsView.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _createClass, Tween, tween, UITransform, Sprite, Node, Graphics, YOKAI_BY_ID, STAFF_ART, lobbyFrame, PX, STAFF_IDS, STAFF, inn, color, place, point, layer, sprite, drawAt, rect, C, portrait, footSprite, roomBox;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
    }, function (module) {
      Tween = module.Tween;
      tween = module.tween;
      UITransform = module.UITransform;
      Sprite = module.Sprite;
      Node = module.Node;
      Graphics = module.Graphics;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
      STAFF_ART = module.STAFF_ART;
    }, function (module) {
      lobbyFrame = module.lobbyFrame;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      STAFF_IDS = module.STAFF_IDS;
      STAFF = module.STAFF;
    }, function (module) {
      inn = module.inn;
    }, null, function (module) {
      color = module.color;
      place = module.place;
      point = module.point;
      layer = module.layer;
      sprite = module.sprite;
      drawAt = module.drawAt;
      rect = module.rect;
      C = module.C;
    }, function (module) {
      portrait = module.portrait;
      footSprite = module.footSprite;
    }, function (module) {
      roomBox = module.roomBox;
    }],
    execute: function () {
      var QUEUE_X = [42, 105, 162];
      var FLOOR_Y = 191;
      var DOOR_X = 230;
      var RECENT_SECONDS = 2;

      // 逻辑像素脚点。伙计层在住客动线和所有可点击票据下方。
      var STAFF_POSITION = {
        waiter: [133, 176],
        accountant: [114, 142],
        greeter: [188, 170],
        chef: [25, 174]
      };
      var LobbyView = exports('LobbyView', /*#__PURE__*/function () {
        function LobbyView(background, motion, layout, assets) {
          var _this = this;
          this.backdropDetails = void 0;
          this.scenery = void 0;
          this.lights = void 0;
          this.ceilingRows = 0;
          this.keeper = void 0;
          this.actors = void 0;
          this.staff = new Map();
          this.abacus = void 0;
          this.queued = [];
          this.roomGuests = void 0;
          this.transfers = new Map();
          this.layout = layout;
          this.assets = assets;
          var scenery = sprite(background, '大堂背景', lobbyFrame(assets.lobbyTexture, this.ceilingRows));
          scenery.getComponent(UITransform).setAnchorPoint(0.5, 0);
          place(scenery, 108, 196);
          this.scenery = scenery.getComponent(Sprite);
          scenery.once(Node.EventType.NODE_DESTROYED, function () {
            var _this$scenery$spriteF;
            return (_this$scenery$spriteF = _this.scenery.spriteFrame) == null ? void 0 : _this$scenery$spriteF.destroy();
          });
          this.backdropDetails = layer(background, '天象与客栈地标');
          var lights = drawAt(background, '灯火通明灯光', 0, 0);
          for (var _i = 0, _arr = [[67, 72, 7], [170, 72, 7], [29, 102, 4], [46, 102, 4], [63, 102, 4], [80, 102, 4], [97, 102, 4]]; _i < _arr.length; _i++) {
            var _arr$_i = _arr[_i],
              x = _arr$_i[0],
              y = _arr$_i[1],
              size = _arr$_i[2];
            rect(lights, x - size, y - size + 2, size * 2 + 1, size * 2 - 2, '#ffae4133');
            rect(lights, x - size + 2, y - size, size * 2 - 3, size * 2 + 1, '#ffae4144');
            rect(lights, x - 1, y - 2, 3, 5, '#ffe29ec0');
          }
          this.lights = lights.node;
          this.lights.active = false;
          this.keeper = footSprite(background, '掌柜', assets.sprites.get('keeper'), 1, true);
          place(this.keeper, 66, 148);
          place(sprite(background, '前层柜台', assets.counter), 64.5, 154);
          for (var _iterator = _createForOfIteratorHelperLoose(STAFF_IDS), _step; !(_step = _iterator()).done;) {
            var id = _step.value;
            var node = layer(background, STAFF[id].name);
            var art = portrait(node, layout, assets, STAFF_ART[id], {
              warm: true
            });
            place.apply(void 0, [node].concat(STAFF_POSITION[id]));
            node.active = false;
            this.staff.set(id, {
              node: node,
              art: art
            });
          }
          this.abacus = layer(this.staff.get('accountant').node, '算盘');
          this.abacus.setPosition(14 * PX, 16 * PX);
          var g = this.abacus.addComponent(Graphics);
          rect(g, -7, -4, 14, 9, C.ink);
          rect(g, -6, -3, 12, 7, C.woodHi);
          rect(g, -5, 0, 10, 1, C.woodLo);
          for (var _i2 = 0, _arr2 = [-4, 0, 4]; _i2 < _arr2.length; _i2++) {
            var _x = _arr2[_i2];
            rect(g, _x - 1, -2, 2, 2, C.gold);
            rect(g, _x - 1, 1, 2, 2, C.goldLo);
          }
          this.actors = layer(motion, '大堂里的客人');
        }
        var _proto = LobbyView.prototype;
        _proto.resize = function resize(extraHeight) {
          // 底部固定在客房上沿，只向上多取像素图；用完原图之后由相机底色补齐。
          var ceilingRows = Math.min(100, Math.ceil(extraHeight));
          if (this.ceilingRows === ceilingRows) return;
          this.ceilingRows = ceilingRows;
          var previous = this.scenery.spriteFrame;
          this.scenery.spriteFrame = lobbyFrame(this.assets.lobbyTexture, ceilingRows);
          previous == null || previous.destroy();
        };
        _proto.setFever = function setFever(fever) {
          if (this.lights.active === fever) return;
          this.lights.active = fever;
          this.scenery.color = color(fever ? '#fff5dc' : '#ffffff');
        };
        _proto.isMoving = function isMoving(index, guest) {
          var _this$transfers$get;
          return ((_this$transfers$get = this.transfers.get(index)) == null ? void 0 : _this$transfers$get.guest) === guest;
        };
        _proto.sync = function sync(state, events, animationTime, visibleRooms) {
          var _this2 = this;
          var shop = inn(state);
          var previous = this.roomGuests;
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.transfers), _step2; !(_step2 = _iterator2()).done;) {
            var _shop$rooms$index;
            var _step2$value = _step2.value,
              index = _step2$value[0],
              transfer = _step2$value[1];
            if (((_shop$rooms$index = shop.rooms[index]) == null ? void 0 : _shop$rooms$index.guest) !== transfer.guest) {
              this.remove(transfer.node);
              this.transfers["delete"](index);
            }
          }
          var waiting = [].concat(this.queued);
          shop.rooms.forEach(function (_ref, index) {
            var _waiting$;
            var guest = _ref.guest;
            if (!guest || !previous || previous[index] === guest) return;
            var age = shop.businessSec - (guest.due - YOKAI_BY_ID.get(guest.yokaiId).staySec);
            if (age > RECENT_SECONDS * 2) return;
            // 核心按队列先后分房。用队首的现有立绘做转场，瞬间入住的客人从门口出现。
            var fromLobby = ((_waiting$ = waiting[0]) == null ? void 0 : _waiting$.id) === guest.yokaiId ? waiting.shift() : undefined;
            _this2.enterRoom(index, guest, fromLobby);
          });
          this.queued = shop.lobby.map(function (id, index) {
            var match = waiting.findIndex(function (actor) {
              return actor.id === id;
            });
            var actor = match >= 0 ? waiting.splice(match, 1)[0] : _this2.makeActor(id, previous ? DOOR_X : QUEUE_X[index]);
            var x = QUEUE_X[index];
            if (x !== actor.destination) _this2.slide(actor, x);
            return actor;
          });
          for (var _iterator3 = _createForOfIteratorHelperLoose(waiting), _step3; !(_step3 = _iterator3()).done;) {
            var actor = _step3.value;
            this.remove(actor.node);
          }
          this.roomGuests = shop.rooms.map(function (room) {
            return room.guest;
          });
          place(this.keeper, 66, 148 - this.bob(animationTime, 2.9));
          this.queued.forEach(function (actor, index) {
            actor.art.setPosition(0, _this2.bob(animationTime, 1.8 + index * 0.47) * PX);
          });
          var rejected = events.filter(function (event) {
            return event.type === 'guestLeftNoRoom' && event.at >= state.nowSec - RECENT_SECONDS;
          });
          for (var _iterator4 = _createForOfIteratorHelperLoose(rejected.slice(-3)), _step4; !(_step4 = _iterator4()).done;) {
            var event = _step4.value;
            if (event.type === 'guestLeftNoRoom') this.turnAway(event.yokaiId);
          }
          this.syncStaff(state, events, animationTime, visibleRooms);
        };
        _proto.clear = function clear() {
          for (var _i3 = 0, _Array$from = Array.from(this.actors.children); _i3 < _Array$from.length; _i3++) {
            var node = _Array$from[_i3];
            this.remove(node);
          }
          this.queued = [];
          this.roomGuests = undefined;
          this.transfers.clear();
          for (var _iterator5 = _createForOfIteratorHelperLoose(STAFF_IDS), _step5; !(_step5 = _iterator5()).done;) {
            var id = _step5.value;
            var _ref2 = this.staff.get(id),
              _node = _ref2.node;
            Tween.stopAllByTarget(_node);
            place.apply(void 0, [_node].concat(STAFF_POSITION[id]));
            _node.active = false;
          }
          Tween.stopAllByTarget(this.abacus);
          this.abacus.angle = 0;
        };
        _proto.syncStaff = function syncStaff(state, events, time, visibleRooms) {
          var _this3 = this;
          STAFF_IDS.forEach(function (id, index) {
            var _ref3 = _this3.staff.get(id),
              node = _ref3.node,
              art = _ref3.art;
            node.active = state.staff[id] !== undefined;
            if (node.active) art.setPosition(0, _this3.bob(time + index * 0.4, 2.3 + index * 0.25) * PX);
          });
          var servedRoom;
          var countedLeaf = false;
          for (var _iterator6 = _createForOfIteratorHelperLoose(events), _step6; !(_step6 = _iterator6()).done;) {
            var event = _step6.value;
            if (event.at < state.nowSec - RECENT_SECONDS) continue;
            if (event.type === 'orderServed' && event.auto) servedRoom = event.roomIndex;
            if (event.type === 'guestPaid' && event.auto) countedLeaf = true;
          }
          var waiter = this.staff.get('waiter').node;
          if (servedRoom !== undefined && waiter.active) {
            var _STAFF_POSITION$waite = STAFF_POSITION.waiter,
              x = _STAFF_POSITION$waite[0],
              y = _STAFF_POSITION$waite[1];
            var roomX = roomBox(servedRoom, visibleRooms).x + 38;
            var dx = Math.round(Math.max(-16, Math.min(16, (roomX - x) / 4)));
            Tween.stopAllByTarget(waiter);
            tween(waiter).to(0.14, {
              position: point(x + dx / 2, y - 7)
            }, {
              easing: 'quadOut'
            }).to(0.14, {
              position: point(x + dx, y + 4)
            }, {
              easing: 'quadIn'
            }).to(0.18, {
              position: point(x, y)
            }, {
              easing: 'quadOut'
            }).start();
          }
          if (countedLeaf && this.staff.get('accountant').node.active) {
            Tween.stopAllByTarget(this.abacus);
            tween(this.abacus).to(0.12, {
              angle: -22
            }).to(0.15, {
              angle: 22
            }).to(0.18, {
              angle: 0
            }).start();
          }
        };
        _proto.bob = function bob(time, period) {
          return Number(Math.sin(time * 2 * Math.PI / period) >= 0);
        };
        _proto.makeActor = function makeActor(id, x, factor) {
          if (factor === void 0) {
            factor = 1;
          }
          var node = layer(this.actors, '移动中的客人');
          var art = portrait(node, this.layout, this.assets, id, {
            warm: true,
            factor: factor
          });
          place(node, x, FLOOR_Y);
          return {
            id: id,
            node: node,
            art: art,
            destination: x
          };
        };
        _proto.slide = function slide(actor, x) {
          Tween.stopAllByTarget(actor.node);
          actor.destination = x;
          tween(actor.node).to(0.35, {
            position: point(x, FLOOR_Y)
          }, {
            easing: 'quadOut'
          }).start();
        };
        _proto.enterRoom = function enterRoom(index, guest, fromLobby) {
          var _this4 = this;
          // 保留大堂的起点，住客头像只显示在分配到的客房里。
          var actor = fromLobby != null ? fromLobby : this.makeActor(guest.yokaiId, DOOR_X);
          Tween.stopAllByTarget(actor.node);
          this.transfers.set(index, {
            guest: guest,
            node: actor.node
          });
          var motion = tween(actor.node);
          if (!fromLobby) motion.to(0.32, {
            position: point(168, FLOOR_Y)
          }, {
            easing: 'quadOut'
          });
          // 在大堂结束入住动线，由目标客房原位显示头像。
          motion.delay(0.12).call(function () {
            var _this4$transfers$get;
            if (((_this4$transfers$get = _this4.transfers.get(index)) == null ? void 0 : _this4$transfers$get.node) === actor.node) _this4.transfers["delete"](index);
            actor.node.destroy();
          }).start();
        };
        _proto.turnAway = function turnAway(id) {
          var _this$makeActor = this.makeActor(id, DOOR_X, 0.85),
            node = _this$makeActor.node;
          tween(node).to(0.27, {
            position: point(190, 183)
          }, {
            easing: 'quadOut'
          }).to(0.09, {
            angle: -9
          }).to(0.13, {
            angle: 9
          }).to(0.09, {
            angle: 0
          }).to(0.36, {
            position: point(DOOR_X, 183)
          }, {
            easing: 'quadIn'
          }).call(function () {
            return node.destroy();
          }).start();
        };
        _proto.remove = function remove(node) {
          Tween.stopAllByTarget(node);
          node.active = false;
          node.destroy();
        };
        _createClass(LobbyView, [{
          key: "lit",
          get: function get() {
            return this.lights.active;
          }
        }]);
        return LobbyView;
      }());
    }
  };
});

System.register("chunks:///_virtual/modifiers.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './bags.ts', './bonds2.ts', './keepsakes.ts', './landmarks.ts', './staff2.ts', './weather2.ts', './yokai.ts', './state.ts', './weather.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, OPENING, arrivalInterval, roomMultiplier, RULES, BELL, SERVICE, FEATURED, DISH_STARS, BAGS, BOND_LEVELS, KEEPSAKES, LANDMARKS, STAFF, WEATHER, YOKAI, inn, weatherFor, currentWeather;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      OPENING = module.OPENING;
      arrivalInterval = module.arrivalInterval;
      roomMultiplier = module.roomMultiplier;
      RULES = module.RULES;
      BELL = module.BELL;
      SERVICE = module.SERVICE;
      FEATURED = module.FEATURED;
      DISH_STARS = module.DISH_STARS;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      BOND_LEVELS = module.BOND_LEVELS;
    }, function (module) {
      KEEPSAKES = module.KEEPSAKES;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      STAFF = module.STAFF;
    }, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      weatherFor = module.weatherFor;
      currentWeather = module.currentWeather;
    }],
    execute: function () {
      exports({
        formatMul: formatMul,
        modifiers: modifiers
      });
      function formatMul(x) {
        return String(Number(x.toFixed(2)));
      }
      function modifiers(state, innIndex, nowSec, ctx) {
        var _state$staff$waiter, _state$staff$accounta, _state$staff$greeter, _state$staff$chef, _STAFF$greeter$arriva, _ctx$mode, _STAFF$waiter$chance$, _STAFF$waiter$delay$w, _STAFF$accountant$cha, _STAFF$accountant$del, _STAFF$accountant$int, _ctx$mode2, _STAFF$greeter$rare$g, _STAFF$chef$fee$chef, _STAFF$chef$offline$c, _ctx$aromaAt, _state$service$active;
        if (innIndex === void 0) {
          innIndex = state.activeInn;
        }
        if (nowSec === void 0) {
          nowSec = state.nowSec;
        }
        var current = inn(state, innIndex);
        var waiter = ((_state$staff$waiter = state.staff.waiter) != null ? _state$staff$waiter : 0) - 1;
        var accountant = ((_state$staff$accounta = state.staff.accountant) != null ? _state$staff$accounta : 0) - 1;
        var greeter = ((_state$staff$greeter = state.staff.greeter) != null ? _state$staff$greeter : 0) - 1;
        var chef = ((_state$staff$chef = state.staff.chef) != null ? _state$staff$chef : 0) - 1;
        var arrivalSpeed = (_STAFF$greeter$arriva = STAFF.greeter.arrival[greeter]) != null ? _STAFF$greeter$arriva : 1;
        var opening = state.innLevel <= OPENING.maxLevel;
        var fever = ((_ctx$mode = ctx == null ? void 0 : ctx.mode) != null ? _ctx$mode : 'online') === 'online' && state.bell.feverUntil !== null && nowSec < state.bell.feverUntil;
        var feverArrivalMul = fever ? BELL.arrivalMul : 1;
        var signInterval = arrivalInterval(current.signLevel);
        var stayMul = opening ? OPENING.stayFactor : 1;
        var interval = signInterval * (opening ? OPENING.arrivalFactor : 1) / (arrivalSpeed * feverArrivalMul);
        var roomFeeMul = current.rooms.map(function (room) {
          return roomMultiplier(room.level);
        });
        var autoServe = (_STAFF$waiter$chance$ = STAFF.waiter.chance[waiter]) != null ? _STAFF$waiter$chance$ : 0;
        var autoServeDelay = (_STAFF$waiter$delay$w = STAFF.waiter.delay[waiter]) != null ? _STAFF$waiter$delay$w : 0;
        var autoExpose = (_STAFF$accountant$cha = STAFF.accountant.chance[accountant]) != null ? _STAFF$accountant$cha : 0;
        var autoExposeDelay = (_STAFF$accountant$del = STAFF.accountant.delay[accountant]) != null ? _STAFF$accountant$del : 0;
        var autoExposeInterest = (_STAFF$accountant$int = STAFF.accountant.interest[accountant]) != null ? _STAFF$accountant$int : 0;
        var boostSpeed = ((_ctx$mode2 = ctx == null ? void 0 : ctx.mode) != null ? _ctx$mode2 : 'online') === 'online' && nowSec < state.boostUntil ? RULES.boostSpeed : 1;
        var blessed = current.rooms.some(function (room) {
          var _room$guest;
          return ((_room$guest = room.guest) == null ? void 0 : _room$guest.yokaiId) === 'zashiki_warashi';
        });
        var blessingAtOccupancy = function blessingAtOccupancy(occupancy) {
          return 1 + (RULES.blessing - 1) * Math.min(1, occupancy);
        };
        var rareMul = (_STAFF$greeter$rare$g = STAFF.greeter.rare[greeter]) != null ? _STAFF$greeter$rare$g : 1;
        var feeMul = (_STAFF$chef$fee$chef = STAFF.chef.fee[chef]) != null ? _STAFF$chef$fee$chef : 1;
        var landmarkMul = 1;
        var chefOfflineMul = (_STAFF$chef$offline$c = STAFF.chef.offline[chef]) != null ? _STAFF$chef$offline$c : 1;
        var offlineMul = RULES.offlineFactor * chefOfflineMul;
        var offlineCapSec = RULES.offlineLimit;
        var bagLuck = 1;
        var sources = [];
        var rarityFee = {
          common: 1,
          rare: 1,
          legendary: 1
        };
        if (opening) sources.push({
          key: 'opening',
          label: '开店热闹期',
          effect: "\u5230\u5E97\u95F4\u9694 \xD7" + formatMul(OPENING.arrivalFactor) + "\uFF0C\u4F4F\u5E97\u65F6\u957F \xD7" + formatMul(stayMul)
        });
        if (fever) {
          feeMul *= BELL.feeMul;
          sources.push({
            key: 'bellFever',
            label: '灯火通明',
            effect: "\u5230\u5BA2\u901F\u5EA6 \xD7" + formatMul(BELL.arrivalMul) + "\uFF0C\u623F\u8D39 \xD7" + formatMul(BELL.feeMul)
          });
        }
        var aroma = state.service.aroma;
        if ((ctx == null ? void 0 : ctx.mode) !== 'steady' && aroma && ((_ctx$aromaAt = ctx == null ? void 0 : ctx.aromaAt) != null ? _ctx$aromaAt : nowSec) < aroma.until) {
          feeMul *= aroma.multiplier;
          sources.push({
            key: 'serviceAroma',
            label: '今夜余香',
            effect: "\u623F\u8D39 \xD7" + formatMul(aroma.multiplier)
          });
        }
        var serviceComboMul = function serviceComboMul(combo) {
          return Math.min(1 + SERVICE.comboStep * combo, SERVICE.maxComboMul);
        };
        if ((_state$service$active = state.service.active) != null && _state$service$active.combo) sources.push({
          key: 'serviceCombo',
          label: '开席连击',
          effect: "\u7EDD\u8D5E\u9910\u8D39 \xD7" + formatMul(serviceComboMul(state.service.active.combo))
        });
        if (current.signLevel > 1) sources.push({
          key: 'sign',
          label: '招牌',
          effect: signInterval.toFixed(2) + " \u8425\u4E1A\u79D2\u6765\u4E00\u4F4D"
        });
        roomFeeMul.forEach(function (multiplier, index) {
          if (multiplier > 1) sources.push({
            key: "room:" + index,
            label: "\u5BA2\u623F " + (index + 1),
            effect: "\u623F\u8D39 \xD7" + formatMul(multiplier)
          });
        });
        if (blessed) sources.push({
          key: 'blessing',
          label: '座敷童子',
          effect: "\u623F\u8D39 \xD7" + formatMul(RULES.blessing)
        });
        if (boostSpeed > 1) sources.push({
          key: 'boost',
          label: '营业加速',
          effect: "\u8425\u4E1A\u901F\u5EA6 \xD7" + formatMul(boostSpeed)
        });
        function staffSource(id, effect) {
          sources.push({
            key: id,
            label: STAFF[id].name,
            effect: effect
          });
        }
        if (waiter >= 0) staffSource('waiter', autoServe * 100 + "% \u81EA\u52A8\u4E0A\u83DC\uFF0C\u5EF6\u8FDF " + autoServeDelay + " \u79D2");
        if (accountant >= 0) staffSource('accountant', autoExpose * 100 + "% \u81EA\u52A8\u8BC6\u7834\uFF0C\u5EF6\u8FDF " + autoExposeDelay + " \u79D2\uFF0C\u5229\u606F +" + autoExposeInterest * 100 + "%");
        if (greeter >= 0) staffSource('greeter', "\u6765\u5BA2\u901F\u5EA6 \xD7" + formatMul(arrivalSpeed) + "\uFF0C\u7A00\u5BA2\u6743\u91CD \xD7" + formatMul(rareMul));
        if (chef >= 0) staffSource('chef', "\u79BB\u7EBF\u6536\u76CA \xD7" + formatMul(chefOfflineMul) + "\uFF0C\u623F\u8D39 \xD7" + formatMul(feeMul));
        for (var _iterator = _createForOfIteratorHelperLoose(state.shelf), _step; !(_step = _iterator()).done;) {
          var id = _step.value;
          if (id === null || !state.keepsakes.includes(id)) continue;
          var _KEEPSAKES$id = KEEPSAKES[id],
            name = _KEEPSAKES$id.name,
            _effect = _KEEPSAKES$id.effect;
          switch (_effect.kind) {
            case 'offlineCapSec':
              offlineCapSec += _effect.value;
              break;
            case 'offlineMul':
              offlineMul *= _effect.value;
              break;
            case 'rareMul':
              rareMul *= _effect.value;
              break;
            case 'bagLuck':
              bagLuck *= _effect.value;
              break;
            case 'feeMul':
              rarityFee[_effect.rarity] *= _effect.value;
              break;
          }
          var labels = {
            offlineCapSec: "\u79BB\u7EBF\u65F6\u957F +" + _effect.value / 3600 + " \u5C0F\u65F6",
            offlineMul: "\u79BB\u7EBF\u6536\u76CA \xD7" + formatMul(_effect.value),
            rareMul: "\u7A00\u5BA2\u6743\u91CD \xD7" + formatMul(_effect.value),
            bagLuck: "\u5927\u7EA2\u5305\u6982\u7387 \xD7" + formatMul(_effect.value),
            feeMul: "\u5BF9\u5E94\u5996\u602A\u623F\u8D39 \xD7" + formatMul(_effect.value)
          };
          sources.push({
            key: "keepsake:" + id,
            label: name,
            effect: labels[_effect.kind]
          });
        }
        for (var _iterator2 = _createForOfIteratorHelperLoose(LANDMARKS.slice(0, current.landmarks)), _step2; !(_step2 = _iterator2()).done;) {
          var landmark = _step2.value;
          feeMul *= landmark.feeMul;
          landmarkMul *= landmark.feeMul;
          sources.push({
            key: "landmark:" + landmark.name,
            label: landmark.name,
            effect: "\u623F\u8D39\u3001\u5728\u7EBF\u4E0A\u83DC\u5C0F\u8D39 \xD7" + formatMul(landmark.feeMul)
          });
        }
        // 平台首次传入日期后启用自然天象，旧档可先按原倍率展示。
        var weatherId = ctx != null && ctx.ignoreWeatherOverride ? weatherFor(state.daily.day) : currentWeather(state, nowSec);
        var hasWeatherOverride = !(ctx != null && ctx.ignoreWeatherOverride) && state.weatherOverride && nowSec < state.weatherOverride.until;
        var weather = state.daily.tasks.length > 0 || hasWeatherOverride ? WEATHER[weatherId] : undefined;
        if (weather) {
          feeMul *= weather.feeMul;
          var effect = weather.favored.length ? "\u504F\u7231\u5996\u602A\u6743\u91CD \xD7" + formatMul(weather.weightMul) : "\u623F\u8D39 \xD7" + formatMul(weather.feeMul);
          sources.push({
            key: 'weather',
            label: weather.name,
            effect: effect
          });
        }
        if (state.featured.length) sources.push({
          key: 'featured',
          label: '今夜特供',
          effect: "\u504F\u7231\u5996\u602A\u6743\u91CD \xD7" + formatMul(FEATURED.weightMul) + "\uFF0C\u4E0A\u83DC\u5C0F\u8D39 \xD7" + formatMul(FEATURED.tipMul)
        });
        if (Object.values(state.dishes).some(function (stars) {
          return stars > 1;
        })) sources.push({
          key: 'dishStars',
          label: '料理星级',
          effect: "\u6BCF\u9AD8\u4E00\u661F\u5C0F\u8D39\u589E\u52A0 " + DISH_STARS.tipPerStar * 100 + "% \u57FA\u7840\u989D"
        });
        function bondFeeMul(guest) {
          var _state$bonds$guest$id, _state$bonds$guest$id2, _BOND_LEVELS$feeMul, _BOND_LEVELS;
          var level = (_state$bonds$guest$id = (_state$bonds$guest$id2 = state.bonds[guest.id]) == null ? void 0 : _state$bonds$guest$id2.level) != null ? _state$bonds$guest$id : 1;
          return (_BOND_LEVELS$feeMul = (_BOND_LEVELS = BOND_LEVELS[level - 1]) == null ? void 0 : _BOND_LEVELS.feeMul) != null ? _BOND_LEVELS$feeMul : 1;
        }
        for (var _iterator3 = _createForOfIteratorHelperLoose(YOKAI), _step3; !(_step3 = _iterator3()).done;) {
          var guest = _step3.value;
          var multiplier = bondFeeMul(guest);
          if (multiplier > 1) sources.push({
            key: "bond:" + guest.id,
            label: guest.name,
            effect: "\u719F\u5BA2\u623F\u8D39\u4E0E\u4E0A\u83DC\u5C0F\u8D39 \xD7" + formatMul(multiplier)
          });
        }
        function featuredGuest(guest) {
          return state.featured.includes(guest.favorite);
        }
        function guestWeight(guest) {
          return RULES.weight[guest.rarity] * (guest.rarity === 'common' ? 1 : rareMul) * (featuredGuest(guest) ? FEATURED.weightMul : 1) * (weather != null && weather.favored.includes(guest.id) ? weather.weightMul : 1);
        }
        function guestFeeMul(guest) {
          return rarityFee[guest.rarity] * bondFeeMul(guest);
        }
        var extraStars = function extraStars(dishId) {
          var _state$dishes$dishId;
          return ((_state$dishes$dishId = state.dishes[dishId]) != null ? _state$dishes$dishId : 1) - 1;
        };
        function orderTip(guest, roomMul, dishId, favorite, service) {
          if (service === void 0) {
            service = 'offline';
          }
          var tip = guest.fee * roomMul * RULES.serveTip * (favorite ? RULES.favoriteServe : 1) * bondFeeMul(guest) * (1 + extraStars(dishId) * DISH_STARS.tipPerStar) * (featuredGuest(guest) ? FEATURED.tipMul : 1);
          if (service === 'offline') return tip;
          return tip * RULES.onlineServeMul * landmarkMul * (service === 'manual' ? RULES.manualServeMul : 1);
        }
        var autoExposedMul = RULES.autoExposed * (1 + autoExposeInterest);
        // 账票未识破时按超时面额结算，期望值按自动识破概率加回差额。
        var expectedLeafMul = 1 - RULES.leafChance * (1 - RULES.expired) + RULES.leafChance * autoExpose * (autoExposedMul - RULES.expired);
        return {
          arrivalMul: RULES.arrivalSec / interval,
          arrivalInterval: interval,
          stayMul: stayMul,
          feverArrivalMul: feverArrivalMul,
          boostSpeed: boostSpeed,
          weatherId: weatherId,
          rareMul: rareMul,
          feeMul: feeMul,
          tipMul: RULES.tip,
          orderChance: RULES.orderChance,
          offlineMul: offlineMul,
          offlineCapSec: offlineCapSec,
          offlineAdMul: RULES.adFactor,
          autoServe: autoServe,
          autoServeDelay: autoServeDelay,
          autoExpose: autoExpose,
          autoExposeDelay: autoExposeDelay,
          autoExposeInterest: autoExposeInterest,
          bagIntervalSec: BAGS.intervalSec,
          bagLuck: bagLuck,
          bagRedPacketChance: Math.min(1 - BAGS.bondGift.chance, BAGS.redPacket.chance * bagLuck),
          sources: sources,
          roomFeeMul: roomFeeMul,
          blessingMul: blessingAtOccupancy(blessed ? 1 : 0),
          blessingAtOccupancy: blessingAtOccupancy,
          leafChance: RULES.leafChance,
          leafWindow: RULES.leafWindow,
          exposedMul: RULES.exposed,
          expiredMul: RULES.expired,
          autoExposedMul: autoExposedMul,
          expectedLeafMul: expectedLeafMul,
          guestWeight: guestWeight,
          guestFeeMul: guestFeeMul,
          orderTip: orderTip,
          serviceComboMul: serviceComboMul
        };
      }
    }
  };
});

System.register("chunks:///_virtual/NightPanels.ts", ['./modifiers.ts', './ads2.ts', './goals.ts', './weather2.ts', './daily2.ts', './art.ts', './layout.ts', './NightView.ts', './Portrait.ts'], function (exports) {
  var formatMul, WEATHER_CHARM_SEC, PEDDLER, WEATHER, DAILY, DAILY_TASKS, YOKAI_BY_ID, panel, C, Progress, slab, rect, RED, WOOD, drawAt, clock, place, weatherIcon, portrait;
  return {
    setters: [function (module) {
      formatMul = module.formatMul;
    }, function (module) {
      WEATHER_CHARM_SEC = module.WEATHER_CHARM_SEC;
      PEDDLER = module.PEDDLER;
    }, null, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      DAILY = module.DAILY;
      DAILY_TASKS = module.DAILY_TASKS;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      panel = module.panel;
      C = module.C;
      Progress = module.Progress;
      slab = module.slab;
      rect = module.rect;
      RED = module.RED;
      WOOD = module.WOOD;
      drawAt = module.drawAt;
      clock = module.clock;
      place = module.place;
    }, function (module) {
      weatherIcon = module.weatherIcon;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports({
        dailyPanel: dailyPanel,
        dailyReady: dailyReady,
        peddlerDialog: peddlerDialog,
        weatherPanel: weatherPanel
      });
      function dailyReady(daily) {
        return !daily.claimed && daily.tasks.length === DAILY.taskCount && daily.tasks.every(function (task) {
          return task.progress >= task.target;
        });
      }
      function dailyPanel(root, layout, daily, busy, claim) {
        daily.tasks.forEach(function (_ref, index) {
          var type = _ref.type,
            progress = _ref.progress,
            target = _ref.target;
          var y = 39 + index * 43;
          panel(root, '每日目标 ' + (index + 1), {
            x: 12,
            y: y,
            w: 192,
            h: 37
          });
          layout.label(root, DAILY_TASKS[type].label, 21, y + 11, {
            ink: progress >= target ? C.green : C.cream
          });
          layout.label(root, progress + ' / ' + target, 195, y + 11, {
            size: 10,
            align: 'right'
          });
          new Progress(root, {
            x: 21,
            y: y + 22,
            w: 174,
            h: 7
          }).sync(progress / target);
        });
        var count = DAILY.stampsForBonus;
        var remainder = daily.stamps % count;
        var stamps = remainder || (daily.claimed && daily.stamps > 0 ? count : 0);
        layout.label(root, '印章进度 ' + stamps + '/' + count, 108, 182, {
          align: 'center',
          ink: C.gold
        });
        for (var i = 0; i < count; i++) {
          var stamp = slab(root, '印章 ' + (i + 1), {
            x: 41 + i * 20,
            y: 194,
            w: 14,
            h: 14
          }, C.ink);
          rect(stamp, 2, 2, 10, 10, i < stamps ? C.redHi : C.woodLo);
          if (i < stamps) rect(stamp, 5, 5, 4, 4, C.gold);
        }
        layout.label(root, '集满 ' + count + ' 枚印章可获额外奖励', 108, 220, {
          size: 10,
          align: 'center'
        });
        layout.button(root, '领取福签', {
          x: 48,
          y: 235,
          w: 120,
          h: 31
        }, daily.claimed ? '今日已领取' : '领取福签箱', claim, RED).setEnabled(!busy && dailyReady(daily));
      }
      function weatherPanel(root, layout, assets, kind, preview, overrideLeft, status, busy, free, select, pray) {
        var weather = WEATHER[preview];
        var current = preview === kind;
        panel(root, '天象卡片', {
          x: 12,
          y: 33,
          w: 192,
          h: 101
        }, WOOD);
        weatherIcon(drawAt(root, '天象图标', 19, 40), preview);
        layout.label(root, (current ? '当前天象 · ' : '预览 · ') + weather.name, 38, 47, {
          ink: C.gold
        });
        if (current && overrideLeft > 0) layout.label(root, '剩余 ' + clock(overrideLeft), 195, 47, {
          size: 9,
          align: 'right'
        });
        if (weather.favored.length) {
          layout.label(root, '偏爱妖怪来访 ×' + formatMul(weather.weightMul), 108, 65, {
            size: 11,
            align: 'center'
          });
          weather.favored.forEach(function (id, index) {
            var x = 20 + (index + 0.5) * 176 / weather.favored.length;
            place(portrait(root, layout, assets, id, {
              fit: {
                width: 35,
                height: 39
              }
            }), x, 111);
            layout.label(root, YOKAI_BY_ID.get(id).name, x, 123, {
              size: 9,
              align: 'center'
            });
          });
        } else {
          layout.label(root, '全店房费 ×' + formatMul(weather.feeMul), 108, 85, {
            align: 'center',
            ink: C.gold
          });
          layout.label(root, '没有偏爱的妖怪', 108, 108, {
            size: 10,
            align: 'center'
          });
        }
        layout.label(root, '祈天气符', 19, 145, {
          ink: C.gold
        });
        layout.label(root, '点一下先预览', 197, 145, {
          size: 9,
          align: 'right'
        });
        var options = Object.keys(WEATHER);
        options.forEach(function (option, index) {
          var x = 15 + index % 2 * 95;
          var y = 155 + Math.floor(index / 2) * 35;
          var _WEATHER$option = WEATHER[option],
            name = _WEATHER$option.name,
            favored = _WEATHER$option.favored,
            feeMul = _WEATHER$option.feeMul;
          var hint = favored.length ? YOKAI_BY_ID.get(favored[0]).name + '等常来' : '房费 ×' + formatMul(feeMul);
          var button = layout.button(root, '祈 ' + option, {
            x: x,
            y: y,
            w: 91,
            h: 32
          }, '', function () {
            return select(option);
          }, option === preview ? RED : WOOD);
          layout.localLabel(button.node, name + (option === kind ? ' · 当前' : ''), 45.5, 10, {
            size: 11,
            align: 'center'
          });
          layout.localLabel(button.node, hint, 45.5, 23, {
            size: 9,
            align: 'center',
            ink: C.gold
          });
        });
        var reason = '';
        if (current) reason = '已经是这个天象了';else if (busy) reason = '正在忙，请稍等';else if (status.remaining <= 0) reason = '今日已用完';else if (status.cooldownSec > 0) reason = '还需等 ' + clock(status.cooldownSec);else if (!status.available) reason = '暂不可用';
        var confirm = layout.button(root, '祈天确认', {
          x: 15,
          y: 228,
          w: 186,
          h: 37
        }, '', function () {
          return pray(preview);
        }, RED);
        confirm.setEnabled(!reason);
        var caption = current ? '祈天确认' : (free ? '免费祈天' : '看广告祈天') + ' · 换成' + weather.name;
        layout.localLabel(confirm.node, caption, 93, 11, {
          size: 12,
          align: 'center',
          ink: reason ? C.dim : C.cream
        });
        layout.localLabel(confirm.node, '持续 ' + WEATHER_CHARM_SEC / 60 + ' 分钟 · 今日剩 ' + status.remaining + ' 次', 93, 26, {
          size: 9,
          align: 'center'
        });
        if (reason) layout.label(root, reason, 108, 275, {
          size: 10,
          align: 'center'
        });
        if (!current && overrideLeft > 0) {
          layout.label(root, '会替换现在的天象，剩余时间作废', 108, 289, {
            size: 9,
            align: 'center',
            ink: C.gold
          });
        }
      }
      function peddlerDialog(root, layout, left, status, busy, free, close, trade) {
        var claimable = left > 0 && status.available;
        panel(root, '货郎确认框', {
          x: 12,
          y: 104,
          w: 192,
          h: 171
        }, WOOD);
        layout.label(root, '狐狸货郎', 108, 120, {
          align: 'center',
          ink: C.gold
        });
        layout.label(root, left > 0 ? '离开前还有 ' + clock(left) : '货郎已经离开', 108, 140, {
          align: 'center',
          size: 10
        });
        layout.label(root, '今日剩余 ' + status.remaining + ' 次', 108, 156, {
          align: 'center',
          size: 10
        });
        layout.label(root, '本次可领 ' + (claimable ? 1 : 0) + ' 次', 108, 171, {
          align: 'center',
          size: 10,
          ink: claimable ? C.gold : C.dim
        });
        if (left > 0 && !claimable) {
          var hint = status.cooldownSec >= left ? '这次停留领不到了，下次再来' : status.remaining <= 0 ? '今日次数已用完' : status.cooldownSec > 0 ? '还需等 ' + clock(status.cooldownSec) : '暂不可领';
          layout.label(root, hint, 108, 186, {
            align: 'center',
            size: 10
          });
        }
        layout.label(root, free ? '免费随机获得以下一项' : '观看广告随机获得以下一项', 108, 201, {
          align: 'center',
          size: 10
        });
        layout.label(root, PEDDLER.incomeSec / 60 + ' 分钟营业收入或 ' + PEDDLER.bags + ' 个礼袋', 108, 216, {
          align: 'center',
          ink: C.gold,
          size: 10
        });
        layout.button(root, '关闭面板', {
          x: 23,
          y: 232,
          w: 68,
          h: 30
        }, '返回', close);
        layout.button(root, '货郎领奖', {
          x: 97,
          y: 232,
          w: 96,
          h: 30
        }, free ? '免费领取' : '看广告领取', trade, RED).setEnabled(!busy && claimable);
      }
    }
  };
});

System.register("chunks:///_virtual/NightView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './landmarks.ts', './goals.ts', './art.ts', './config.ts', './layout.ts', './Portrait.ts'], function (exports) {
  var _createClass, Graphics, LANDMARKS, LANDMARK_ART, HEIGHT, WIDTH, PX, rect, C, clock, drawAt, layer, place, sprite, portrait;
  return {
    setters: [function (module) {
      _createClass = module.createClass;
    }, function (module) {
      Graphics = module.Graphics;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, null, function (module) {
      LANDMARK_ART = module.LANDMARK_ART;
    }, function (module) {
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
      PX = module.PX;
    }, function (module) {
      rect = module.rect;
      C = module.C;
      clock = module.clock;
      drawAt = module.drawAt;
      layer = module.layer;
      place = module.place;
      sprite = module.sprite;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports('weatherIcon', weatherIcon);
      function weatherIcon(g, kind) {
        g.clear();
        if (kind === 'clear') {
          star(g, 7, 7, C.gold);
          rect(g, 12, 2, 2, 2, C.cream);
        } else if (kind === 'rain') {
          rect(g, 2, 3, 12, 4, '#99c3da');
          rect(g, 5, 1, 6, 3, '#99c3da');
          for (var _i = 0, _arr = [3, 7, 11]; _i < _arr.length; _i++) {
            var x = _arr[_i];
            rect(g, x, 9, 1, 4, '#a2d5f2');
          }
        } else if (kind === 'snow') {
          star(g, 7, 7, '#e2efff');
          for (var _i2 = 0, _arr2 = [3, 11]; _i2 < _arr2.length; _i2++) {
            var _x = _arr2[_i2];
            for (var _i3 = 0, _arr3 = [3, 11]; _i3 < _arr3.length; _i3++) {
              var y = _arr3[_i3];
              rect(g, _x, y, 1, 1, '#e2efff');
            }
          }
        } else {
          rect(g, 3, 1, 8, 12, C.gold);
          rect(g, 1, 3, 12, 8, C.gold);
          rect(g, 7, 4, 4, 2, C.goldLo);
        }
      }
      function star(g, x, y, tint) {
        rect(g, x - 2, y, 5, 1, tint);
        rect(g, x, y - 2, 1, 5, tint);
      }
      var WeatherView = exports('WeatherView', /*#__PURE__*/function () {
        function WeatherView(parent) {
          this.ink = void 0;
          this.lastFrame = -1;
          this.lastKind = void 0;
          this.ink = drawAt(parent, '天气特效', 0, 0);
        }
        var _proto = WeatherView.prototype;
        _proto.sync = function sync(kind, enabled, time) {
          this.ink.node.active = enabled;
          if (!enabled) return;
          var frame = Math.floor(time * 12);
          if (frame === this.lastFrame && kind === this.lastKind) return;
          this.lastFrame = frame;
          this.lastKind = kind;
          var g = this.ink;
          g.clear();
          if (kind === 'rain' || kind === 'snow') {
            var rain = kind === 'rain';
            for (var i = 0; i < (rain ? 19 : 15); i++) {
              var speed = rain ? 52 + i % 4 * 8 : 10 + i % 4 * 3;
              var y = 47 + Math.floor((i * 29 + time * speed) % 86);
              var x = 15 + Math.floor((i * 53 + 172 + (rain ? -(y - 47) / 5 : 6 * Math.sin(time + i))) % 185);
              if (rain) {
                rect(g, x, y, 1, 4, '#b6ddff65');
                rect(g, x - 1, y + 3, 1, 3, '#b6ddff40');
              } else rect(g, x, y, i % 3 ? 1 : 2, 1, '#edf4ff86');
            }
          } else if (kind === 'full_moon') {
            rect(g, 17, 83, 195, 84, '#ffce710c');
            rect(g, 174, 102, 22, 39, '#ffdd8730');
            rect(g, 181, 103, 8, 8, '#ffe49fb5');
            rect(g, 179, 105, 12, 4, '#ffe49fb5');
            rect(g, 170, 141, 35, 4, '#ffdf8a24');
            rect(g, 160, 145, 51, 6, '#ffdf8a14');
          } else {
            var stars = [[29, 48], [64, 58], [112, 43], [164, 48], [194, 55]];
            stars.forEach(function (_ref, i) {
              var x = _ref[0],
                y = _ref[1];
              if ((Math.floor(frame / 9) + i) % 3 === 0) star(g, x, y, '#ffe6a4a0');else rect(g, x, y, 1, 1, '#ffe6a467');
            });
          }
        };
        _createClass(WeatherView, [{
          key: "visible",
          get: function get() {
            return this.ink.node.activeInHierarchy;
          }
        }]);
        return WeatherView;
      }());

      // 逻辑像素中心与资源适配框，地标始终位于人物和票据下方。
      var LANDMARK_POSITIONS = [{
        x: 148,
        y: 78,
        w: 35,
        h: 9
      }, {
        x: 196,
        y: 64,
        w: 20,
        h: 28
      }, {
        x: 97,
        y: 58,
        w: 98,
        h: 11
      }, {
        x: 20,
        y: 115,
        w: 27,
        h: 45
      }, {
        x: 192,
        y: 109,
        w: 26,
        h: 33
      }];
      var LandmarkView = exports('LandmarkView', /*#__PURE__*/function () {
        function LandmarkView(parent, assets) {
          this.nodes = void 0;
          this.nodes = LANDMARKS.map(function (_ref2, i) {
            var name = _ref2.name;
            var _LANDMARK_POSITIONS$i = LANDMARK_POSITIONS[i],
              x = _LANDMARK_POSITIONS$i.x,
              y = _LANDMARK_POSITIONS$i.y,
              w = _LANDMARK_POSITIONS$i.w,
              h = _LANDMARK_POSITIONS$i.h;
            var node = layer(parent, name);
            place(node, x, y);
            var resource = LANDMARK_ART[i];
            var art = resource && assets.landmarks.get(resource);
            // 像素图按 1 倍显示（尺寸在 scripts/import_gemini.py 的 LANDMARK_SIZE 里定），非整数缩放会让像素发虚
            if (art) sprite(node, name + '像素图', art, 1);else drawLandmark(drawAt(node, '地标占位', (WIDTH - w) / 2, (HEIGHT - h) / 2), i);
            return node;
          });
        }
        var _proto2 = LandmarkView.prototype;
        _proto2.sync = function sync(built) {
          this.nodes.forEach(function (node, index) {
            node.active = index < built;
          });
        };
        _createClass(LandmarkView, [{
          key: "visible",
          get: function get() {
            return this.nodes.filter(function (node) {
              return node.activeInHierarchy;
            }).map(function (node) {
              return node.name;
            });
          }
        }]);
        return LandmarkView;
      }());
      function drawLandmark(g, index) {
        switch (index) {
          case 0:
            rect(g, 0, 0, 35, 9, C.ink);
            rect(g, 1, 1, 33, 7, C.goldLo);
            rect(g, 3, 2, 29, 5, C.woodLo);
            for (var _i4 = 0, _arr4 = [8, 14, 20, 26]; _i4 < _arr4.length; _i4++) {
              var x = _arr4[_i4];
              rect(g, x, 3, 3, 3, C.gold);
              rect(g, x + 1, 2, 1, 5, C.gold);
            }
            break;
          case 1:
            rect(g, 9, 0, 2, 7, C.woodLo);
            rect(g, 4, 6, 12, 18, C.goldLo);
            rect(g, 1, 9, 18, 12, '#9d312c');
            rect(g, 4, 8, 12, 14, C.redHi);
            rect(g, 8, 8, 4, 14, '#f99450');
            rect(g, 9, 24, 2, 4, C.gold);
            break;
          case 2:
            rect(g, 0, 0, 98, 1, C.goldLo);
            for (var _x2 = 3; _x2 < 95; _x2 += 13) {
              rect(g, _x2 + 2, 1, 1, 7, '#f4d495');
              rect(g, _x2, 3, 5, 4, '#789da5');
              rect(g, _x2, 6, 5, 1, '#b8d0c4');
              rect(g, _x2 + 1, 8, 3, 2, C.gold);
            }
            break;
          case 3:
            rect(g, 12, 13, 3, 32, C.woodHi);
            rect(g, 4, 14, 11, 3, C.woodHi);
            rect(g, 14, 23, 8, 2, C.woodHi);
            for (var _i5 = 0, _arr5 = [[4, 14], [11, 6], [18, 11], [22, 22], [9, 23]]; _i5 < _arr5.length; _i5++) {
              var _arr5$_i = _arr5[_i5],
                _x3 = _arr5$_i[0],
                y = _arr5$_i[1];
              rect(g, _x3 - 4, y - 2, 9, 5, '#c96883');
              rect(g, _x3 - 2, y - 4, 5, 9, '#dfa1ac');
              rect(g, _x3, y + 5, 2, 3, '#ffb564');
            }
            break;
          case 4:
            rect(g, 2, 21, 22, 7, '#525570');
            rect(g, 0, 19, 26, 3, '#b7abc2');
            for (var _i6 = 0, _arr6 = [2, 9, 16, 23]; _i6 < _arr6.length; _i6++) {
              var _x4 = _arr6[_i6];
              rect(g, _x4, 13, 2, 6, '#a394af');
            }
            rect(g, 1, 13, 24, 2, '#dbc8d1');
            rect(g, 6, 28, 15, 3, '#776d86');
            rect(g, 3, 31, 19, 2, '#9791a6');
            break;
        }
      }
      var PeddlerView = exports('PeddlerView', /*#__PURE__*/function () {
        function PeddlerView(parent, layout, assets, open) {
          this.stand = void 0;
          this.timer = void 0;
          // 门口脚点 (197,183)，点击范围包括货郎、货箱和头顶气泡。
          var x = 160;
          var y = 135;
          this.stand = layout.button(parent, '狐狸货郎', {
            x: x,
            y: y,
            w: 54,
            h: 49
          }, '', open).node;
          var g = this.stand.getComponent(Graphics);
          g.clear();
          rect(g, 0, 0, 54, 22, C.ink);
          rect(g, 1, 1, 52, 20, C.wood);
          rect(g, 32, 22, 6, 2, C.ink);
          rect(g, 34, 24, 3, 2, C.ink);
          layout.localLabel(this.stand, '有好东西哦', 27, 7, {
            size: 9,
            align: 'center',
            ink: C.gold
          });
          this.timer = layout.localLabel(this.stand, '', 27, 16, {
            size: 8,
            align: 'center'
          });
          var actor = portrait(this.stand, layout, assets, 'kitsunebi', {
            fit: {
              width: 26,
              height: 27
            },
            warm: true
          });
          actor.setPosition((197 - x) * PX, (y - 183) * PX);
          rect(g, 11, 39, 17, 9, C.ink);
          rect(g, 12, 40, 15, 7, C.woodHi);
          rect(g, 12, 42, 15, 1, C.woodLo);
          rect(g, 18, 42, 3, 2, C.gold);
          this.stand.active = false;
        }
        var _proto3 = PeddlerView.prototype;
        _proto3.sync = function sync(until, now) {
          this.stand.active = until !== null && now < until;
          if (until !== null && this.stand.active) {
            var remaining = clock(until - now);
            if (this.timer.string !== remaining) this.timer.string = remaining;
          }
        };
        return PeddlerView;
      }());
    }
  };
});

System.register("chunks:///_virtual/offline.ts", ['./rollupPluginModLoBabelHelpers.js', './bonds.ts', './bags.ts', './economy.ts', './guests.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, recordBondProgress, BAGS, eligible, drawGuest;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      recordBondProgress = module.recordBondProgress;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      eligible = module.eligible;
    }, function (module) {
      drawGuest = module.drawGuest;
    }],
    execute: function () {
      exports({
        emptyOfflineReport: emptyOfflineReport,
        offlineReport: offlineReport
      });
      function emptyOfflineReport(elapsedSec, visitors) {
        if (elapsedSec === void 0) {
          elapsedSec = 0;
        }
        if (visitors === void 0) {
          visitors = 0;
        }
        return {
          elapsedSec: elapsedSec,
          visitors: visitors,
          rareVisitors: [],
          bondGains: [],
          bondLevelUps: [],
          bagsEarned: 0
        };
      }
      function offlineReport(state, elapsedSec, visitors, at, doubled, tuning, events) {
        var report = emptyOfflineReport(elapsedSec, visitors);
        var choices = eligible(state);
        var samples = Math.min(visitors, BAGS.visitorSamples);
        var visits = {};
        for (var i = 0; i < samples; i++) {
          var _visits$yokaiId;
          var yokaiId = drawGuest(state, tuning, choices);
          // 长离线时每抽代表相近的一组人，分配后的人数之和仍等于估算总数。
          var group = Math.floor((i + 1) * visitors / samples) - Math.floor(i * visitors / samples);
          visits[yokaiId] = ((_visits$yokaiId = visits[yokaiId]) != null ? _visits$yokaiId : 0) + group;
        }
        for (var _iterator = _createForOfIteratorHelperLoose(choices), _step; !(_step = _iterator()).done;) {
          var _step$value = _step.value,
            id = _step$value.id,
            rarity = _step$value.rarity;
          var count = visits[id];
          if (!count) continue;
          if (rarity !== 'common') report.rareVisitors.push(id);
          report.bondGains.push({
            yokaiId: id,
            visits: count
          });
          var changes = [];
          recordBondProgress(state, id, {
            visits: count
          }, at, changes);
          for (var _i = 0, _changes = changes; _i < _changes.length; _i++) {
            var event = _changes[_i];
            if (event.type === 'bondLevelUp') report.bondLevelUps.push({
              yokaiId: id,
              level: event.level
            });
            if (event.type === 'keepsakeUnlocked') events.push(event);
          }
        }
        var progress = state.bagProgressSec + elapsedSec;
        var earned = Math.floor(progress / tuning.bagIntervalSec) + (doubled ? BAGS.adExtra : 0);
        // 装满时多出的整袋作废；离下次整袋还差的时间保留下来。
        state.bagProgressSec = progress % tuning.bagIntervalSec;
        report.bagsEarned = Math.min(BAGS.max - state.bags, earned);
        state.bags += report.bagsEarned;
        return report;
      }
    }
  };
});

System.register("chunks:///_virtual/OrdersView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './goals.ts', './dishes.ts', './config.ts', './layout.ts', './RoomsView.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, Button, Graphics, UIOpacity, DISHES, HEIGHT, WIDTH, place, drawAt, rect, C, roomBox;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      Button = module.Button;
      Graphics = module.Graphics;
      UIOpacity = module.UIOpacity;
    }, null, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
    }, function (module) {
      place = module.place;
      drawAt = module.drawAt;
      rect = module.rect;
      C = module.C;
    }, function (module) {
      roomBox = module.roomBox;
    }],
    execute: function () {
      var FADE_SECONDS = 0.24;
      var DISH_NAMES = new Map(DISHES.map(function (dish) {
        return [dish.id, dish.name];
      }));
      var BUBBLE_THEME = [C.cream, C.gold, '#b68a45'];
      var OrdersView = exports('OrdersView', /*#__PURE__*/function () {
        function OrdersView(layer, layout, serve) {
          this.bubbles = new Map();
          this.fading = new Map();
          this.layer = layer;
          this.layout = layout;
          this.serve = serve;
        }
        var _proto = OrdersView.prototype;
        _proto.sync = function sync(orders, visibleRooms, time) {
          var live = new Set();
          for (var _iterator = _createForOfIteratorHelperLoose(orders), _step; !(_step = _iterator()).done;) {
            var order = _step.value;
            live.add(order.id);
            var bubble = this.bubbles.get(order.id);
            if (!bubble) {
              bubble = this.create(order, time, visibleRooms);
              this.bubbles.set(order.id, bubble);
            }
            var room = roomBox(order.roomIndex, visibleRooms);
            place(bubble.node, room.x, room.y + 11);
            place(bubble.art, WIDTH / 2 + 1, HEIGHT / 2 - Number(Math.sin(time * 2 * Math.PI / 1.2) > 0));
            bubble.opacity.opacity = 255 * Math.min(1, (time - bubble.appeared) / 0.12);
          }
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.bubbles), _step2; !(_step2 = _iterator2()).done;) {
            var _step2$value = _step2.value,
              _id = _step2$value[0],
              _bubble = _step2$value[1];
            if (!live.has(_id)) this.remove(_id, _bubble);
          }
          for (var _iterator3 = _createForOfIteratorHelperLoose(this.fading), _step3; !(_step3 = _iterator3()).done;) {
            var _step3$value = _step3.value,
              _bubble2 = _step3$value[0],
              _step3$value$ = _step3$value[1],
              until = _step3$value$.until,
              opacity = _step3$value$.opacity;
            if (time >= until) {
              this.destroy(_bubble2);
              this.fading["delete"](_bubble2);
            } else {
              _bubble2.opacity.opacity = opacity * (until - time) / FADE_SECONDS;
            }
          }
        };
        _proto.expire = function expire(id, time) {
          var bubble = this.bubbles.get(id);
          if (bubble) {
            this.bubbles["delete"](id);
            bubble.node.getComponent(Button).enabled = false;
            bubble.node.setSiblingIndex(0);
            this.fading.set(bubble, {
              until: time + FADE_SECONDS,
              opacity: bubble.opacity.opacity
            });
          }
        };
        _proto.target = function target(id) {
          var _this$bubbles$get;
          return (_this$bubbles$get = this.bubbles.get(id)) == null ? void 0 : _this$bubbles$get.node;
        };
        _proto.targets = function targets() {
          return Array.from(this.bubbles, function (_ref) {
            var id = _ref[0],
              bubble = _ref[1];
            return {
              id: id,
              node: bubble.node
            };
          });
        };
        _proto.clear = function clear() {
          for (var _iterator4 = _createForOfIteratorHelperLoose(this.bubbles.values()), _step4; !(_step4 = _iterator4()).done;) {
            var bubble = _step4.value;
            this.destroy(bubble);
          }
          for (var _iterator5 = _createForOfIteratorHelperLoose(this.fading.keys()), _step5; !(_step5 = _iterator5()).done;) {
            var _bubble3 = _step5.value;
            this.destroy(_bubble3);
          }
          this.bubbles.clear();
          this.fading.clear();
        };
        _proto.remove = function remove(id, bubble) {
          this.bubbles["delete"](id);
          this.destroy(bubble);
        };
        _proto.destroy = function destroy(bubble) {
          bubble.node.active = false;
          bubble.node.destroy();
        };
        _proto.create = function create(order, time, visibleRooms) {
          var _this = this;
          var room = roomBox(order.roomIndex, visibleRooms);
          // 叶钱牌会伸进客房格上沿约 10 像素，气泡从 11 开始，两块点击区域不重叠。
          // 价格牌与上下两排的点击区域相互独立。
          var box = {
            x: room.x,
            y: room.y + 11,
            w: 50,
            h: 17
          };
          var node = this.layout.button(this.layer, '点菜 #' + order.id, box, '', function () {
            return _this.serve(order.id);
          }, BUBBLE_THEME).node;
          node.getComponent(Graphics).clear();
          var plate = drawAt(node, '奶白点菜单', WIDTH / 2 + 1, HEIGHT / 2);
          rect(plate, 0, 0, 28, 14, C.goldLo);
          rect(plate, 1, 1, 26, 12, C.cream);
          rect(plate, 1, 1, 26, 1, C.gold);
          rect(plate, 20, 14, 4, 1, C.goldLo);
          rect(plate, 21, 15, 2, 1, C.goldLo);
          var dish = DISH_NAMES.get(order.dishId);
          this.layout.localLabel(plate.node, dish, 14, 7, {
            size: Math.min(10, Math.floor(25 / dish.length)),
            align: 'center',
            ink: C.ink
          });
          if (order.favorite) {
            rect(plate, 23, 0, 2, 1, C.red);
            rect(plate, 26, 0, 2, 1, C.red);
            rect(plate, 23, 1, 5, 2, C.red);
            rect(plate, 24, 3, 3, 1, C.red);
            rect(plate, 25, 4, 1, 1, C.red);
          }
          return {
            node: node,
            art: plate.node,
            opacity: node.addComponent(UIOpacity),
            appeared: time
          };
        };
        return OrdersView;
      }());
    }
  };
});

System.register("chunks:///_virtual/PanelHost.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './keepsakes.ts', './staff2.ts', './state.ts', './weather.ts', './ad-usage.ts', './goals.ts', './service.ts', './shop.ts', './art.ts', './config.ts', './layout.ts', './BuildPanel.ts', './DexPanel.ts', './Dialogs.ts', './KeepsakePanel.ts', './KitchenPanel.ts', './NightPanels.ts', './PrivacyPanels.ts', './ServiceReportPanel.ts', './StaffPanel.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _createClass, ScrollView, Button, Node, KEEPSAKES, STAFF_IDS, inn, innName, currentWeather, adStatus, unlocked, innProgress, notes, listOffers, YOKAI_BY_ID, PX, TOP_BAR_HEIGHT, HEIGHT, layer, panel, C, resizeShield, adCaption, shield, WOOD, showLandmarks, buildSheetHeight, buildPanel, invitationCandidates, dexPanel, levelDialog, offlineDialog, settingsDialog, adDialog, purchaseDetails, unavailablePurchaseDialog, purchaseDialog, keepsakeSheetHeight, keepsakePanel, kitchenPanel, weatherPanel, dailyPanel, peddlerDialog, privacyDialog, privacyPolicy, serviceReportPanel, STAFF_SHEET_HEIGHT, staffPanel, bonusPanel;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
    }, function (module) {
      ScrollView = module.ScrollView;
      Button = module.Button;
      Node = module.Node;
    }, function (module) {
      KEEPSAKES = module.KEEPSAKES;
    }, function (module) {
      STAFF_IDS = module.STAFF_IDS;
    }, function (module) {
      inn = module.inn;
      innName = module.innName;
    }, function (module) {
      currentWeather = module.currentWeather;
    }, function (module) {
      adStatus = module.adStatus;
    }, function (module) {
      unlocked = module.unlocked;
      innProgress = module.innProgress;
    }, function (module) {
      notes = module.notes;
    }, function (module) {
      listOffers = module.listOffers;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      PX = module.PX;
      TOP_BAR_HEIGHT = module.TOP_BAR_HEIGHT;
      HEIGHT = module.HEIGHT;
    }, function (module) {
      layer = module.layer;
      panel = module.panel;
      C = module.C;
      resizeShield = module.resizeShield;
      adCaption = module.adCaption;
      shield = module.shield;
      WOOD = module.WOOD;
    }, function (module) {
      showLandmarks = module.showLandmarks;
      buildSheetHeight = module.buildSheetHeight;
      buildPanel = module.buildPanel;
    }, function (module) {
      invitationCandidates = module.invitationCandidates;
      dexPanel = module.dexPanel;
    }, function (module) {
      levelDialog = module.levelDialog;
      offlineDialog = module.offlineDialog;
      settingsDialog = module.settingsDialog;
      adDialog = module.adDialog;
      purchaseDetails = module.purchaseDetails;
      unavailablePurchaseDialog = module.unavailablePurchaseDialog;
      purchaseDialog = module.purchaseDialog;
    }, function (module) {
      keepsakeSheetHeight = module.keepsakeSheetHeight;
      keepsakePanel = module.keepsakePanel;
    }, function (module) {
      kitchenPanel = module.kitchenPanel;
    }, function (module) {
      weatherPanel = module.weatherPanel;
      dailyPanel = module.dailyPanel;
      peddlerDialog = module.peddlerDialog;
    }, function (module) {
      privacyDialog = module.privacyDialog;
      privacyPolicy = module.privacyPolicy;
    }, function (module) {
      serviceReportPanel = module.serviceReportPanel;
    }, function (module) {
      STAFF_SHEET_HEIGHT = module.STAFF_SHEET_HEIGHT;
      staffPanel = module.staffPanel;
      bonusPanel = module.bonusPanel;
    }],
    execute: function () {
      exports('registerInnPanels', registerInnPanels);
      var NOTICE_SECONDS = 1.8;
      var offerStatus = function offerStatus(offers, coins) {
        return offers.map(function (_ref) {
          var action = _ref.action,
            price = _ref.price;
          return [action, price, price <= coins];
        });
      };
      function purchaseOffer(offers, target) {
        return offers.find(function (_ref2) {
          var action = _ref2.action;
          switch (action.type) {
            case 'upgradeRoom':
              return target.type === action.type && action.index === target.index && action.inn === target.inn;
            case 'hireStaff':
            case 'upgradeStaff':
              return target.type === action.type && action.staffId === target.staffId;
            case 'addRoom':
            case 'upgradeSign':
            case 'buildLandmark':
              return target.type === action.type;
            default:
              return false;
          }
        });
      }
      var PanelManager = exports('PanelManager', /*#__PURE__*/function () {
        function PanelManager(parent, layout, closeButton) {
          var _this = this;
          this.stack = [];
          this.dialogs = [];
          this.notices = [];
          this.milestones = [];
          this.activeMilestone = void 0;
          this.milestoneRemaining = 0;
          this.noteButton = void 0;
          this.noteText = void 0;
          this.registry = new Map();
          this.backActions = new Map();
          this.overlay = void 0;
          this.nameBanner = void 0;
          this.nameBannerText = void 0;
          this.nameBannerRemaining = 0;
          this.modal = void 0;
          this.shade = void 0;
          this.toast = void 0;
          this.rivalBanner = void 0;
          this.toastText = void 0;
          this.noticeRemaining = 0;
          this.noticeText = '';
          this.shopNotice = void 0;
          this.visible = void 0;
          this.sheetHeight = void 0;
          this.bounds = void 0;
          this.signature = '';
          this.drawnEntry = void 0;
          this.activeTouches = new Set();
          this.layout = layout;
          this.closeButton = closeButton;
          this.modal = layer(parent, '经营面板');
          this.shade = shield(this.modal);
          this.modal.active = false;
          this.toast = layer(parent, '顶部通知');
          panel(this.toast, '横幅', {
            x: 7,
            y: 72,
            w: 202,
            h: 22
          }, WOOD);
          this.rivalBanner = panel(this.toast, '同行超越横幅', {
            x: 7,
            y: 72,
            w: 202,
            h: 22
          }, ['#764221', C.gold, '#ac672a']).node;
          this.toastText = layout.label(this.toast, '', 108, 83, {
            ink: C.gold,
            align: 'center',
            size: 11
          });
          this.noteButton = layout.button(this.toast, '留言横幅', {
            x: 7,
            y: 72,
            w: 202,
            h: 22
          }, '', function () {
            var _this$activeMilestone;
            var open = (_this$activeMilestone = _this.activeMilestone) == null ? void 0 : _this$activeMilestone.open;
            if (!open) return;
            _this.activeMilestone = undefined;
            _this.toast.active = false;
            open();
          }, WOOD);
          this.noteText = layout.localLabel(this.noteButton.node, '', 101, 11, {
            ink: C.gold,
            align: 'center',
            size: 11
          });
          this.noteButton.node.active = false;
          this.toast.active = false;
          this.nameBanner = layer(parent, '客栈公告');
          panel(this.nameBanner, '公告底板', {
            x: 5,
            y: 42,
            w: 206,
            h: 21
          }, WOOD);
          this.nameBannerText = layout.label(this.nameBanner, '', 108, 52, {
            size: 10,
            align: 'center',
            ink: C.gold
          });
          this.nameBanner.active = false;
        }
        var _proto = PanelManager.prototype;
        _proto.register = function register(name, create, back) {
          this.registry.set(name, function (entry, context) {
            return create(entry, context);
          });
          if (back) this.backActions.set(name, back);
        };
        _proto.open = function open(entry) {
          var existing = this.stack.findIndex(function (panel) {
            return panel.name === entry.name;
          });
          if (existing < 0) this.stack.push(entry);else this.stack[existing] = entry;
        };
        _proto.enqueue = function enqueue(entry) {
          this.dialogs.push(entry);
        };
        _proto.showAd = function showAd(visible) {
          this.overlay = visible ? {
            name: 'ad'
          } : undefined;
        };
        _proto.close = function close() {
          if (this.overlay) this.overlay = undefined;else if (this.dialogs.length) this.dialogs.shift();else this.stack.pop();
        };
        _proto.back = function back() {
          var action = this.current && this.backActions.get(this.current.name);
          if (action) action();else this.close();
        };
        _proto.reset = function reset() {
          this.overlay = undefined;
          this.nameBannerRemaining = 0;
          this.nameBanner.active = false;
          this.stack.length = 0;
          this.dialogs.length = 0;
          this.notices.length = 0;
          this.milestones.length = 0;
          this.activeMilestone = undefined;
          this.noteButton.node.active = false;
          this.noticeRemaining = 0;
          this.shopNotice = undefined;
          this.toast.active = false;
          this.clearView();
        };
        _proto.announceName = function announceName(message) {
          this.layout.setUserText(this.nameBannerText, message, 198);
          this.showNameBanner();
        };
        _proto.announceText = function announceText(message) {
          this.nameBannerText.font = this.layout.font;
          this.nameBannerText.string = message;
          this.showNameBanner();
        };
        _proto.showNameBanner = function showNameBanner() {
          this.nameBannerRemaining = NOTICE_SECONDS;
          this.nameBanner.active = true;
        };
        _proto.announce = function announce(message) {
          this.notices.push(message);
        };
        _proto.announceMilestone = function announceMilestone(text, open) {
          this.milestones.push({
            text: text,
            open: open
          });
        };
        _proto.announceRivals = function announceRivals(text) {
          this.milestones.push({
            text: text,
            rivals: true
          });
        };
        _proto.announceProgress = function announceProgress(event) {
          var _pending$guests$get;
          var pending = this.notices.find(function (notice) {
            return typeof notice !== 'string' && notice.type === event.type;
          });
          if (!pending) {
            pending = {
              type: event.type,
              guests: new Map()
            };
            this.notices.push(pending);
          }
          var previous = (_pending$guests$get = pending.guests.get(event.yokaiId)) != null ? _pending$guests$get : 0;
          pending.guests.set(event.yokaiId, event.type === 'bondLevelUp' ? Math.max(previous, event.level) : 0);
        };
        _proto.announceStaff = function announceStaff(message) {
          this.announcePurchase(message, 'staff');
        };
        _proto.announceLandmark = function announceLandmark(message) {
          this.announcePurchase(message, 'build');
        };
        _proto.announcePurchase = function announcePurchase(message, panel) {
          this.shopNotice = {
            message: message,
            remaining: NOTICE_SECONDS,
            panel: panel
          };
          if (this.name === panel) this.showNotice(message, 'shop');
        };
        _proto.updateNotices = function updateNotices(dt, unobstructed) {
          var _this$activeMilestone2;
          if (this.nameBannerRemaining > 0) {
            this.nameBannerRemaining -= dt;
            this.nameBanner.active = unobstructed && this.nameBannerRemaining > 0;
          }
          var overReport = this.name === 'serviceReport';
          if ((_this$activeMilestone2 = this.activeMilestone) != null && _this$activeMilestone2.rivals && (!unobstructed || this.current)) this.activeMilestone = undefined;
          if (unobstructed && (!this.current || overReport)) {
            if (overReport && this.activeMilestone && !this.activeMilestone.open) {
              this.milestones.unshift(this.activeMilestone);
              this.activeMilestone = undefined;
            }
            if (!this.activeMilestone) {
              var _this$activeMilestone3;
              var next = overReport ? this.milestones.findIndex(function (item) {
                return item.open;
              }) : 0;
              if (next >= 0) {
                var _this$milestones$spli = this.milestones.splice(next, 1);
                this.activeMilestone = _this$milestones$spli[0];
              }
              this.milestoneRemaining = (_this$activeMilestone3 = this.activeMilestone) != null && _this$activeMilestone3.open ? 5 : NOTICE_SECONDS;
            }
            if (this.activeMilestone) {
              this.showNotice(this.activeMilestone.text, overReport ? 'report' : 'top', !!this.activeMilestone.open, this.activeMilestone.rivals);
              if (!overReport) this.milestoneRemaining -= dt;
              if (this.milestoneRemaining <= 0) {
                this.activeMilestone = undefined;
                this.toast.active = false;
              }
              return;
            }
          }
          var notice = this.shopNotice;
          if (unobstructed && notice && (this.name === notice.panel || !this.current)) {
            this.showNotice(notice.message, this.current ? 'shop' : 'top');
            notice.remaining -= dt;
            if (notice.remaining <= 0) this.shopNotice = undefined;
            return;
          }
          if (!unobstructed || this.current) {
            this.toast.active = false;
            return;
          }
          this.noticeRemaining -= dt;
          if (this.noticeRemaining <= 0) {
            var _next = this.notices.shift();
            if (!_next) {
              this.toast.active = false;
              return;
            }
            this.noticeText = this.noticeMessage(_next);
            this.noticeRemaining = NOTICE_SECONDS;
          }
          this.showNotice(this.noticeText, 'top');
        };
        _proto.noticeMessage = function noticeMessage(notice) {
          if (typeof notice === 'string') return notice;
          var _Array$from = Array.from(notice.guests),
            _Array$from$ = _Array$from[0],
            id = _Array$from$[0],
            level = _Array$from$[1];
          var count = notice.guests.size;
          if (notice.type === 'keepsakeUnlocked') {
            return '获得信物：' + (count > 1 ? count + ' 件' : KEEPSAKES[id].name + '！');
          }
          return count > 1 ? '熟客升级：' + count + ' 位' : YOKAI_BY_ID.get(id).name + ' 成为熟客 Lv.' + level;
        };
        _proto.showNotice = function showNotice(message, position, clickable, rivals) {
          var _this$bounds$extra, _this$bounds;
          if (clickable === void 0) {
            clickable = false;
          }
          if (rivals === void 0) {
            rivals = false;
          }
          var extra = (_this$bounds$extra = (_this$bounds = this.bounds) == null ? void 0 : _this$bounds.extra) != null ? _this$bounds$extra : 0;
          var offset = position === 'shop' ? -286 - extra : position === 'report' ? 64 + extra : extra;
          this.toast.setPosition(0, offset * PX, 0);
          this.noteButton.node.active = clickable;
          this.toastText.node.active = !clickable;
          this.rivalBanner.active = rivals;
          var text = clickable ? this.noteText : this.toastText;
          if (text.string !== message) text.string = message;
          this.toast.active = true;
        };
        _proto.resize = function resize(bounds) {
          this.bounds = bounds;
          this.placeContent();
        };
        _proto.target = function target(name) {
          var _this$visible$getChil, _this$visible;
          return (_this$visible$getChil = (_this$visible = this.visible) == null ? void 0 : _this$visible.getChildByName(name)) != null ? _this$visible$getChil : undefined;
        };
        _proto.sync = function sync(context) {
          var _this$registry$get, _this$visible2, _content$sheet$height, _this$visible$getComp;
          var entry = this.current;
          if (!entry) {
            this.clearView();
            return;
          }
          // 保留正在按下的按钮，直到本次手势完成。切换面板仍立即生效。
          if (this.drawnEntry === entry && this.activeTouches.size) return;
          var content = (_this$registry$get = this.registry.get(entry.name)) == null ? void 0 : _this$registry$get(entry, context);
          if (!content) throw new Error('未注册面板 ' + entry.name);
          var signature = JSON.stringify([entry, content.data]);
          if (this.signature === signature) return;
          var scrollOffset = this.drawnEntry === entry ? (_this$visible2 = this.visible) == null || (_this$visible2 = _this$visible2.getComponentInChildren(ScrollView)) == null ? void 0 : _this$visible2.getScrollOffset() : undefined;
          this.clearView();
          this.signature = signature;
          this.drawnEntry = entry;
          this.visible = layer(this.modal, '当前面板');
          this.sheetHeight = content.sheet ? (_content$sheet$height = content.sheet.height) != null ? _content$sheet$height : 378 : undefined;
          if (content.sheet) this.fullSheet(this.visible, content.sheet.title, this.sheetHeight);
          content.draw(this.visible);
          for (var _iterator = _createForOfIteratorHelperLoose(this.visible.getComponentsInChildren(Button)), _step; !(_step = _iterator()).done;) {
            var button = _step.value;
            button.node.on(Node.EventType.TOUCH_START, this.trackTouch, this);
            button.node.on(Node.EventType.TOUCH_END, this.releaseTouch, this);
            button.node.on(Node.EventType.TOUCH_CANCEL, this.releaseTouch, this);
          }
          this.placeContent();
          this.modal.active = true;
          if (scrollOffset != null && scrollOffset.y) (_this$visible$getComp = this.visible.getComponentInChildren(ScrollView)) == null || _this$visible$getComp.scrollToOffset(scrollOffset, 0);
        };
        _proto.trackTouch = function trackTouch(event) {
          var _event$getID;
          this.activeTouches.add((_event$getID = event.getID()) != null ? _event$getID : 0);
        };
        _proto.releaseTouch = function releaseTouch(event) {
          var _event$getID2;
          this.activeTouches["delete"]((_event$getID2 = event.getID()) != null ? _event$getID2 : 0);
        };
        _proto.cancelTouches = function cancelTouches() {
          this.activeTouches.clear();
        };
        _proto.clearView = function clearView() {
          this.cancelTouches();
          if (!this.visible) return;
          this.visible.active = false;
          this.visible.destroy();
          this.visible = undefined;
          this.drawnEntry = undefined;
          this.modal.active = false;
          this.signature = '';
        };
        _proto.fullSheet = function fullSheet(root, title, height) {
          panel(root, '面板底板', {
            x: 3,
            y: 3,
            w: 210,
            h: height
          });
          panel(root, '面板标题栏', {
            x: 3,
            y: 3,
            w: 210,
            h: 25
          });
          this.layout.label(root, title, 106, 15, {
            align: 'center',
            ink: C.gold
          });
          this.layout.button(root, '关闭面板', {
            x: 183,
            y: 5,
            w: 26,
            h: 20
          }, '×', this.closeButton);
        };
        _proto.placeContent = function placeContent() {
          if (!this.bounds) return;
          var _this$bounds2 = this.bounds,
            visible = _this$bounds2.visible,
            extra = _this$bounds2.extra;
          resizeShield(this.shade, visible, this.name === 'ad' ? '#140c12e3' : C.shade);
          if (!this.visible) return;
          if (this.sheetHeight === undefined) {
            this.visible.setPosition(0, -TOP_BAR_HEIGHT * PX / 2, 0);
            return;
          }
          var top = TOP_BAR_HEIGHT - extra;
          var bottom = HEIGHT + extra;
          var margin = 3;
          var scale = Math.min(1, (bottom - top - 2 * margin) / this.sheetHeight);
          this.visible.setScale(scale, scale, 1);
          // 全屏面板的底板从本地 y=3 起画，缩放后仍在顶栏下方留出 3 像素。
          this.visible.setPosition(0, (HEIGHT / 2 - top - margin - (HEIGHT / 2 - margin) * scale) * PX, 0);
        };
        _createClass(PanelManager, [{
          key: "current",
          get: function get() {
            var _ref3, _this$overlay;
            return (_ref3 = (_this$overlay = this.overlay) != null ? _this$overlay : this.dialogs[0]) != null ? _ref3 : this.stack[this.stack.length - 1];
          }
        }, {
          key: "name",
          get: function get() {
            var _this$current$name, _this$current;
            return (_this$current$name = (_this$current = this.current) == null ? void 0 : _this$current.name) != null ? _this$current$name : 'none';
          }
        }, {
          key: "bannerVisible",
          get: function get() {
            return this.toast.active || this.nameBanner.active;
          }
        }, {
          key: "pendingDialog",
          get: function get() {
            return this.dialogs[0];
          }
        }]);
        return PanelManager;
      }());
      function registerInnPanels(manager, layout, assets, actions) {
        var openBonusPage = function openBonusPage(page) {
          manager.open({
            name: 'bonuses',
            page: page
          });
        };
        var requestPurchase = function requestPurchase(entry, state, action) {
          if (manager.current !== entry) return;
          var offer = purchaseOffer(listOffers(state), action);
          if (offer && state.coins >= offer.price) manager.open({
            name: 'purchase',
            action: action
          });
        };
        var confirmation = function confirmation(entry, state, offer, confirmName, room) {
          var details = offer && purchaseDetails(state, offer.action);
          if (!details || !offer) {
            return {
              data: [room],
              draw: function draw(root) {
                return unavailablePurchaseDialog(root, layout, actions.close, room);
              }
            };
          }
          var affordable = state.coins >= offer.price;
          return {
            data: [details, offer.price, affordable],
            draw: function draw(root) {
              return purchaseDialog(root, layout, details, offer.price, affordable, actions.close, function () {
                if (manager.current !== entry) return;
                var current = purchaseOffer(listOffers(state), offer.action);
                if (!current || current.price !== offer.price || state.coins < current.price) return;
                // 先弹出栈顶确认框。第二次触发同一回调时，面板身份检查会拦截它。
                actions.close();
                actions.buy(current.action);
              }, confirmName);
            }
          };
        };
        manager.register('build', function (entry, _ref4) {
          var state = _ref4.state,
            offers = _ref4.offers;
          var shop = inn(state);
          var relevant = offers.filter(function (_ref5) {
            var action = _ref5.action;
            return action.type === 'addRoom' || action.type === 'upgradeSign' || action.type === 'upgradeRoom' || action.type === 'buildLandmark';
          });
          return {
            data: [shop.signLevel, shop.rooms.map(function (room) {
              return room.level;
            }), shop.landmarks, showLandmarks(state), offerStatus(relevant, state.coins)],
            sheet: {
              title: '扩建',
              height: buildSheetHeight(state, relevant)
            },
            draw: function draw(root) {
              return buildPanel(root, layout, state, relevant, function (action) {
                return requestPurchase(entry, state, action);
              });
            }
          };
        });
        manager.register('staff', function (entry, _ref6) {
          var state = _ref6.state,
            offers = _ref6.offers,
            sources = _ref6.sources,
            now = _ref6.now,
            dayIndex = _ref6.dayIndex;
          var relevant = offers.filter(function (_ref7) {
            var action = _ref7.action;
            return action.type === 'hireStaff' || action.type === 'upgradeStaff';
          });
          var staffSources = sources.filter(function (_ref8) {
            var key = _ref8.key;
            return STAFF_IDS.some(function (id) {
              return id === key;
            });
          });
          return {
            data: [state.innLevel, state.staff, staffSources, offerStatus(relevant, state.coins), dayIndex],
            sheet: {
              title: '妖怪伙计',
              height: STAFF_SHEET_HEIGHT
            },
            draw: function draw(root) {
              return staffPanel(root, layout, assets, state, relevant, staffSources, now, dayIndex, function (action) {
                return requestPurchase(entry, state, action);
              }, function () {
                return openBonusPage(0);
              });
            }
          };
        });
        manager.register('bonuses', function (_ref9, _ref10) {
          var page = _ref9.page;
          var sources = _ref10.sources;
          return {
            data: [sources],
            sheet: {
              title: '加成一览'
            },
            draw: function draw(root) {
              return bonusPanel(root, layout, sources, page, openBonusPage);
            }
          };
        });
        manager.register('serviceReport', function (_ref11) {
          var report = _ref11.report;
          return {
            draw: function draw(root) {
              return serviceReportPanel(root, layout, report, actions.close);
            }
          };
        });
        manager.register('kitchen', function (_entry, _ref12) {
          var state = _ref12.state,
            offers = _ref12.offers;
          var relevant = offers.filter(function (_ref13) {
            var action = _ref13.action;
            return action.type === 'unlockDish' || action.type === 'upgradeDish';
          });
          return {
            data: [state.innLevel, state.dishes, state.discovered, state.featured, unlocked(state, 'featured'), offerStatus(relevant, state.coins)],
            sheet: {
              title: '料理'
            },
            draw: function draw(root) {
              return kitchenPanel(root, layout, state, relevant, actions.buy, actions.toggleFeatured);
            }
          };
        });
        manager.register('dex', function (entry, _ref14) {
          var _entry$selection, _notes$find;
          var state = _ref14.state,
            now = _ref14.now,
            busy = _ref14.busy;
          var selection = (_entry$selection = entry.selection) != null ? _entry$selection : state.discovered[state.discovered.length - 1];
          var note = selection && ((_notes$find = notes(state).find(function (item) {
            return item.yokaiId === selection;
          })) == null ? void 0 : _notes$find.text);
          var candidates = invitationCandidates(state);
          var status = adStatus(state, 'invitation', now);
          var free = actions.adFree('invitation');
          return {
            data: [state.discovered.map(function (id) {
              var _state$bonds$id;
              return [id, (_state$bonds$id = state.bonds[id]) == null ? void 0 : _state$bonds$id.level];
            }), state.dishes, state.keepsakes, selection && state.bonds[selection], selection && state.innLevel, note, candidates, state.invitation, adCaption(status), status.available, busy],
            sheet: {
              title: '妖怪图鉴 ' + state.discovered.length + ' / 20'
            },
            draw: function draw(root) {
              return dexPanel(root, layout, assets, state, selection, note, actions.select, {
                candidates: candidates,
                status: status,
                busy: busy,
                free: free,
                send: actions.invite
              });
            }
          };
        });
        manager.register('level', function (_entry, _ref15) {
          var state = _ref15.state;
          var progress = innProgress(state);
          return {
            data: [progress],
            draw: function draw(root) {
              return levelDialog(root, layout, progress, actions.close, function () {
                return openBonusPage(0);
              });
            }
          };
        });
        manager.register('weather', function (entry, _ref16) {
          var _entry$preview, _state$weatherOverrid, _state$weatherOverrid2;
          var state = _ref16.state,
            now = _ref16.now,
            busy = _ref16.busy;
          var kind = currentWeather(state, now);
          var preview = (_entry$preview = entry.preview) != null ? _entry$preview : kind;
          var overrideLeft = Math.max(0, Math.ceil(((_state$weatherOverrid = (_state$weatherOverrid2 = state.weatherOverride) == null ? void 0 : _state$weatherOverrid2.until) != null ? _state$weatherOverrid : now) - now));
          var status = adStatus(state, 'weather_charm', now);
          var free = actions.adFree('weather_charm');
          return {
            data: [kind, overrideLeft, status.remaining, Math.ceil(status.cooldownSec), status.available, busy, free],
            sheet: {
              title: '今夜天象',
              height: 295
            },
            draw: function draw(root) {
              return weatherPanel(root, layout, assets, kind, preview, overrideLeft, status, busy, free, function (option) {
                entry.preview = option === kind ? undefined : option;
              }, actions.pray);
            }
          };
        });
        manager.register('daily', function (_entry, _ref17) {
          var state = _ref17.state,
            busy = _ref17.busy;
          return {
            data: [state.daily, busy],
            sheet: {
              title: '今日账本',
              height: 280
            },
            draw: function draw(root) {
              return dailyPanel(root, layout, state.daily, busy, actions.claimDaily);
            }
          };
        });
        manager.register('peddler', function (_ref18, _ref19) {
          var until = _ref18.until;
          var state = _ref19.state,
            now = _ref19.now,
            busy = _ref19.busy;
          var left = state.peddler.until === until ? Math.max(0, until - now) : 0;
          var status = adStatus(state, 'peddler', now);
          var free = actions.adFree('peddler');
          return {
            data: [Math.ceil(left), status.remaining, Math.ceil(status.cooldownSec), status.cooldownSec >= left, status.available, busy, free],
            draw: function draw(root) {
              return peddlerDialog(root, layout, left, status, busy, free, actions.close, function () {
                return actions.trade(until);
              });
            }
          };
        });
        manager.register('keepsakes', function (_ref20, _ref21) {
          var slot = _ref20.slot;
          var state = _ref21.state;
          return {
            data: [state.keepsakes, state.shelf],
            sheet: {
              title: '展示位 ' + (slot + 1),
              height: keepsakeSheetHeight(state.keepsakes.length)
            },
            draw: function draw(root) {
              return keepsakePanel(root, layout, assets, state, slot, function (id) {
                return actions.equip(slot, id);
              });
            }
          };
        });
        manager.register('purchase', function (entry, _ref22) {
          var state = _ref22.state,
            offers = _ref22.offers;
          return confirmation(entry, state, purchaseOffer(offers, entry.action));
        });
        manager.register('room', function (entry, _ref23) {
          var _inn$rooms$index;
          var state = _ref23.state,
            offers = _ref23.offers;
          var index = entry.index;
          var action = {
            type: 'upgradeRoom',
            index: index,
            inn: state.activeInn
          };
          var level = (_inn$rooms$index = inn(state).rooms[index]) == null ? void 0 : _inn$rooms$index.level;
          return confirmation(entry, state, purchaseOffer(offers, action), '确认升级', level === undefined ? undefined : {
            index: index,
            level: level
          });
        });
        manager.register('offline', function (_ref24, _ref25) {
          var quote = _ref24.quote;
          var state = _ref25.state,
            busy = _ref25.busy,
            offlineAdUnavailable = _ref25.offlineAdUnavailable;
          var status = adStatus(state, 'offline_double', quote.openedAt);
          var free = actions.adFree('offline_double');
          return {
            data: [busy, offlineAdUnavailable, adCaption(status), status.available],
            draw: function draw(root) {
              return offlineDialog(root, layout, assets, quote, busy, actions.claim, offlineAdUnavailable, status, free);
            }
          };
          // 返回时按普通领取结算，避免丢掉已生成的离线报价。
        }, function () {
          return actions.claim(false);
        });
        manager.register('settings', function (_entry, _ref26) {
          var state = _ref26.state,
            inMain = _ref26.inMain,
            settings = _ref26.settings,
            feedbackUnavailable = _ref26.feedbackUnavailable,
            weatherEffects = _ref26.weatherEffects;
          return {
            data: [settings, feedbackUnavailable, weatherEffects, inMain, state.innName],
            draw: function draw(root) {
              return settingsDialog(root, layout, settings, feedbackUnavailable, weatherEffects, inMain ? innName(state) : null, {
                close: actions.close,
                toggle: actions.toggleAudio,
                toggleWeather: actions.toggleWeather,
                rename: actions.rename,
                slots: actions.slots,
                policy: actions.privacyPolicy,
                feedback: actions.feedback
              });
            }
          };
        });
        manager.register('privacy', function (_ref27, _ref28) {
          var forBoard = _ref27.forBoard,
            updated = _ref27.updated;
          var busy = _ref28.busy;
          return {
            data: [busy],
            draw: function draw(root) {
              return privacyDialog(root, layout, busy, actions.privacyPolicy, actions.privacyAnswer, forBoard, updated);
            }
          };
        }, function () {
          return actions.privacyAnswer(false);
        });
        manager.register('privacyPolicy', function () {
          return {
            draw: function draw(root) {
              return privacyPolicy(root, layout, actions.close);
            }
          };
        });
        manager.register('ad', function () {
          return {
            draw: function draw(root) {
              return adDialog(root, layout);
            }
          };
        }, actions.cancelAd);
      }
    }
  };
});

System.register("chunks:///_virtual/peddler.ts", ['./ads2.ts', './rng.ts'], function (exports) {
  var PEDDLER, random;
  return {
    setters: [function (module) {
      PEDDLER = module.PEDDLER;
    }, function (module) {
      random = module.random;
    }],
    execute: function () {
      exports({
        advancePeddler: advancePeddler,
        nextPeddlerEvent: nextPeddlerEvent,
        pausePeddler: pausePeddler,
        schedulePeddler: schedulePeddler
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function schedulePeddler(state, at) {
        var wait = PEDDLER.minWaitSec + Math.floor(random(state) * (PEDDLER.maxWaitSec - PEDDLER.minWaitSec + 1));
        state.peddler.nextAt = at + wait;
      }
      function nextPeddlerEvent(state, start) {
        var _peddler$until;
        if (state.daily.tasks.length === 0) return Infinity;
        var peddler = state.peddler;
        if (peddler.nextAt === null && peddler.until === null) schedulePeddler(state, start);
        return (_peddler$until = peddler.until) != null ? _peddler$until : peddler.nextAt;
      }
      function advancePeddler(state, at, events) {
        var peddler = state.peddler;
        if (peddler.until !== null) {
          peddler.until = null;
          schedulePeddler(state, at);
          events.push({
            type: 'peddlerLeft',
            at: at
          });
        } else {
          peddler.nextAt = null;
          peddler.until = at + PEDDLER.staySec;
          events.push({
            type: 'peddlerArrived',
            until: peddler.until,
            at: at
          });
        }
      }
      function pausePeddler(state, nowSec) {
        var peddler = state.peddler;
        // 等货郎的时间只在营业中累积，已摆摊的货郎仍按现实秒收摊。
        if (peddler.nextAt !== null) peddler.nextAt += nowSec - state.nowSec;
        if (peddler.until !== null && peddler.until <= nowSec) peddler.until = null;
      }
    }
  };
});

System.register("chunks:///_virtual/platform.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './balance.ts', './state.ts', './goals.ts', './save.ts', './config.ts', './layout.ts', './privacyText.ts'], function (exports) {
  var _extends, _createClass, _inheritsLoose, _assertThisInitialized, _createForOfIteratorHelperLoose, _asyncToGenerator, _regeneratorRuntime, sys, RULES, newState, saveSummary, deserialize, serialize, MOCK_AD_MS, WX_SOCIAL_BOARD, WX_REWARDED_AD_UNITS, C, PRIVACY_VERSION;
  return {
    setters: [function (module) {
      _extends = module.extends;
      _createClass = module.createClass;
      _inheritsLoose = module.inheritsLoose;
      _assertThisInitialized = module.assertThisInitialized;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _asyncToGenerator = module.asyncToGenerator;
      _regeneratorRuntime = module.regeneratorRuntime;
    }, function (module) {
      sys = module.sys;
    }, function (module) {
      RULES = module.RULES;
    }, function (module) {
      newState = module.newState;
    }, null, function (module) {
      saveSummary = module.saveSummary;
      deserialize = module.deserialize;
      serialize = module.serialize;
    }, function (module) {
      MOCK_AD_MS = module.MOCK_AD_MS;
      WX_SOCIAL_BOARD = module.WX_SOCIAL_BOARD;
      WX_REWARDED_AD_UNITS = module.WX_REWARDED_AD_UNITS;
    }, function (module) {
      C = module.C;
    }, function (module) {
      PRIVACY_VERSION = module.PRIVACY_VERSION;
    }],
    execute: function () {
      var SAVE_KEY = 'yokai-inn.save';
      var SLOT_KEY = 'yokai-inn.slot';
      var SLOT_IDS = [1, 2, 3];
      var slotKey = function slotKey(slot) {
        return slot === 1 ? SAVE_KEY : SAVE_KEY + '.' + slot;
      };
      var PRIVACY_KEY = 'yokai-inn.privacy';
      var DAY_MS = 86400000;
      var DAY_ZERO = Date.UTC(2026, 0, 1);
      var SCORE_UPLOAD_INTERVAL_MS = 60000;
      var BOARD_KINDS = ['dex', 'income', 'chef'];
      var WX_FRIEND_SCOPE = 'scope.WxFriendInteraction';
      var BOARD_PALETTE = {
        ink: C.ink,
        wood: C.wood,
        woodHi: C.woodHi,
        woodLo: C.woodLo,
        panel: C.panel,
        panelHi: C.panelHi,
        cream: C.cream,
        gold: C.gold
      };
      function seed() {
        return Math.floor(Math.random() * 0x100000000);
      }
      function wxResult(request, timeoutMs) {
        if (timeoutMs === void 0) {
          timeoutMs = 0;
        }
        return new Promise(function (resolve) {
          var timer = timeoutMs ? setTimeout(function () {
            return resolve(undefined);
          }, timeoutMs) : undefined;
          var finish = function finish(result) {
            if (timer !== undefined) clearTimeout(timer);
            resolve(result);
          };
          try {
            request({
              success: finish,
              fail: function fail() {
                return finish();
              }
            });
          } catch (_unused) {
            finish();
          }
        });
      }
      var LocalStorage = /*#__PURE__*/function () {
        function LocalStorage() {}
        var _proto = LocalStorage.prototype;
        _proto.get = function get(key) {
          try {
            return sys.localStorage.getItem(key);
          } catch (error) {
            console.warn('读取客栈数据失败', error);
            return null;
          }
        };
        _proto.set = function set(key, value) {
          try {
            sys.localStorage.setItem(key, value);
            return true;
          } catch (error) {
            console.warn('保存客栈数据失败', error);
            return false;
          }
        };
        _proto.remove = function remove(key) {
          try {
            sys.localStorage.removeItem(key);
            return true;
          } catch (error) {
            console.warn('清空客栈数据失败', error);
            return false;
          }
        };
        return LocalStorage;
      }();
      var LocalPrivacy = /*#__PURE__*/function () {
        function LocalPrivacy(storage) {
          this.callbacks = void 0;
          this.storage = storage;
        }
        var _proto2 = LocalPrivacy.prototype;
        _proto2.check = function check(callbacks) {
          this.callbacks = callbacks;
          if (!this.accepted) callbacks.prompt();
        };
        _proto2.answer = function answer(agree) {
          var _this$callbacks;
          if (agree) this.storage.set(PRIVACY_KEY, PRIVACY_VERSION);else this.storage.remove(PRIVACY_KEY);
          (_this$callbacks = this.callbacks) == null || _this$callbacks.changed();
        };
        _proto2.dispose = function dispose() {
          this.callbacks = undefined;
        };
        _createClass(LocalPrivacy, [{
          key: "version",
          get: function get() {
            return this.storage.get(PRIVACY_KEY) || null;
          }
        }, {
          key: "accepted",
          get: function get() {
            return this.version === PRIVACY_VERSION;
          }
        }, {
          key: "updated",
          get: function get() {
            var version = this.version;
            return version !== null && version !== PRIVACY_VERSION;
          }
        }]);
        return LocalPrivacy;
      }();
      var WechatPrivacy = /*#__PURE__*/function (_LocalPrivacy) {
        _inheritsLoose(WechatPrivacy, _LocalPrivacy);
        function WechatPrivacy(storage, api, uploadingScores) {
          var _this;
          _this = _LocalPrivacy.call(this, storage) || this;
          // 普通进店只使用本地存档；需要微信隐私接口时由平台事件触发授权。
          _this.pending = [];
          _this.onNeed = function (resolve, eventInfo) {
            try {
              // 前置查询后若微信授权刚好失效，自动上报仍不弹出授权。
              var referrer = eventInfo == null ? void 0 : eventInfo.referrer;
              if (!_this.callbacks || (referrer ? /^(?:wx\.)?setUserCloudStorage$/.test(referrer) : _this.uploadingScores())) {
                resolve({
                  event: 'disagree'
                });
                return;
              }
              _this.pending.push(resolve);
              _this.callbacks.prompt();
              resolve({
                event: 'exposureAuthorization'
              });
            } catch (_unused2) {/* 旧基础库可能不接收曝光事件。 */}
          };
          _this.api = api;
          _this.uploadingScores = uploadingScores;
          try {
            api.onNeedPrivacyAuthorization == null || api.onNeedPrivacyAuthorization(_this.onNeed);
          } catch (_unused3) {/* 旧基础库仍可经营。 */}
          return _this;
        }
        var _proto3 = WechatPrivacy.prototype;
        _proto3.answer = function answer(agree) {
          var requests = this.pending.splice(0);
          if (!requests.length) _LocalPrivacy.prototype.answer.call(this, agree);
          for (var _iterator = _createForOfIteratorHelperLoose(requests), _step; !(_step = _iterator()).done;) {
            var _resolve = _step.value;
            try {
              _resolve({
                event: agree ? 'agree' : 'disagree'
              });
            } catch (_unused4) {/* 微信请求可能已失效。 */}
          }
        };
        _proto3.dispose = function dispose() {
          _LocalPrivacy.prototype.dispose.call(this);
          try {
            var _this$api$offNeedPriv, _this$api;
            (_this$api$offNeedPriv = (_this$api = this.api).offNeedPrivacyAuthorization) == null || _this$api$offNeedPriv.call(_this$api, this.onNeed);
          } catch (_unused5) {/* 旧基础库兼容。 */}
          for (var _iterator2 = _createForOfIteratorHelperLoose(this.pending.splice(0)), _step2; !(_step2 = _iterator2()).done;) {
            var _resolve2 = _step2.value;
            try {
              _resolve2({
                event: 'disagree'
              });
            } catch (_unused6) {/* 微信请求可能已失效。 */}
          }
        };
        _proto3.setting = /*#__PURE__*/function () {
          var _setting = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee() {
            var _this2 = this;
            var result;
            return _regeneratorRuntime().wrap(function _callee$(_context) {
              while (1) switch (_context.prev = _context.next) {
                case 0:
                  if (this.api.getPrivacySetting) {
                    _context.next = 2;
                    break;
                  }
                  return _context.abrupt("return");
                case 2:
                  _context.next = 4;
                  return wxResult(function (options) {
                    return _this2.api.getPrivacySetting(options);
                  }, 5000);
                case 4:
                  result = _context.sent;
                  return _context.abrupt("return", typeof (result == null ? void 0 : result.needAuthorization) === 'boolean' ? result.needAuthorization : undefined);
                case 6:
                case "end":
                  return _context.stop();
              }
            }, _callee, this);
          }));
          function setting() {
            return _setting.apply(this, arguments);
          }
          return setting;
        }();
        _proto3.authorize = /*#__PURE__*/function () {
          var _authorize = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee2() {
            var _this3 = this;
            return _regeneratorRuntime().wrap(function _callee2$(_context2) {
              while (1) switch (_context2.prev = _context2.next) {
                case 0:
                  if (this.api.requirePrivacyAuthorize) {
                    _context2.next = 2;
                    break;
                  }
                  return _context2.abrupt("return", false);
                case 2:
                  _context2.next = 4;
                  return wxResult(function (_ref) {
                    var success = _ref.success,
                      fail = _ref.fail;
                    return _this3.api.requirePrivacyAuthorize({
                      success: function (_success) {
                        function success() {
                          return _success.apply(this, arguments);
                        }
                        success.toString = function () {
                          return _success.toString();
                        };
                        return success;
                      }(function () {
                        return success(true);
                      }),
                      fail: fail
                    });
                  });
                case 4:
                  _context2.t0 = _context2.sent;
                  return _context2.abrupt("return", _context2.t0 === true);
                case 6:
                case "end":
                  return _context2.stop();
              }
            }, _callee2, this);
          }));
          function authorize() {
            return _authorize.apply(this, arguments);
          }
          return authorize;
        }();
        return WechatPrivacy;
      }(LocalPrivacy);
      var Platform = exports('Platform', /*#__PURE__*/function () {
        Platform.create = function create(callbacks) {
          return typeof wx !== 'undefined' ? new WechatPlatform(callbacks, wx) : new BrowserPlatform(callbacks);
        };
        function Platform(callbacks) {
          var _this4 = this;
          this.storage = new LocalStorage();
          this.ads = {
            show: function show(placement) {
              return _this4.showAd(placement);
            }
          };
          this.offset = 0;
          this.slot = void 0;
          this.callbacks = callbacks;
          var saved = this.storage.get(SLOT_KEY);
          this.slot = saved === '2' ? 2 : saved === '3' ? 3 : 1;
        }
        var _proto4 = Platform.prototype;
        _proto4.slots = function slots() {
          var _this5 = this;
          return SLOT_IDS.map(function (slot) {
            var raw = _this5.storage.get(slotKey(slot));
            var summary = raw === null ? null : saveSummary(raw);
            return {
              slot: slot,
              empty: raw === null,
              damaged: raw !== null && !summary,
              summary: summary
            };
          });
        };
        _proto4.selectSlot = function selectSlot(slot) {
          if (!SLOT_IDS.includes(slot) || !this.storage.set(SLOT_KEY, String(slot))) return false;
          this.slot = slot;
          return true;
        };
        _proto4.deleteSlot = function deleteSlot(slot) {
          return SLOT_IDS.includes(slot) && slot !== this.slot && this.storage.remove(slotKey(slot));
        };
        _proto4.uploadScores = function uploadScores(_scores, _flush) {};
        _proto4.openBoard = function openBoard(_kind, _source, _ticket, _onReady) {
          return Promise.resolve(false);
        };
        _proto4.pageBoard = function pageBoard(_delta) {};
        _proto4.closeBoard = function closeBoard() {};
        _proto4.shareGroupBoard = function shareGroupBoard() {};
        _proto4.launchTicket = function launchTicket() {
          return undefined;
        };
        _proto4.resetBoard = function resetBoard() {
          this.closeBoard();
        };
        _proto4.dispose = function dispose() {
          this.privacy.dispose();
          this.cancelRewardedAd();
        };
        _proto4.now = function now() {
          return Date.now() / 1000 + this.offset;
        };
        _proto4.dayIndex = function dayIndex(at) {
          if (at === void 0) {
            at = this.now();
          }
          var local = new Date(at * 1000);
          // 先取本地年月日，用 UTC 相减以避开夏令时导致的 23 或 25 小时日。
          return (Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()) - DAY_ZERO) / DAY_MS;
        };
        _proto4.nextDayStart = function nextDayStart(at) {
          var next = new Date(at * 1000);
          next.setHours(24, 0, 0, 0);
          return next.getTime() / 1000;
        };
        _proto4.advanceClock = function advanceClock(seconds) {
          var offset = this.offset + seconds;
          if (Number.isFinite(new Date(Date.now() + offset * 1000).getTime())) this.offset = offset;
        };
        _proto4.resetClock = function resetClock() {
          this.offset = 0;
        };
        _proto4.fresh = function fresh(at) {
          if (at === void 0) {
            at = this.now();
          }
          return newState(seed(), at);
        };
        _proto4.load = function load(at) {
          if (at === void 0) {
            at = Date.now() / 1000;
          }
          this.resetClock();
          var raw = this.storage.get(slotKey(this.slot));
          if (raw === null) return {
            state: this.fresh(at),
            viewedDiscoveries: 0,
            viewedKeepsakes: 0,
            damaged: false,
            hasSave: false,
            events: [],
            repaired: false
          };
          var _deserialize = deserialize(raw, seed(), at),
            state = _deserialize.state,
            error = _deserialize.error,
            events = _deserialize.events,
            repair = _deserialize.repair;
          var save = state;
          var viewed = save.viewedDiscoveries;
          var viewedDiscoveries = viewed !== undefined && Number.isSafeInteger(viewed) ? Math.min(state.discovered.length, Math.max(0, viewed)) : state.discovered.length;
          var seenKeepsakes = save.viewedKeepsakes;
          var viewedKeepsakes = seenKeepsakes !== undefined && Number.isSafeInteger(seenKeepsakes) ? Math.min(state.keepsakes.length, Math.max(0, seenKeepsakes)) : 0;
          var debugExtraCoins = save.debugExtraCoins,
            debugClockOffset = save.debugClockOffset;
          if (this.isDebugBrowser) {
            if (debugExtraCoins !== undefined && Number.isSafeInteger(debugExtraCoins) && debugExtraCoins > 0 && Number.isSafeInteger(state.coins + debugExtraCoins)) state.coins += debugExtraCoins;
            if (typeof debugClockOffset === 'number' && debugClockOffset > 0) this.advanceClock(debugClockOffset);
          }
          delete save.viewedDiscoveries;
          delete save.viewedKeepsakes;
          delete save.debugExtraCoins;
          delete save.debugClockOffset;
          return {
            state: state,
            viewedDiscoveries: viewedDiscoveries,
            viewedKeepsakes: viewedKeepsakes,
            damaged: error !== null,
            hasSave: error === null,
            events: events != null ? events : [],
            repaired: (repair == null ? void 0 : repair.changed) === true
          };
        };
        _proto4.save = function save(state, viewedDiscoveries, viewedKeepsakes) {
          try {
            // 测试注入超过核心存档上限的铜钱单独记录，累计收入与客栈等级照常由核心维护。
            var coins = Math.min(state.coins, state.totalIncome + RULES.startingCoins);
            var decoded = JSON.parse(serialize(_extends({}, state, {
              coins: coins
            })));
            var extras = {
              viewedDiscoveries: viewedDiscoveries,
              viewedKeepsakes: viewedKeepsakes
            };
            if (this.isDebugBrowser) {
              if (coins < state.coins) extras.debugExtraCoins = state.coins - coins;
              if (this.offset > 0) extras.debugClockOffset = this.offset;
            }
            return this.storage.set(slotKey(this.slot), JSON.stringify(_extends({}, decoded, extras)));
          } catch (error) {
            console.warn('保存客栈存档失败', error);
            return false;
          }
        };
        _proto4.clearSave = function clearSave() {
          return this.storage.remove(slotKey(this.slot));
        };
        _createClass(Platform, [{
          key: "activeSlot",
          get: function get() {
            return this.slot;
          }
        }, {
          key: "hasSocialBoard",
          get: function get() {
            return false;
          }
        }]);
        return Platform;
      }());
      var BrowserPlatform = /*#__PURE__*/function (_Platform) {
        _inheritsLoose(BrowserPlatform, _Platform);
        function BrowserPlatform() {
          var _globalThis$location;
          var _this6;
          for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
            args[_key] = arguments[_key];
          }
          _this6 = _Platform.call.apply(_Platform, [this].concat(args)) || this;
          _this6.privacy = new LocalPrivacy(_this6.storage);
          _this6.isDebugBrowser = sys.isBrowser;
          _this6.freeAds = sys.isBrowser && new URLSearchParams((_globalThis$location = globalThis.location) == null ? void 0 : _globalThis$location.search).get('freeAds') === '1';
          _this6.finishAd = void 0;
          return _this6;
        }
        var _proto5 = BrowserPlatform.prototype;
        _proto5.share = function share(_options) {};
        _proto5.vibrate = function vibrate() {};
        _proto5.feedback = function feedback(unavailable) {
          unavailable();
        };
        _proto5.adFree = function adFree(_placement) {
          return this.freeAds;
        };
        _proto5.cancelRewardedAd = function cancelRewardedAd() {
          var _this$finishAd;
          (_this$finishAd = this.finishAd) == null || _this$finishAd.call(this, false);
        };
        _proto5.showAd = function showAd(placement) {
          var _this7 = this;
          if (!this.isDebugBrowser || this.finishAd) return Promise.resolve(false);
          if (this.adFree(placement)) return Promise.resolve(true);
          return new Promise(function (resolve) {
            var timer = setTimeout(function () {
              return _this7.finishAd == null ? void 0 : _this7.finishAd(true);
            }, MOCK_AD_MS);
            _this7.finishAd = function (completed) {
              clearTimeout(timer);
              _this7.finishAd = undefined;
              _this7.callbacks.adOverlay(false);
              resolve(completed);
            };
            _this7.callbacks.adOverlay(true);
          });
        };
        return BrowserPlatform;
      }(Platform);
      var WechatPlatform = /*#__PURE__*/function (_Platform2) {
        _inheritsLoose(WechatPlatform, _Platform2);
        function WechatPlatform(callbacks, api) {
          var _this8;
          _this8 = _Platform2.call(this, callbacks) || this;
          _this8.isDebugBrowser = false;
          _this8.privacy = void 0;
          _this8.videos = new Map();
          _this8.finishAd = void 0;
          _this8.scores = void 0;
          _this8.uploadedScoreKey = void 0;
          _this8.uploadInFlight = void 0;
          _this8.uploading = false;
          _this8.lastUploadAttempt = -Infinity;
          _this8.boardRequest = 0;
          _this8.boardVisible = false;
          _this8.groupTicket = void 0;
          _this8.disposed = false;
          _this8.captureGroupTicket = function (options) {
            var _options$query;
            if (!_this8.disposed && (options == null || (_options$query = options.query) == null ? void 0 : _options$query.board) === 'group' && options.shareTicket) {
              _this8.groupTicket = options.shareTicket;
            }
          };
          _this8.api = api;
          _this8.privacy = new WechatPrivacy(_this8.storage, api, function () {
            return _this8.uploading;
          });
          return _assertThisInitialized(_this8);
        }
        var _proto6 = WechatPlatform.prototype;
        _proto6.uploadScores = function uploadScores(data, flush) {
          return;
        };
        _proto6.openBoard = /*#__PURE__*/function () {
          var _openBoard = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee3(kind, source, ticket, onReady) {
            var _this9 = this;
            var context, request, needsAuthorization, allowed, _allowed;
            return _regeneratorRuntime().wrap(function _callee3$(_context3) {
              while (1) switch (_context3.prev = _context3.next) {
                case 0:
                  if (!(!this.hasSocialBoard || source === 'group' && !ticket)) {
                    _context3.next = 2;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 2:
                  context = this.boardContext();
                  if (context) {
                    _context3.next = 5;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 5:
                  request = ++this.boardRequest;
                  _context3.next = 8;
                  return this.privacy.setting();
                case 8:
                  needsAuthorization = _context3.sent;
                  if (!(request !== this.boardRequest || needsAuthorization === undefined)) {
                    _context3.next = 11;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 11:
                  if (!needsAuthorization) {
                    _context3.next = 23;
                    break;
                  }
                  if (!this.uploadInFlight) {
                    _context3.next = 15;
                    break;
                  }
                  _context3.next = 15;
                  return this.uploadInFlight;
                case 15:
                  if (!(request !== this.boardRequest)) {
                    _context3.next = 17;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 17:
                  _context3.next = 19;
                  return this.privacy.authorize();
                case 19:
                  allowed = _context3.sent;
                  if (!(!allowed || request !== this.boardRequest)) {
                    _context3.next = 22;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 22:
                  this.uploadedScoreKey = undefined;
                case 23:
                  _context3.next = 25;
                  return this.flushScores(needsAuthorization, true);
                case 25:
                  if (!(request !== this.boardRequest)) {
                    _context3.next = 27;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 27:
                  if (!this.api.authorize) {
                    _context3.next = 33;
                    break;
                  }
                  _context3.next = 30;
                  return wxResult(function (_ref2) {
                    var success = _ref2.success,
                      fail = _ref2.fail;
                    return _this9.api.authorize({
                      scope: WX_FRIEND_SCOPE,
                      success: function (_success2) {
                        function success() {
                          return _success2.apply(this, arguments);
                        }
                        success.toString = function () {
                          return _success2.toString();
                        };
                        return success;
                      }(function () {
                        return success(true);
                      }),
                      fail: fail
                    });
                  });
                case 30:
                  _allowed = _context3.sent;
                  if (!(!_allowed || request !== this.boardRequest)) {
                    _context3.next = 33;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 33:
                  _context3.prev = 33;
                  if (!((onReady == null ? void 0 : onReady()) === false || request !== this.boardRequest)) {
                    _context3.next = 36;
                    break;
                  }
                  return _context3.abrupt("return", false);
                case 36:
                  context.postMessage(_extends({
                    type: 'show',
                    kind: kind,
                    source: source
                  }, ticket && {
                    ticket: ticket
                  }, {
                    page: 0,
                    palette: BOARD_PALETTE
                  }));
                  this.boardVisible = true;
                  return _context3.abrupt("return", true);
                case 41:
                  _context3.prev = 41;
                  _context3.t0 = _context3["catch"](33);
                  return _context3.abrupt("return", false);
                case 44:
                case "end":
                  return _context3.stop();
              }
            }, _callee3, this, [[33, 41]]);
          }));
          function openBoard(_x, _x2, _x3, _x4) {
            return _openBoard.apply(this, arguments);
          }
          return openBoard;
        }();
        _proto6.pageBoard = function pageBoard(delta) {
          if (this.boardVisible && (delta === -1 || delta === 1)) this.postBoard({
            type: 'page',
            delta: delta
          });
        };
        _proto6.closeBoard = function closeBoard() {
          this.boardRequest++;
          if (this.boardVisible) this.postBoard({
            type: 'hide'
          });
          this.boardVisible = false;
        };
        _proto6.resetBoard = function resetBoard() {
          this.closeBoard();
          this.groupTicket = undefined;
          this.scores = undefined;
          this.uploadedScoreKey = undefined;
          this.lastUploadAttempt = -Infinity;
        };
        _proto6.shareGroupBoard = function shareGroupBoard() {
          return;
        };
        _proto6.launchTicket = function launchTicket() {
          var ticket = this.groupTicket;
          this.groupTicket = undefined;
          return ticket;
        };
        _proto6.dispose = function dispose() {
          this.disposed = true;
          this.closeBoard();
          try {
            var _this$api$offShow, _this$api3;
            if (WX_SOCIAL_BOARD) ;
          } catch (_unused12) {/* 旧基础库兼容。 */}
          _Platform2.prototype.dispose.call(this);
        };
        _proto6.postBoard = function postBoard(message) {
          try {
            var context = this.boardContext();
            if (!context) return false;
            context.postMessage(message);
            return true;
          } catch (_unused13) {
            return false;
          }
        };
        _proto6.boardContext = function boardContext() {
          try {
            var _this$api$getOpenData, _this$api4;
            var context = (_this$api$getOpenData = (_this$api4 = this.api).getOpenDataContext) == null ? void 0 : _this$api$getOpenData.call(_this$api4);
            return typeof (context == null ? void 0 : context.postMessage) === 'function' ? context : undefined;
          } catch (_unused14) {
            return undefined;
          }
        };
        _proto6.flushScores = /*#__PURE__*/function () {
          var _flushScores = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee4(force, authorized) {
            var attempt;
            return _regeneratorRuntime().wrap(function _callee4$(_context4) {
              while (1) switch (_context4.prev = _context4.next) {
                case 0:
                  if (authorized === void 0) {
                    authorized = false;
                  }
                  if (!this.uploadInFlight) {
                    _context4.next = 6;
                    break;
                  }
                  _context4.next = 4;
                  return this.uploadInFlight;
                case 4:
                  if (!this.uploadInFlight) {
                    _context4.next = 6;
                    break;
                  }
                  return _context4.abrupt("return", this.uploadInFlight);
                case 6:
                  if (!(this.disposed || !this.api.setUserCloudStorage || !this.scores || this.scores.key === this.uploadedScoreKey || !force && Date.now() - this.lastUploadAttempt < SCORE_UPLOAD_INTERVAL_MS)) {
                    _context4.next = 8;
                    break;
                  }
                  return _context4.abrupt("return");
                case 8:
                  this.lastUploadAttempt = Date.now();
                  attempt = this.sendScores(authorized);
                  this.uploadInFlight = attempt;
                  _context4.prev = 11;
                  _context4.next = 14;
                  return attempt;
                case 14:
                  _context4.prev = 14;
                  this.uploadInFlight = undefined;
                  return _context4.finish(14);
                case 17:
                case "end":
                  return _context4.stop();
              }
            }, _callee4, this, [[11,, 14, 17]]);
          }));
          function flushScores(_x5, _x6) {
            return _flushScores.apply(this, arguments);
          }
          return flushScores;
        }();
        _proto6.sendScores = /*#__PURE__*/function () {
          var _sendScores = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee5(authorized) {
            var _this11 = this;
            var snapshot, update_time, KVDataList, sent;
            return _regeneratorRuntime().wrap(function _callee5$(_context5) {
              while (1) switch (_context5.prev = _context5.next) {
                case 0:
                  _context5.t0 = !authorized;
                  if (!_context5.t0) {
                    _context5.next = 6;
                    break;
                  }
                  _context5.next = 4;
                  return this.privacy.setting();
                case 4:
                  _context5.t1 = _context5.sent;
                  _context5.t0 = _context5.t1 !== false;
                case 6:
                  if (!_context5.t0) {
                    _context5.next = 8;
                    break;
                  }
                  return _context5.abrupt("return");
                case 8:
                  snapshot = this.scores;
                  if (!(this.disposed || !snapshot || snapshot.key === this.uploadedScoreKey)) {
                    _context5.next = 11;
                    break;
                  }
                  return _context5.abrupt("return");
                case 11:
                  this.lastUploadAttempt = Date.now();
                  update_time = Math.floor(this.lastUploadAttempt / 1000);
                  KVDataList = BOARD_KINDS.map(function (key) {
                    var _snapshot$data$key = snapshot.data[key],
                      score = _snapshot$data$key.score,
                      value = _snapshot$data$key.value,
                      sub = _snapshot$data$key.sub;
                    return {
                      key: key,
                      value: JSON.stringify({
                        wxgame: {
                          score: score,
                          update_time: update_time
                        },
                        value: value,
                        sub: sub,
                        title: snapshot.data.title
                      })
                    };
                  });
                  this.uploading = true;
                  _context5.prev = 15;
                  _context5.next = 18;
                  return wxResult(function (_ref3) {
                    var success = _ref3.success,
                      fail = _ref3.fail;
                    return _this11.api.setUserCloudStorage({
                      KVDataList: KVDataList,
                      success: function (_success3) {
                        function success() {
                          return _success3.apply(this, arguments);
                        }
                        success.toString = function () {
                          return _success3.toString();
                        };
                        return success;
                      }(function () {
                        return success(true);
                      }),
                      fail: fail
                    });
                  }, 5000);
                case 18:
                  sent = _context5.sent;
                  if (sent && this.scores === snapshot) this.uploadedScoreKey = snapshot.key;
                case 20:
                  _context5.prev = 20;
                  this.uploading = false;
                  return _context5.finish(20);
                case 23:
                case "end":
                  return _context5.stop();
              }
            }, _callee5, this, [[15,, 20, 23]]);
          }));
          function sendScores(_x7) {
            return _sendScores.apply(this, arguments);
          }
          return sendScores;
        }();
        _proto6.share = function share(options) {
          var _this$api$shareAppMes, _this$api5;
          (_this$api$shareAppMes = (_this$api5 = this.api).shareAppMessage) == null || _this$api$shareAppMes.call(_this$api5, options);
        };
        _proto6.vibrate = function vibrate() {
          var _this$api$vibrateShor, _this$api6;
          (_this$api$vibrateShor = (_this$api6 = this.api).vibrateShort) == null || _this$api$vibrateShor.call(_this$api6, {
            type: 'light'
          });
        };
        _proto6.feedback = function feedback(unavailable) {
          var _this12 = this;
          var open = function open() {
            return _this12.api.openCustomerServiceConversation({
              fail: unavailable
            });
          };
          if (!this.api.openCustomerServiceConversation) unavailable();else if (this.api.requirePrivacyAuthorize) {
            this.api.requirePrivacyAuthorize({
              success: open,
              fail: unavailable
            });
          } else open();
        };
        _proto6.cancelRewardedAd = function cancelRewardedAd() {
          var _this$finishAd2;
          (_this$finishAd2 = this.finishAd) == null || _this$finishAd2.call(this, false);
        };
        _proto6.adFree = function adFree(placement) {
          return !WX_REWARDED_AD_UNITS[placement];
        };
        _proto6.showAd = /*#__PURE__*/function () {
          var _showAd = _asyncToGenerator( /*#__PURE__*/_regeneratorRuntime().mark(function _callee6(placement) {
            var _this13 = this;
            var id, _this$videos$get, video;
            return _regeneratorRuntime().wrap(function _callee6$(_context6) {
              while (1) switch (_context6.prev = _context6.next) {
                case 0:
                  id = WX_REWARDED_AD_UNITS[placement];
                  if (!this.adFree(placement)) {
                    _context6.next = 3;
                    break;
                  }
                  return _context6.abrupt("return", true);
                case 3:
                  if (this.api.createRewardedVideoAd) {
                    _context6.next = 6;
                    break;
                  }
                  this.callbacks.adUnavailable(placement);
                  return _context6.abrupt("return", false);
                case 6:
                  if (!this.finishAd) {
                    _context6.next = 8;
                    break;
                  }
                  return _context6.abrupt("return", false);
                case 8:
                  _context6.prev = 8;
                  video = (_this$videos$get = this.videos.get(id)) != null ? _this$videos$get : this.api.createRewardedVideoAd({
                    adUnitId: id
                  });
                  this.videos.set(id, video);
                  _context6.next = 13;
                  return new Promise(function (resolve) {
                    var close = function close(result) {
                      return finish((result == null ? void 0 : result.isEnded) === true);
                    };
                    var fail = function fail() {
                      return finish(false);
                    };
                    var finish = function finish(completed) {
                      if (_this13.finishAd !== finish) return;
                      _this13.finishAd = undefined;
                      video.offClose(close);
                      video.offError(fail);
                      resolve(completed);
                    };
                    _this13.finishAd = finish;
                    try {
                      video.onClose(close);
                      video.onError(fail);
                      void video.show()["catch"](fail);
                    } catch (_unused15) {
                      fail();
                    }
                  });
                case 13:
                  return _context6.abrupt("return", _context6.sent);
                case 16:
                  _context6.prev = 16;
                  _context6.t0 = _context6["catch"](8);
                  console.warn('激励视频播放失败', _context6.t0);
                  return _context6.abrupt("return", false);
                case 20:
                case "end":
                  return _context6.stop();
              }
            }, _callee6, this, [[8, 16]]);
          }));
          function showAd(_x8) {
            return _showAd.apply(this, arguments);
          }
          return showAd;
        }();
        _createClass(WechatPlatform, [{
          key: "hasSocialBoard",
          get: function get() {
            return WX_SOCIAL_BOARD;
          }
        }]);
        return WechatPlatform;
      }(Platform);
    }
  };
});

System.register("chunks:///_virtual/popularity.ts", ['./balance.ts'], function (exports) {
  var SERVICE;
  return {
    setters: [function (module) {
      SERVICE = module.SERVICE;
    }],
    execute: function () {
      exports({
        addPopularity: addPopularity,
        grantTickets: grantTickets,
        popularityNeed: popularityNeed
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function popularityNeed(level) {
        var _SERVICE$popularityNe = SERVICE.popularityNeeds,
          early = _SERVICE$popularityNe[0],
          middle = _SERVICE$popularityNe[1],
          late = _SERVICE$popularityNe[2];
        return level <= 2 ? early : level <= 5 ? middle : late;
      }
      function grantTickets(state, count) {
        var service = state.service;
        var added = Math.min(count, SERVICE.maxTickets - service.tickets);
        service.tickets += added;
        if (service.tickets === SERVICE.maxTickets) service.popularity = 0;
        return added;
      }
      function addPopularity(state, count) {
        var service = state.service,
          innLevel = state.innLevel;
        var need = popularityNeed(innLevel);
        var before = service.popularity;
        var total = before + count;
        var tickets = grantTickets(state, Math.floor(total / need));
        service.popularity = service.tickets === SERVICE.maxTickets ? 0 : total % need;
        return {
          tickets: tickets,
          popularity: service.popularity - before + tickets * need
        };
      }
    }
  };
});

System.register("chunks:///_virtual/Portrait.ts", ['cc', './art.ts', './config.ts', './layout.ts'], function (exports) {
  var UITransform, Graphics, YOKAI_BY_ID, PORTRAIT, RARITY, ART, PX, color, sprite, layer, C;
  return {
    setters: [function (module) {
      UITransform = module.UITransform;
      Graphics = module.Graphics;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
      PORTRAIT = module.PORTRAIT;
      RARITY = module.RARITY;
      ART = module.ART;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      color = module.color;
      sprite = module.sprite;
      layer = module.layer;
      C = module.C;
    }],
    execute: function () {
      exports({
        footSprite: footSprite,
        portrait: portrait
      });

      // 根据美术映射绘制妖怪立绘，缺图时使用带稀有度颜色的首字占位。
      var NIGHT = color('#ffebd5');
      function footSprite(parent, name, frame, factor, warm) {
        if (factor === void 0) {
          factor = 1;
        }
        if (warm === void 0) {
          warm = false;
        }
        var node = sprite(parent, name, frame, factor, warm ? NIGHT : undefined);
        node.getComponent(UITransform).setAnchorPoint(0.5, 0);
        return node;
      }
      function portrait(parent, layout, assets, id, opts) {
        if (opts === void 0) {
          opts = {};
        }
        var guest = YOKAI_BY_ID.get(id);
        var node = layer(parent, guest.name);
        // 图鉴详情优先用高清立绘：按 fit 框（逻辑像素）缩放，不受像素网格约束
        var hiRes = opts.large && PORTRAIT[id] ? assets.portraits.get(PORTRAIT[id]) : undefined;
        if (hiRes) {
          var _opts$fit;
          var size = hiRes.originalSize;
          var fit = (_opts$fit = opts.fit) != null ? _opts$fit : {
            width: 84,
            height: 122
          };
          var factor = Math.min(fit.width / size.width, fit.height / size.height);
          var image = sprite(node, guest.name + '立绘', hiRes, factor);
          image.getComponent(UITransform).setAnchorPoint(0.5, opts.centered ? 0.5 : 0);
          return node;
        }
        var art = ART[id];
        var frame = art ? assets.sprites.get(art + (opts.large ? '@2x' : '')) : undefined;
        if (frame) {
          var _opts$factor;
          var _size = frame.originalSize;
          var _fit = opts.fit ? Math.min(opts.fit.width / _size.width, opts.fit.height / _size.height) : Infinity;
          var _image = footSprite(node, guest.name + '像素图', frame, Math.min((_opts$factor = opts.factor) != null ? _opts$factor : 1, _fit), opts.warm);
          if (opts.centered) _image.getComponent(UITransform).setAnchorPoint(0.5, 0.5);
        } else {
          var _opts$factor2;
          var _size2 = Math.round((opts.large ? 76 : 36) * ((_opts$factor2 = opts.factor) != null ? _opts$factor2 : 1));
          var edge = RARITY[guest.rarity];
          var g = node.addComponent(Graphics);
          var x = -_size2 * PX / 2;
          var y = opts.centered ? x : 0;
          g.fillColor = color(C.ink);
          g.roundRect(x, y, _size2 * PX, _size2 * PX, Math.floor(_size2 / 4) * PX);
          g.fill();
          g.fillColor = color(edge.light);
          g.roundRect(x + PX, y + 2 * PX, (_size2 - 2) * PX, (_size2 - 3) * PX, Math.floor(_size2 / 4) * PX);
          g.fill();
          g.fillColor = color(edge.fill);
          g.roundRect(x + 2 * PX, y + PX, (_size2 - 4) * PX, (_size2 - 5) * PX, Math.floor(_size2 / 4) * PX);
          g.fill();
          layout.localLabel(node, guest.name[0], 0, opts.centered ? 0 : -_size2 / 2, {
            large: opts.large,
            align: 'center'
          });
        }
        return node;
      }
    }
  };
});

System.register("chunks:///_virtual/PrivacyPanels.ts", ['cc', './config.ts', './layout.ts', './privacyText.ts'], function (exports) {
  var UITransform, Mask, Label, ScrollView, PX, panel, WOOD, C, RED, layer, place, PRIVACY_CHANGES, BOARD_PRIVACY_SUMMARY, PRIVACY_SUMMARY, PRIVACY_TEXT;
  return {
    setters: [function (module) {
      UITransform = module.UITransform;
      Mask = module.Mask;
      Label = module.Label;
      ScrollView = module.ScrollView;
    }, function (module) {
      PX = module.PX;
    }, function (module) {
      panel = module.panel;
      WOOD = module.WOOD;
      C = module.C;
      RED = module.RED;
      layer = module.layer;
      place = module.place;
    }, function (module) {
      PRIVACY_CHANGES = module.PRIVACY_CHANGES;
      BOARD_PRIVACY_SUMMARY = module.BOARD_PRIVACY_SUMMARY;
      PRIVACY_SUMMARY = module.PRIVACY_SUMMARY;
      PRIVACY_TEXT = module.PRIVACY_TEXT;
    }],
    execute: function () {
      exports({
        privacyDialog: privacyDialog,
        privacyPolicy: privacyPolicy
      });

      // 首次同意与政策全文使用独立面板，读完可回到打开它的页面。
      function privacyDialog(root, layout, busy, viewPolicy, answer, forBoard, updated) {
        var top = updated ? 70 : 102;
        panel(root, '隐私提示框', {
          x: 12,
          y: top,
          w: 192,
          h: 271 - top
        }, WOOD);
        var title = layout.label(root, '隐私提示', 108, top + 21, {
          align: 'center',
          ink: C.gold
        });
        if (updated) {
          title.string = '隐私政策已更新';
          layout.label(root, PRIVACY_CHANGES, 26, 108, {
            size: 10,
            ink: C.gold,
            wrap: {
              width: 164,
              height: 32
            }
          });
        }
        layout.label(root, forBoard ? BOARD_PRIVACY_SUMMARY : PRIVACY_SUMMARY, 26, 143, {
          size: 11,
          wrap: {
            width: 164,
            height: 48
          }
        });
        layout.button(root, '查看隐私政策', {
          x: 34,
          y: 192,
          w: 148,
          h: 23
        }, '查看隐私政策', viewPolicy).setEnabled(!busy);
        layout.button(root, '不同意', {
          x: 24,
          y: 225,
          w: 66,
          h: 30
        }, '不同意', function () {
          return answer(false);
        }).setEnabled(!busy);
        layout.button(root, '同意并继续', {
          x: 95,
          y: 225,
          w: 97,
          h: 30
        }, '同意并继续', function () {
          return answer(true);
        }, RED).setEnabled(!busy);
      }
      function privacyPolicy(root, layout, close) {
        panel(root, '隐私政策框', {
          x: 9,
          y: 75,
          w: 198,
          h: 225
        });
        layout.label(root, '隐私政策', 108, 91, {
          ink: C.gold,
          align: 'center'
        });
        layout.button(root, '关闭面板', {
          x: 177,
          y: 80,
          w: 23,
          h: 22
        }, '×', close);
        var width = 172;
        var height = 156;
        var viewport = layer(root, '隐私政策滚动区');
        place(viewport, 22, 109);
        var viewportBox = viewport.addComponent(UITransform);
        viewportBox.setAnchorPoint(0, 1);
        viewportBox.setContentSize(width * PX, height * PX);
        viewport.addComponent(Mask);
        var content = layer(viewport, '隐私政策全文');
        var contentBox = content.addComponent(UITransform);
        contentBox.setAnchorPoint(0, 1);
        var text = layout.localLabel(content, PRIVACY_TEXT, 0, 0, {
          size: 11,
          wrap: {
            width: width,
            height: height
          }
        });
        text.overflow = Label.Overflow.RESIZE_HEIGHT;
        text.lineHeight = 14 * PX;
        text.updateRenderData(true);
        contentBox.setContentSize(width * PX, text.node.getComponent(UITransform).height + 4 * PX);
        var scroll = viewport.addComponent(ScrollView);
        scroll.horizontal = false;
        scroll.vertical = true;
        scroll.content = content;
        layout.label(root, '滑动阅读全文', 108, 283, {
          size: 9,
          ink: C.cream,
          align: 'center'
        });
      }
    }
  };
});

System.register("chunks:///_virtual/privacyText.ts", [], function (exports) {
  return {
    execute: function () {
      var PRIVACY_VERSION = exports('PRIVACY_VERSION', '2026-12-04');
      var PRIVACY_CHANGES = exports('PRIVACY_CHANGES', '游戏改名为夜铃小妖宿，新增联系邮箱。你起的客栈名只保存在本机。');
      var PRIVACY_SUMMARY = exports('PRIVACY_SUMMARY', '本游戏不收集个人身份信息。存档只保存在本机。广告由微信广告组件提供。');
      var BOARD_PRIVACY_SUMMARY = exports('BOARD_PRIVACY_SUMMARY', '好友榜和本群榜需要微信朋友关系权限。同意后会把榜单分数和名号存入微信。不同意仍可看同行榜。');
      var PRIVACY_TEXT = exports('PRIVACY_TEXT', ["\u591C\u94C3\u5C0F\u5996\u5BBF \u9690\u79C1\u653F\u7B56  \u66F4\u65B0\u65E5\u671F " + PRIVACY_VERSION, '信息收集\n本游戏由个人开发者运营，无需注册或登录，不主动收集姓名、手机号、身份证号等个人身份信息。', '本机存储\n存档、游戏设置和本地隐私选择保存在当前设备。你自己起的客栈名只保存在本机，不上传。清除游戏数据会一并删除本机存档。'].concat([], ['激励视频\n在微信小游戏中，只有你主动选择观看时，游戏才会请求播放激励视频。广告由微信广告组件提供，相关信息由微信按其隐私规则处理。', '联系与反馈\n可以在游戏设置里点「反馈」，也可以发邮件到 yurisachan16@gmail.com。反馈时请勿提供身份证号、支付信息等敏感信息。', '政策更新时，游戏会在你下次打开时重新弹窗提示。']).join('\n\n'));
    }
  };
});

System.register("chunks:///_virtual/rivals.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      function dex(value, bondTotal, keepsakes, sub) {
        return {
          score: value * 1000000 + bondTotal * 1000 + keepsakes,
          value: value,
          bondTotal: bondTotal,
          keepsakes: keepsakes,
          sub: sub
        };
      }
      function income(value, level, landmarks) {
        return {
          score: value,
          value: value,
          level: level,
          landmarks: landmarks,
          sub: "Lv." + level + " \xB7 " + landmarks + " \u5EA7\u5730\u6807"
        };
      }
      function chef(value, bestCombo) {
        return {
          score: value * 100 + bestCombo,
          value: value,
          bestCombo: bestCombo,
          sub: "\u6700\u9AD8 " + bestCombo + " \u8FDE\u51FB"
        };
      }

      // 同行按由低到高的成长次序列出，rewardSec 是奖励折合的稳态营业秒数。
      var RIVALS = exports('RIVALS', [{
        id: 'streamside_shack',
        name: '溪边小草棚',
        title: '街角小灯笼',
        rewardSec: 170,
        scores: {
          dex: dex(3, 3, 0, '常客：河童 Lv.1'),
          income: income(3000, 1, 0),
          chef: chef(3, 2)
        }
      }, {
        id: 'dango_stop',
        name: '团子歇脚铺',
        title: '夜雨暖酒铺',
        rewardSec: 185,
        scores: {
          dex: dex(5, 7, 0, '常客：山彦 Lv.2'),
          income: income(20000, 2, 0),
          chef: chef(6, 2)
        }
      }, {
        id: 'wind_chime_diner',
        name: '风铃小食堂',
        title: '夜雨暖酒铺',
        rewardSec: 200,
        scores: {
          dex: dex(7, 12, 1, '常客：狸猫 Lv.2'),
          income: income(120000, 2, 0),
          chef: chef(20, 3)
        }
      }, {
        id: 'tanuki_lantern',
        name: '狸灯小铺',
        title: '夜雨暖酒铺',
        rewardSec: 215,
        scores: {
          dex: dex(10, 20, 2, '常客：小豆洗 Lv.3'),
          income: income(600000, 4, 0),
          chef: chef(80, 3)
        }
      }, {
        id: 'rainy_eaves',
        name: '雨檐酒屋',
        title: '百鬼回头店',
        rewardSec: 230,
        scores: {
          dex: dex(15, 35, 5, '常客：枕返 Lv.3'),
          income: income(2500000, 5, 0),
          chef: chef(180, 4)
        }
      }, {
        id: 'foxfire_tea',
        name: '狐火茶屋',
        title: '百鬼回头店',
        rewardSec: 245,
        scores: {
          dex: dex(20, 60, 5, '常客：雪女 Lv.3'),
          income: income(9000000, 8, 0),
          chef: chef(330, 4)
        }
      }, {
        id: 'cloud_pillow',
        name: '云枕旅舍',
        title: '红灯名宿',
        rewardSec: 260,
        scores: {
          dex: dex(20, 69, 12, '常客：猫又 Lv.4'),
          income: income(32000000, 9, 1),
          chef: chef(600, 5)
        }
      }, {
        id: 'star_soup',
        name: '星汤小馆',
        title: '红灯名宿',
        rewardSec: 275,
        scores: {
          dex: dex(20, 76, 14, '常客：天狗 Lv.4'),
          income: income(115000000, 9, 2),
          chef: chef(850, 5)
        }
      }, {
        id: 'snow_bell',
        name: '雪铃别院',
        title: '红灯名宿',
        rewardSec: 290,
        scores: {
          dex: dex(20, 86, 16, '常客：海坊主 Lv.4'),
          income: income(390000000, 9, 3),
          chef: chef(1100, 6)
        }
      }, {
        id: 'moon_spring',
        name: '月宫温泉本馆',
        title: '千灯百鬼总本馆',
        rewardSec: 300,
        scores: {
          dex: dex(20, 92, 20, '常客：龙神 Lv.5'),
          income: income(1020000000, 9, 5),
          chef: chef(1245, 6)
        }
      }]);
    }
  };
});

System.register("chunks:///_virtual/rng.ts", [], function (exports) {
  return {
    execute: function () {
      exports('random', random);

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      // mulberry32 每抽一次先将计数器推进一个固定的奇数步，再混合各位得到 [0, 1)。
      // 存档只需保存这个无符号 32 位计数器，恢复后便从下一抽继续。
      function random(source) {
        var bits = source.rng = source.rng + 0x6d2b79f5 >>> 0;
        bits = Math.imul(bits ^ bits >>> 15, bits | 1);
        bits ^= bits + Math.imul(bits ^ bits >>> 7, bits | 61);
        return ((bits ^ bits >>> 14) >>> 0) / 4294967296;
      }
    }
  };
});

System.register("chunks:///_virtual/rollupPluginModLoBabelHelpers.js", [], function (exports) {
  return {
    execute: function () {
      exports({
        applyDecoratedDescriptor: _applyDecoratedDescriptor,
        arrayLikeToArray: _arrayLikeToArray,
        assertThisInitialized: _assertThisInitialized,
        asyncToGenerator: _asyncToGenerator,
        createClass: _createClass,
        createForOfIteratorHelperLoose: _createForOfIteratorHelperLoose,
        extends: _extends,
        inheritsLoose: _inheritsLoose,
        initializerDefineProperty: _initializerDefineProperty,
        objectWithoutPropertiesLoose: _objectWithoutPropertiesLoose,
        regeneratorRuntime: _regeneratorRuntime,
        setPrototypeOf: _setPrototypeOf,
        toPrimitive: _toPrimitive,
        toPropertyKey: _toPropertyKey,
        unsupportedIterableToArray: _unsupportedIterableToArray
      });
      function _regeneratorRuntime() {
        /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/facebook/regenerator/blob/main/LICENSE */
        _regeneratorRuntime = exports('regeneratorRuntime', function () {
          return e;
        });
        var t,
          e = {},
          r = Object.prototype,
          n = r.hasOwnProperty,
          o = Object.defineProperty || function (t, e, r) {
            t[e] = r.value;
          },
          i = "function" == typeof Symbol ? Symbol : {},
          a = i.iterator || "@@iterator",
          c = i.asyncIterator || "@@asyncIterator",
          u = i.toStringTag || "@@toStringTag";
        function define(t, e, r) {
          return Object.defineProperty(t, e, {
            value: r,
            enumerable: !0,
            configurable: !0,
            writable: !0
          }), t[e];
        }
        try {
          define({}, "");
        } catch (t) {
          define = function (t, e, r) {
            return t[e] = r;
          };
        }
        function wrap(t, e, r, n) {
          var i = e && e.prototype instanceof Generator ? e : Generator,
            a = Object.create(i.prototype),
            c = new Context(n || []);
          return o(a, "_invoke", {
            value: makeInvokeMethod(t, r, c)
          }), a;
        }
        function tryCatch(t, e, r) {
          try {
            return {
              type: "normal",
              arg: t.call(e, r)
            };
          } catch (t) {
            return {
              type: "throw",
              arg: t
            };
          }
        }
        e.wrap = wrap;
        var h = "suspendedStart",
          l = "suspendedYield",
          f = "executing",
          s = "completed",
          y = {};
        function Generator() {}
        function GeneratorFunction() {}
        function GeneratorFunctionPrototype() {}
        var p = {};
        define(p, a, function () {
          return this;
        });
        var d = Object.getPrototypeOf,
          v = d && d(d(values([])));
        v && v !== r && n.call(v, a) && (p = v);
        var g = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(p);
        function defineIteratorMethods(t) {
          ["next", "throw", "return"].forEach(function (e) {
            define(t, e, function (t) {
              return this._invoke(e, t);
            });
          });
        }
        function AsyncIterator(t, e) {
          function invoke(r, o, i, a) {
            var c = tryCatch(t[r], t, o);
            if ("throw" !== c.type) {
              var u = c.arg,
                h = u.value;
              return h && "object" == typeof h && n.call(h, "__await") ? e.resolve(h.__await).then(function (t) {
                invoke("next", t, i, a);
              }, function (t) {
                invoke("throw", t, i, a);
              }) : e.resolve(h).then(function (t) {
                u.value = t, i(u);
              }, function (t) {
                return invoke("throw", t, i, a);
              });
            }
            a(c.arg);
          }
          var r;
          o(this, "_invoke", {
            value: function (t, n) {
              function callInvokeWithMethodAndArg() {
                return new e(function (e, r) {
                  invoke(t, n, e, r);
                });
              }
              return r = r ? r.then(callInvokeWithMethodAndArg, callInvokeWithMethodAndArg) : callInvokeWithMethodAndArg();
            }
          });
        }
        function makeInvokeMethod(e, r, n) {
          var o = h;
          return function (i, a) {
            if (o === f) throw new Error("Generator is already running");
            if (o === s) {
              if ("throw" === i) throw a;
              return {
                value: t,
                done: !0
              };
            }
            for (n.method = i, n.arg = a;;) {
              var c = n.delegate;
              if (c) {
                var u = maybeInvokeDelegate(c, n);
                if (u) {
                  if (u === y) continue;
                  return u;
                }
              }
              if ("next" === n.method) n.sent = n._sent = n.arg;else if ("throw" === n.method) {
                if (o === h) throw o = s, n.arg;
                n.dispatchException(n.arg);
              } else "return" === n.method && n.abrupt("return", n.arg);
              o = f;
              var p = tryCatch(e, r, n);
              if ("normal" === p.type) {
                if (o = n.done ? s : l, p.arg === y) continue;
                return {
                  value: p.arg,
                  done: n.done
                };
              }
              "throw" === p.type && (o = s, n.method = "throw", n.arg = p.arg);
            }
          };
        }
        function maybeInvokeDelegate(e, r) {
          var n = r.method,
            o = e.iterator[n];
          if (o === t) return r.delegate = null, "throw" === n && e.iterator.return && (r.method = "return", r.arg = t, maybeInvokeDelegate(e, r), "throw" === r.method) || "return" !== n && (r.method = "throw", r.arg = new TypeError("The iterator does not provide a '" + n + "' method")), y;
          var i = tryCatch(o, e.iterator, r.arg);
          if ("throw" === i.type) return r.method = "throw", r.arg = i.arg, r.delegate = null, y;
          var a = i.arg;
          return a ? a.done ? (r[e.resultName] = a.value, r.next = e.nextLoc, "return" !== r.method && (r.method = "next", r.arg = t), r.delegate = null, y) : a : (r.method = "throw", r.arg = new TypeError("iterator result is not an object"), r.delegate = null, y);
        }
        function pushTryEntry(t) {
          var e = {
            tryLoc: t[0]
          };
          1 in t && (e.catchLoc = t[1]), 2 in t && (e.finallyLoc = t[2], e.afterLoc = t[3]), this.tryEntries.push(e);
        }
        function resetTryEntry(t) {
          var e = t.completion || {};
          e.type = "normal", delete e.arg, t.completion = e;
        }
        function Context(t) {
          this.tryEntries = [{
            tryLoc: "root"
          }], t.forEach(pushTryEntry, this), this.reset(!0);
        }
        function values(e) {
          if (e || "" === e) {
            var r = e[a];
            if (r) return r.call(e);
            if ("function" == typeof e.next) return e;
            if (!isNaN(e.length)) {
              var o = -1,
                i = function next() {
                  for (; ++o < e.length;) if (n.call(e, o)) return next.value = e[o], next.done = !1, next;
                  return next.value = t, next.done = !0, next;
                };
              return i.next = i;
            }
          }
          throw new TypeError(typeof e + " is not iterable");
        }
        return GeneratorFunction.prototype = GeneratorFunctionPrototype, o(g, "constructor", {
          value: GeneratorFunctionPrototype,
          configurable: !0
        }), o(GeneratorFunctionPrototype, "constructor", {
          value: GeneratorFunction,
          configurable: !0
        }), GeneratorFunction.displayName = define(GeneratorFunctionPrototype, u, "GeneratorFunction"), e.isGeneratorFunction = function (t) {
          var e = "function" == typeof t && t.constructor;
          return !!e && (e === GeneratorFunction || "GeneratorFunction" === (e.displayName || e.name));
        }, e.mark = function (t) {
          return Object.setPrototypeOf ? Object.setPrototypeOf(t, GeneratorFunctionPrototype) : (t.__proto__ = GeneratorFunctionPrototype, define(t, u, "GeneratorFunction")), t.prototype = Object.create(g), t;
        }, e.awrap = function (t) {
          return {
            __await: t
          };
        }, defineIteratorMethods(AsyncIterator.prototype), define(AsyncIterator.prototype, c, function () {
          return this;
        }), e.AsyncIterator = AsyncIterator, e.async = function (t, r, n, o, i) {
          void 0 === i && (i = Promise);
          var a = new AsyncIterator(wrap(t, r, n, o), i);
          return e.isGeneratorFunction(r) ? a : a.next().then(function (t) {
            return t.done ? t.value : a.next();
          });
        }, defineIteratorMethods(g), define(g, u, "Generator"), define(g, a, function () {
          return this;
        }), define(g, "toString", function () {
          return "[object Generator]";
        }), e.keys = function (t) {
          var e = Object(t),
            r = [];
          for (var n in e) r.push(n);
          return r.reverse(), function next() {
            for (; r.length;) {
              var t = r.pop();
              if (t in e) return next.value = t, next.done = !1, next;
            }
            return next.done = !0, next;
          };
        }, e.values = values, Context.prototype = {
          constructor: Context,
          reset: function (e) {
            if (this.prev = 0, this.next = 0, this.sent = this._sent = t, this.done = !1, this.delegate = null, this.method = "next", this.arg = t, this.tryEntries.forEach(resetTryEntry), !e) for (var r in this) "t" === r.charAt(0) && n.call(this, r) && !isNaN(+r.slice(1)) && (this[r] = t);
          },
          stop: function () {
            this.done = !0;
            var t = this.tryEntries[0].completion;
            if ("throw" === t.type) throw t.arg;
            return this.rval;
          },
          dispatchException: function (e) {
            if (this.done) throw e;
            var r = this;
            function handle(n, o) {
              return a.type = "throw", a.arg = e, r.next = n, o && (r.method = "next", r.arg = t), !!o;
            }
            for (var o = this.tryEntries.length - 1; o >= 0; --o) {
              var i = this.tryEntries[o],
                a = i.completion;
              if ("root" === i.tryLoc) return handle("end");
              if (i.tryLoc <= this.prev) {
                var c = n.call(i, "catchLoc"),
                  u = n.call(i, "finallyLoc");
                if (c && u) {
                  if (this.prev < i.catchLoc) return handle(i.catchLoc, !0);
                  if (this.prev < i.finallyLoc) return handle(i.finallyLoc);
                } else if (c) {
                  if (this.prev < i.catchLoc) return handle(i.catchLoc, !0);
                } else {
                  if (!u) throw new Error("try statement without catch or finally");
                  if (this.prev < i.finallyLoc) return handle(i.finallyLoc);
                }
              }
            }
          },
          abrupt: function (t, e) {
            for (var r = this.tryEntries.length - 1; r >= 0; --r) {
              var o = this.tryEntries[r];
              if (o.tryLoc <= this.prev && n.call(o, "finallyLoc") && this.prev < o.finallyLoc) {
                var i = o;
                break;
              }
            }
            i && ("break" === t || "continue" === t) && i.tryLoc <= e && e <= i.finallyLoc && (i = null);
            var a = i ? i.completion : {};
            return a.type = t, a.arg = e, i ? (this.method = "next", this.next = i.finallyLoc, y) : this.complete(a);
          },
          complete: function (t, e) {
            if ("throw" === t.type) throw t.arg;
            return "break" === t.type || "continue" === t.type ? this.next = t.arg : "return" === t.type ? (this.rval = this.arg = t.arg, this.method = "return", this.next = "end") : "normal" === t.type && e && (this.next = e), y;
          },
          finish: function (t) {
            for (var e = this.tryEntries.length - 1; e >= 0; --e) {
              var r = this.tryEntries[e];
              if (r.finallyLoc === t) return this.complete(r.completion, r.afterLoc), resetTryEntry(r), y;
            }
          },
          catch: function (t) {
            for (var e = this.tryEntries.length - 1; e >= 0; --e) {
              var r = this.tryEntries[e];
              if (r.tryLoc === t) {
                var n = r.completion;
                if ("throw" === n.type) {
                  var o = n.arg;
                  resetTryEntry(r);
                }
                return o;
              }
            }
            throw new Error("illegal catch attempt");
          },
          delegateYield: function (e, r, n) {
            return this.delegate = {
              iterator: values(e),
              resultName: r,
              nextLoc: n
            }, "next" === this.method && (this.arg = t), y;
          }
        }, e;
      }
      function asyncGeneratorStep(gen, resolve, reject, _next, _throw, key, arg) {
        try {
          var info = gen[key](arg);
          var value = info.value;
        } catch (error) {
          reject(error);
          return;
        }
        if (info.done) {
          resolve(value);
        } else {
          Promise.resolve(value).then(_next, _throw);
        }
      }
      function _asyncToGenerator(fn) {
        return function () {
          var self = this,
            args = arguments;
          return new Promise(function (resolve, reject) {
            var gen = fn.apply(self, args);
            function _next(value) {
              asyncGeneratorStep(gen, resolve, reject, _next, _throw, "next", value);
            }
            function _throw(err) {
              asyncGeneratorStep(gen, resolve, reject, _next, _throw, "throw", err);
            }
            _next(undefined);
          });
        };
      }
      function _defineProperties(target, props) {
        for (var i = 0; i < props.length; i++) {
          var descriptor = props[i];
          descriptor.enumerable = descriptor.enumerable || false;
          descriptor.configurable = true;
          if ("value" in descriptor) descriptor.writable = true;
          Object.defineProperty(target, _toPropertyKey(descriptor.key), descriptor);
        }
      }
      function _createClass(Constructor, protoProps, staticProps) {
        if (protoProps) _defineProperties(Constructor.prototype, protoProps);
        if (staticProps) _defineProperties(Constructor, staticProps);
        Object.defineProperty(Constructor, "prototype", {
          writable: false
        });
        return Constructor;
      }
      function _extends() {
        _extends = exports('extends', Object.assign ? Object.assign.bind() : function (target) {
          for (var i = 1; i < arguments.length; i++) {
            var source = arguments[i];
            for (var key in source) {
              if (Object.prototype.hasOwnProperty.call(source, key)) {
                target[key] = source[key];
              }
            }
          }
          return target;
        });
        return _extends.apply(this, arguments);
      }
      function _inheritsLoose(subClass, superClass) {
        subClass.prototype = Object.create(superClass.prototype);
        subClass.prototype.constructor = subClass;
        _setPrototypeOf(subClass, superClass);
      }
      function _setPrototypeOf(o, p) {
        _setPrototypeOf = exports('setPrototypeOf', Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function _setPrototypeOf(o, p) {
          o.__proto__ = p;
          return o;
        });
        return _setPrototypeOf(o, p);
      }
      function _objectWithoutPropertiesLoose(source, excluded) {
        if (source == null) return {};
        var target = {};
        var sourceKeys = Object.keys(source);
        var key, i;
        for (i = 0; i < sourceKeys.length; i++) {
          key = sourceKeys[i];
          if (excluded.indexOf(key) >= 0) continue;
          target[key] = source[key];
        }
        return target;
      }
      function _assertThisInitialized(self) {
        if (self === void 0) {
          throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
        }
        return self;
      }
      function _unsupportedIterableToArray(o, minLen) {
        if (!o) return;
        if (typeof o === "string") return _arrayLikeToArray(o, minLen);
        var n = Object.prototype.toString.call(o).slice(8, -1);
        if (n === "Object" && o.constructor) n = o.constructor.name;
        if (n === "Map" || n === "Set") return Array.from(o);
        if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return _arrayLikeToArray(o, minLen);
      }
      function _arrayLikeToArray(arr, len) {
        if (len == null || len > arr.length) len = arr.length;
        for (var i = 0, arr2 = new Array(len); i < len; i++) arr2[i] = arr[i];
        return arr2;
      }
      function _createForOfIteratorHelperLoose(o, allowArrayLike) {
        var it = typeof Symbol !== "undefined" && o[Symbol.iterator] || o["@@iterator"];
        if (it) return (it = it.call(o)).next.bind(it);
        if (Array.isArray(o) || (it = _unsupportedIterableToArray(o)) || allowArrayLike && o && typeof o.length === "number") {
          if (it) o = it;
          var i = 0;
          return function () {
            if (i >= o.length) return {
              done: true
            };
            return {
              done: false,
              value: o[i++]
            };
          };
        }
        throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
      }
      function _toPrimitive(input, hint) {
        if (typeof input !== "object" || input === null) return input;
        var prim = input[Symbol.toPrimitive];
        if (prim !== undefined) {
          var res = prim.call(input, hint || "default");
          if (typeof res !== "object") return res;
          throw new TypeError("@@toPrimitive must return a primitive value.");
        }
        return (hint === "string" ? String : Number)(input);
      }
      function _toPropertyKey(arg) {
        var key = _toPrimitive(arg, "string");
        return typeof key === "symbol" ? key : String(key);
      }
      function _initializerDefineProperty(target, property, descriptor, context) {
        if (!descriptor) return;
        Object.defineProperty(target, property, {
          enumerable: descriptor.enumerable,
          configurable: descriptor.configurable,
          writable: descriptor.writable,
          value: descriptor.initializer ? descriptor.initializer.call(context) : void 0
        });
      }
      function _applyDecoratedDescriptor(target, property, decorators, descriptor, context) {
        var desc = {};
        Object.keys(descriptor).forEach(function (key) {
          desc[key] = descriptor[key];
        });
        desc.enumerable = !!desc.enumerable;
        desc.configurable = !!desc.configurable;
        if ('value' in desc || desc.initializer) {
          desc.writable = true;
        }
        desc = decorators.slice().reverse().reduce(function (desc, decorator) {
          return decorator(target, property, desc) || desc;
        }, desc);
        if (context && desc.initializer !== void 0) {
          desc.value = desc.initializer ? desc.initializer.call(context) : void 0;
          desc.initializer = undefined;
        }
        if (desc.initializer === void 0) {
          Object.defineProperty(target, property, desc);
          desc = null;
        }
        return desc;
      }
    }
  };
});

System.register("chunks:///_virtual/RoomsView.ts", ['./rollupPluginModLoBabelHelpers.js', 'cc', './art.ts', './state.ts', './goals.ts', './config.ts', './layout.ts', './Portrait.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, _createClass, Tween, tween, Vec3, YOKAI_BY_ID, inn, PX, slab, C, place, coins, color, sprite, layer, WOOD, drawAt, rect, Progress, portrait;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
      _createClass = module.createClass;
    }, function (module) {
      Tween = module.Tween;
      tween = module.tween;
      Vec3 = module.Vec3;
    }, function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      inn = module.inn;
    }, null, function (module) {
      PX = module.PX;
    }, function (module) {
      slab = module.slab;
      C = module.C;
      place = module.place;
      coins = module.coins;
      color = module.color;
      sprite = module.sprite;
      layer = module.layer;
      WOOD = module.WOOD;
      drawAt = module.drawAt;
      rect = module.rect;
      Progress = module.Progress;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports('roomBox', roomBox);
      function roomBox(index, visible) {
        var row = Math.floor(index / 4);
        var columns = Math.min(4, visible - row * 4);
        return {
          x: Math.floor((216 - (columns * 51 - 1)) / 2) + index % 4 * 51,
          y: 198 + row * 34,
          w: 50,
          h: 32
        };
      }
      var RoomTile = /*#__PURE__*/function () {
        function RoomTile(parent, layout, assets, index, select) {
          this.root = void 0;
          this.contents = void 0;
          this.available = void 0;
          this.availableMark = void 0;
          this.availablePrice = void 0;
          this.built = void 0;
          this.roomContents = void 0;
          this.art = void 0;
          this.progress = void 0;
          this.level = void 0;
          this.occupant = void 0;
          this.lastId = void 0;
          this.affordable = true;
          this.builtLastFrame = false;
          this.layout = layout;
          this.assets = assets;
          this.index = index;
          this.root = layer(parent, '客房格 ' + (index + 1));
          this.contents = layer(this.root, '房格内容');
          this.contents.setPosition(-25 * PX, 16 * PX);
          var box = {
            x: 108,
            y: 192,
            w: 50,
            h: 32
          };
          this.available = layout.button(this.contents, '加盖客房', box, '', function () {
            return select(index);
          });
          this.availableMark = layout.localLabel(this.available.node, '+ 加盖', box.w / 2, 9, {
            size: 10,
            align: 'center'
          });
          this.availablePrice = layout.localLabel(this.available.node, '', box.w / 2, 22, {
            size: 10,
            align: 'center'
          });
          this.built = layout.button(this.contents, '客房 ' + (index + 1), box, '', function () {
            return select(index);
          }, WOOD);
          this.roomContents = layer(this.contents, '客房内景');
          var frame = drawAt(this.roomContents, '门廊', box.x + 27, box.y + 4);
          rect(frame, 3, 0, 16, 2, C.woodHi);
          rect(frame, 0, 2, 22, 20, C.woodHi);
          rect(frame, 2, 3, 18, 19, C.woodLo);
          rect(frame, 5, 5, 13, 17, '#56362f');
          this.art = layer(this.roomContents, '房内住客');
          // 房间等级独占右侧。避开客房上沿的叶钱牌和左边的点菜牌。
          var badge = slab(this.roomContents, '客房等级徽章', {
            x: box.x + 29,
            y: box.y + 9,
            w: 20,
            h: 9
          }, C.ink);
          this.level = layout.localLabel(badge.node, '', 10, 4.5, {
            size: 8,
            align: 'center',
            ink: C.gold
          });
          this.progress = new Progress(this.roomContents, {
            x: box.x + 3,
            y: box.y + 28,
            w: 24,
            h: 3
          });
        }
        var _proto = RoomTile.prototype;
        _proto.sync = function sync(shop, visible, coinsAvailable, add, animate, reset, moving) {
          var _room$guest;
          var room = shop.rooms[this.index];
          var next = this.index === shop.rooms.length ? add : undefined;
          this.root.active = Boolean(room || next);
          if (!this.root.active) {
            this.builtLastFrame = false;
            return;
          }
          var box = roomBox(this.index, visible);
          place(this.root, box.x + box.w / 2, box.y + box.h / 2);
          if (room && !this.builtLastFrame && animate) {
            Tween.stopAllByTarget(this.root);
            this.root.setScale(0.82, 0.82, 1);
            tween(this.root).to(0.16, {
              scale: new Vec3(1.04, 1.04, 1)
            }, {
              easing: 'quadOut'
            }).to(0.09, {
              scale: Vec3.ONE
            }).start();
          } else if (!room || reset) {
            Tween.stopAllByTarget(this.root);
            this.root.setScale(1, 1, 1);
          }
          this.builtLastFrame = Boolean(room);
          this.available.node.active = Boolean(next);
          this.built.node.active = Boolean(room);
          this.roomContents.active = Boolean(room);
          if (next) {
            // 七位数在房门格内需要让出描边宽度，商店仍显示千分位。
            var cost = next.price >= 1000000 ? String(next.price) : coins(next.price);
            var affordable = coinsAvailable >= next.price;
            if (this.availablePrice.string !== cost) this.availablePrice.string = cost;
            if (this.affordable !== affordable) {
              this.affordable = affordable;
              this.available.setEnabled(affordable);
              var ink = affordable ? C.gold : C.dim;
              this.availableMark.color = color(ink);
              this.availablePrice.color = color(ink);
            }
          }
          if (!room) return;
          var level = 'Lv.' + room.level;
          if (this.level.string !== level) this.level.string = level;
          var id = (_room$guest = room.guest) == null ? void 0 : _room$guest.yokaiId;
          if (id !== this.lastId) {
            if (this.occupant) {
              this.occupant.active = false;
              this.occupant.destroy();
            }
            this.lastId = id;
            this.occupant = undefined;
            if (id) {
              var face = this.assets.roomFaces.get(id);
              if (face) {
                this.occupant = sprite(this.art, YOKAI_BY_ID.get(id).name, face, 14 / face.rect.width);
                place(this.occupant, 147, 217);
              } else {
                this.occupant = portrait(this.art, this.layout, this.assets, id, {
                  fit: {
                    width: 14,
                    height: 14
                  }
                });
                place(this.occupant, 147, 224);
              }
            }
          }
          if (this.occupant && room.guest) this.occupant.active = !moving(this.index, room.guest);
          this.progress.sync(room.guest ? 1 - (room.guest.due - shop.businessSec) / YOKAI_BY_ID.get(room.guest.yokaiId).staySec : 0);
        };
        _createClass(RoomTile, [{
          key: "roomTarget",
          get: function get() {
            return this.built.node;
          }
        }, {
          key: "addTarget",
          get: function get() {
            return this.available.node;
          }
        }]);
        return RoomTile;
      }();
      var RoomsView = exports('RoomsView', /*#__PURE__*/function () {
        function RoomsView(parent, layout, assets, select) {
          this.tiles = void 0;
          this.builtCount = 0;
          slab(parent, '客房区底板', {
            x: 0,
            y: 196,
            w: 216,
            h: 104
          }, C.backdrop);
          this.tiles = Array.from({
            length: 12
          }, function (_, index) {
            return new RoomTile(parent, layout, assets, index, select);
          });
        }
        var _proto2 = RoomsView.prototype;
        _proto2.target = function target(index) {
          var _this$tiles$index;
          return (_this$tiles$index = this.tiles[index]) == null ? void 0 : _this$tiles$index.roomTarget;
        };
        _proto2.sync = function sync(state, add, visible, moving) {
          var shop = inn(state);
          var reset = shop.rooms.length < this.builtCount;
          var animate = this.builtCount > 0 && shop.rooms.length > this.builtCount;
          this.builtCount = shop.rooms.length;
          for (var _iterator = _createForOfIteratorHelperLoose(this.tiles), _step; !(_step = _iterator()).done;) {
            var tile = _step.value;
            tile.sync(shop, visible, state.coins, add, animate, reset, moving);
          }
        };
        _createClass(RoomsView, [{
          key: "addTarget",
          get: function get() {
            var _this$tiles$this$buil;
            return (_this$tiles$this$buil = this.tiles[this.builtCount]) == null ? void 0 : _this$tiles$this$buil.addTarget;
          }
        }]);
        return RoomsView;
      }());
    }
  };
});

System.register("chunks:///_virtual/save.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './board.ts', './clock.ts', './ads2.ts', './bags.ts', './bonds2.ts', './daily2.ts', './dishes.ts', './flavors.ts', './goals2.ts', './keepsakes.ts', './landmarks.ts', './rivals.ts', './staff2.ts', './weather2.ts', './yokai.ts', './economy.ts', './goals.ts', './popularity.ts', './service.ts', './state.ts'], function (exports) {
  var _extends, _createForOfIteratorHelperLoose, RULES, LEVELS, levelFor, OPENING, SERVICE, DISH_STARS, FEATURED, BELL, innTitle, markPassedRivals, settleBoard, realTimeAt, updateOrderDeadlines, ADS, PEDDLER, BAGS, BOND_LEVELS, DAILY, DAILY_TASKS, DISHES, YOKAI_TASTES, FLAVORS, TOPPINGS, FEATURES, GOALS, KEEPSAKE_SLOTS, LANDMARKS, RIVALS, STAFF, STAFF_IDS, STAFF_MAX_LEVEL, WEATHER, YOKAI, species, migrateGoals, popularityNeed, repairService, MAX_EXCELLENT_TOTAL, counterMatch, counterLine, migrateCounterGuest, innName, newState, normalizeInnName, VERSION;
  return {
    setters: [function (module) {
      _extends = module.extends;
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      RULES = module.RULES;
      LEVELS = module.LEVELS;
      levelFor = module.levelFor;
      OPENING = module.OPENING;
      SERVICE = module.SERVICE;
      DISH_STARS = module.DISH_STARS;
      FEATURED = module.FEATURED;
      BELL = module.BELL;
    }, function (module) {
      innTitle = module.innTitle;
      markPassedRivals = module.markPassedRivals;
      settleBoard = module.settleBoard;
    }, function (module) {
      realTimeAt = module.realTimeAt;
      updateOrderDeadlines = module.updateOrderDeadlines;
    }, function (module) {
      ADS = module.ADS;
      PEDDLER = module.PEDDLER;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      BOND_LEVELS = module.BOND_LEVELS;
    }, function (module) {
      DAILY = module.DAILY;
      DAILY_TASKS = module.DAILY_TASKS;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      YOKAI_TASTES = module.YOKAI_TASTES;
      FLAVORS = module.FLAVORS;
      TOPPINGS = module.TOPPINGS;
    }, function (module) {
      FEATURES = module.FEATURES;
      GOALS = module.GOALS;
    }, function (module) {
      KEEPSAKE_SLOTS = module.KEEPSAKE_SLOTS;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      RIVALS = module.RIVALS;
    }, function (module) {
      STAFF = module.STAFF;
      STAFF_IDS = module.STAFF_IDS;
      STAFF_MAX_LEVEL = module.STAFF_MAX_LEVEL;
    }, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      YOKAI = module.YOKAI;
    }, function (module) {
      species = module.species;
    }, function (module) {
      migrateGoals = module.migrateGoals;
    }, function (module) {
      popularityNeed = module.popularityNeed;
    }, function (module) {
      repairService = module.repairService;
      MAX_EXCELLENT_TOTAL = module.MAX_EXCELLENT_TOTAL;
      counterMatch = module.counterMatch;
      counterLine = module.counterLine;
      migrateCounterGuest = module.migrateCounterGuest;
    }, function (module) {
      innName = module.innName;
      newState = module.newState;
      normalizeInnName = module.normalizeInnName;
      VERSION = module.VERSION;
    }],
    execute: function () {
      exports({
        deserialize: deserialize,
        saveSummary: saveSummary,
        serialize: serialize
      });
      var object = function object(v) {
        return v !== null && typeof v === 'object' && !Array.isArray(v);
      };
      var nonnegative = function nonnegative(v) {
        return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
      };
      var integer = function integer(v, min, max) {
        if (min === void 0) {
          min = 0;
        }
        if (max === void 0) {
          max = Number.MAX_SAFE_INTEGER;
        }
        return nonnegative(v) && Number.isInteger(v) && v >= min && v <= max;
      };
      var dayIndex = function dayIndex(v) {
        return typeof v === 'number' && Number.isSafeInteger(v);
      };
      var yokaiId = function yokaiId(v) {
        return YOKAI.some(function (guest) {
          return guest.id === v;
        });
      };
      var dishId = function dishId(v) {
        return DISHES.some(function (dish) {
          return dish.id === v;
        });
      };
      var unique = function unique(list) {
        return list.every(function (item, i) {
          return list.indexOf(item) === i;
        });
      };
      function validInn(value, state, active, legacy) {
        if (legacy === void 0) {
          legacy = false;
        }
        if (!object(value) || value.id !== 'main' && value.id !== 'onsen' || !integer(value.landmarks, 0, LANDMARKS.length) || !integer(value.signLevel, 1, RULES.signMax) || !nonnegative(value.businessSec) || !nonnegative(value.nextArrival) || value.nextArrival <= value.businessSec) return false;
        var rooms = value.rooms,
          lobby = value.lobby,
          leaves = value.leaves,
          orders = value.orders,
          businessSec = value.businessSec,
          clock = value.clock;
        var dishes = state.dishes,
          innLevel = state.innLevel,
          nowSec = state.nowSec,
          nextLeafId = state.nextLeafId,
          nextOrderId = state.nextOrderId;
        if (clock !== undefined && (!object(clock) || !nonnegative(clock.at) || clock.at > nowSec || !nonnegative(clock.businessSec) || clock.speed !== 1 && clock.speed !== RULES.boostSpeed || active && clock.businessSec + (nowSec - clock.at) * clock.speed !== businessSec)) return false;
        if (!Array.isArray(rooms) || rooms.length < RULES.startingRooms || rooms.length > LEVELS[innLevel - 1].rooms || value.landmarks > 0 && rooms.length !== LEVELS[LEVELS.length - 1].rooms || !rooms.every(function (room) {
          return object(room) && integer(room.level, 1, RULES.roomMaxLevel) && (room.guest === null || object(room.guest) && yokaiId(room.guest.yokaiId) && nonnegative(room.guest.due) && room.guest.due > businessSec);
        })) return false;
        if (!Array.isArray(lobby) || lobby.length > RULES.lobbySize || !lobby.every(yokaiId) || lobby.length > 0 && rooms.some(function (room) {
          return room.guest === null;
        })) return false;

        // 票据按票号有序，自动处理时间须落在开票时的有效窗口内。
        var maxRoomIndex = rooms.length - 1;
        function ticketIsValid(ticket, lastId, lastExpiry, nextId, window) {
          return integer(ticket.id, lastId + 1, nextId - 1) && integer(ticket.roomIndex, 0, maxRoomIndex) && nonnegative(ticket.expiresAt) && ticket.expiresAt >= lastExpiry && ticket.expiresAt <= nowSec + window && (ticket.autoAt === undefined || nonnegative(ticket.autoAt) && (!active || ticket.autoAt > nowSec) && ticket.autoAt >= ticket.expiresAt - window && ticket.autoAt <= ticket.expiresAt);
        }
        var lastId = 0,
          lastExpiry = active ? nowSec : 0;
        if (!Array.isArray(leaves)) return false;
        for (var _iterator = _createForOfIteratorHelperLoose(leaves), _step; !(_step = _iterator()).done;) {
          var leaf = _step.value;
          if (!object(leaf) || !ticketIsValid(leaf, lastId, lastExpiry, nextLeafId, RULES.leafWindow) || !integer(leaf.amount, 1)) return false;
          lastId = leaf.id;
          lastExpiry = leaf.expiresAt;
        }
        lastId = 0;
        var earliestExpiry = active ? nowSec : 0;
        var maxWindow = RULES.orderWindow + (DISH_STARS.max - 1) * DISH_STARS.windowPerStar;
        var orderedRooms = [];
        if (!Array.isArray(orders) || orders.length > rooms.length) return false;
        for (var _iterator2 = _createForOfIteratorHelperLoose(orders), _step2; !(_step2 = _iterator2()).done;) {
          var _order$windowSec, _rooms$order$roomInde;
          var order = _step2.value;
          if (!object(order)) return false;
          // v3 的窗口只用于校验原档，迁移后使用住客退房时点。
          var window = (_order$windowSec = order.windowSec) != null ? _order$windowSec : RULES.orderWindow;
          if (!integer(window, RULES.orderWindow, maxWindow) || order.windowSec !== undefined && order.windowSec !== window || (window - RULES.orderWindow) % DISH_STARS.windowPerStar !== 0 || !integer(order.id, lastId + 1, nextOrderId - 1) || !integer(order.roomIndex, 0, maxRoomIndex) || !nonnegative(order.expiresAt) || legacy && !ticketIsValid(order, lastId, earliestExpiry, nextOrderId, window) || order.autoAt !== undefined && (!nonnegative(order.autoAt) || active && order.autoAt <= nowSec || !legacy && order.autoAt > nowSec + STAFF.waiter.delay[0]) || orderedRooms.includes(order.roomIndex) || !yokaiId(order.yokaiId) || ((_rooms$order$roomInde = rooms[order.roomIndex].guest) == null ? void 0 : _rooms$order$roomInde.yokaiId) !== order.yokaiId || !dishId(order.dishId) || dishes[order.dishId] === undefined || order.favorite !== (order.dishId === species(order.yokaiId).favorite)) return false;
          if (!legacy && active) {
            var expiry = realTimeAt(rooms[order.roomIndex].guest.due, {
              businessSec: businessSec
            }, nowSec, state.boostUntil);
            if (Math.abs(order.expiresAt - expiry) > 4 * Number.EPSILON * Math.max(1, expiry)) return false;
          }
          orderedRooms.push(order.roomIndex);
          lastId = order.id;
        }
        return true;
      }
      function validCatalog(v, innLevel) {
        var dishes = v.dishes,
          featured = v.featured,
          discovered = v.discovered,
          staff = v.staff,
          bonds = v.bonds,
          keepsakes = v.keepsakes,
          shelf = v.shelf;
        if (!object(dishes) || !integer(dishes.onigiri, 1, DISH_STARS.max) || !Object.entries(dishes).every(function (_ref) {
          var id = _ref[0],
            stars = _ref[1];
          return integer(stars, 1, DISH_STARS.max) && DISHES.some(function (dish) {
            return dish.id === id && dish.level <= innLevel;
          });
        })) return false;
        if (!Array.isArray(featured) || featured.length > FEATURED.limit || !unique(featured) || !featured.every(function (id) {
          return dishId(id) && dishes[id] !== undefined;
        })) return false;
        if (!Array.isArray(discovered) || !unique(discovered) || !discovered.every(yokaiId)) return false;
        if (!object(staff) || !Object.entries(staff).every(function (_ref2) {
          var id = _ref2[0],
            level = _ref2[1];
          return STAFF_IDS.some(function (staffId) {
            return staffId === id;
          }) && integer(level, 1, STAFF_MAX_LEVEL);
        })) return false;
        if (!object(bonds) || !Object.entries(bonds).every(function (_ref3) {
          var id = _ref3[0],
            bond = _ref3[1];
          return yokaiId(id) && object(bond) && integer(bond.visits) && integer(bond.favServed) && integer(bond.level, 1, BOND_LEVELS.length);
        })) return false;
        return Array.isArray(keepsakes) && unique(keepsakes) && keepsakes.every(yokaiId) && Array.isArray(shelf) && shelf.length === KEEPSAKE_SLOTS && unique(shelf.filter(function (id) {
          return id !== null;
        })) && shelf.every(function (id) {
          return id === null || yokaiId(id) && keepsakes.includes(id);
        });
      }
      function validExtras(v) {
        var bags = v.bags,
          bagProgressSec = v.bagProgressSec,
          daily = v.daily,
          weatherOverride = v.weatherOverride,
          ads = v.ads;
        if (!integer(bags, 0, BAGS.max) || !nonnegative(bagProgressSec) || !object(daily) || !dayIndex(daily.day) || typeof daily.claimed !== 'boolean' || !integer(daily.stamps) || !Array.isArray(daily.tasks) || daily.tasks.length !== 0 && daily.tasks.length !== DAILY.taskCount || !daily.tasks.every(function (task) {
          return object(task) && typeof task.type === 'string' && Object.prototype.hasOwnProperty.call(DAILY_TASKS, task.type) && integer(task.target, 1) && integer(task.progress, 0, task.target);
        }) || !unique(daily.tasks.map(function (task) {
          return task.type;
        })) || daily.claimed && (daily.tasks.length === 0 || daily.tasks.some(function (task) {
          return task.progress !== task.target;
        }))) return false;
        if (weatherOverride !== null && (!object(weatherOverride) || typeof weatherOverride.kind !== 'string' || !Object.prototype.hasOwnProperty.call(WEATHER, weatherOverride.kind) || !nonnegative(weatherOverride.until))) return false;
        return object(ads) && Object.entries(ads).every(function (_ref4) {
          var placement = _ref4[0],
            entry = _ref4[1];
          return Object.prototype.hasOwnProperty.call(ADS, placement) && object(entry) && dayIndex(entry.day) && integer(entry.count, 0, ADS[placement].dailyLimit) && nonnegative(entry.lastAt);
        });
      }
      function validAdRewards(v, nowSec, innLevel) {
        var peddler = v.peddler,
          invitation = v.invitation,
          dishes = v.dishes;
        if (!object(peddler) || peddler.nextAt !== null && peddler.until !== null) return false;
        var deadline = function deadline(at, duration) {
          return at === null || nonnegative(at) && at > nowSec && at <= nowSec + duration;
        };
        if (!deadline(peddler.nextAt, PEDDLER.maxWaitSec) || !deadline(peddler.until, PEDDLER.staySec)) return false;
        if (invitation === null) return true;
        if (!yokaiId(invitation) || !object(dishes)) return false;
        var guest = species(invitation);
        return guest.rarity !== 'common' && guest.minLevel <= innLevel && (!guest.needsFavorite || dishes[guest.favorite] !== undefined);
      }
      function validBell(value, nowSec) {
        if (!object(value)) return false;
        var heat = value.heat,
          ringTimes = value.ringTimes,
          feverUntil = value.feverUntil,
          cooldownUntil = value.cooldownUntil;
        if (!integer(heat, 0, BELL.maxHeat) || heat % BELL.heatPerRing !== 0 || !Array.isArray(ringTimes) || ringTimes.length > BELL.maxRings || !ringTimes.every(function (at, index) {
          return nonnegative(at) && at <= nowSec && (index === 0 || at >= ringTimes[index - 1]);
        }) || cooldownUntil !== null && !nonnegative(cooldownUntil)) return false;
        if (feverUntil === null) return heat < BELL.maxHeat && (cooldownUntil === null || cooldownUntil <= nowSec || heat === 0 && cooldownUntil <= nowSec + BELL.cooldownSec);
        return nonnegative(feverUntil) && feverUntil > nowSec && feverUntil <= nowSec + BELL.feverSec && cooldownUntil === feverUntil + BELL.cooldownSec && heat === BELL.maxHeat;
      }
      function validAroma(value, nowSec) {
        return object(value) && nonnegative(value.until) && value.until <= nowSec + SERVICE.aromaSec && nonnegative(value.multiplier) && value.multiplier >= SERVICE.aromaBase && value.multiplier <= Math.max(SERVICE.maxAromaMul, 1.8);
      }
      function validService(value, nowSec, innLevel, discovered) {
        if (!object(value)) return false;
        var tickets = value.tickets,
          popularity = value.popularity,
          beginnerBagClaimed = value.beginnerBagClaimed,
          active = value.active,
          lastReport = value.lastReport,
          aroma = value.aroma;
        if (!integer(tickets, 0, SERVICE.maxTickets) || !integer(popularity, 0, popularityNeed(innLevel) - 1) || tickets === SERVICE.maxTickets && popularity !== 0 || typeof beginnerBagClaimed !== 'boolean' || beginnerBagClaimed !== (lastReport !== null) || aroma === null !== (lastReport === null) || aroma !== null && !validAroma(aroma, nowSec)) return false;
        function guestIsValid(value, legacy) {
          if (legacy === void 0) {
            legacy = false;
          }
          if (!object(value) || !yokaiId(value.yokaiId) || !discovered.includes(value.yokaiId) || typeof value.rare !== 'boolean') return false;
          var _YOKAI_TASTES$value$y = YOKAI_TASTES[value.yokaiId],
            likes = _YOKAI_TASTES$value$y.likes,
            dislikes = _YOKAI_TASTES$value$y.dislikes;
          return Array.isArray(value.wishes) && value.wishes.length === 2 && unique(value.wishes) && value.wishes.every(function (wish) {
            return legacy ? Object.prototype.hasOwnProperty.call(FLAVORS, wish) : likes.includes(wish);
          }) && dislikes.some(function (dislike) {
            return dislike === value.unwanted;
          }) && (value.fallback === undefined || value.fallback === 'satisfied' || value.fallback === 'ordinary');
        }
        function servingIsValid(value) {
          if (!object(value) || value.legacy !== undefined && value.legacy !== true || !guestIsValid(value.guest, value.legacy === true) || !integer(value.seat, 0, SERVICE.seats - 1) || !dishId(value.dishId) || !integer(value.combo, 0, SERVICE.guests) || !integer(value.mealCoins, SERVICE.minimumMeal) || !integer(value.comboBonus, 0, value.mealCoins) || !object(value.bondGain)) return false;
          var topping = TOPPINGS.find(function (item) {
            return item.id === value.toppingId;
          });
          if (!topping || typeof value.incident !== 'boolean') return false;
          var expected = counterMatch(value.guest, value.dishId, topping.id);
          var legacyRating = ['ordinary', 'satisfied', 'excellent'][expected.matches];
          if (value.matches !== expected.matches || value.rating !== (value.legacy ? legacyRating : expected.rating) || !value.legacy && value.incident !== expected.incident || value.line !== counterLine(value.guest.yokaiId, value.rating, value.incident)) return false;
          var _value$bondGain = value.bondGain,
            visits = _value$bondGain.visits,
            favServed = _value$bondGain.favServed,
            levelUps = _value$bondGain.levelUps;
          return integer(visits, 0, SERVICE.bondVisits + SERVICE.gratitudeVisits) && integer(favServed, 0, 1) && Array.isArray(levelUps) && unique(levelUps) && levelUps.every(function (level) {
            return integer(level, 2, BOND_LEVELS.length);
          });
        }
        function gratitudeIsValid(value, servings) {
          var rare = servings.find(function (entry) {
            return entry.guest.rare && entry.rating === 'excellent';
          });
          if (!rare) return value === null;
          if (!object(value) || !yokaiId(value.yokaiId) || value.yokaiId !== rare.guest.yokaiId || value.kind !== YOKAI_TASTES[value.yokaiId].gratitude) return false;
          switch (value.kind) {
            case 'coins':
              return integer(value.amount);
            case 'bag':
              return integer(value.bags, 0, 1);
            case 'bond':
              return value.visits === SERVICE.gratitudeVisits;
            case 'double':
              return value.multiplier === SERVICE.gratitudeDouble;
            default:
              return false;
          }
        }
        if (active !== null) {
          var _active$served$combo, _active$served;
          if (!object(active) || !nonnegative(active.startedAt) || active.startedAt > nowSec || !Array.isArray(active.seats) || active.seats.length !== SERVICE.seats || !active.seats.every(function (guest) {
            return guest === null || guestIsValid(guest);
          }) || !Array.isArray(active.queue) || !active.queue.every(function (guest) {
            return guestIsValid(guest);
          }) || !Array.isArray(active.served) || active.served.length > SERVICE.guests || !active.served.every(servingIsValid) || !gratitudeIsValid(active.gratitude, active.served) || active.combo !== ((_active$served$combo = (_active$served = active.served[active.served.length - 1]) == null ? void 0 : _active$served.combo) != null ? _active$served$combo : 0)) return false;
          var guests = [].concat(active.seats.filter(function (guest) {
            return guest !== null;
          }), active.queue, active.served.map(function (entry) {
            return entry.guest;
          }));
          // 座位空缺仍有候席或有人被错误移除，是可由 repairService 安全修复的服务块。
          var rareCount = guests.filter(function (guest) {
            return guest.rare;
          }).length;
          if (guests.length > SERVICE.guests || rareCount > 1 || guests.length === SERVICE.guests && rareCount !== 1) return false;
          var combo = 0;
          for (var _iterator3 = _createForOfIteratorHelperLoose(active.served), _step3; !(_step3 = _iterator3()).done;) {
            var serving = _step3.value;
            combo = serving.rating === 'excellent' ? combo + 1 : 0;
            if (serving.combo !== combo) return false;
          }
        }
        if (lastReport === null) return true;
        var recovered = lastReport && object(lastReport) && lastReport.recovered === true;
        if (!object(lastReport) || !nonnegative(lastReport.startedAt) || !nonnegative(lastReport.closedAt) || lastReport.startedAt > lastReport.closedAt || lastReport.closedAt > nowSec || !Array.isArray(lastReport.servings) || (recovered ? lastReport.servings.length > SERVICE.guests : lastReport.servings.length !== SERVICE.guests) || !lastReport.servings.every(servingIsValid) || (recovered ? lastReport.servings.filter(function (entry) {
          return entry.guest.rare;
        }).length > 1 : lastReport.servings.filter(function (entry) {
          return entry.guest.rare;
        }).length !== 1) || lastReport.recovered !== undefined && lastReport.recovered !== true || !gratitudeIsValid(lastReport.gratitude, lastReport.servings) || !integer(lastReport.excellentCount, 0, SERVICE.guests) || !integer(lastReport.bestCombo, 0, SERVICE.guests) || !integer(lastReport.mealCoins) || !integer(lastReport.comboBonus, 0, lastReport.mealCoins) || !integer(lastReport.totalMealCoins) || !integer(lastReport.bagsEarned, 0, 2) || !integer(lastReport.beginnerBag, 0, 1) || !validAroma(lastReport.aroma, nowSec)) return false;
        return true;
      }
      function validProgress(v) {
        var goals = v.goals,
          features = v.features,
          notes = v.notes,
          discovered = v.discovered;
        if (!object(goals) || !Array.isArray(goals.completed) || typeof goals.bellPending !== 'boolean' || !Array.isArray(features) || !unique(features) || !features.every(function (feature) {
          return FEATURES.includes(feature);
        }) || !Array.isArray(notes) || !unique(notes) || !Array.isArray(discovered) || !notes.every(function (id) {
          return yokaiId(id) && discovered.includes(id);
        })) return false;
        var completed = goals.completed;
        if (!unique(completed) || !completed.every(function (id) {
          return GOALS.some(function (goal) {
            return goal.id === id;
          });
        })) return false;
        var goal = GOALS.find(function (goal) {
          return !completed.includes(goal.id);
        });
        if (goals.bellPending && ((goal == null ? void 0 : goal.id) !== 'ring_guest' || goals.count !== 0)) return false;
        var eventGoals = ['ring_guest', 'serve_order', 'collect_fee', 'close_service', 'open_bag', 'excellent_5'];
        var max = goal && eventGoals.includes(goal.id) ? goal.target : 0;
        return integer(goals.count, 0, max) && GOALS.every(function (goal) {
          return !completed.includes(goal.id) || !('unlocks' in goal) || goal.unlocks.every(function (feature) {
            return features.includes(feature);
          });
        });
      }
      function validBoardProgress(v) {
        var stats = v.stats,
          rivalPassed = v.rivalPassed;
        if (!object(stats) || !integer(stats.excellentTotal, 0, MAX_EXCELLENT_TOTAL) || !integer(stats.bestCombo, 0, SERVICE.guests) || !object(rivalPassed)) return false;
        var kinds = ['dex', 'income', 'chef'];
        return kinds.every(function (kind) {
          return Array.isArray(rivalPassed[kind]) && unique(rivalPassed[kind]) && rivalPassed[kind].every(function (id) {
            return RIVALS.some(function (rival) {
              return rival.id === id;
            });
          });
        }) && Object.keys(rivalPassed).every(function (kind) {
          return kinds.includes(kind);
        });
      }
      function validState(v) {
        if (v.version !== VERSION || !integer(v.rng, 0, 0xffffffff) || !nonnegative(v.nowSec) || !nonnegative(v.boostUntil) || !integer(v.coins) || !integer(v.totalIncome) || v.coins > v.totalIncome + RULES.startingCoins || !integer(v.innLevel, 1, LEVELS.length) || v.innLevel !== levelFor(v.totalIncome) || !integer(v.nextLeafId, 1) || !integer(v.nextOrderId, 1) || !Array.isArray(v.inns) || !integer(v.activeInn, 0, v.inns.length - 1) || !validCatalog(v, v.innLevel) || !validExtras(v) || !validAdRewards(v, v.nowSec, v.innLevel) || !validBell(v.bell, v.nowSec) || !Array.isArray(v.discovered) || !validService(v.service, v.nowSec, v.innLevel, v.discovered) || !validProgress(v) || !validBoardProgress(v) || !object(v.firstVisitBonuses) || !Object.entries(v.firstVisitBonuses).every(function (_ref5) {
          var id = _ref5[0],
            amount = _ref5[1];
          return yokaiId(id) && amount === OPENING.firstVisitCoins[species(id).rarity];
        })) return false;
        return v.inns.every(function (store, index) {
          return validInn(store, v, index === v.activeInn);
        }) && v.inns[0].id === 'main' && unique(v.inns.map(function (store) {
          return store.id;
        }));
      }
      function fromV2(old) {
        var rooms = old.rooms,
          lobby = old.lobby,
          signLevel = old.signLevel,
          businessSec = old.businessSec,
          clock = old.clock,
          nextArrival = old.nextArrival,
          leaves = old.leaves,
          orders = old.orders,
          dishes = old.dishes,
          discovered = old.discovered;
        if (!Array.isArray(dishes) || !unique(dishes) || !dishes.every(dishId) || !Array.isArray(discovered) || !discovered.every(yokaiId)) throw new Error('旧档的菜单或图鉴无效');
        return _extends({}, newState(), {
          version: 3,
          rng: old.rng,
          nowSec: old.nowSec,
          boostUntil: old.boostUntil,
          coins: old.coins,
          totalIncome: old.totalIncome,
          innLevel: old.innLevel,
          nextLeafId: old.nextLeafId,
          nextOrderId: old.nextOrderId,
          inns: [_extends({
            id: 'main',
            rooms: rooms,
            lobby: lobby,
            signLevel: signLevel,
            businessSec: businessSec
          }, clock !== undefined && {
            clock: clock
          }, {
            nextArrival: nextArrival,
            leaves: leaves,
            orders: orders,
            landmarks: 0
          })],
          dishes: Object.fromEntries(dishes.map(function (id) {
            return [id, 1];
          })),
          discovered: discovered,
          bonds: Object.fromEntries(discovered.map(function (id) {
            return [id, {
              visits: 0,
              favServed: 0,
              level: 1
            }];
          }))
        });
      }
      function fromV3(old) {
        if (!nonnegative(old.nowSec) || !nonnegative(old.boostUntil) || !integer(old.innLevel, 1, LEVELS.length) || !Array.isArray(old.inns) || !integer(old.activeInn, 0, old.inns.length - 1) || !validCatalog(old, old.innLevel)) throw new Error('旧档的客栈或营业钟无效');
        var nowSec = old.nowSec,
          boostUntil = old.boostUntil,
          activeInn = old.activeInn;
        for (var _iterator4 = _createForOfIteratorHelperLoose(old.inns.entries()), _step4; !(_step4 = _iterator4()).done;) {
          var _step4$value = _step4.value,
            index = _step4$value[0],
            store = _step4$value[1];
          if (!validInn(store, old, index === activeInn, true)) throw new Error('旧档的房间或订单无效');
          updateOrderDeadlines(store, nowSec, boostUntil);
        }
        return _extends({}, old, {
          version: 4,
          service: {
            tickets: 1,
            nextTicketAt: nowSec + 480,
            firstTicketClaimed: true,
            beginnerBagClaimed: false,
            active: null,
            lastReport: null,
            aroma: null
          },
          firstVisitBonuses: {},
          bell: {
            heat: 0,
            ringTimes: [],
            feverUntil: null,
            cooldownUntil: null
          }
        });
      }
      function fromV4(old) {
        var service = old.service;
        if (!object(service) || !integer(service.tickets, 0, 2) || typeof service.firstTicketClaimed !== 'boolean' || !nonnegative(old.nowSec)) throw new Error('旧档的开席券无效');
        var refilling = service.firstTicketClaimed && service.tickets < 2;
        if (!service.firstTicketClaimed && (service.tickets !== 0 || service.active !== null || service.lastReport !== null) || (refilling ? !nonnegative(service.nextTicketAt) || service.nextTicketAt <= old.nowSec || service.nextTicketAt > old.nowSec + 480 : service.nextTicketAt !== null)) throw new Error('旧档的开席时钟无效');
        var tickets = service.tickets,
          beginnerBagClaimed = service.beginnerBagClaimed,
          active = service.active,
          lastReport = service.lastReport,
          aroma = service.aroma;
        var record = _extends({}, old, {
          version: 5,
          features: FEATURES.filter(function (feature) {
            return feature !== 'board';
          }),
          notes: [],
          service: {
            tickets: tickets,
            popularity: 0,
            beginnerBagClaimed: beginnerBagClaimed,
            active: active,
            lastReport: lastReport,
            aroma: aroma
          }
        });
        var state = record;
        var activeMigrated = active === null;
        function oldGuest(value) {
          if (!object(value) || !yokaiId(value.yokaiId) || typeof value.rare !== 'boolean' || !state.discovered.includes(value.yokaiId) || !Array.isArray(value.wishes) || value.wishes.length !== 2 || !unique(value.wishes) || !value.wishes.every(function (wish) {
            return Object.prototype.hasOwnProperty.call(FLAVORS, wish);
          })) throw new Error('旧档的吧台客人口味无效');
          return {
            yokaiId: value.yokaiId,
            rare: value.rare,
            wishes: value.wishes
          };
        }
        function oldServing(value) {
          if (!object(value) || value.rating !== 'excellent' && value.rating !== 'satisfied' && value.rating !== 'ordinary' || typeof value.incident !== 'boolean') throw new Error('旧档的上菜记录无效');
          var guest = oldGuest(value.guest);
          return _extends({}, value, {
            guest: _extends({}, guest, {
              unwanted: YOKAI_TASTES[guest.yokaiId].dislikes[0]
            }),
            line: counterLine(guest.yokaiId, value.rating, value.incident),
            legacy: true
          });
        }
        if (object(active) && Array.isArray(active.seats) && Array.isArray(active.queue) && Array.isArray(active.served)) {
          try {
            var updateGuest = function updateGuest(guest) {
              return migrateCounterGuest(state, oldGuest(guest));
            };
            record.service.active = _extends({}, active, {
              seats: active.seats.map(function (guest) {
                return guest === null ? null : updateGuest(guest);
              }),
              queue: active.queue.map(updateGuest),
              served: active.served.map(oldServing)
            });
            activeMigrated = true;
          } catch (_unused) {
            // 只把无法迁移的开席块交给 v6 的局部废弃与返券，不连坐整份存档。
            record.service.active = {};
          }
        }
        if (object(lastReport) && Array.isArray(lastReport.servings)) record.service.lastReport = _extends({}, lastReport, {
          servings: lastReport.servings.map(oldServing)
        });
        var goalState = activeMigrated ? state : _extends({}, state, {
          service: _extends({}, state.service, {
            active: null
          })
        });
        return _extends({}, record, {
          goals: migrateGoals(goalState)
        });
      }
      function fromV5(old) {
        var service = object(old.service) ? old.service : {};
        var completed = object(old.goals) && Array.isArray(old.goals.completed) ? old.goals.completed : [];
        var current = GOALS.find(function (goal) {
          return !completed.includes(goal.id);
        });
        var excellentGoal = completed.includes('excellent_5') ? 5 : (current == null ? void 0 : current.id) === 'excellent_5' && object(old.goals) && integer(old.goals.count, 0, 5) ? old.goals.count : 0;
        var discovered = Array.isArray(old.discovered) ? old.discovered : [];
        var features = Array.isArray(old.features) ? old.features.filter(function (feature) {
          return feature !== 'board';
        }) : [];
        if (discovered.length >= 3) features.push('board');
        return _extends({}, old, {
          version: 6,
          features: features,
          // 验证成功后再从最后成绩单和活跃席位补可证实的下限，避免坏块虚增绝赞数。
          stats: {
            excellentTotal: excellentGoal,
            bestCombo: 0
          },
          rivalPassed: {
            dex: [],
            income: [],
            chef: []
          }
        });
      }

      // 旧档中的在店客人保留原住宿进度，v1 的新订单从下一次入住开始产生。
      var migrations = {
        1: function _(old) {
          return _extends({}, old, {
            version: 2,
            orders: [],
            nextOrderId: 1
          });
        },
        2: fromV2,
        3: fromV3,
        4: fromV4,
        5: fromV5,
        6: function _(old) {
          return _extends({}, old, {
            version: 7
          });
        }
      };
      function migrate(record) {
        while (integer(record.version, 0, VERSION - 1)) {
          var version = record.version;
          var step = migrations[version];
          if (!step) return undefined;
          record = step(record);
          if (record.version !== version + 1) return undefined;
        }
        return record.version === VERSION ? record : undefined;
      }
      function serialize(state) {
        return JSON.stringify(state);
      }
      /**
       * 当且仅当整档除 active service 外均可验证时，撤销这席。未结算坏块返还一张开席券，
       * 已有打烊记录覆盖它时直接丢弃。部分已端菜的未结算餐费不会入账，避免重复发奖。
       */
      function discardBrokenActive(record) {
        if (!object(record.service) || record.service.active === null) return undefined;
        var active = object(record.service.active) ? record.service.active : {};
        var report = object(record.service.lastReport) ? record.service.lastReport : {};
        var alreadySettled = nonnegative(active.startedAt) && nonnegative(report.closedAt) && active.startedAt < report.closedAt;
        var tickets = !alreadySettled && integer(record.service.tickets, 0, SERVICE.maxTickets) ? Math.min(SERVICE.maxTickets, record.service.tickets + 1) : record.service.tickets;
        var service = _extends({}, record.service, {
          active: null,
          tickets: tickets
        }, !alreadySettled && tickets === SERVICE.maxTickets && {
          popularity: 0
        });
        var candidate = _extends({}, record, {
          service: service
        });
        return validState(candidate) ? {
          state: candidate,
          repair: {
            changed: true,
            closed: false,
            discarded: true
          }
        } : undefined;
      }
      function migratedExcellentCounts(state) {
        var count = function count(servings) {
          return servings.filter(function (serving) {
            return serving.rating === 'excellent';
          }).length;
        };
        return {
          report: state.service.lastReport ? count(state.service.lastReport.servings) : 0,
          active: state.service.active ? count(state.service.active.served) : 0
        };
      }
      function inferMigratedExcellentTotal(state, counts, discarded) {
        state.stats.excellentTotal = Math.max(state.stats.excellentTotal, counts.report + (discarded ? 0 : counts.active));
      }

      // 读到保存时点为止。开席结算和事件只在真正载入游戏时处理。
      function readSave(raw, missingNowSec) {
        try {
          var data = JSON.parse(raw);
          if (!object(data) || !integer(data.version)) return 'invalidSave';
          var sourceVersion = data.version;
          if (data.nowSec === undefined) data.nowSec = missingNowSec;
          var record = migrate(data);
          if (!record) return 'unsupportedVersion';
          // core-04 已经使用 v3，补齐它尚未写入的字段。明确写入的坏值仍交给校验。
          if (!Object.prototype.hasOwnProperty.call(record, 'peddler')) record.peddler = {
            nextAt: null,
            until: null
          };
          if (!Object.prototype.hasOwnProperty.call(record, 'invitation')) record.invitation = null;
          var name = typeof record.innName === 'string' && normalizeInnName(record.innName);
          if (name && name.ok) record.innName = name.name;else delete record.innName;
          if (validState(record)) return {
            state: record,
            sourceVersion: sourceVersion
          };
          var recovered = discardBrokenActive(record);
          return recovered ? _extends({}, recovered, {
            sourceVersion: sourceVersion
          }) : 'invalidSave';
        } catch (_unused2) {
          return 'invalidSave';
        }
      }
      function saveSummary(raw) {
        // 摘要允许缺失的最后在线时间显示为 0，正式读档仍须校验原始营业钟。
        var saved = readSave(raw, 0);
        if (typeof saved === 'string') return null;
        var state = saved.state;
        return {
          name: innName(state),
          title: innTitle(state),
          level: state.innLevel,
          discovered: state.discovered.length,
          totalIncome: state.totalIncome,
          lastSeen: state.nowSec
        };
      }
      function deserialize(raw, seed, nowSec) {
        if (seed === void 0) {
          seed = RULES.seed;
        }
        if (nowSec === void 0) {
          nowSec = 0;
        }
        var saved = readSave(raw);
        if (typeof saved === 'string') return {
          state: newState(seed, nowSec),
          error: saved
        };
        try {
          var state = saved.state,
            sourceVersion = saved.sourceVersion;
          var events = [];
          var excellent = sourceVersion < 6 ? migratedExcellentCounts(state) : undefined;
          var repair = repairService(state, events);
          if (excellent) inferMigratedExcellentTotal(state, excellent, repair.discarded);
          // 只有 v1–v5 缺历史榜单，v6 起沿用已存的超越记录。
          if (sourceVersion < 6) markPassedRivals(state);else if (events.length) settleBoard(state, events);
          var repaired = repair.changed ? repair : saved.repair;
          return _extends({
            state: state,
            error: null
          }, events.length && {
            events: events
          }, repaired && {
            repair: repaired
          });
        } catch (_unused3) {
          return {
            state: newState(seed, nowSec),
            error: 'invalidSave'
          };
        }
      }
    }
  };
});

System.register("chunks:///_virtual/service.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './bonds.ts', './counter-text.ts', './bags.ts', './dishes.ts', './flavors.ts', './economy.ts', './goals.ts', './popularity.ts', './modifiers.ts', './rng.ts'], function (exports) {
  var _extends, SERVICE, recordBondProgress, COUNTER_TEXT, BAGS, DISHES, TOPPINGS, DISH_FLAVORS, YOKAI_TASTES, species, steadyRate, credit, unlocked, recordGoalEvent, popularityNeed, modifiers, random;
  return {
    setters: [function (module) {
      _extends = module.extends;
    }, function (module) {
      SERVICE = module.SERVICE;
    }, function (module) {
      recordBondProgress = module.recordBondProgress;
    }, function (module) {
      COUNTER_TEXT = module.COUNTER_TEXT;
    }, function (module) {
      BAGS = module.BAGS;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      TOPPINGS = module.TOPPINGS;
      DISH_FLAVORS = module.DISH_FLAVORS;
      YOKAI_TASTES = module.YOKAI_TASTES;
    }, function (module) {
      species = module.species;
      steadyRate = module.steadyRate;
      credit = module.credit;
    }, function (module) {
      unlocked = module.unlocked;
      recordGoalEvent = module.recordGoalEvent;
    }, function (module) {
      popularityNeed = module.popularityNeed;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      random = module.random;
    }],
    execute: function () {
      exports({
        counterLine: counterLine,
        counterMatch: counterMatch,
        lastServiceReport: lastServiceReport,
        migrateCounterGuest: migrateCounterGuest,
        notes: notes,
        repairService: repairService,
        serveCounter: serveCounter,
        serviceView: serviceView,
        startService: startService
      });

      // 大厨榜编码为绝赞次数 × 100 + 最高连击，须始终保持整数精确。
      var MAX_EXCELLENT_TOTAL = exports('MAX_EXCELLENT_TOTAL', Math.floor((Number.MAX_SAFE_INTEGER - SERVICE.guests) / 100));
      function draw(state, choices) {
        return choices[Math.floor(random(state) * choices.length)];
      }
      function counterMatch(guest, dishId, toppingId) {
        var flavors = DISH_FLAVORS[dishId];
        var topping = TOPPINGS.find(function (item) {
          return item.id === toppingId;
        });
        var hasFlavor = function hasFlavor(flavor) {
          return flavors.includes(flavor) || topping.flavor === flavor;
        };
        var matches = guest.wishes.filter(hasFlavor).length;
        var incident = hasFlavor(guest.unwanted);
        var rating = matches === 2 && !incident ? 'excellent' : matches === 2 || matches === 1 && !incident ? 'satisfied' : 'ordinary';
        return {
          matches: matches,
          incident: incident,
          rating: rating
        };
      }
      function counterMenu(state) {
        var toppings = TOPPINGS.filter(function (topping) {
          return topping.level <= state.innLevel;
        });
        return DISHES.filter(function (dish) {
          return state.dishes[dish.id] !== undefined;
        }).flatMap(function (dish) {
          return toppings.map(function (topping) {
            return {
              dishId: dish.id,
              toppingId: topping.id
            };
          });
        });
      }
      function preferences(yokaiId, rare) {
        var _YOKAI_TASTES$yokaiId = YOKAI_TASTES[yokaiId],
          likes = _YOKAI_TASTES$yokaiId.likes,
          dislikes = _YOKAI_TASTES$yokaiId.dislikes;
        return likes.flatMap(function (first, index) {
          return likes.slice(index + 1).flatMap(function (second) {
            return dislikes.map(function (unwanted) {
              return {
                yokaiId: yokaiId,
                rare: rare,
                wishes: [first, second],
                unwanted: unwanted
              };
            });
          });
        });
      }
      function hasRating(menu, guest, rating) {
        return menu.some(function (_ref) {
          var dishId = _ref.dishId,
            toppingId = _ref.toppingId;
          return counterMatch(guest, dishId, toppingId).rating === rating;
        });
      }
      function playableGuest(menu, choices) {
        // 重抽到上限后穷举，避免随机碰巧全没抽中时放弃本来存在的绝赞解。
        var excellent = choices.find(function (guest) {
          return hasRating(menu, guest, 'excellent');
        });
        if (excellent) return excellent;
        var satisfied = choices.find(function (guest) {
          return hasRating(menu, guest, 'satisfied');
        });
        return satisfied ? _extends({}, satisfied, {
          fallback: 'satisfied'
        }) : _extends({}, choices[0], {
          fallback: 'ordinary'
        });
      }
      function counterGuest(state, menu, yokaiId, rare) {
        var choices = preferences(yokaiId, rare);
        for (var attempt = 0; attempt < SERVICE.preferenceAttempts; attempt++) {
          var guest = draw(state, choices);
          if (hasRating(menu, guest, 'excellent')) return guest;
        }
        return playableGuest(menu, choices);
      }
      function migrateCounterGuest(state, guest) {
        var choices = preferences(guest.yokaiId, guest.rare);
        var sameWishes = choices.filter(function (choice) {
          return choice.wishes.every(function (wish) {
            return guest.wishes.includes(wish);
          });
        });
        return playableGuest(counterMenu(state), [].concat(sameWishes, choices));
      }
      function counterLine(yokaiId, rating, incident) {
        var text = COUNTER_TEXT[yokaiId];
        return incident ? text.incident : rating === 'ordinary' ? null : text[rating];
      }
      function notes(state) {
        return state.notes.map(function (yokaiId) {
          return {
            yokaiId: yokaiId,
            text: COUNTER_TEXT[yokaiId].note
          };
        });
      }
      function startService(state, events) {
        repairService(state, events);
        var service = state.service,
          discovered = state.discovered,
          nowSec = state.nowSec;
        if (!unlocked(state, 'service')) return {
          ok: false,
          reason: 'locked'
        };
        if (service.active) return {
          ok: false,
          reason: 'inProgress'
        };
        if (!service.tickets) return {
          ok: false,
          reason: 'noTicket'
        };
        if (!discovered.length) return {
          ok: false,
          reason: 'noGuests'
        };
        var rareChoices = discovered.filter(function (id) {
          return species(id).rarity !== 'common';
        });
        var rare = draw(state, rareChoices.length ? rareChoices : discovered);
        var pool = discovered.filter(function (id) {
          return id !== rare;
        });
        var menu = counterMenu(state);
        var seating = [counterGuest(state, menu, rare, true)];
        // 稀客固定坐第一个座位。名册未凑齐时，抽完一轮后才允许重复。
        while (seating.length < SERVICE.guests) {
          if (!pool.length) pool.push.apply(pool, discovered);
          var id = pool.splice(Math.floor(random(state) * pool.length), 1)[0];
          seating.push(counterGuest(state, menu, id, false));
        }
        service.tickets--;
        service.active = {
          startedAt: nowSec,
          seats: seating.slice(0, SERVICE.seats),
          queue: seating.slice(SERVICE.seats),
          served: [],
          combo: 0,
          gratitude: null
        };
        events.push({
          type: 'serviceStarted',
          guestCount: SERVICE.guests,
          at: nowSec
        });
        return {
          ok: true
        };
      }
      function addBag(state) {
        if (state.bags >= BAGS.max) return 0;
        state.bags++;
        return 1;
      }
      function grantGratitude(state, yokaiId, rate) {
        var kind = YOKAI_TASTES[yokaiId].gratitude;
        switch (kind) {
          case 'coins':
            return {
              yokaiId: yokaiId,
              kind: kind,
              amount: Math.floor(rate * SERVICE.gratitudeCoinSec)
            };
          case 'bag':
            return {
              yokaiId: yokaiId,
              kind: kind,
              bags: addBag(state)
            };
          case 'bond':
            return {
              yokaiId: yokaiId,
              kind: kind,
              visits: SERVICE.gratitudeVisits
            };
          case 'double':
            return {
              yokaiId: yokaiId,
              kind: kind,
              multiplier: SERVICE.gratitudeDouble
            };
        }
      }
      function closeService(state, active, events) {
        var service = state.service,
          nowSec = state.nowSec;
        var served = active.served,
          gratitude = active.gratitude;
        var excellentCount = served.filter(function (entry) {
          return entry.rating === 'excellent';
        }).length;
        var mealCoins = served.reduce(function (sum, entry) {
          return sum + entry.mealCoins;
        }, 0);
        var totalMealCoins = mealCoins * ((gratitude == null ? void 0 : gratitude.kind) === 'double' ? gratitude.multiplier : 1);
        var newAromaMul = Math.min(SERVICE.maxAromaMul, Math.round((SERVICE.aromaBase + SERVICE.aromaStep * excellentCount) * 100) / 100);
        var aroma = {
          multiplier: Math.max(newAromaMul, service.aroma && service.aroma.until > nowSec ? service.aroma.multiplier : 1),
          until: nowSec + SERVICE.aromaSec
        };
        var beginnerBag = service.beginnerBagClaimed ? 0 : addBag(state);
        service.beginnerBagClaimed = true;
        var report = _extends({
          startedAt: active.startedAt,
          closedAt: nowSec,
          servings: served,
          excellentCount: excellentCount,
          bestCombo: Math.max.apply(Math, [0].concat(served.map(function (entry) {
            return entry.combo;
          }))),
          mealCoins: mealCoins,
          comboBonus: served.reduce(function (sum, entry) {
            return sum + entry.comboBonus;
          }, 0),
          totalMealCoins: totalMealCoins,
          gratitude: gratitude,
          beginnerBag: beginnerBag,
          bagsEarned: beginnerBag + ((gratitude == null ? void 0 : gratitude.kind) === 'bag' ? gratitude.bags : 0),
          aroma: aroma
        }, served.length < SERVICE.guests && {
          recovered: true
        });
        service.active = null;
        service.lastReport = report;
        service.aroma = aroma;
        credit(state, totalMealCoins, nowSec, events);
        var closedEvent = {
          type: 'serviceClosed',
          report: report,
          at: nowSec
        };
        events.push(closedEvent);
        recordGoalEvent(state, closedEvent);
        // 不能写 [...new Set(...)]：Cocos 打包的 Babel 宽松模式会把它变成 [Set]，抽到的不是妖怪 id
        var candidates = Array.from(new Set(served.map(function (entry) {
          return entry.guest.yokaiId;
        }))).filter(function (id) {
          return !state.notes.includes(id);
        });
        if (candidates.length > 0 && random(state) < SERVICE.noteChance) {
          var yokaiId = draw(state, candidates);
          var text = COUNTER_TEXT[yokaiId].note;
          state.notes.push(yokaiId);
          events.push({
            type: 'noteUnlocked',
            yokaiId: yokaiId,
            text: text,
            at: nowSec
          });
        }
      }

      /**
       * 修复开席中断留下的可辨识状态。正常开席的座位、候席和已上数总和恒为六，
       * 所以正常调用不会写入任何字段。无法可靠恢复的超额状态只丢弃这一席并返还一券，
       * 已经端上的餐费从未入账，因而不会在此重复发钱。
       */
      function repairService(state, events) {
        var _state$service$lastRe;
        if (events === void 0) {
          events = [];
        }
        var active = state.service.active;
        if (!active) return {
          changed: false,
          closed: false,
          discarded: false
        };
        var waiting = active.seats.filter(function (guest) {
          return guest !== null;
        }).length + active.queue.length;
        var totalGuests = active.served.length + waiting;
        var closedAt = (_state$service$lastRe = state.service.lastReport) == null ? void 0 : _state$service$lastRe.closedAt;
        // 同刻开始、客数完整的新一席是合法的。缺客且同刻，或开始时间早于已结单，
        // 都是已结算旧席残留，清掉即可，不能再发钱或返券。
        var terminalCopy = active.served.length === SERVICE.guests && waiting === 0;
        var settledOrphan = closedAt !== undefined && (active.startedAt < closedAt || active.startedAt === closedAt && (totalGuests < SERVICE.guests || terminalCopy));
        if (settledOrphan || totalGuests > SERVICE.guests) {
          state.service.active = null;
          if (!settledOrphan && state.service.tickets < SERVICE.maxTickets) {
            state.service.tickets++;
            if (state.service.tickets === SERVICE.maxTickets) state.service.popularity = 0;
          }
          return {
            changed: true,
            closed: false,
            discarded: true
          };
        }
        var changed = false;
        for (var index = 0; index < active.seats.length; index++) {
          if (active.seats[index] !== null || active.queue.length === 0) continue;
          active.seats[index] = active.queue.shift();
          changed = true;
        }
        var remaining = active.seats.some(function (guest) {
          return guest !== null;
        }) || active.queue.length > 0;
        if (!remaining || active.served.length >= SERVICE.guests) {
          closeService(state, active, events);
          return {
            changed: true,
            closed: true,
            discarded: false
          };
        }
        return {
          changed: changed,
          closed: false,
          discarded: false
        };
      }
      function serveCounter(state, seat, dishId, toppingId, events) {
        var _bond$visits, _bond$favServed, _active$queue$shift;
        repairService(state, events);
        var service = state.service,
          nowSec = state.nowSec;
        if (!unlocked(state, 'service')) return {
          ok: false,
          reason: 'locked'
        };
        var active = service.active;
        if (!active) return {
          ok: false,
          reason: 'noService'
        };
        var guest = Number.isInteger(seat) ? active.seats[seat] : null;
        if (!guest) return {
          ok: false,
          reason: 'emptySeat'
        };
        if (!DISHES.some(function (dish) {
          return dish.id === dishId;
        }) || state.dishes[dishId] === undefined) return {
          ok: false,
          reason: 'lockedDish'
        };
        var topping = TOPPINGS.find(function (item) {
          return item.id === toppingId;
        });
        if (!topping || topping.level > state.innLevel) return {
          ok: false,
          reason: 'lockedTopping'
        };
        var _counterMatch = counterMatch(guest, dishId, toppingId),
          matches = _counterMatch.matches,
          rating = _counterMatch.rating,
          incident = _counterMatch.incident;
        var combo = rating === 'excellent' ? active.combo + 1 : 0;
        var tuning = modifiers(state, state.activeInn, nowSec, {
          mode: 'steady'
        });
        var rate = steadyRate(state, tuning);
        var base = rate * SERVICE.mealSec * SERVICE.ratings[rating];
        var mealCoins = Math.max(SERVICE.minimumMeal, Math.round(base * tuning.serviceComboMul(combo)));
        var comboBonus = mealCoins - Math.max(SERVICE.minimumMeal, Math.round(base));
        var gratitude = guest.rare && rating === 'excellent' && !active.gratitude ? grantGratitude(state, guest.yokaiId, rate) : null;
        var visits = SERVICE.bondVisits + ((gratitude == null ? void 0 : gratitude.kind) === 'bond' ? gratitude.visits : 0);
        var favServed = dishId === species(guest.yokaiId).favorite ? 1 : 0;
        var bond = state.bonds[guest.yokaiId];
        var bondEvents = [];
        var priorVisits = (_bond$visits = bond == null ? void 0 : bond.visits) != null ? _bond$visits : 0,
          priorFavServed = (_bond$favServed = bond == null ? void 0 : bond.favServed) != null ? _bond$favServed : 0;
        recordBondProgress(state, guest.yokaiId, {
          visits: visits,
          favServed: favServed
        }, nowSec, bondEvents);
        var updatedBond = state.bonds[guest.yokaiId];
        var serving = {
          seat: seat,
          guest: guest,
          dishId: dishId,
          toppingId: toppingId,
          matches: matches,
          rating: rating,
          incident: incident,
          line: counterLine(guest.yokaiId, rating, incident),
          combo: combo,
          mealCoins: mealCoins,
          comboBonus: comboBonus,
          bondGain: {
            visits: updatedBond.visits - priorVisits,
            favServed: updatedBond.favServed - priorFavServed,
            levelUps: bondEvents.flatMap(function (event) {
              return event.type === 'bondLevelUp' ? [event.level] : [];
            })
          }
        };
        active.combo = combo;
        active.served.push(serving);
        if (rating === 'excellent' && state.stats.excellentTotal < MAX_EXCELLENT_TOTAL) state.stats.excellentTotal++;
        state.stats.bestCombo = Math.max(state.stats.bestCombo, combo);
        active.seats[seat] = (_active$queue$shift = active.queue.shift()) != null ? _active$queue$shift : null;
        var servedEvent = _extends({
          type: 'counterServed'
        }, serving, {
          at: nowSec
        });
        events.push(servedEvent);
        recordGoalEvent(state, servedEvent);
        if (gratitude) {
          active.gratitude = gratitude;
          events.push({
            type: 'gratitude',
            reward: gratitude,
            at: nowSec
          });
          if (gratitude.kind === 'coins') credit(state, gratitude.amount, nowSec, events);
        }
        events.push.apply(events, bondEvents);
        var closed = active.served.length === SERVICE.guests;
        if (closed) closeService(state, active, events);
        return {
          ok: true,
          serving: serving,
          report: closed ? service.lastReport : null
        };
      }
      function guestView(guest) {
        var taste = YOKAI_TASTES[guest.yokaiId];
        return _extends({}, guest, {
          wishes: [].concat(guest.wishes),
          name: species(guest.yokaiId).name
        }, guest.rare ? {
          clue: taste.clue
        } : {});
      }
      function serviceView(state) {
        var _state$service = state.service,
          tickets = _state$service.tickets,
          popularity = _state$service.popularity,
          active = _state$service.active;
        return {
          tickets: tickets,
          popularity: popularity,
          popularityNeed: popularityNeed(state.innLevel),
          active: active && {
            startedAt: active.startedAt,
            seats: active.seats.map(function (guest) {
              return guest && guestView(guest);
            }),
            queueRemaining: active.queue.length,
            servedCount: active.served.length,
            combo: active.combo
          },
          dishes: DISHES.map(function (_ref2) {
            var id = _ref2.id,
              name = _ref2.name;
            return {
              id: id,
              name: name,
              flavors: DISH_FLAVORS[id],
              unlocked: state.dishes[id] !== undefined
            };
          }),
          toppings: TOPPINGS.map(function (_ref3) {
            var id = _ref3.id,
              name = _ref3.name,
              flavor = _ref3.flavor,
              level = _ref3.level;
            return {
              id: id,
              name: name,
              flavor: flavor,
              level: level,
              unlocked: state.innLevel >= level
            };
          })
        };
      }
      function lastServiceReport(state) {
        return state.service.lastReport;
      }
    }
  };
});

System.register("chunks:///_virtual/ServiceEntrance.ts", ['./rollupPluginModLoBabelHelpers.js', './modifiers.ts', './state.ts', './goals.ts', './service.ts', './config.ts', './layout.ts'], function (exports) {
  var _createClass, formatMul, inn, unlocked, serviceView, HEIGHT, WIDTH, color, C, RED, WOOD, drawAt, rect;
  return {
    setters: [function (module) {
      _createClass = module.createClass;
    }, function (module) {
      formatMul = module.formatMul;
    }, function (module) {
      inn = module.inn;
    }, function (module) {
      unlocked = module.unlocked;
    }, function (module) {
      serviceView = module.serviceView;
    }, function (module) {
      HEIGHT = module.HEIGHT;
      WIDTH = module.WIDTH;
    }, function (module) {
      color = module.color;
      C = module.C;
      RED = module.RED;
      WOOD = module.WOOD;
      drawAt = module.drawAt;
      rect = module.rect;
    }],
    execute: function () {
      var ServiceEntrance = exports('ServiceEntrance', /*#__PURE__*/function () {
        function ServiceEntrance(parent, layout, actions) {
          this.service = void 0;
          this.caption = void 0;
          this.ticketHint = void 0;
          this.tray = void 0;
          this.count = void 0;
          this.reportButton = void 0;
          this.enabled = void 0;
          this.service = layout.button(parent, '开席', {
            x: 6,
            y: 171,
            w: 62,
            h: 23
          }, '', actions.open, RED);
          this.caption = layout.localLabel(this.service.node, '', 31, 11, {
            size: 10,
            align: 'center'
          });
          this.ticketHint = layout.label(parent, '人气攒满\n自动补一张\n开席券', 8, 146, {
            size: 8,
            wrap: {
              width: 49,
              height: 25
            }
          });
          this.reportButton = layout.button(parent, '打烊成绩单', {
            x: 71,
            y: 171,
            w: 60,
            h: 23
          }, '成绩单', actions.report, WOOD, undefined, 10);
          this.tray = layout.button(parent, '上菜托盘', {
            x: 142,
            y: 171,
            w: 68,
            h: 23
          }, '上菜托盘', actions.serveAll, WOOD, undefined, 10);
          var badge = drawAt(this.tray.node, '待上菜数量', WIDTH / 2 + 54, HEIGHT / 2 - 3);
          rect(badge, 0, 0, 14, 12, C.ink);
          rect(badge, 1, 1, 12, 10, C.redHi);
          this.count = layout.localLabel(badge.node, '', 7, 6, {
            size: 9,
            align: 'center'
          });
        }
        var _proto = ServiceEntrance.prototype;
        _proto.sync = function sync(state, hasReport, covered) {
          var _serviceView = serviceView(state),
            active = _serviceView.active,
            tickets = _serviceView.tickets,
            popularity = _serviceView.popularity,
            popularityNeed = _serviceView.popularityNeed;
          var visible = unlocked(state, 'service') && !covered;
          var enabled = !!active || tickets > 0 && state.discovered.length > 0;
          var caption = active ? '继续开席' : tickets ? '开席券 ×' + formatMul(tickets) : '人气 ' + popularity + '/' + popularityNeed;
          if (this.caption.string !== caption || this.enabled !== enabled) {
            this.enabled = enabled;
            this.caption.string = caption;
            this.caption.color = color(enabled ? C.cream : C.dim);
          }
          this.service.node.active = visible;
          this.service.setEnabled(enabled);
          this.ticketHint.node.active = visible && !active && tickets === 0;
          this.reportButton.node.active = visible && hasReport;
          var orders = inn(state).orders.length;
          this.tray.node.active = orders > 0 && !covered;
          if (this.count.string !== String(orders)) this.count.string = String(orders);
        };
        _createClass(ServiceEntrance, [{
          key: "openTarget",
          get: function get() {
            return this.service.node;
          }
        }, {
          key: "trayTarget",
          get: function get() {
            return this.tray.node;
          }
        }]);
        return ServiceEntrance;
      }());
    }
  };
});

System.register("chunks:///_virtual/ServiceReportPanel.ts", ['./art.ts', './balance.ts', './modifiers.ts', './goals.ts', './layout.ts', './CounterView.ts'], function (exports) {
  var YOKAI_BY_ID, SERVICE, formatMul, panel, WOOD, C, coins, RED, RATING_TEXT, gratitudeText;
  return {
    setters: [function (module) {
      YOKAI_BY_ID = module.YOKAI_BY_ID;
    }, function (module) {
      SERVICE = module.SERVICE;
    }, function (module) {
      formatMul = module.formatMul;
    }, null, function (module) {
      panel = module.panel;
      WOOD = module.WOOD;
      C = module.C;
      coins = module.coins;
      RED = module.RED;
    }, function (module) {
      RATING_TEXT = module.RATING_TEXT;
      gratitudeText = module.gratitudeText;
    }],
    execute: function () {
      exports('serviceReportPanel', serviceReportPanel);
      function serviceReportPanel(root, layout, report, close) {
        panel(root, '打烊卷页', {
          x: 7,
          y: 29,
          w: 202,
          h: 318
        }, WOOD);
        layout.label(root, '打烊成绩单', 108, 47, {
          size: 17,
          align: 'center',
          ink: C.gold
        });
        layout.label(root, '客人 · 评价', 16, 67, {
          size: 10
        });
        layout.label(root, '餐费', 200, 67, {
          size: 10,
          align: 'right'
        });
        report.servings.forEach(function (_ref, i) {
          var guest = _ref.guest,
            rating = _ref.rating,
            mealCoins = _ref.mealCoins,
            bondGain = _ref.bondGain;
          var y = 74 + i * 28;
          panel(root, '客人餐费 ' + (i + 1), {
            x: 12,
            y: y,
            w: 192,
            h: 27
          });
          layout.label(root, YOKAI_BY_ID.get(guest.yokaiId).name + (guest.rare ? ' · 稀客' : ''), 17, y + 7, {
            size: 10
          });
          layout.label(root, RATING_TEXT[rating], 127, y + 7, {
            size: 9,
            ink: rating === 'excellent' ? C.gold : C.cream
          });
          layout.label(root, coins(mealCoins), 198, y + 7, {
            size: 10,
            align: 'right'
          });
          var level = bondGain.levelUps[bondGain.levelUps.length - 1];
          var bond = '熟客 +' + bondGain.visits + (bondGain.favServed ? ' · 喜好 +' + bondGain.favServed : '') + (level ? ' · 升至 Lv.' + level : '');
          layout.label(root, bond, 17, y + 19, {
            size: 8,
            ink: C.green
          });
        });
        layout.label(root, '餐费到账 ' + coins(report.totalMealCoins), 15, 250, {
          size: 11,
          ink: C.gold
        });
        layout.label(root, '连击赏 +' + coins(report.comboBonus), 200, 250, {
          size: 9,
          align: 'right'
        });
        layout.label(root, '报恩 · ' + (report.gratitude ? gratitudeText(report.gratitude) : '本席无'), 15, 265, {
          size: 10
        });
        layout.label(root, '礼袋 +' + report.bagsEarned + (report.beginnerBag ? ' · 含新手礼袋' : ''), 15, 280, {
          size: 10
        });
        panel(root, '今夜余香', {
          x: 12,
          y: 289,
          w: 192,
          h: 20
        }, RED);
        layout.label(root, '房费加成 ×' + formatMul(report.aroma.multiplier) + '，持续 ' + SERVICE.aromaSec / 3600 + ' 小时', 108, 299, {
          size: 10,
          align: 'center'
        });
        layout.button(root, '关闭成绩单', {
          x: 69,
          y: 316,
          w: 78,
          h: 22
        }, '收好成绩单', close, WOOD, undefined, 10);
      }
    }
  };
});

System.register("chunks:///_virtual/shop.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './board.ts', './daily.ts', './dishes.ts', './landmarks.ts', './staff2.ts', './goals.ts', './guests.ts', './modifiers.ts', './staff.ts', './state.ts'], function (exports) {
  var _createForOfIteratorHelperLoose, FEATURED, DISH_STARS, LEVELS, RULES, settleBoard, recordDailyEvents, DISHES, LANDMARKS, STAFF_IDS, unlocked, activeGoal, fillRooms, modifiers, staffPrice, inn;
  return {
    setters: [function (module) {
      _createForOfIteratorHelperLoose = module.createForOfIteratorHelperLoose;
    }, function (module) {
      FEATURED = module.FEATURED;
      DISH_STARS = module.DISH_STARS;
      LEVELS = module.LEVELS;
      RULES = module.RULES;
    }, function (module) {
      settleBoard = module.settleBoard;
    }, function (module) {
      recordDailyEvents = module.recordDailyEvents;
    }, function (module) {
      DISHES = module.DISHES;
    }, function (module) {
      LANDMARKS = module.LANDMARKS;
    }, function (module) {
      STAFF_IDS = module.STAFF_IDS;
    }, function (module) {
      unlocked = module.unlocked;
      activeGoal = module.activeGoal;
    }, function (module) {
      fillRooms = module.fillRooms;
    }, function (module) {
      modifiers = module.modifiers;
    }, function (module) {
      staffPrice = module.staffPrice;
    }, function (module) {
      inn = module.inn;
    }],
    execute: function () {
      exports({
        buy: buy,
        listOffers: listOffers,
        setFeatured: setFeatured
      });

      // 首次购买用基价，之后每次乘增长系数，向上取整到铜钱。报价与扣款共用此入口。
      var priceAt = function priceAt(base, growth, bought) {
        return Math.ceil(base * Math.pow(growth, bought));
      };
      function priceFor(state, action) {
        var _LANDMARKS$current$la;
        var current = inn(state);
        switch (action.type) {
          case 'addRoom':
            if (current.rooms.length < LEVELS[state.innLevel - 1].rooms) return priceAt(RULES.buildPrice, RULES.buildGrowth, current.rooms.length - RULES.startingRooms);
            break;
          case 'upgradeRoom':
            {
              var _inn;
              var target = (_inn = inn(state, action.inn)) == null ? void 0 : _inn.rooms[action.index];
              if (Number.isInteger(action.index) && target && target.level < RULES.roomMaxLevel) return priceAt(RULES.roomPrice, RULES.roomGrowth, target.level - 1);
              break;
            }
          case 'upgradeSign':
            if (current.signLevel < RULES.signMax) return priceAt(RULES.signPrice, RULES.signGrowth, current.signLevel - 1);
            break;
          case 'buildLandmark':
            // 建第一座是试用，后续地标由目标奖励开放。
            if (!unlocked(state, 'landmarks') && !(state.activeInn === 0 && current.landmarks === 0 && activeGoal(state) === 'build_landmark')) break;
            if (current.rooms.length === LEVELS[LEVELS.length - 1].rooms) return (_LANDMARKS$current$la = LANDMARKS[current.landmarks]) == null ? void 0 : _LANDMARKS$current$la.price;
            break;
          case 'unlockDish':
            {
              var dish = DISHES.find(function (d) {
                return d.id === action.dishId;
              });
              if (dish && dish.level <= state.innLevel && state.dishes[dish.id] === undefined) return dish.price;
              break;
            }
          case 'upgradeDish':
            {
              var stars = state.dishes[action.dishId];
              if (stars !== undefined && stars < DISH_STARS.max) return priceAt(DISH_STARS.price, DISH_STARS.growth, stars - 1);
              break;
            }
          case 'hireStaff':
          case 'upgradeStaff':
            if (unlocked(state, 'staff')) return staffPrice(state, action.staffId, action.type);
            break;
        }
      }
      function adjustArrival(state, update) {
        var current = inn(state);
        // 保留已经等过的比例，按新倍率重算这段营业间隔的剩余部分。
        var left = (current.nextArrival - current.businessSec) / modifiers(state).arrivalInterval;
        update();
        current.nextArrival = current.businessSec + left * modifiers(state).arrivalInterval;
      }
      function listOffers(state) {
        var actions = [{
          type: 'addRoom'
        }, {
          type: 'upgradeSign'
        }, {
          type: 'buildLandmark'
        }];
        inn(state).rooms.forEach(function (_, index) {
          return actions.push({
            type: 'upgradeRoom',
            index: index,
            inn: state.activeInn
          });
        });
        for (var _iterator = _createForOfIteratorHelperLoose(DISHES), _step; !(_step = _iterator()).done;) {
          var dish = _step.value;
          var type = state.dishes[dish.id] === undefined ? 'unlockDish' : 'upgradeDish';
          actions.push({
            type: type,
            dishId: dish.id
          });
        }
        for (var _iterator2 = _createForOfIteratorHelperLoose(STAFF_IDS), _step2; !(_step2 = _iterator2()).done;) {
          var staffId = _step2.value;
          actions.push({
            type: state.staff[staffId] === undefined ? 'hireStaff' : 'upgradeStaff',
            staffId: staffId
          });
        }
        var offers = [];
        for (var _i = 0, _actions = actions; _i < _actions.length; _i++) {
          var action = _actions[_i];
          var price = priceFor(state, action);
          if (price !== undefined) offers.push({
            action: action,
            price: price
          });
        }
        return offers;
      }
      function buy(state, action) {
        var price = priceFor(state, action);
        if (price === undefined) return {
          ok: false,
          reason: 'unavailable'
        };
        if (state.coins < price) return {
          ok: false,
          reason: 'insufficientFunds'
        };
        state.coins -= price;
        var current = inn(state);
        var events = [];
        switch (action.type) {
          case 'addRoom':
            current.rooms.push({
              level: 1,
              guest: null
            });
            fillRooms(state, state.nowSec, events);
            break;
          case 'upgradeSign':
            adjustArrival(state, function () {
              current.signLevel++;
            });
            break;
          case 'upgradeRoom':
            inn(state, action.inn).rooms[action.index].level++;
            break;
          case 'buildLandmark':
            events.push({
              type: 'landmarkBuilt',
              index: current.landmarks++,
              at: state.nowSec
            });
            break;
          case 'unlockDish':
            state.dishes[action.dishId] = 1;
            break;
          case 'upgradeDish':
            state.dishes[action.dishId] = state.dishes[action.dishId] + 1;
            break;
          case 'hireStaff':
          case 'upgradeStaff':
            {
              var _state$staff$staffId;
              var staffId = action.staffId,
                type = action.type;
              var level = ((_state$staff$staffId = state.staff[staffId]) != null ? _state$staff$staffId : 0) + 1;
              if (staffId === 'greeter') adjustArrival(state, function () {
                state.staff[staffId] = level;
              });else state.staff[staffId] = level;
              events.push({
                type: type === 'hireStaff' ? 'staffHired' : 'staffUpgraded',
                staffId: staffId,
                level: level,
                at: state.nowSec
              });
              break;
            }
        }
        if (state.daily.tasks.length > 0 && (action.type === 'addRoom' || action.type === 'upgradeSign' || action.type === 'upgradeRoom')) events.push({
          type: 'facilityUpgraded',
          at: state.nowSec
        });
        recordDailyEvents(state, events);
        if (action.type === 'addRoom') settleBoard(state, events);
        return events.length ? {
          ok: true,
          price: price,
          events: events
        } : {
          ok: true,
          price: price
        };
      }
      function setFeatured(state, dishIds) {
        if (!unlocked(state, 'featured')) return {
          ok: false,
          reason: 'locked'
        };
        if (dishIds.length > FEATURED.limit) return {
          ok: false,
          reason: 'limit'
        };
        var featured = [].concat(dishIds);
        if (!featured.every(function (id, index) {
          return featured.indexOf(id) === index;
        })) return {
          ok: false,
          reason: 'duplicate'
        };
        if (featured.some(function (id) {
          return !DISHES.some(function (dish) {
            return dish.id === id;
          }) || state.dishes[id] === undefined;
        })) return {
          ok: false,
          reason: 'lockedDish'
        };
        state.featured = featured;
        return {
          ok: true
        };
      }
    }
  };
});

System.register("chunks:///_virtual/staff.ts", ['./staff2.ts', './rng.ts'], function (exports) {
  var STAFF_IDS, STAFF_MAX_LEVEL, STAFF, random;
  return {
    setters: [function (module) {
      STAFF_IDS = module.STAFF_IDS;
      STAFF_MAX_LEVEL = module.STAFF_MAX_LEVEL;
      STAFF = module.STAFF;
    }, function (module) {
      random = module.random;
    }],
    execute: function () {
      exports({
        scheduleStaff: scheduleStaff,
        staffPrice: staffPrice
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function staffPrice(state, id, action) {
        if (!STAFF_IDS.includes(id)) return;
        var row = STAFF[id];
        if (state.innLevel < row.minLevel) return;
        var level = state.staff[id];
        if (action === 'hireStaff') return level === undefined ? row.hirePrice : undefined;
        if (level !== undefined && level < STAFF_MAX_LEVEL) return Math.ceil(row.upgradePrice * Math.pow(row.growth, level - 1));
      }

      // 在开票时抽一次并记下现实秒。未雇佣时保留原来的随机序列。
      function scheduleStaff(state, at, chance, delay) {
        if (chance > 0 && random(state) < chance) return at + delay;
      }
    }
  };
});

System.register("chunks:///_virtual/staff2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      var STAFF_MAX_LEVEL = exports('STAFF_MAX_LEVEL', 5);

      // 五项数组依次对应伙计 Lv.1–5，价格从首次升级起按同一系数增长。
      var STAFF = exports('STAFF', {
        waiter: {
          name: '跑堂猫又',
          minLevel: 1,
          hirePrice: 1000,
          upgradePrice: 650000,
          growth: 2.2,
          chance: [0.3, 0.45, 0.65, 0.85, 1],
          delay: [6, 5, 4, 3, 2]
        },
        accountant: {
          name: '账房小豆洗',
          minLevel: 4,
          hirePrice: 220000,
          upgradePrice: 400000,
          growth: 2.6,
          chance: [0.3, 0.45, 0.65, 0.85, 1],
          delay: [6, 5, 4, 3, 2],
          interest: [0, 0.1, 0.2, 0.35, 0.5]
        },
        greeter: {
          name: '迎宾提灯怪',
          minLevel: 5,
          hirePrice: 350000,
          upgradePrice: 850000,
          growth: 2.25,
          arrival: [1.1, 1.17, 1.25, 1.35, 1.5],
          rare: [1.1, 1.17, 1.25, 1.35, 1.5]
        },
        chef: {
          name: '掌厨河童',
          minLevel: 6,
          hirePrice: 410000,
          upgradePrice: 1500000,
          growth: 2.15,
          offline: [1.1, 1.2, 1.32, 1.45, 1.6],
          fee: [1.05, 1.1, 1.15, 1.2, 1.25]
        }
      });
      var STAFF_IDS = exports('STAFF_IDS', Object.keys(STAFF));
    }
  };
});

System.register("chunks:///_virtual/StaffPanel.ts", ['./rollupPluginModLoBabelHelpers.js', './modifiers.ts', './goals.ts', './staff2.ts', './art.ts', './layout.ts', './Portrait.ts'], function (exports) {
  var _extends, modifiers, STAFF_IDS, STAFF, STAFF_MAX_LEVEL, STAFF_ART, panel, LOCKED, PANEL, place, C, coins, portrait;
  return {
    setters: [function (module) {
      _extends = module.extends;
    }, function (module) {
      modifiers = module.modifiers;
    }, null, function (module) {
      STAFF_IDS = module.STAFF_IDS;
      STAFF = module.STAFF;
      STAFF_MAX_LEVEL = module.STAFF_MAX_LEVEL;
    }, function (module) {
      STAFF_ART = module.STAFF_ART;
    }, function (module) {
      panel = module.panel;
      LOCKED = module.LOCKED;
      PANEL = module.PANEL;
      place = module.place;
      C = module.C;
      coins = module.coins;
    }, function (module) {
      portrait = module.portrait;
    }],
    execute: function () {
      exports({
        bonusPanel: bonusPanel,
        staffPanel: staffPanel
      });
      var STAFF_SHEET_HEIGHT = exports('STAFF_SHEET_HEIGHT', 326);
      var SOURCES_PER_PAGE = 7;
      function staffPanel(parent, layout, assets, state, offers, sources, now, dayIndex, confirmPurchase, openBonuses) {
        STAFF_IDS.forEach(function (id, index) {
          var _state$staff$id, _sources$find;
          var _STAFF$id = STAFF[id],
            name = _STAFF$id.name,
            minLevel = _STAFF$id.minLevel;
          var level = (_state$staff$id = state.staff[id]) != null ? _state$staff$id : 0;
          var locked = state.innLevel < minLevel;
          var offer = offers.find(function (_ref) {
            var action = _ref.action;
            return (action.type === 'hireStaff' || action.type === 'upgradeStaff') && action.staffId === id;
          });
          var current = (_sources$find = sources.find(function (source) {
            return source.key === id;
          })) == null ? void 0 : _sources$find.effect;
          var y = 32 + index * 66;
          panel(parent, name, {
            x: 10,
            y: y,
            w: 196,
            h: 64
          }, locked ? LOCKED : PANEL);
          var image = portrait(parent, layout, assets, STAFF_ART[id], {
            fit: {
              width: 34,
              height: 30
            }
          });
          place(image, 34, y + 34);
          layout.label(parent, name, 57, y + 12, {
            ink: C.gold
          });
          layout.label(parent, level ? 'Lv.' + level : '未雇佣', 57, y + 28, {
            ink: level ? C.cream : C.dim
          });
          if (offer) {
            var verb = offer.action.type === 'hireStaff' ? '雇佣' : '升级';
            layout.button(parent, verb + ' ' + id, {
              x: 111,
              y: y + 19,
              w: 88,
              h: 18
            }, verb + ' ' + coins(offer.price), function () {
              return confirmPurchase(offer.action);
            }).setEnabled(state.coins >= offer.price);
          } else {
            var hint = level >= STAFF_MAX_LEVEL ? '已满级' : '客栈 Lv.' + minLevel + ' 开放';
            layout.label(parent, hint, 198, y + 28, {
              align: 'right',
              ink: level ? C.green : C.dim
            });
          }
          // 猫又只按概率代上菜，按钮旁写明代上比例，并说清剩下的单仍要自己上。
          var waiterChance = id === 'waiter' ? Math.round(STAFF.waiter.chance[Math.max(level, 1) - 1] * 100) : 0;
          if (waiterChance) layout.label(parent, (level ? '代上菜 ' : '雇后代上菜 ') + waiterChance + '%', 198, y + 12, {
            size: 9,
            align: 'right',
            ink: C.green
          });
          if (waiterChance && waiterChance < 100) {
            layout.label(parent, '其余 ' + (100 - waiterChance) + '% 的单仍要你点托盘', 16, y + 44, {
              size: 9
            });
          } else if (current) layout.label(parent, '当前 ' + current, 16, y + 44, {
            size: 9
          });
          if (level < STAFF_MAX_LEVEL) {
            var _extends2;
            var preview = _extends({}, state, {
              staff: _extends({}, state.staff, (_extends2 = {}, _extends2[id] = level + 1, _extends2))
            });
            var next = modifiers(preview, state.activeInn, now, {
              dayIndex: dayIndex
            }).sources.find(function (source) {
              return source.key === id;
            });
            if (next) layout.label(parent, (level ? '下级 ' : '雇佣后 ') + next.effect, 16, y + 55, {
              size: 9,
              ink: C.green
            });
          }
        });
        layout.button(parent, '加成一览', {
          x: 58,
          y: 300,
          w: 100,
          h: 24
        }, '加成一览', openBonuses);
      }
      function bonusPanel(parent, layout, sources, requestedPage, selectPage) {
        if (!sources.length) {
          layout.label(parent, '当前没有生效的加成', 108, 62, {
            align: 'center'
          });
          return;
        }
        var pages = Math.ceil(sources.length / SOURCES_PER_PAGE);
        var page = Math.min(requestedPage, pages - 1);
        var start = page * SOURCES_PER_PAGE;
        sources.slice(start, start + SOURCES_PER_PAGE).forEach(function (_ref2, index) {
          var label = _ref2.label,
            effect = _ref2.effect;
          var y = 33 + index * 43;
          panel(parent, label, {
            x: 10,
            y: y,
            w: 196,
            h: 40
          });
          layout.label(parent, label, 18, y + 10, {
            ink: C.gold
          });
          var clauses = effect.split('，');
          var text = clauses.length === 3 ? clauses.slice(0, 2).join('，') + '\n' + clauses[2] : effect;
          layout.label(parent, text, 18, y + 17, {
            size: 11,
            wrap: {
              width: 180,
              height: 22
            }
          });
        });
        if (pages > 1) {
          layout.button(parent, '上一页', {
            x: 12,
            y: 339,
            w: 60,
            h: 25
          }, '上一页', function () {
            return selectPage(page - 1);
          }).setEnabled(page > 0);
          layout.label(parent, page + 1 + ' / ' + pages, 108, 351, {
            align: 'center'
          });
          layout.button(parent, '下一页', {
            x: 144,
            y: 339,
            w: 60,
            h: 25
          }, '下一页', function () {
            return selectPage(page + 1);
          }).setEnabled(page + 1 < pages);
        }
      }
    }
  };
});

System.register("chunks:///_virtual/state.ts", ['./balance.ts', './keepsakes.ts'], function (exports) {
  var RULES, OPENING, KEEPSAKE_SLOTS;
  return {
    setters: [function (module) {
      RULES = module.RULES;
      OPENING = module.OPENING;
    }, function (module) {
      KEEPSAKE_SLOTS = module.KEEPSAKE_SLOTS;
    }],
    execute: function () {
      exports({
        inn: inn,
        innName: innName,
        newState: newState,
        normalizeInnName: normalizeInnName,
        setInnName: setInnName
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      var VERSION = exports('VERSION', 7);
      var DEFAULT_INN_NAME = exports('DEFAULT_INN_NAME', '我的客栈');
      function inn(state, index) {
        if (index === void 0) {
          index = state.activeInn;
        }
        return state.inns[index];
      }
      function innName(state) {
        var _state$innName;
        return ((_state$innName = state.innName) == null ? void 0 : _state$innName.trim()) || DEFAULT_INN_NAME;
      }
      function normalizeInnName(raw) {
        // 仅合并横向空格。换行和制表符即使在首尾也要保留到字符校验。
        var spaced = raw.replace(/[ \u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+/g, ' ');
        if (/[^\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ffA-Za-z0-9·・_ -]/.test(spaced)) return {
          ok: false,
          reason: 'invalidChar',
          message: '只能用汉字、假名、字母、数字和 · - _'
        };
        var name = spaced.trim();
        if (!name) return {
          ok: false,
          reason: 'empty',
          message: '名字不能是空的'
        };
        if (Array.from(name).length > 8) return {
          ok: false,
          reason: 'tooLong',
          message: '名字最多 8 个字'
        };
        return {
          ok: true,
          name: name
        };
      }
      function setInnName(state, raw) {
        var result = normalizeInnName(raw);
        if (result.ok) state.innName = result.name;
        return result;
      }
      function newServiceState() {
        return {
          tickets: 0,
          popularity: 0,
          beginnerBagClaimed: false,
          active: null,
          lastReport: null,
          aroma: null
        };
      }
      function newState(seed, nowSec) {
        if (seed === void 0) {
          seed = RULES.seed;
        }
        if (nowSec === void 0) {
          nowSec = 0;
        }
        return {
          version: VERSION,
          rng: seed >>> 0,
          nowSec: nowSec,
          boostUntil: 0,
          coins: RULES.startingCoins,
          totalIncome: 0,
          innLevel: 1,
          inns: [{
            id: 'main',
            rooms: Array.from({
              length: RULES.startingRooms
            }, function () {
              return {
                level: 1,
                guest: null
              };
            }),
            lobby: [],
            signLevel: 1,
            businessSec: 0,
            nextArrival: RULES.arrivalSec * OPENING.arrivalFactor,
            leaves: [],
            orders: [],
            landmarks: 0
          }],
          activeInn: 0,
          discovered: [],
          dishes: {
            onigiri: 1
          },
          featured: [],
          staff: {},
          bonds: {},
          keepsakes: [],
          shelf: Array(KEEPSAKE_SLOTS).fill(null),
          bags: 0,
          bagProgressSec: 0,
          daily: {
            day: 0,
            tasks: [],
            claimed: false,
            stamps: 0
          },
          weatherOverride: null,
          ads: {},
          peddler: {
            nextAt: null,
            until: null
          },
          invitation: null,
          firstVisitBonuses: {},
          bell: {
            heat: 0,
            ringTimes: [],
            feverUntil: null,
            cooldownUntil: null
          },
          service: newServiceState(),
          stats: {
            excellentTotal: 0,
            bestCombo: 0
          },
          rivalPassed: {
            dex: [],
            income: [],
            chef: []
          },
          features: [],
          goals: {
            completed: [],
            count: 0,
            bellPending: false
          },
          notes: [],
          nextLeafId: 1,
          nextOrderId: 1
        };
      }
    }
  };
});

System.register("chunks:///_virtual/TopBar.ts", ['./rollupPluginModLoBabelHelpers.js', './balance.ts', './weather2.ts', './goals.ts', './config.ts', './layout.ts', './NightView.ts'], function (exports) {
  var _createClass, LEVELS, WEATHER, innProgress, unlocked, WIDTH, TOP_BAR_HEIGHT, slab, coins, clock, duration, panel, drawIcon, drawAt, C, layer, PANEL, Progress, rect, weatherIcon;
  return {
    setters: [function (module) {
      _createClass = module.createClass;
    }, function (module) {
      LEVELS = module.LEVELS;
    }, function (module) {
      WEATHER = module.WEATHER;
    }, function (module) {
      innProgress = module.innProgress;
      unlocked = module.unlocked;
    }, function (module) {
      WIDTH = module.WIDTH;
      TOP_BAR_HEIGHT = module.TOP_BAR_HEIGHT;
    }, function (module) {
      slab = module.slab;
      coins = module.coins;
      clock = module.clock;
      duration = module.duration;
      panel = module.panel;
      drawIcon = module.drawIcon;
      drawAt = module.drawAt;
      C = module.C;
      layer = module.layer;
      PANEL = module.PANEL;
      Progress = module.Progress;
      rect = module.rect;
    }, function (module) {
      weatherIcon = module.weatherIcon;
    }],
    execute: function () {
      var TopBar = exports('TopBar', /*#__PURE__*/function () {
        function TopBar(parent, layout, actions) {
          this.income = void 0;
          this.balance = void 0;
          this.level = void 0;
          this.boost = void 0;
          this.bolt = void 0;
          this.levelTarget = void 0;
          this.weatherTarget = void 0;
          this.dailyTarget = void 0;
          this.levelProgress = void 0;
          this.weather = void 0;
          this.weatherGlyph = void 0;
          this.ledgerDot = void 0;
          this.fever = void 0;
          this.aroma = void 0;
          this.kind = void 0;
          panel(parent, '顶栏', {
            x: 0,
            y: 0,
            w: WIDTH,
            h: TOP_BAR_HEIGHT
          });
          drawIcon(drawAt(parent, '铜钱', 7, 3), 'coin', 0, 0);
          this.balance = layout.label(parent, '', 20, 8);
          this.income = layout.label(parent, '', 20, 20, {
            ink: C.gold,
            size: 10
          });
          var controls = layer(parent, '状态与设置');
          this.levelTarget = layout.button(controls, '客栈等级', {
            x: 105,
            y: 0,
            w: 73,
            h: 16
          }, '', actions.level, PANEL).node;
          this.level = layout.localLabel(this.levelTarget, '', 69, 7, {
            ink: C.gold,
            align: 'right',
            size: 10
          });
          this.levelProgress = new Progress(controls, {
            x: 111,
            y: 12,
            w: 63,
            h: 4
          });
          var bolt = drawAt(controls, '加速闪电', 132, 15);
          drawIcon(bolt, 'bolt', 0, 0);
          this.bolt = bolt.node;
          this.boost = layout.label(controls, '', 174, 21, {
            ink: C.gold,
            size: 10,
            align: 'right'
          });
          layout.button(controls, '设置', {
            x: 181,
            y: 3,
            w: 32,
            h: 20
          }, '设置', actions.settings);
          this.weatherTarget = layout.button(parent, '天象', {
            x: 111,
            y: 27,
            w: 59,
            h: 19
          }, '', actions.weather).node;
          this.weatherGlyph = drawAt(this.weatherTarget, '天象图标', WIDTH / 2 + 4, 194);
          this.weather = layout.localLabel(this.weatherTarget, '', 38, 9, {
            size: 10,
            align: 'center'
          });
          this.dailyTarget = layout.button(parent, '账本', {
            x: 173,
            y: 27,
            w: 40,
            h: 19
          }, '账本', actions.daily).node;
          var dot = slab(this.dailyTarget, '账本红点', {
            x: WIDTH / 2 + 32,
            y: 193,
            w: 7,
            h: 7
          }, C.ink);
          rect(dot, 1, 1, 5, 5, C.redHi);
          this.ledgerDot = dot.node;
          this.fever = this.badge(parent, layout, '灯火通明徽章', 27, '#85412b');
          this.aroma = this.badge(parent, layout, '今夜余香徽章', 37, '#4d3a4c');
        }
        var _proto = TopBar.prototype;
        _proto.badge = function badge(parent, layout, name, y, fill) {
          var g = slab(parent, name, {
            x: 4,
            y: y,
            w: 104,
            h: 10
          }, fill);
          return layout.localLabel(g.node, '', 52, 5, {
            align: 'center',
            size: 8
          });
        };
        _proto.sync = function sync(state, now, kind, dailyReady, bell) {
          // 为等级和设置留出固定空间，后期余额按万或亿显示。
          var balance = state.coins >= 1e8 ? coins(Math.floor(state.coins / 1e8)) + '亿' : state.coins >= 1e6 ? coins(Math.floor(state.coins / 1e4)) + '万' : coins(state.coins);
          var progress = innProgress(state);
          var level = '客栈 Lv.' + progress.level;
          var start = LEVELS[progress.level - 1].income;
          this.levelProgress.sync(progress.next ? (progress.totalIncome - start) / (progress.next.income - start) : 1);
          var left = state.boostUntil - now;
          var timer = left > 0 ? clock(left) : '';
          if (this.balance.string !== balance) this.balance.string = balance;
          if (this.level.string !== level) this.level.string = level;
          this.bolt.active = left > 0 && unlocked(state, 'boost');
          this.boost.node.active = this.bolt.active;
          if (this.boost.string !== timer) this.boost.string = timer;
          this.weatherTarget.active = unlocked(state, 'weather');
          this.dailyTarget.active = unlocked(state, 'daily');
          if (this.kind !== kind) {
            this.kind = kind;
            weatherIcon(this.weatherGlyph, kind);
            this.weather.string = WEATHER[kind].name;
          }
          this.ledgerDot.active = dailyReady;
          var aroma = state.service.aroma;
          var feverText = bell.fever ? '灯火通明 ' + clock(bell.feverRemainingSec) : '';
          var aromaText = aroma && aroma.until > now ? '房费加成 剩' + duration(aroma.until - now) : '';
          this.fever.node.parent.active = !!feverText;
          this.aroma.node.parent.active = !!aromaText;
          if (this.fever.string !== feverText) this.fever.string = feverText;
          if (this.aroma.string !== aromaText) this.aroma.string = aromaText;
        };
        _createClass(TopBar, [{
          key: "aromaTarget",
          get: function get() {
            return this.aroma.node;
          }
        }]);
        return TopBar;
      }());
    }
  };
});

System.register("chunks:///_virtual/weather.ts", ['./weather2.ts'], function (exports) {
  var SPECIAL_WEATHER;
  return {
    setters: [function (module) {
      SPECIAL_WEATHER = module.SPECIAL_WEATHER;
    }],
    execute: function () {
      exports({
        currentWeather: currentWeather,
        weatherFor: weatherFor
      });

      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs
      function weatherFor(day) {
        // 每两天留一晚晴夜，另一晚混合日期的高低位后从三种天象中选出。
        if (day % 2 === 0) return 'clear';
        var pair = Math.floor(day / 2);
        var bits = Math.imul(pair ^ Math.floor(pair / 0x100000000), 0x45d9f3b);
        var index = ((bits ^ bits >>> 16) >>> 0) % SPECIAL_WEATHER.length;
        return SPECIAL_WEATHER[index];
      }
      function currentWeather(state, nowSec) {
        if (nowSec === void 0) {
          nowSec = state.nowSec;
        }
        var override = state.weatherOverride;
        return override && nowSec < override.until ? override.kind : weatherFor(state.daily.day);
      }
    }
  };
});

System.register("chunks:///_virtual/weather2.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      var WEATHER = exports('WEATHER', {
        clear: {
          name: '晴夜',
          favored: [],
          weightMul: 1,
          feeMul: 1.04
        },
        rain: {
          name: '细雨夜',
          favored: ['kappa', 'karakasa', 'umibozu'],
          weightMul: 1.25,
          feeMul: 1
        },
        full_moon: {
          name: '满月夜',
          favored: ['nekomata', 'sake_tanuki', 'kyubi', 'ryujin'],
          weightMul: 1.25,
          feeMul: 1
        },
        snow: {
          name: '初雪夜',
          favored: ['yuki_onna', 'kitsunebi', 'okuri_inu'],
          weightMul: 1.25,
          feeMul: 1
        }
      });
      var SPECIAL_WEATHER = exports('SPECIAL_WEATHER', ['rain', 'full_moon', 'snow']);
    }
  };
});

System.register("chunks:///_virtual/yokai.ts", [], function (exports) {
  return {
    execute: function () {
      // 自动同步自 core/src，请改 core/src 后运行 node scripts/sync_core.mjs

      // 有些客人闻着菜香才肯进门，随和的客人则先来投宿，等下次再尝招牌菜。
      function guest(id, name, rarity, favorite, fee, staySec, minLevel, needsFavorite, lore) {
        return {
          id: id,
          name: name,
          rarity: rarity,
          favorite: favorite,
          fee: fee,
          staySec: staySec,
          minLevel: minLevel,
          needsFavorite: needsFavorite,
          lore: lore
        };
      }
      var YOKAI = exports('YOKAI', [guest('kappa', '河童', 'common', 'cucumber_roll', 24, 36, 1, true, '它把第一片黄瓜顶在头上，认认真真地拜过河神。等祭鼓响起，那片黄瓜就进了自己嘴里。'), guest('chochin', '提灯怪', 'common', 'fried_tofu', 47, 37, 4, false, '收摊后它总在桥头多等一会儿，替挑担的摊主照路。谁塞给它一包炸豆腐，灯纸就透出橘红色。'), guest('sake_tanuki', '酒葫芦狸', 'common', 'warm_sake', 43, 40, 3, true, '葫芦口系着两只小铃，一敬酒就叮当响。结账时若发现铜钱长了叶脉，它会红着耳朵再掏一把。'), guest('karakasa', '唐伞小妖', 'common', 'dango', 37, 37, 3, true, '它踮着一只木屐看游行，碰上下雨就把伞面借给卖团子的婆婆。晴天也来，说是木屐认得路。'), guest('nekomata', '猫又', 'common', 'grilled_ayu', 60, 42, 5, true, '一条尾巴替烤鱼摊扇风，另一条悄悄把盘子拉近。掌柜给它留了最靠炉火的位置。'), guest('rokurokubi', '辘轳首', 'common', 'soba', 22, 35, 1, false, '最爱坐在窗边看花车。面端上来，她会先把袖子挽好，免得热汤溅到邻桌的浴衣。'), guest('ittan_momen', '一反木绵', 'common', 'onigiri', 16, 33, 1, false, '它乘晚风落在客栈的晒衣绳上，等饭团里的梅子放凉。晨起时常被孩子们当作祭旗挥两下。'), guest('kitsunebi', '小狐火', 'common', 'fried_tofu', 49, 36, 4, true, '它跟着捞金鱼的小勺挪来挪去，把水盆照得金亮。等摊主吃晚饭，它就守在炉边给豆腐保温。'), guest('makuragaeshi', '枕返', 'common', 'oden', 26, 34, 2, true, '客人起床后，它会把枕头翻到晒过太阳的那面。自己的枕套绣着萝卜，好梦都带着关东煮的香气。'), guest('yamabiko', '山彦', 'common', 'dango', 26, 37, 2, false, '每逢山脚唱祭歌，它总把最后一句送回来。店里喊它吃团子，倒是头一声就到。'), guest('tofu_kozo', '豆腐小僧', 'common', 'oden', 35, 38, 3, false, '他托着一块嫩豆腐过石板路，一路给巡游的轿子让道。到了客栈才肯坐下，讨一勺热汤浇上去。'), guest('azukiarai', '小豆洗', 'common', 'onigiri', 18, 32, 1, false, '溪边沙沙的淘豆声，是他在给明早的赤豆饭备料。他每回都多洗一碗，说散场晚的人也该吃上热饭。'), guest('zashiki_warashi', '座敷童子', 'rare', 'onigiri', 55, 55, 4, false, '她喜欢坐在账桌底下折纸风车。住店的日子，客人摸到风车都会笑着多留一点房钱。'), guest('yuki_onna', '雪女', 'rare', 'soba', 72, 48, 5, true, '夏祭的冰碗总由她亲手捧来，碗边的小雪花一路都没化。忙完了，她最想吃的是一碗热荞麦面。'), guest('tengu', '天狗', 'rare', 'warm_sake', 85, 50, 6, true, '他用羽扇替山上的太鼓队赶走闷热。温酒端来时扇子便收了，杯里那缕热气可舍不得吹散。'), guest('umibozu', '海坊主', 'rare', 'grilled_ayu', 90, 55, 6, false, '它怕身上的海水弄湿草席，进门前总在廊下吹半天风。衣角干了，烤香鱼也刚好翻面。'), guest('okuri_inu', '送行犬', 'rare', 'grilled_ayu', 88, 47, 6, true, '最后一盏摊灯熄灭，它才把走夜路的人送到家。回客栈时不用敲门，厨房给它留着一线鱼香。'), guest('kyubi', '九尾狐', 'legendary', 'fried_tofu', 180, 62, 7, true, '九条尾巴各拎一份伴手礼，转身得先请邻桌让让。留给自己的那份最轻，是刚炸好的豆腐角。'), guest('ryujin', '龙神', 'legendary', 'warm_sake', 220, 68, 8, true, '它把雨云停在海湾外才来参加灯会。酒盏里映出一圈月亮，它轻轻抿一口，怕弄皱了月光。'), guest('nue', '鵺', 'legendary', 'oden', 240, 65, 9, true, '散场后还有几种鸟鸣彼此应和，其实都是它在练安可曲。掌柜递上一串热萝卜，它才肯收声入座。')]);
    }
  };
});

} }; });