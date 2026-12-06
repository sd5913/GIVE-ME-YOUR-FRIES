# README showcase asset manifest

T5 integration checked. User authorized uploading the documentation branch; merging remains a separate step.

## Approved direction

- English README with a separate Chinese link and one main play link.
- Camera and Keyboard are input modes for the same game.
- Existing Aurora Cove is playable. The yoga-inspired expansion is planned.
- Exclude real-person footage from this showcase. A future approved complete video may be added.
- Archive the legacy gesture game at the bottom.
- Reuse the existing yellow, sea blue, red, cream and dark-outline cartoon style.
- Use the supplied 2:1 English hero. Preserve original illustrations and animation loops.
- Show the two supplied contributor avatars with the usernames and names below. No roles or additional contributors have been inferred.

## New display copies

| File | Source file supplied by user | Use | Pixels | KiB | Frames | Loop | Transparency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| brand/hero.webp | 交出你的薯条-2比1大标题封面.webp | English 2:1 hero | 1774×887 | 284.0 | 1 | 1 | Opaque |
| team/only-serenalin.jpg | 微信图片_20261206153911_255_12.jpg | Only-SerenaLIN · LIN Ziqing | 600×600 | 397.9 | 1 | N/A | Opaque |
| team/naomii-iom.jpg | f9ce7bf56c1b8074846d6aba9e0e5177.jpg | Naomii-iom · Liu Yuchen | 600×600 | 59.0 | 1 | N/A | Opaque |
| motion/gull-success.gif | 海鸥叼薯条欢乐降落动画.gif | Successful return | 362×416 | 194.2 | 12 | 0 | GIF transparent index |
| motion/gull-fail.gif | 海鸥失落归来动画.gif | Empty return | 365×363 | 219.3 | 12 | 0 | GIF transparent index |
| motion/gull-return.gif | 海鸥归巢动画分镜.gif | Return sequence candidate | 507×336 | 330.8 | 9 | 0 | GIF transparent index |

GIF loop 0 means indefinite looping. Copies are byte-identical to their supplied originals. JPEG avatars have white corners.

## Reuse existing files without copying

| Source relative to repository root | Module |
| --- | --- |
| demos/gull-flight/assets/tutorial/flap.gif | Flap |
| demos/gull-flight/assets/tutorial/left.gif | Lean left |
| demos/gull-flight/assets/tutorial/right.gif | Lean right |
| demos/gull-flight/assets/tutorial/glide.gif | Crouch to descend |
| demos/gull-flight/assets/tutorial/grab.gif | Grab |
| demos/gull-flight/assets/opening/fry-raider.gif | Carry fries |
| demos/gull-flight/assets/opening/lookout.gif | Idle |
| demos/gull-flight/assets/opening/peek.gif | Peek |
| demos/gull-flight/assets/harbor/result-empty.gif | Empty bucket result |
| demos/gull-flight/assets/harbor/result-feast.gif | Closing illustration |

Existing props are in demos/gull-flight/assets/harbor/. Their current paths will be retained.

## Contributor mapping

- Only-SerenaLIN · LIN Ziqing — sleeping gull with aviator goggles.
- Naomii-iom · Liu Yuchen — gull with pink sunglasses and hibiscus.
- The user confirmed that the other two contributors are AI. The public team section features the two named human creators.

## Remaining checks

- A future approved video. Current real-person footage remains excluded.
- Local GFM-compatible previews passed at 1280 px and 375 px, in light and dark mode, for both languages. Native GitHub rendering still requires verification.
- User authorized commit and branch upload after T5 checks. Main merge remains separate.

## T4 display assets — integrated in T5

- gameplay/level-01.webp: supplied Desktop screenshot 2026-12-06 15.53.50; complete view scaled to 1200 px wide.
- gameplay/level-02.webp: supplied asset-folder screenshot 15.28.53; complete view scaled to 1200 px wide.
- gameplay/level-02-route.webp: supplied screenshot 15.28.43; alternate route view.
- world/asset-board.webp: 11 collision-obstacle families rendered with existing scene.js drawRunnerObstacle and original harbor assets. The three crate-wall variants are grouped; 13 configurations in obstacles.js. Excludes scenery and nests. This is an asset board, not a gameplay screenshot.
- roadmap/level-03-concept.webp: existing gull illustration, clearly marked PLANNED / CONCEPT; yoga expansion only.
- Original GIF art, dimensions, frame counts, frame durations and infinite loops preserved. Cream backgrounds improve dark-mode readability. No real-player footage included.

| Copy | Original (repository relative) | Frames | Cycle duration | KiB |
| --- | --- | --- | --- | --- |
| motion/gull-flap-cream.gif | demos/gull-flight/assets/tutorial/flap.gif | 12 | 1560 ms | 170.7 |
| motion/gull-lean-left-cream.gif | demos/gull-flight/assets/tutorial/left.gif | 12 | 1680 ms | 171.3 |
| motion/gull-lean-right-cream.gif | demos/gull-flight/assets/tutorial/right.gif | 12 | 1680 ms | 171.0 |
| motion/gull-descend-cream.gif | demos/gull-flight/assets/tutorial/glide.gif | 12 | 1680 ms | 217.6 |
| motion/gull-grab-cream.gif | demos/gull-flight/assets/tutorial/grab.gif | 12 | 1680 ms | 231.7 |
| motion/gull-success-cream.gif | docs/showcase/motion/gull-success.gif | 12 | 1440 ms | 179.3 |
| motion/gull-fail-cream.gif | docs/showcase/motion/gull-fail.gif | 12 | 1440 ms | 204.4 |
| motion/gull-share-cream.gif | demos/gull-flight/assets/harbor/result-feast.gif | 16 | 2400 ms | 276.3 |
