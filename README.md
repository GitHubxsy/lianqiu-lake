# 飞跃练秋湖 · Lakebound Parkour

在练秋湖校园中完成一场第三人称计时赛。从湖西大道起跑，跨越双拱桥，沿月桥折返，跳过湖心浮岛，最后冲过湖畔咖啡厅的屋顶终点线。

![双拱桥连续跳台](docs/parkour-bridge.jpg)

## 开始游戏

使用支持 WebGL 2 的桌面版 Chrome 或 Edge。安装 Python 3.9 或以上版本后，在项目根目录运行以下命令，浏览器会自动打开游戏。

```sh
python3 -B start.py
```

Windows 可以双击 `Start.cmd`。默认地址为 [127.0.0.1:8765](http://127.0.0.1:8765/)。也可单独运行 `python3 -B build.py` 后打开根目录的 `Play.html`。构建使用 Python 标准库，游戏无需联网。成绩保存在当前浏览器和访问地址下。

## 操作

| 按键 | 动作 |
| --- | --- |
| WASD | 前后左右移动 |
| 鼠标拖动 | 调整镜头，向前跑时逐渐回正 |
| Shift | 按住加速 |
| 空格 | 跳跃，越过长椅、花坛和矮墙 |
| C 或 Ctrl | 滑铲穿过橙色横杆 |
| R | 回到最近的检查点，计时继续 |
| Esc | 暂停或继续 |

初次挑战可以先用普通速度。接近橙色边缘时按空格，朝荧光箭头指示的平台落地。跑到转弯平台中心时镜头自动转向，保持 W 即可继续前进。湖面青绿色浮台会横移，起跳前先观察它的方向。离开赛道后自动复位。

![湖面浮台](docs/parkour-water.jpg)

依次通过 6 个检查点后到达终点。90 秒内得金牌，120 秒内得银牌，完成比赛即可获得铜牌。

## 开发与验证

- `game/course.js` 定义赛道坐标、角色物理和检查点顺序，绘制和碰撞共用同一份平台数据。
- `game/parkour.js` 管理输入、赛道绘制、镜头、计时、结算与本地成绩。界面在 `game/parkour.html`。
- `build.py` 选择校园、列车和角色所需模块，打包到 `Play.html` 与 `game/dist/index.html`。原作的探索任务和车辆操作不进入跑酷主循环。
- 使用 Node.js 20+ 运行 `node --test game/parkour-test.cjs`，覆盖不同速度、帧率、障碍物、失足复位与检查点顺序。

## 来源

本项目 Fork 自 [linqiuu/lianqiu-lake](https://github.com/linqiuu/lianqiu-lake)，沿用原作者创作的练秋湖校园场景、角色及渲染代码。项目与华为无官方隶属关系，游戏化场景不可用于实地导航。

[Three.js 许可](game/LICENSE) · [MakeHuman 角色来源](game/portrait/SOURCES.md) · [CMU 动作素材说明](game/motion/README.md) · [车辆参考](game/sources-car.md)。原项目素材和代码的权利归各自权利人所有。
