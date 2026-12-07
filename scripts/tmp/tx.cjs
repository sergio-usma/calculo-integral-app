const fs = require('fs')
const edit = (f, pairs) => {
  let s = fs.readFileSync(f, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n'; s = s.split(nl).join('\n')
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(f + ' missing ' + a.slice(0, 60)); s = s.replace(a, b) }
  fs.writeFileSync(f, s.split('\n').join(nl))
}
edit('src/components/Tex.tsx', [
  ["      const words = tex.slice(re.lastIndex, e - 1).trim().split(/\s+/)", "      const phrase = tex.slice(re.lastIndex, e - 1)\n      const words = phrase.trim().split(/\s+/)\n      // El espacio que separaba la frase de la matemática de al lado se conserva.\n      const [lead, trail] = [/^\s/.test(phrase) ? ' ' : '', /\s$/.test(phrase) ? ' ' : '']"],
  ["        out[out.length - 1].tex += `\\text{${words[0]}}`", "        out[out.length - 1].tex += `\\text{${lead}${words[0]}}`"],
  ["        carry = `\\text{${words[words.length - 1]}}`", "        carry = `\\text{${words[words.length - 1]}${trail}}`"],
])
edit('src/math-pieces.test.ts', [["toEqual([String.raw`x=2\text{si}`, String.raw`\text{y}`, String.raw`\text{solo}`, String.raw`\text{si}y=3`])", "toEqual([String.raw`x=2\text{ si}`, String.raw`\text{y}`, String.raw`\text{solo}`, String.raw`\text{si }y=3`])"]])
