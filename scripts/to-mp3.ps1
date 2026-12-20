param([string]$In,[string]$OutDir,[int]$Kbps=96)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media.Transcoding,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$ext=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($ext|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$act=($ext|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1'})[0]
function Wait-Op($o,$t){$k=$op.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
$folder=Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($OutDir)) ([Windows.Storage.StorageFolder])
foreach($f in Get-ChildItem $In -Filter *.wav){
 $src=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
 $dst=Wait-Op ($folder.CreateFileAsync($f.BaseName+'.mp3',[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
 $p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
 $h=New-Object byte[] 44;$fs=[IO.File]::OpenRead($f.FullName);$null=$fs.Read($h,0,44);$fs.Close()
 $p.Audio.ChannelCount=[BitConverter]::ToUInt16($h,22);$p.Audio.SampleRate=[BitConverter]::ToUInt32($h,24);$p.Audio.Bitrate=$Kbps*1000
 $t=New-Object Windows.Media.Transcoding.MediaTranscoder
 $r=Wait-Op ($t.PrepareFileTranscodeAsync($src,$dst,$p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
 if(-not $r.CanTranscode){"$($f.Name) FAILED $($r.FailureReason)";continue}
 $act.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync())).Wait()
 "$($f.BaseName).mp3 $((Get-Item (Join-Path $OutDir ($f.BaseName+'.mp3'))).Length)"
}
