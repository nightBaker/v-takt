// Распознавание в отдельном потоке, чтобы не тормозить картинку и звук.
// Собирается отдельно в обычный (не модульный) скрипт: так требует загрузчик MediaPipe.
import { Engine } from './engine'
import type { ToWorker } from './protocol'

const scope = self as unknown as DedicatedWorkerGlobalScope
const engine = new Engine((m, transfer = []) => scope.postMessage(m, transfer))
scope.onmessage = (e: MessageEvent<ToWorker>) => {
  void engine.handle(e.data)
  if (e.data.type === 'close') scope.close()
}
