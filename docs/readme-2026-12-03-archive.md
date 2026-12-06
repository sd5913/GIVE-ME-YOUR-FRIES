# Previous README — archived snapshot

Preserved before the visual refresh. These descriptions and screenshots document an earlier build. For current controls, see [Gameplay guide](gameplay-guide.md).

# GIVE ME YOUR FRIES! 🍟

**Two playable versions** · **Updated 3 December 2026 (UTC+8)**

## Play now

**[▶ Full-body gull flight v35](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)** · **[▶ Gesture harbor game v2.4](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)**

Choose either version above. The full-body link opens directly in the browser; the gesture version is a separate solo/duo game.

**English:** [Full-body v35](#version-1--full-body-gull-flight-v35) · [Gesture v2.4](#version-2--gesture-harbor-game-v24)

**简体中文：** [全身体感 v35](#版本一全身体感海鸥飞行-v35) · [手势控制 v2.4](#版本二手势控制海港游戏-v24)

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

### Getting ready and taking flight

Open the full-body play link, select camera play and allow camera access. Choose your camera and stand far enough back that both shoulders, elbows and hands remain visible when you spread your arms. Leave room to move safely. Face the screen, stand naturally and follow the standing-pose calibration. If tracking asks to see your elbows, adjust your distance before trying again.

Flap both arms twice to take off. Lean your torso gently left or right to line up with a visitor holding fries. Once aligned, bring both elbows toward your sides to dive. Keep your joints visible: hiding your arms behind your torso makes this action harder to recognize.

### Open palm → fist: take one fry at a time

Near the tray, show one open hand in front of your chest, then close **that same hand** into a fist. A successful grab displays **+1** and increases **Fries held**. Open the hand again before the next fist; holding a closed fist does not repeatedly collect fries.

![Full-body v35: a successful grab, six carried fries and an incoming attack](images/body-v35-grab.jpg)

*Actual frame from the supplied 3 December recording: +1 confirms a grab; the top bar shows 1.2 seconds until the visitor attacks. This is the full-body first-person view.*

### Keep stealing or escape

Watch the visitor's expression, the red screen edges and the attack countdown. You choose whether to risk another fry or spread both arms and flap away. The chef is another target on the longer route; carried fries accumulate across targets until you deliver them or lose them.

![Full-body v35: chef target with nine carried fries and a two-second warning](images/body-v35-chef.jpg)

*The chef is angry and the countdown is running. Spread your wings to escape before the swing lands.*

### Fly home through obstacles

Follow the large action cue before each obstacle. Flap to gain height over crates; lean to steer around signs and other obstacles. For low routes, follow the on-screen lowered-wing cue. Keep both elbows visible throughout. The countdown at the top tells you how long you have to reach home.

![Full-body v35: flap over the crate barrier on the return route](images/body-v35-crates.jpg)

*The crate barrier is ahead; “Flap detected” confirms the body action was recognized.*

### Reach the nest and collect your result

Steer toward the glowing **Nest** marker and follow the landing cue. **Fries held** is your current load; **Nest** records delivered fries. After landing, the results screen shows the delivery and offers another flight or the next level when available.

![Full-body v35: the glowing nest ahead on the home stretch](images/body-v35-nest.jpg)

![Full-body v35: nine fries delivered on the results screen](images/body-v35-result.jpg)

*These recording frames show the approach to the nest and the resulting delivery of nine fries.*

The guide is an overlay only: it never pauses the timer, blocks input, waits for a button, or changes the game state. Actions already learned use a compact icon and text. New obstacles show a short animated hint the first time they appear.

## Level 01 — Flight school

The first-person harbor route teaches the complete loop: flap, lean toward the visitor, dive, grab, escape, fly over crates, steer around the **NO SEAGULLS** sign, and land at the nest. Level 01 keeps the original short challenge and is the recommended first play.

## Level 02 — The Great Fry Heist

The longer route ends at distance 8000 and takes roughly 75–100 seconds. It contains three optional targets and a 12-fry carrying limit:

- ordinary visitor: 3 fries, attack after the second, 2.8-second warning;
- watchful visitor: 4 fries, attack after the first, 2.4-second warning;
- fry-shop owner: 6 fries, attack after the second, 2.2-second warning.

The route moves through takeoff, tourist, picnic, food-street and final-escape zones. It adds high crate stacks, umbrellas, bunting, restaurant signs, a moving cart, rival gulls and alternating NO SEAGULLS signs. Collisions remove one carried fry and briefly slow the gull; each obstacle can only penalize once.

The five-level Wanted meter in Level 02 responds to the current carried amount. It changes visitor expressions, background reactions and the chase presentation without creating unavoidable attacks.

## Start a local copy

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000/`. The main entry redirects to `demos/gull-flight/`. For keyboard-only testing, open `demos/gull-flight/index.html?mode=keyboard`. Body tracking uses MediaPipe in the browser and needs an internet connection the first time the model loads.

## Version 2 — Gesture harbor game v2.4

This is the original camera gesture version with solo and duo modes on a shared harbor map. It begins with mode selection and portrait capture, then teaches the hand gestures before the match.

**[▶ Open the gesture version](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)** · [Gesture version guide](../CHANGELOG.md)

Choose Solo for one gull and one nest, or Duo for two players sharing one map. At the start, turn on the camera, align eyebrows with the guide lines and align your mouth with the gull beak, then capture each avatar. P1 uses the gold gull and P2 uses the blue gull so the players remain visually distinct.

In gesture mode, an open hand moves the gull, a pinch takes fries, and releasing the pinch carries them home. Trays can be dragged only onto land. When a visitor detects a theft, leave the red warning circle before its countdown reaches zero. A hit drops the fries currently carried; fries already stored in the nest remain scored.

![Gesture version setup, portrait capture and mode selection](images/setup-and-controls.webp)

![Shared harbor map with two gulls, nests and fry trays](images/shared-harbor.webp)

*Gesture v2.4 only: P1 is the gold-hat gull, P2 the blue-scarf gull. Move around this shared overhead harbor, rather than flying through the first-person route.*

Keep your hand in the camera view when releasing a pinch: the gull returns to its own nest to deposit the load. Follow the in-game practice prompts before the three-stage match. Keyboard players use WASD and F for P1, and arrow keys and K for P2.

![Gesture v2.4: captured portraits inside the gold and blue gulls](images/avatar-preview.webp)

![Gesture v2.4: visitor attack warning on the harbor map](images/visitor-warning.webp)

*Leave the red warning area before the attack. Stored fries remain safe even if the carried load is lost.*

## Images and project notes

Full-body images named `body-v35-*.jpg` are actual frames extracted from the supplied 3 December 2026 gameplay recording. The other screenshots illustrate the gesture version only. The detailed body-interaction plan is in [`docs/full-body-big-screen-plan.md`](full-body-big-screen-plan.md), and update history is in [`CHANGELOG.md`](../CHANGELOG.md).

## Testing status

Keyboard and state-machine regression tests pass for both levels, cumulative stealing, target skipping, attack loss, obstacle collision and guide behavior. Camera tracking, DJI input, lighting, long-distance readability and real full-body play still need an on-site test.

## 简体中文

**两个可游玩的版本** · **更新时间：2026 年 12 月 3 日（UTC+8）**

**[▶ 全身体感海鸥飞行 v35](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/)** · **[▶ 手势控制海港游戏 v2.4](https://sd5913.github.io/GIVE-ME-YOUR-FRIES/GIVE_ME_YOUR_FRIES_DUO_GESTURE.html)**

## 版本一：全身体感海鸥飞行 v35

进入后允许摄像头权限，选择摄像头并完成站姿校准；没有摄像头时可以在同一页面选择键盘模式。完整动作流程如下：双臂拍动两次起飞；身体左右侧倾对准游客；双肘收向身体俯冲；单手张开再握拳，每个完整循环抓一根薯条；抓到后可以继续抓，也可以展开双臂逃跑；游客逐渐变红并出现攻击倒计时；拍翅飞越木箱，侧倾绕过路牌、餐车和其他栈道障碍；最后回到巢穴结算。

游戏内的动作提示只是非阻塞式引导，不会暂停计时、锁住操作、等待按钮或改变游戏状态。已经学会的动作只显示图标和短文字，新障碍第一次出现时才显示动作示范。

第一关是完整教学关：起飞、对准游客、收肘俯冲、张手握拳抓取、展翅逃跑、飞越木箱、侧倾绕过禁止海鸥路牌、回到巢穴。第二关延长路线，加入三个可跳过的游客、12 根携带上限、五级警戒值和多种障碍。被击中或撞到障碍只会掉落本趟携带的薯条，已经送回巢穴的分数会保留。

### 1. 准备摄像头、校准站姿

点击全身体感试玩链接，选择摄像头玩法并允许访问，选好需要使用的摄像头。后退到张开双臂时双肩、双肘和双手都能留在画面内的位置，留出安全活动空间。面对屏幕自然站立，按提示完成站姿校准。出现“让双肘保持在画面内”时，先调整距离和站位。

### 2. 拍翅起飞、侧倾对准、收肘俯冲

双臂拍动两次起飞，身体轻轻向左或向右倾斜，对准拿薯条的游客。对准后把两侧手肘收向身体，俯冲接近薯条。收肘时仍要让摄像头看见双肘，不要把手臂藏到身后。

### 3. 张手 → 握拳，每次抓一根

接近薯条后，在胸前举起一只手，先张开手掌，再用同一只手握拳。成功时会出现 **+1**，右上角 **Fries held** 增加一根。再抓一根需要重新张手再握拳，一直握着拳不会连续抓取。

![全身体感 v35 实机：抓取成功与攻击倒计时](images/body-v35-grab.jpg)

*录屏实机画面：抓取成功出现 +1，当前携带 6 根；顶部距离游客攻击还剩 1.2 秒。*

### 4. 继续抓，还是立即逃跑？

观察游客逐渐生气的表情、屏幕边缘红色警示和顶部攻击倒计时。可以冒险继续抓，也可以立即展开双臂并拍翅升空。较长路线还会遇到不同游客和薯条店老板，多次偷取会累积当前携带量。游客攻击命中会丢掉当趟携带量，已存入巢穴的分数保留。

![全身体感 v35 实机：薯条店老板生气并开始攻击预警](images/body-v35-chef.jpg)

*这里已经携带 9 根，老板的攻击倒计时为 2 秒；展开翅膀可以开始逃离。*

### 5. 飞越木箱、绕开障碍

回程要继续控制飞行。遇到木箱时拍翅升高，遇到路牌等障碍时左右侧倾绕开；需要低空通过时，按画面提示放低翅膀。提前看大尺寸动作提示，保持双肘在镜头内。顶部倒计时显示剩余回巢时间。

![全身体感 v35 实机：拍翅飞越前方木箱](images/body-v35-crates.jpg)

*“Flap detected”表示系统已识别到拍翅动作，前方木箱需要升高飞越。*

### 6. 对准巢穴，完成结算

朝发光的 **Nest** 标记飞行并跟随降落提示。右上角是当前携带量，左上角巢穴数字是已经送回的数量。到达后结算界面显示本趟送回多少根，可以再次飞行；第一关结束还可以进入第二关。

![全身体感 v35 实机：接近发光的巢穴](images/body-v35-nest.jpg)

![全身体感 v35 实机：本趟成功送回九根薯条](images/body-v35-result.jpg)

*以上图片均提取自你提供的 2026 年 12 月 3 日游戏录屏，依次展示回巢和结算。*

没有摄像头也能玩同一张地图：**W / 空格**拍翅和逃跑，**A / D 或方向键**转向，**E**每次抓一根。键盘模式对准目标后自动俯冲。

## 版本二：手势控制海港游戏 v2.4

这是另一套独立的摄像头手势版本，包含单人和双人模式，共用一张海港地图。开局先选择模式、打开摄像头并拍摄头像：把眉毛对准取景线，把嘴对准海鸥嘴，拍摄后头像会合成到金帽海鸥或蓝巾海鸥上。

手势版中，张开手掌移动海鸥，捏合拇指和食指抓薯条，松开捏合后带着薯条回巢。薯条盒只能放在陆地上；游客发现偷取后会出现红色警示圈和倒计时，玩家要及时离开。被击中只会掉落当趟携带的薯条，已经放入巢穴的分数会保留。

![手势版的模式选择、拍头像和摄像头取景](images/setup-and-controls.webp)

![双人共享海港地图](images/shared-harbor.webp)

*这是手势 v2.4 的俯视海港地图：金帽为 P1，蓝巾为 P2；与全身体感版的第一人称路线是两套不同玩法。*

松开捏合时手仍要留在镜头内，海鸥会自动带着薯条返回自己的巢穴。开局先按游戏内指引练习，再体验三关流程。键盘玩法中 P1 使用 WASD 移动、F 抓取，P2 使用方向键移动、K 抓取。

![手势 v2.4：玩家头像合成到两只不同颜色的海鸥上](images/avatar-preview.webp)

![手势 v2.4：游客攻击与红色警戒区域](images/visitor-warning.webp)

*游客预警后及时飞出红圈，避免丢失手上携带的薯条。已送回巢穴的分数会保留。*
