import './style.css'
import { Game } from './game'

const problem = document.getElementById('problem')!
try {
  const game = new Game()
  // Нужно автоматической проверке, игре не мешает.
  Object.assign(globalThis, { __dance: game })
} catch (e) {
  problem.hidden = false
  problem.textContent = 'Не получилось запустить 3D-графику. Включите аппаратное ускорение в настройках браузера или откройте игру в другом браузере.'
  console.error(e)
}
