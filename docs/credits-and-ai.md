# Credits and AI Usage

## Student authorship and AI assistance

The student team is LIN Ziqing and Liu Yuchen. Both directed, selected and refined GPT-assisted gull, background and GIF visuals, as confirmed by LIN. Their design decisions, testing and integration are described in [Team Contributions](team-contributions.md). Per-file visual authorship and generation metadata are not fully recorded.

| Tool / source | Recorded use | Verification / rights status |
|---|---|---|
| ChatGPT / GPT and Codex | Concept discussion, code assistance, debugging, test scaffolding, visual collaboration and documentation synthesis. Students supplied constraints, rejected unsuitable results and tested iterations. | Supported by supplied project conversations and repository history. Exact model versions and every generated portion are not reconstructable. |
| GitHub Copilot | Coding assistance is credited in commit trailers. | [34242d0](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/34242d03d7d0459b0131994a99b44199da989131), [2b36e9b](https://github.com/sd5913/GIVE-ME-YOUR-FRIES/commit/2b36e9b77beffbf7407dc0dfc52605b8626d0fcf). Do not infer that all project code came from this tool. |
| Stable Audio AI | LIN identifies the opening music as generated with Stable Audio. Shipped files: `demos/gull-flight/assets/harbor/menu.mp3` and `menu-from-17.m4a`; runtime uses the trimmed version. | Generation account/plan/date, applicable terms and rights to distribute the exported audio need team confirmation. Do not assume royalty-free or unrestricted redistribution. |
| Suno / ElevenLabs | Liu’s retrospective describes experimentation with music/audio tools. | Whether any output or stem from these tools remains in the shipped track is unconfirmed. Do not credit them as confirmed final-track sources. |
| Google MediaPipe Tasks Vision 0.10.21 | Browser pose/gesture recognition; related historic hand/face tracking. | Library [Apache 2.0 licence](https://github.com/google-ai-edge/mediapipe/blob/v0.10.21/LICENSE). Library licence does not automatically establish separate model/asset rights. |
| MediaPipe model downloads | Pose / gesture models hosted on Google storage; historical hand/face models. | Exact model-card attribution and distribution conditions require confirmation. |
| jsDelivr / unpkg | External delivery of the vision library, with fallback. | Hosting services, not creators of project art or code. Network availability affects camera setup. |
| Browser Canvas, Web Audio and system fonts | Rendering and procedural gameplay tones/effects. | Browser APIs; no separate font asset identified in the inspected runtime. Procedural effects do not establish the origin of the menu music. |

## Outstanding attribution checklist

- Confirm the licence/plan applicable to the actual Stable Audio generation and any mixed stems.
- Confirm per-asset provenance, any imported reference artwork, and generated animation tools beyond the stated GPT collaboration.
- Confirm model-card licences and preserve required notices when redistributing dependencies.
- Choose a project licence deliberately: the audited repository has no root LICENSE and GitHub reported no detected licence. Public access alone does not grant reuse rights.
- Review consent for historically published camera/face-preview screenshots; no new private recordings are included in these documents.

AI generated or assisted output was subject to human selection, specification and iteration; it is not evidence that every suggestion was implemented or every generated result was tested. This document update itself was AI-assisted, grounded in commits, issue/PR records, supplied transcripts and member retrospectives.

中文说明：开场音乐按 LIN 的确认标为 Stable Audio 生成；两位成员与 GPT 共同创作海鸥、背景和 GIF。具体授权和部分素材来源待确认，不写成“完全原创／无限制使用”。
