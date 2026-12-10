Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "StrFunc.nsh"
${StrStr}
!ifndef AURUM_EXE
  !error "Pass -DAURUM_EXE=/absolute/path/AURUM.exe"
!endif
!ifndef OUTPUT
  !define OUTPUT "AURUM-Setup-v0.1.0-beta.3.exe"
!endif
!define VERSION "0.1.0.3"
!define DISPLAY_VERSION "0.1.0-beta.3"
!define APPKEY "Software\AURUM\Desktop"
!define UNINSTALLKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AURUM-Desktop"
Name "AURUM ${DISPLAY_VERSION}"
OutFile "${OUTPUT}"
; Empty detects an explicit /D= path. Read previous installs after SetRegView:
; InstallDirRegKey itself always uses the installer's default registry view.
InstallDir ""
RequestExecutionLevel user
ManifestDPIAware true
SetCompressor /SOLID zlib
CRCCheck force
ShowInstDetails show
ShowUninstDetails show
BrandingText "AURUM · Dein privates Wettjournal"
VIProductVersion "${VERSION}"
VIAddVersionKey /LANG=1031 "ProductName" "AURUM Setup"
VIAddVersionKey /LANG=1031 "FileDescription" "AURUM Beta – Installation für dein Benutzerkonto"
VIAddVersionKey /LANG=1031 "FileVersion" "${DISPLAY_VERSION}"
VIAddVersionKey /LANG=1031 "LegalCopyright" "AURUM"
!define MUI_ICON "..\AURUM.ico"
!define MUI_UNICON "..\AURUM.ico"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKCU"
!define MUI_LANGDLL_REGISTRY_KEY "${APPKEY}"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"
!define MUI_WELCOMEPAGE_TITLE "$(WelcomeTitle)"
!define MUI_WELCOMEPAGE_TEXT "$(WelcomeText)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE ValidateDirectory
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchAurum
!define MUI_FINISHPAGE_RUN_TEXT "$(RunAurum)"
!insertmacro MUI_PAGE_FINISH
!define MUI_UNCONFIRMPAGE_TEXT_TOP "$(UninstallText)"
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "English"
LangString WelcomeTitle ${LANG_GERMAN} "Willkommen bei AURUM"
LangString WelcomeTitle ${LANG_ENGLISH} "Welcome to AURUM"
LangString WelcomeText ${LANG_GERMAN} "Dein privates Wettjournal.$\r$\n$\r$\nDieses Setup installiert AURUM für dein Windows-Benutzerkonto. Vorhandene Wetten, Einstellungen und Analyseseiten bleiben erhalten.$\r$\n$\r$\nVoraussetzungen: Windows 10/11 (64 Bit) und Microsoft Edge WebView2 Runtime. Falls die Runtime fehlt, bietet AURUM beim Start die offizielle Downloadseite an.$\r$\n$\r$\nDies ist eine Beta. Bitte teste sie zunächst mit Beispieldaten."
LangString WelcomeText ${LANG_ENGLISH} "Your private betting journal.$\r$\n$\r$\nThis setup installs AURUM for your Windows account. Existing bets, preferences and research sites are preserved.$\r$\n$\r$\nRequirements: 64-bit Windows 10/11 and Microsoft Edge WebView2 Runtime. If the Runtime is missing, AURUM offers to open the official download page on launch.$\r$\n$\r$\nThis is a beta. Please try the sample data first."
LangString Running ${LANG_GERMAN} "Bitte AURUM und andere AURUM-Setups zuerst schließen und dann erneut versuchen."
LangString Running ${LANG_ENGLISH} "Please close AURUM and any other AURUM setup, then try again."
LangString WrongOS ${LANG_GERMAN} "AURUM benötigt ein 64-Bit-Windows."
LangString WrongOS ${LANG_ENGLISH} "AURUM requires 64-bit Windows."
LangString InvalidDir ${LANG_GERMAN} "Bitte einen eigenen Programmordner wählen. Der persönliche AURUM-Datenordner darf nicht als Installationsort verwendet werden."
LangString InvalidDir ${LANG_ENGLISH} "Choose a dedicated application folder. The personal AURUM data folder cannot be used for installation."
LangString MainSection ${LANG_GERMAN} "AURUM (erforderlich)"
LangString MainSection ${LANG_ENGLISH} "AURUM (required)"
LangString DesktopSection ${LANG_GERMAN} "Desktop-Verknüpfung"
LangString DesktopSection ${LANG_ENGLISH} "Desktop shortcut"
LangString RunAurum ${LANG_GERMAN} "AURUM starten"
LangString RunAurum ${LANG_ENGLISH} "Launch AURUM"
LangString InstallFailed ${LANG_GERMAN} "AURUM konnte nicht installiert werden. Prüfe den gewählten Ordner und freien Speicher. Die vorherige Programmdatei wird soweit vorhanden wiederhergestellt."
LangString InstallFailed ${LANG_ENGLISH} "AURUM could not be installed. Check the destination and free disk space. The previous application file will be restored if available."
LangString UninstallText ${LANG_GERMAN} "AURUM und seine Verknüpfungen werden entfernt. Deine Wetten, Einstellungen, Backups, Analyseseiten und Website-Anmeldungen bleiben im persönlichen Datenordner erhalten."
LangString UninstallText ${LANG_ENGLISH} "AURUM and its shortcuts will be removed. Your bets, preferences, backups, research sites and website sessions will remain in your personal data folder."
LangString MissingMarker ${LANG_GERMAN} "Die Installationskennung fehlt. Es wurden keine Dateien entfernt. Bitte AURUM erneut in diesem Ordner installieren und dann deinstallieren."
LangString MissingMarker ${LANG_ENGLISH} "The installation marker is missing. No files have been removed. Reinstall AURUM in this folder, then uninstall it."
Var JournalLock
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "$(WrongOS)"
    Abort
  ${EndIf}
  SetRegView 64
  SetShellVarContext current
  ${If} $INSTDIR == ""
    ReadRegStr $INSTDIR HKCU "${APPKEY}" "InstallDir"
    ${If} $INSTDIR == ""
      StrCpy $INSTDIR "$LOCALAPPDATA\Programs\AURUM"
    ${EndIf}
  ${EndIf}
  !insertmacro MUI_LANGDLL_DISPLAY
  System::Call 'kernel32::CreateMutexW(p 0, i 0, w "Local\AURUM.Desktop.Journal") p.r0 ?e'
  Pop $1
  StrCpy $JournalLock $0
  ${If} $0 == 0
  ${OrIf} $1 == 183
    MessageBox MB_OK|MB_ICONSTOP "$(Running)"
    Abort
  ${EndIf}
