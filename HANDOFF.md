# HANDOFF · birthday-web 项目交接（新会话先读这个）

> 写于上下文将满时。新会话读 `HANDOFF.md` + `README.md` 就能接上，不要重读全部历史。

## 项目是什么
送女朋友的生日礼物 3D 交互网页（Three.js，纯静态，零 npm 依赖）。用户 = YG。
- 本机目录：`D:\dsh1\birthday-web`
- 线上：https://21wyx.github.io/birthday-web/ （GitHub 仓库 `21wyx/birthday-web`，main 分支，GitHub Pages）
- 本地预览：`http://127.0.0.1:18763/`（`node server.cjs`；如果没在跑就后台启一个）
- 离线包：`node tools/build-offline.mjs` → `dist/birthday-web-offline.zip`（v13 时约 2.38MB）
- 测试：`node tests/smoke.mjs`（19 组，含音频/存档/位置恢复/入口暗号；无头 Chrome + 本机 playwright-core）

## 剧情/玩法（已定稿，别改）
- 第一层「异地补给小屋」：第一人称自由走，五城回忆（长沙、杭州、南昌、衢州、台州）藏在照片墙/票根/餐桌食物里，集齐 5 城触发照片墙彩蛋；屋里的电脑是古城唯一入口。
- 第二层「莲华古城」（无畏契约莲华古城风 · 原创低模重构）：A 高台开补给箱拿耳机、B 踩石板开旋转石门拿鼠标垫、C 莲池边石匣拿睡眠耳塞、食物补给点拿萨拉咪；四件集齐 → 四莲灯亮 → 内殿门开 → 最终空投（生日信 + 打字机 + 烟花）。
- 结局后可进「回忆长廊」星空画廊。
- 四件礼物：耳机、鼠标垫、睡眠耳塞、萨拉咪。文案/照片/生日信仍是示例占位（config.js），用户说真素材最后换。

## 下一步待办（2026-12-24 23:38，新会话从这里开始）

**新规矩（用户明确要求）**：以后任何下载素材、改代码、改模型、生成图片之前，先把方案说清楚（改什么、改哪里、花多少），**等用户明确同意再动手**。不要先下载了再说。用户嫌贵，说话要短。

**v15 屋外写实松树（2026-12-25 已完成，等 YG 看图）**：窗外照片不变，屋外程序化圆锥松树全部换掉。
- 素材：`.tmp/assets/models/fir_sapling/`（Poly Haven CC0 1k gltf，3 株原 15.7/15.1/12.5 万面）。
- 新脚本 `blender/night/build_trees.py`：Blender 5.2 无头减面到 a=22000 / b=19999 / c=18000 面，三株归原点合并导出 `models/night/fir_sapling.glb`（9.16MB，3 个 mesh 共用 2 套材质 1k JPEG 贴图，节点名 `fir_a/fir_b/fir_c`）。
- `house.js`：删掉 `pineCols`/`tree()`/76 棵循环 + 4 棵近树数组；新增 `forest()` 加载 GLB 克隆铺 **20 棵**（原 4 个近树位置保留，其余按原避让规则 scatter，高 3.2–6.2m，水平缩放 ×1.5 让树冠更满）；材质夜间调色 `color.setRGB(.66,.76,.9)`、`envMapIntensity .4`；`houseQuality` 可见数 低 4 / 中 10 / 高 20，高画质带阴影。
- `tests/smoke.mjs` 加 `/models/night/fir_sapling.glb`；`tools/build-offline.mjs` 白名单加 `models/night`。
- 已跑 `tests/smoke.mjs` 19 项全 PASS；离线包重建约 35.5MB。截图 `shots/v15-trees-front.png`、`v15-trees-front-wide.png`、`v15-trees-left-side.png`、`v15-trees-back.png`、`v15-trees-window.png`（脚本 `.tmp/shot_trees.cjs`）。
- 识图（Codex vision）最后评：写实度 7/10、夜景融合 6/10；仍偏稀疏，树冠明暗层次一般；如需再调可加冷色轮廓光/局部暖光或叠加两株增密。

