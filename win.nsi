; Lumetri Color(2027) — Windows 설치 프로그램
; makensis -DVER=1.2.1 -DVER4=1.2.1.0 -DPAY=<패널 폴더> -DOUT=<결과 exe> win.nsi
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"

!ifndef VER
  !define VER "1.2.1"
!endif
!ifndef VER4
  !define VER4 "1.2.1.0"
!endif
!ifndef PAY
  !define PAY "panel"
!endif
!ifndef OUT
  !define OUT "LumetriColor(2027)_Setup_Windows.exe"
!endif

!define APPNAME "Lumetri Color(2027)"
!define APPKEY "LumetriColor0202"
!define BUNDLE "com.p0202.lumetri"
!define PUB "0202 Production"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPKEY}"

Name "${APPNAME}"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$APPDATA\Adobe\CEP\extensions\${BUNDLE}"
SetCompressor /SOLID lzma
BrandingText "${PUB}"
VIProductVersion "${VER4}"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "CompanyName" "${PUB}"
VIAddVersionKey "FileDescription" "${APPNAME} Setup"
VIAddVersionKey "FileVersion" "${VER4}"
VIAddVersionKey "LegalCopyright" "(c) ${PUB}"

!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "$(WT)"
!define MUI_WELCOMEPAGE_TEXT "$(WX)"
!define MUI_FINISHPAGE_TITLE "$(FT)"
!define MUI_FINISHPAGE_TEXT "$(FX)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Korean"
!insertmacro MUI_LANGUAGE "English"

LangString WT ${LANG_KOREAN} "Lumetri Color(2027) 설치"
LangString WT ${LANG_ENGLISH} "Install Lumetri Color(2027)"
LangString WX ${LANG_KOREAN} "프리미어 27에서 사라진 Lumetri Color 패널을 되살린 패널을 설치해요.$\r$\n$\r$\n설치 전에 Premiere Pro를 꼭 종료해 주세요.$\r$\n$\r$\n패널이 바로 열리도록 Adobe 확장 패널 설정(CEP PlayerDebugMode)을 함께 켜요."
LangString WX ${LANG_ENGLISH} "This installs the Lumetri Color(2027) panel for Premiere Pro.$\r$\n$\r$\nPlease quit Premiere Pro before installing.$\r$\n$\r$\nTo let the panel open, this also turns on the Adobe extension setting (CEP PlayerDebugMode)."
LangString FT ${LANG_KOREAN} "설치 완료!"
LangString FT ${LANG_ENGLISH} "All done!"
LangString FX ${LANG_KOREAN} "Premiere Pro를 켜고$\r$\n창(Window) > 확장 프로그램(Extensions) > Lumetri Color(2027) 를 열어주세요.$\r$\n$\r$\n새 버전은 패널 오른쪽 위 새로고침 버튼으로 받을 수 있어요."
LangString FX ${LANG_ENGLISH} "Open Premiere Pro and go to$\r$\nWindow > Extensions > Lumetri Color(2027).$\r$\n$\r$\nPress the refresh button (top right of the panel) to get new versions."
LangString PR ${LANG_KOREAN} "Premiere Pro가 켜져 있어요.$\r$\n종료한 뒤 [다시 시도]를 눌러주세요."
LangString PR ${LANG_ENGLISH} "Premiere Pro is running.$\r$\nQuit it, then press Retry."

Function CheckPremiere
  retry:
  nsExec::ExecToStack 'cmd /c tasklist /FI "IMAGENAME eq Adobe Premiere Pro.exe" /NH | find /I "Premiere"'
  Pop $0
  Pop $1
  ${If} $0 == 0
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(PR)" IDRETRY retry
    Abort
  ${EndIf}
FunctionEnd

Function .onInit
  Call CheckPremiere
FunctionEnd

Section "Install"
  RMDir /r "$INSTDIR"
  SetOutPath "$INSTDIR"
  File /r "${PAY}\*.*"
  WriteRegStr HKCU "Software\Adobe\CSXS.9" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.10" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.11" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.12" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.13" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.14" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.15" "PlayerDebugMode" "1"
  WriteRegStr HKCU "Software\Adobe\CSXS.16" "PlayerDebugMode" "1"
  WriteUninstaller "$APPDATA\Adobe\CEP\${APPKEY}_Uninstall.exe"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME} (Premiere Pro 패널)"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "${PUB}"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$APPDATA\Adobe\CEP\${APPKEY}_Uninstall.exe"'
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  RMDir /r "$APPDATA\Adobe\CEP\extensions\${BUNDLE}"
  RMDir /r "$APPDATA\Adobe\CEP\${APPKEY}"
  Delete "$APPDATA\Adobe\CEP\${APPKEY}_Uninstall.exe"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
