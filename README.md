# birthday-web

在线版（手机可直接打开）：https://21wyx.github.io/birthday-web/ （GitHub Pages，由 github.com/21wyx/birthday-web 的 main 分支发布）

本地预览：双击 `start.bat`。有 Node 时使用 `server.cjs`，没有 Node 时自动使用兼容 PowerShell 5.1 的 `serve.ps1`，访问 http://localhost:18763/ 。按 Ctrl+C 停止。不要直接双击 HTML。

## 操作与路线

封面按小屋模型和贴图的实际加载进度显示百分比，最多等 8 秒即可进入，剩余资源在后台加载。莲华古城的模型和材质贴图仅在首次进入古城时加载。

封面点击进入，首次会显示三行引导，可点掉。桌面 WASD 行走，拖动画面转向或点击空白处锁定鼠标，Esc 释放。靠近物件，准星变亮后按 E 或点击。E、Esc 或右上角关闭卡片。手机用左侧摇杆走路、右侧滑动转向，轻触画面或提示互动。竖屏也能玩。

沿石板路开门。照片、票根和食物可收集五城回忆，集齐后照片墙会亮灯。左侧电脑直接接入古城，无需先收集回忆。

- A 高台对准箱盖可开合补给箱，开箱后稍微抬高准星收下耳机。C 石匣旁收耳塞。
- B 踩亮金色石板，等旋转石门打开。走进回廊拿鼠标垫，再往内殿方向找食品。
- 四盏莲灯亮起后，绕过莲池进入内殿。打开最终空投、拆信，点正文或「点击显示全文」可跳过打字。烟花开始后可进入星空长廊，沿中线前进看两侧照片。左上角可返回小屋或古城。

## 设置与存档

点击进入后，右上角扬声器控制背景音乐、环境音和音效。声音全部由 Web Audio 实时合成，切换场景时环境音会交叉淡化。切到后台自动暂停，返回时保留手动静音状态。「?」中可调整总音量（默认 100%，保存在 `birthday.volume`）、查看操作、选低中高画质或二次确认清空进度。低档关闭阴影并减少粒子，手机像素比最高 1.25。系统启用减少动态效果时关闭镜头起伏、打字、烟花等效果。

小屋和星空长廊使用夜色环境反射，古城使用夕阳反射，中高画质开启 GTAO 接触阴影和飘落花瓣，系统启用减少动态效果时关闭花瓣。

进度保存在当前浏览器、当前站点的 localStorage，含回忆、礼物、石门和已访问场景。刷新后点「继续探索」可恢复小屋或古城的位置和朝向。长廊、无位置的旧存档和无法站立的位置都从场景入口开始。封面「重新开始」直接清空进度，保留画质。

不同网址来源之间不共享存档。换浏览器或从在线版转到离线版时，在「?」中点「导出进度」。若浏览器无法自动复制，请手动复制选中的进度码。在目标页面进入游戏，点「?」中的「导入进度」，粘贴后再点一次「导入进度」。有效的进度码会覆盖本地进度并刷新页面。

## 画面与素材（v14 写实客厅）

客厅已改用写实 PBR 流程：Three.js 实时渲染（ACES 色调映射、GTAO、泛光、暗角），扫描贴图在 `models/hypbr/`（橡木地板、胡桃木、米色灰泥墙、棉麻/华夫格/丝绒/人字纹羊毛等），家具模型在 `models/living/`，夜色 HDRI 在 `hdri/living_night.hdr`。素材来源：Poly Haven（CC0）扫描贴图/模型/HDRI，以及 `blender/living/build_v14.py` 生成的自建模型（布艺沙发、毛毯、蘑菇灯）；`blender/living/ph_assets.py` 负责把 Poly Haven 模型清理压缩后导出。客厅窗外是真实摄影的黄昏树景 `hdri/window_view.webp`（Pexels 10045911 by Chris F，裁切+偏蓝调色+虚焦处理，贴图在 `house.js` 的 `livingWindow()` 里配置）。低/中画质下部分柔光与阴影会简化。

## 自定义 config.js

- to 和 from 是信件称呼与签名。可用 /?to=小雨&from=阿南 临时覆盖，正文仍由 letter 决定。改好正式信后设 letterSample 为 false。
- cities 中 line 是示例句，ticket 是票根描述，photo 留空显示标有「示例占位」的插画。可换成 './photos/changsha.jpg' 等本地路径，建议横向 3:2。礼物名称与文案改 gifts。
- edition、sign、loading、enter、resume、reset、portrait、fallback 控制封面。guide、fingers、instructions 为桌面、手机和路线提示。help、quality、levels、sensitivity、volume、confirm、cancel、joystick 为设置与控件文案。envelope、skip、gallery、visit、back、returnCity 控制结局和长廊。
- guideMs 和 typeMs 分别为引导停留和逐字间隔毫秒数。ratio 按低、中、高设置像素比上限。
- gate 留空时关闭入口暗号。设置后需完整匹配才能进入，gateHint 和 gateWrong 控制提示。暗号在前端源码中可见，仅用于互动。

## 离线包

在 Windows 项目根目录运行 `node tools/build-offline.mjs`，脚本用系统 PowerShell 的 `Compress-Archive` 生成 `dist/birthday-web-offline.zip`。完整解压后打开 `birthday-web` 文件夹，双击 `start.bat`，浏览器会自动打开。离线运行无需安装 Node 或联网。如果自定义了照片，请把照片按配置的相对路径放进解压后的文件夹。

仅使用本地 Three.js 0.180.0，保留 vendor/three.module.js 与 vendor/three.core.js。无需安装依赖。需要 WebGL 2，加载失败时显示文字提示。

## 测试怎么跑

在项目根目录运行 `node tests/smoke.mjs`。脚本会复用 `http://127.0.0.1:18763/` 上的小屋服务。若服务未启动，脚本会启动 `server.cjs`，并在结束时关闭自己启动的服务。

同一命令也会在无头 Chrome 中用 `OfflineAudioContext` 分别渲染 3 秒音乐、各场景环境音、各音效和混音，检查峰值不超过 0.99、均方根（RMS）大于 0，并单独检查静音。页面测试还会检查点击进入后音频启动、音量保存与恢复、模拟页面隐藏与手动静音，以及浏览器没有 `AudioContext` 时能否继续进入。

测试使用本机 Chrome 和已有的 `playwright-core`。优先从项目解析该模块，找不到时使用 `D:/dsh1/artemis-christmas-spaceship/node_modules/playwright-core`。Chrome 默认路径为 `C:/Program Files/Google/Chrome/Application/chrome.exe`，可用环境变量 `CHROME_PATH` 覆盖。

脚本在独立的无头浏览器会话中以低画质、560×380 视口运行。它会检查门、遮挡、碰撞、台阶、回忆、礼物、画质和存档重置，不会清空日常浏览器里的存档。全部通过时退出码为 0。
