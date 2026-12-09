#define MyAppName "Kiroku"
#define MyAppVersion "2.2.5"
#define MyAppExeName "Kiroku.exe"

[Setup]
AppId={{C8E7F0C7-6371-41C2-8A39-AD3F613A0887}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppVersion}
AppPublisher=Kiroku
DefaultDirName={localappdata}\Programs\Kiroku
DefaultGroupName=Kiroku
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\artifacts
OutputBaseFilename=Kiroku-Setup
SetupIconFile=..\app_icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppName}
Compression=lzma2/max
SolidCompression=yes
LZMAUseSeparateProcess=yes
WizardStyle=modern
DisableWelcomePage=no
CloseApplications=yes
CloseApplicationsFilter={#MyAppExeName},DocuMorphPro.exe
RestartApplications=no
UsePreviousAppDir=no
UsePreviousTasks=yes
SetupLogging=yes
VersionInfoVersion=2.2.5.0
VersionInfoProductVersion=2.2.5.0
VersionInfoProductName=Kiroku
VersionInfoDescription=Instalador de Kiroku
VersionInfoCompany=Kiroku
Uninstallable=not IsPortableMode
CreateUninstallRegKey=not IsPortableMode

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear un acceso directo en el escritorio"; GroupDescription: "Accesos directos:"; Flags: checkedonce

[InstallDelete]
Type: files; Name: "{autodesktop}\DocuMorph Pro.lnk"
Type: files; Name: "{autoprograms}\DocuMorph Pro.lnk"
Type: filesandordirs; Name: "{localappdata}\Programs\DocuMorph Pro"

[Files]
Source: "..\dist\Kiroku\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{autoprograms}\Kiroku"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyAppExeName}"; Comment: "Abrir Kiroku"; Check: not IsPortableMode
Name: "{autodesktop}\Kiroku"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyAppExeName}"; Comment: "Abrir Kiroku"; Tasks: desktopicon; Check: not IsPortableMode

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Abrir Kiroku"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent

[Code]
function IsPortableMode: Boolean;
begin
  Result := CompareText(ExpandConstant('{param:PORTABLE|0}'), '1') = 0;
end;
