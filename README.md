# 疾速滑行 · 樱海来风 v5.2

用支持 WebGL 2 的桌面浏览器打开单文件游戏。按 W 出发，A/D 或左右方向键转向，S 刹车，Shift 点按蹬一次、按住连续蹬地。Esc 暂停，Backspace 重新挑战。实时演示使用固定种子和自动按键，左下角显示当前帧率。

## 在路上

不转向时保留辅助选线。第一次按下左右方向键后，本局由你自己选线。约 646 米起可在路面重叠段右转进入湖上支线，约 794 米回到主路。之后每 640 米有一次机会。支线绕开主路车辆和特技点。

按下空格立即起跳，轻点小跳，持续按住约 0.18 秒达到最大跳高。空中可用 A/D 调整方向。起跳后左键翻板，按 W 加左键跟翻，右键抓板，按方向键可换抓板方向。空中双键在约 105 毫秒内一起按下可转板 180°，带方向键则向对应方向转体 360°。完成一个空中动作后可以直接接下一招，转体和翻板过晚会自动调整落地姿势，未完成的动作不额外计分。动作不会排队补发。

地面右键横滑，按住可持续减速。靠近扶栏、长台和墙面按右键进入，空中下降时也能接杆。空格随时离杆，接近末端再起跳得分更高。带圆环的提示为可选挑战。每四个动作锁分，连续不同动作逐步提高倍率，碰撞保留连招、分数和按键状态。

## 开发

使用 Node.js 22，在项目根目录运行以下命令。单文件内嵌 Three.js、模型与游戏代码。

```powershell
node pack-model.mjs --base
blender --background --factory-startup --python-exit-code 1 --python atelier.py
node pack-model.mjs
blender --background --factory-startup --python-exit-code 1 --python tests/check_blender.py
node build.mjs
$env:LONG='1'
node --expose-gc --experimental-test-isolation=none --test tests/*.mjs
```

已内置游戏模型，只打包网页可单独运行 node build.mjs。

## 骨骼与动作

sculpt.mjs 生成基础几何体。atelier.py 在 Blender 5.3 中建立 20 骨绑定和 54 个细节部件，保存 dist/Sora-v5.0.blend 和游戏细节数据。pack-model.mjs 将细节和基础模型打包为 18 关节的 Resources/Sora.glb。编辑版额外包含 Root 和 Neck。游戏通过 src/scene.js 实时解算肘膝和抓板位置，Blender 内含 49 帧蹬地与压低重心参考动作，游戏以关键帧插值和实时 IK 控制。修改生成脚本可重建模型，直接在 Blender 里修改后通用导出会丢失自定义绑定表。

按参考视频 1 的抓板及上杆段设计侧绕和伸臂，按视频 2 的高速及横滑段调整低机位和侧倾。运行 tests/pose.mjs 检查投影、手脚接触与镜头倾角。

短发和领结分别由 Bob、Bow 骨骼驱动。贴墙复测网页从 258 米自动开始，315 米后循环。tests/wall.mjs 用真实街道网格检查镜头到头、脊柱和滑板的视线。

## v5.2 验收入口

岔路复测从 3859 米开始，转入湖上支线后回到主路。实时演示页面使用固定种子，支持 MediaRecorder 和 canvas.captureStream 的浏览器可点击右下角按钮，将游戏画面和 HUD 录制 15 秒并在本地下载，不采集桌面或麦克风。

tests/city.mjs 验证并线、车流及坡度，tests/demo.mjs 验证自动演示。路面和边界共用参数，路口以两个可行驶区间的并集近似。主路使用纵向高度曲线和横向 S 弯，未实现 180 度回头弯。行人活动限于步道，信号灯为布景。天空使用内嵌的 Higgsfield 手绘风背景并叠加远山，未实现体积光线步进。

## 樱海来风

Resources/atlas.jpg 是 Higgsfield 生成的四区材质，依次用于水手领刺绣、树冠花簇、住宅和车窗。运行时添加随头部摆动的发丝、立体阳台和弧面车身。Resources/sky.jpg 为 v5.1 生成的 1920×1080 背景，构建时直接内嵌。游戏使用 v5.0 的角色骨架，发饰和领饰在加载后跟随骨骼。天空云层、暖色光照、樱花树、花瓣和商店灯笼属于游戏场景。

高速碰到路缘会轻微减速并转向道路内侧。贴近停靠车辆会提前避让。行驶中的车辆仍有擦碰反馈。没有自动复活、里程倒退或碰撞扣分。Backspace 仍能手动重开。
