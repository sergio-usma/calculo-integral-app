import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage()
await p.goto('file:///' + 'C:/Users/sergi/AppData/Local/Temp/claude/s/628927172268/scratchpad/t/t.html')
await p.pdf({ path: 'C:/Users/sergi/AppData/Local/Temp/claude/s/628927172268/scratchpad/t/t.pdf', preferCSSPageSize: true, outline: true, tagged: true, printBackground: true }); await b.close()
