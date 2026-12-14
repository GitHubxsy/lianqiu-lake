# 练秋湖逐光 · Lakebound

在练秋湖双拱桥上踏上磁悬浮板，绕校园竞速两圈。首圈滑过的路径会留下青色光轨。第二圈路面坠落，你必须沿着自己画出的轨迹，追上金色残影。

![练秋湖双拱桥起跑](docs/parkour-bridge.jpg)

## 开始游戏

使用支持 WebGL 2 的桌面版 Chrome 或 Edge。安装 Python 3.9 或以上版本后，在项目根目录运行以下命令，浏览器会自动打开游戏。

```sh
python3 -B start.py
```

Windows 可以双击 `Start.cmd`。默认地址为 [127.0.0.1:8765](http://127.0.0.1:8765/)。也可单独运行 `python3 -B build.py` 后打开根目录的 `Play.html`。构建使用 Python 标准库，游戏无需联网。成绩保存在当前浏览器和访问地址下。

## 操作

第一次玩建议先按 **P** 看完整回放，随时可按 **T** 接管。手动起跑时按住 **D** 再按 **Enter**，越过第一道红色挡板后换 **A**。遇到断桥，在金色箭头尽头按空格起跳。

| 按键 | 动作 |
| --- | --- |
| Enter / R | 开始 / 立即重试 |
| A、D 或左右键 | 转向、选择压轨侧、空中微调 |
| W、S 或上下键 | 加速、制动 |
| 空格 | 跳跃，倒挂时松板下落 |
| F 或左 Shift | 轨道上方与下方切换 |
| P / T | 观看获胜回放 / 接管回放 |
| B / K | 回退三秒练习 / 从倒挂位置练习落环 |
| Esc | 回到菜单 |

![第二圈光轨](docs/parkour-water.jpg)

### 西岸落环

第二圈接近红色风轮时翻到光轨下方，连续穿过两个风轮。进入青色圆环时按空格，让悬浮板落到金环附近的下层轨道。过早或过晚都会错过落点，继续沿原轨滑行则会多绕一大圈。

## 开发和测试

- `game/course.js` 使用 120 Hz 固定步长模拟。轨道按首圈的三维采样点和累计距离生成，残影按采样时间移动。按 P 时使用与玩家相同的运动和碰撞计算。
- `game/parkour.js` 绘制练秋湖赛道、悬浮板、光轨和追逐镜头，处理键盘与合成音效。`game/parkour.html` 提供中文界面。
- `node --test game/parkour-test.cjs` 验证回放、轨道变化、交叉处锁轨、碰撞、释放窗口和回退练习。

## 来源

双圈留轨机制和操作参考 [Subway Game](https://github.com/avenoxai/subway-game)。练秋湖版独立实现赛道、物理、回放和界面。

本项目 Fork 自 [linqiuu/lianqiu-lake](https://github.com/linqiuu/lianqiu-lake)，沿用原作者创作的练秋湖校园场景、角色及渲染代码。项目与华为无官方隶属关系，游戏化场景不可用于实地导航。

[Three.js 许可](game/LICENSE) · [MakeHuman 角色来源](game/portrait/SOURCES.md) · [CMU 动作素材说明](game/motion/README.md) · [车辆参考](game/sources-car.md)。原项目素材和代码的权利归各自权利人所有。
