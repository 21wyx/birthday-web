# v4 · 把 Sculta / Hullyeah / hypbr 资产接进主小屋页面

目标：把已经验证过的外部资产接进 `house.js` 的现有场景，保留 v3 的全部氛围、交互、存档、画质档、结局与长廊逻辑。零新增依赖（three 仍用 `./vendor/three*.js`，加载器用已有的 `./vendor/jsm/`）。

## 可用资产（都在 `models/`）
- `nightstand-baked.glb` — 床头柜（Sculta 建模 + Hullyeah 烘焙，内嵌 albedo/normal/ORM，17 个分件，Z→Y up 已转换）
- `fridge.glb` — 双门冰箱（Sculta 建模，分件节点名：`body`、`freezer`、`door`、`gap`、`handle_top`、`handle_bottom`、`mag_a/b/c`、`note`、`foot_0..3`）
- `models/hypbr/american_walnut_floor/{albedo_delit,normal,orm}.webp` — 胡桃木地板
- `models/hypbr/waffle_cotton_linen/{albedo_delit,normal,orm}.webp` — 华夫棉麻（沙发/床品）
- `models/hypbr/brushed_anodized_plate/{albedo_delit,normal,orm}.webp` — 拉丝阳极氧化金属

注意：**不要**引用 `aux_map.webp`（已删）。`models/viewer.html` 里已有 GLTFLoader 加载范本；`index.html` 的 importmap 需要加 `three/addons/`（指向 `./vendor/jsm/`）或直接按相对路径 import。

## 要做的事

### 1. 卧室床头柜换成 `nightstand-baked.glb`
- 现状：`house.js` 的 `bedroom()` 里约 684–693 行是程序化床头柜（`box(2.476,.62,...)` 等 + 台灯 `shade(...)`），位置大约 x=2.476, z=-7.333
- 用 GLB 替换它（含台灯/书/拉手），脚底落地、朝向朝向床（正脸朝 -x 或房间内侧，自己看场景坐标确认），尺寸约宽 0.56 深 0.46 高 0.93，可稍微缩放匹配原床头柜占地
- 原来的床头灯光 `light(...)` 可以保留（GLB 的灯罩是自发光），把灯光的坐标挪到 GLB 台灯位置附近
- 保留这里的碰撞/占地（`block(2.478,-7.313,.642,.619)` 可保留或按新体量微调）

### 2. 厨房冰箱换成 `fridge.glb`
- 现状：`house.js` 的 `kitchen()` 里约 800–830 行：先建静态内胆+搁架+瓶罐（800–816），然后建 `const fridge=group(4.884,.36,-1.108)` 的“门组”（818–827），`target(4.456,1.579,-1.19,C.fridge,()=>cold=!cold)`，`ticks.push(... fridge.rotation.y += ...)` 让门打开
- 替换方案：
  - 原静态内胆（800–816）和程序化门组（817–827）都不要了，换成加载 `fridge.glb`，放到厨房原来冰箱的位置，正面朝厨房
  - 保留 `cold` 开关和 `target(...)` 位置（可按新模型微调目标点坐标，但保持 `C.fridge` 标签）
  - **门要能打开**：把 GLB 节点按名字分组——下门相关（`door`、`handle_bottom`、`mag_a/b/c`、`note`、`gap`）和上门（`freezer`、`handle_top`）分别重挂到铰链 pivot 组上，`cold=true` 时绕竖直轴向外转开（约 90°~100°，带缓动，同现有 ticks 写法）；`body`、`foot_*` 不动
  - 模型 0.60×0.66×1.72，比原来矮/窄一点，按原来占地摆好，底边贴地
  - 加载失败时要有兜底（隐藏占位或控制台警告，不要把页面搞崩）

### 3. hypbr 贴图用到场景材质
- 木地板：地面 `finish('floor',...)` 的材质或地板顶面改用 `american_walnut_floor` 的 albedo+normal+ORM（repeat 平铺，注意不要拉丝、比例 1m 左右重复 1–2 次；只给水平地面，墙/屋顶不要乱套）
- 沙发/床品：给 `cloth(...)` 的布艺材质（沙发、床单/枕头）套 `waffle_cotton_linen`，repeat 小一点让纹理不糊（可用 0.3–0.5m 一次），颜色乘上原色避免太灰
- 金属：冰箱门/水槽/龙头/锅等 `finish('steel',...)` 的材质用 `brushed_anodized_plate`（albedo+normal+ORM），金属度/粗糙度以 ORM 为准但保持合理，别全反射刺眼
- 贴图加载是异步的：`TextureLoader` 加载 `models/hypbr/.../*.webp`，作为 `MeshStandardMaterial` 的 `map/normalMap/roughnessMap/metalnessMap`，albedo 设 `colorSpace = SRGBColorSpace`；在加载完成前页面先正常显示（纯色），加载完自动替换/重设材质（`material.needsUpdate = true`）
- 注意贴图文件在 `models/hypbr/`，网页从根路径 `index.html` 打开时路径要写成 `./models/hypbr/...`
- 确认手机端 WebP 正常（Chrome/Safari 都支持）

### 4. 保持与自查
- 不改 `config.js` 既有字段；不动古城、长廊、封面、存档、画质档逻辑
- 加载 GLB 时如果用了 `three/addons` 的 GLTFLoader，注意 index.html importmap 与本地 `vendor/jsm/loaders/GLTFLoader.js`（还有 `BufferGeometryUtils.js`）路径正确
- 用无头 Chrome（`C:/Program Files/Google/Chrome/Application/chrome.exe` + `require('D:/dsh1/artemis-christmas-spaceship/node_modules/playwright-core')`）验证 `http://127.0.0.1:18763/`：
  - console 无 error、无 404
  - 走进小屋、卧室能正常渲染（有 GLB 床头柜和贴图）
  - 厨房冰箱 GLB 加载成功、按 E 开关门动画正常（`target` 还在）
  - 原五项回忆、电脑进古城、存档/重置/画质切换仍正常
  - 截 1440×900 的卧室、厨房、客厅各一张到 `shots/v4-*.png`
- 最后把改动和验证写进 `codex-v4-final.txt`
