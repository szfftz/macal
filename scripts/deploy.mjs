// 發布 dist/ 到 GitHub Pages。
// 電腦上可能登入多個 GitHub 帳號，這裡固定用 repo 擁有者的登入，不必先切換帳號。
import { execFileSync } from 'node:child_process'
import ghpages from 'gh-pages'

const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

const remote = sh('git', ['remote', 'get-url', 'origin'])
const [, owner, repo] = remote.match(/github\.com[/:]([^/]+)\/(.+?)(?:\.git)?$/) ?? []
if (!owner) {
  console.error(`看不懂 origin 網址：${remote}`)
  process.exit(1)
}

try {
  process.env.GH_TOKEN = sh('gh', ['auth', 'token', '--user', owner])
} catch {
  console.error(`找不到 ${owner} 的 GitHub 登入，請先執行 gh auth login 登入這個帳號。`)
  process.exit(1)
}
process.env.GIT_TERMINAL_PROMPT = '0' // 權限不足時直接報錯，不要停在輸入密碼

try {
  ghpages.clean() // 上次推送失敗會在快取留下半成品分支，導致之後都失敗
  // gh-pages 失敗時 Promise 仍會 resolve，錯誤只給 callback，所以自己包一層
  await new Promise((resolve, reject) => {
    ghpages.publish('dist', { nojekyll: true, message: 'Deploy' }, (err) => (err ? reject(err) : resolve()))?.catch?.(reject)
  })
  if (!sh('git', ['ls-remote', '--heads', 'origin', 'gh-pages'])) throw new Error('遠端沒有 gh-pages 分支')
  console.log(`已推送到 gh-pages，約一分鐘後更新：https://${owner}.github.io/${repo}/`)
} catch (e) {
  console.error('發布失敗：', e.message)
  process.exit(1)
}
