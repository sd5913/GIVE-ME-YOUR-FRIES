# Gameplay guide

[Back to the showcase](../README.md) · [简体中文](#简体中文)

This guide describes the full-body game at commit fe3fa6a. Camera and Keyboard control the same routes.

## Camera setup and practice

Allow camera access, choose your device, and stand where your shoulders, elbows and hands stay visible as you move. Complete the standing calibration. The practice sequence asks for three flaps, a left lean, a right lean, a crouch and two practice grabs. These grabs are separate from the level inventory.

Practice advances when the corresponding movement is detected. If tracking is lost, return to the camera's view and continue. Camera permission and device selection use the browser controls.

## Choose a route

Lean left or right to change the highlighted option. Return upright before leaning again. To confirm, lift both elbows and flap down once while upright. Keep your elbows visible. After confirmation, a three-second countdown begins and pauses if tracking is lost.

The results menu uses leaning to choose and flapping to confirm. It offers retry, level selection and the next level when available. You can also select Practice moves again from the route menu.

## Fly, steal and escape

Flap to take off and climb. Lean to steer. Crouch to descend, then stand upright to stop actively descending. Without flapping, the gull gradually loses height.

Look ahead for a visitor holding fries. Steer toward their side, crouch to approach the tray, and follow the grab cue. You may pass targets. Once you stop near a tray, the visitor's anger countdown starts even if you have taken nothing.

Open either hand and close that same hand into a fist to take one fry. Reopen it before grabbing again. Both hands can work independently. Simultaneous grabs collect up to two fries when stock and carrying capacity allow.

To leave, spread your arms outward from the grabbing position, or lift both elbows and flap down. Holding an unchanged pose does not trigger an escape. The warning continues while you decide whether to steal again.

A visitor's hit drops the carried load. An obstacle collision removes one carried fry and briefly slows flight. Fries already delivered remain scored.

## Find your nest

Flap over crates, lean around obstacles and crouch beneath low passages. On the final approach, steer toward your own nest. When the aligned cue appears, hold your course. Arrival triggers the landing and delivery automatically.

## Routes

| Route | Current features |
| --- | --- |
| Flight School | Short introductory route, one visitor, capacity of three fries |
| The Great Fry Heist | Evening market, four optional targets, capacity of twelve fries; roughly forty seconds in route simulation, with actual duration depending on play |
| Aurora Cove | Night route, pose walls, a three-stroke headwind section, a crouching passage and an unlockable fry stand; capacity of nine fries |

Yoga-inspired stretches and balance challenges are a planned expansion for Aurora Cove.

## Keyboard controls

| Action | Keys |
| --- | --- |
| Choose a menu option | A / D or Left / Right |
| Confirm a menu option | Space |
| Flap, climb or escape a stand | W, Up or Space |
| Steer | A / D or Left / Right |
| Descend | Hold S or Down |
| Grab one fry at a tray | E |

Keyboard mode automatically approaches the tray when lined up and close enough. Mouse selection is also available.

## Run locally

From the repository root, run:

```sh
python3 -m http.server 8000
```

Open [the local game](http://127.0.0.1:8000/). Camera mode loads MediaPipe resources over the internet. Real camera comfort and device compatibility, including DJI and tablet cameras, require testing on the intended setup.

## 简体中文

[返回中文介绍](README.zh-CN.md) · [English](#gameplay-guide)

本指南对应 fe3fa6a 版本。Camera 摄像头与 Keyboard 键盘控制的是同一套关卡。

### 摄像头设置与动作练习

允许摄像头权限，选择设备，调整站位，让双肩、双肘及双手在动作过程中保持可见。完成站姿校准后，依次练习三次拍翅、左倾、右倾、下蹲和两次抓取。练习抓到的薯条不计入正式关卡。

动作被识别后，练习才会推进。追踪丢失时，重新回到镜头范围内继续。首次授权和设备选择通过浏览器界面完成。

### 选关与进入下一关

左右侧倾切换高亮选项，回正后才能再次侧倾切换。确认时保持身体回正，抬起双肘，再下拍一次。让双肘始终可见。确认后的三秒倒计时会在追踪丢失时暂停。

结算页面同样使用侧倾选择、拍翅确认，可以重玩、返回选关，或进入可用的下一关。选关页也可选择重练动作。

### 飞行、抓取与逃跑

拍翅起飞和升高，侧倾转向，下蹲下降，站直后停止主动下降。停止拍翅时，海鸥会逐渐降低高度。

提前观察拿着薯条的游客，向所在一侧靠近，下蹲降低高度，按提示进入抓取。可以跳过游客。停到薯条盒附近后，即使还没抓，游客也会开始生气倒计时。

任意一只手张开后握拳，抓一根薯条；重新张开才能再次抓取。左右手独立工作，两手同时抓取时，库存与容量允许即可取得两根。

想离开时，从抓取姿势主动向两侧展臂，或抬起双肘再向下拍动。一直保持相同姿势不会触发逃跑。犹豫期间，游客的倒计时继续进行。

游客击中会掉落当前携带的全部薯条。撞到障碍会掉一根并短暂减速，已经送回巢穴的分数保留。

### 回到自己的巢

拍翅越过箱堆，侧倾绕过障碍，下蹲通过低矮通道。到达终点前，对准自己的巢。出现已对准提示后保持航线，到达时自动降落并结算。

第一关为短程入门，携带上限三根；第二关有四个可选目标，上限十二根，模拟路线约四十秒，实际时长随操作变化；第三关极光海湾有动作墙、三次逆风拍翅、低棚和可解锁摊位，上限九根。瑜伽启发式伸展与平衡挑战仍在规划中。

### 键盘操作

| 动作 | 按键 |
| --- | --- |
| 菜单选择 | A / D 或左右方向键 |
| 菜单确认 | 空格 |
| 拍翅、上升、离开摊位 | W、上方向键或空格 |
| 左右转向 | A / D 或左右方向键 |
| 下降 | 按住 S 或下方向键 |
| 抓一根薯条 | E |

键盘模式接近并对准后会自动靠近薯条盒，也可以用鼠标辅助选择菜单。DJI、平板摄像头兼容性及真实动作手感，需要在实际设备上验证。