## v18/v19 第 2/3 阶段：主角资产减面 + 材质复用（2026-12-25）
- `blender/living/lite_assets.py`：`plant_tall.glb` 减面导出，叶子 106,900→18,172、花盆 5,440→2,447、茎 7,008→3,153，总计 119,348→23,772 面；文件 5.73MB→2.73MB。原文件备份在 `.tmp/backup/plant_tall.glb`。
- **穿模修复（2026-12-25 01:32）**：用户截图指出的边柜红盆穿模真实存在——`mural()` 里的程序化花盆 `pot(-4.436,.334,-5.92,.351)` 放在地板、与边柜体（x -4.72..-4.20 / y .33..1.01 / z -7.17..-4.73）重叠；已把该 pot+pool 移到五城回忆挂画正下方 `z=-3.585`。另把 `frame_art` 从 x -4.76 移到 -4.66（原 x 与窗台板 x -4.92..-4.68 相交）；复拍 `shots/v20-sideboard-front.png` 识图确认正常。之前误用 `plant_small` 包围盒判断“没穿模”，实际对象是 mural() 的花盆。
- `house.js`：沙发抱枕改用 Poly Haven `pillows_ph.glb`（两个扫描抱枕，tris 6,362，scale .85，y .80），保留一个自定义锈色丝绒抱枕在右侧（x .44）；`tests/smoke.mjs` living 清单新增 `pillows_ph`（保留 `pillow_soft`）。
- 灯光收尾：主 SpotLight 8.4→8.0；落地灯点光 1.0→.85、glow 不透明度 .22→.17（压局部过曝）。
- 材质：现有 `hypbr`/扫描贴图 15 套够用，本轮未下载新 CC0 贴图（下载前需先给清单）；木材/织物/皮革颗粒留待后续按需补。
- 测试 19 项全 PASS；离线包重建 **34.16MB**（原 35.52MB）；截图 `shots/v18-*.png`（枕头/plant 调整后）、`shots/v19-*.png`（灯光收尾后）。
- 识图：新抱枕数量/大小自然，无悬空穿模；仍偏橙、红抱枕偏方、毛毯褶皱偏规则；边柜橙盆穿模是视觉误判（坐标/材质已核对 pot 底=1.012 在柜面 1.01）。

## v17 第 0/1/4 阶段：审计、物理修正、灯光/后期（2026-12-25）
- 审计：`.tmp/audit.cjs` → `shots/audit-baseline.json`。质量 2、1440×900、无头 SwiftShader（CPU，仅作基线）：home 194 mesh / 895,111 三角面（含 20 棵写实树约 40 万面、plant_tall 10.7 万面）/ 126 材质 / 101 贴图（最大 1200，7 张 >1024）；city 176 mesh / 129,510 面 / 32 材质 / 9 贴图（最大 512）。单帧 draw calls 445、绘制三角面约 146 万；3 秒只渲染 1 帧（软件光栅，真实 GPU 待测）。体积：models/living 19.8M、night 8.7M、hypbr 6.8M、city 1.8M、hdri 5.5M；zip 35.5MB。
- `house.js` 物理修正：相框落到柜面（y 1.389、x -4.76）；边柜两本书 y 1.034/1.083；毛毯抬到 .36；茶几杯/相册 y 调到 .832/.864；边几书 y .903；新增桌下/边柜前接触阴影 `pool`（y .358 / .336）。
- 灯光：窗口冷光 4.6→5.2 range 5.8；吊灯点光 .55→.5（0xfff6ec）；落地灯 .95→1.0 range 3.7（0xfff2e6）；串灯补光 .42→.36。
- `main.js`：EffectComposer 改用自己的 `WebGLRenderTarget(...,{type:HalfFloatType,samples:2})` 开 2× MSAA（原后处理路径丢抗锯齿）。
- 测试：`node tests/smoke.mjs` 19 项全 PASS；离线包重建 35.5MB。截图 `shots/v17-*.png`（`shots/review14.cjs v17 2`）。
- 识图：仍偏橙、落地灯局部过曝、边柜黄色花盆被误判穿模（实际坐标 pot 底=1.012 在柜面 1.01 上，疑为旁边地面高盆栽视觉重叠）；未做全局颗粒/UE。下一步第 2/3 阶段：主角资产减面/重做（plant_tall、沙发褶皱等）+ 材质库补缺，需先列下载清单。

