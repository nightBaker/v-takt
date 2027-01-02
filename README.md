# В такт

Танцевальная игра для браузера: 17 танцев в шести категориях музыки, три уровня сложности, один или два игрока перед одной камерой.

## Запуск

Нужен Node.js 22 или новее.

    npm install
    npm run dev

Откройте адрес из консоли (обычно http://localhost:5173) в Chrome или Edge. Камера работает только на `localhost` или по HTTPS.
`npm run build` собирает готовую игру в `dist`, `npm test` проверяет подсчёт очков.

## С телефона на телевизор

1. Включите повтор экрана на телевизор и поставьте телефон горизонтально под ним, задней камерой к игрокам.
2. Выберите «Задней, на телевизор». В первый раз игра предложит сверить звук с картинкой: телевизоры показывают их с разным опозданием.
3. «Широкий угол» в расстановке включает сверхширокую камеру, если браузер её даёт, и запоминает выбор. «Другая камера» перебирает все камеры по очереди.

Калибровка учитывает общую задержку до 1,6 секунды. На телефоне сразу берётся лёгкая модель. Перед стартом распознавание проверяет себя на картинке `public/models/selftest.jpg`, а если ошибается или не успевает, переходит на следующий вариант (`LADDER` в `src/pose/camera.ts`).

## Движения

Основа взята из списка на https://danceclubajax.ru/hip-hopelements: 16 начальных движений («Наш двор» проходит их все) и ещё 32 из других разделов этой страницы.
У многих движений там только видео. Их позы поставлены по текстовым урокам на других сайтах или по названию, поэтому могут отличаться от видео. Руки не заводятся за спину, а корпус поворачивается не больше чем на 35 градусов: остального камера не разглядит.

Каждое движение идёт два раза подряд (`REPEATS` в `src/dance/choreo.ts`), потом начинается следующее. На лёгком уровне повторы вдвое спокойнее, на сложном часть движений идёт вдвое быстрее.

Шаги, махи и удары идут и вбок, и вперёд с назад. Когда движение уходит в глубину, камера на экране плавно отъезжает вбок на 30 градусов, силуэты в ленте поворачиваются вместе с ней (`src/view/angle.ts`). Телефон при этом стоит на месте.

### Стиль Джексона

Три танца («Белая перчатка», «Белый костюм», «Ночь чудовищ») собраны из 19 узнаваемых движений Майкла Джексона и нескольких общих с другими танцами. Это отдельные движения, а не хореография клипов, и музыка не его: его записи брать в игру нельзя.
Каждое движение поставлено по кадрам уроков на YouTube:

- Лунная походка: https://youtu.be/pDTvqS2GMVo, https://youtu.be/KRb0qaSvjtE
- Кик Джексона, Хил-тап: https://youtu.be/KRb0qaSvjtE, https://youtu.be/G7SfazmaaLg
- Билли Джин: https://youtu.be/FHmhZnVYPF0, https://youtu.be/wsDGJoJduxU
- Сайд-глайд: https://youtu.be/0saU4etKIXI, https://youtu.be/uk-HSQVZNSU
- На носках: https://youtu.be/Kw8_iu3kY1M, https://youtu.be/WmlD9siEiXA, https://youtu.be/R8ULLYIw0L4
- Зомби, Триллер: https://youtu.be/-G1aQbA50PA
- Бит ит, Взмах: https://youtu.be/CN5Egbdkmt4
- Бэд: https://youtu.be/_e370Cmd76Q
- Кик в сторону: https://youtu.be/12a2KZ8J52E
- Марш, Салют: https://youtu.be/Eda9NKsw2gg
- Робот: https://youtu.be/Yk0qXQPN-So
- Фараон, Иероглифы: https://youtu.be/9c4WbIMZ8Tk
- Дрожь в коленях: https://youtu.be/GB8FrUUudPI
- Антигравитация: https://youtu.be/Cp3uyNEliMw, https://youtu.be/Tvj6-ysGbi0

Руки в лунной походке, сайд-глайде и антигравитации ходят шире, чем в уроках: иначе камера не отличит их от стойки. Антигравитация наклоняет тело примерно на 30 градусов, в клипе танцоров держали крюки в полу.
Вполоборота эти движения сняты камерой сбоку, чтобы скольжение и наклон были видны в профиль.

## Как считаются очки

- Танцор и игрок сводятся к десяти направлениям частей тела в пространстве: вбок, вверх и к камере. Рост, расстояние до камеры и место в кадре не влияют.
- Наклон к камере берётся из того, насколько рука или нога кажется короче обычного, а сторона (к камере или от неё) из 3D-точек модели. У рук сторона не учитывается: модель её путает. В глубине камера ошибается сильнее, поэтому там допуск больше (`DEEPER` в `src/score/rules.ts`).
- Оценка ставится за каждый такт. Для него ищется сдвиг во времени, при котором игрок лучше всего совпадает с танцором. Совпадение даёт точность (60%), величина сдвига даёт такт (40%).
- Строгость зависит от уровня (`src/score/rules.ts`). На среднем до 70 мс считается точным попаданием, от 350 мс очков за такт нет.
- Серия растёт от движений с оценкой 72 и выше. Оценка от 50 её сохраняет, ниже обрывает. С третьего движения подряд добавляется по 10 очков, с шестого по 20, с десятого по 30.
- Стоять на месте или уйти из кадра невыгодно: это почти не даёт очков.
- Калибровка измеряет общую задержку камеры, звука и распознавания и вычитает её у обоих игроков.
- Побеждает тот, у кого больше очков. Разница меньше 1% от наибольшей возможной суммы считается ничьей.

## Категории музыки

Над списком танцев стоят категории: хип-хоп, стиль Джексона, фанк и диско, хаус и электро, поп, латино. Игра запоминает выбранную, а жест «следующий» листает танцы внутри неё. Порядок и названия лежат в `GENRES` в `src/dance/songs.ts`.

## Языки

Игра говорит на 16 языках. При первом запуске берётся язык браузера, если его нет в списке, то английский. Кнопка с глобусом на заставке меняет язык, выбор запоминается. Ссылка с `?lang=kk` открывает игру сразу на нужном языке.

- Тексты лежат в `src/i18n/`, по файлу на язык. Образец `ru.ts`: новый ключ нужно добавить во все файлы, иначе сборка не пройдёт.
- Названия движений и танцев на других языках лежат в `src/i18n/names.ts`. В `songs.ts` они остаются русскими и служат ключами. Если добавить движение без перевода, тест назовёт его.
- Надписи в `index.html` помечены `data-t`, подписи для чтения с экрана `data-t-label`.
- Арабский и урду идут справа налево. Экраны с камерой при этом не отражаются: игрок 1 всегда слева.
- `node tools/lang.mjs папка 844 340 ar,de play` снимает экраны на выбранных языках и называет надписи, которые не влезли. Нужен запущенный `npx vite --port 5199`.

## Рекорды и жесты

На каждый танец и уровень хранятся десять лучших результатов. Имена правятся прямо на экране итогов. Таблица лежит в браузере, а если игра открыта внутри Claude, ещё и в личном хранилище страницы.
После танца к телефону можно не подходить: обе руки вверх на 2 секунды повторяют танец, руки в стороны включают следующий.

## Как добавить танец

1. Движения лежат в `src/dance/lesson.ts` и `src/dance/jackson.ts`: это позы по долям такта. У позы есть манера прихода: `swing` мягко, `hit` резко с отдачей, `flow` без остановок, `hop` прыжком.
   Слишком быстрые для темпа позы отбросит `build` в `choreo.ts`, а тест назовёт такие движения.
2. В `src/dance/songs.ts` добавьте песню: категорию музыки (`GENRES`), темп, цвета, манеру качаться (`GROOVES`), программу для среднего и сложного уровня. `again` повторяет движение дважды, `quick` делает то же вдвое быстрее. Лёгкий уровень получается из среднего сам.
3. Музыка бывает двух видов. Записанный трек: добавьте его в `CUTS` в `tools/cut.mjs` (темп и секунда, где стоит «раз» первого такта), запустите `node tools/cut.mjs папка-с-треками`, а в песне укажите файл, автора, источник и лицензию.
   Своя пьеса: напишите аранжировку в `src/audio/music.ts`, инструменты берите из `synth.ts`. Новая часть музыки начинается каждые четыре такта. Такая пьеса нужна и танцу с треком: она играет, если файл не загрузился. Если своей нет, берётся пьеса категории (`SPARE`).
4. `node tools/film.mjs кадры.jpg '["KICK","REEBOK"]'` покажет движения по кадрам на танцоре.
5. `npm test` проверит, что точный игрок получает на новом танце максимум, а стоящий на месте почти ничего, и что каждое движение повторяется ровно два раза.
6. `node tools/video.mjs файл.mp4 hood medium` запишет танец в видео.

## Сверка с настоящими танцорами

Движение можно сравнить с видео живого человека, который виден целиком. Нужны `ffmpeg` и `npm run dev -- --port 5199`.

1. `node tools/real.mjs видео.mp4 264.3 272.5 позы.json crop=200:480:425:0` снимет позы тем же распознавателем, что следит за игроками. Если в кадре несколько человек, обрезка оставляет одного.
2. `node tools/similar.mjs список.json`, где список `[{ "rec": "позы.json", "from": 264.4, "to": 272.4, "move": "Раннинг мэн", "detail": true, "save": "итог.json" }]`, подберёт темп, сторону и поворот и скажет сходство, место среди всех движений игры и расхождения по частям тела. `"friend": "позы2.json"` покажет, насколько похожи друг на друга два живых танцора: это и есть потолок.
3. `node tools/pair.mjs видео.mp4 позы.json итог.json кадры.jpg crop=200:480:425:0` положит рядом кадры видео и нашего танцора.

Движения сверены с уроками на YouTube, найденными по названию движения. Скачивать ролик не обязательно: кадры открытого урока можно сложить в один снимок экрана, разрезать и снять позы через `tools/real.html`. Если одно движение меняется, сверьте его заново. Кадры с живыми людьми в репозиторий не кладутся.

Отрезок должен вмещать хотя бы два круга движения: на замедленной съёмке период не находится, и оценка ничего не значит. Когда танцор сидит на корточках, распознавание путает ноги, там смотрите на кадры.

Ноль: стоит на месте, 100: совпадает полностью. Наш собственный танцор получает 92 и больше, два живых между собой от 58 до 84.

## Где что лежит

- `src/dance` скелет, движения, танцы и песни.
- `public/music` отрезки записанных треков. `src/audio` их загрузка, музыка, которая синтезируется перед танцем, и часы песни.
- `src/pose` камера и распознавание (MediaPipe Pose Landmarker, свой поток на каждого игрока).
- `src/score` подсчёт очков, серии и калибровка.
- `src/records.ts` таблица рекордов.
- `src/view` танцоры, сцена, лента движений, конфетти. `src/game.ts` ход игры.
- `src/device.ts` телефон: экран не гаснет, звук не глушится беззвучным режимом.
- `tools` проверки с нарисованными игроками вместо живых. Им нужен `npm run dev` на порту 5199.

## Чужое в проекте

Three.js (MIT), MediaPipe Tasks Vision 0.10.21 и модели Pose Landmarker (Apache 2.0), шрифты Dela Gothic One и Onest (SIL OFL).
Версия MediaPipe закреплена намеренно: в версии 1.5.0 библиотека отправляет в Google статистику использования, в 0.10.21 такого адреса нет.

Музыка по лицензии Creative Commons Attribution (одна песня CC0): автора обязательно называть, в игре подпись стоит на экране выбора танца. Из треков взяты отрезки, выровнена громкость, добавлен счёт в начале, в The Architect приглушено одно ругательство.

- «Наш двор»: [Griphop](https://incompetech.com/music/royalty-free/), Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Жаркий июль»: [La La Love](https://freemusicarchive.org/music/Kellee_Maize/Integration/La_La_Love/), Kellee Maize, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Пятничный фанк»: [High School Snaps](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_06_High_School_Snaps/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Полночное диско»: [The Architect](https://freemusicarchive.org/music/Mercury_and_the_Architects/Poets__The_Beast_EP/05_Mercury__The_Architects_The_Architect/), Mercury and the Architects, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Двести двадцать»: [Hella](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_05_Hella/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Старая школа»: [Old Schoolin'](https://freemusicarchive.org/music/Dolla_Bill/Old_Schoolin/Old_Schoolin_-_Radio_Edit/), Dolla Bill, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Зеркальный шар»: [Presenterator](https://freemusicarchive.org/music/Kevin_MacLeod/Funk_Sampler/Presenterator/), Kevin MacLeod, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Ночная смена»: [Night Owl](https://freemusicarchive.org/music/Broke_For_Free/Directionless_EP/Broke_For_Free_-_Directionless_EP_-_01_Night_Owl/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Танцпол»: [Disco High](https://freemusicarchive.org/music/UltraCat/Disco_High/ultracat_-_01_-_disco_high/), UltraCat, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Радиохит»: [Love Love Love](https://freemusicarchive.org/music/holiznacc0/power-pop/love-love-love/), HoliznaCC0, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- «Неон»: [Rock This House](https://freemusicarchive.org/music/anthem-of-rain/freedom/rock-this-house-instrumental/), Anthem of Rain, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Пряный вечер»: [Verano Sensual](https://incompetech.com/music/royalty-free/), Kevin MacLeod, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Карнавал»: [Notanico Merengue](https://incompetech.com/music/royalty-free/), Kevin MacLeod, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Фиеста»: [Do the Pump](https://freemusicarchive.org/music/MrJuan/12_O_Clock/04_-_MrJuan_-_Do_the_Pump_1854/), MrJuan, [CC BY 3.0 FR](https://creativecommons.org/licenses/by/3.0/fr/)
- «Белая перчатка»: [Living In Reverse](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_08_Living_In_Reverse/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Белый костюм»: [Nothing Like Captain Crunch](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_01_Nothing_Like_Captain_Crunch/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Ночь чудовищ»: [Divine](https://freemusicarchive.org/music/Kellee_Maize/Integration/Divine/), Kellee Maize, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

Танцы, персонажи и запасная музыка сделаны для этой игры.

## Публикация

Страница игры: https://nightbaker.github.io/v-takt/. Её открывает каталог https://nightbaker.github.io/party-games/.

Каждое обновление ветки `main` запускает `.github/workflows/pages.yml`: тесты, сборка, публикация. Незаконченную работу держите в других ветках. Если тест не прошёл, на странице остаётся прошлая версия.

`public/remote.js` переводит фокус по кнопкам стрелками пульта. Подключение этого файла в `index.html` не убирайте.
