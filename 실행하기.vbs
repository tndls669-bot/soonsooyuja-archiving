Dim FSO, ScriptDir, WshShell
Set FSO = CreateObject("Scripting.FileSystemObject")
ScriptDir = FSO.GetParentFolderName(WScript.ScriptFullName)

Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = ScriptDir

' Run the Next.js development server invisibly (0 = hide window, False = don't wait for it to exit)
WshShell.Run "cmd /c npm run dev", 0, False

' Wait 3 seconds for the server to spin up
WScript.Sleep 3000

' Open the browser to the web app
WshShell.Run "cmd /c start http://localhost:3000", 0, False