## v16 客厅家具照真实照片调整（2026-12-25，待 YG 看图）
- 参考照片：`D:/dsh1/refs/furniture.html`（11 张 Pexels 免费实拍，`furniture/01..11-*.jpg` + `manifest.json`），建议方向 #01 夜景暖光 + #03 单椅/木茶几/书架 + #08 边柜摆件 + #04 米色沙发。
- `house.js`：
  - 新增 `roundTable(x,z)`：LatheGeometry 圆形橡木桌（半径约 .516m，高 .5m，3 条胡桃木斜腿），替换原 `table_modern`；桌面物品重新摆放（花瓶/干枝、2 杯、相册、书），碰撞块改 1.08×1.08。
  - 沙发抱枕加第 3 个（`velvet` 染 0xc18a6c 锈色），保留原两个；边柜新增 `frame_art`（靠墙相框 0.9 倍）+ 2 本叠书；`armchair` 皮革调哑（envMapIntensity .16、metalness 0、tint .9/.82/.74）。
  - 灯光：窗口冷光 0x8aa6ff 3.5→4.6/range 5.4；主 SpotLight 9.2→8.4；吊灯点光 .75→.55；串灯补光 .55→.42；落地灯 .85→.95/range 3.6；蘑菇灯 .38→.42。
- `tests/smoke.mjs` 的 living 清单把 `table_modern` 换成 `frame_art`；19 项全 PASS；离线包重建 35.5MB。
- 截图：`shots/v16-living.png`（主）、`v16-living-wide2.png`、`v16-living-window.png`、`v16-living-entry.png`、`v16-living-blanket.png`、`v16-living-right.png`、`v16-living-low.png`（脚本 `shots/review14.cjs v16 2`）。
- 识图（Codex vision）：氛围 8.5–9/10，写实 6–7/10（不同次评价有波动）；遗留：抱枕褶皱偏规律、接触阴影不足、夜景仍略偏橙、实时渲染有锯齿。

