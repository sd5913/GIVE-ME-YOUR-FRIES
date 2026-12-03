# GIVE ME YOUR FRIES! 🍟

**Two playable versions** · **Updated 3 December 2026 (UTC+8)**

## Play now

**[▶ Full-body gull flight v35](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)** · **[▶ Gesture harbor game v2.4](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)**

Choose either version above. The full-body link opens directly in the browser; the gesture version is a separate solo/duo game.

**English:** [Full-body v35](#version-1--full-body-gull-flight-v35) · [Gesture v2.4](#version-2--gesture-harbor-game-v24)

**简体中文：** [全身体感 v35](#版本一全身体感海鸥飞行-v35) · [手势控制 v2.4](#版本二手势控制海港游戏-v24)

![Full-body game setup with camera and controls](docs/images/setup-and-controls.webp)

## English

## Version 1 — Full-body gull flight v35

You play as a seagull from a first-person view. Allow camera access, select the camera, stand inside the frame and complete the standing-pose calibration. Keyboard mode is available from the same start screen when a camera is not available.

The complete interaction loop is:

1. **Take off:** flap both arms twice. The first-person wings respond immediately.
2. **Aim at the visitor:** lean your upper body left or right until the fries tray lines up.
3. **Dive:** bring both elbows close to your sides. The gull drops toward the tray.
4. **Grab:** raise one hand, open your palm, then make a fist with that same hand. Each open-to-fist cycle takes one fry.
5. **Choose:** keep grabbing while the visitor is still calm, or spread both arms to escape.
6. **Escape:** the visitor gradually turns red and a warning timer appears. Spread your arms and flap upward before the attack lands.
7. **Run home:** flap over crate stacks and lean around signs, carts and other pier obstacles.
8. **Score:** reach the nest. Only fries delivered to the nest become permanent points; a hit drops the fries carried on that trip.

The game has two input modes on the same map:

| Action | Full-body camera | Keyboard fallback |
| --- | --- | --- |
| Take off / escape | Flap both arms | W or Space |
| Steer | Lean left or right | A / D or arrow keys |
| Dive | Tuck both elbows | Automatic when lined up |
| Grab one fry | Open one hand, then make a fist | E |
| Fly over crates | Flap again to climb | W or Space |
| Return home | Keep flying to the nest | Same controls |

Each successful grab adds one fry to the claws. You can grab more or escape immediately. The first grab makes the visitor notice you; the configured attack warning starts after the target’s trigger amount. Being hit drops the fries carried on that trip, while fries already delivered to the nest stay scored.

![First-person gull avatar and visitor gameplay](docs/images/avatar-preview.webp)

The guide is an overlay only: it never pauses the timer, blocks input, waits for a button, or changes the game state. Actions already learned use a compact icon and text. New obstacles show a short animated hint the first time they appear.

## Level 01 — Flight school

The first-person harbor route teaches the complete loop: flap, lean toward the visitor, dive, grab, escape, fly over crates, steer around the **NO SEAGULLS** sign, and land at the nest. Level 01 keeps the original short challenge and is the recommended first play.

## Level 02 — The Great Fry Heist

The longer route ends at distance 8000 and takes roughly 75–100 seconds. It contains three optional targets and a 12-fry carrying limit:

- ordinary visitor: 3 fries, attack after the second, 2.8-second warning;
- watchful visitor: 4 fries, attack after the first, 2.4-second warning;
- fry-shop owner: 6 fries, attack after the second, 2.2-second warning.

The route moves through takeoff, tourist, picnic, food-street and final-escape zones. It adds high crate stacks, umbrellas, bunting, restaurant signs, a moving cart, rival gulls and alternating NO SEAGULLS signs. Collisions remove one carried fry and briefly slow the gull; each obstacle can only penalize once.

![Visitor warning and red attack feedback](docs/images/visitor-warning.webp)

The five-level Wanted meter in Level 02 responds to the current carried amount. It changes visitor expressions, background reactions and the chase presentation without creating unavoidable attacks.

## Start a local copy

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/`. The main entry redirects to `demos/gull-flight/`. For keyboard-only testing, open `demos/gull-flight/index.html?mode=keyboard`. Body tracking uses MediaPipe in the browser and needs an internet connection the first time the model loads.

## Version 2 — Gesture harbor game v2.4

This is the original camera gesture version with solo and duo modes on a shared harbor map. It begins with mode selection and portrait capture, then teaches the hand gestures before the match.

**[▶ Open the gesture version](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)** · [Gesture version guide](CHANGELOG.md)

Choose Solo for one gull and one nest, or Duo for two players sharing one map. At the start, turn on the camera, align eyebrows with the guide lines and align your mouth with the gull beak, then capture each avatar. P1 uses the gold gull and P2 uses the blue gull so the players remain visually distinct.

In gesture mode, an open hand moves the gull, a pinch takes fries, and releasing the pinch carries them home. Trays can be dragged only onto land. When a visitor detects a theft, leave the red warning circle before its countdown reaches zero. A hit drops the fries currently carried; fries already stored in the nest remain scored.

![Gesture version setup, portrait capture and mode selection](docs/images/setup-and-controls.webp)

![Shared harbor map with two gulls, nests and fry trays](docs/images/shared-harbor.webp)

## Images and project notes

The setup and gameplay screenshots are stored in [`docs/images/`](docs/images/). The detailed body-interaction plan, camera setup and acceptance checklist are in [`docs/full-body-big-screen-plan.md`](docs/full-body-big-screen-plan.md). The update history is in [`CHANGELOG.md`](CHANGELOG.md).

## Testing status

Keyboard and state-machine regression tests pass for both levels, cumulative stealing, target skipping, attack loss, obstacle collision and guide behavior. Camera tracking, DJI input, lighting, long-distance readability and real full-body play still need an on-site test.

## 简体中文

**两个可游玩的版本** · **更新时间：2026 年 12 月 3 日（UTC+8）**

**[▶ 全身体感海鸥飞行 v35](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)** · **[▶ 手势控制海港游戏 v2.4](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)**

## 版本一：全身体感海鸥飞行 v35

进入后允许摄像头权限，选择摄像头并完成站姿校准；没有摄像头时可以在同一页面选择键盘模式。完整动作流程如下：双臂拍动两次起飞；身体左右侧倾对准游客；双肘收向身体俯冲；单手张开再握拳，每个完整循环抓一根薯条；抓到后可以继续抓，也可以展开双臂逃跑；游客逐渐变红并出现攻击倒计时；拍翅飞越木箱，侧倾绕过路牌、餐车和其他栈道障碍；最后回到巢穴结算。

游戏内的动作提示只是非阻塞式引导，不会暂停计时、锁住操作、等待按钮或改变游戏状态。已经学会的动作只显示图标和短文字，新障碍第一次出现时才显示动作示范。

第一关是完整教学关：起飞、对准游客、收肘俯冲、张手握拳抓取、展翅逃跑、飞越木箱、侧倾绕过禁止海鸥路牌、回到巢穴。第二关延长路线，加入三个可跳过的游客、12 根携带上限、五级警戒值和多种障碍。被击中或撞到障碍只会掉落本趟携带的薯条，已经送回巢穴的分数会保留。

![第一人称全身体感游戏的海港、游客和海鸥翅膀](docs/images/avatar-preview.webp)

## 版本二：手势控制海港游戏 v2.4

这是另一套独立的摄像头手势版本，包含单人和双人模式，共用一张海港地图。开局先选择模式、打开摄像头并拍摄头像：把眉毛对准取景线，把嘴对准海鸥嘴，拍摄后头像会合成到金帽海鸥或蓝巾海鸥上。

手势版中，张开手掌移动海鸥，捏合拇指和食指抓薯条，松开捏合后带着薯条回巢。薯条盒只能放在陆地上；游客发现偷取后会出现红色警示圈和倒计时，玩家要及时离开。被击中只会掉落当趟携带的薯条，已经放入巢穴的分数会保留。

![手势版的模式选择、拍头像和摄像头取景](docs/images/setup-and-controls.webp)

![双人共享海港地图](docs/images/shared-harbor.webp)

![第一人称全身体感游戏的海港、游客和海鸥翅膀](docs/images/shared-harbor.webp)
