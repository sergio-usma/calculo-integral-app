// Resume la salida de `impeccable detect --json` (por la entrada estándar): conteo por regla y detalle
// de lo que no es solo consejo.
let s = ''
process.stdin.on('data', (d) => (s += d))
process.stdin.on('end', () => {
  const a = JSON.parse(s.slice(s.indexOf('[')))
  const count = {}
  for (const x of a) {
    const k = (x.advisory ? 'consejo ' : '') + x.antipattern
    count[k] = (count[k] ?? 0) + 1
  }
  console.log(count)
  for (const x of a.filter((x) => !x.advisory)) console.log(`${x.antipattern}  ${x.file.split(/calculo-integral-app[\\/]/)[1]}:${x.line}  ${x.snippet}`)
})
