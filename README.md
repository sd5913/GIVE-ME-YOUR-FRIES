# GIVE ME YOUR FRIES! 🍟

**Main submission: first-person full-body game v35** · **Updated 3 December 2026 (UTC+8)**

## Play now

**[▶ Open the full-body game](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)**

The link opens the playable game directly. Allow camera access, choose your camera, calibrate your standing pose, then start. If GitHub Pages has not finished its first deployment, use the [game source](demos/gull-flight/index.html) through a local server.

![Full-body game setup with camera and controls](docs/images/setup-and-controls.webp)

## English

In v35 you play as a seagull from a first-person view. Flap your arms to take off, lean toward a visitor carrying fries, tuck your elbows to dive, open and close one hand to grab fries, then spread both arms and fly away. The visitor gradually turns red and attacks if you stay too long. Bring the fries back along the pier, clear the crates and steer around signs to reach the nest.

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

##副版本：原版手势控制游戏

The original camera gesture game remains available as a separate version and is not replaced:

**[Open the original gesture version](GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)** · [Gesture version guide](CHANGELOG.md)

It keeps the solo/duo modes, portrait capture, shared harbor map and hand gesture controls. The v35 full-body game above is the main submission version.

## Images and project notes

The setup and gameplay screenshots are stored in [`docs/images/`](docs/images/). The detailed body-interaction plan, camera setup and acceptance checklist are in [`docs/full-body-big-screen-plan.md`](docs/full-body-big-screen-plan.md). The update history is in [`CHANGELOG.md`](CHANGELOG.md).

## Testing status

Keyboard and state-machine regression tests pass for both levels, cumulative stealing, target skipping, attack loss, obstacle collision and guide behavior. Camera tracking, DJI input, lighting, long-distance readability and real full-body play still need an on-site test.

## 简体中文

**交作业主版本：第一人称全身体感游戏 v35** · **更新时间：2026 年 12 月 3 日（UTC+8）**

**[▶ 直接打开全身体感游戏](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)**

进入后允许摄像头权限，选择摄像头并完成站姿校准。玩家从海鸥第一人称视角出发：双臂拍动起飞，身体左右侧倾控制方向，收肘俯冲接近游客，单手张开再握拳抓薯条，然后展开双臂逃跑。游客会逐渐变红并在警戒时间结束后攻击。带着薯条飞越货箱、绕开路牌，最后回到巢穴。

游戏内的动作提示只是非阻塞式引导，不会暂停计时、锁住操作、等待按钮或改变游戏状态。已经学会的动作只显示图标和短文字，新障碍第一次出现时才显示动作示范。

第一关是完整教学关：起飞、对准游客、收肘俯冲、张手握拳抓取、展翅逃跑、飞越木箱、侧倾绕过禁止海鸥路牌、回到巢穴。第二关延长路线，加入三个可跳过的游客、12 根携带上限、五级警戒值和多种障碍。被击中或撞到障碍只会掉落本趟携带的薯条，已经送回巢穴的分数会保留。

原来的手势控制版作为副版本保留：**[打开原版手势游戏](GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)**。它继续保留单人/双人模式、拍头像、共享地图和手势操作；v35 全身体感版是当前主版本和交作业入口。

![第一人称全身体感游戏的海港、游客和海鸥翅膀](docs/images/shared-harbor.webp)
