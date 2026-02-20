For current session only:
$env:GOOGLE_API_KEY = ""

For permanent (user level):
[System.Environment]::SetEnvironmentVariable('GOOGLE_API_KEY', '', 'User')
