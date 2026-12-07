# Prueba del DOCX con Word de Office 365 (COM): abre sin reparar, actualiza todos los campos (contenido, listas,
# leyendas, índice), guarda y exporta un PDF de control. Falla si Word no puede abrirlo tal cual.
#   powershell -ExecutionPolicy Bypass -File scripts/book/word-check.ps1 libro/salida/calculo-desde-cero.docx
param([Parameter(Mandatory = $true)][string]$Path)
$ErrorActionPreference = 'Stop'
$full = (Resolve-Path $Path).Path
$pdf = [IO.Path]::ChangeExtension($full, '.word-control.pdf')
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0  # wdAlertsNone
$result = [ordered]@{ archivo = $full }
try {
  # Open(FileName, ConfirmConversions, ReadOnly, AddToRecentFiles, PasswordDocument, PasswordTemplate, Revert,
  #      WritePasswordDocument, WritePasswordTemplate, Format, Encoding, Visible, OpenAndRepair, ..., NoEncodingDialog)
  $doc = $word.Documents.Open($full, $false, $false, $false, '', '', $false, '', '', 0, [Type]::Missing, $false, $false, 0, $true)
  $result.abrio_sin_reparar = $true
  $result.modo_compatibilidad = $doc.CompatibilityMode  # 15 = Word 2013 o posterior
  # El autor (docProps/core.xml) lo verifica harden-docx.py: las propiedades integradas no se leen bien por COM desde PowerShell.
  $result.ecuaciones = $doc.OMaths.Count
  $result.campos = $doc.Fields.Count
  $errores = $doc.Fields.Update()  # 0 = sin errores; si no, el índice del primer campo con error
  foreach ($t in $doc.TablesOfContents) { $null = $t.Update() }
  foreach ($t in $doc.TablesOfFigures) { $null = $t.Update() }
  foreach ($i in $doc.Indexes) { $null = $i.Update() }
  foreach ($s in $doc.Sections) { foreach ($ft in $s.Footers) { $null = $ft.Range.Fields.Update() } }
  $result.campos_con_error = $errores
  $result.entradas_contenido = if ($doc.TablesOfContents.Count) { $doc.TablesOfContents.Item(1).Range.Paragraphs.Count } else { 0 }
  $result.paginas = $doc.ComputeStatistics(2)  # wdStatisticPages
  $doc.Save()
  $doc.ExportAsFixedFormat($pdf, 17)  # wdExportFormatPDF
  $result.pdf_control = $pdf
  $doc.Close($false)
} catch {
  $result.error = $_.Exception.Message
} finally {
  $word.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
$result | ConvertTo-Json
if ($result.error) { exit 1 }
