import './style.css'
import { Game } from './game'
import { startLang, t } from './i18n'

const problem = document.getElementById('problem')!
startLang()
try {
  const game = new Game()
  // Нужно автоматической проверке, игре не мешает.
  Object.assign(globalThis, { __dance: game })
} catch (e) {
  problem.hidden = false
  problem.textContent = t('no3d')
  console.error(e)
}