FunctionEnd
Function ValidateDirectory
  GetFullPathName $0 "$INSTDIR"
  GetFullPathName $1 "$LOCALAPPDATA\AURUM-Desktop"
  ${StrStr} $2 "$0\" "$1\"
  GetFullPathName $1 "$LOCALAPPDATA\AURUM . Wettjournal"
  ${StrStr} $4 "$0\" "$1\"
  ${GetRoot} "$0" $3
  ${If} $2 != ""
  ${OrIf} $4 != ""
  ${OrIf} $0 == "$3\"
  ${OrIf} $0 == "$PROFILE"
  ${OrIf} $0 == "$LOCALAPPDATA"
  ${OrIf} $0 == "$WINDIR"
    MessageBox MB_OK|MB_ICONSTOP "$(InvalidDir)"
    Abort
  ${EndIf}
FunctionEnd
Section "$(MainSection)" SEC_MAIN
  SectionIn RO
  Call ValidateDirectory
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\payload"
  File /oname=AURUM.exe "${AURUM_EXE}"
  SetOutPath "$INSTDIR"
  ClearErrors
  IfFileExists "$INSTDIR\AURUM.exe" 0 copy_new
  Delete "$INSTDIR\AURUM.previous.exe"
  Rename "$INSTDIR\AURUM.exe" "$INSTDIR\AURUM.previous.exe"
  IfErrors failed
