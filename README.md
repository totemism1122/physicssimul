# 물리 교과군 three.js 시뮬레이션 묶음

고등학교 「물리학」, 「역학과 에너지」, 「전자기와 양자」(2022 개정 교육과정)의 소단원별 인터랙티브 시뮬레이션 모음입니다. 지금은 「물리학」 19종을 쓸 수 있고, 「역학과 에너지」와 「전자기와 양자」를 차례로 만들고 있습니다.

- 사이트: https://totemism1122.github.io/physicssimul/

- 기획안: `docs/plan_v0.4.md`
- 화면 시안: `docs/mockups/`
- 장면 디자인 견본: `docs/sample/scene_sample_4.html` (내려받아 브라우저로 열면 작동합니다)
- 진행 기록: `docs/progress.md`

## 만든 사람과 이용 조건

© 2026 세종시 물리교사 장승현

만든 것은 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ko)에 따라 쓸 수 있습니다. 출처를 밝히고, 영리를 목적으로 쓰지 않으며, 고쳐 만든 것은 같은 조건으로 나누면 됩니다. 자세한 내용은 `LICENSE`에 있습니다. 아래 "사용한 자료"는 각자의 라이선스를 따릅니다.

- 2022 개정 교육과정 성취기준에 맞춰 AI 도구를 활용해 만들었습니다.
- 학생의 정보를 수집하지 않습니다.
- 문의: mam0944@naver.com

## 사용한 자료

- three.js (MIT License, `js/vendor/three.LICENSE.txt`)
- 제목 글꼴 IM Fell English SC — Igino Marini, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`)
- 한글 글꼴 Noto Serif KR — SIL Open Font License 1.1 (`assets/fonts/OFL-NotoSerifKR.txt`). 화면에 쓰는 글자만 추려 담았습니다.
- 인물 흉상(`assets/busts/`): Wikimedia Commons에서 퍼블릭 도메인으로 표시된 초상 사진·그림을 펜화풍으로 가공한 것입니다.
- 아그리파 석고상 모형(`assets/models/agrippa.bin`, M-15에서 씀): ["Marcus Vipsanius Agrippa"](https://sketchfab.com/3d-models/marcus-vipsanius-agrippa-11022697b8514c6ea356da435398bfc2) by OpenScan, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko). 면의 수를 줄이고(`tools/make-bust.mjs`) 파일 형식을 바꾸어 썼습니다.