## 已完成（v1–v14）
> v15 屋外写实松树见上方「下一步待办」。另有实现细节：`house.js` 顶部 `forest()` 用 `models.loadAsync('./models/night/fir_sapling.glb')` 克隆 20 棵；`treeQuality`/`nightTrees` 由 `houseQuality()` 控制；截图脚本 `.tmp/shot_trees.cjs`。
- v14（2026-12-24）写实客厅第一版（按风格 2「温馨现代暖调」推进）：
  - 素材：Poly Haven CC0 模型（armchair / table_modern / pendant_globe / plant_tall / plant_small / sideboard / vase_ceramic / side_table / frame_art(未摆) / pillows_ph(未摆)），经 `blender/living/ph_assets.py` 清理后导出到 `models/living/`；原图在 `.tmp/assets/`（已 gitignore）。
  - Blender 自建：`blender/living/build_v14.py` → `sofa_modern.glb`（2.66×0.94×0.878 现代布艺三人沙发，AO 烘焙）、`blanket_modern.glb`、`mushroom_lamp.glb`。
  - 扫描 PBR 贴图（webp）在 `models/hypbr/`：`oak_wood_planks`(地板) `oak_veneer_light`(oak染色用) `black_walnut_veneer_01`(walnut) `beige_wall_001`(plaster) `cotton_jersey`(cotton) `waffle_oat`(sofaOat) `waffle_pique_cotton`(waffle) `velour_velvet`(velvet) `poly_wool_herringbone`(wool)。`world.js` 的 `hypbr` 表新增对应 kind（floor/oak/plaster/cotton/sofaOat/boucle/velvet/waffle/wool/walnut）。
  - 环境：`hdri/living_night.hdr`（Poly Haven warm_restaurant_night 2k）+ `hdr.js` 极简 RGBE 加载器，home 环境反射改用它（main.js 异步替换 scene.environment）。
  - `house.js` 的 `living()` 重写：左墙夜景窗（canvas 城市暮色）+ 亚麻窗帘 + 边柜 corner；沙发/毛毯/抱枕；table_modern + 花瓶干枝/马克杯/相册；吊灯球灯 + SpotLight(readingLight，2048 阴影)；单椅；边桌；落地灯；串灯降亮；后墙改为奶油灰泥 + 踢脚线；地毯改人字纹羊毛米白。
  - 光照/调色：main.js exposure 1.05、environmentIntensity .42、bloom .20/.15、OutputPass 暖调减弱；`night()` 半球光改冷。
  - 测试：`tests/smoke.mjs` 资源清单与 held 路由（oak_wood_planks/orm.webp）已更新，全 19 项 PASS。
  - 离线包：`tools/build-offline.mjs` 已加 hdri 与新贴图目录 → zip 约 25MB。
  - 截图：`shots/v14-living*.png`、`shots/v14-all-*.png`；识图用 `.tmp/see.ps1`（Codex gpt-6.3-astra 看图，OVH vision 常 429）。
  - 已知短板：沙发/毛毯造型还偏规整（缺自然褶皱）、单椅皮革高光略强、无光照烘焙；写实度自评 6.5–7/10。
  - 打磨轮（同日）：沙发 `soften()` 细分+噪声位移（16.6k 面）、AO 改 1024/margin12；新增 `pillow_soft.glb`（抱枕中心凹陷减半、位移+细分）；毛毯重做不规则竖褶+弯曲下摆+3mm solidify+流苏长短/角度随机（12.3k 面, AO1024）；单椅 arm 贴图 G 通道压哑光(G≈192)/金属度≈0 + envMapIntensity .26；吊灯缩到 .86；曝光 1.05、envIntensity .34、hemisphere .48、bloom .14/.10、`shadowMap.type=PCFSoftShadowMap`、GTAO samples 16；`label()` 改等比字体缩放修复路线牌文字拉伸（route 标签宽 1.64）；新增 `waffle_rust`（毛毯暗砖红）贴图；`tests/smoke.mjs` 清单更新为 `pillow_soft` + `waffle_rust`（去掉 waffle_pique_cotton），19 项全 PASS；离线包重建。
  - 识图评分 7.2/10（最后一轮），遗留：抱枕/蓝书接触感、座靠垫褶皱、布艺垂坠。所有素材下载与临时脚本在 `.tmp/`（含 API key 的 see.ps1，已 gitignore，别提交）。
  - 用户要求「不要写长沙到台州」：`config.js` 的 `route`（客厅路线牌文字）置空，`house.js` 的 `label(C.route…)` 加 `if(C.route)` 守卫；虚线路线图保留、五城回忆文案不变。随后用户要求「房子前面那个改成🐷之家」：`config.js` 的 `sign` 设为 `'🐷之家'`（门牌 + 封面副标题都显示它）。`label()` 重写：图集放大到 1024、单元格 512×84（`LC`），按 `w/h` 做水平比例 `sx` 让字形不变形，字体链加 `"Segoe UI Emoji"`；重截 `shots/v14-door-sign*.png`、`shots/v14-cover-sign.png`。
  - 用户要求「房子外面关于地点的都删」：`config.js` 的 `plates`（湘 A/浙 J 门牌）、`roads`（西湖/滕王阁/古城墙路牌）置空，行李箱上 杭州/南昌/衢州 贴纸那行直接删掉；`house.js` 门牌与路牌（含立柱）加 `if(C.plates.length)` / `if(C.roads.length)` 守卫。屋外只剩「🐷之家」门牌；屋内五城回忆/照片墙/票根不动。重截 `shots/v14-front-garden.png`、`v14-front-door.png`、`v14-front-signpost.png`。
  - 用户要求恢复三块路牌+立柱、行李箱 杭州/南昌/衢州 贴纸：`config.roads` 恢复、`house.js` 行李箱贴纸那行恢复（`config.plates` 仍为空，门牌两侧车牌保持删除）。
  - 窗外重做：`cottage()` 左墙改成真开口（上下左右 4 段墙），`livingWindow()` 去掉 canvas 假城市，改为真实摄影夜景 `hdri/window_view.webp`（Pexels 35523210 by Ozan Aldemir，1.134:1 裁切、0.5px 虚焦、亮度 1.22，toneMapped:false）+ 透明玻璃反光层；`night()` 月光改从左侧照来（-7,12,5, 2.3）让光从窗口进来，松树从 `lit()` 改 `finish('grass')` 受光并加 4 棵窗外近树，`main.js` 加 `homeFog=FogExp2(0x232c44,.011)`（只在小屋场景开），窗边冷光 `light(-4.2,2.05,-5.85,0x8aa6ff,3.5,4.8)`。之后用户指出「小屋周围是树，窗外不该是城市高楼」：`hdri/window_view.webp` 换成真实摄影树景（Pexels 10045911 by Chris F，居中 1.134:1 裁切、brightness 1.2、G×.96/B×1.14 偏蓝、0.5px 虚焦）。窗外结构（墙洞/玻璃/冷光/月光/雾）不变。识图窗外自然度 7–7.5/10。tests 19 项 PASS。

