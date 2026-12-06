param([string]$PortableExe)
$ErrorActionPreference='Stop'
if($PortableExe){Start-Process (Resolve-Path $PortableExe);Start-Sleep -Seconds 5}
$link=Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\RepoPulse.lnk'
if(!(Test-Path $link)){throw 'RepoPulse Start menu shortcut missing'}
$shell=New-Object -ComObject Shell.Application
$item=$shell.NameSpace((Split-Path $link)).ParseName('RepoPulse.lnk')
$id=$item.ExtendedProperty('System.AppUserModel.ID')
if($id -ne 'dev.rvnsre.repopulse'){throw "Unexpected AppUserModelID: $id"}
$manager=[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]
$setting=$manager::CreateToastNotifier($id).Setting
try{$mode=$manager::GetDefault().NotificationMode.ToString()}catch{$mode='Unknown (OS API unavailable)'}
$handler=(Get-Item 'Registry::HKEY_CURRENT_USER\Software\Classes\repopulse-tip\shell\open\command').GetValue('')
[pscustomobject]@{AppUserModelID=$id;ToastSetting="$setting";FocusMode=$mode;Protocol=$handler;Shortcut=$link}
Write-Host 'Use Test Windows notifications in RepoPulse. Check the sender and icon in Action Center, select the body, then verify the island shows the same repo. Repeat with DND on and check the in-app notification log.'
