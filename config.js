// 示例占位。photo 填本地相对路径，空字符串使用插画。
export const CONFIG={
 // 收信人与落款，可用网址参数 to 和 from 覆盖
 to:'宝贝',from:'远方的我',
 // 封面、引导和帮助
 edition:'生日特别篇',loading:'正在点亮小屋…',enter:'点击进入',resume:'继续探索',reset:'重新开始',
 // 可选入口口令。留空时关闭口令入口。
 gate:'',gateHint:'请输入暗号',gateWrong:'暗号不对',
 fallback:'小屋暂时无法加载。请使用支持 WebGL 2 的浏览器，开启硬件加速后刷新。',portrait:'横屏体验更佳',
 guide:'WASD 移动\n拖动画面转向，点击锁定鼠标，Esc 释放\n对准物件按 E 互动',
 fingers:'左侧摇杆移动\n右侧滑动转向\n对准物件轻触互动',
 help:'探索指南',quality:'画质',levels:['低','中','高'],confirm:'确认清空全部进度',cancel:'取消',
 instructions:'进屋后，左侧电脑通往古城。寻找四件礼物，点亮莲池，进入内殿。',joystick:'移动摇杆',
 // 探索目标，{x} 会替换为存档中的收集数量
 objectives:{
 memories:'看看墙上的照片、票根和餐桌，把五座城市的回忆找出来（{x}/5）',
 computer:'去角落的电脑前，按 E 接入莲华古城',
 gifts:'找到四件礼物：A 高台、B 回廊、C 莲池边、食物补给点（{x}/4）',
 temple:'内殿开启了，去看看最终空投'
 },
 // 视角灵敏度、总音量与分享操作
 volume:'音量',
 sensitivity:'视角灵敏度',share:'复制分享链接',copied:'链接已复制',manualCopy:'请手动复制链接',
 // 进度码复制、粘贴和校验提示
 exportSave:'导出进度',importSave:'导入进度',saveBefore:'请复制下面的进度码',saveAfter:'进度已复制',saveBad:'进度码无效',
 savePaste:'粘贴进度码后，再点「导入进度」',
 // 终章与长廊
 envelope:'拆开信封',skip:'点击显示全文',gallery:'回忆长廊',visit:'走进回忆长廊',back:'返回小屋',returnCity:'回到古城',
 // 引导、打字间隔（毫秒）与各档像素比上限
 guideMs:5500,typeMs:95,ratio:[.75,1.15,1.6],

 // 关门时门洞被占用的提示和补给箱合盖操作
 blocked:'门洞被挡住了',closeChest:'合上补给箱',
 home:'异地补给小屋',city:'莲华古城',memory:'五城回忆',lotus:'莲花印记',sample:'示例占位',
 start:'点击探索　·　WASD 移动　 E 互动',touch:'左侧移动　右侧滑动视角',walk:'沿石板路走近木门',use:'按 E ',tap:'点按',view:'查看',open:'推开木门',closeDoor:'关上木门',openTemple:'打开内殿门',closeTemple:'关上内殿门',link:'接入',fridge:'开关冰箱',sound:'环境音与音效',close:'关闭',
 sign:'长沙 ↔ 台州',plates:['湘 A','浙 J'],roads:['西湖 →','← 滕王阁','古城墙 →'],notes:['记得吃饭','今晚视频'],route:'长沙 — 杭州 — 南昌 — 衢州 — 台州',
 cities:[
 {name:'长沙',ticket:'茶颜 · 岳麓山 · 校园卡',line:'想和你再走一遍放学那条路。',photo:''},
 {name:'杭州',ticket:'西湖 · 船票',line:'风吹过湖面，我刚好看向你。',photo:''},
 {name:'南昌',ticket:'拌粉 · 瓦罐汤小票',line:'早起吃拌粉，汤分你一半。',photo:''},
 {name:'衢州',ticket:'辣鸭头',line:'嘴上说不辣，手已经去拿你的水了。',photo:''},
 {name:'台州',ticket:'海边照片 · 信封',line:'下次去海边，想牵着你的手。',photo:''}],
 food:['臭豆腐','茶颜杯','拌粉','鸭头','麦饼'],zones:['A','B','C'],quiet:'这里最安静',plate:'踩亮金色石板',chest:'打开补给箱',take:'收下',temple:'内殿',final:'最终空投',
 gifts:[['耳机','戴上它，就像我在你身边说晚安。'],['鼠标垫','下一局，我陪你守点。'],['睡眠耳塞','隔着两座城，也要睡个安稳觉。'],['补给食品：萨拉咪','打瓦累了吃点。']],
 letterSample:true,
 letter:'生日快乐，宝贝。愿以后的每一次出发，终点都是你。'
}