## 已完成（v1–v13）
- v1–v6：初版、改进包、小屋美术（纹理由 hypbr PBR）、Sculta 模型接入（冰箱/床头柜/古城 10 件石构件）、古城重做
- v7：交互修补（视线遮挡、子步进防穿墙、门洞提示 toast、宝箱可开关、台阶真实高度）+ tests/smoke.mjs
- v8：封面真实加载进度条（LoadingManager）+ 古城 GLB/PBR 贴图懒加载（首次进古城才加载）+ 8 秒兜底
- v9：PMREM 环境反射（小屋夜景 / 古城傍晚）、GTAO、圆角软垫/布料褶皱、Sculta 沙发+书桌、远景剪影+落花
- v10：WebAudio 程序化 BGM + 分场景环境音 + 新音效 + 音量滑条（localStorage）+ 隐藏静音 + 离线音频自测
- v11：原地恢复（位置/朝向）、导出/导入进度（JSON）、可选入口暗号 `config.gate`、`serve.ps1`（PowerShell 静态服务器兜底）+ `start.bat`、离线包构建
- v12：Blender 5.2 无头做客厅样板间 6 个 GLB（sofa/blanket/pillow/coffee_table/vase/floor_lamp，`models/living/`）+ Cycles OptiX 烘焙 AO；生成脚本 `blender/living/build.py`
- v13：「第一眼惊艳」视觉冲刺（多轮看图迭代）：月色夜空、层叠远山、暖窗、客厅聚焦光、古城夕阳构图、发光玫色大莲花、青绿水面与动态反射（着色器近似）

## 关键技术信息
- Three.js 0.180 本地：`vendor/three.module.js`、`vendor/three.core.js`；addons 在 `vendor/jsm/`（GLTFLoader、OrbitControls、BufferGeometryUtils、RoundedBoxGeometry、SimplexNoise、postprocessing/EffectComposer、RenderPass、UnrealBloomPass、OutputPass、GTAOPass、Shaders…）
- 主要代码：`main.js`（渲染循环/交互/存档/设置/进度条/音效接入）、`world.js`（场景/材质系统 finish/bake/applyPBR/LoadingManager/loader）、`house.js`（小屋全部几何 + 家具加载）、`city.js`（古城全部几何 + 模型懒加载 loadCityModels）、`chapters.js`（回忆长廊）、`audio.js`、`letter.js`、`config.js`（全部文案/示例内容/参数）、`index.html`、`style.css`
- 材质管线：`finish(kind,color)` → `bake(parent)` → `applyPBR` 用 hypbr 贴图（`models/hypbr/<folder>/{albedo_delit,normal,orm}.webp`）；hypbr 目录含：american_walnut_floor、waffle_cotton_linen、brushed_anodized_plate、red_sandstone_ashlar、sandstone_flagstone_patio、cushion_moss、brushed_satin_brass
- 画质档：0低/1中/2高（localStorage `birthday.quality`；`birthday.sensitivity`、`birthday.volume`、进度 `birthday.v2`）
- 存档 key `birthday.v2`：memories/gifts/gate/visited/last/pos{x,z,yaw}
- 入口：封面 `#enter`，加载进度 `#loadbar`/`#loadpct`；`config.gate` 非空时显示 `#gateInput/#gateGo`