copy_new:
  ClearErrors
  CopyFiles /SILENT "$PLUGINSDIR\payload\AURUM.exe" "$INSTDIR\AURUM.exe"
  IfErrors rollback
  File /oname=START_HIER.txt "..\START_HIER.txt"
  File /oname=THIRD_PARTY_NOTICES.txt "..\THIRD_PARTY_NOTICES.txt"
  File /oname=BETA_TESTPLAN.txt "..\BETA_TESTPLAN.txt"
  File /oname=NSIS-NOTICES.txt "NSIS-NOTICES.txt"
  WriteINIStr "$INSTDIR\aurum-install.ini" "AURUM" "Product" "AURUM-Desktop"
  WriteINIStr "$INSTDIR\aurum-install.ini" "AURUM" "Version" "${DISPLAY_VERSION}"
  WriteUninstaller "$INSTDIR\AURUM-deinstallieren.exe"
  IfErrors rollback
  WriteRegStr HKCU "${APPKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALLKEY}" "DisplayName" "AURUM Beta"
  WriteRegStr HKCU "${UNINSTALLKEY}" "DisplayVersion" "${DISPLAY_VERSION}"
  WriteRegStr HKCU "${UNINSTALLKEY}" "DisplayIcon" "$INSTDIR\AURUM.exe,0"
  WriteRegStr HKCU "${UNINSTALLKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALLKEY}" "UninstallString" '$\"$INSTDIR\AURUM-deinstallieren.exe$\"'
  WriteRegStr HKCU "${UNINSTALLKEY}" "QuietUninstallString" '$\"$INSTDIR\AURUM-deinstallieren.exe$\" /S'
  WriteRegDWORD HKCU "${UNINSTALLKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALLKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UNINSTALLKEY}" "EstimatedSize" $0
  CreateDirectory "$SMPROGRAMS\AURUM"
  CreateShortcut "$SMPROGRAMS\AURUM\AURUM.lnk" "$INSTDIR\AURUM.exe" "" "$INSTDIR\AURUM.exe" 0
  CreateShortcut "$SMPROGRAMS\AURUM\AURUM deinstallieren.lnk" "$INSTDIR\AURUM-deinstallieren.exe"
  Delete "$INSTDIR\AURUM.previous.exe"
  Goto done
rollback:
  Delete "$INSTDIR\AURUM.exe"
  Rename "$INSTDIR\AURUM.previous.exe" "$INSTDIR\AURUM.exe"
failed:
  MessageBox MB_OK|MB_ICONSTOP "$(InstallFailed)"
  SetErrorLevel 1
  Abort
done:
SectionEnd
Section "$(DesktopSection)" SEC_DESKTOP
  CreateShortcut "$DESKTOP\AURUM.lnk" "$INSTDIR\AURUM.exe" "" "$INSTDIR\AURUM.exe" 0
SectionEnd
Function LaunchAurum
  System::Call 'kernel32::CloseHandle(p $JournalLock)'
  StrCpy $JournalLock 0
  Exec '"$INSTDIR\AURUM.exe"'
FunctionEnd
Function .onGUIEnd
  System::Call 'kernel32::CloseHandle(p $JournalLock)'
FunctionEnd
Function un.onInit
  SetRegView 64
  SetShellVarContext current
  !insertmacro MUI_UNGETLANGUAGE
  ReadINIStr $0 "$INSTDIR\aurum-install.ini" "AURUM" "Product"
  ${If} $0 != "AURUM-Desktop"
    MessageBox MB_OK|MB_ICONSTOP "$(MissingMarker)"
    Abort
  ${EndIf}
  System::Call 'kernel32::CreateMutexW(p 0, i 0, w "Local\AURUM.Desktop.Journal") p.r0 ?e'
  Pop $1
  StrCpy $JournalLock $0
  ${If} $0 == 0
  ${OrIf} $1 == 183
    MessageBox MB_OK|MB_ICONSTOP "$(Running)"
    Abort
  ${EndIf}
FunctionEnd
Section "Uninstall"
  ; Deliberately never recurse into either the install folder or user data.
  ClearErrors
  Delete "$INSTDIR\AURUM.exe"
  IfErrors 0 +4
    MessageBox MB_OK|MB_ICONSTOP "$(Running)"
    SetErrorLevel 1
    Abort
  Delete "$INSTDIR\AURUM.previous.exe"
  Delete "$INSTDIR\START_HIER.txt"
  Delete "$INSTDIR\THIRD_PARTY_NOTICES.txt"
  Delete "$INSTDIR\BETA_TESTPLAN.txt"
  Delete "$INSTDIR\NSIS-NOTICES.txt"
  Delete "$INSTDIR\aurum-install.ini"
  Delete "$INSTDIR\AURUM-deinstallieren.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\AURUM.lnk"
  Delete "$SMPROGRAMS\AURUM\AURUM.lnk"
  Delete "$SMPROGRAMS\AURUM\AURUM deinstallieren.lnk"
  RMDir "$SMPROGRAMS\AURUM"
  DeleteRegKey HKCU "${UNINSTALLKEY}"
  DeleteRegKey HKCU "${APPKEY}"
SectionEnd
Function un.onGUIEnd
  System::Call 'kernel32::CloseHandle(p $JournalLock)'
FunctionEnd
