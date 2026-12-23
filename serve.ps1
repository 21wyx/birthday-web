param([int]$Port = 18763, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = (Get-Location).ProviderPath.TrimEnd('\') + '\'
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png' = 'image/png'
  '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.svg' = 'image/svg+xml'
  '.glb' = 'model/gltf-binary'
  '.ico' = 'image/x-icon'
}

function Send-Response($stream, [int]$status, [string]$type, [byte[]]$body) {
  $reason = if ($status -eq 200) { 'OK' } elseif ($status -eq 403) { 'Forbidden' } else { 'Not Found' }
  $head = "HTTP/1.1 $status $reason`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
  $headBytes = [Text.Encoding]::ASCII.GetBytes($head)
  $stream.Write($headBytes, 0, $headBytes.Length)
  $stream.Write($body, 0, $body.Length)
}

$listener.Start()
try {
  Write-Host "http://localhost:$Port/"
  if (!$NoBrowser) { Start-Process "http://localhost:$Port/" }
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 3000
      $stream = $client.GetStream()
      $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII)
      $line = $reader.ReadLine()
      if (!$line) { continue }
      while ($reader.ReadLine()) { }
      $path = [Uri]::UnescapeDataString($line.Split(' ')[1].Split('?')[0])
      if ($path -eq '/') { $path = '/index.html' }
      $candidate = [IO.Path]::GetFullPath($root + $path.TrimStart('/'))
      if (!$candidate.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
        Send-Response $stream 403 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Forbidden'))
        continue
      }
      if (-not [IO.File]::Exists($candidate)) {
        Send-Response $stream 404 'text/plain; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes('Not Found'))
        continue
      }
      $extension = [IO.Path]::GetExtension($candidate).ToLowerInvariant()
      $type = if ($types.ContainsKey($extension)) { $types[$extension] } else { 'application/octet-stream' }
      Send-Response $stream 200 $type ([IO.File]::ReadAllBytes($candidate))
    } catch [IO.IOException] {
      Write-Verbose $_
    } catch {
      Write-Warning $_
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