## 工具链（本机）
- **Blender 5.2.0 LTS**：`D:\Program Files\Blender Foundation\Blender 5.2\blender.exe`（无头 `-b --factory-startup --python script.py`；Cycles 可用 RTX 5060 CUDA/OptiX）
- **Sculta**：`npx --yes sculta-3d eval --strict --critique --scene --out x.glb --render x.png --size 1024 x.sculta`（语法见 `models/nightstand.sculta`、`models/fridge.sculta`；Z-up → GLB 自动 Y-up）
- **Hullyeah**：`npx --yes hullyeah-3d eval --load x.glb ...`（WASM 版用 `--load` 不能用 `load()`）
- **hypbr**：仓库 wrong-nebula/hypbr（500 材质，webp + JSON；下载用 gh api blob，注意 `aux.webp` 是 Windows 保留名要改名）
- **Rootcause/BoneDry/tinyNeDO/Jolteon** 也试过（结果在 shots/ 之外，不必重做）：Rootcause 树 15k 面太重、BoneDry 可行、tinyNeDO 需 WebGPU、Jolteon 无预编译二进制
- Codex CLI：`C:\Users\21\AppData\Roaming\npm\node_modules\@openai\codex\bin\codex.js`；用 `gpt-6.3-astra` + telangpuai（端点 `https://telangpuai.com/v1`，key 在本地 `_codex_v*.ps1`，勿提交）；跑法模板见 `_codex_v13.ps1`（`--ignore-user-config --skip-git-repo-check -m gpt-6.3-astra -c model_reasoning_effort="high" --sandbox danger-full-access`）；**prompt 里别带双引号**（PS 5.1 会把参数拆散），用 `@() | & node ... *> log` 结束 stdin
- GitHub 推送：本机 `git push` 到 github.com 会 connection reset，改用 GitHub API（流程脚本参考 `D:\dsh1\.tmp\gh-push-v13.cjs`：创建 blobs/tree/commit，PATCH main 引用；树里 `sha:null` 可删文件）；等 Pages 构建（`gh api repos/21wyx/birthday-web/pages` 的 status=building→built）
- 识图：本地 `D:\dsh1\tools\vision.mjs` 常被限流 429；Codex 能让 gpt-6.3-astra 自己看图（v3/v13 都这么迭代的）

## 当前最重要的待办（用户的明确方向）
用户觉得之前的「精致风格化低模」不对味，**现在要的是写实游戏画面**：
- 先做**客厅样板间**（温馨现代真实的公寓），做到满意再推其他房间和古城
- 允许用 CC0/CC-BY 现成写实模型和扫描贴图（Poly Haven、ambientCG、Sketchfab CC 授权等）
- 真素材（照片/信/语音）和手机适配最后再做；用户暂时先别做，先讨论/看参考
- 用户嫌 token 贵，之前估过：写实客厅单轮 300K–600K tokens，做到满意 0.8M–1.5M；整套 3M–6M。省钱：缩小单次范围、medium reasoning 用于简单任务、反馈一次说清

### 风格选择 + v14 客厅样板（进行中）
- 用户说「继续」后按 **风格 2 温馨现代暖调** 做了 v14 第一版（见上）。画廊仍在：**http://127.0.0.1:8899/**（`D:\dsh1\refs\serve.mjs`）
- 下一步：等 YG 看 `shots/v14-living.png` 等反馈（可再迭代沙发/毛毯褶皱、单椅皮革、光照冷暖）；满意后把同一套材质/光照/素材管线推到卧室、厨房、书房 + 莲华古城；手机适配与真素材最后做。
- 方案要点：写实 PBR 实时场景（不做 3DGS/照片级）；真实比例/扫描 PBR 贴图/HDRI/ACES/暗角/接触阴影。

## 其他提醒
- 用户偏好：直接干活、别问太多、完成后主动汇报；手机先不管；真素材最后搞；不要动 `D:\dsh1\birthday-web\dist\` 以外无关目录
- 用户文件操作：删除/覆盖/移动/安装等要先问（只读随意）
- `D:\dsh1\birthday-web\.gitignore` 已忽略 `_codex_*.ps1`、`codex-*`、`brief.md`、`improve*.md`、`shots/`、`dist/` 等
- 残留：`D:\dsh1\.tmp\` 是临时脚本；`D:\dsh1\refs\` 是参考图；`shots/` 里 v1–v13 截图很多
- 此前误提交过 `integrate-v4.md` 到仓库（无害）
