# Lumetri Color(0202)

Premiere Pro 27에서 사라진 Lumetri Color 패널(26 버전)을 되살린 CEP 패널. 이 저장소는 설치된 패널이 자동 업데이트를 받아가는 곳입니다.

- 패널은 켤 때 / 새로고침 버튼을 누를 때 `main/version.json`을 확인하고, 새 버전이면 `releases/<버전>/` 폴더의 파일을 받아 적용합니다.
- 배포: 파일 수정 → `node tools/make_version.js <버전>` (version.json + releases/<버전>/ 생성) → 커밋 → main push.
